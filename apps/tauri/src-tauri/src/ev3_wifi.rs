//! App-Store-compliant native TCP transport for LEGO MINDSTORMS EV3 over Wi-Fi.
//!
//! Official LEGO EV3 firmware (with a supported USB Wi-Fi dongle plugged into
//! the brick's USB-A host port) listens on TCP port 5555 and accepts the exact
//! same length-prefixed EV3 Direct/System Command bytes as Bluetooth RFCOMM and
//! USB HID after a short `VMTP1.0` ASCII handshake:
//!
//!   Client -> EV3: `GET /target?sn=<serial> VMTP1.0\r\nProtocol: EV3\r\n\r\n`
//!   EV3 -> Client: `Accept:EV340\r\n\r\n`
//!
//! Because this uses standard local-network TCP (`NSLocalNetworkUsageDescription`)
//! rather than MFi `ExternalAccessory`, it works on iPadOS and macOS App Store
//! builds with zero MFi restrictions or extra bridge hardware.

use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use std::time::Duration;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpStream;
use tokio::sync::Mutex;

const DEFAULT_EV3_TCP_PORT: u16 = 5555;
const MAX_EV3_FRAME_BYTES: usize = 1024;
const CONNECT_TIMEOUT: Duration = Duration::from_secs(5);
const IO_TIMEOUT: Duration = Duration::from_secs(3);

static NEXT_SESSION_ID: AtomicU64 = AtomicU64::new(1);

#[derive(Default)]
pub struct Ev3WifiState {
    sessions: Mutex<HashMap<String, Arc<Mutex<TcpStream>>>>,
}

fn validate_host(host: &str) -> Result<&str, String> {
    let trimmed = host.trim();
    if trimmed.is_empty() || trimmed.len() > 253 {
        return Err("EV3 Wi-Fi host must be a non-empty hostname or IP address".into());
    }
    if trimmed.chars().any(|c| c.is_control() || c.is_whitespace()) {
        return Err("EV3 Wi-Fi host contains invalid characters".into());
    }
    Ok(trimmed)
}

fn build_handshake(serial: Option<&str>) -> String {
    let sn: String = serial
        .unwrap_or("001653000000")
        .chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .take(32)
        .collect();
    let sn = if sn.is_empty() {
        "001653000000".to_string()
    } else {
        sn
    };
    format!("GET /target?sn={sn} VMTP1.0\r\nProtocol: EV3\r\n\r\n")
}

async fn perform_handshake(stream: &mut TcpStream, serial: Option<&str>) -> Result<(), String> {
    let req = build_handshake(serial);
    tokio::time::timeout(IO_TIMEOUT, stream.write_all(req.as_bytes()))
        .await
        .map_err(|_| "EV3 Wi-Fi handshake write timed out".to_string())?
        .map_err(|e| format!("EV3 Wi-Fi handshake write failed: {e}"))?;

    let mut resp = Vec::with_capacity(64);
    let mut byte = [0u8; 1];
    tokio::time::timeout(IO_TIMEOUT, async {
        while resp.len() < 128 {
            stream
                .read_exact(&mut byte)
                .await
                .map_err(|e| format!("EV3 Wi-Fi handshake read failed: {e}"))?;
            resp.push(byte[0]);
            if resp.ends_with(b"\r\n\r\n") || resp.ends_with(b"\n\n") {
                break;
            }
        }
        Ok::<(), String>(())
    })
    .await
    .map_err(|_| "EV3 Wi-Fi handshake response timed out".to_string())??;

    let text = String::from_utf8_lossy(&resp);
    if !text.starts_with("Accept:EV3") {
        return Err(format!("Unexpected EV3 Wi-Fi handshake response: {:?}", text.trim()));
    }
    Ok(())
}

async fn exchange_frame(
    stream: &mut TcpStream,
    frame: &[u8],
    expect_reply: bool,
) -> Result<Vec<u8>, String> {
    if frame.len() < 2 || frame.len() > MAX_EV3_FRAME_BYTES {
        return Err(format!(
            "EV3 frame length {} out of valid range 2..={MAX_EV3_FRAME_BYTES}",
            frame.len()
        ));
    }
    let declared_len = u16::from_le_bytes([frame[0], frame[1]]) as usize;
    if declared_len + 2 != frame.len() {
        return Err(format!(
            "EV3 frame length prefix ({declared_len}) does not match payload length ({})",
            frame.len() - 2
        ));
    }

    tokio::time::timeout(IO_TIMEOUT, stream.write_all(frame))
        .await
        .map_err(|_| "EV3 Wi-Fi write timed out".to_string())?
        .map_err(|e| format!("EV3 Wi-Fi write failed: {e}"))?;

    if !expect_reply {
        return Ok(Vec::new());
    }

    let mut hdr = [0u8; 2];
    tokio::time::timeout(IO_TIMEOUT, stream.read_exact(&mut hdr))
        .await
        .map_err(|_| "EV3 Wi-Fi reply header timed out".to_string())?
        .map_err(|e| format!("EV3 Wi-Fi reply header read failed: {e}"))?;

    let reply_len = u16::from_le_bytes(hdr) as usize;
    if reply_len == 0 || reply_len + 2 > MAX_EV3_FRAME_BYTES {
        return Err(format!("Invalid EV3 Wi-Fi reply length: {reply_len}"));
    }

    let mut out = vec![0u8; reply_len + 2];
    out[0] = hdr[0];
    out[1] = hdr[1];
    tokio::time::timeout(IO_TIMEOUT, stream.read_exact(&mut out[2..]))
        .await
        .map_err(|_| "EV3 Wi-Fi reply body timed out".to_string())?
        .map_err(|e| format!("EV3 Wi-Fi reply body read failed: {e}"))?;

    Ok(out)
}

