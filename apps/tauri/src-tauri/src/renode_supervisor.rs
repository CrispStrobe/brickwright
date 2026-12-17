//! Bounded native Renode process ownership.
//!
//! This module deliberately exposes no Tauri command. CP04 establishes the
//! process boundary; CP05 attaches the already-isolated semantic broker to it.
//! The executable and digest are host/build inputs, never editor arguments.

use crate::spike_flash_store::{self, FlashStore, RestoreReport, FLASH_BYTES};
use command_group::CommandGroup;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::fs::File;
use std::io::Write;
use std::io::{self, Read};
use std::net::{Ipv4Addr, TcpListener};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Arc, Condvar, Mutex};
use std::thread;
use std::time::{Duration, Instant};

const MAX_OUTPUT_BYTES: usize = 1024 * 1024;
const MAX_SESSION_TIME: Duration = Duration::from_secs(120);
/// The published macOS runtime took 135 seconds to deliver its first NuttX
/// snapshot on a busy host. Allow three minutes for the packaged guest to boot.
pub(crate) const NUTTX_STARTUP_TIMEOUT: Duration = Duration::from_secs(180);
/// Robot Lab lockstep (docs/ROBOT-LAB-SPIKE-EMULATION.md §2.7, R13a): the emulator then
/// advances only in quanta at a real-time factor far below 1, so 120 s of wall time is a
/// few seconds of simulated time. A session that BEGAN lockstep gets this bound instead;
/// every other session keeps `MAX_SESSION_TIME`. Build-time `BW_RENODE_LOCKSTEP_SESSION_SECS`
/// (120..=3600) overrides the default.
const DEFAULT_LOCKSTEP_SESSION_SECS: u64 = 600;

fn lockstep_session_time() -> Duration {
    Duration::from_secs(
        option_env!("BW_RENODE_LOCKSTEP_SESSION_SECS")
            .and_then(|value| value.parse::<u64>().ok())
            .filter(|value| (120..=3600).contains(value))
            .unwrap_or(DEFAULT_LOCKSTEP_SESSION_SECS),
    )
}

/// Fixed host environment for every Renode session on this platform. On macOS the packaged
/// NuttX machine overflows the .NET default thread stack in the SPI-flash DMA path and never
/// boots (renode-spike-prime#59); a 64 MiB default stack fixes it. A constant, never input.
const RENODE_PLATFORM_ENV: &[(&str, &str)] = if cfg!(target_os = "macos") {
    &[("DOTNET_DefaultStackSize", "0x4000000")]
} else {
    &[]
};

/// Host-derived environment for the Renode child, computed from the verified executable
/// path only (never from project or webview input):
/// - `RENODE_SERVER_BIND_ADDRESS=127.0.0.1` so Renode's monitor and socket servers listen on
///   loopback only (Runtimes without the variable ignore it and keep their default).
/// - `RENODE_TLIB_DIRECTORY` when a `tlib` directory ships beside the executable, so the
///   signed translation library is loaded in place instead of being extracted.
/// - On macOS, `TMPDIR` is the app's own temporary directory, which for a sandboxed app is
///   inside its container; the inheriting child must write there.
fn renode_child_env(executable: &Path, temp_dir: &Path) -> Vec<(&'static str, std::ffi::OsString)> {
    let mut env = vec![("RENODE_SERVER_BIND_ADDRESS", std::ffi::OsString::from("127.0.0.1"))];
    if let Some(tlib) = executable.parent().map(|dir| dir.join("tlib")) {
        if tlib.is_dir() && !tlib.is_symlink() { env.push(("RENODE_TLIB_DIRECTORY", tlib.into_os_string())); }
    }
    if cfg!(target_os = "macos") && temp_dir.is_absolute() {
        env.push(("TMPDIR", temp_dir.as_os_str().to_owned()));
    }
    env
}

/// The wall bound the session worker enforces right now.
fn session_bound(launch: Duration, lockstep: bool) -> Duration {
    if lockstep { launch.max(lockstep_session_time()) } else { launch }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub(crate) enum TeardownReason {
    Reset,
    ProjectClose,
    AppExit,
}

#[derive(Clone, Debug, Eq, PartialEq)]
pub(crate) struct RenodeEndpoint {
    /// Renode monitor endpoint. It remains native-only and is never returned
    /// through the capability broker.
    pub(crate) port: u16,
    pub(crate) gdb_port: u16,
    pub(crate) state_port: u16,
    token: String,
    uart_evidence: Option<PathBuf>,
}

impl RenodeEndpoint {
    #[cfg(test)]
    pub(crate) fn token(&self) -> &str {
        &self.token
    }

    pub(crate) fn uart_evidence(&self) -> Option<&Path> {
        self.uart_evidence.as_deref()
    }
}

#[derive(Clone, Copy)]
struct LaunchBounds {
    timeout: Duration,
    output_limit: usize,
    capture_uart: bool,
}

#[derive(Clone)]
struct SessionControl {
    stop: Arc<AtomicBool>,
    done: Arc<(Mutex<bool>, Condvar)>,
    /// Set once the session began Robot Lab lockstep; selects the lockstep wall bound.
    lockstep: Arc<AtomicBool>,
}

impl SessionControl {
    fn finished(&self) -> bool {
        self.done.0.lock().map(|done| *done).unwrap_or(false)
    }

    fn await_startup(&self, ready: &std::sync::mpsc::Receiver<Result<(), String>>,
        timeout: Duration) -> Result<(), String> {
        match ready.recv_timeout(timeout) {
            Ok(result) => result,
            Err(_) => {
                self.stop.store(true, Ordering::SeqCst);
                Err("Renode process creation timed out".into())
            }
        }
    }

    fn request_stop(&self) {
        self.stop.store(true, Ordering::SeqCst);
        let (lock, wake) = &*self.done;
        if let Ok(done) = lock.lock() {
            let _ = wake.wait_timeout_while(done, Duration::from_secs(5), |value| !*value);
        }
    }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub(crate) enum SpikeTopology {
    Default,
    SixMotors,
    DualUltrasonic,
}
impl SpikeTopology {
    pub(crate) fn parse(value: Option<&str>) -> Result<Self, String> {
        match value { None | Some("default") => Ok(Self::Default), Some("six-motors") => Ok(Self::SixMotors),
            Some("dual-ultrasonic") => Ok(Self::DualUltrasonic),
            _ => Err("unknown SPIKE topology".into()) }
    }
}
fn topology_commands(config: &serde_json::Value, topology: SpikeTopology) -> Result<Vec<String>, String> {
    if config.get("motorPorts").is_some() && config["motorPorts"].as_u64() != Some(6) {
        return Err("invalid packaged motor-port declaration".into());
    }
    if topology == SpikeTopology::Default { return Ok(Vec::new()); }
    if topology == SpikeTopology::DualUltrasonic {
        let marker = &config["addressedSensorCapability"];
        let image = config["identity"]["imageSha256"].as_str().unwrap_or("");
        let valid_marker = marker.as_object().is_some_and(|m| m.len() == 3 &&
            ["abi", "address", "userspaceSha256"].iter().all(|k| m.contains_key(*k))) &&
            marker["abi"].as_u64() == Some(1) &&
            marker["address"].as_u64().is_some_and(|a| a % 4 == 0 && (0x08060000..=0x080ffffc).contains(&a)) &&
            image.len() == 64 && image.bytes().all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b)) &&
            marker["userspaceSha256"].as_str() == Some(image);
        if config["identity"]["firmware"] != "brickwright-nuttx" || config["identity"]["transport"] != "none" ||
            !config["programMailbox"].as_u64().is_some_and(|a| a % 4 == 0 && (0x20020000..=0x20040000-112).contains(&a)) || !valid_marker {
            return Err("dual ultrasonic requires image-bound own full NuttX addressed API".into());
        }
        return Ok(["portD Detach", "portE Attach \"ultrasonic\"", "portF Attach \"ultrasonic\""]
            .into_iter().map(str::to_owned).collect());
    }
    if config["identity"]["firmware"] != "brickwright-nuttx" || config["motorPorts"].as_u64() != Some(6) {
        return Err("six-motor topology is not supported by this own firmware package".into());
    }
    Ok(['A', 'B', 'C', 'D', 'E', 'F'].into_iter().map(|port| format!("port{port} Attach \"motor\"")).collect())
}

fn insert_topology_commands(arguments: &mut Vec<String>, firmware: &Path, config: &serde_json::Value,
    topology: SpikeTopology) -> Result<(), String> {
    let attachments = topology_commands(config, topology)?;
    let user_load = format!("sysbus LoadELF {}", monitor_path(firmware)?);
    let index = arguments.iter().position(|arg| arg == &user_load)
        .ok_or("SPIKE firmware load sequence unavailable")? - 1;
    for command in attachments.into_iter().rev() { arguments.splice(index..index, ["-e".to_owned(), command]); }
    Ok(())
}

pub(crate) struct RenodeSupervisor {
    session: Mutex<Option<SessionControl>>,
    flash_store_root: Mutex<Option<PathBuf>>,
    resource_root: Mutex<Option<PathBuf>>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct FlashExport {
    schema: u32,
    image_sha256: String,
    request_seq: u32,
    program_id: u32,
    byte_length: u64,
}
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct FlashReceipt<'a> {
    schema: u32,
    image_sha256: &'a str,
    request_seq: u32,
    program_id: u32,
    status: &'a str,
}
struct FlashCheckpointLaunch {
    store: FlashStore,
    directory: PathBuf,
    image: String,
    seen: HashMap<u32, u32>,
}
impl FlashCheckpointLaunch {
    fn prepare(root: &Path, image: &str) -> Result<Self, String> {
        let store = FlashStore::open(root, image).map_err(|error| error.to_string())?;
        let sessions = root.join("sessions");
        spike_flash_store::private_directory(&sessions).map_err(|error| error.to_string())?;
        let directory = sessions.join(random_token()?);
        std::fs::create_dir(&directory)
            .map_err(|_| "private flash session directory unavailable")?;
        spike_flash_store::private_directory(&directory).map_err(|error| error.to_string())?;
        let job = Self {
            store,
            directory,
            image: image.to_owned(),
            seen: HashMap::new(),
        };
        let restore = job
            .store
            .restore_to(&job.directory.join("restore.bin"))
            .map_err(|error| error.to_string())?;
        if let RestoreReport::Restored {
            checkpoint,
            recovered_previous: true,
        } = restore
        {
            return Err(format!("latest virtual hub flash checkpoint is damaged; previous generation {} is intact; startup stopped for recovery",checkpoint.generation));
        }
        Ok(job)
    }
    fn process_export(&mut self) -> Result<(), String> {
        let metadata = self.directory.join("export.json");
        match std::fs::symlink_metadata(&metadata) {
            Err(error) if error.kind() == io::ErrorKind::NotFound => return Ok(()),
            Err(_) => return Err("flash export metadata unavailable".into()),
            Ok(_) => {}
        }
        let file = spike_flash_store::private_open(&metadata, false, false)
            .map_err(|error| error.to_string())?;
        let mut bytes = Vec::new();
        file.take(1025)
            .read_to_end(&mut bytes)
            .map_err(|_| "flash export metadata unreadable")?;
        if bytes.len() > 1024 {
            return Err("flash export metadata exceeds its bound".into());
        }
        let export: FlashExport =
            serde_json::from_slice(&bytes).map_err(|_| "invalid flash export metadata")?;
        if export.schema != 1
            || export.image_sha256 != self.image
            || export.request_seq == 0
            || export.request_seq % 2 != 0
            || export.program_id == 0
            || export.byte_length != FLASH_BYTES
        {
            return Err("flash export identity or correlation mismatch".into());
        }
        if let Some(id) = self.seen.get(&export.request_seq) {
            return if *id == export.program_id {
                Ok(())
            } else {
                Err("flash export reused a request sequence".into())
            };
        }
        if self.seen.len() >= 256 {
            return Err("flash checkpoint count exceeds session bound".into());
        }
        self.seen.insert(export.request_seq, export.program_id);
        let committed = (|| {
            let mut flash =
                spike_flash_store::private_open(&self.directory.join("flash.bin"), false, false)?;
            if flash.metadata()?.len() != FLASH_BYTES {
                return Err(spike_flash_store::StoreError::WrongSize);
            }
            self.store.commit(&mut flash)
        })();
        if let Err(error) = &committed {
            eprintln!("virtual hub flash commit failed: {error}");
        }
        let receipt = FlashReceipt {
            schema: 1,
            image_sha256: &self.image,
            request_seq: export.request_seq,
            program_id: export.program_id,
            status: if committed.is_ok() {
                "durable"
            } else {
                "failed"
            },
        };
        let bytes =
            serde_json::to_vec(&receipt).map_err(|_| "flash checkpoint receipt unavailable")?;
        let pending = self.directory.join("receipt.pending");
        let mut output =
            spike_flash_store::private_new(&pending).map_err(|error| error.to_string())?;
        output
            .write_all(&bytes)
            .map_err(|_| "flash receipt write failed")?;
        output.sync_all().map_err(|_| "flash receipt sync failed")?;
        drop(output);
        spike_flash_store::safe_replace(&pending, &self.directory.join("receipt.json"))
            .map_err(|error| error.to_string())?;
        spike_flash_store::sync_directory(&self.directory).map_err(|error| error.to_string())?;
        Ok(())
    }
}
impl Drop for FlashCheckpointLaunch {
    fn drop(&mut self) {
        // This uniquely created native directory is not retained after the worker.
        let _ = std::fs::remove_dir_all(&self.directory);
    }
}

fn insert_preboot_flash_restore(
    arguments: &mut Vec<String>,
    state_script: &Path,
) -> Result<(), String> {
    let include = format!("include {}", monitor_path(state_script)?);
    let index = arguments
        .iter()
        .position(|arg| arg == &include)
        .ok_or("state service include unavailable")?;
    if index == 0 || arguments[index - 1] != "-e" {
        return Err("state service include sequence unavailable".into());
    }
    arguments.drain(index - 1..=index);
    let run = arguments
        .iter()
        .position(|arg| arg == "emulation RunFor \"1.0\"")
        .ok_or("full firmware boot sequence unavailable")?;
    if run == 0 || arguments[run - 1] != "-e" {
        return Err("full firmware boot sequence unavailable".into());
    }
    arguments.splice(
        run - 1..run - 1,
        [
            "-e".to_owned(),
            include,
            "-e".to_owned(),
            "spike_flash_restore".to_owned(),
        ],
    );
    Ok(())
}

