//! Local ScratchLink WebSocket server.
//!
//! The Brickwright web VM (scratch-vm `io/bt.js` and `io/ble.js`) connects to a
//! local Scratch-Link at `ws://127.0.0.1:20111/scratch/{bt,ble}` and speaks a
//! small JSON-RPC dialect. Because the web build already dials this URL, an
//! unmodified web bundle "just works" once this server is up — no per-platform
//! inject script on desktop.
//!
//!   BLE (`ble` module) → wired to `tauri-plugin-blec` (btleplug): covers all
//!        modern LEGO (SPIKE FW3.x, Essential, Boost, Powered-Up, WeDo, Technic,
//!        DUPLO, Mario).
//!   BTC (`bt_*` modules) → EV3 + legacy-firmware SPIKE. Implemented on every
//!        shipping target, one backend each, all speaking the same JSON-RPC
//!        surface (discover/connect/send → didDiscoverPeripheral/didReceiveMessage).
//!        The fenced block is `text` on purpose: an indented block after a blank
//!        line is a Rust doctest, and this table is not Rust.
//!
//! ```text
//! macOS    bt_macos.rs   + bt_macos.m IOBluetooth shim (built by build.rs)
//! Linux    bt_linux.rs     BlueZ via bluer, rfcomm feature
//! Windows  bt_windows.rs   WinRT. The OS exposes RFCOMM only for already-paired
//!                          devices, so discover enumerates paired SPP devices
//!                          rather than scanning.
//! Android  bt_android.rs   android.bluetooth via JNI. Bonded devices only, same
//!                          reason. RUNTIME-UNVERIFIED: needs a real device with a
//!                          paired EV3 to exercise, and BLUETOOTH_CONNECT at runtime.
//! iOS      bt_ios.rs     + bt_ios.m MFi ExternalAccessory shim. The accessory must
//!                          be paired in iOS Settings first.
//! ```
//!
//!   Any other target gets the no-op fallback at the bottom of this file, which
//!        only ACKs requests so the crate still builds. It is unreachable on every
//!        platform we ship — do not read it as "BTC is unimplemented".

mod ble;
mod ble_state;
// The same JSON-RPC, reachable without a socket. See bridge.rs for why a
// localhost WebSocket is not always available to a webview.
pub mod bridge;
#[cfg(target_os = "macos")]
mod bt_macos;
#[cfg(target_os = "linux")]
mod bt_linux;
#[cfg(target_os = "windows")]
mod bt_windows;
#[cfg(target_os = "android")]
mod bt_android;
#[cfg(all(target_os = "ios", feature = "ios-mfi"))]
mod bt_ios;

use std::sync::{Arc, Mutex};

use futures_util::{SinkExt, StreamExt};
// Used by the no-backend BT fallback and the tests; on macOS BT goes through
// bt_macos, leaving these otherwise unused.
#[allow(unused_imports)]
use serde_json::{json, Value};
use tokio::net::{TcpListener, TcpStream};
use tokio::sync::mpsc;
use tokio_tungstenite::tungstenite::handshake::server::{Request, Response};
use tokio_tungstenite::tungstenite::Message;

pub const SCRATCH_LINK_ADDR: &str = "127.0.0.1:20111";

/// Outbound sink to a connected web client: frames queued here are written to
/// the WebSocket. Clonable so async tasks and sync blec callbacks can push
/// responses and notifications back independently of the read loop.
pub type Outbound = mpsc::Sender<Message>;

/// Spawn the ScratchLink server on the Tauri async runtime. Non-blocking.
pub fn start() {
    tauri::async_runtime::spawn(async {
        if let Err(e) = serve().await {
            log::error!("[scratchlink] server exited: {e}");
        }
    });
}

async fn serve() -> std::io::Result<()> {
    let listener = TcpListener::bind(SCRATCH_LINK_ADDR).await?;
    log::info!("[scratchlink] listening on ws://{SCRATCH_LINK_ADDR}/scratch/{{bt,ble}}");
    serve_on(listener).await
}

