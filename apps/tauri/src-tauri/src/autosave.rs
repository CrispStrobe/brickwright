//! Autosave folder (desktop): Settings > Autosave & history.
//!
//! The web layer keeps every autosave version in its own IndexedDB; this module adds an
//! optional copy in a folder the user chose. As with project documents (fileio.rs), the
//! native folder picker is the only way a path enters: the web layer can ask to choose,
//! show or forget the folder, and hand over bytes plus a bare `.sb3` file name, but it never
//! names a path. Pruning selects matching project names with a recognized autosave timestamp.
//!
//! iPhone and iPad have no folder picker; "choosing" there turns on a fixed folder, the
//! app's Documents/Autosave, which the Files app shows under On My iPad › Brickwright
//! (`UIFileSharingEnabled` in Info.ios.plist).

use std::io::Write;
use std::path::{Path, PathBuf};

use tauri::{AppHandle, Manager};
#[cfg(desktop)]
use tauri_plugin_dialog::DialogExt;

const MAX_KEEP: usize = 200;
const MAX_BYTES: usize = 256 * 1024 * 1024;
const MARKER: &str = " autosave ";

fn setting_file(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join("autosave-folder.txt"))
}

fn stored_folder(app: &AppHandle) -> Option<PathBuf> {
    let text = std::fs::read_to_string(setting_file(app).ok()?).ok()?;
    let path = PathBuf::from(text.trim());
    path.is_dir().then_some(path)
}

/// Recognize both the original seconds-only timestamp and the current timestamp
/// with milliseconds and the IndexedDB version number.
fn autosave_name_parts(filename: &str) -> Option<(&str, &str)> {
    let (project, suffix) = filename.strip_suffix(".sb3")?.rsplit_once(MARKER)?;
    let bytes = suffix.as_bytes();
    if project.is_empty() || !(bytes.len() == 19 || (36..=40).contains(&bytes.len())) {
        return None;
    }
    let valid = bytes.iter().enumerate().all(|(index, byte)| match index {
        4 | 7 | 13 | 16 => *byte == b'-',
        10 => *byte == b'T',
        19 | 23 => *byte == b'_',
        _ => byte.is_ascii_digit(),
    });
    valid.then_some((project, suffix))
}

/// A bare filename with a recognized autosave suffix and no path separators.
fn valid_name(filename: &str) -> bool {
    !filename.is_empty()
        && filename.len() <= 160
        && autosave_name_parts(filename).is_some()
        && !filename.starts_with('.')
        && !filename
            .chars()
            .any(|c| matches!(c, '/' | '\\' | ':' | '\0') || c.is_control())
}

/// Keep the newest `keep` autosaves that share `filename`'s project prefix.
fn prune(folder: &Path, filename: &str, keep: usize) -> std::io::Result<()> {
    let Some((project, _)) = autosave_name_parts(filename) else {
        return Ok(());
    };
    let mut names: Vec<String> = std::fs::read_dir(folder)?
        .flatten()
        .filter(|entry| entry.file_type().is_ok_and(|kind| kind.is_file()))
        .filter_map(|entry| entry.file_name().into_string().ok())
        .filter(|name| autosave_name_parts(name).is_some_and(|(owner, _)| owner == project))
        .collect();
    // The suffix is an ISO timestamp, so name order is time order.
    names.sort();
    let excess = names.len().saturating_sub(keep);
    for name in names.into_iter().take(excess) {
        if let Err(error) = std::fs::remove_file(folder.join(name)) {
            if error.kind() != std::io::ErrorKind::NotFound {
                return Err(error);
            }
        }
    }
    Ok(())
}

fn write_version_file(path: &Path, bytes: &[u8]) -> std::io::Result<()> {
    let mut temporary = path.as_os_str().to_os_string();
    temporary.push(".tmp");
    let temporary = PathBuf::from(temporary);
    // Opening exclusively avoids following a file or link already placed at
    // this name. Only remove the temporary file if this write created it.
    let mut file = std::fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&temporary)?;
    let written = file.write_all(bytes).and_then(|_| file.sync_all());
    drop(file);
    let result = written.and_then(|_| std::fs::rename(&temporary, path));
    if result.is_err() {
        let _ = std::fs::remove_file(&temporary);
    }
    result
}

fn remember_folder(app: &AppHandle, folder: &Path) -> Result<(), String> {
    let setting = setting_file(app)?;
    if let Some(parent) = setting.parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    std::fs::write(&setting, folder.display().to_string()).map_err(|e| e.to_string())
}

/// How the folder is shown: its path, except on iOS, where the sandbox path means
/// nothing to a user and the Files app is where they find it.
#[cfg(not(target_os = "ios"))]
fn display(path: &Path) -> String {
    path.display().to_string()
}

#[cfg(target_os = "ios")]
fn display(_path: &Path) -> String {
    "Files › Brickwright › Autosave".into()
}

/// The chosen folder, for display; None when there is none (or it disappeared).
#[tauri::command]
pub fn autosave_folder(app: AppHandle) -> Option<String> {
    stored_folder(&app).map(|path| display(&path))
}