fn checkpoint_adapter(config: &serde_json::Value) -> Result<bool, String> {
    let Some(abi) = config.get("hostFlashCheckpointAbi") else {
        return Ok(false);
    };
    let marker = config["programStorageAbiAddress"]
        .as_u64()
        .ok_or("host flash checkpoint requires owned storage ABI")?;
    if abi.as_u64() != Some(1)
        || config["identity"]["firmware"] != "brickwright-nuttx"
        || config["identity"]["transport"] != "none"
        || config.get("programMailbox").is_none()
        || marker % 4 != 0
        || !(0x08060000..=0x08100000 - 4).contains(&marker)
    {
        return Err("invalid packaged host flash checkpoint declaration".into());
    }
    Ok(true)
}

// Resource-relative packaging additions are BSD-3-Clause, Brickwright contributors.
// Paths are compiled package metadata, never editor values or ambient environment.
fn package_path(resource_root: Option<&Path>, relative: Option<&str>, absolute: Option<&str>)
    -> Result<PathBuf, String> {
    match (relative, absolute) {
        (Some(_), Some(_)) => Err("mixed Renode package path modes".into()),
        (None, Some(value)) if Path::new(value).is_absolute() => Ok(PathBuf::from(value)),
        (None, Some(_)) => Err("configured Renode package path must be absolute".into()),
        (None, None) => Err("Renode package path is not configured".into()),
        (Some(value), None) => {
            if value.len() > 1024 || value.split('/').any(|part| part.is_empty() || part == "." || part == "..")
                || value.chars().any(|c| c.is_control() || matches!(c, '\\' | ':' | ';' | '\'' | '"')) {
                return Err("invalid relative Renode package path".into());
            }
            let root = resource_root.ok_or("native resource directory is not configured")?
                .canonicalize().map_err(|_| "native resource directory unavailable")?;
            let file = root.join(value).canonicalize().map_err(|_| "installed Renode package unavailable")?;
            if !file.starts_with(&root) || file == root {
                return Err("Renode package escapes native resources".into());
            }
            Ok(file)
        }
    }
}

// Fixed package leaves only; no caller-selected path can enter this helper.
fn profile_file(root: &Path, resource_mode: bool, label: &str, leaf: &str,
    absolute: Option<&str>, digest: Option<&str>) -> Result<PathBuf, String> {
    if resource_mode {
        if absolute.is_some() { return Err("mixed SPIKE profile path modes".into()); }
        let path = root.join(leaf);
        let value = path.to_str().ok_or("SPIKE resource path encoding unavailable")?;
        let verified = pinned_file(label, Some(value), digest)?;
        if !verified.starts_with(root) { return Err("SPIKE profile escaped native resources".into()); }
        Ok(verified)
    } else { pinned_file(label, absolute, digest) }
}

impl RenodeSupervisor {
    pub(crate) fn new() -> Self {
        Self {
            session: Mutex::new(None),
            flash_store_root: Mutex::new(None),
            resource_root: Mutex::new(None),
        }
    }

    /// Tauri setup supplies this once. No broker operation can configure it.
    pub(crate) fn set_resource_root(&self, root: PathBuf) -> Result<(), String> {
        let session = self.session.lock().map_err(|_| "Renode supervisor unavailable")?;
        if session.is_some() { return Err("cannot configure resources during a session".into()); }
        if !root.is_absolute() || !root.is_dir() { return Err("native resource directory unavailable".into()); }
        let root = root.canonicalize().map_err(|_| "native resource directory unavailable")?;
        let mut configured = self.resource_root.lock().map_err(|_| "native resources unavailable")?;
        if configured.is_some() { return Err("native resources already configured".into()); }
        *configured = Some(root);
        Ok(())
    }

    pub(crate) fn micropython_support_root(&self) -> Result<PathBuf, String> {
        let resource = self.resource_root.lock().map_err(|_| "native resources unavailable")?;
        package_path(resource.as_deref(), option_env!("BW_RENODE_MICROPYTHON_RESOURCE_ROOT"),
            option_env!("BW_RENODE_MICROPYTHON_ROOT"))
    }

    fn packaged_executable(&self) -> Result<PathBuf, String> {
        let resource = self.resource_root.lock().map_err(|_| "native resources unavailable")?;
        package_path(resource.as_deref(), option_env!("BW_RENODE_RESOURCE_EXECUTABLE"),
            option_env!("BW_RENODE_EXECUTABLE"))
    }

    /// Only native app setup or native tests may supply this app-data directory.
    pub(crate) fn set_flash_store_root(&self, root: PathBuf) -> Result<(), String> {
        let session = self
            .session
            .lock()
            .map_err(|_| "Renode supervisor unavailable")?;
        if session.is_some() {
            return Err("cannot configure flash storage during a session".into());
        }
        if !root.is_absolute() {
            return Err("flash storage requires an absolute native app-data directory".into());
        }
        let mut configured = self
            .flash_store_root
            .lock()
            .map_err(|_| "flash storage unavailable")?;
        if configured.is_some() {
            return Err("flash storage is already configured".into());
        }
        spike_flash_store::private_directory(&root).map_err(|error| error.to_string())?;
        *configured = Some(root);
        Ok(())
    }

    pub(crate) fn local_image_staging_root(&self) -> Result<PathBuf,String> {
        let root=self.flash_store_root.lock().map_err(|_| "native image storage unavailable")?
            .clone().ok_or("native image storage is not configured")?.join("local-images");
        spike_flash_store::private_directory(&root).map_err(|_| "native image storage unavailable")?;
        Ok(root)
    }

    /// Start the build-pinned Renode executable. Arguments are supplied by the
    /// native target adapter, never copied from a project or webview request.
    #[allow(dead_code)]
    pub(crate) fn start(
        &self,
        arguments: &[String],
        working_directory: &Path,
    ) -> Result<RenodeEndpoint, String> {
        self.start_with_checkpoint(arguments, working_directory, None, MAX_SESSION_TIME)
    }

    fn start_with_checkpoint(
        &self,
        arguments: &[String],
        working_directory: &Path,
        checkpoint: Option<FlashCheckpointLaunch>,
        timeout: Duration,
    ) -> Result<RenodeEndpoint, String> {
        let executable = self.packaged_executable()?;
        let digest = option_env!("BW_RENODE_SHA256")
            .ok_or_else(|| "Renode backend digest is not packaged in this build".to_owned())?;
        self.start_verified_with_evidence(
            &executable,
            digest,
            arguments,
            working_directory,
            LaunchBounds {
                timeout,
                output_limit: MAX_OUTPUT_BYTES,
                capture_uart: false,
            },
            checkpoint,
        )
    }

    /// Native-only launch seam for an admitted local image. The native profile
    /// builder supplies fixed arguments; no broker request can call this directly.
    /// The process worker owns the capsule until the entire child group is reaped.
    #[allow(dead_code)]
    pub(crate) fn start_with_owned_image(
        &self,
        arguments: &[String],
        working_directory: &Path,
        image: crate::spike_staged_image::StagedImage,
    ) -> Result<RenodeEndpoint, String> {
        let executable = self.packaged_executable()?;
        let digest = option_env!("BW_RENODE_SHA256")
            .ok_or("Renode backend digest is not packaged in this build")?;
        self.start_verified_with_owned_image(
            &executable, digest, arguments, working_directory,
            LaunchBounds {timeout: MAX_SESSION_TIME, output_limit: MAX_OUTPUT_BYTES, capture_uart: false},
            None, Some(image),
        )
    }

    #[allow(dead_code)]
    pub(crate) fn start_micropython_plan(&self, plan: crate::spike_micropython_launch::MicroPythonLaunch) -> Result<RenodeEndpoint, String> {
        let executable = self.packaged_executable()?;
        let digest = option_env!("BW_RENODE_SHA256").ok_or("Renode backend digest is not packaged in this build")?;
        let (root, arguments, files) = plan.into_parts()?;
        self.start_verified_with_owned_files(&executable,digest,&arguments,&root,
            LaunchBounds {timeout:MAX_SESSION_TIME,output_limit:MAX_OUTPUT_BYTES,capture_uart:false},None,files)
    }

    /// Launch the packaged SPIKE Prime machine and public simulation image.
    /// Every path and digest is fixed at build time; editor data cannot enter
    /// the Renode command line or monitor language.
    #[allow(dead_code)]
    pub(crate) fn start_spike(&self) -> Result<RenodeEndpoint, String> {
        self.start_spike_backend(None)
    }

    pub(crate) fn start_spike_backend(&self, backend: Option<&str>) -> Result<RenodeEndpoint, String> {
        self.start_spike_profile(backend, SpikeTopology::Default)
    }

    pub(crate) fn start_spike_profile(&self, backend: Option<&str>, topology: SpikeTopology) -> Result<RenodeEndpoint, String> {
        if topology != SpikeTopology::Default && backend != Some("nuttx") {
            return Err("custom topology requires own NuttX firmware".into());
        }
        if backend.is_some_and(|name| !matches!(name, "guest" | "nuttx")) {
            return Err("unknown SPIKE execution backend".into());
        }
        let nuttx = backend == Some("nuttx") && (option_env!("BW_RENODE_NUTTX_ROOT").is_some()
            || option_env!("BW_RENODE_NUTTX_RESOURCE_ROOT").is_some());
        let relative_root = if nuttx { option_env!("BW_RENODE_NUTTX_RESOURCE_ROOT") }
            else { option_env!("BW_RENODE_SPIKE_RESOURCE_ROOT") };
        let (root_pin, scenario_pin, scenario_hash, firmware_pin, firmware_hash,
             script_pin, script_hash, config_pin, config_hash, manifest_pin, manifest_hash) = if nuttx {
            (option_env!("BW_RENODE_NUTTX_ROOT"), option_env!("BW_RENODE_NUTTX_SCENARIO"), option_env!("BW_RENODE_NUTTX_SCENARIO_SHA256"),
             option_env!("BW_RENODE_NUTTX_FIRMWARE"), option_env!("BW_RENODE_NUTTX_FIRMWARE_SHA256"),
             option_env!("BW_RENODE_NUTTX_STATE_SCRIPT"), option_env!("BW_RENODE_NUTTX_STATE_SCRIPT_SHA256"),
             option_env!("BW_RENODE_NUTTX_STATE_CONFIG"), option_env!("BW_RENODE_NUTTX_STATE_CONFIG_SHA256"),
             option_env!("BW_RENODE_NUTTX_MANIFEST"), option_env!("BW_RENODE_NUTTX_MANIFEST_SHA256"))
        } else {
            (option_env!("BW_RENODE_SPIKE_ROOT"), option_env!("BW_RENODE_SPIKE_SCENARIO"), option_env!("BW_RENODE_SPIKE_SCENARIO_SHA256"),
             option_env!("BW_RENODE_SPIKE_FIRMWARE"), option_env!("BW_RENODE_SPIKE_FIRMWARE_SHA256"),
             option_env!("BW_RENODE_SPIKE_STATE_SCRIPT"), option_env!("BW_RENODE_SPIKE_STATE_SCRIPT_SHA256"),
             option_env!("BW_RENODE_SPIKE_STATE_CONFIG"), option_env!("BW_RENODE_SPIKE_STATE_CONFIG_SHA256"),
             option_env!("BW_RENODE_SPIKE_MANIFEST"), option_env!("BW_RENODE_SPIKE_MANIFEST_SHA256"))
        };
        let resource = self.resource_root.lock().map_err(|_| "native resources unavailable")?.clone();
        let root = package_path(resource.as_deref(), relative_root, root_pin)?
            .canonicalize().map_err(|_| "SPIKE model root unavailable")?;
        let scenario = profile_file(&root, relative_root.is_some(), "SPIKE scenario",
            if nuttx {"nuttx.resc"} else {"arena-demo.resc"}, scenario_pin, scenario_hash)?;
        let firmware = profile_file(&root, relative_root.is_some(), "SPIKE firmware",
            if nuttx {"nuttx-user.elf"} else {"arena-demo.elf"}, firmware_pin, firmware_hash)?;
        let state_script = profile_file(&root, relative_root.is_some(), "SPIKE state service",
            "scripts/spike-state-server.py", script_pin, script_hash)?;
        let state_config = profile_file(&root, relative_root.is_some(), "SPIKE state config",
            "state-config.json", config_pin, config_hash)?;
        let manifest = profile_file(&root, relative_root.is_some(), "SPIKE manifest",
            "manifest.json", manifest_pin, manifest_hash)?;
        for path in [&scenario, &state_script, &state_config] {
            if !path.starts_with(&root) {
                return Err("SPIKE model artifact escaped its packaged root".into());
            }
        }
        let mut arguments = spike_arguments(&scenario, &firmware, &state_script, &state_config)?;
        let config: serde_json::Value = serde_json::from_slice(
            &std::fs::read(&state_config)
                .map_err(|_| "SPIKE state config unavailable".to_owned())?,
        )
        .map_err(|_| "SPIKE state config malformed".to_owned())?;
        let checkpoint_enabled=checkpoint_adapter(&config)?;
        if backend.is_some_and(|name| config["identity"]["firmware"].as_str() != Some(if name == "nuttx" {"brickwright-nuttx"} else {"brickwright-arena-demo"})) {
            return Err("requested SPIKE backend is not packaged in this desktop build".into());
        }
        if topology != SpikeTopology::Default && (config["identity"]["firmware"] != "brickwright-nuttx" || config.get("programMailbox").is_none()) {
            return Err("custom topology requires own full NuttX firmware".into());
        }
        if config["identity"]["firmware"] == "brickwright-arena-demo" {
            verify_arena_manifest(&root, &manifest)?;
            let mut header = [0u8; 52];
            File::open(&firmware)
                .and_then(|mut file| file.read_exact(&mut header))
                .map_err(|_| "arena ELF header unavailable".to_owned())?;
            if &header[..6] != b"\x7fELF\x01\x01" || header[18..20] != [40, 0] {
                return Err("arena guest must be a little-endian ARM ELF32".into());
            }
            let entry = u32::from_le_bytes(header[24..28].try_into().unwrap());
            if !(0x08008000..0x08010000).contains(&entry) {
                return Err("arena guest entry outside demo flash".into());
            }
            let commands = [
                "cpu VectorTableOffset 0x08008000".to_owned(),
                "cpu SP 0x20050000".to_owned(),
                format!("cpu PC {entry}"),
                "emulation RunFor \"0.002\"".to_owned(),
            ];
            let index = arguments
                .iter()
                .position(|arg| arg == "machine StartGdbServer {BW_GDB_PORT}")
                .ok_or_else(|| "SPIKE startup sequence unavailable".to_owned())?
                - 1;
            for command in commands.into_iter().rev() {
                arguments.splice(index..index, ["-e".to_owned(), command.to_owned()]);
            }
        }

        let mut checkpoint=None;
        if config["identity"]["firmware"] == "brickwright-nuttx" && config.get("programMailbox").is_some() {
            verify_nuttx_manifest(&root, &manifest)?;
            if firmware != root.join("nuttx-user.elf") || config["identity"]["imageSha256"].as_str() != Some(sha256(&firmware).map_err(|_| "full firmware image unavailable")?.as_str()) {
                return Err("full firmware package identity mismatch".into());
            }
            let base = config["programMailbox"].as_u64().ok_or("full firmware mailbox unavailable")?;
            if base % 4 != 0 || !(0x20020000..=0x20040000-112).contains(&base) {
                return Err("full firmware mailbox outside userspace RAM".into());
            }
            let sp = config["boot"]["stack"].as_u64().ok_or("full firmware reset stack unavailable")?;
            let pc = config["boot"]["reset"].as_u64().ok_or("full firmware reset entry unavailable")?;
            if sp % 8 != 0 || !(0x20000008..=0x20020000).contains(&sp) || pc & 1 != 1 || !(0x08008000..0x08060000).contains(&pc) {
                return Err("full firmware reset vector outside protected kernel".into());
            }
            if let Some(store_root)=self.flash_store_root.lock().map_err(|_| "flash storage unavailable")?.clone().filter(|_|checkpoint_enabled) {
                let image=config["identity"]["imageSha256"].as_str().ok_or("verified flash image identity unavailable")?;
                checkpoint=Some(FlashCheckpointLaunch::prepare(&store_root,image)?);
            }
            insert_topology_commands(&mut arguments, &firmware, &config, topology)?;
            let commands = [format!("sysbus LoadELF {}", monitor_path(&root.join("nuttx-kernel.elf"))?),
                "cpu VectorTableOffset 0x08008000".to_owned(), format!("cpu SP {sp}"), format!("cpu PC {pc}"),
                "emulation RunFor \"1.0\"".to_owned()];
            let index = arguments.iter().position(|arg| arg == "machine StartGdbServer {BW_GDB_PORT}")
                .ok_or("SPIKE startup sequence unavailable")? - 1;
            for command in commands.into_iter().rev() {arguments.splice(index..index, ["-e".to_owned(), command]);}
            if checkpoint.is_some() {insert_preboot_flash_restore(&mut arguments,&state_script)?;}
        }

        #[cfg(test)]
        if std::env::var("BW_NUTTX_PRIVATE_PROCESS_DIAGNOSTICS").as_deref() == Ok("1") {
            arguments.retain(|argument| argument != "--hide-log");
        }
        // The worker's wall clock starts at spawn. Leave time to use the
        // session after a cold boot consumes most of the startup allowance.
        let timeout = if nuttx { NUTTX_STARTUP_TIMEOUT + MAX_SESSION_TIME } else { MAX_SESSION_TIME };
        self.start_with_checkpoint(&arguments, &root, checkpoint, timeout)
    }