/// Accept loop over an already-bound listener. Split out so integration tests
/// can drive the server on an ephemeral port.
async fn serve_on(listener: TcpListener) -> std::io::Result<()> {
    loop {
        let (stream, peer) = listener.accept().await?;
        tokio::spawn(async move {
            if let Err(e) = handle_conn(stream).await {
                log::warn!("[scratchlink] connection {peer} closed: {e}");
            }
        });
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Transport {
    Bt,
    Ble,
    Unknown,
}

// The handshake callback's Err type (`http::Response`) is fixed by tungstenite's
// API, so we can't shrink it — allow the large-err lint for this fn.
#[allow(clippy::result_large_err)]
async fn handle_conn(stream: TcpStream) -> Result<(), tokio_tungstenite::tungstenite::Error> {
    // Capture the request path during the handshake to route bt vs ble.
    let path_slot: Arc<Mutex<String>> = Arc::new(Mutex::new(String::new()));
    let path_capture = Arc::clone(&path_slot);
    let ws = tokio_tungstenite::accept_hdr_async(stream, move |req: &Request, res: Response| {
        *path_capture.lock().unwrap() = req.uri().path().to_string();
        Ok(res)
    })
    .await?;

    let transport = match path_slot.lock().unwrap().as_str() {
        p if p.ends_with("/bt") => Transport::Bt,
        p if p.ends_with("/ble") => Transport::Ble,
        _ => Transport::Unknown,
    };
    log::info!("[scratchlink] client connected ({transport:?})");

    let (mut ws_write, mut ws_read) = ws.split();
    let ble_session = ble::SessionState::default();

    // Single writer task owns the sink; everything else sends via `out`.
    let (out, mut out_rx) = mpsc::channel::<Message>(64);
    let writer = tokio::spawn(async move {
        while let Some(msg) = out_rx.recv().await {
            if ws_write.send(msg).await.is_err() {
                break;
            }
        }
    });

    let read_result = loop {
        match ws_read.next().await {
            Some(Ok(msg)) => match msg {
                Message::Text(txt) => match transport {
                    Transport::Ble => ble::dispatch(&txt, &out, &ble_session).await,
                    Transport::Bt => bt_dispatch(&txt, &out).await,
                    Transport::Unknown => log::warn!("[scratchlink] frame on unknown path: {txt}"),
                },
                Message::Ping(p) => {
                    let _ = out.send(Message::Pong(p)).await;
                }
                Message::Close(_) => break Ok(()),
                _ => {}
            },
            Some(Err(e)) => break Err(e),
            None => break Ok(()),
        }
    };

    if transport == Transport::Ble {
        ble::cleanup(&ble_session).await;
    }
    #[cfg(target_os = "macos")]
    if transport == Transport::Bt {
        bt_macos::cleanup();
    }
    #[cfg(target_os = "linux")]
    if transport == Transport::Bt {
        bt_linux::cleanup().await;
    }
    #[cfg(target_os = "windows")]
    if transport == Transport::Bt {
        bt_windows::cleanup();
    }
    #[cfg(target_os = "android")]
    if transport == Transport::Bt {
        bt_android::cleanup();
    }
    #[cfg(all(target_os = "ios", feature = "ios-mfi"))]
    if transport == Transport::Bt {
        bt_ios::cleanup();
    }
    writer.abort();
    log::info!("[scratchlink] client disconnected ({transport:?})");
    read_result
}

/// BTC/SPP dispatch — one real RFCOMM backend per shipping target (EV3 + legacy
/// SPIKE). See the module header for per-platform behaviour and caveats.
#[cfg(target_os = "macos")]
async fn bt_dispatch(txt: &str, out: &Outbound) {
    if option_env!("BW_DISTRIBUTION_CHANNEL") == Some("apple-app-store") {
        bt_unavailable_reply(
            txt,
            out,
            "Classic Bluetooth RFCOMM is unavailable in the Mac App Store sandbox; use BLE or the direct download build",
        ).await;
        return;
    }
    bt_macos::dispatch(txt, out).await;
}

#[cfg(target_os = "linux")]
async fn bt_dispatch(txt: &str, out: &Outbound) {
    bt_linux::dispatch(txt, out).await;
}

#[cfg(target_os = "windows")]
async fn bt_dispatch(txt: &str, out: &Outbound) {
    bt_windows::dispatch(txt, out).await;
}

#[cfg(target_os = "android")]
async fn bt_dispatch(txt: &str, out: &Outbound) {
    bt_android::dispatch(txt, out).await;
}

#[cfg(all(target_os = "ios", feature = "ios-mfi"))]
async fn bt_dispatch(txt: &str, out: &Outbound) {
    bt_ios::dispatch(txt, out).await;
}

#[cfg(all(target_os = "ios", not(feature = "ios-mfi")))]
async fn bt_dispatch(txt: &str, out: &Outbound) {
    bt_unavailable_reply(
        txt,
        out,
        "Classic Bluetooth (MFi ExternalAccessory) is disabled in iOS App Store builds; use BLE hubs",
    ).await;
}

#[allow(dead_code)]
async fn bt_unavailable_reply(txt: &str, out: &Outbound, message: &str) {
    let Ok(req) = serde_json::from_str::<Value>(txt) else {
        return;
    };
    if let Some(id) = req.get("id") {
        let reply = json!({
            "jsonrpc": "2.0",
            "id": id,
            "error": { "code": -32000, "message": message }
        });
        let _ = out.send(Message::Text(reply.to_string())).await;
    }
}

/// No-op BTC fallback for targets with no RFCOMM backend. Every platform we ship
/// (macOS/Linux/Windows/Android/iOS) has a real one above; this exists so the crate
/// still builds elsewhere. `bt_fallback_acks_requests` reaches this path only on
/// such a target — on a shipping one it exercises that platform's real backend.
#[cfg(not(any(
    target_os = "macos",
    target_os = "linux",
    target_os = "windows",
    target_os = "android",
    target_os = "ios"
)))]
async fn bt_dispatch(txt: &str, out: &Outbound) {
    let req: Value = match serde_json::from_str(txt) {
        Ok(v) => v,
        Err(e) => {
            log::warn!("[scratchlink/bt] bad JSON: {e}");
            return;
        }
    };
    let method = req.get("method").and_then(Value::as_str).unwrap_or("");
    log::info!("[scratchlink/bt] ◀ {method} (no RFCOMM backend for this target)");
    if let Some(id) = req.get("id").cloned() {
        let reply = json!({ "jsonrpc": "2.0", "id": id, "result": Value::Null });
        let _ = out.send(Message::Text(reply.to_string())).await;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tokio_tungstenite::connect_async;

    async fn spawn() -> u16 {
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let port = listener.local_addr().unwrap().port();
        tokio::spawn(async move {
            let _ = serve_on(listener).await;
        });
        port
    }

    async fn roundtrip(path: &str, request: &str) -> Value {
        let expected_id: Value = serde_json::from_str::<Value>(request).unwrap()["id"].clone();
        let port = spawn().await;
        let (mut ws, _) = connect_async(format!("ws://127.0.0.1:{port}{path}"))
            .await
            .unwrap();
        ws.send(Message::Text(request.to_string())).await.unwrap();
        // Discovery notifications can arrive before the JSON-RPC reply.
        loop {
            let msg = ws.next().await.unwrap().unwrap();
            let value: Value = serde_json::from_str(msg.to_text().unwrap()).unwrap();
            if value.get("id") == Some(&expected_id) {
                return value;
            }
        }
    }

    #[tokio::test]
    async fn ble_ping_returns_42() {
        let v = roundtrip("/scratch/ble", r#"{"jsonrpc":"2.0","id":1,"method":"ping"}"#).await;
        assert_eq!(v["id"], 1);
        assert_eq!(v["result"], 42);
    }

    // The two calls the OFFICIAL Scratch Link answers on its base Session
    // (scratch-link macOS/Sources/scratch-link/Session.swift), which every
    // session type inherits. We answered neither until 2026-08-28, so a client
    // written against the real thing could ask something it is entitled to ask
    // and be told "unknown method". Both are answered before the BLE handler is
    // touched, so these tests need no adapter.
    #[tokio::test]
    async fn get_version_reports_the_network_protocol_version() {
        let v = roundtrip("/scratch/ble", r#"{"jsonrpc":"2.0","id":7,"method":"getVersion"}"#).await;
        assert_eq!(v["id"], 7);
        // 1.2 is upstream's NetworkProtocolVersion. This is deliberately NOT
        // the app version: same key, different number, silently wrong.
        assert_eq!(v["result"]["protocol"], "1.2");
    }

    #[tokio::test]
    async fn ping_me_acknowledges_before_sending_a_ping_with_its_own_id() {
        let port = spawn().await;
        let (mut ws, _) = connect_async(format!("ws://127.0.0.1:{port}/scratch/ble"))
            .await
            .unwrap();
        let mut previous_ping_id = None;
        for request_id in ["first", "second"] {
            let request = json!({"jsonrpc": "2.0", "id": request_id, "method": "pingMe"});
            ws.send(Message::Text(request.to_string())).await.unwrap();

            let response = ws.next().await.unwrap().unwrap();
            let response: Value = serde_json::from_str(response.to_text().unwrap()).unwrap();
            assert_eq!(response["id"], request_id);
            assert_eq!(response["result"], "willPing");

            let ping = ws.next().await.unwrap().unwrap();
            let ping: Value = serde_json::from_str(ping.to_text().unwrap()).unwrap();
            assert_eq!(ping["method"], "ping");
            let id = ping["id"].as_str().unwrap();
            assert_ne!(id, request_id);
            assert_ne!(previous_ping_id.as_deref(), Some(id));
            previous_ping_id = Some(id.to_string());

            let pong = json!({"jsonrpc": "2.0", "id": id, "result": 42});
            ws.send(Message::Text(pong.to_string())).await.unwrap();
        }

        let request = json!({"jsonrpc": "2.0", "id": 8, "method": "ping"});
        ws.send(Message::Text(request.to_string())).await.unwrap();
        let reply = ws.next().await.unwrap().unwrap();
        let reply: Value = serde_json::from_str(reply.to_text().unwrap()).unwrap();
        assert_eq!(reply["id"], 8);
        assert_eq!(reply["result"], 42);
    }

    #[tokio::test]
    async fn bt_fallback_acks_requests() {
        let v = roundtrip(
            "/scratch/bt",
            r#"{"jsonrpc":"2.0","id":5,"method":"discover","params":{}}"#,
        )
        .await;
        assert_eq!(v["id"], 5);
        assert!(v.get("result").is_some());
    }

    #[tokio::test]
    async fn ble_without_handler_errors_gracefully() {
        // No Tauri plugin is initialized in unit tests, so get_handler() fails.
        // The bridge must return a JSON-RPC error rather than panicking.
        let v = roundtrip(
            "/scratch/ble",
            r#"{"jsonrpc":"2.0","id":9,"method":"connect","params":{"peripheralId":"x"}}"#,
        )
        .await;
        assert_eq!(v["id"], 9);
        assert!(v.get("error").is_some());
    }

    #[tokio::test]
    async fn unknown_ble_method_errors() {
        let v = roundtrip("/scratch/ble", r#"{"jsonrpc":"2.0","id":2,"method":"bogus"}"#).await;
        assert_eq!(v["id"], 2);
        assert!(v.get("error").is_some());
    }
}
