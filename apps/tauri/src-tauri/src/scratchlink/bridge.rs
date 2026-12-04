//! The Scratch-Link route WITHOUT a socket — the third way in.
//!
//! The extensions deliberately offer three connection paths (Web Bluetooth
//! direct, Scratch Link, and a user-run bridge) so that a transport failing on
//! one platform does not take the hardware with it. That only pays off if each
//! path can actually stand on its own, and the Scratch Link path stood on a
//! localhost WebSocket: `ws://127.0.0.1:20111`.
//!
//! A localhost WebSocket is not always available to a webview. CodePM and Scrub
//! — both of which drive real LEGO hardware from iOS today — cannot use one at
//! all: they load `https://scratch.mit.edu`, and WebKit blocks `ws://` from an
//! HTTPS origin as mixed content. Their answer is to replace the page's
//! `WebSocket` constructor and carry the SAME JSON-RPC over a native message
//! channel. This is that channel, for our app.
//!
//! Nothing here re-implements the protocol. `ble::dispatch` is already
//! transport-agnostic — it takes a frame and an `Outbound` sink — so the bridge
//! supplies a sink that emits Tauri events instead of writing WebSocket frames.
//! One implementation, two ways in; a divergence between them is impossible
//! rather than merely unlikely.
use std::sync::Arc;

use serde_json::json;
use tauri::{AppHandle, Emitter, State};
use tokio::sync::{mpsc, Mutex};
use tokio_tungstenite::tungstenite::Message;

use super::{ble, bt_dispatch, Outbound};

/// Base name for outbound events. A session suffix keeps late notifications
/// and close frames from reaching a replacement listener.
const EVENT: &str = "scratchlink://message";

/// The open bridge session: its outbound sink and WHICH transport it speaks.
///
/// The transport is not decoration. The socket route picks `ble` or `bt` from
/// the request path (`/scratch/ble` vs `/scratch/bt`) and they are different
/// backends entirely — BLE is btleplug/CoreBluetooth, BT is RFCOMM/MFi. A
/// bridge that sent everything to `ble::dispatch` would work for the BLE hubs
/// and silently break EV3 and NXT, which are exactly the devices that have no
/// other route on iOS.
#[derive(Clone)]
struct BridgeSession {
    id: Option<String>,
    out: Outbound,
    transport: Transport,
    ble: Arc<ble::SessionState>,
}

#[derive(Default)]
pub struct BridgeState(Mutex<Option<BridgeSession>>);

/// Which backend a bridge session talks to. Mirrors the socket route's own
/// path-based choice rather than inventing a second vocabulary.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Default)]
pub enum Transport {
    #[default]
    Ble,
    Bt,
}

/// Open the bridge and start pumping outbound frames to the webview.
/// Open the bridge for one transport. `kind` is "ble" or "bt" — the same
/// choice the socket route makes from the URL path.
#[tauri::command]
pub async fn scratchlink_bridge_open(
    app: AppHandle,
    state: State<'_, BridgeState>,
    kind: Option<String>,
    session_id: Option<String>,
) -> Result<(), String> {
    let transport = match kind.as_deref().unwrap_or("ble") {
        "bt" => Transport::Bt,
        "ble" => Transport::Ble,
        other => return Err(format!("unknown scratchlink transport: {other}")),
    };
    let event = session_id
        .as_ref()
        .map_or_else(|| EVENT.to_string(), |id| format!("{EVENT}/{id}"));
    let mut slot = state.0.lock().await;
    // The webview can reload without sending its old close command.
    if let Some(session) = slot
        .take()
        .filter(|session| session.transport == Transport::Ble)
    {
        ble::cleanup(&session.ble).await;
    }
    let (tx, mut rx) = mpsc::channel::<Message>(64);
    tauri::async_runtime::spawn(async move {
        while let Some(msg) = rx.recv().await {
            match msg {
                Message::Text(txt) => {
                    let _ = app.emit(&event, txt.to_string());
                }
                Message::Close(Some(frame)) => {
                    let _ = app.emit(
                        &event,
                        json!({
                            "code": u16::from(frame.code),
                            "reason": frame.reason
                        }),
                    );
                    break;
                }
                _ => {}
            }
        }
    });
    *slot = Some(BridgeSession {
        id: session_id,
        out: tx,
        transport,
        ble: Arc::new(ble::SessionState::default()),
    });
    log::info!("[scratchlink/bridge] open ({transport:?})");
    Ok(())
}

/// Hand one JSON-RPC frame to the same dispatcher the socket route uses.
#[tauri::command]
pub async fn scratchlink_bridge_send(
    state: State<'_, BridgeState>,
    frame: String,
    session_id: Option<String>,
) -> Result<(), String> {
    let session = state
        .0
        .lock()
        .await
        .as_ref()
        .filter(|session| session.id == session_id)
        .cloned();
    let Some(session) = session else {
        return Err("the Scratch Link bridge is not open".into());
    };
    match session.transport {
        Transport::Ble => ble::dispatch(&frame, &session.out, &session.ble).await,
        Transport::Bt => bt_dispatch(&frame, &session.out).await,
    }
    Ok(())
}

/// Close the bridge and release the adapter, as a socket close would.
#[tauri::command]
pub async fn scratchlink_bridge_close(
    state: State<'_, BridgeState>,
    session_id: Option<String>,
) -> Result<(), String> {
    let mut slot = state.0.lock().await;
    if slot
        .as_ref()
        .is_some_and(|session| session.id == session_id)
    {
        if let Some(session) = slot
            .take()
            .filter(|session| session.transport == Transport::Ble)
        {
            ble::cleanup(&session.ble).await;
        }
        log::info!("[scratchlink/bridge] closed");
    }
    Ok(())
}