    /// Launch the exact public AM1808 model and source-built permissive smoke
    /// image. Every executable input remains a build-time pin.
    #[allow(dead_code)]
    pub(crate) fn start_ev3(&self) -> Result<RenodeEndpoint, String> {
        let root = pinned_path("EV3 model root", option_env!("BW_RENODE_EV3_ROOT"), None)?;
        let platform = pinned_file(
            "EV3 platform",
            option_env!("BW_RENODE_EV3_PLATFORM"),
            option_env!("BW_RENODE_EV3_PLATFORM_SHA256"),
        )?;
        let firmware = pinned_file(
            "EV3 firmware",
            option_env!("BW_RENODE_EV3_FIRMWARE"),
            option_env!("BW_RENODE_EV3_FIRMWARE_SHA256"),
        )?;
        let state_script = pinned_file(
            "EV3 state service",
            option_env!("BW_RENODE_EV3_STATE_SCRIPT"),
            option_env!("BW_RENODE_EV3_STATE_SCRIPT_SHA256"),
        )?;
        let state_config = pinned_file(
            "EV3 state config",
            option_env!("BW_RENODE_EV3_STATE_CONFIG"),
            option_env!("BW_RENODE_EV3_STATE_CONFIG_SHA256"),
        )?;
        for path in [&platform, &firmware, &state_script, &state_config] {
            if !path.starts_with(&root) {
                return Err("EV3 model artifact escaped its packaged root".into());
            }
        }
        let arguments =
            ev3_arguments_with_state(&platform, &firmware, &state_script, &state_config)?;
        let executable = option_env!("BW_RENODE_EXECUTABLE")
            .ok_or_else(|| "Renode backend is not packaged in this build".to_owned())?;
        let digest = option_env!("BW_RENODE_SHA256")
            .ok_or_else(|| "Renode backend digest is not packaged in this build".to_owned())?;
        self.start_verified_with_evidence(
            Path::new(executable),
            digest,
            &arguments,
            &root,
            LaunchBounds {
                timeout: MAX_SESSION_TIME,
                output_limit: MAX_OUTPUT_BYTES,
                capture_uart: true,
            },
            None,
        )
    }

    #[cfg(test)]
    fn start_verified(
        &self,
        executable: &Path,
        expected_digest: &str,
        arguments: &[String],
        working_directory: &Path,
        timeout: Duration,
        output_limit: usize,
    ) -> Result<RenodeEndpoint, String> {
        self.start_verified_with_evidence(
            executable,
            expected_digest,
            arguments,
            working_directory,
            LaunchBounds {
                timeout,
                output_limit,
                capture_uart: false,
            },
            None,
        )
    }

    fn start_verified_with_evidence(
        &self,
        executable: &Path,
        expected_digest: &str,
        arguments: &[String],
        working_directory: &Path,
        bounds: LaunchBounds,
        checkpoint: Option<FlashCheckpointLaunch>,
    ) -> Result<RenodeEndpoint, String> {
        self.start_verified_with_owned_image(executable, expected_digest, arguments,
            working_directory, bounds, checkpoint, None)
    }

    #[allow(clippy::too_many_arguments)]
    fn start_verified_with_owned_image(
        &self,
        executable: &Path,
        expected_digest: &str,
        arguments: &[String],
        working_directory: &Path,
        bounds: LaunchBounds,
        checkpoint: Option<FlashCheckpointLaunch>,
        image: Option<crate::spike_staged_image::StagedImage>,
    ) -> Result<RenodeEndpoint, String> {
        self.start_verified_with_owned_files(executable, expected_digest, arguments,
            working_directory, bounds, checkpoint, image.into_iter().collect())
    }

    #[allow(clippy::too_many_arguments)]
    fn start_verified_with_owned_files(
        &self, executable: &Path, expected_digest: &str, arguments: &[String],
        working_directory: &Path, bounds: LaunchBounds, checkpoint: Option<FlashCheckpointLaunch>,
        images: Vec<crate::spike_staged_image::StagedImage>,
    ) -> Result<RenodeEndpoint, String> {
        if images.len() > 2 { return Err("owned launch files exceed bounds".into()); }
        if arguments.len() > 64 || arguments.iter().any(|value| value.len() > 16 * 1024) {
            return Err("Renode launch plan exceeds its bounds".into());
        }
        let executable = executable
            .canonicalize()
            .map_err(|_| "Renode executable is unavailable")?;
        let working_directory = working_directory
            .canonicalize()
            .map_err(|_| "Renode working directory is unavailable")?;
        let actual_digest =
            sha256(&executable).map_err(|_| "Renode executable cannot be verified")?;
        if expected_digest.len() != 64
            || !expected_digest.bytes().all(|byte| byte.is_ascii_hexdigit())
            || !actual_digest.eq_ignore_ascii_case(expected_digest)
        {
            return Err("Renode executable digest mismatch".into());
        }

        let mut slot = self
            .session
            .lock()
            .map_err(|_| "Renode supervisor unavailable")?;
        if slot.as_ref().is_some_and(SessionControl::finished) { *slot = None; }
        if slot.is_some() {
            return Err("Renode session already active".into());
        }
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0))
            .map_err(|_| "Renode loopback endpoint unavailable")?;
        let gdb_listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0))
            .map_err(|_| "Renode loopback endpoint unavailable")?;
        let state_listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0))
            .map_err(|_| "Renode loopback endpoint unavailable")?;
        let port = listener
            .local_addr()
            .map_err(|_| "Renode loopback endpoint unavailable")?
            .port();
        let gdb_port = gdb_listener
            .local_addr()
            .map_err(|_| "Renode loopback endpoint unavailable")?
            .port();
        let state_port = state_listener
            .local_addr()
            .map_err(|_| "Renode loopback endpoint unavailable")?
            .port();
        let token = random_token()?;
        let uart_evidence = bounds
            .capture_uart
            .then(|| std::env::temp_dir().join(format!("brickwright-ev3-{token}.uart")));
        let uart_monitor_path = uart_evidence
            .as_deref()
            .map(monitor_path)
            .transpose()?
            .unwrap_or_default();

        let arguments: Vec<String> = arguments
            .iter()
            .map(|argument| {
                argument
                    .replace("{BW_MONITOR_PORT}", &port.to_string())
                    .replace("{BW_GDB_PORT}", &gdb_port.to_string())
                    .replace("{BW_STATE_PORT}", &state_port.to_string())
                    .replace("{BW_UART_PATH}", &uart_monitor_path)
            })
            .collect();

        let mut command = Command::new(&executable);
        command
            .args(&arguments)
            .current_dir(working_directory)
            .env("BW_RENODE_LOOPBACK_HOST", "127.0.0.1")
            .env("BW_RENODE_LOOPBACK_PORT", port.to_string())
            .env("BW_RENODE_GDB_PORT", gdb_port.to_string())
            .env("BW_RENODE_STATE_PORT", state_port.to_string())
            .env("BW_RENODE_SESSION_TOKEN", &token)
            .stdin(Stdio::null())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped());
        // Parent environment is never authority: guest/EV3/unconfigured launches
        // explicitly discard checkpoint paths and identity inherited from the host.
        command
            .env_remove("BW_SPIKE_FLASH_JOB_DIR")
            .env_remove("BW_SPIKE_FLASH_IMAGE_SHA256");
        command.envs(RENODE_PLATFORM_ENV.iter().copied());
        command.envs(renode_child_env(&executable, &std::env::temp_dir()));
        if let Some(job) = &checkpoint {
            command
                .env("BW_SPIKE_FLASH_JOB_DIR", &job.directory)
                .env("BW_SPIKE_FLASH_IMAGE_SHA256", &job.image);
            #[cfg(unix)]
            {
                use std::os::unix::process::CommandExt;
                // umask is async-signal-safe and affects only the child before exec.
                unsafe {
                    command.pre_exec(|| {
                        libc::umask(0o077);
                        Ok(())
                    });
                }
            }
        }
        #[cfg(target_os = "linux")]
        {
            use std::os::unix::process::CommandExt;
            let owner = std::process::id() as libc::pid_t;
            // Only async-signal-safe system calls run between fork and exec.
            // Spawn occurs in the session worker below: Linux associates this
            // signal with the spawning thread, which must outlive the child.
            unsafe {
                command.pre_exec(move || {
                    if libc::prctl(libc::PR_SET_PDEATHSIG, libc::SIGKILL) != 0 {
                        return Err(io::Error::last_os_error());
                    }
                    if libc::getppid() != owner { libc::raise(libc::SIGKILL); }
                    Ok(())
                });
            }
        }
        // The reserved socket closes immediately before spawn. Renode is only
        // ever told the selected loopback address; it cannot be redirected to
        // a LAN interface by project input.
        drop(listener);
        drop(gdb_listener);
        drop(state_listener);
        for capsule in &images {
            capsule.verify().map_err(|_| "local image capsule changed before launch")?;
        }
        let stop = Arc::new(AtomicBool::new(false));
        let overflow = Arc::new(AtomicBool::new(false));
        let total = Arc::new(AtomicUsize::new(0));
        let done = Arc::new((Mutex::new(false), Condvar::new()));
        let lockstep = Arc::new(AtomicBool::new(false));
        let worker_stop = Arc::clone(&stop);
        let worker_done = Arc::clone(&done);
        let worker_lockstep = Arc::clone(&lockstep);
        let worker_uart_evidence = uart_evidence.clone();
        let (ready_sender, ready_receiver) = std::sync::mpsc::sync_channel::<Result<(), String>>(1);
        // Register ownership before starting the worker. A timed-out launch
        // remains registered until its child and private resources are cleaned.
        let control = SessionControl { stop, done, lockstep };
        *slot = Some(control.clone());
        thread::spawn(move || {
            let fail_start = |message: &str| {
                let (lock, wake) = &*worker_done;
                if let Ok(mut finished) = lock.lock() { *finished = true; wake.notify_all(); }
                let _ = ready_sender.send(Err(message.to_owned()));
            };
            let mut child = match command.group_spawn() {
                Ok(child) => child,
                Err(_) => {
                    drop(checkpoint); drop(images);
                    fail_start("Renode process failed to start"); return;
                }
            };
            let (stdout, stderr) = match (child.inner().stdout.take(), child.inner().stderr.take()) {
                (Some(stdout), Some(stderr)) => (stdout, stderr),
                _ => {
                    let _ = child.kill(); let _ = child.wait();
                    drop(checkpoint); drop(images);
                    fail_start("Renode process output unavailable"); return;
                }
            };
        let stdout_reader = drain_bounded(
            stdout,
            Arc::clone(&total),
            Arc::clone(&overflow),
            bounds.output_limit,
        );
        let stderr_reader = drain_bounded(
            stderr,
            Arc::clone(&total),
            Arc::clone(&overflow),
            bounds.output_limit,
        );
            let _ = ready_sender.send(Ok(()));
            let checkpoint_stop = Arc::new(AtomicBool::new(false));
            let checkpoint_thread = checkpoint.map(|mut job| {
                let stopping = Arc::clone(&checkpoint_stop);
                thread::spawn(move || {
                    let mut failed = false;
                    while !stopping.load(Ordering::SeqCst) {
                        if !failed {
                            if let Err(error) = job.process_export() {
                                eprintln!("virtual hub flash checkpoint worker failed: {error}");
                                failed = true;
                            }
                        }
                        thread::sleep(Duration::from_millis(10));
                    }
                    // job owns the lock and cleans the private directory only now.
                })
            });
            let started = Instant::now();
            loop {
                let terminate = worker_stop.load(Ordering::SeqCst)
                    || overflow.load(Ordering::SeqCst)
                    || started.elapsed()
                        >= session_bound(bounds.timeout, worker_lockstep.load(Ordering::SeqCst));
                if terminate {
                    let _ = child.kill();
                    let _ = child.wait();
                    break;
                }
                match child.try_wait() {
                    Ok(Some(_)) => break,
                    Ok(None) => thread::sleep(Duration::from_millis(10)),
                    Err(_) => {
                        let _ = child.kill();
                        let _ = child.wait();
                        break;
                    }
                }
            }
            checkpoint_stop.store(true, Ordering::SeqCst);
            if let Some(worker) = checkpoint_thread {
                let _ = worker.join();
            }
            let _ = stdout_reader.join();
            let _ = stderr_reader.join();
            if let Some(path) = worker_uart_evidence {
                let _ = std::fs::remove_file(path);
            }
            // Cleanup follows child reaping and output-reader completion, even
            // after automatic timeout or a supervisor teardown timeout.
            drop(images);
            let (lock, wake) = &*worker_done;
            if let Ok(mut finished) = lock.lock() {
                *finished = true;
                wake.notify_all();
            }
        });
        if let Err(error) = control.await_startup(&ready_receiver, Duration::from_secs(10)) {
            if control.finished() { *slot = None; }
            return Err(error);
        }
        Ok(RenodeEndpoint {
            port,
            gdb_port,
            state_port,
            token,
            uart_evidence,
        })
    }

    /// Gives the active session the lockstep wall bound (`lockstep_session_time`). False when
    /// no live session exists. Never shortens a bound and never touches other sessions.
    pub(crate) fn extend_for_lockstep(&self) -> bool {
        let Ok(slot) = self.session.lock() else { return false; };
        match slot.as_ref() {
            Some(session) if !session.finished() && !session.stop.load(Ordering::SeqCst) => {
                session.lockstep.store(true, Ordering::SeqCst);
                true
            }
            _ => false,
        }
    }

    pub(crate) fn teardown(&self, _reason: TeardownReason) {
        if let Ok(mut slot) = self.session.lock() {
            if let Some(session) = slot.as_ref() {
                session.request_stop();
                if session.finished() { *slot = None; }
            }
        }
    }
}