/// Mobile: no folder picker, so turn on the app's own Documents/Autosave folder.
#[cfg(mobile)]
#[tauri::command]
pub async fn choose_autosave_folder(app: AppHandle) -> Result<Option<String>, String> {
    let folder = app
        .path()
        .document_dir()
        .map_err(|e| e.to_string())?
        .join("Autosave");
    std::fs::create_dir_all(&folder).map_err(|e| e.to_string())?;
    remember_folder(&app, &folder)?;
    Ok(Some(display(&folder)))
}

#[cfg(desktop)]
#[tauri::command]
pub async fn choose_autosave_folder(app: AppHandle) -> Result<Option<String>, String> {
    let picker = app.clone();
    let picked =
        tauri::async_runtime::spawn_blocking(move || picker.dialog().file().blocking_pick_folder())
            .await
            .map_err(|e| e.to_string())?;
    let Some(folder) = picked else {
        return Ok(None);
    };
    let folder = folder.into_path().map_err(|e| e.to_string())?;
    remember_folder(&app, &folder)?;
    Ok(Some(display(&folder)))
}

#[tauri::command]
pub fn clear_autosave_folder(app: AppHandle) -> Result<(), String> {
    match std::fs::remove_file(setting_file(&app)?) {
        Err(error) if error.kind() != std::io::ErrorKind::NotFound => Err(error.to_string()),
        _ => Ok(()),
    }
}

/// Write one autosave into the chosen folder and prune that project's older ones.
#[tauri::command]
pub fn write_autosave(
    app: AppHandle,
    filename: String,
    bytes: Vec<u8>,
    keep: usize,
) -> Result<(), String> {
    if !valid_name(&filename) {
        return Err("invalid autosave file name".into());
    }
    if bytes.len() > MAX_BYTES {
        return Err("autosave is too large".into());
    }
    let folder = stored_folder(&app).ok_or("no autosave folder is chosen")?;
    let path = folder.join(&filename);
    write_version_file(&path, &bytes).map_err(|error| error.to_string())?;
    prune(&folder, &filename, keep.clamp(1, MAX_KEEP)).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_bare_marked_sb3_names_are_written() {
        assert!(valid_name("Robot autosave 2026-10-27T10-00-00.sb3"));
        assert!(valid_name(
            "Robot autosave 2026-10-27T10-00-00_004_000000000493.sb3"
        ));
        for bad in [
            "",
            "Robot.sb3",
            "Robot autosave draft.sb3",
            "Robot autosave 2026-10-27T10-00-00_004_draft.sb3",
            "Robot autosave 2026-10-27T10-00-00_004_3.sb3",
            "../Robot autosave 2026-10-27T10-00-00.sb3",
            "a/b autosave 1.sb3",
            "a\\b autosave 1.sb3",
            "C: autosave 1.sb3",
            ".hidden autosave 1.sb3",
            "Robot autosave 1.exe",
        ] {
            assert!(!valid_name(bad), "{bad:?} must be refused");
        }
    }

    #[test]
    fn pruning_keeps_the_newest_of_one_project_only() {
        let dir = std::env::temp_dir().join(format!("bw-autosave-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        for name in [
            "A autosave 2026-01-01T00-00-01.sb3",
            "A autosave 2026-01-01T00-00-02.sb3",
            "A autosave 2026-01-01T00-00-03_000_000000000001.sb3",
            "A autosave 2026-01-01T00-00-03_000_000000000002.sb3",
            "B autosave 2026-01-01T00-00-01.sb3",
            "A autosave 2025 review.sb3",
            "A autosave 2026-01-01T00-00-01_000_notes.sb3",
            "A notes.sb3",
        ] {
            std::fs::write(dir.join(name), b"x").unwrap();
        }
        prune(
            &dir,
            "A autosave 2026-01-01T00-00-03_000_000000000002.sb3",
            2,
        )
        .unwrap();
        let mut left: Vec<String> = std::fs::read_dir(&dir)
            .unwrap()
            .flatten()
            .map(|e| e.file_name().into_string().unwrap())
            .collect();
        left.sort();
        assert_eq!(
            left,
            [
                "A autosave 2025 review.sb3",
                "A autosave 2026-01-01T00-00-01_000_notes.sb3",
                "A autosave 2026-01-01T00-00-03_000_000000000001.sb3",
                "A autosave 2026-01-01T00-00-03_000_000000000002.sb3",
                "A notes.sb3",
                "B autosave 2026-01-01T00-00-01.sb3"
            ]
        );
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn an_existing_temporary_file_is_preserved_and_successful_writes_replace_atomically() {
        let dir = std::env::temp_dir().join(format!("bw-autosave-write-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("Robot autosave 2026-10-27T10-00-00.sb3");
        let temporary = dir.join("Robot autosave 2026-10-27T10-00-00.sb3.tmp");
        std::fs::write(&path, b"old version").unwrap();
        std::fs::write(&temporary, b"other writer").unwrap();
        assert_eq!(
            write_version_file(&path, b"new version")
                .unwrap_err()
                .kind(),
            std::io::ErrorKind::AlreadyExists
        );
        assert_eq!(std::fs::read(&path).unwrap(), b"old version");
        assert_eq!(std::fs::read(&temporary).unwrap(), b"other writer");
        std::fs::remove_file(&temporary).unwrap();
        write_version_file(&path, b"new version").unwrap();
        assert_eq!(std::fs::read(&path).unwrap(), b"new version");
        assert!(!temporary.exists());
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