#[tauri::command]
pub async fn ev3_wifi_connect(
    state: tauri::State<'_, Ev3WifiState>,
    host: String,
    port: Option<u16>,
    serial: Option<String>,
) -> Result<String, String> {
    let host = validate_host(&host)?;
    let port = port.unwrap_or(DEFAULT_EV3_TCP_PORT);
    let addr = if host.contains(':') && !host.starts_with('[') {
        format!("[{host}]:{port}")
    } else {
        format!("{host}:{port}")
    };

    let mut stream = tokio::time::timeout(CONNECT_TIMEOUT, TcpStream::connect(&addr))
        .await
        .map_err(|_| format!("Timed out connecting to EV3 Wi-Fi at {addr}"))?
        .map_err(|e| format!("Failed to connect to EV3 Wi-Fi at {addr}: {e}"))?;
    let _ = stream.set_nodelay(true);

    perform_handshake(&mut stream, serial.as_deref()).await?;

    let id = format!("ev3-wifi-{}", NEXT_SESSION_ID.fetch_add(1, Ordering::Relaxed));
    state
        .sessions
        .lock()
        .await
        .insert(id.clone(), Arc::new(Mutex::new(stream)));
    Ok(id)
}

#[tauri::command]
pub async fn ev3_wifi_exchange(
    state: tauri::State<'_, Ev3WifiState>,
    session_id: String,
    frame: Vec<u8>,
    expect_reply: bool,
) -> Result<Vec<u8>, String> {
    let stream = {
        let map = state.sessions.lock().await;
        map.get(&session_id)
            .cloned()
            .ok_or_else(|| format!("Unknown EV3 Wi-Fi session: {session_id}"))?
    };
    let mut guard = stream.lock().await;
    exchange_frame(&mut guard, &frame, expect_reply).await
}

#[tauri::command]
pub async fn ev3_wifi_disconnect(
    state: tauri::State<'_, Ev3WifiState>,
    session_id: String,
) -> Result<(), String> {
    state.sessions.lock().await.remove(&session_id);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use tokio::net::TcpListener;

    #[tokio::test]
    async fn handshake_and_direct_command_roundtrip() {
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();

        let server = tokio::spawn(async move {
            let (mut sock, _) = listener.accept().await.unwrap();
            let mut req = vec![0u8; 64];
            let n = sock.read(&mut req).await.unwrap();
            let req_str = String::from_utf8_lossy(&req[..n]);
            assert!(req_str.starts_with("GET /target?sn=001653AABBCC VMTP1.0\r\nProtocol: EV3\r\n\r\n"));
            sock.write_all(b"Accept:EV340\r\n\r\n").await.unwrap();

            let mut hdr = [0u8; 2];
            sock.read_exact(&mut hdr).await.unwrap();
            let len = u16::from_le_bytes(hdr) as usize;
            let mut body = vec![0u8; len];
            sock.read_exact(&mut body).await.unwrap();
            assert_eq!(body[0], 0x01); // counter lo
            assert_eq!(body[1], 0x00); // counter hi
            assert_eq!(body[2], 0x00); // DIRECT_COMMAND_REPLY

            // Reply: len=4, counter=0x0001, DIRECT_REPLY(0x02), battery=85
            sock.write_all(&[0x04, 0x00, 0x01, 0x00, 0x02, 85])
                .await
                .unwrap();
        });

        let mut client = TcpStream::connect(addr).await.unwrap();
        perform_handshake(&mut client, Some("001653AABBCC")).await.unwrap();

        let cmd = vec![0x05, 0x00, 0x01, 0x00, 0x00, 0x01, 0x00];
        let reply = exchange_frame(&mut client, &cmd, true).await.unwrap();
        assert_eq!(reply, vec![0x04, 0x00, 0x01, 0x00, 0x02, 85]);

        server.await.unwrap();
    }

    #[test]
    fn rejects_mismatched_length_prefix() {
        let rt = tokio::runtime::Runtime::new().unwrap();
        rt.block_on(async {
            let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
            let addr = listener.local_addr().unwrap();
            let mut client = TcpStream::connect(addr).await.unwrap();
            let err = exchange_frame(&mut client, &[0x09, 0x00, 0x01, 0x00], false)
                .await
                .unwrap_err();
            assert!(err.contains("length prefix"));
        });
    }
}