impl Drop for RenodeSupervisor {
    fn drop(&mut self) {
        self.teardown(TeardownReason::AppExit);
    }
}

pub(crate) fn sha256(path: &Path) -> io::Result<String> {
    let mut file = File::open(path)?;
    let mut hash = Sha256::new();
    let mut buffer = [0u8; 64 * 1024];
    loop {
        let count = file.read(&mut buffer)?;
        if count == 0 {
            break;
        }
        hash.update(&buffer[..count]);
    }
    Ok(format!("{:x}", hash.finalize()))
}

fn pinned_path(
    label: &str,
    path: Option<&str>,
    expected_digest: Option<&str>,
) -> Result<PathBuf, String> {
    let path = path.ok_or_else(|| format!("{label} is not packaged in this build"))?;
    let path = Path::new(path)
        .canonicalize()
        .map_err(|_| format!("{label} is unavailable"))?;
    if let Some(expected) = expected_digest {
        let actual = sha256(&path).map_err(|_| format!("{label} cannot be verified"))?;
        if expected.len() != 64
            || !expected.bytes().all(|byte| byte.is_ascii_hexdigit())
            || !actual.eq_ignore_ascii_case(expected)
        {
            return Err(format!("{label} digest mismatch"));
        }
    }
    Ok(path)
}

fn pinned_file(
    label: &str,
    path: Option<&str>,
    expected_digest: Option<&str>,
) -> Result<PathBuf, String> {
    let expected_digest =
        expected_digest.ok_or_else(|| format!("{label} digest is not packaged in this build"))?;
    pinned_path(label, path, Some(expected_digest))
}

// All executable support files are verified before starting this optional demo.
pub(crate) fn verify_micropython_manifest(root: &Path, manifest: &Path) -> Result<(), String> {
    verify_support_manifest(root, manifest, &[
        "models.cs", "program-uart.cs", "boot-seed.bin",
        "platforms/boards/spike-prime.repl", "platforms/boards/spike-prime-brick-devices.repl",
        "platforms/cpus/stm32f413vg.repl", "platforms/cpus/stm32f4.repl",
        "scripts/spike-state-server.py", "tools/spike_state_monitor_protocol.py",
        "tools/ev3_state_observer.py", "tools/spike_arena_inputs.py", "tools/spike_arena_mailbox.py",
        "tools/spike_nuttx_mailbox.py", "tools/spike_program_uart.py",
        "licenses/renode-models-MIT.txt", "licenses/brickwright-BSD-3-Clause.txt",
    ], &["profile.json", "tools/spike_lockstep.py"], 18)?;
    if std::fs::metadata(root.join("boot-seed.bin")).map_err(|_| "boot seed unavailable")?.len() != 65536 {
        return Err("boot seed geometry mismatch".into());
    }
    Ok(())
}

fn verify_arena_manifest(root: &Path, manifest: &Path) -> Result<(), String> {
    const REQUIRED: &[&str] = &[
        "arena-demo.elf",
        "arena-demo.repl",
        "arena-demo.resc",
        "state-config.json",
        "scripts/spike-state-server.py",
        "tools/spike_state_monitor_protocol.py",
        "tools/ev3_state_observer.py",
        "tools/spike_arena_inputs.py",
        "tools/spike_arena_mailbox.py",
    ];
    verify_support_manifest(root, manifest, REQUIRED,
        &["licenses/renode-MIT.txt", "licenses/arena-BSD-3-Clause.txt", "tools/spike_nuttx_mailbox.py", "tools/spike_program_uart.py",
          "tools/spike_lockstep.py"], 33)
}
fn verify_nuttx_manifest(root: &Path, manifest: &Path) -> Result<(), String> {
    verify_support_manifest(root, manifest, &[
        "nuttx-kernel.elf", "nuttx-user.elf", "nuttx.resc", "models.cs", "state-config.json",
        "platforms/boards/spike-prime.repl", "platforms/boards/spike-prime-brick-devices.repl",
        "platforms/cpus/stm32f413vg.repl", "platforms/cpus/stm32f4.repl",
        "scripts/spike-state-server.py", "tools/spike_state_monitor_protocol.py",
        "tools/ev3_state_observer.py", "tools/spike_arena_inputs.py", "tools/spike_arena_mailbox.py",
        "tools/spike_nuttx_mailbox.py"], &[
        "licenses/renode-models-MIT.txt", "licenses/brickwright-BSD-3-Clause.txt",
        "licenses/firmware-LICENSE", "licenses/NuttX-Apache-2.0.txt", "licenses/NuttX-NOTICE.txt",
        "licenses/NuttX-apps-Apache-2.0.txt", "licenses/littlefs-BSD-3-Clause.txt", "licenses/Zephyr-Apache-2.0.txt",
        "licenses/firmware-source-NOTICES.txt", "licenses/MicroPython-MIT.txt", "licenses/hubprogram-BSD-3-Clause.txt",
        "licenses/Apache-2.0.txt", "licenses/firmware-NuttX-NOTICE.txt", "licenses/NuttX-Apps-NOTICE.txt",
        "licenses/firmware-Brickwright-BSD-3-Clause.txt", "licenses/NuttX-Tickless-BSD-3-Clause.txt",
        "licenses/Simulation-Firmware-NOTICES.txt", "initial-flash.bin", "tools/spike_program_uart.py",
        "tools/spike_lockstep.py"], 35)
}
fn verify_support_manifest(root: &Path, manifest: &Path, required: &[&str], allowed: &[&str], max_files: usize) -> Result<(), String> {
    if !manifest.starts_with(root) {
        return Err("arena manifest escaped its package".into());
    }
    let mut bytes = Vec::new();
    File::open(manifest)
        .and_then(|file| file.take(65537).read_to_end(&mut bytes))
        .map_err(|_| "arena manifest unavailable".to_owned())?;
    if bytes.len() > 65536 {
        return Err("arena manifest exceeds bounds".into());
    }
    let map: serde_json::Value =
        serde_json::from_slice(&bytes).map_err(|_| "arena manifest malformed".to_owned())?;
    let map = map.as_object().ok_or("arena manifest malformed")?;
    if map.len() > max_files || !required.iter().all(|name| map.contains_key(*name)) {
        return Err("arena manifest is incomplete".into());
    }
    if required.contains(&"scripts/spike-state-server.py") {
        let mut service = Vec::new();
        File::open(root.join("scripts/spike-state-server.py"))
            .and_then(|file| file.take(65537).read_to_end(&mut service))
            .map_err(|_| "state service unavailable".to_owned())?;
        if service.len() > 65536 {
            return Err("state service exceeds bounds".into());
        }
        let import = b"from spike_program_uart import";
        if service.windows(import.len()).any(|part| part == import)
            && !map.contains_key("tools/spike_program_uart.py") {
            return Err("program UART helper is missing from manifest".into());
        }
        // Robot Lab lockstep (renode-spike-prime#59): the service imports it unconditionally.
        if service.split(|&b| b == b'\n').any(|line| line == b"import spike_lockstep")
            && !map.contains_key("tools/spike_lockstep.py") {
            return Err("lockstep helper is missing from manifest".into());
        }
    }
    let backport_notices = ["licenses/Apache-2.0.txt", "licenses/firmware-NuttX-NOTICE.txt",
        "licenses/NuttX-Apps-NOTICE.txt", "licenses/firmware-Brickwright-BSD-3-Clause.txt",
        "licenses/NuttX-Tickless-BSD-3-Clause.txt"];
    if backport_notices.iter().any(|name| map.contains_key(*name))
        && (!backport_notices.iter().all(|name| map.contains_key(*name))
            || !map.contains_key("licenses/Simulation-Firmware-NOTICES.txt")) {
        return Err("firmware backport notices are incomplete".into());
    }
    if allowed.contains(&"initial-flash.bin") {
        let mut scenario = Vec::new();
        File::open(root.join("nuttx.resc"))
            .and_then(|file| file.take(65537).read_to_end(&mut scenario))
            .map_err(|_| "full firmware scenario unavailable".to_owned())?;
        if scenario.len() > 65536 { return Err("full firmware scenario exceeds bounds".into()); }
        let requires_seed = scenario.windows(b"initial-flash.bin".len()).any(|part| part == b"initial-flash.bin");
        let has_seed = map.contains_key("initial-flash.bin");
        if requires_seed != has_seed || (backport_notices.iter().any(|name| map.contains_key(*name)) && !has_seed) {
            return Err("full firmware initial flash seed is incomplete".into());
        }
        if has_seed && std::fs::metadata(root.join("initial-flash.bin"))
            .map_err(|_| "initial flash seed unavailable".to_owned())?.len() != 8192 {
            return Err("initial flash seed exceeds exact geometry".into());
        }
    }
    for (name, digest) in map {
        if !required.contains(&name.as_str()) && !allowed.contains(&name.as_str())
        {
            return Err("arena manifest contains an unsupported file".into());
        }
        let file = root
            .join(name)
            .canonicalize()
            .map_err(|_| "arena package file unavailable".to_owned())?;
        if !file.starts_with(root) {
            return Err("arena package file escaped its root".into());
        }
        let expected = digest.as_str().ok_or("arena digest malformed")?;
        if expected.len() != 64
            || !expected.bytes().all(|c| c.is_ascii_hexdigit())
            || !sha256(&file)
                .map_err(|_| "arena file cannot be verified".to_owned())?
                .eq_ignore_ascii_case(expected)
        {
            return Err("arena support file digest mismatch".into());
        }
    }
    Ok(())
}

fn monitor_path(path: &Path) -> Result<String, String> {
    let value = path
        .to_str()
        .ok_or_else(|| "SPIKE package path is not UTF-8".to_owned())?;
    if value.contains([';', '\n', '\r', '\t']) {
        return Err("SPIKE package path is not monitor-safe".into());
    }
    // Renode's ReadFilePath token is `@path`, not `@"path"`. Its tokenizer
    // supports spaces only as `\ `; quoting the path changes the token type
    // and makes LoadELF/include reject it.
    Ok(format!("@{}", value.replace(' ', "\\ ")))
}

fn spike_arguments(
    scenario: &Path,
    firmware: &Path,
    state_script: &Path,
    state_config: &Path,
) -> Result<Vec<String>, String> {
    Ok(vec![
        "--disable-gui".into(),
        "--hide-log".into(),
        "-P".into(),
        "{BW_MONITOR_PORT}".into(),
        // Renode interpolates a positional script into an unescaped monitor
        // command. Use its explicit command interface for paths with spaces.
        "-e".into(),
        format!("include {}", monitor_path(scenario)?),
        "-e".into(),
        format!("sysbus LoadELF {}", monitor_path(firmware)?),
        "-e".into(),
        "machine StartGdbServer {BW_GDB_PORT}".into(),
        "-e".into(),
        format!("include {}", monitor_path(state_script)?),
        "-e".into(),
        format!(
            "spike_state_start \"127.0.0.1\" {{BW_STATE_PORT}} {}",
            monitor_path(state_config)?
        ),
    ])
}

fn ev3_arguments(platform: &Path, firmware: &Path) -> Result<Vec<String>, String> {
    Ok(vec![
        "--disable-gui".into(),
        "--hide-log".into(),
        "-P".into(),
        "{BW_MONITOR_PORT}".into(),
        "-e".into(),
        "mach create".into(),
        "-e".into(),
        format!(
            "machine LoadPlatformDescription {}",
            monitor_path(platform)?
        ),
        "-e".into(),
        format!("sysbus LoadELF {}", monitor_path(firmware)?),
        "-e".into(),
        "uart1 CreateFileBackend {BW_UART_PATH} true".into(),
        "-e".into(),
        "machine StartGdbServer {BW_GDB_PORT}".into(),
    ])
}

fn ev3_arguments_with_state(
    platform: &Path,
    firmware: &Path,
    script: &Path,
    config: &Path,
) -> Result<Vec<String>, String> {
    let mut arguments = ev3_arguments(platform, firmware)?;
    arguments.extend([
        "-e".into(),
        format!("include {}", monitor_path(script)?),
        "-e".into(),
        format!(
            "spike_state_start \"127.0.0.1\" {{BW_STATE_PORT}} {}",
            monitor_path(config)?
        ),
    ]);
    Ok(arguments)
}

fn random_token() -> Result<String, String> {
    let mut bytes = [0u8; 32];
    getrandom::getrandom(&mut bytes).map_err(|_| "Renode session token unavailable".to_owned())?;
    Ok(bytes.iter().map(|byte| format!("{byte:02x}")).collect())
}

fn drain_bounded(
    mut stream: impl Read + Send + 'static,
    total: Arc<AtomicUsize>,
    overflow: Arc<AtomicBool>,
    limit: usize,
) -> thread::JoinHandle<()> {
    thread::spawn(move || {
        let mut buffer = [0u8; 8192];
        while let Ok(count) = stream.read(&mut buffer) {
            if count == 0 {
                break;
            }
            // Explicit opt-in for private ignored-test diagnostics only. Normal
            // application launches continue to discard the bounded output.
            #[cfg(test)]
            if std::env::var("BW_NUTTX_PRIVATE_PROCESS_DIAGNOSTICS").as_deref() == Ok("1") {
                eprintln!("owned-renode-output: {}", String::from_utf8_lossy(&buffer[..count]));
            }
            let previous = total.fetch_add(count, Ordering::SeqCst);
            if previous.saturating_add(count) > limit {
                overflow.store(true, Ordering::SeqCst);
                break;
            }
        }
    })
}

#[cfg(test)]
mod tests {
    #[test]
    fn renode_child_env_binds_loopback_and_finds_shipped_tlib() {
        let root = std::env::temp_dir().join(format!("bw-renode-env-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&root);
        std::fs::create_dir_all(root.join("renode")).unwrap();
        let exe = root.join("renode").join("renode");
        std::fs::write(&exe, b"x").unwrap();
        let temp = root.join("tmp");
        let env = super::renode_child_env(&exe, &temp);
        assert!(env.contains(&("RENODE_SERVER_BIND_ADDRESS", "127.0.0.1".into())));
        assert!(!env.iter().any(|(k, _)| *k == "RENODE_TLIB_DIRECTORY"), "no tlib directory, no variable");
        std::fs::create_dir(root.join("renode").join("tlib")).unwrap();
        let env = super::renode_child_env(&exe, &temp);
        assert!(env.contains(&("RENODE_TLIB_DIRECTORY", root.join("renode").join("tlib").into_os_string())));
        assert_eq!(env.iter().any(|(k, v)| *k == "TMPDIR" && v == temp.as_os_str()), cfg!(target_os = "macos"));
        let _ = std::fs::remove_dir_all(&root);
    }

    use super::*;

    struct FlashFixture(PathBuf);
    impl FlashFixture {
        fn new() -> Self {
            let root = std::env::var_os("BW_FLASH_TEST_ROOT")
                .map(PathBuf::from)
                .unwrap_or_else(std::env::temp_dir);
            let directory = root.join(format!("flash-worker-{}", random_token().unwrap()));
            spike_flash_store::private_directory(&directory).unwrap();
            Self(directory)
        }
        fn metadata(job: &FlashCheckpointLaunch, value: &serde_json::Value) {
            let path = job.directory.join("export.json");
            let _ = std::fs::remove_file(&path);
            let mut file = spike_flash_store::private_new(&path).unwrap();
            file.write_all(&serde_json::to_vec(value).unwrap()).unwrap();
            file.sync_all().unwrap();
        }
        fn valid_export(image: &str) -> serde_json::Value {
            serde_json::json!({"schema":1,"imageSha256":image,"requestSeq":2,"programId":12002,"byteLength":FLASH_BYTES})
        }
    }
    impl Drop for FlashFixture {
        fn drop(&mut self) {
            let _ = std::fs::remove_dir_all(&self.0);
        }
    }

    #[test]
    fn package_paths_follow_resources_after_relocation_and_refuse_ambiguity() {
        let fixture=FlashFixture::new();
        let old=fixture.0.join("old resources");
        std::fs::create_dir(&old).unwrap();
        std::fs::create_dir(old.join("runtime")).unwrap();
        std::fs::write(old.join("runtime/renode"), b"synthetic runtime").unwrap();
        let first=package_path(Some(&old),Some("runtime/renode"),None).unwrap();
        let relocated=fixture.0.join("relocated resources");
        std::fs::rename(&old,&relocated).unwrap();
        let second=package_path(Some(&relocated),Some("runtime/renode"),None).unwrap();
        assert!(!first.exists());
        assert_eq!(std::fs::read(second).unwrap(),b"synthetic runtime");
        assert!(package_path(None,Some("runtime/renode"),None).is_err());
        assert!(package_path(Some(&relocated),Some("runtime/renode"),Some("/absolute/renode")).is_err());
        assert!(package_path(Some(&relocated),None,Some("relative/renode")).is_err());
        assert_eq!(package_path(None,None,Some("/absolute/renode")).unwrap(),PathBuf::from("/absolute/renode"));
        assert!(package_path(None,None,None).is_err());
        for path in ["", "/runtime/renode", "../renode", "runtime/../renode", "./runtime/renode",
            "runtime//renode", "C:/renode", "runtime\\renode", "runtime/renode;quit", "runtime/renode\n"] {
            assert!(package_path(Some(&relocated),Some(path),None).is_err(),"{path:?}");
        }
    }

    #[test]
    fn fixed_profile_leaves_relocate_and_refuse_mixed_modes_and_damage() {
        let fixture=FlashFixture::new();
        let resources=fixture.0.join("installed resources");
        for kind in ["guest", "nuttx"] {
            let root=resources.join(kind);std::fs::create_dir_all(&root).unwrap();
            let leaf=if kind=="guest" {"arena-demo.resc"} else {"nuttx.resc"};
            let file=root.join(leaf);std::fs::write(&file,b"synthetic closed scenario").unwrap();
            let digest=sha256(&file).unwrap();
            assert_eq!(profile_file(&root,true,"scenario",leaf,None,Some(&digest)).unwrap(),file);
            assert!(profile_file(&root,true,"scenario",leaf,Some("/old/staging/scenario"),Some(&digest)).is_err());
            std::fs::write(&file,b"changed scenario").unwrap();
            assert!(profile_file(&root,true,"scenario",leaf,None,Some(&digest)).is_err());
        }
        let relocated=fixture.0.join("another installation");std::fs::rename(&resources,&relocated).unwrap();
        for kind in ["guest", "nuttx"] {
            let root=package_path(Some(&relocated),Some(kind),None).unwrap();
            let leaf=if kind=="guest" {"arena-demo.resc"} else {"nuttx.resc"};
            let digest=sha256(&root.join(leaf)).unwrap();
            assert_eq!(profile_file(&root,true,"scenario",leaf,None,Some(&digest)).unwrap(),root.join(leaf));
        }
    }

    #[cfg(unix)]
    #[test]
    fn package_paths_refuse_symlink_escape_even_with_identical_bytes() {
        let fixture=FlashFixture::new();
        let resources=fixture.0.join("resources");std::fs::create_dir(&resources).unwrap();
        let outside=fixture.0.join("outside");std::fs::write(&outside,b"synthetic runtime").unwrap();
        std::os::unix::fs::symlink(&outside,resources.join("renode")).unwrap();
        assert!(package_path(Some(&resources),Some("renode"),None).is_err());
        let supervisor=RenodeSupervisor::new();
        assert!(supervisor.set_resource_root(PathBuf::from("relative")).is_err());
        assert!(supervisor.set_resource_root(outside).is_err());
        supervisor.set_resource_root(resources.clone()).unwrap();
        assert!(supervisor.set_resource_root(resources).is_err());
    }

    #[test]
    fn host_checkpoint_requires_explicit_owned_adapter_and_restore_precedes_boot() {
        let old = serde_json::json!({"identity":{"firmware":"brickwright-nuttx"}});
        assert!(!checkpoint_adapter(&old).unwrap());
        let config = serde_json::json!({"hostFlashCheckpointAbi":1,"identity":{"firmware":"brickwright-nuttx","transport":"none"},
            "programMailbox":0x20020000,"programStorageAbiAddress":0x08060000});
        assert!(checkpoint_adapter(&config).unwrap());
        for change in [
            serde_json::json!(true),
            serde_json::json!("1"),
            serde_json::json!(0),
            serde_json::json!(2),
            serde_json::json!(null),
        ] {
            let mut bad = config.clone();
            bad["hostFlashCheckpointAbi"] = change;
            assert!(checkpoint_adapter(&bad).is_err());
        }
        for change in [
            serde_json::json!(0),
            serde_json::json!(0x08060001),
            serde_json::json!(0x08100000),
        ] {
            let mut bad = config.clone();
            bad["programStorageAbiAddress"] = change;
            assert!(checkpoint_adapter(&bad).is_err());
        }
        let mut guest = config;
        guest["identity"]["firmware"] = "brickwright-arena-demo".into();
        assert!(checkpoint_adapter(&guest).is_err());
        let script = Path::new("/trusted/state.py");
        let mut args = spike_arguments(
            Path::new("/trusted/nuttx.resc"),
            Path::new("/trusted/user.elf"),
            script,
            Path::new("/trusted/config.json"),
        )
        .unwrap();
        let gdb = args
            .iter()
            .position(|s| s == "machine StartGdbServer {BW_GDB_PORT}")
            .unwrap()
            - 1;
        args.splice(gdb..gdb, ["-e".into(), "emulation RunFor \"1.0\"".into()]);
        insert_preboot_flash_restore(&mut args, script).unwrap();
        let include = args
            .iter()
            .position(|s| s == "include @/trusted/state.py")
            .unwrap();
        let restore = args
            .iter()
            .position(|s| s == "spike_flash_restore")
            .unwrap();
        let boot = args
            .iter()
            .position(|s| s == "emulation RunFor \"1.0\"")
            .unwrap();
        let service = args
            .iter()
            .position(|s| s.starts_with("spike_state_start "))
            .unwrap();
        assert!(include < restore && restore < boot && boot < service);
        assert_eq!(
            args.iter()
                .filter(|s| *s == "include @/trusted/state.py")
                .count(),
            1
        );
    }
    #[test]
    fn native_flash_root_is_absolute_single_configuration_and_not_active_session_input() {
        let supervisor = RenodeSupervisor::new();
        let fixture = FlashFixture::new();
        assert!(supervisor
            .set_flash_store_root(PathBuf::from("relative"))
            .is_err());
        supervisor.set_flash_store_root(fixture.0.clone()).unwrap();
        assert!(supervisor.set_flash_store_root(fixture.0.clone()).is_err());
    }
    #[test]
    fn checkpoint_worker_validates_closed_metadata_and_reports_durable_only_after_commit() {
        let fixture = FlashFixture::new();
        let image = "a".repeat(64);
        let mut job = FlashCheckpointLaunch::prepare(&fixture.0, &image).unwrap();
        assert!(!job.directory.join("restore.bin").exists());
        let valid = FlashFixture::valid_export(&image);
        for (key, value) in [
            ("schema", serde_json::json!(2)),
            ("imageSha256", serde_json::json!("b".repeat(64))),
            ("requestSeq", serde_json::json!(1)),
            ("requestSeq", serde_json::json!(0)),
            ("requestSeq", serde_json::json!(true)),
            ("programId", serde_json::json!(0)),
            ("byteLength", serde_json::json!(FLASH_BYTES - 1)),
            ("path", serde_json::json!("untrusted")),
        ] {
            let mut bad = valid.clone();
            bad[key] = value;
            FlashFixture::metadata(&job, &bad);
            assert!(job.process_export().is_err());
            assert!(!job.directory.join("receipt.json").exists());
        }
        let mut flash = spike_flash_store::private_new(&job.directory.join("flash.bin")).unwrap();
        io::copy(&mut io::repeat(0x55).take(FLASH_BYTES), &mut flash).unwrap();
        flash.sync_all().unwrap();
        drop(flash);
        FlashFixture::metadata(&job, &valid);
        job.process_export().unwrap();
        let receipt: serde_json::Value =
            serde_json::from_slice(&std::fs::read(job.directory.join("receipt.json")).unwrap())
                .unwrap();
        assert_eq!(
            receipt,
            serde_json::json!({"schema":1,"imageSha256":image,"requestSeq":2,"programId":12002,"status":"durable"})
        );
        job.process_export().unwrap();
        match job
            .store
            .restore_to(&fixture.0.join("durable.bin"))
            .unwrap()
        {
            RestoreReport::Restored { checkpoint, .. } => assert_eq!(
                checkpoint.generation, 1,
                "repeated metadata must not commit twice"
            ),
            RestoreReport::Absent => panic!("receipt preceded durable journal"),
        }
        let mut reused = valid;
        reused["programId"] = 12003.into();
        FlashFixture::metadata(&job, &reused);
        assert!(job.process_export().is_err());
        let directory = job.directory.clone();
        drop(job);
        assert!(!directory.exists());
    }
    #[test]
    fn failed_flash_export_never_claims_durability_or_formats_a_journal() {
        let fixture = FlashFixture::new();
        let image = "a".repeat(64);
        let mut job = FlashCheckpointLaunch::prepare(&fixture.0, &image).unwrap();
        FlashFixture::metadata(&job, &FlashFixture::valid_export(&image));
        let mut flash = spike_flash_store::private_new(&job.directory.join("flash.bin")).unwrap();
        flash.write_all(&[0; 16]).unwrap();
        drop(flash);
        job.process_export().unwrap();
        let receipt: serde_json::Value =
            serde_json::from_slice(&std::fs::read(job.directory.join("receipt.json")).unwrap())
                .unwrap();
        assert_eq!(receipt["status"], "failed");
        assert!(matches!(
            job.store.restore_to(&fixture.0.join("absent.bin")).unwrap(),
            RestoreReport::Absent
        ));
    }

    #[test]
    fn six_motor_launch_is_gated_and_precedes_both_firmware_loads() {
        let old = serde_json::json!({"identity":{"firmware":"brickwright-nuttx"}});
        assert!(topology_commands(&old, SpikeTopology::Default).unwrap().is_empty());
        assert!(topology_commands(&old, SpikeTopology::SixMotors).is_err());
        for value in [serde_json::json!(true),serde_json::json!("6"),serde_json::json!(5)] {
            let config = serde_json::json!({"identity":{"firmware":"brickwright-nuttx"},"motorPorts":value});
            assert!(topology_commands(&config, SpikeTopology::SixMotors).is_err());
        }
        let config = serde_json::json!({"identity":{"firmware":"brickwright-nuttx"},"motorPorts":6});
        let user = Path::new("/trusted/nuttx-user.elf");
        let mut args = spike_arguments(Path::new("/trusted/nuttx.resc"),user,
            Path::new("/trusted/scripts/state.py"),Path::new("/trusted/state-config.json")).unwrap();
        args.extend(["-e".to_owned(),"sysbus LoadELF /trusted/nuttx-kernel.elf".to_owned()]);
        insert_topology_commands(&mut args,user,&config,SpikeTopology::SixMotors).unwrap();
        let first_load = args.iter().position(|arg| arg.starts_with("sysbus LoadELF")).unwrap();
        for port in ['A','B','C','D','E','F'] {
            assert!(args.iter().position(|arg| arg == &format!("port{port} Attach \"motor\"")).unwrap() < first_load);
        }
        let demo = serde_json::json!({"identity":{"firmware":"brickwright-arena-demo"},"motorPorts":6});
        assert!(topology_commands(&demo,SpikeTopology::SixMotors).is_err());
        assert_eq!(SpikeTopology::parse(None).unwrap(),SpikeTopology::Default);
        assert_eq!(SpikeTopology::parse(Some("six-motors")).unwrap(),SpikeTopology::SixMotors);
        assert!(SpikeTopology::parse(Some("six-motors;quit")).is_err());
        let supervisor = RenodeSupervisor::new();
        assert!(supervisor.start_spike_profile(Some("guest"),SpikeTopology::SixMotors).is_err());
        assert!(supervisor.start_spike_profile(None,SpikeTopology::SixMotors).is_err());
        assert!(supervisor.session.lock().unwrap().is_none(), "unsupported profiles must fail before process creation");
    }

    #[test]
    fn dual_ultrasonic_launch_requires_bound_marker_and_attaches_before_load() {
        let config = serde_json::json!({"identity":{"firmware":"brickwright-nuttx", "transport":"none", "imageSha256":"a".repeat(64)},
            "programMailbox":0x20020100u64, "addressedSensorCapability":{"abi":1,"address":0x08060100u64,"userspaceSha256":"a".repeat(64)}});
        assert_eq!(SpikeTopology::parse(Some("dual-ultrasonic")).unwrap(),SpikeTopology::DualUltrasonic);
        let user = Path::new("/trusted/nuttx-user.elf");
        let mut args=spike_arguments(Path::new("/trusted/nuttx.resc"),user,
            Path::new("/trusted/scripts/state.py"),Path::new("/trusted/config.json")).unwrap();
        insert_topology_commands(&mut args,user,&config,SpikeTopology::DualUltrasonic).unwrap();
        let load=args.iter().position(|a| a.starts_with("sysbus LoadELF")).unwrap();
        for command in ["portD Detach","portE Attach \"ultrasonic\"","portF Attach \"ultrasonic\""] {
            assert!(args.iter().position(|a| a==command).unwrap()<load);
        }
        assert!(!args.iter().any(|a| a=="portC Attach \"motor\""));
        for field in ["addressedSensorCapability","programMailbox"] {
            let mut bad=config.clone();bad.as_object_mut().unwrap().remove(field);
            assert!(topology_commands(&bad,SpikeTopology::DualUltrasonic).is_err());
        }
        for marker in [serde_json::json!({"abi":true,"address":0x08060100u64,"userspaceSha256":"a".repeat(64)}),
            serde_json::json!({"abi":1,"address":0x08060101u64,"userspaceSha256":"a".repeat(64)}),
            serde_json::json!({"abi":1,"address":0x080ffffdu64,"userspaceSha256":"a".repeat(64)}),
            serde_json::json!({"abi":1,"address":0x08060100u64,"userspaceSha256":"b".repeat(64)}),
            serde_json::json!({"abi":1,"address":0x08060100u64,"userspaceSha256":"a".repeat(64),"path":"other"})] {
            let mut bad=config.clone();bad["addressedSensorCapability"]=marker;
            assert!(topology_commands(&bad,SpikeTopology::DualUltrasonic).is_err());
        }
        for (field,value) in [("firmware","micropython-prime"),("transport","ble"),("imageSha256","bad")] {
            let mut bad=config.clone();bad["identity"][field]=value.into();
            assert!(topology_commands(&bad,SpikeTopology::DualUltrasonic).is_err());
        }
        let supervisor=RenodeSupervisor::new();
        assert!(supervisor.start_spike_profile(Some("guest"),SpikeTopology::DualUltrasonic).is_err());
        assert!(supervisor.session.lock().unwrap().is_none());
    }

    #[test]
    fn tokens_are_secret_sized_and_unique() {
        let first = random_token().unwrap();
        let second = random_token().unwrap();
        assert_eq!(first.len(), 64);
        assert!(first
            .bytes()
            .all(|byte| byte.is_ascii_hexdigit() && !byte.is_ascii_uppercase()));
        assert_ne!(first, second);
    }

    #[test]
    fn refuses_an_unpinned_executable_before_spawn() {
        let supervisor = RenodeSupervisor::new();
        let executable = std::env::current_exe().unwrap();
        let error = supervisor
            .start_verified(
                &executable,
                &"0".repeat(64),
                &[],
                Path::new("."),
                Duration::from_secs(1),
                1024,
            )
            .unwrap_err();
        assert_eq!(error, "Renode executable digest mismatch");
    }

    #[cfg(unix)]
    #[test]
    fn reset_project_close_and_drop_tear_down_the_process_group() {
        let executable = PathBuf::from("/bin/sh");
        let digest = sha256(&executable).unwrap();
        for reason in [
            TeardownReason::Reset,
            TeardownReason::ProjectClose,
            TeardownReason::AppExit,
        ] {
            let supervisor = RenodeSupervisor::new();
            let endpoint = supervisor
                .start_verified(
                    &executable,
                    &digest,
                    &["-c".into(), "sleep 30 & wait".into()],
                    Path::new("."),
                    Duration::from_secs(30),
                    1024,
                )
                .unwrap();
            assert!(endpoint.port > 0);
            assert!(endpoint.gdb_port > 0);
            assert!(endpoint.state_port > 0);
            assert_ne!(endpoint.port, endpoint.gdb_port);
            assert_ne!(endpoint.port, endpoint.state_port);
            assert_ne!(endpoint.gdb_port, endpoint.state_port);
            assert_eq!(endpoint.token().len(), 64);
            supervisor.teardown(reason);
            assert!(supervisor.session.lock().unwrap().is_none());
        }
    }

    #[cfg(unix)]
    #[test]
    fn initialization_timeout_retains_ownership_until_cleanup() {
        let supervisor = RenodeSupervisor::new();
        let control = SessionControl {
            stop: Arc::new(AtomicBool::new(false)),
            done: Arc::new((Mutex::new(false), Condvar::new())),
            lockstep: Arc::new(AtomicBool::new(false)),
        };
        *supervisor.session.lock().unwrap() = Some(control.clone());
        let (sender, receiver) = std::sync::mpsc::sync_channel(1);
        let worker_done = Arc::clone(&control.done);
        let cleanup = thread::spawn(move || {
            // Model a slow creation/cleanup completion while its readiness
            // channel remains open. Nothing is eligible for reuse before done.
            thread::sleep(Duration::from_millis(150));
            let (lock, wake) = &*worker_done;
            *lock.lock().unwrap() = true;
            wake.notify_all();
            drop(sender);
        });
        assert!(control.await_startup(&receiver, Duration::from_millis(1)).is_err());
        assert!(control.stop.load(Ordering::SeqCst));
        assert!(supervisor.session.lock().unwrap().is_some());
        let executable = Path::new("/bin/sh");
        assert_eq!(supervisor.start_verified(executable, &sha256(executable).unwrap(),
            &["-c".into(), "exit 0".into()], Path::new("."), Duration::from_secs(1), 1024)
            .err().unwrap(), "Renode session already active");
        supervisor.teardown(TeardownReason::Reset);
        cleanup.join().unwrap();
        assert!(supervisor.session.lock().unwrap().is_none());
        supervisor.start_verified(executable, &sha256(executable).unwrap(),
            &["-c".into(), "exit 0".into()], Path::new("."), Duration::from_secs(1), 1024).unwrap();
        supervisor.teardown(TeardownReason::Reset);
    }

    #[cfg(target_os = "linux")]
    fn owner_fixture_pid(text: &str) -> Option<i32> {
        let digits = text.strip_suffix('\n')?;
        if digits.is_empty() || digits.len() > 10 || !digits.bytes().all(|c| c.is_ascii_digit()) { return None; }
        digits.parse::<i32>().ok().filter(|pid| *pid > 1)
    }

    #[cfg(target_os = "linux")]
    fn owner_child_snapshot(pid: i32) -> io::Result<(char, u32, i32, u64)> {
        let raw = std::fs::read_to_string(format!("/proc/{pid}/stat"))?;
        let (_, rest) = raw.rsplit_once(')').ok_or_else(|| io::Error::other("missing process comm"))?;
        let fields: Vec<_> = rest.split_whitespace().collect();
        if fields.len() < 20 { return Err(io::Error::other("incomplete process stat")); }
        let parse = || -> Option<(char, u32, i32, u64)> {
            Some((fields[0].chars().next()?, fields[1].parse().ok()?, fields[2].parse().ok()?, fields[19].parse().ok()?))
        };
        parse().ok_or_else(|| io::Error::other("invalid process identity"))
    }

    // A pidfd stays bound to the admitted direct child after numeric PID reuse.
    // poll readiness means termination; read failures never stand in for exit.
    // https://man7.org/linux/man-pages/man2/pidfd_open.2.html
    #[cfg(target_os = "linux")]
    struct OwnerDeathChild {
        handle: std::os::fd::OwnedFd,
        pid: i32,
        before: (char, u32, i32, u64),
    }

    #[cfg(target_os = "linux")]
    impl OwnerDeathChild {
        fn bind(pid: i32, owner: u32) -> io::Result<Self> {
            use std::os::fd::FromRawFd;
            if pid <= 1 { return Err(io::Error::other("invalid fixture child PID")); }
            let fd = unsafe { libc::syscall(libc::SYS_pidfd_open, pid, 0u32) };
            if fd < 0 { return Err(io::Error::last_os_error()); }
            let handle = unsafe { std::os::fd::OwnedFd::from_raw_fd(fd as i32) };
            let before = owner_child_snapshot(pid)?;
            if before.1 != owner || before.2 != pid {
                return Err(io::Error::other("fixture PID is not the owner's direct group leader"));
            }
            let child = Self { handle, pid, before };
            if child.exited()? { return Err(io::Error::other("fixture child exited before admission")); }
            Ok(child)
        }

        fn exited(&self) -> io::Result<bool> {
            use std::os::fd::AsRawFd;
            let mut item = libc::pollfd { fd: self.handle.as_raw_fd(), events: libc::POLLIN, revents: 0 };
            let count = unsafe { libc::poll(&mut item, 1, 0) };
            if count < 0 { return Err(io::Error::last_os_error()); }
            if item.revents & (libc::POLLERR | libc::POLLNVAL) != 0 {
                return Err(io::Error::other("pidfd observation refused"));
            }
            Ok(count == 1 && item.revents & (libc::POLLIN | libc::POLLHUP) != 0)
        }

        fn kill_exact(&self) -> io::Result<()> {
            use std::os::fd::AsRawFd;
            let result = unsafe { libc::syscall(libc::SYS_pidfd_send_signal,
                self.handle.as_raw_fd(), libc::SIGKILL, std::ptr::null::<libc::siginfo_t>(), 0u32) };
            if result == 0 { Ok(()) } else { Err(io::Error::last_os_error()) }
        }
    }

    #[cfg(target_os = "linux")]
    impl Drop for OwnerDeathChild {
        fn drop(&mut self) {
            // Only an already-admitted child can be signalled, even on assertion failure.
            if !matches!(self.exited(), Ok(true)) { let _ = self.kill_exact(); }
        }
    }

    #[cfg(target_os = "linux")]
    struct OwnerDeathProcess(std::process::Child);
    #[cfg(target_os = "linux")]
    impl Drop for OwnerDeathProcess {
        fn drop(&mut self) { let _ = self.0.kill(); let _ = self.0.wait(); }
    }

    #[cfg(target_os = "linux")]
    #[test]
    fn linux_owner_pid_publication_requires_a_complete_single_record() {
        assert_eq!(owner_fixture_pid("12345\n"), Some(12345));
        for text in ["", "12345", "1\n", "0\n", "-2\n", "12\n34\n", "12 \n", "2147483648\n"] {
            assert_eq!(owner_fixture_pid(text), None, "incomplete or counterfeit record {text:?}");
        }
    }

    #[cfg(target_os = "linux")]
    #[test]
    fn linux_owner_pidfd_refuses_a_counterfeit_parent_and_observes_exact_exit() {
        use std::os::unix::process::CommandExt;
        let mut process = OwnerDeathProcess(Command::new("/bin/sleep")
            .arg("20").process_group(0).spawn().unwrap());
        let pid = process.0.id() as i32;
        assert!(OwnerDeathChild::bind(pid, std::process::id() + 1).is_err());
        let child = OwnerDeathChild::bind(pid, std::process::id()).unwrap();
        assert!(!child.exited().unwrap(), "a live child cannot count as terminated");
        child.kill_exact().unwrap();
        let deadline = Instant::now() + Duration::from_secs(3);
        while !child.exited().unwrap() && Instant::now() < deadline { thread::sleep(Duration::from_millis(10)); }
        assert!(child.exited().unwrap(), "exact synthetic cleanup must terminate its child");
        process.0.wait().unwrap();
        assert!(child.exited().unwrap(), "reaping cannot redirect or revive the held identity");
    }

    #[cfg(target_os = "linux")]
    #[test]
    #[ignore = "subprocess fixture for linux_owner_crash_terminates_simulator"]
    fn linux_owner_death_fixture() {
        let Some(root) = std::env::var_os("BW_TEST_LINUX_OWNER_DIR") else { return; };
        let root = PathBuf::from(root);
        let clears_guard = std::env::var_os("BW_TEST_LINUX_CLEAR_GUARD").is_some();
        let (executable, arguments) = if clears_guard {
            // Actual supervisor registration must be observed before this child
            // deliberately clears it. This is a negative fixture, never a guest.
            (Path::new("/usr/bin/python3"), vec!["-I".into(), "-c".into(), r#"import ctypes, os, pathlib, time
libc = ctypes.CDLL(None)
signal = ctypes.c_int()
if libc.prctl(2, ctypes.byref(signal), 0, 0, 0) != 0 or signal.value != 9:
    raise RuntimeError("supervisor death guard was not registered")
if libc.prctl(1, 0, 0, 0, 0) != 0:
    raise RuntimeError("negative fixture could not clear its death guard")
if libc.prctl(2, ctypes.byref(signal), 0, 0, 0) != 0 or signal.value != 0:
    raise RuntimeError("negative fixture death guard was not cleared")
pathlib.Path('guard-cleared').write_text('registered=9 cleared=0')
pathlib.Path('child.pid').write_text(str(os.getpid()) + '\n')
# Bound cleanup even if fixture admission fails before a pidfd can be held.
root = pathlib.Path.cwd()
deadline = time.monotonic() + 20
while root.exists() and time.monotonic() < deadline:
    time.sleep(0.01)
"#.into()])
        } else {
            (Path::new("/bin/sh"), vec!["-c".into(),
                "printf '%s\\n' \"$$\" > child.pid; while :; do sleep 0.1; done".into()])
        };
        let supervisor = RenodeSupervisor::new();
        supervisor.start_verified(executable, &sha256(executable).unwrap(), &arguments,
            &root, Duration::from_secs(60), 1024).unwrap();
        std::fs::write(root.join("owner.ready"), b"ready").unwrap();
        thread::sleep(Duration::from_secs(60));
    }

    #[cfg(target_os = "linux")]
    fn owner_death_fixture_pair(clears_guard: bool) -> (FlashFixture, OwnerDeathProcess, OwnerDeathChild) {
        let fixture = FlashFixture::new();
        let mut command = Command::new(std::env::current_exe().unwrap());
        command.args(["--ignored", "--exact", "renode_supervisor::tests::linux_owner_death_fixture"])
            .env("BW_TEST_LINUX_OWNER_DIR", &fixture.0)
            .env_remove("BW_TEST_LINUX_CLEAR_GUARD")
            .stdout(Stdio::null()).stderr(Stdio::null());
        if clears_guard { command.env("BW_TEST_LINUX_CLEAR_GUARD", "1"); }
        let mut owner = OwnerDeathProcess(command.spawn().unwrap());
        let deadline = Instant::now() + Duration::from_secs(10);
        let pid: i32 = loop {
            if fixture.0.join("owner.ready").exists() {
                if let Some(pid) = std::fs::read_to_string(fixture.0.join("child.pid")).ok()
                    .and_then(|value| owner_fixture_pid(&value)) { break pid; }
            }
            assert!(owner.0.try_wait().unwrap().is_none(), "owner fixture exited before spawn");
            assert!(Instant::now() < deadline, "owner fixture did not create its child");
            thread::sleep(Duration::from_millis(10));
        };
        assert!(pid > 1);
        assert_eq!(unsafe {libc::getpgid(pid)}, pid, "synthetic child must own its group");
        let child = OwnerDeathChild::bind(pid, owner.0.id()).unwrap();
        assert!(!child.exited().unwrap(), "live owner must retain its admitted child");
        (fixture, owner, child)
    }

    #[cfg(target_os = "linux")]
    #[test]
    fn linux_owner_crash_terminates_simulator() {
        // Preserve immediate owner death; the delayed live-owner control is separate.
        for live_delay in [Duration::ZERO, Duration::from_millis(100)] {
            let (_fixture, mut owner, child) = owner_death_fixture_pair(false);
            if !live_delay.is_zero() { thread::sleep(live_delay); }
            assert!(!child.exited().unwrap(), "live-owner control must remain live before crash");
            owner.0.kill().unwrap(); owner.0.wait().unwrap();
            let began = Instant::now();
            let deadline = began + Duration::from_secs(3);
            while !child.exited().unwrap() && Instant::now() < deadline { thread::sleep(Duration::from_millis(10)); }
            let survived = !child.exited().unwrap();
            if survived {
                let snapshot = owner_child_snapshot(child.pid);
                let same_start = snapshot.as_ref().map(|value| value.3 == child.before.3);
                let signals = std::fs::read_to_string(format!("/proc/{}/status", child.pid)).map(|text|
                    text.lines().filter(|line| ["State:", "PPid:", "SigPnd:", "ShdPnd:"]
                        .iter().any(|key| line.starts_with(key))).take(4)
                        .map(|line| line.chars().take(80).collect::<String>()).collect::<Vec<_>>());
                eprintln!("owner-death observation: live_delay={:?} owner={} child={} before={:?} numeric_pid_snapshot={:?} same_start={:?} numeric_pid_signals={:?} elapsed={:?}",
                    live_delay, owner.0.id(), child.pid, child.before, snapshot, same_start, signals, began.elapsed());
                // Cleanup is bound to the held synthetic child, never a reused process group.
                eprintln!("exact synthetic cleanup: {:?}", child.kill_exact());
            }
            assert!(!survived, "simulator survived abrupt owner death");
        }
    }

    #[cfg(target_os = "linux")]
    #[test]
    fn linux_owner_observation_detects_a_deliberately_cleared_death_guard() {
        let (fixture, mut owner, child) = owner_death_fixture_pair(true);
        assert_eq!(std::fs::read_to_string(fixture.0.join("guard-cleared")).unwrap(), "registered=9 cleared=0");
        owner.0.kill().unwrap(); owner.0.wait().unwrap();
        let deadline = Instant::now() + Duration::from_secs(3);
        while !child.exited().unwrap() && Instant::now() < deadline { thread::sleep(Duration::from_millis(10)); }
        assert!(!child.exited().unwrap(), "disabled guard must fail the original three-second death predicate");
        child.kill_exact().unwrap();
        let cleanup = Instant::now() + Duration::from_secs(3);
        while !child.exited().unwrap() && Instant::now() < cleanup { thread::sleep(Duration::from_millis(10)); }
        assert!(child.exited().unwrap(), "the negative fixture must clean its exact child");
    }

    #[cfg(target_os = "linux")]
    #[test]
    fn simulator_outlives_the_request_thread_until_session_teardown() {
        let fixture = FlashFixture::new();
        let root = fixture.0.clone();
        let supervisor = Arc::new(RenodeSupervisor::new());
        let requester = Arc::clone(&supervisor);
        thread::spawn(move || {
            let executable = Path::new("/bin/sh");
            requester.start_verified(executable, &sha256(executable).unwrap(),
                &["-c".into(), "printf '%s' \"$$\" > child.pid; while :; do sleep 0.1; done".into()],
                &root, Duration::from_secs(10), 1024).unwrap();
        }).join().unwrap();
        let deadline = Instant::now() + Duration::from_secs(3);
        let pid: i32 = loop {
            if let Some(pid) = std::fs::read_to_string(fixture.0.join("child.pid")).ok()
                .and_then(|value| value.parse::<i32>().ok()) { break pid; }
            assert!(Instant::now() < deadline, "child died with the request thread");
            thread::sleep(Duration::from_millis(10));
        };
        thread::sleep(Duration::from_millis(100));
        assert_eq!(unsafe {libc::getpgid(pid)}, pid, "session worker must keep the child alive");
        supervisor.teardown(TeardownReason::Reset);
    }

    #[test]
    fn only_lockstep_sessions_get_the_longer_wall_bound() {
        assert_eq!(lockstep_session_time(), Duration::from_secs(DEFAULT_LOCKSTEP_SESSION_SECS));
        assert_eq!(session_bound(MAX_SESSION_TIME, false), Duration::from_secs(120));
        assert_eq!(session_bound(MAX_SESSION_TIME, true), Duration::from_secs(600));
        // Never shorter than the launch bound it replaces.
        assert_eq!(session_bound(Duration::from_secs(4000), true), Duration::from_secs(4000));
        assert!(!RenodeSupervisor::new().extend_for_lockstep(), "no session, nothing to extend");
    }

    #[cfg(unix)]
    #[test]
    fn renode_sessions_get_the_fixed_platform_environment() {
        assert_eq!(RENODE_PLATFORM_ENV.iter().any(|(name, value)|
            *name == "DOTNET_DefaultStackSize" && *value == "0x4000000"), cfg!(target_os = "macos"));
        let fixture = FlashFixture::new();
        let executable = PathBuf::from("/bin/sh");
        let supervisor = RenodeSupervisor::new();
        supervisor.start_verified(&executable, &sha256(&executable).unwrap(),
            &["-c".into(), "printf '%s' \"${DOTNET_DefaultStackSize-unset}\" > stack.env; sleep 30".into()],
            &fixture.0, Duration::from_secs(10), 1024).unwrap();
        let deadline = Instant::now() + Duration::from_secs(3);
        let observed = loop {
            if let Ok(value) = std::fs::read_to_string(fixture.0.join("stack.env")) {
                if !value.is_empty() { break value; }
            }
            assert!(Instant::now() < deadline, "the launched process did not report its environment");
            thread::sleep(Duration::from_millis(10));
        };
        supervisor.teardown(TeardownReason::Reset);
        if cfg!(target_os = "macos") { assert_eq!(observed, "0x4000000"); }
    }

    #[cfg(unix)]
    #[test]
    fn a_lockstep_session_outlives_the_ordinary_bound_and_others_do_not() {
        let executable = PathBuf::from("/bin/sh");
        let digest = sha256(&executable).unwrap();
        for lockstep in [false, true] {
            let supervisor = RenodeSupervisor::new();
            supervisor.start_verified(&executable, &digest, &["-c".into(), "sleep 30".into()],
                Path::new("."), Duration::from_millis(300), 1024).unwrap();
            if lockstep { assert!(supervisor.extend_for_lockstep()); }
            thread::sleep(Duration::from_millis(900));
            let finished = supervisor.session.lock().unwrap().as_ref().unwrap().finished();
            assert_eq!(finished, !lockstep, "lockstep={lockstep}");
            supervisor.teardown(TeardownReason::Reset);
            assert!(supervisor.session.lock().unwrap().is_none());
            assert!(!supervisor.extend_for_lockstep());
        }
    }

    #[cfg(unix)]
    #[test]
    fn output_and_time_limits_stop_the_group() {
        let executable = PathBuf::from("/bin/sh");
        let digest = sha256(&executable).unwrap();
        for (script, timeout, limit) in [
            (
                "while :; do printf 0123456789; done",
                Duration::from_secs(5),
                256,
            ),
            ("sleep 30", Duration::from_millis(40), 1024),
        ] {
            let supervisor = RenodeSupervisor::new();
            supervisor
                .start_verified(
                    &executable,
                    &digest,
                    &["-c".into(), script.into()],
                    Path::new("."),
                    timeout,
                    limit,
                )
                .unwrap();
            thread::sleep(Duration::from_millis(150));
            supervisor.teardown(TeardownReason::Reset);
            assert!(supervisor.session.lock().unwrap().is_none());
        }
    }

    #[test]
    fn spike_launch_plan_is_fixed_loopback_and_shell_free() {
        let arguments = spike_arguments(
            Path::new("/package/spike-prime.resc"),
            Path::new("/package/nuttx"),
            Path::new("/package/spike-state-server.py"),
            Path::new("/package/renode-prime.json"),
        )
        .unwrap();
        assert_eq!(
            &arguments[..4],
            ["--disable-gui", "--hide-log", "-P", "{BW_MONITOR_PORT}"]
        );
        assert!(arguments
            .iter()
            .any(|value| value == "machine StartGdbServer {BW_GDB_PORT}"));
        assert!(arguments
            .iter()
            .any(|value| value.contains("spike_state_start \"127.0.0.1\" {BW_STATE_PORT}")));
        assert!(!arguments
            .iter()
            .any(|value| matches!(value.as_str(), "sh" | "bash" | "cmd" | "powershell")));
        assert_eq!(
            monitor_path(Path::new("/package with spaces/image.elf")).unwrap(),
            "@/package\\ with\\ spaces/image.elf"
        );
        let spaced = spike_arguments(Path::new("/installed resources/guest/arena-demo.resc"),
            Path::new("/installed resources/guest/arena-demo.elf"),
            Path::new("/installed resources/guest/scripts/spike-state-server.py"),
            Path::new("/installed resources/guest/state-config.json")).unwrap();
        assert!(spaced.windows(2).any(|pair| pair == ["-e", "include @/installed\\ resources/guest/arena-demo.resc"]));
        assert!(!spaced.iter().any(|arg| arg == "/installed resources/guest/arena-demo.resc"));
        assert_eq!(
            monitor_path(Path::new("/package/image.elf;quit")).unwrap_err(),
            "SPIKE package path is not monitor-safe"
        );
    }

    #[test]
    fn ev3_launch_plan_is_fixed_loopback_and_shell_free() {
        let arguments = ev3_arguments(
            Path::new("/package/platforms/boards/lego-ev3.repl"),
            Path::new("/package/am1808-smoke.elf"),
        )
        .unwrap();
        assert_eq!(
            &arguments[..4],
            ["--disable-gui", "--hide-log", "-P", "{BW_MONITOR_PORT}"]
        );
        assert!(arguments
            .iter()
            .any(|value| value.contains("machine LoadPlatformDescription @/package/")));
        assert!(arguments
            .iter()
            .any(|value| value == "uart1 CreateFileBackend {BW_UART_PATH} true"));
        assert!(arguments
            .iter()
            .any(|value| value == "machine StartGdbServer {BW_GDB_PORT}"));
        assert!(!arguments
            .iter()
            .any(|value| matches!(value.as_str(), "sh" | "bash" | "cmd" | "powershell")));
    }
    #[test]
    fn initial_flash_manifest_requires_exact_seed_even_with_matching_digest() {
        let root = std::env::temp_dir().join(format!(
            "bw-initial-flash-manifest-{}",
            random_token().unwrap()
        ));
        std::fs::create_dir(&root).unwrap();
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            std::fs::set_permissions(&root, std::fs::Permissions::from_mode(0o700)).unwrap();
        }
        let root = root.canonicalize().unwrap();
        let manifest = root.join("manifest.json");
        let mut names = vec!["nuttx.resc".to_owned(), "initial-flash.bin".to_owned()];
        names.extend((0..31).map(|i| format!("bounded-component-{i}")));
        for name in &names {
            std::fs::write(root.join(name), b"synthetic fixture").unwrap();
        }
        std::fs::write(
            root.join("nuttx.resc"),
            b"trusted fixed initial-flash.bin boot initialization",
        )
        .unwrap();
        std::fs::write(root.join("initial-flash.bin"), vec![0xff; 8192]).unwrap();
        let allowed: Vec<&str> = names.iter().map(String::as_str).collect();
        let write_manifest = || {
            let entries: serde_json::Map<String, serde_json::Value> = names
                .iter()
                .map(|name| {
                    (
                        name.clone(),
                        serde_json::Value::String(sha256(&root.join(name)).unwrap()),
                    )
                })
                .collect();
            std::fs::write(&manifest, serde_json::to_vec(&entries).unwrap()).unwrap();
        };
        write_manifest();
        assert!(verify_support_manifest(&root, &manifest, &[], &allowed, 33).is_ok());
        assert_eq!(
            verify_support_manifest(&root, &manifest, &[], &allowed, 32).unwrap_err(),
            "arena manifest is incomplete"
        );
        std::fs::write(root.join("initial-flash.bin"), vec![0xff; 8193]).unwrap();
        write_manifest(); // Correct hash must not bypass the geometry guard.
        assert_eq!(
            verify_support_manifest(&root, &manifest, &[], &allowed, 33).unwrap_err(),
            "initial flash seed exceeds exact geometry"
        );
        std::fs::write(root.join("initial-flash.bin"), vec![0xff; 8192]).unwrap();
        write_manifest();
        let mut entries: serde_json::Value =
            serde_json::from_slice(&std::fs::read(&manifest).unwrap()).unwrap();
        entries.as_object_mut().unwrap().remove("initial-flash.bin");
        std::fs::write(&manifest, serde_json::to_vec(&entries).unwrap()).unwrap();
        assert_eq!(
            verify_support_manifest(&root, &manifest, &[], &allowed, 33).unwrap_err(),
            "full firmware initial flash seed is incomplete"
        );
        std::fs::write(root.join("nuttx.resc"), b"old seedless baseline scenario").unwrap();
        entries["nuttx.resc"] = sha256(&root.join("nuttx.resc")).unwrap().into();
        std::fs::write(&manifest, serde_json::to_vec(&entries).unwrap()).unwrap();
        assert!(verify_support_manifest(&root, &manifest, &[], &allowed, 33).is_ok());
        std::fs::remove_dir_all(&root).unwrap();
    }

    #[test]
    fn micropython_manifest_carries_bound_lockstep_without_opening_the_file_union() {
        let root = std::env::temp_dir().join(format!("bw-micro-lockstep-{}", random_token().unwrap()));
        std::fs::create_dir(&root).unwrap();
        let mut map = serde_json::Map::new();
        for name in ["models.cs", "program-uart.cs", "boot-seed.bin",
            "platforms/boards/spike-prime.repl", "platforms/boards/spike-prime-brick-devices.repl",
            "platforms/cpus/stm32f413vg.repl", "platforms/cpus/stm32f4.repl",
            "scripts/spike-state-server.py", "tools/spike_state_monitor_protocol.py",
            "tools/ev3_state_observer.py", "tools/spike_arena_inputs.py", "tools/spike_arena_mailbox.py",
            "tools/spike_nuttx_mailbox.py", "tools/spike_program_uart.py",
            "licenses/renode-models-MIT.txt", "licenses/brickwright-BSD-3-Clause.txt"] {
            let path = root.join(name);
            std::fs::create_dir_all(path.parent().unwrap()).unwrap();
            let bytes = if name == "boot-seed.bin" { vec![0; 65536] }
                else if name == "scripts/spike-state-server.py" { b"import spike_lockstep\n".to_vec() }
                else { b"synthetic support".to_vec() };
            std::fs::write(&path, bytes).unwrap();
            map.insert(name.into(), sha256(&path).unwrap().into());
        }
        let manifest = root.join("manifest.json");
        std::fs::write(&manifest, serde_json::to_vec(&map).unwrap()).unwrap();
        assert_eq!(verify_micropython_manifest(&root, &manifest).unwrap_err(),
                   "lockstep helper is missing from manifest");
        let helper = root.join("tools/spike_lockstep.py");
        std::fs::write(&helper, b"synthetic lockstep helper").unwrap();
        map.insert("tools/spike_lockstep.py".into(), sha256(&helper).unwrap().into());
        let profile = root.join("profile.json");
        std::fs::write(&profile, b"{}").unwrap();
        map.insert("profile.json".into(), sha256(&profile).unwrap().into());
        std::fs::write(&manifest, serde_json::to_vec(&map).unwrap()).unwrap();
        assert!(verify_micropython_manifest(&root, &manifest).is_ok());
        std::fs::write(&helper, b"changed helper").unwrap();
        assert_eq!(verify_micropython_manifest(&root, &manifest).unwrap_err(),
                   "arena support file digest mismatch");
        std::fs::write(&helper, b"synthetic lockstep helper").unwrap();
        let digest = map.remove("profile.json").unwrap();
        map.insert("tools/unreviewed_helper.py".into(), digest);
        std::fs::write(&manifest, serde_json::to_vec(&map).unwrap()).unwrap();
        assert_eq!(verify_micropython_manifest(&root, &manifest).unwrap_err(),
                   "arena manifest contains an unsupported file");
        std::fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn arena_support_manifest_detects_changed_helpers_and_escaped_names() {
        let root =
            std::env::temp_dir().join(format!("bw-arena-manifest-{}", random_token().unwrap()));
        std::fs::create_dir(&root).unwrap();
        let names = [
            "arena-demo.elf",
            "arena-demo.repl",
            "arena-demo.resc",
            "state-config.json",
            "scripts/spike-state-server.py",
            "tools/spike_state_monitor_protocol.py",
            "tools/ev3_state_observer.py",
            "tools/spike_arena_inputs.py",
            "tools/spike_arena_mailbox.py",
        ];
        let mut map = serde_json::Map::new();
        for name in names {
            let file = root.join(name);
            std::fs::create_dir_all(file.parent().unwrap()).unwrap();
            std::fs::write(&file, b"synthetic fixture").unwrap();
            map.insert(
                name.to_owned(),
                serde_json::Value::String(sha256(&file).unwrap()),
            );
        }
        let manifest = root.join("manifest.json");
        std::fs::write(&manifest, serde_json::to_vec(&map).unwrap()).unwrap();
        assert!(verify_arena_manifest(&root, &manifest).is_ok());
        let service = root.join("scripts/spike-state-server.py");
        std::fs::write(&service, b"from spike_program_uart import ProgramUartBinding").unwrap();
        map.insert("scripts/spike-state-server.py".to_owned(), sha256(&service).unwrap().into());
        std::fs::write(&manifest, serde_json::to_vec(&map).unwrap()).unwrap();
        assert_eq!(verify_arena_manifest(&root, &manifest).unwrap_err(),
            "program UART helper is missing from manifest");
        let helper = root.join("tools/spike_program_uart.py");
        std::fs::write(&helper, b"synthetic UART helper").unwrap();
        map.insert("tools/spike_program_uart.py".to_owned(), sha256(&helper).unwrap().into());
        std::fs::write(&manifest, serde_json::to_vec(&map).unwrap()).unwrap();
        assert!(verify_arena_manifest(&root, &manifest).is_ok());
        // A service that imports the lockstep helper (renode-spike-prime#59) needs it packaged.
        std::fs::write(&service, b"from spike_program_uart import ProgramUartBinding\nimport spike_lockstep\n").unwrap();
        map.insert("scripts/spike-state-server.py".to_owned(), sha256(&service).unwrap().into());
        std::fs::write(&manifest, serde_json::to_vec(&map).unwrap()).unwrap();
        assert_eq!(verify_arena_manifest(&root, &manifest).unwrap_err(),
            "lockstep helper is missing from manifest");
        let lockstep = root.join("tools/spike_lockstep.py");
        std::fs::write(&lockstep, b"synthetic lockstep helper").unwrap();
        map.insert("tools/spike_lockstep.py".to_owned(), sha256(&lockstep).unwrap().into());
        std::fs::write(&manifest, serde_json::to_vec(&map).unwrap()).unwrap();
        assert!(verify_arena_manifest(&root, &manifest).is_ok());
        std::fs::write(&helper, b"changed UART helper").unwrap();
        assert_eq!(verify_arena_manifest(&root, &manifest).unwrap_err(),
            "arena support file digest mismatch");
        std::fs::write(&helper, b"synthetic UART helper").unwrap();
        std::fs::write(root.join("tools/spike_arena_mailbox.py"), b"changed helper").unwrap();
        assert_eq!(
            verify_arena_manifest(&root, &manifest).unwrap_err(),
            "arena support file digest mismatch"
        );
        map.insert(
            "../outside.py".to_owned(),
            serde_json::Value::String("a".repeat(64)),
        );
        std::fs::write(&manifest, serde_json::to_vec(&map).unwrap()).unwrap();
        assert_eq!(
            verify_arena_manifest(&root, &manifest).unwrap_err(),
            "arena manifest contains an unsupported file"
        );
        std::fs::remove_dir_all(root).unwrap();
    }
    #[cfg(unix)]
    #[test]
    fn local_image_capsule_survives_launch_and_cleans_after_child_reaping() {
        let executable = Path::new("/bin/sh");
        let digest = sha256(executable).unwrap();
        for reason in [TeardownReason::Reset, TeardownReason::ProjectClose, TeardownReason::AppExit] {
            let root = FlashFixture::new();
            let image = crate::spike_staged_image::StagedImage::create(&root.0, b"abcdefgh").unwrap();
            let path = image.path().to_owned();
            let supervisor = RenodeSupervisor::new();
            supervisor.start_verified_with_owned_image(executable, &digest,
                &["-c".into(), "sleep 30 & wait".into()], Path::new("."),
                LaunchBounds {timeout:Duration::from_secs(30),output_limit:1024,capture_uart:false},
                None, Some(image)).unwrap();
            assert!(path.exists());
            supervisor.teardown(reason);
            assert!(!path.exists());
        }
        let root = FlashFixture::new();
        let image = crate::spike_staged_image::StagedImage::create(&root.0, b"abcdefgh").unwrap();
        let path = image.path().to_owned();
        std::fs::write(&path, b"changed!").unwrap();
        let supervisor = RenodeSupervisor::new();
        let result = supervisor.start_verified_with_owned_image(executable,&digest,
            &["-c".into(),"sleep 30".into()],Path::new("."),
            LaunchBounds {timeout:Duration::from_secs(30),output_limit:1024,capture_uart:false},
            None,Some(image));
        assert_eq!(result.unwrap_err(),"local image capsule changed before launch");
        assert!(supervisor.session.lock().unwrap().is_none());
        assert!(!path.exists());
    }

    #[cfg(unix)]
    #[test]
    fn local_image_cleanup_follows_timeout_output_limit_and_normal_exit() {
        let executable = Path::new("/bin/sh");
        let digest = sha256(executable).unwrap();
        for (script, timeout, limit) in [
            ("sleep 30",Duration::from_millis(40),1024),
            ("while :; do printf 0123456789; done",Duration::from_secs(3),256),
            ("exit 0",Duration::from_secs(3),1024),
        ] {
            let root = FlashFixture::new();
            let image = crate::spike_staged_image::StagedImage::create(&root.0,b"abcdefgh").unwrap();
            let path = image.path().to_owned();
            let supervisor = RenodeSupervisor::new();
            supervisor.start_verified_with_owned_image(executable,&digest,
                &["-c".into(),script.into()],Path::new("."),
                LaunchBounds {timeout,output_limit:limit,capture_uart:false},None,Some(image)).unwrap();
            let done = supervisor.session.lock().unwrap().as_ref().unwrap().done.clone();
            let (lock,wake) = &*done;
            let finished = wake.wait_timeout_while(lock.lock().unwrap(),Duration::from_secs(4),|value| !*value).unwrap();
            assert!(*finished.0,"owned child cleanup did not complete");
            assert!(!path.exists());
        }
    }

}
