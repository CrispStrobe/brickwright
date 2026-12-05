//! BLE transport: bridges the ScratchLink JSON-RPC surface (as spoken by the
//! web VM's `scratch-vm/src/io/ble.js`) onto `tauri-plugin-blec` (btleplug).
//!
//! Web → native requests:  discover / connect / write / read / startNotifications / ping
//! Native → web notifications: didDiscoverPeripheral / characteristicDidChange
//!
//! Brickwright advertises adapter state and extensions through `getStatus`.
//! Its `disconnect` RPC releases GATT while preserving the discovery session.
//! The Web Bluetooth shim uses the characteristic metadata in our
//! `getServices` reply when it is available.
//!
//! GATT addresses pair the service UUID with the characteristic UUID. The
//! native notification stream carries only the characteristic UUID, so
//! subscriptions require that UUID to identify one endpoint on the device.

use base64::{engine::general_purpose::STANDARD as B64, Engine};
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet, VecDeque};
use std::future::Future;
use std::sync::{
    atomic::{AtomicBool, AtomicUsize, Ordering},
    Arc, Mutex, Weak,
};
use std::time::Duration;
use tokio::sync::{mpsc, watch};
use tokio_tungstenite::tungstenite::{
    protocol::{frame::coding::CloseCode, CloseFrame},
    Message,
};
use uuid::Uuid;

use tauri_plugin_blec::models::{BleDevice, ScanFilter, Service, WriteType};
use tauri_plugin_blec::Error as BleError;

use super::Outbound;

/// Security state owned by one Scratch-Link client.
///
/// Keeping this beside the WebSocket/bridge session matters: a second client
/// must not inherit the services declared by the first one. The radio backend
/// is process-wide, but permission to address a GATT service is not.
#[derive(Default)]
pub struct SessionState {
    next_ping: AtomicUsize,
    discovery: Mutex<ClientDiscovery>,
    connection: Arc<ConnectionState>,
    peripheral: Arc<Mutex<Option<ConnectedPeripheral>>>,
}

#[derive(Default)]
struct ClientDiscovery {
    current: Option<Arc<Discovery>>,
    selections: HashMap<String, HashSet<Uuid>>,
    forgotten: HashSet<String>,
}

struct Discovery {
    scan_id: Option<u64>,
    allowed_services: HashSet<Uuid>,
    // A superseded or closed discovery cannot report new devices.
    reported: Mutex<Option<HashMap<String, ReportedAdvertisement>>>,
    stopped: watch::Sender<bool>,
}

struct ReportedAdvertisement {
    name: String,
    rssi: i16,
}

const SELECTION_UNAVAILABLE: i32 = -32001;
const UNAVAILABLE_PERIPHERAL: &str = "invalid peripheralId: ";

impl Discovery {
    fn notification(&self, method: &str, mut params: Value) -> Message {
        if let Some(scan_id) = self.scan_id {
            params["scanId"] = json!(scan_id);
        }
        Message::Text(json!({"jsonrpc": "2.0", "method": method, "params": params}).to_string())
    }

    fn cancel(&self) {
        if let Ok(mut reported) = self.reported.lock() {
            *reported = None;
            self.stopped.send_replace(true);
        }
    }

    fn stop(&self, selection: Option<&str>) -> Result<bool, String> {
        let mut reported = self.reported.lock().map_err(|error| error.to_string())?;
        if *self.stopped.borrow() {
            return Ok(false);
        }
        if let Some(address) = selection {
            let devices = reported
                .as_mut()
                .filter(|devices| devices.contains_key(address))
                .ok_or_else(|| format!("{UNAVAILABLE_PERIPHERAL}{address}"))?;
            devices.retain(|device, _| device == address);
        } else {
            *reported = None;
        }
        self.stopped.send_replace(true);
        Ok(true)
    }

    async fn until_stopped<T>(&self, task: impl Future<Output = T>) -> Option<T> {
        let mut stopped = self.stopped.subscribe();
        tokio::select! {
            biased;
            _ = stopped.wait_for(|stopped| *stopped) => None,
            result = task => Some(result),
        }
    }

    fn was_reported(&self, address: &str) -> bool {
        self.reported.lock().is_ok_and(|reported| {
            reported
                .as_ref()
                .is_some_and(|devices| devices.contains_key(address))
        })
    }

    // Returns false if the report needs to be retried when the client drains.
    fn report_device(&self, out: &Outbound, device: &BleDevice) -> bool {
        let Ok(mut reported) = self.reported.lock() else {
            return true;
        };
        let Some(devices) = reported.as_mut() else {
            return true;
        };
        if *self.stopped.borrow() {
            return true;
        }
        // Scratch Link uses 127 for unknown RSSI and expects a numeric value.
        let rssi = device.rssi.unwrap_or(127);
        let method = match devices.get(&device.address) {
            None => "didDiscoverPeripheral",
            Some(last)
                if self.scan_id.is_some() && (last.name != device.name || last.rssi != rssi) =>
            {
                "didUpdatePeripheral"
            }
            Some(_) => return true,
        };
        // Authorize an address and remember its data only when we can queue the report.
        let Ok(permit) = out.try_reserve() else {
            return false;
        };
        devices.insert(
            device.address.clone(),
            ReportedAdvertisement {
                name: device.name.clone(),
                rssi,
            },
        );
        if method == "didDiscoverPeripheral" {
            log::info!(
                "[scratchlink/ble] discovered {} ({})",
                device.name,
                device.address
            );
        }
        permit.send(self.notification(
            method,
            json!({"peripheralId": device.address, "name": device.name, "rssi": rssi}),
        ));
        true
    }

    fn withdraw_device(&self, address: &str) -> bool {
        self.reported.lock().is_ok_and(|mut reported| {
            !*self.stopped.borrow()
                && reported
                    .as_mut()
                    .is_some_and(|devices| devices.remove(address).is_some())
        })
    }

    async fn finish(&self, out: &Outbound) {
        let Ok(permit) = out.reserve().await else {
            return;
        };
        let Ok(reported) = self.reported.lock() else {
            return;
        };
        if let Some(devices) = reported.as_ref().filter(|_| !*self.stopped.borrow()) {
            permit.send(self.notification(
                "discoverDidFinish",
                json!({"count": devices.len()}),
            ));
        }
    }

    async fn notify(&self, out: &Outbound, method: &str, params: Value) {
        let Ok(permit) = out.reserve().await else {
            return;
        };
        self.send_notification(permit, method, params);
    }

    fn send_notification(&self, permit: mpsc::Permit<'_, Message>, method: &str, params: Value) {
        let Ok(reported) = self.reported.lock() else {
            return;
        };
        if reported.is_some() && !*self.stopped.borrow() {
            permit.send(self.notification(method, params));
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Hash)]
struct GattEndpoint {
    service: Uuid,
    characteristic: Uuid,
}

impl GattEndpoint {
    fn parse(params: &Value) -> Result<Self, String> {
        Ok(Self {
            service: parse_uuid(params.get("serviceId"))?,
            characteristic: parse_uuid(params.get("characteristicId"))?,
        })
    }

    fn require_unique_notification(&self, services: &[Service]) -> Result<(), String> {
        let mut endpoints = services.iter().flat_map(|service| {
            service
                .characteristics
                .iter()
                .filter_map(move |characteristic| {
                    (characteristic.uuid == self.characteristic).then_some(service.uuid)
                })
        });
        let Some(service) = endpoints.next() else {
            return Err("Bluetooth notification characteristic is unavailable".into());
        };
        if endpoints.next().is_some() {
            return Err(format!(
                "Bluetooth notifications are unavailable for {} because it appears in multiple endpoints",
                self.characteristic
            ));
        }
        if service != self.service {
            return Err(
                "Bluetooth notification characteristic is unavailable in the requested service"
                    .into(),
            );
        }
        Ok(())
    }
}

struct ConnectedPeripheral {
    address: String,
    allowed_services: HashSet<Uuid>,
    services: Option<Vec<Service>>,
    notifications: HashMap<GattEndpoint, NotificationSubscription>,
    disconnect_tokens: HashSet<u64>,
}

// The adapter can already have queued a callback when unsubscribe completes.
// Dropping the entry closes its gate before the stop reply is sent.
struct NotificationSubscription {
    active: watch::Sender<bool>,
}

impl Drop for NotificationSubscription {
    fn drop(&mut self) {
        self.active.send_replace(false);
    }
}

#[derive(Default)]
struct ConnectionState {
    owned: AtomicBool,
    disconnecting: AtomicBool,
    closed: AtomicBool,
    notification_queue_drops: AtomicUsize,
}

// blec has one process-wide connection. A GATT operation holds this lock
// from the ownership check through its last native call, so a reconnect
// cannot change the peripheral underneath the operation.
static ADAPTER_CONNECTION: tokio::sync::Mutex<()> = tokio::sync::Mutex::const_new(());

impl SessionState {
    fn require_connection(&self) -> Result<(), String> {
        if self.connection.closed.load(Ordering::Acquire) {
            Err("Bluetooth session closed".into())
        } else if self.connection.owned.load(Ordering::Acquire) {
            Ok(())
        } else {
            Err("Bluetooth session has no connected peripheral".into())
        }
    }

    fn has_connected_services(&self) -> Result<bool, String> {
        let peripheral = self.peripheral.lock().map_err(|error| error.to_string())?;
        Ok(peripheral
            .as_ref()
            .is_some_and(|device| device.services.is_some()))
    }

    fn connected_services(&self, params: &Value) -> Result<Value, String> {
        let peripheral = self.peripheral.lock().map_err(|e| e.to_string())?;
        let peripheral = peripheral.as_ref().ok_or("Bluetooth services are unavailable")?;
        if let Some(address) = params.get("peripheralId").and_then(Value::as_str) {
            if !address.eq_ignore_ascii_case(&peripheral.address) {
                return Err("peripheralId does not match the connected Bluetooth peripheral".into());
            }
        }
        let services = peripheral
            .services
            .as_ref()
            .ok_or("Bluetooth services are unavailable")?;
        let visible: Vec<_> = services
            .iter()
            .filter(|service| peripheral.allowed_services.contains(&service.uuid))
            .collect();
        if params
            .get("includeAllowedServices")
            .and_then(Value::as_bool)
            == Some(true)
        {
            let mut allowed: Vec<_> = peripheral.allowed_services.iter().copied().collect();
            allowed.sort_unstable();
            return Ok(json!({"services": visible, "allowedServices": allowed}));
        }
        Ok(json!(visible))
    }

    /// The filters for the next selection are separate from the permissions
    /// already granted to the connected peripheral.
    fn begin_discovery(
        &self,
        params: &Value,
        specs: &[ScanFilterSpec],
    ) -> Result<Arc<Discovery>, String> {
        let mut allowed: HashSet<Uuid> = specs
            .iter()
            .flat_map(|filter| filter.services.iter().copied())
            .collect();
        if let Some(optional) = params.get("optionalServices") {
            let optional = optional
                .as_array()
                .ok_or("optionalServices must be an array")?;
            for service in optional {
                allowed.insert(parse_uuid(Some(service))?);
            }
        }
        let scan = Arc::new(Discovery {
            scan_id: params.get("scanId").and_then(Value::as_u64),
            allowed_services: allowed,
            reported: Mutex::new(Some(HashMap::new())),
            stopped: watch::Sender::new(false),
        });
        let mut discovery = self.discovery.lock().map_err(|e| e.to_string())?;
        if self.connection.closed.load(Ordering::Acquire) {
            return Err("Bluetooth session closed".into());
        }
        if let Some(previous) = discovery.current.replace(Arc::clone(&scan)) {
            previous.cancel();
        }
        Ok(scan)
    }

    fn stop_discovery(&self, scan_id: u64, selection: Option<&str>) -> Result<(), String> {
        let mut discovery = self.discovery.lock().map_err(|error| error.to_string())?;
        let Some(scan) = discovery
            .current
            .as_ref()
            .filter(|scan| scan.scan_id == Some(scan_id))
        else {
            return match selection {
                Some(address) => Err(format!("{UNAVAILABLE_PERIPHERAL}{address}")),
                None => Ok(()),
            };
        };
        if scan.stop(selection)? {
            if let Some(address) = selection {
                let allowed = scan.allowed_services.clone();
                let mut connected = self.peripheral.lock().map_err(|error| error.to_string())?;
                discovery.forgotten.remove(address);
                discovery
                    .selections
                    .entry(address.to_string())
                    .or_default()
                    .extend(allowed.iter().copied());
                if self.connection.owned.load(Ordering::Acquire) {
                    if let Some(peripheral) = connected
                        .as_mut()
                        .filter(|device| device.address == address)
                    {
                        peripheral.allowed_services.extend(allowed);
                    }
                }
            }
        } else if let Some(address) = selection {
            // A repeated confirmation is valid only for a selection still held by this session.
            if !scan.was_reported(address) || !discovery.selections.contains_key(address) {
                return Err(format!("{UNAVAILABLE_PERIPHERAL}{address}"));
            }
        }
        Ok(())
    }

    fn connection_allowance(&self, address: &str) -> Result<HashSet<Uuid>, String> {
        let discovery = self.discovery.lock().map_err(|e| e.to_string())?;
        if let Some(allowed) = discovery.selections.get(address) {
            return Ok(allowed.clone());
        }
        if discovery.forgotten.contains(address) {
            return Err(format!("invalid peripheralId: {address}"));
        }
        match discovery.current.as_ref() {
            Some(scan) if scan.was_reported(address) => Ok(scan.allowed_services.clone()),
            Some(_) => Err(format!("invalid peripheralId: {address}")),
            // Allow direct reconnects without granting undeclared services.
            None => Ok(HashSet::new()),
        }
    }

    fn has_confirmed_selection(&self, address: &str) -> bool {
        self.discovery
            .lock()
            .is_ok_and(|discovery| discovery.selections.contains_key(address))
    }

    // The adapter lock serializes forgetting with connect and selection confirmation.
    async fn forget_device(
        &self,
        address: &str,
        disconnect: impl Future<Output = Result<(), String>>,
    ) -> Result<(), String> {
        if !self.has_confirmed_selection(address) {
            return Ok(());
        }
        let owns_peripheral = self.connection.owned.load(Ordering::Acquire)
            && self
                .peripheral
                .lock()
                .map_err(|error| error.to_string())?
                .as_ref()
                .is_some_and(|peripheral| peripheral.address == address);
        if owns_peripheral {
            self.disconnect_peripheral(address, None, disconnect)
                .await?;
        }
        let mut discovery = self.discovery.lock().map_err(|error| error.to_string())?;
        discovery.selections.remove(address);
        // Keep this address out of the provisional scan fallback until it is selected again.
        discovery.forgotten.insert(address.to_string());
        Ok(())
    }

    fn prepare_connection(&self, address: &str) -> Result<(), String> {
        let allowed_services = self.connection_allowance(address)?;
        *self.peripheral.lock().map_err(|e| e.to_string())? = Some(ConnectedPeripheral {
            address: address.to_string(),
            allowed_services,
            services: None,
            notifications: HashMap::new(),
            disconnect_tokens: HashSet::new(),
        });
        Ok(())
    }

    fn watch_peripheral_drop(&self, token: Option<u64>) -> Result<(), String> {
        if let Some(token) = token {
            let mut peripheral = self.peripheral.lock().map_err(|e| e.to_string())?;
            peripheral
                .as_mut()
                .ok_or("Bluetooth connection was lost")?
                .disconnect_tokens
                .insert(token);
        }
        Ok(())
    }

    // The adapter lock serializes release with connect and all GATT calls.
    // Keep discovery grants on this client while retiring the GATT connection.
    async fn disconnect_peripheral(
        &self,
        address: &str,
        disconnect_token: Option<u64>,
        disconnect: impl Future<Output = Result<(), String>>,
    ) -> Result<(), String> {
        {
            let peripheral = self.peripheral.lock().map_err(|e| e.to_string())?;
            // The radio may have dropped the link before the release RPC arrived.
            if !self.connection.owned.load(Ordering::Acquire) {
                return Ok(());
            }
            let target = peripheral
                .as_ref()
                .filter(|peripheral| peripheral.address.eq_ignore_ascii_case(address));
            if let Some(token) = disconnect_token {
                // A cancelled attempt may have failed while another device was active.
                if !target.is_some_and(|peripheral| peripheral.disconnect_tokens.contains(&token)) {
                    return Ok(());
                }
            } else if target.is_none() {
                return Err("peripheralId does not match the connected Bluetooth peripheral".into());
            }
            self.connection.disconnecting.store(true, Ordering::Release);
        }
        let result = disconnect.await;
        self.connection
            .disconnecting
            .store(false, Ordering::Release);
        if self.connection.owned.load(Ordering::Acquire) {
            result?;
        }
        self.connection.owned.store(false, Ordering::Release);
        *self.peripheral.lock().map_err(|e| e.to_string())? = None;
        Ok(())
    }

    fn set_connected_services(&self, services: Vec<Service>) -> Result<(), String> {
        self.require_connection()?;
        let mut peripheral = self.peripheral.lock().map_err(|e| e.to_string())?;
        let peripheral = peripheral
            .as_mut()
            .ok_or("Bluetooth connection was not prepared")?;
        peripheral.services = Some(services);
        Ok(())
    }

    // Called under ADAPTER_CONNECTION. Keep ownership if native teardown
    // fails so the next attempt can retry cleanup before touching the radio.
    async fn initialize_connection(
        &self,
        address: &str,
        token: Option<u64>,
        initialize: impl Future<Output = Result<Vec<Service>, String>>,
        release: impl Future<Output = Result<(), String>>,
    ) -> Result<(), String> {
        if self.connection.closed.load(Ordering::Acquire) {
            return Err("Bluetooth session closed".into());
        }
        self.prepare_connection(address)?;
        self.watch_peripheral_drop(token)?;
        self.connection.owned.store(true, Ordering::Release);
        let result = initialize
            .await
            .and_then(|services| self.set_connected_services(services));
        if result.is_err() {
            if let Err(error) = self.disconnect_peripheral(address, token, release).await {
                log::warn!("[scratchlink/ble] could not release a failed connection: {error}");
            }
        }
        result
    }

    fn with_subscriptions<T>(
        &self,
        operation: impl FnOnce(&mut HashMap<GattEndpoint, NotificationSubscription>) -> T,
    ) -> Result<T, String> {
        let mut peripheral = self.peripheral.lock().map_err(|e| e.to_string())?;
        let peripheral = peripheral
            .as_mut()
            .ok_or("Bluetooth connection was not prepared")?;
        Ok(operation(&mut peripheral.notifications))
    }

    // GATT dispatch holds ADAPTER_CONNECTION throughout each change, including
    // the native call. A failed operation leaves the last confirmed state.
    async fn start_notifications<F>(
        &self,
        endpoint: GattEndpoint,
        register: impl FnOnce(watch::Receiver<bool>) -> F,
    ) -> Result<(), String>
    where
        F: std::future::Future<Output = Result<(), String>>,
    {
        if self.with_subscriptions(|subscriptions| subscriptions.contains_key(&endpoint))? {
            return Ok(());
        }
        let (active, gate) = watch::channel(true);
        let subscription = NotificationSubscription { active };
        register(gate).await?;
        self.require_connection()?;
        self.with_subscriptions(|subscriptions| {
            subscriptions.insert(endpoint, subscription);
        })
    }

    async fn stop_notifications(
        &self,
        endpoint: GattEndpoint,
        unsubscribe: impl std::future::Future<Output = Result<(), String>>,
    ) -> Result<(), String> {
        if !self.with_subscriptions(|subscriptions| subscriptions.contains_key(&endpoint))? {
            return Ok(());
        }
        unsubscribe.await?;
        self.with_subscriptions(|subscriptions| {
            subscriptions.remove(&endpoint);
        })
    }

    fn check_allowed_service(&self, params: &Value) -> Result<(), String> {
        let service = parse_uuid(params.get("serviceId"))?;
        let peripheral = self.peripheral.lock().map_err(|e| e.to_string())?;
        if peripheral
            .as_ref()
            .is_some_and(|peripheral| peripheral.allowed_services.contains(&service))
        {
            Ok(())
        } else {
            Err(format!("attempt to access unexpected service: {service}"))
        }
    }

}

/// Handle a BLE frame from the WebSocket server or the native bridge.
pub async fn dispatch(txt: &str, out: &Outbound, session: &SessionState) {
    let req: Value = match serde_json::from_str(txt) {
        Ok(v) => v,
        Err(e) => {
            reply_rpc_error(out, Value::Null, -32700, "Parse error", &e.to_string()).await;
            return;
        }
    };
    let id = req
        .get("id")
        .filter(|id| id.is_string() || id.is_number() || id.is_null());
    let has_response = req.get("result").is_some() || req.get("error").is_some();
    if req.get("method").is_none() && has_response {
        // Replies to server-initiated pings complete the exchange. There is
        // no application operation or additional reply to send here.
        return;
    }

    let method = req
        .get("method")
        .and_then(Value::as_str)
        .filter(|method| !method.is_empty());
    let invalid_version = req.get("jsonrpc").is_some_and(|version| version != "2.0");
    let invalid_id = req.get("id").is_some() && id.is_none();
    let Some(method) = method.filter(|_| !has_response && !invalid_version && !invalid_id) else {
        reply_rpc_error(
            out,
            id.cloned().unwrap_or(Value::Null),
            -32600,
            "Invalid Request",
            "expected a JSON-RPC method and a valid request ID when supplied",
        )
        .await;
        return;
    };

    let params = req.get("params").unwrap_or(&Value::Null);
    if !params.is_null() && !params.is_object() && !params.is_array() {
        if let Some(id) = id {
            reply_rpc_error(
                out,
                id.clone(),
                -32602,
                "Invalid params",
                "expected an object or array",
            )
            .await;
        }
        return;
    }
    log::info!("[scratchlink/ble] ◀ {method}");

    if method == "pingMe" {
        if let Some(id) = id {
            reply(out, id.clone(), json!("willPing")).await;
        }
        let ping = json!({
            "jsonrpc": "2.0",
            "id": format!("ble-ping-{}", session.next_ping.fetch_add(1, Ordering::Relaxed)),
            "method": "ping",
        });
        let _ = out.send(Message::Text(ping.to_string())).await;
        return;
    }

    let result = handle(method, params, out, session).await;
    if let Some(id) = id {
        match result {
            Ok(v) => reply(out, id.clone(), v).await,
            Err(e) => {
                log::warn!("[scratchlink/ble] {method} error: {e}");
                reply_err(out, id.clone(), method, &e).await;
            }
        }
    }
}

async fn handle(
    method: &str,
    params: &Value,
    out: &Outbound,
    session: &SessionState,
) -> Result<Value, String> {
    // `ping` needs no BLE adapter — answer before touching the handler.
    if method == "ping" {
        return Ok(json!(42));
    }
    // The two calls the OFFICIAL Scratch Link answers on its base Session, so
    // every session type has them (scratch-link macOS/Sources/scratch-link/
    // Session.swift). We had neither, which meant a client written against the
    // real thing — and every client is — could ask us something it is entitled
    // to ask and get "unknown method" back.
    //
    // `getVersion` reports the NETWORK PROTOCOL version, not ours: 1.2 is what
    // the upstream Session declares, and answering with a Brickwright version
    // here would be a different number wearing the same key.
    if method == "getVersion" {
        return Ok(json!({ "protocol": "1.2" }));
    }
    // `getStatus` must answer even when the handler failed to initialise: that
    // IS the diagnosis, and swallowing it into a generic error is what made the
    // original failure invisible.
    if method == "getStatus" {
        let h = tauri_plugin_blec::get_handler().ok();
        let (scanning, connected) = match h {
            Some(h) => (h.is_scanning().await, h.is_connected()),
            None => (false, false),
        };
        let mut v = super::ble_state::status(scanning, connected);
        v["handler"] = json!(h.is_some());
        v["stopDiscovery"] = json!(true);
        v["sessionSelections"] = json!(true);
        v["forgetDevice"] = json!(true);
        v["gattServiceGrants"] = json!(true);
        v["gattDisconnect"] = json!(true);
        v["gattDisconnectNotification"] = json!(true);
        v["cancelGattConnect"] = json!(true);
        v["notificationQueueDrops"] =
            json!(session.connection.notification_queue_drops.load(Ordering::Relaxed));
        v["scanFilters"] = json!({"serviceData": true, "exclusionFilters": true});
        return Ok(v);
    }
    if matches!(
        method,
        "read" | "write" | "startNotifications" | "stopNotifications" | "getServices"
    ) {
        let _adapter = ADAPTER_CONNECTION.lock().await;
        session.require_connection()?;
        if !session.has_connected_services()? {
            return Err("Bluetooth services are unavailable".into());
        }
        let result = if method == "getServices" {
            session.connected_services(params)
        } else {
            handle_characteristic(method, params, out, session).await
        };
        if result.is_ok() {
            session.require_connection()?;
        }
        return result;
    }

    if method == "stopDiscovery" {
        let scan_id = params
            .get("scanId")
            .and_then(Value::as_u64)
            .ok_or("missing or invalid scanId")?;
        let selection = params
            .get("peripheralId")
            .map(|value| value.as_str().ok_or("invalid peripheralId"))
            .transpose()?;
        // A confirmed selection can update a live connection's service grants.
        let _adapter = match selection {
            Some(_) => Some(ADAPTER_CONNECTION.lock().await),
            None => None,
        };
        session.stop_discovery(scan_id, selection)?;
        return Ok(Value::Null);
    }

    if method == "forgetDevice" {
        let address = params
            .get("peripheralId")
            .and_then(Value::as_str)
            .ok_or("missing or invalid peripheralId")?;
        let _adapter = ADAPTER_CONNECTION.lock().await;
        session
            .forget_device(address, release_adapter_peripheral())
            .await?;
        return Ok(Value::Null);
    }

    if method == "discover" {
        // Validate the filters before starting discovery.
        let specs = parse_filters(params)?;
        let exclusions = parse_exclusion_filters(params)?;
        tauri_plugin_blec::get_handler().map_err(|error| error.to_string())?;
        let scan = session.begin_discovery(params, &specs)?;
        start_discover(scan, specs, exclusions, out.clone());
        return Ok(Value::Null);
    }

    if method == "disconnect" {
        let address = params
            .get("peripheralId")
            .and_then(Value::as_str)
            .ok_or("missing or invalid peripheralId")?;
        let token = params
            .get("disconnectToken")
            .map(|value| value.as_u64().ok_or("invalid disconnectToken"))
            .transpose()?;
        let _adapter = ADAPTER_CONNECTION.lock().await;
        session
            .disconnect_peripheral(address, token, release_adapter_peripheral())
            .await?;
        return Ok(Value::Null);
    }

    let h = tauri_plugin_blec::get_handler().map_err(|e| e.to_string())?;
    match method {
        "connect" => {
            let addr = params
                .get("peripheralId")
                .and_then(Value::as_str)
                .ok_or("missing or invalid peripheralId")?
                .to_string();
            let token = params.get("disconnectToken").and_then(Value::as_u64);
            let _adapter = ADAPTER_CONNECTION.lock().await;
            if session.connection.closed.load(Ordering::Acquire) {
                return Err("Bluetooth session closed".into());
            }
            if h.is_connected() {
                let same_peripheral = h
                    .connected_device()
                    .await
                    .is_ok_and(|device| device.address == addr);
                if !session.connection.owned.load(Ordering::Acquire) || !same_peripheral {
                    return Err("a Bluetooth peripheral is already connected".into());
                }
                if session.has_connected_services()? {
                    session.watch_peripheral_drop(token)?;
                    return Ok(Value::Null);
                }
                session
                    .disconnect_peripheral(&addr, None, release_adapter_peripheral())
                    .await?;
            }
            session
                .initialize_connection(
                    &addr,
                    token,
                    async {
                        connect_with_cache_refresh(
                            session.has_confirmed_selection(&addr),
                            || h.connect(&addr, peripheral_disconnect(out.clone(), session)),
                            rediscover_peripheral(h, &addr),
                        )
                        .await
                        .map_err(|error| error.to_string())?;
                        h.discover_services(&addr)
                            .await
                            .map_err(|error| error.to_string())
                    },
                    async {
                        if h.is_connected() {
                            release_adapter_peripheral().await
                        } else {
                            Ok(())
                        }
                    },
                )
                .await?;
            Ok(Value::Null)
        }
        other => Err(format!("{UNKNOWN_METHOD}{other}")),
    }
}

async fn release_adapter_peripheral() -> Result<(), String> {
    let handler = tauri_plugin_blec::get_handler().map_err(|error| error.to_string())?;
    handler
        .disconnect()
        .await
        .map_err(|error| error.to_string())
}

async fn connect_with_cache_refresh<F>(
    confirmed_selection: bool,
    mut connect: impl FnMut() -> F,
    refresh: impl Future<Output = Result<(), BleError>>,
) -> Result<(), BleError>
where
    F: Future<Output = Result<(), BleError>>,
{
    match connect().await {
        Err(BleError::UnknownPeripheral(_)) if confirmed_selection => {
            refresh.await?;
            connect().await
        }
        result => result,
    }
}

// Call under ADAPTER_CONNECTION, after connect has stopped any prior scan.
async fn rediscover_peripheral(
    handler: &'static tauri_plugin_blec::Handler,
    address: &str,
) -> Result<(), BleError> {
    let (batches, mut receiver) = mpsc::channel(16);
    handler
        .discover(Some(batches), 3_000, ScanFilter::None)
        .await?;
    let found = tokio::time::timeout(
        Duration::from_secs(4),
        wait_for_peripheral(&mut receiver, address),
    )
    .await
    .unwrap_or(false);

    if !receiver.is_closed() {
        if let Err(error) = handler.stop_scan().await {
            // The plugin can still send batches if the adapter refuses to stop.
            tokio::spawn(async move { while receiver.recv().await.is_some() {} });
            return Err(error);
        }
    }

    if found {
        Ok(())
    } else {
        Err(BleError::UnknownPeripheral(address.to_string()))
    }
}

async fn wait_for_peripheral(receiver: &mut mpsc::Receiver<Vec<BleDevice>>, address: &str) -> bool {
    while let Some(devices) = receiver.recv().await {
        if devices.iter().any(|device| device.address == address) {
            return true;
        }
    }
    false
}

async fn handle_characteristic(
    method: &str,
    params: &Value,
    out: &Outbound,
    session: &SessionState,
) -> Result<Value, String> {
    session.check_allowed_service(params)?;
    check_blocklist(params, method == "write")?;
    let endpoint = GattEndpoint::parse(params)?;
    let start_notifications = method == "startNotifications"
        || (method == "read"
            && params.get("startNotifications").and_then(Value::as_bool) == Some(true));
    if start_notifications || method == "stopNotifications" {
        // btleplug does not tell us which service a notification came
        // from, and blec's unsubscribe accepts only a characteristic UUID.
        let peripheral = session.peripheral.lock().map_err(|e| e.to_string())?;
        let services = peripheral
            .as_ref()
            .and_then(|peripheral| peripheral.services.as_deref())
            .ok_or("Bluetooth services are unavailable")?;
        endpoint.require_unique_notification(services)?;
    }

    let h = tauri_plugin_blec::get_handler().map_err(|e| e.to_string())?;
    match method {
        "write" => {
            let data = decode_message(params)?;
            let write_type = {
                let peripheral = session.peripheral.lock().map_err(|e| e.to_string())?;
                let services = peripheral
                    .as_ref()
                    .and_then(|peripheral| peripheral.services.as_deref())
                    .unwrap_or_default();
                choose_write_type(services, endpoint, params)
            };
            h.send_data_with_service(endpoint.characteristic, endpoint.service, &data, write_type)
                .await
                .map_err(|e| e.to_string())?;
            Ok(json!(data.len()))
        }
        "read" => {
            let data = h
                .recv_data_with_service(endpoint.characteristic, endpoint.service)
                .await
                .map_err(|e| e.to_string())?;
            if start_notifications {
                subscribe(session, h, endpoint, params, out.clone()).await?;
            }
            encode_message(&data, params.get("encoding").and_then(Value::as_str))
        }
        "startNotifications" => {
            subscribe(session, h, endpoint, params, out.clone()).await?;
            Ok(Value::Null)
        }
        "stopNotifications" => {
            session
                .stop_notifications(endpoint, async {
                    h.unsubscribe(endpoint.characteristic)
                        .await
                        .map_err(|e| e.to_string())
                })
                .await?;
            Ok(Value::Null)
        }
        other => Err(format!("{UNKNOWN_METHOD}{other}")),
    }
}

const PENDING_CHARACTERISTIC_VALUES: usize = 32;

fn enqueue_characteristic_value(
    values: &mpsc::Sender<Vec<u8>>,
    active: &watch::Receiver<bool>,
    connection: &ConnectionState,
    data: Vec<u8>,
) {
    if matches!(
        values.try_send(data),
        Err(mpsc::error::TrySendError::Full(_))
    ) && *active.borrow()
        && connection.owned.load(Ordering::Acquire)
        && !connection.closed.load(Ordering::Acquire)
    {
        connection
            .notification_queue_drops
            .fetch_add(1, Ordering::Relaxed);
    }
}

fn characteristic_notification_queue(
    mut active: watch::Receiver<bool>,
    connection: Arc<ConnectionState>,
    service_id: Value,
    characteristic_id: Value,
    out: Outbound,
) -> mpsc::Sender<Vec<u8>> {
    let (values, mut pending) = mpsc::channel::<Vec<u8>>(PENDING_CHARACTERISTIC_VALUES);
    tokio::spawn(async move {
        loop {
            let data = tokio::select! {
                biased;
                _ = active.wait_for(|active| !*active) => return,
                _ = out.closed() => return,
                data = pending.recv() => match data {
                    Some(data) => data,
                    None => return,
                },
            };
            let permit = tokio::select! {
                biased;
                _ = active.wait_for(|active| !*active) => return,
                permit = out.reserve() => match permit {
                    Ok(permit) => permit,
                    Err(_) => return,
                },
            };
            // Hold the gate through publication so unsubscribe can close it
            // before returning, even if a permit became available concurrently.
            let gate = active.borrow();
            if !*gate
                || !connection.owned.load(Ordering::Acquire)
                || connection.closed.load(Ordering::Acquire)
            {
                return;
            }
            let note = json!({
                "jsonrpc": "2.0",
                "method": "characteristicDidChange",
                "params": {
                    "serviceId": service_id,
                    "characteristicId": characteristic_id,
                    "message": B64.encode(&data),
                    "encoding": "base64"
                }
            });
            permit.send(Message::Text(note.to_string()));
        }
    });
    values
}

/// Forward native notifications without blocking the adapter's callback.
async fn subscribe(
    session: &SessionState,
    h: &tauri_plugin_blec::Handler,
    endpoint: GattEndpoint,
    params: &Value,
    out: Outbound,
) -> Result<(), String> {
    let service_id = params.get("serviceId").cloned().unwrap_or(Value::Null);
    let characteristic_id = params
        .get("characteristicId")
        .cloned()
        .unwrap_or(Value::Null);
    let connection = Arc::clone(&session.connection);
    session
        .start_notifications(endpoint, |active| async move {
            let callback_gate = active.clone();
            let values = characteristic_notification_queue(
                active,
                Arc::clone(&connection),
                service_id,
                characteristic_id,
                out,
            );
            h.subscribe_with_service(
                endpoint.characteristic,
                endpoint.service,
                move |data: Vec<u8>| {
                    enqueue_characteristic_value(&values, &callback_gate, &connection, data);
                },
            )
            .await
            .map_err(|e| e.to_string())
        })
        .await
}

type ScanUpdates = watch::Receiver<Option<Vec<BleDevice>>>;
static ADAPTER_SCAN: tokio::sync::Mutex<Weak<ScanUpdates>> =
    tokio::sync::Mutex::const_new(Weak::new());

async fn join_scan(
    active: &tokio::sync::Mutex<Weak<ScanUpdates>>,
    scan: &Discovery,
    start: impl Future<Output = Result<Arc<ScanUpdates>, String>>,
) -> Result<Arc<ScanUpdates>, String> {
    let mut active = scan
        .until_stopped(active.lock())
        .await
        .ok_or("discovery was stopped")?;
    if let Some(updates) = active
        .upgrade()
        .filter(|updates| updates.has_changed().is_ok())
    {
        return Ok(updates);
    }
    let updates = start.await?;
    *active = Arc::downgrade(&updates);
    Ok(updates)
}

async fn stop_idle_scan(
    active: &tokio::sync::Mutex<Weak<ScanUpdates>>,
    idle: &Weak<ScanUpdates>,
    stop: impl Future<Output = ()>,
) {
    let mut active = active.lock().await;
    // A replacement may have started while the old scan was winding down.
    if active.ptr_eq(idle) {
        *active = Weak::new();
        stop.await;
    }
}

async fn start_adapter_scan(scan: &Discovery) -> Result<Arc<ScanUpdates>, String> {
    let _adapter = scan
        .until_stopped(ADAPTER_CONNECTION.lock())
        .await
        .ok_or("discovery was stopped")?;
    let h = tauri_plugin_blec::get_handler().map_err(|e| format!("BLE is unavailable: {e}"))?;
    let status = super::ble_state::status(false, false);
    if status["usable"] == json!(false) {
        return Err(status["advice"]
            .as_str()
            .unwrap_or("Bluetooth is unavailable")
            .to_string());
    }
    let (batches, mut receiver) = mpsc::channel::<Vec<BleDevice>>(16);
    // Each client applies its own filters. The adapter scans for all devices
    // and only starts again once its current scan has finished.
    // Let native startup finish once called so its watch can release the
    // adapter even if the requesting chooser closes during the call.
    h.discover(Some(batches), 15_000, ScanFilter::None)
        .await
        .map_err(|e| format!("scan failed: {e}"))?;
    let (updates, subscriber) = watch::channel(None);
    let subscriber = Arc::new(subscriber);
    let scan = Arc::downgrade(&subscriber);
    tokio::spawn(async move {
        loop {
            tokio::select! {
                batch = receiver.recv() => {
                    let Some(devices) = batch else {return};
                    updates.send_replace(Some(devices));
                }
                _ = updates.closed() => {
                    stop_idle_scan(&ADAPTER_SCAN, &scan, async {
                        let _adapter = ADAPTER_CONNECTION.lock().await;
                        if h.is_scanning().await {
                            if let Err(error) = h.stop_scan().await {
                                log::warn!("[scratchlink/ble] could not stop discovery: {error}");
                            }
                        }
                    }).await;
                    // The adapter can still publish batches if stopping failed.
                    while receiver.recv().await.is_some() {}
                    return;
                }
            }
        }
    });
    Ok(subscriber)
}

fn start_discover(
    scan: Arc<Discovery>,
    specs: Vec<ScanFilterSpec>,
    exclusions: Vec<ScanFilterSpec>,
    out: Outbound,
) {
    tokio::spawn(async move {
        let updates = join_scan(&ADAPTER_SCAN, &scan, start_adapter_scan(&scan)).await;
        let _ = scan
            .until_stopped(async {
                match updates {
                    Ok(updates) => {
                        stream_scan(&scan, &specs, &exclusions, &out, updates.as_ref().clone())
                            .await
                    }
                    Err(error) => {
                        log::warn!("[scratchlink/ble] {error}");
                        scan_failed(&scan, &out, &error).await;
                    }
                }
            })
            .await;
    });
}

async fn stream_scan(
    scan: &Discovery,
    specs: &[ScanFilterSpec],
    exclusions: &[ScanFilterSpec],
    out: &Outbound,
    mut updates: ScanUpdates,
) {
    let mut adapter_finished = false;
    let mut withdrawn = VecDeque::new();
    loop {
        let reports_blocked = {
            let snapshot = updates.borrow_and_update();
            let mut matching = Vec::new();
            for device in snapshot.iter().flatten() {
                let excluded = device_matches(exclusions, device);
                if !excluded && device_matches(specs, device) {
                    matching.push(device);
                } else if (excluded || scan.scan_id.is_some())
                    && scan.withdraw_device(&device.address)
                {
                    withdrawn.push_back(device.address.clone());
                }
            }

            // Keep processing snapshots while loss notices are waiting for room.
            // Flush those notices before reporting any device again.
            while let Some(address) = withdrawn.front() {
                let Ok(permit) = out.try_reserve() else {
                    break;
                };
                scan.send_notification(
                    permit,
                    "didLosePeripheral",
                    json!({"peripheralId": address}),
                );
                withdrawn.pop_front();
            }
            !withdrawn.is_empty()
                || matching
                    .into_iter()
                    .any(|device| !scan.report_device(out, device))
        };

        if adapter_finished && !reports_blocked {
            scan.finish(out).await;
            return;
        }
        tokio::select! {
            biased;
            _ = out.closed() => return,
            result = updates.changed(), if !adapter_finished => {
                adapter_finished = result.is_err();
            }
            // Retry from the latest snapshot when this client can receive
            // again. The watch retains one snapshot while it is blocked.
            _ = out.reserve(), if reports_blocked => {}
        }
    }
}

async fn scan_failed(scan: &Discovery, out: &Outbound, why: &str) {
    scan.notify(out, "discoverDidFail", json!({"message": why}))
        .await;
    // The stock Scratch VM handles this notification as a scan timeout.
    scan.notify(out, "userDidNotPickPeripheral", json!({}))
        .await;
}

/// A discovery filter applied to each advertisement in the shared scan.
#[derive(Debug, Default, Clone)]
pub struct ScanFilterSpec {
    name: Option<String>,
    name_prefix: Option<String>,
    services: Vec<Uuid>,
    manufacturer_data: Vec<(u16, AdvertisementPattern)>,
    service_data: Vec<(Uuid, AdvertisementPattern)>,
}

#[derive(Debug, Clone)]
struct AdvertisementPattern {
    prefix: Vec<u8>,
    mask: Vec<u8>,
}

impl AdvertisementPattern {
    fn parse(value: &Value) -> Result<Self, String> {
        let prefix = byte_array(value.get("dataPrefix")).ok_or("no data prefix specified")?;
        let mask = match value.get("mask") {
            Some(mask) => byte_array(Some(mask)).ok_or("invalid advertisement mask")?,
            None => vec![0xFF; prefix.len()],
        };
        if prefix.len() != mask.len() {
            return Err("length of data prefix does not match length of mask".into());
        }
        Ok(Self { prefix, mask })
    }

    fn matches(&self, data: &[u8]) -> bool {
        data.len() >= self.prefix.len()
            && data
                .iter()
                .zip(self.prefix.iter().zip(&self.mask))
                .all(|(byte, (prefix, mask))| (byte & mask) == (prefix & mask))
    }
}

fn scan_filter_name(filter: &Value, field: &str) -> Result<Option<String>, String> {
    let Some(value) = filter.get(field) else {
        return Ok(None);
    };
    let name = value
        .as_str()
        .filter(|name| name.len() <= 248)
        .ok_or_else(|| format!("{field} must be a string of at most 248 UTF-8 bytes"))?;
    if field == "namePrefix" && name.is_empty() {
        return Err("namePrefix must be nonempty".into());
    }
    Ok(Some(name.to_string()))
}

impl ScanFilterSpec {
    /// Parse one filter, rejecting what the reference rejects.
    fn parse(json: &Value) -> Result<Self, String> {
        let mut spec = ScanFilterSpec {
            name: scan_filter_name(json, "name")?,
            name_prefix: scan_filter_name(json, "namePrefix")?,
            ..Default::default()
        };
        if let Some(value) = json.get("services") {
            let svcs = value
                .as_array()
                .filter(|svcs| !svcs.is_empty())
                .ok_or("services must be a nonempty array")?;
            for s in svcs {
                spec.services.push(parse_uuid(Some(s))?);
            }
        }
        if let Some(md) = json.get("manufacturerData") {
            let entries = md
                .as_object()
                .filter(|entries| !entries.is_empty())
                .ok_or("manufacturerData must be a nonempty object")?;
            for (key, value) in entries {
                let company_id = key
                    .parse()
                    .map_err(|_| format!("could not parse manufacturer id: {key}"))?;
                spec.manufacturer_data
                    .push((company_id, AdvertisementPattern::parse(value)?));
            }
        }
        if let Some(sd) = json.get("serviceData") {
            let entries = sd
                .as_object()
                .filter(|entries| !entries.is_empty())
                .ok_or("serviceData must be a nonempty object")?;
            for (key, value) in entries {
                let uuid = parse_uuid(Some(&json!(key)))?;
                spec.service_data
                    .push((uuid, AdvertisementPattern::parse(value)?));
            }
        }
        Ok(spec)
    }

    /// A filter that constrains nothing. The reference refuses these rather
    /// than letting a malformed request quietly offer every device in range.
    fn is_empty(&self) -> bool {
        self.name.is_none()
            && self.name_prefix.is_none()
            && self.services.is_empty()
            && self.manufacturer_data.is_empty()
            && self.service_data.is_empty()
    }

    /// Web Bluetooth's "matches a filter", against what blec reports.
    fn matches(&self, d: &BleDevice) -> bool {
        if self
            .name
            .as_deref()
            .is_some_and(|name| d.name.is_empty() || d.name != name)
            || self
                .name_prefix
                .as_deref()
                .is_some_and(|prefix| !d.name.starts_with(prefix))
        {
            return false;
        }

        // Required services must be a SUBSET of what the device offers — not
        // an intersection. A filter naming two services wants both.
        if !self.services.is_empty() && !self.services.iter().all(|s| d.services.contains(s)) {
            return false;
        }

        self.manufacturer_data.iter().all(|(id, pattern)| {
            d.manufacturer_data
                .get(id)
                .is_some_and(|data| pattern.matches(data))
        }) && self.service_data.iter().all(|(id, pattern)| {
            d.service_data
                .get(id)
                .is_some_and(|data| pattern.matches(data))
        })
    }
}

/// What a blocked UUID may still be used for.
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum BlockedFor {
    /// Neither reads nor writes.
    All,
    /// Writes only; reading is allowed.
    Writes,
}

/// GATT services, characteristics and descriptors that Web Bluetooth forbids
/// for security or privacy reasons.
///
/// Ported from the reference implementation's `GATTHelpers.BlockList`, itself
/// collected from the Web Bluetooth Registries
/// (<https://github.com/WebBluetoothCG/registries> @ 693db2fe). We had no
/// blocklist at all, which meant an extension — ours, a gallery one, or a URL a
/// child was talked into pasting — could read or write any of these through us.
/// The comments are upstream's own reasons, kept because they are the argument
/// for each entry.
const BLOCK_LIST: &[(&str, BlockedFor)] = &[
    // Services
    // org.bluetooth.service.human_interface_device
    // Direct access to HID devices would let a page become a keylogger.
    ("00001812-0000-1000-8000-00805f9b34fb", BlockedFor::All),
    // Firmware update services that do not check the update's signature: a
    // route to replacing a device's software outright.
    ("00001530-1212-efde-1523-785feabcd123", BlockedFor::All),
    // TI's Over-the-Air Download service.
    ("f000ffc0-0451-4000-b000-000000000000", BlockedFor::All),
    // Cypress's Bootloader service.
    ("00060000-0000-1000-8000-00805f9b34fb", BlockedFor::All),
    // FIDO U2F — a security key is not something a project should reach.
    ("0000fffd-0000-1000-8000-00805f9b34fb", BlockedFor::All),
    // Characteristics
    // gap.peripheral_privacy_flag — do not let a page turn privacy off.
    ("00002a02-0000-1000-8000-00805f9b34fb", BlockedFor::Writes),
    // gap.reconnection_address — connection parameters are not ours to change.
    ("00002a03-0000-1000-8000-00805f9b34fb", BlockedFor::All),
    // serial_number_string — a standardised unique identifier, i.e. tracking.
    ("00002a25-0000-1000-8000-00805f9b34fb", BlockedFor::All),
    // Descriptors
    // gatt.client_characteristic_configuration — writing it would let a page
    // subscribe or unsubscribe behind the client's back.
    ("00002902-0000-1000-8000-00805f9b34fb", BlockedFor::Writes),
    // gatt.server_characteristic_configuration
    ("00002903-0000-1000-8000-00805f9b34fb", BlockedFor::Writes),
];

/// Refuse a blocked endpoint. `writing` distinguishes the write-only entries.
///
/// Checked on the service AND the characteristic, as the reference does: a
/// blocked characteristic inside an allowed service must still be refused.
pub fn check_blocklist(params: &Value, writing: bool) -> Result<(), String> {
    for key in ["serviceId", "characteristicId"] {
        let Ok(uuid) = parse_uuid(params.get(key)) else {
            continue;
        };
        for (blocked, how) in BLOCK_LIST {
            if Uuid::parse_str(blocked).ok() != Some(uuid) {
                continue;
            }
            if *how == BlockedFor::All || writing {
                return Err(format!(
                    "{uuid} is blocked for security or privacy reasons \
                     (see the Web Bluetooth registries)"
                ));
            }
        }
    }
    Ok(())
}

/// A JSON array of byte values, as the extensions write dataPrefix and mask.
fn byte_array(v: Option<&Value>) -> Option<Vec<u8>> {
    let arr = v?.as_array()?;
    arr.iter()
        .map(|n| n.as_u64().and_then(|x| u8::try_from(x).ok()))
        .collect()
}

/// Parse and validate every filter in a `discover` request.
///
/// The reference throws on a missing `filters`, an empty array, or any filter
/// that constrains nothing; we returned `ScanFilter::None` for all three, which
/// silently offered the user every BLE device in range instead of an error.
pub fn parse_filters(params: &Value) -> Result<Vec<ScanFilterSpec>, String> {
    let Some(arr) = params.get("filters").and_then(Value::as_array) else {
        return Err("could not parse filters in discovery request".into());
    };
    if arr.is_empty() {
        if params.get("acceptAllDevices").and_then(Value::as_bool) == Some(true) {
            return Ok(vec![ScanFilterSpec::default()]);
        }
        return Err("discovery request must include filters".into());
    }
    parse_filter_list(arr)
}

fn parse_exclusion_filters(params: &Value) -> Result<Vec<ScanFilterSpec>, String> {
    let Some(value) = params.get("exclusionFilters") else {
        return Ok(vec![]);
    };
    if params.get("acceptAllDevices").and_then(Value::as_bool) == Some(true) {
        return Err("exclusionFilters require an inclusion filter".into());
    }
    let arr = value.as_array().ok_or("could not parse exclusionFilters")?;
    if arr.is_empty() {
        return Err("exclusionFilters must contain at least one filter".into());
    }
    parse_filter_list(arr)
}

fn parse_filter_list(arr: &[Value]) -> Result<Vec<ScanFilterSpec>, String> {
    let specs: Vec<ScanFilterSpec> = arr
        .iter()
        .map(ScanFilterSpec::parse)
        .collect::<Result<_, _>>()?;
    if specs.iter().any(ScanFilterSpec::is_empty) {
        return Err("discovery request includes empty filter".into());
    }
    Ok(specs)
}

/// Web Bluetooth: a device matches if it matches ANY filter.
pub fn device_matches(specs: &[ScanFilterSpec], d: &BleDevice) -> bool {
    specs.iter().any(|f| f.matches(d))
}

/// Decode a `message` the way the reference does (EncodingHelpers.decodeBuffer).
///
/// The default was INVERTED here. Upstream treats an ABSENT `encoding` as "the
/// message is a Unicode string, send its UTF-8 bytes"; only `"base64"` means
/// base64, and anything else is an error. We defaulted to base64, so a plain
/// string arrived as either a decode failure or, worse, whatever bytes it
/// happened to decode to.
fn decode_message(params: &Value) -> Result<Vec<u8>, String> {
    let msg = params
        .get("message")
        .and_then(Value::as_str)
        .ok_or("missing message property")?;
    match params.get("encoding").and_then(Value::as_str) {
        Some("base64") => B64.decode(msg).map_err(|_| "failed to decode Base64 message".to_string()),
        None => Ok(msg.as_bytes().to_vec()),
        Some(other) => Err(format!("unsupported encoding: {other}")),
    }
}

/// Encode a buffer for a reply, mirroring EncodingHelpers.encodeBuffer: with
/// `base64` the object carries an `encoding` key, without one it carries a
/// plain string and NO encoding key — a client reads that difference.
fn encode_message(data: &[u8], encoding: Option<&str>) -> Result<Value, String> {
    match encoding {
        Some("base64") => Ok(json!({ "message": B64.encode(data), "encoding": "base64" })),
        None => match std::str::from_utf8(data) {
            Ok(text) => Ok(json!({ "message": text })),
            Err(_) => Err("failed to transcode message to UTF-8".into()),
        },
        Some(other) => Err(format!("unsupported encoding: {other}")),
    }
}

/// Which write the reference would use.
///
/// "If the client specified a write type, honour that. Otherwise, if the
/// characteristic claims to support writing without response, do that.
/// Otherwise, write with response." We hardcoded without-response, which is
/// right for the LEGO hubs and wrong for any characteristic that does not
/// support it — there the write silently goes nowhere.
fn choose_write_type(services: &[Service], endpoint: GattEndpoint, params: &Value) -> WriteType {
    if let Some(with_response) = params.get("withResponse").and_then(Value::as_bool) {
        return if with_response { WriteType::WithResponse } else { WriteType::WithoutResponse };
    }
    let supports_without = services
        .iter()
        .filter(|service| service.uuid == endpoint.service)
        .flat_map(|service| service.characteristics.iter())
        .find(|characteristic| characteristic.uuid == endpoint.characteristic)
        .map(c_supports_write_without_response);
    // Unknown properties fall back to without-response: that is what this
    // always did, so a lookup failure cannot make a working hub stop working.
    match supports_without {
        Some(false) => WriteType::WithResponse,
        _ => WriteType::WithoutResponse,
    }
}

fn c_supports_write_without_response(ch: &tauri_plugin_blec::models::Characteristic) -> bool {
    ch.properties
        .contains(tauri_plugin_blec::models::CharProps::WriteWithoutResponse)
}

/// Accept either a full 128-bit UUID string or a 16/32-bit Bluetooth short id
/// (as a hex string or a number), expanding shorts with the Bluetooth base UUID.
fn parse_uuid(v: Option<&Value>) -> Result<Uuid, String> {
    let v = v.ok_or("missing uuid")?;
    if let Some(s) = v.as_str() {
        if let Ok(u) = Uuid::parse_str(s) {
            return Ok(u);
        }
        if let Ok(n) = u32::from_str_radix(s.trim_start_matches("0x"), 16) {
            return Ok(short_uuid(n));
        }
    }
    if let Some(n) = v.as_u64().and_then(|n| u32::try_from(n).ok()) {
        return Ok(short_uuid(n));
    }
    Err(format!("invalid uuid: {v}"))
}

/// 0000xxxx-0000-1000-8000-00805F9B34FB
fn short_uuid(n: u32) -> Uuid {
    Uuid::from_fields(
        n,
        0x0000,
        0x1000,
        &[0x80, 0x00, 0x00, 0x80, 0x5F, 0x9B, 0x34, 0xFB],
    )
}

async fn reply(out: &Outbound, id: Value, result: Value) {
    let msg = json!({ "jsonrpc": "2.0", "id": id, "result": result });
    let _ = out.send(Message::Text(msg.to_string())).await;
}

/// The prefix `handle` uses for a method it does not implement. Shared with
/// `reply_err` so the two cannot drift: it is what turns into -32601.
pub const UNKNOWN_METHOD: &str = "unknown method: ";

/// A JSON-RPC error, with the standard code where we can tell which it is.
///
/// The reference uses the spec's codes (-32601 Method Not Found, -32602 Invalid
/// Params, …) and puts the detail in `data`, with `message` naming the
/// category. We sent -32000 for everything with the detail in `message`, which
/// scratch-vm tolerates — it only rejects — but which cost us elsewhere:
/// `native-ble.js` detects an unsupported call by STRING-MATCHING
/// /unknown method/i, because there was no code to test. A client should not
/// have to read our prose to learn a feature is missing.
async fn reply_err(out: &Outbound, id: Value, method: &str, message: &str) {
    let (code, category) = if message.starts_with(UNKNOWN_METHOD) {
        (-32601, "Method Not Found")
    } else if method == "stopDiscovery" && message.starts_with(UNAVAILABLE_PERIPHERAL) {
        (SELECTION_UNAVAILABLE, "Peripheral no longer available")
    } else {
        (-32000, "Server Error")
    };
    reply_rpc_error(out, id, code, category, message).await;
}

async fn reply_rpc_error(out: &Outbound, id: Value, code: i32, category: &str, detail: &str) {
    let msg = json!({
        "jsonrpc": "2.0",
        "id": id,
        "error": { "code": code, "message": category, "data": detail }
    });
    let _ = out.send(Message::Text(msg.to_string())).await;
}

// blec invokes this callback while holding its internal state lock. Queue the
// notice asynchronously so a slow client cannot delay the adapter's cleanup.
fn peripheral_disconnect(
    out: Outbound,
    session: &SessionState,
) -> tauri_plugin_blec::OnDisconnectHandler {
    let connection = Arc::clone(&session.connection);
    let peripheral = Arc::clone(&session.peripheral);
    (move || {
        if !connection.owned.swap(false, Ordering::AcqRel)
            || connection.disconnecting.load(Ordering::Acquire)
        {
            return;
        }
        let dropped = peripheral
            .lock()
            .ok()
            .and_then(|mut peripheral| peripheral.take());
        let note = dropped
            .filter(|peripheral| !peripheral.disconnect_tokens.is_empty())
            .map(|peripheral| {
                Message::Text(
                    json!({
                        "jsonrpc": "2.0",
                        "method": "peripheralDidDisconnect",
                        "params": {
                            "peripheralId": peripheral.address,
                            "disconnectTokens": peripheral.disconnect_tokens
                        }
                    })
                    .to_string(),
                )
            });
        if note.is_none() {
            connection.closed.store(true, Ordering::Release);
        }
        log::info!("[scratchlink/ble] peripheral disconnected");
        tauri::async_runtime::spawn(async move {
            let frame = if let Some(note) = note {
                // blec updates its connection flag after invoking this callback.
                // Let that finish before a client can reconnect from the notice.
                let _adapter = ADAPTER_CONNECTION.lock().await;
                if let Ok(handler) = tauri_plugin_blec::get_handler() {
                    let _ = tokio::time::timeout(std::time::Duration::from_secs(1), async {
                        while handler.is_connected() && handler.connected_device().await.is_err() {
                            tokio::time::sleep(std::time::Duration::from_millis(10)).await;
                        }
                    })
                    .await;
                }
                note
            } else {
                Message::Close(Some(CloseFrame {
                    code: CloseCode::Away,
                    reason: "Bluetooth peripheral disconnected".into(),
                }))
            };
            let _ = out.send(frame).await;
        });
    })
    .into()
}

pub async fn cleanup(session: &SessionState) {
    // Stop discovery before waiting for a native connect or GATT operation
    // to finish. begin_discovery checks this flag under the discovery lock.
    session.connection.closed.store(true, Ordering::Release);
    if let Ok(mut discovery) = session.discovery.lock() {
        if let Some(scan) = discovery.current.take() {
            scan.cancel();
        }
    }

    // Diagnostic probes and scans use their own sessions. Closing one of those
    // must not disconnect the peripheral another client is using.
    let _adapter = ADAPTER_CONNECTION.lock().await;
    if let Ok(mut discovery) = session.discovery.lock() {
        discovery.selections.clear();
        discovery.forgotten.clear();
    }
    if let Ok(mut peripheral) = session.peripheral.lock() {
        *peripheral = None;
    }
    if session.connection.owned.swap(false, Ordering::AcqRel) {
        if let Ok(h) = tauri_plugin_blec::get_handler() {
            if h.is_connected() {
                let _ = h.disconnect().await;
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    use uuid::uuid;

    const BASE: &str = "-0000-1000-8000-00805f9b34fb";

    #[tokio::test]
    async fn malformed_requests_return_standard_errors_and_preserve_valid_ids() {
        let session = SessionState::default();
        let (out, mut replies) = mpsc::channel(4);
        for (frame, id, code) in [
            ("{broken", Value::Null, -32700),
            ("[]", Value::Null, -32600),
            (r#"{"id":"a","method":3}"#, json!("a"), -32600),
            (r#"{"id":[],"method":"ping"}"#, Value::Null, -32600),
            (
                r#"{"id":2,"jsonrpc":"1.0","method":"ping"}"#,
                json!(2),
                -32600,
            ),
            (r#"{"id":3,"method":"ping","result":42}"#, json!(3), -32600),
            (
                r#"{"id":"b","method":"ping","params":false}"#,
                json!("b"),
                -32602,
            ),
        ] {
            dispatch(frame, &out, &session).await;
            let response = replies.try_recv().unwrap().into_text().unwrap();
            let response: Value = serde_json::from_str(&response).unwrap();
            assert_eq!(response["jsonrpc"], "2.0");
            assert_eq!(response["id"], id);
            assert_eq!(response["error"]["code"], code);
        }
    }

    #[tokio::test]
    async fn client_replies_and_notifications_do_not_produce_an_error_reply_loop() {
        let session = SessionState::default();
        let (out, mut replies) = mpsc::channel(4);
        for frame in [
            r#"{"id":"ble-ping-0","result":42}"#,
            r#"{"id":"ble-ping-1","error":{"code":-32601,"message":"Method Not Found"}}"#,
            r#"{"id":[],"error":false}"#,
            r#"{"id":null,"error":{"code":-32000}}"#,
            r#"{"method":"unknown"}"#,
            r#"{"method":"ping","params":7}"#,
        ] {
            dispatch(frame, &out, &session).await;
            assert!(replies.try_recv().is_err(), "{frame}");
        }
        dispatch(r#"{"id":"still-open","method":"ping"}"#, &out, &session).await;
        let response = replies.try_recv().unwrap().into_text().unwrap();
        let response: Value = serde_json::from_str(&response).unwrap();
        assert_eq!(response["id"], "still-open");
        assert_eq!(response["result"], 42);
    }

    #[tokio::test]
    async fn ping_me_notifications_issue_a_ping_without_an_acknowledgement() {
        let session = SessionState::default();
        let (out, mut replies) = mpsc::channel(4);
        dispatch(r#"{"method":"pingMe"}"#, &out, &session).await;
        let ping = replies.try_recv().unwrap().into_text().unwrap();
        let ping: Value = serde_json::from_str(&ping).unwrap();
        assert_eq!(ping["method"], "ping");
        assert!(ping["id"].is_string());
        assert!(replies.try_recv().is_err());
    }

    #[tokio::test]
    async fn every_gatt_operation_requires_the_session_to_own_the_connection() {
        let session = SessionState::default();
        let params = json!({
            "filters": [{"services": [LEGO_SERVICE]}],
            "serviceId": LEGO_SERVICE,
            "characteristicId": "00001624-1212-efde-1623-785feabcd123",
            "message": "test"
        });
        session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        let (out, _rx) = mpsc::channel(4);
        for method in ["read", "write", "startNotifications", "stopNotifications", "getServices"] {
            let error = handle(method, &params, &out, &session).await.unwrap_err();
            assert_eq!(error, "Bluetooth session has no connected peripheral", "{method}");
        }
    }

    #[tokio::test]
    async fn queued_gatt_work_revalidates_ownership_after_the_adapter_is_available() {
        let session = SessionState::default();
        session.connection.owned.store(true, Ordering::Release);
        let adapter = ADAPTER_CONNECTION.lock().await;
        let (out, _rx) = mpsc::channel(4);
        let params = json!({});
        let request = handle("getServices", &params, &out, &session);
        tokio::pin!(request);
        assert!(futures_util::poll!(&mut request).is_pending());

        session.connection.owned.store(false, Ordering::Release);
        drop(adapter);
        assert_eq!(
            request.await.unwrap_err(),
            "Bluetooth session has no connected peripheral"
        );
    }

    fn test_services() -> Vec<Service> {
        [LEGO_SERVICE, BATTERY_SERVICE]
            .into_iter()
            .map(|uuid| Service {
                uuid: Uuid::parse_str(uuid).unwrap(),
                characteristics: vec![],
            })
            .collect()
    }

    #[tokio::test]
    async fn service_enumeration_uses_the_accepted_selection_and_metadata_snapshot() {
        let session = SessionState::default();
        let hub = device("Hub", &[], &[]);
        let params = json!({"filters": [{"services": [LEGO_SERVICE]}]});
        let scan = session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        let (out, _rx) = mpsc::channel(4);
        scan.report_device(&out, &hub);
        session.prepare_connection(&hub.address).unwrap();
        session.connection.owned.store(true, Ordering::Release);
        assert!(handle("getServices", &json!({}), &out, &session).await.is_err());

        // Reopening the chooser while the adapter retrieves services must not
        // change permissions for the connection already being established.
        let replacement = json!({"filters": [{"services": [BATTERY_SERVICE]}]});
        session
            .begin_discovery(&replacement, &parse_filters(&replacement).unwrap())
            .unwrap();
        session.set_connected_services(test_services()).unwrap();

        let expected = json!([{"uuid": LEGO_SERVICE, "characteristics": []}]);
        for params in [json!({}), json!({"peripheralId": hub.address.to_lowercase()})] {
            assert_eq!(handle("getServices", &params, &out, &session).await.unwrap(), expected);
        }
        let other_peripheral = json!({"peripheralId": "AA:BB:CC:DD:EE:00"});
        assert_eq!(
            handle("getServices", &other_peripheral, &out, &session).await.unwrap_err(),
            "peripheralId does not match the connected Bluetooth peripheral"
        );
        session.connection.owned.store(false, Ordering::Release);
        assert!(handle("getServices", &json!({}), &out, &session).await.is_err());
    }

    #[tokio::test]
    async fn service_enumeration_distinguishes_declared_grants_from_visible_services() {
        let session = SessionState::default();
        let hub = device("Hub", &[LEGO_SERVICE, BATTERY_SERVICE], &[]);
        let optional = short_uuid(0x180a);
        let params =
            json!({"filters": [{"services": [LEGO_SERVICE]}], "optionalServices": [optional]});
        let scan = session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        let (out, _messages) = mpsc::channel(4);
        scan.report_device(&out, &hub);
        session.prepare_connection(&hub.address).unwrap();
        session.connection.owned.store(true, Ordering::Release);
        session.set_connected_services(test_services()).unwrap();

        let visible = json!([{"uuid": LEGO_SERVICE, "characteristics": []}]);
        let extended = handle(
            "getServices",
            &json!({
                "peripheralId": hub.address,
                "includeAllowedServices": true
            }),
            &out,
            &session,
        )
        .await
        .unwrap();
        assert_eq!(
            extended,
            json!({
                "services": visible,
                "allowedServices": [LEGO_SERVICE, optional]
            })
        );
        assert_eq!(
            handle("getServices", &json!({}), &out, &session)
                .await
                .unwrap(),
            visible
        );
    }

    #[tokio::test]
    async fn another_discovery_cannot_revoke_or_expand_a_connected_peripherals_services() {
        let session = SessionState::default();
        let hub = device("Hub", &[], &[]);
        let params = json!({"filters": [{"services": [LEGO_SERVICE]}]});
        let scan = session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        let (out, _rx) = mpsc::channel(4);
        scan.report_device(&out, &hub);
        session.prepare_connection(&hub.address).unwrap();
        session.connection.owned.store(true, Ordering::Release);
        session.set_connected_services(test_services()).unwrap();

        let replacement = json!({"filters": [{"services": [BATTERY_SERVICE]}]});
        let scan = session
            .begin_discovery(&replacement, &parse_filters(&replacement).unwrap())
            .unwrap();
        let original_service = json!({"serviceId": LEGO_SERVICE});
        assert!(session.check_allowed_service(&original_service).is_ok());

        let new_service = json!({"serviceId": BATTERY_SERVICE});
        for method in ["read", "write", "startNotifications", "stopNotifications"] {
            assert_eq!(
                handle(method, &new_service, &out, &session).await.unwrap_err(),
                format!("attempt to access unexpected service: {BATTERY_SERVICE}")
            );
        }

        // Even a metadata refresh for the connected device keeps its grant.
        session.set_connected_services(test_services()).unwrap();
        assert!(session.check_allowed_service(&original_service).is_ok());
        assert!(session.check_allowed_service(&new_service).is_err());

        // A subsequent selection needs a new grant from the current scan.
        session.connection.owned.store(false, Ordering::Release);
        assert!(session.prepare_connection(&hub.address).is_err());
        scan.report_device(&out, &hub);
        session.prepare_connection(&hub.address).unwrap();
        session.connection.owned.store(true, Ordering::Release);
        session.set_connected_services(test_services()).unwrap();
        assert!(session.check_allowed_service(&original_service).is_err());
        assert!(session.check_allowed_service(&new_service).is_ok());
        assert_eq!(
            handle("getServices", &json!({}), &out, &session).await.unwrap(),
            json!([{"uuid": BATTERY_SERVICE, "characteristics": []}])
        );
    }

    #[tokio::test]
    async fn confirming_the_connected_device_expands_only_its_live_service_grants() {
        let session = SessionState::default();
        let hub = device("Hub", &[LEGO_SERVICE, BATTERY_SERVICE], &[]);
        let mut other = device("Other hub", &[BATTERY_SERVICE], &[]);
        other.address = "11:22:33:44:55:66".into();
        let (out, _messages) = mpsc::channel(8);

        let first = json!({"filters": [{"services": [LEGO_SERVICE]}], "scanId": 1});
        let scan = session
            .begin_discovery(&first, &parse_filters(&first).unwrap())
            .unwrap();
        scan.report_device(&out, &hub);
        handle(
            "stopDiscovery",
            &json!({"scanId": 1, "peripheralId": hub.address}),
            &out,
            &session,
        )
        .await
        .unwrap();
        session.prepare_connection(&hub.address).unwrap();
        session.connection.owned.store(true, Ordering::Release);
        session.set_connected_services(test_services()).unwrap();

        let original = json!([{"uuid": LEGO_SERVICE, "characteristics": []}]);
        let expanded = json!([
            {"uuid": LEGO_SERVICE, "characteristics": []},
            {"uuid": BATTERY_SERVICE, "characteristics": []}
        ]);
        for (scan_id, selected) in [
            (2, None),
            (3, Some(&other.address)),
            (4, Some(&hub.address)),
        ] {
            let params = json!({"filters": [{"namePrefix": "Hub"}], "optionalServices": [BATTERY_SERVICE], "scanId": scan_id});
            let scan = session
                .begin_discovery(&params, &parse_filters(&params).unwrap())
                .unwrap();
            scan.report_device(&out, &hub);
            scan.report_device(&out, &other);
            assert_eq!(
                handle("getServices", &json!({}), &out, &session)
                    .await
                    .unwrap(),
                original
            );
            let stop = match selected {
                Some(address) => json!({"scanId": scan_id, "peripheralId": address}),
                None => json!({"scanId": scan_id}),
            };
            handle("stopDiscovery", &stop, &out, &session)
                .await
                .unwrap();
            let services = handle("getServices", &json!({}), &out, &session)
                .await
                .unwrap();
            assert_eq!(&services, if scan_id == 4 { &expanded } else { &original });
        }
        assert!(session
            .check_allowed_service(&json!({"serviceId": BATTERY_SERVICE}))
            .is_ok());
        assert!(session
            .check_allowed_service(&json!({"serviceId": "180d"}))
            .is_err());
    }

    #[tokio::test]
    async fn a_direct_reconnect_does_not_inherit_grants_from_a_later_scan() {
        let session = SessionState::default();
        let hub = device("Hub", &[], &[]);
        session.prepare_connection(&hub.address).unwrap();
        session.connection.owned.store(true, Ordering::Release);
        session.set_connected_services(test_services()).unwrap();
        let params = json!({"filters": [{"services": [LEGO_SERVICE]}]});
        session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        let (out, _rx) = mpsc::channel(4);
        assert_eq!(handle("getServices", &json!({}), &out, &session).await.unwrap(), json!([]));
        assert!(session.check_allowed_service(&json!({"serviceId": LEGO_SERVICE})).is_err());
    }

    const SHARED_CHAR: Uuid = uuid!("00001624-1212-efde-1623-785feabcd123");

    fn services_with_shared_characteristic() -> Vec<Service> {
        use tauri_plugin_blec::models::{CharProps, Characteristic};
        [
            (BATTERY_SERVICE, CharProps::Write),
            (LEGO_SERVICE, CharProps::WriteWithoutResponse),
        ]
        .into_iter()
        .map(|(service, properties)| Service {
            uuid: Uuid::parse_str(service).unwrap(),
            characteristics: vec![Characteristic {
                uuid: SHARED_CHAR,
                descriptors: vec![],
                properties: properties.into(),
            }],
        })
        .collect()
    }

    #[test]
    fn write_mode_uses_the_requested_services_characteristic() {
        let services = services_with_shared_characteristic();
        for (service, requires_response) in [(LEGO_SERVICE, false), (BATTERY_SERVICE, true)] {
            let params = json!({"serviceId": service, "characteristicId": SHARED_CHAR});
            let endpoint = GattEndpoint::parse(&params).unwrap();
            assert_eq!(
                matches!(
                    choose_write_type(&services, endpoint, &params),
                    WriteType::WithResponse
                ),
                requires_response
            );
            let override_request = json!({"withResponse": !requires_response});
            assert_eq!(
                matches!(
                    choose_write_type(&services, endpoint, &override_request),
                    WriteType::WithResponse
                ),
                !requires_response
            );
        }
        let params = json!({"serviceId": LEGO_SERVICE, "characteristicId": SHARED_CHAR});
        let endpoint = GattEndpoint::parse(&params).unwrap();
        assert!(matches!(
            choose_write_type(&[], endpoint, &params),
            WriteType::WithoutResponse
        ));
    }

    #[test]
    fn notifications_require_the_characteristic_to_be_unique_and_in_the_requested_service() {
        let mut services = services_with_shared_characteristic();
        let lego = GattEndpoint {
            service: Uuid::parse_str(LEGO_SERVICE).unwrap(),
            characteristic: SHARED_CHAR,
        };
        let battery = GattEndpoint {
            service: Uuid::parse_str(BATTERY_SERVICE).unwrap(),
            characteristic: SHARED_CHAR,
        };
        for endpoint in [lego, battery] {
            assert!(endpoint
                .require_unique_notification(&services)
                .unwrap_err()
                .contains("appears in multiple endpoints"));
        }
        services.remove(0);
        assert!(lego.require_unique_notification(&services).is_ok());
        assert!(battery
            .require_unique_notification(&services)
            .unwrap_err()
            .contains("requested service"));
        assert!(lego.require_unique_notification(&[]).is_err());
    }

    #[tokio::test]
    async fn ambiguous_notifications_are_refused_before_any_native_operation() {
        let session = SessionState::default();
        let hub = device("Hub", &[], &[]);
        let discovery = json!({"filters": [{"services": [LEGO_SERVICE]}]});
        let scan = session
            .begin_discovery(&discovery, &parse_filters(&discovery).unwrap())
            .unwrap();
        let (out, _rx) = mpsc::channel(4);
        scan.report_device(&out, &hub);
        session.prepare_connection(&hub.address).unwrap();
        session.connection.owned.store(true, Ordering::Release);
        session
            .set_connected_services(services_with_shared_characteristic())
            .unwrap();

        let params = json!({
            "serviceId": LEGO_SERVICE,
            "characteristicId": SHARED_CHAR,
            "startNotifications": true
        });
        for method in ["startNotifications", "stopNotifications", "read"] {
            let error = handle(method, &params, &out, &session).await.unwrap_err();
            assert!(
                error.contains("appears in multiple endpoints"),
                "{method}: {error}"
            );
        }
    }

    fn subscription_fixture() -> (SessionState, GattEndpoint) {
        let session = SessionState::default();
        session.prepare_connection("test hub").unwrap();
        session.connection.owned.store(true, Ordering::Release);
        let endpoint = GattEndpoint {
            service: Uuid::parse_str(LEGO_SERVICE).unwrap(),
            characteristic: SHARED_CHAR,
        };
        (session, endpoint)
    }

    #[tokio::test]
    async fn repeated_native_starts_and_stops_only_change_the_adapter_once() {
        let (session, endpoint) = subscription_fixture();
        let mut gate = None;
        session
            .start_notifications(endpoint, |active| {
                gate = Some(active);
                std::future::ready(Ok(()))
            })
            .await
            .unwrap();
        session
            .start_notifications(endpoint, |_| async {
                panic!("a repeated start must not register another native callback");
            })
            .await
            .unwrap();
        assert!(*gate.as_ref().unwrap().borrow());

        session
            .stop_notifications(endpoint, async { Ok(()) })
            .await
            .unwrap();
        assert!(!*gate.as_ref().unwrap().borrow());
        session
            .stop_notifications(endpoint, async {
                panic!("a repeated stop must not unsubscribe again");
            })
            .await
            .unwrap();
    }

    #[tokio::test]
    async fn a_failed_native_start_closes_its_callback_and_can_be_retried() {
        let (session, endpoint) = subscription_fixture();
        let mut first_gate = None;
        let error = session
            .start_notifications(endpoint, |active| {
                first_gate = Some(active);
                std::future::ready(Err("subscribe failed".into()))
            })
            .await
            .unwrap_err();
        assert_eq!(error, "subscribe failed");
        assert!(!*first_gate.unwrap().borrow());

        let mut retry_gate = None;
        session
            .start_notifications(endpoint, |active| {
                retry_gate = Some(active);
                std::future::ready(Ok(()))
            })
            .await
            .unwrap();
        assert!(*retry_gate.unwrap().borrow());
    }

    #[tokio::test]
    async fn a_failed_native_stop_keeps_the_subscription_until_a_successful_retry() {
        let (session, endpoint) = subscription_fixture();
        let mut gate = None;
        session
            .start_notifications(endpoint, |active| {
                gate = Some(active);
                std::future::ready(Ok(()))
            })
            .await
            .unwrap();
        let gate = gate.unwrap();

        let error = session
            .stop_notifications(endpoint, async { Err("unsubscribe failed".into()) })
            .await
            .unwrap_err();
        assert_eq!(error, "unsubscribe failed");
        assert!(*gate.borrow());
        session
            .start_notifications(endpoint, |_| async {
                panic!("a refused stop must not make a second subscription possible");
            })
            .await
            .unwrap();

        session
            .stop_notifications(endpoint, async { Ok(()) })
            .await
            .unwrap();
        assert!(!*gate.borrow());
        let mut next_gate = None;
        session
            .start_notifications(endpoint, |active| {
                next_gate = Some(active);
                std::future::ready(Ok(()))
            })
            .await
            .unwrap();
        assert!(!*gate.borrow());
        assert!(*next_gate.unwrap().borrow());
    }

    #[tokio::test]
    async fn closing_the_session_disables_every_subscription() {
        let (session, endpoint) = subscription_fixture();
        let other = GattEndpoint {
            characteristic: Uuid::nil(),
            ..endpoint
        };
        let mut gates = vec![];
        for endpoint in [endpoint, other] {
            session
                .start_notifications(endpoint, |active| {
                    gates.push(active);
                    std::future::ready(Ok(()))
                })
                .await
                .unwrap();
        }

        cleanup(&session).await;
        assert!(gates.iter().all(|gate| !*gate.borrow()));
    }

    fn notification_queue_fixture(
        session: &SessionState,
        out: Outbound,
    ) -> (NotificationSubscription, mpsc::Sender<Vec<u8>>) {
        let (active, gate) = watch::channel(true);
        let values = characteristic_notification_queue(
            gate,
            Arc::clone(&session.connection),
            json!(LEGO_SERVICE),
            json!(0x2a19),
            out,
        );
        (NotificationSubscription { active }, values)
    }

    async fn notification_frame(messages: &mut mpsc::Receiver<Message>) -> Value {
        let frame = tokio::time::timeout(Duration::from_secs(1), messages.recv())
            .await
            .expect("client did not receive a characteristic change")
            .unwrap();
        serde_json::from_str(&frame.into_text().unwrap()).unwrap()
    }

    #[tokio::test]
    async fn backpressured_characteristic_values_are_sent_in_order_when_the_client_drains() {
        let (session, _) = subscription_fixture();
        let (out, mut messages) = mpsc::channel(1);
        out.try_send(Message::Text("busy".into())).unwrap();
        let (_subscription, values) = notification_queue_fixture(&session, out);
        for value in [vec![0xff, 0x80], vec![5]] {
            values.try_send(value).unwrap();
        }
        assert_eq!(messages.try_recv().unwrap().into_text().unwrap(), "busy");
        for encoded in ["/4A=", "BQ=="] {
            let frame = notification_frame(&mut messages).await;
            assert_eq!(frame["method"], "characteristicDidChange");
            assert_eq!(
                frame["params"],
                json!({
                    "serviceId": LEGO_SERVICE,
                    "characteristicId": 0x2a19,
                    "message": encoded,
                    "encoding": "base64"
                })
            );
        }
    }

    #[tokio::test]
    async fn a_characteristic_queue_rejects_overflow_without_dropping_older_values() {
        let (session, _) = subscription_fixture();
        let (out, mut messages) = mpsc::channel(1);
        let (_subscription, values) = notification_queue_fixture(&session, out);
        for byte in 0..PENDING_CHARACTERISTIC_VALUES as u8 {
            values.try_send(vec![byte]).unwrap();
        }
        assert!(matches!(
            values.try_send(vec![255]),
            Err(mpsc::error::TrySendError::Full(_))
        ));
        for byte in 0..PENDING_CHARACTERISTIC_VALUES as u8 {
            let frame = notification_frame(&mut messages).await;
            assert_eq!(frame["params"]["message"], B64.encode([byte]));
        }
    }

    #[tokio::test]
    async fn unsubscribe_retires_a_worker_waiting_to_publish_a_value() {
        let (session, _) = subscription_fixture();
        let (out, mut messages) = mpsc::channel(1);
        out.try_send(Message::Text("busy".into())).unwrap();
        let (subscription, values) = notification_queue_fixture(&session, out);
        values.try_send(vec![5]).unwrap();
        tokio::time::timeout(Duration::from_secs(1), async {
            while values.capacity() == PENDING_CHARACTERISTIC_VALUES - 1 {
                tokio::task::yield_now().await;
            }
        })
        .await
        .unwrap();
        drop(subscription);
        tokio::time::timeout(Duration::from_secs(1), values.closed())
            .await
            .unwrap();
        assert_eq!(messages.try_recv().unwrap().into_text().unwrap(), "busy");
        assert!(messages.try_recv().is_err());
    }

    #[tokio::test]
    async fn closing_a_connection_suppresses_values_waiting_for_a_client() {
        let (session, _) = subscription_fixture();
        let (out, mut messages) = mpsc::channel(1);
        out.try_send(Message::Text("busy".into())).unwrap();
        let (_subscription, values) = notification_queue_fixture(&session, out);
        values.try_send(vec![5]).unwrap();
        session.connection.closed.store(true, Ordering::Release);
        assert_eq!(messages.try_recv().unwrap().into_text().unwrap(), "busy");
        tokio::time::timeout(Duration::from_secs(1), values.closed())
            .await
            .unwrap();
        assert!(messages.try_recv().is_err());
    }

    #[tokio::test]
    async fn an_idle_characteristic_queue_releases_its_receiver_when_the_client_closes() {
        let (session, _) = subscription_fixture();
        let (out, messages) = mpsc::channel(1);
        let (_subscription, values) = notification_queue_fixture(&session, out);
        drop(messages);
        tokio::time::timeout(Duration::from_secs(1), values.closed())
            .await
            .unwrap();
    }

    #[test]
    fn only_overflow_on_an_active_subscription_counts_as_a_queue_drop() {
        let (session, _) = subscription_fixture();
        let (values, mut received) = mpsc::channel(1);
        let (_active, gate) = watch::channel(true);
        enqueue_characteristic_value(&values, &gate, &session.connection, vec![1]);
        assert_eq!(
            session
                .connection
                .notification_queue_drops
                .load(Ordering::Relaxed),
            0
        );
        enqueue_characteristic_value(&values, &gate, &session.connection, vec![2]);
        assert_eq!(received.try_recv().unwrap(), vec![1]);
        drop(received);
        enqueue_characteristic_value(&values, &gate, &session.connection, vec![3]);
        assert_eq!(
            session
                .connection
                .notification_queue_drops
                .load(Ordering::Relaxed),
            1
        );
    }

    #[test]
    fn retired_callbacks_do_not_count_when_their_queue_is_full() {
        let (session, _) = subscription_fixture();
        let (values, _received) = mpsc::channel(1);
        let (active, gate) = watch::channel(true);
        values.try_send(vec![1]).unwrap();
        active.send_replace(false);
        enqueue_characteristic_value(&values, &gate, &session.connection, vec![2]);
        active.send_replace(true);
        session.connection.closed.store(true, Ordering::Release);
        enqueue_characteristic_value(&values, &gate, &session.connection, vec![3]);
        assert_eq!(
            session
                .connection
                .notification_queue_drops
                .load(Ordering::Relaxed),
            0
        );
    }

    #[tokio::test]
    async fn get_status_reports_only_the_requesting_sessions_queue_drops() {
        let (session, _) = subscription_fixture();
        let (values, _received) = mpsc::channel(1);
        let (_active, gate) = watch::channel(true);
        values.try_send(vec![1]).unwrap();
        for byte in [2, 3] {
            enqueue_characteristic_value(&values, &gate, &session.connection, vec![byte]);
        }
        let (out, _messages) = mpsc::channel(1);
        let status = handle("getStatus", &json!({}), &out, &session)
            .await
            .unwrap();
        assert_eq!(status["notificationQueueDrops"], 2);
        let other = handle("getStatus", &json!({}), &out, &SessionState::default())
            .await
            .unwrap();
        assert_eq!(other["notificationQueueDrops"], 0);
    }

    #[tokio::test]
    async fn peripheral_drop_closes_its_client_and_releases_ownership() {
        let session = SessionState::default();
        session.connection.owned.store(true, Ordering::Release);
        let (tx, mut rx) = mpsc::channel(4);
        let tauri_plugin_blec::OnDisconnectHandler::Sync(disconnect) =
            peripheral_disconnect(tx, &session)
        else {
            panic!("disconnect callback should be synchronous");
        };
        disconnect();
        assert!(!session.connection.owned.load(Ordering::Acquire));
        assert!(session.connection.closed.load(Ordering::Acquire));
        let message = tokio::time::timeout(std::time::Duration::from_secs(2), rx.recv())
            .await
            .expect("client did not receive a close frame")
            .unwrap();
        let Message::Close(Some(frame)) = message else {
            panic!("expected a close frame");
        };
        assert_eq!(frame.code, CloseCode::Away);
        assert_eq!(frame.reason, "Bluetooth peripheral disconnected");
    }

    #[tokio::test]
    async fn opted_in_peripheral_drop_notifies_each_attempt_and_preserves_service_grants() {
        let session = SessionState::default();
        let hub = device("Hub", &[LEGO_SERVICE], &[]);
        let params = json!({"filters": [{"services": [LEGO_SERVICE]}]});
        let scan = session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        let (tx, mut rx) = mpsc::channel(4);
        scan.report_device(&tx, &hub);
        assert!(rx.try_recv().is_ok());
        session.prepare_connection(&hub.address).unwrap();
        session.watch_peripheral_drop(Some(13)).unwrap();
        session.watch_peripheral_drop(Some(14)).unwrap();
        session.connection.owned.store(true, Ordering::Release);
        let tauri_plugin_blec::OnDisconnectHandler::Sync(disconnect) =
            peripheral_disconnect(tx, &session)
        else {
            panic!("disconnect callback should be synchronous");
        };

        disconnect();

        let message = tokio::time::timeout(std::time::Duration::from_secs(2), rx.recv())
            .await
            .expect("client did not receive a disconnect notification")
            .unwrap();
        let note: Value = serde_json::from_str(&message.into_text().unwrap()).unwrap();
        assert_eq!(note["method"], "peripheralDidDisconnect");
        assert_eq!(note["params"]["peripheralId"], hub.address);
        let tokens: HashSet<_> = note["params"]["disconnectTokens"]
            .as_array()
            .unwrap()
            .iter()
            .filter_map(Value::as_u64)
            .collect();
        assert_eq!(tokens, HashSet::from([13, 14]));
        assert!(!session.connection.closed.load(Ordering::Acquire));
        assert!(session.require_connection().is_err());
        assert!(session.peripheral.lock().unwrap().is_none());
        session.prepare_connection(&hub.address).unwrap();
        assert!(session
            .check_allowed_service(&json!({"serviceId": LEGO_SERVICE}))
            .is_ok());
        assert!(session
            .check_allowed_service(&json!({"serviceId": BATTERY_SERVICE}))
            .is_err());
    }

    #[tokio::test]
    async fn explicit_disconnect_releases_gatt_without_closing_the_selection() {
        let session = SessionState::default();
        let hub = device("Hub", &[LEGO_SERVICE], &[]);
        let params = json!({"filters": [{"services": [LEGO_SERVICE]}]});
        let scan = session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        let (tx, mut rx) = mpsc::channel(4);
        scan.report_device(&tx, &hub);
        assert!(rx.try_recv().is_ok());
        session.prepare_connection(&hub.address).unwrap();
        session.watch_peripheral_drop(Some(15)).unwrap();
        session.connection.owned.store(true, Ordering::Release);
        let (active, gate) = watch::channel(true);
        session
            .with_subscriptions(|subscriptions| {
                subscriptions.insert(
                    GattEndpoint {
                        service: short_uuid(0x180f),
                        characteristic: short_uuid(0x2a19),
                    },
                    NotificationSubscription { active },
                );
            })
            .unwrap();
        let tauri_plugin_blec::OnDisconnectHandler::Sync(disconnected) =
            peripheral_disconnect(tx, &session)
        else {
            panic!("disconnect callback should be synchronous");
        };

        session
            .disconnect_peripheral(&hub.address, None, async {
                disconnected();
                Ok(())
            })
            .await
            .unwrap();

        assert!(!session.connection.closed.load(Ordering::Acquire));
        assert!(session.require_connection().is_err());
        assert!(!*gate.borrow());
        assert!(rx.try_recv().is_err());
        session.prepare_connection(&hub.address).unwrap();
        assert!(session
            .check_allowed_service(&json!({"serviceId": LEGO_SERVICE}))
            .is_ok());
        assert!(session
            .check_allowed_service(&json!({"serviceId": BATTERY_SERVICE}))
            .is_err());
    }

    #[tokio::test]
    async fn cancelling_a_connect_only_releases_its_matching_peripheral_and_token() {
        let session = SessionState::default();
        let hub = device("Hub", &[LEGO_SERVICE], &[]);
        let params = json!({"scanId": 1, "filters": [{"services": [LEGO_SERVICE]}]});
        let scan = session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        let (out, _messages) = mpsc::channel(4);
        scan.report_device(&out, &hub);
        session.stop_discovery(1, Some(&hub.address)).unwrap();
        session.prepare_connection(&hub.address).unwrap();
        session.watch_peripheral_drop(Some(42)).unwrap();
        session.connection.owned.store(true, Ordering::Release);

        for (address, token) in [("another hub", 42), (hub.address.as_str(), 17)] {
            let params = json!({"peripheralId": address, "disconnectToken": token});
            assert_eq!(
                handle("disconnect", &params, &out, &session).await.unwrap(),
                Value::Null
            );
            assert!(session.require_connection().is_ok());
        }
        let malformed = json!({"peripheralId": hub.address, "disconnectToken": "42"});
        assert_eq!(
            handle("disconnect", &malformed, &out, &session)
                .await
                .unwrap_err(),
            "invalid disconnectToken"
        );
        assert!(session.require_connection().is_ok());

        let mut released = false;
        session
            .disconnect_peripheral(&hub.address, Some(42), async {
                released = true;
                Ok(())
            })
            .await
            .unwrap();
        assert!(released);
        assert!(session.require_connection().is_err());
        assert!(session.has_confirmed_selection(&hub.address));
        assert!(!session.connection.closed.load(Ordering::Acquire));
    }

    #[tokio::test]
    async fn disconnect_checks_ownership_and_allows_retry_after_failure() {
        let session = SessionState::default();
        session.prepare_connection("Hub address").unwrap();
        assert!(session
            .disconnect_peripheral("Hub address", None, async {
                panic!("an unowned connection reached the adapter")
            })
            .await
            .is_ok());
        session.connection.owned.store(true, Ordering::Release);
        assert!(session
            .disconnect_peripheral("Other address", None, async {
                panic!("the wrong peripheral reached the adapter")
            })
            .await
            .is_err());
        assert!(session
            .disconnect_peripheral("hub address", None, async {
                Err("could not disconnect".into())
            })
            .await
            .is_err());
        assert!(session.require_connection().is_ok());
        assert!(!session.connection.disconnecting.load(Ordering::Acquire));
        session
            .disconnect_peripheral("hub address", None, async { Ok(()) })
            .await
            .unwrap();
        assert!(session.require_connection().is_err());
    }

    #[tokio::test]
    async fn closing_an_observer_does_not_release_another_clients_connection() {
        let owner = SessionState::default();
        owner.connection.owned.store(true, Ordering::Release);
        let observer = SessionState::default();
        cleanup(&observer).await;
        assert!(observer.connection.closed.load(Ordering::Acquire));
        assert!(owner.connection.owned.load(Ordering::Acquire));
    }

    #[tokio::test]
    async fn explicit_cleanup_suppresses_the_peripheral_drop_callback() {
        let (tx, mut rx) = mpsc::channel(4);
        let session = SessionState::default();
        let tauri_plugin_blec::OnDisconnectHandler::Sync(disconnect) =
            peripheral_disconnect(tx, &session)
        else {
            panic!("disconnect callback should be synchronous");
        };
        session.connection.owned.store(true, Ordering::Release);
        cleanup(&session).await;
        disconnect();
        assert_eq!(rx.recv().await, None);
    }

    /// A discovered device, as blec reports one.
    fn device(name: &str, services: &[&str], mfr: &[(u16, &[u8])]) -> BleDevice {
        BleDevice {
            address: "AA:BB:CC:DD:EE:FF".into(),
            name: name.into(),
            is_connected: false,
            manufacturer_data: mfr
                .iter()
                .map(|(id, d)| (*id, d.to_vec()))
                .collect(),
            service_data: Default::default(),
            services: services.iter().map(|s| Uuid::parse_str(s).unwrap()).collect(),
            rssi: Some(-55),
        }
    }

    const BATTERY_SERVICE: &str = "0000180f-0000-1000-8000-00805f9b34fb";
    const LEGO_SERVICE: &str = "00001623-1212-efde-1623-785feabcd123";

    // ── the two shipped extensions that our old filter got wrong ──────────

    // ── connect is bounded by what discovery reported ────────────────────

    #[tokio::test]
    async fn connect_is_bounded_by_the_clients_current_discovery() {
        let client = SessionState::default();
        let other_client = SessionState::default();
        let params = json!({"filters": [{"namePrefix": "Hub"}]});
        let specs = parse_filters(&params).unwrap();
        let hub = device("Hub", &[], &[]);
        let (out, mut messages) = mpsc::channel(4);
        assert!(client.connection_allowance(&hub.address).is_ok());

        let first = client.begin_discovery(&params, &specs).unwrap();
        assert!(client.connection_allowance(&hub.address).is_err());
        first.report_device(&out, &hub);
        assert!(client.connection_allowance(&hub.address).is_ok());
        assert!(messages.try_recv().is_ok());

        let other = other_client.begin_discovery(&params, &specs).unwrap();
        assert!(client.connection_allowance(&hub.address).is_ok());
        assert!(other_client.connection_allowance(&hub.address).is_err());
        other.report_device(&out, &hub);
        assert!(other_client.connection_allowance(&hub.address).is_ok());
        assert!(messages.try_recv().is_ok());

        client.begin_discovery(&params, &specs).unwrap();
        first.report_device(&out, &hub);
        first.finish(&out).await;
        assert!(client.connection_allowance(&hub.address).is_err());
        assert!(other_client.connection_allowance(&hub.address).is_ok());
        assert!(messages.try_recv().is_err());
    }

    fn test_scan(session: &SessionState) -> Arc<Discovery> {
        let params = json!({"filters": [{"namePrefix": "Hub"}], "scanId": 1});
        session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap()
    }

    #[tokio::test]
    async fn overlapping_scans_share_the_adapter_and_filter_the_latest_batch_independently() {
        let active = tokio::sync::Mutex::new(Weak::new());
        let scan = test_scan(&SessionState::default());
        let (feed, updates) = watch::channel(None);
        let first = join_scan(&active, &scan, async { Ok(Arc::new(updates)) })
            .await
            .unwrap();
        let first_hub = device("Hub A", &[], &[]);
        let mut second_hub = device("Hub B", &[], &[]);
        second_hub.address = "11:22:33:44:55:66".into();
        feed.send_replace(Some(vec![first_hub.clone(), second_hub.clone()]));
        let second = join_scan(&active, &scan, async {
            panic!("overlapping scans must share the adapter")
        })
        .await
        .unwrap();
        drop(feed);

        for (updates, expected, excluded) in [
            (first, &first_hub, &second_hub),
            (second, &second_hub, &first_hub),
        ] {
            let client = SessionState::default();
            let params = json!({"filters": [{"name": expected.name}]});
            let specs = parse_filters(&params).unwrap();
            let scan = client.begin_discovery(&params, &specs).unwrap();
            let (out, mut messages) = mpsc::channel(4);
            stream_scan(&scan, &specs, &[], &out, updates.as_ref().clone()).await;
            let row: Value =
                serde_json::from_str(&messages.try_recv().unwrap().into_text().unwrap()).unwrap();
            let done: Value =
                serde_json::from_str(&messages.try_recv().unwrap().into_text().unwrap()).unwrap();
            assert_eq!(row["method"], "didDiscoverPeripheral");
            assert_eq!(row["params"]["name"], expected.name);
            assert!(client.connection_allowance(&expected.address).is_ok());
            assert!(client.connection_allowance(&excluded.address).is_err());
            assert_eq!(done["method"], "discoverDidFinish");
            assert_eq!(done["params"]["count"], 1);
            assert!(messages.try_recv().is_err());
        }

        let (_next_feed, next_updates) = watch::channel(None);
        let next = join_scan(&active, &scan, async { Ok(Arc::new(next_updates)) })
            .await
            .unwrap();
        assert!(next.borrow().is_none());
    }

    #[tokio::test]
    async fn last_scan_subscriber_releases_the_watch_and_stale_stop_spares_a_replacement() {
        let active = tokio::sync::Mutex::new(Weak::new());
        let scan = test_scan(&SessionState::default());
        let (feed, updates) = watch::channel(None);
        let first = join_scan(&active, &scan, async { Ok(Arc::new(updates)) })
            .await
            .unwrap();
        let second = join_scan(&active, &scan, async { panic!("adapter scan was not shared") })
            .await
            .unwrap();
        let idle = Arc::downgrade(&first);
        drop(first);
        assert!(!feed.is_closed());
        drop(second);
        assert!(feed.is_closed());

        let (_replacement_feed, updates) = watch::channel(None);
        let replacement = join_scan(&active, &scan, async { Ok(Arc::new(updates)) })
            .await
            .unwrap();
        stop_idle_scan(&active, &idle, async {
            panic!("stale stop reached the adapter")
        })
        .await;
        assert!(active.lock().await.ptr_eq(&Arc::downgrade(&replacement)));

        let idle = Arc::downgrade(&replacement);
        drop(replacement);
        let mut stopped = false;
        stop_idle_scan(&active, &idle, async { stopped = true }).await;
        assert!(stopped);
        assert!(!active.lock().await.ptr_eq(&idle));
    }

    #[tokio::test]
    async fn a_cancelled_chooser_stops_waiting_for_the_shared_scan_lock() {
        let session = SessionState::default();
        let scan = test_scan(&session);
        let active = tokio::sync::Mutex::new(Weak::new());
        let guard = active.lock().await;
        let joining = join_scan(&active, &scan, async { panic!("cancelled scan started") });
        tokio::pin!(joining);
        tokio::select! {
            biased;
            _ = &mut joining => panic!("chooser acquired a held scan lock"),
            _ = std::future::ready(()) => {}
        }
        session.stop_discovery(1, None).unwrap();
        let error = tokio::time::timeout(Duration::from_secs(1), joining)
            .await
            .unwrap()
            .unwrap_err();
        assert_eq!(error, "discovery was stopped");
        drop(guard);
    }

    #[tokio::test]
    async fn a_stopped_chooser_never_joins_an_existing_scan() {
        let (_feed, updates) = watch::channel(None);
        let updates = Arc::new(updates);
        let active = tokio::sync::Mutex::new(Arc::downgrade(&updates));
        let session = SessionState::default();
        let scan = test_scan(&session);
        session.stop_discovery(1, None).unwrap();
        let result = join_scan(&active, &scan, async { panic!("cancelled scan started") }).await;
        assert!(result.is_err());
        assert_eq!(Arc::strong_count(&updates), 1);
    }

    #[tokio::test]
    async fn a_cancelled_chooser_stops_waiting_for_the_adapter_lock() {
        let guard = ADAPTER_CONNECTION.lock().await;
        let session = SessionState::default();
        let scan = test_scan(&session);
        let starting = start_adapter_scan(&scan);
        tokio::pin!(starting);
        tokio::select! {
            biased;
            _ = &mut starting => panic!("chooser acquired a held adapter lock"),
            _ = std::future::ready(()) => {}
        }
        session.stop_discovery(1, None).unwrap();
        let result = tokio::time::timeout(Duration::from_secs(1), starting)
            .await
            .unwrap();
        assert!(result.is_err());
        drop(guard);
    }

    #[tokio::test]
    async fn transport_cleanup_stops_its_scan_before_waiting_for_the_adapter() {
        let guard = ADAPTER_CONNECTION.lock().await;
        let session = SessionState::default();
        let scan = test_scan(&session);
        let other = test_scan(&SessionState::default());
        let cleanup = cleanup(&session);
        tokio::pin!(cleanup);
        tokio::select! {
            biased;
            _ = &mut cleanup => panic!("cleanup acquired a held adapter lock"),
            _ = std::future::ready(()) => {}
        }
        assert!(*scan.stopped.borrow());
        assert!(!*other.stopped.borrow());
        assert!(session.begin_discovery(&json!({}), &[]).is_err());
        drop(guard);
        cleanup.await;
    }

    #[test]
    fn a_closing_session_rejects_gatt_operations_while_it_still_owns_the_adapter() {
        let session = SessionState::default();
        session.connection.owned.store(true, Ordering::Release);
        assert!(session.require_connection().is_ok());
        session.connection.closed.store(true, Ordering::Release);
        assert_eq!(
            session.require_connection().unwrap_err(),
            "Bluetooth session closed"
        );
    }

    #[tokio::test]
    async fn stopping_discovery_keeps_only_the_selected_device_and_ignores_stale_ids() {
        let client = SessionState::default();
        let params = json!({"filters": [{"services": [LEGO_SERVICE]}], "scanId": 2});
        let scan = client
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        let selected = device("Hub A", &[LEGO_SERVICE], &[]);
        let mut other = device("Hub B", &[LEGO_SERVICE], &[]);
        other.address = "11:22:33:44:55:66".into();
        let (out, mut messages) = mpsc::channel(4);
        scan.report_device(&out, &selected);
        client.stop_discovery(1, None).unwrap();
        assert!(client.stop_discovery(2, Some(&other.address)).is_err());

        scan.report_device(&out, &other);
        assert!(client.connection_allowance(&other.address).is_ok());
        client.stop_discovery(2, Some(&selected.address)).unwrap();
        client.stop_discovery(2, None).unwrap();
        assert_eq!(
            client.connection_allowance(&selected.address).unwrap(),
            HashSet::from([Uuid::parse_str(LEGO_SERVICE).unwrap()])
        );
        assert!(client.connection_allowance(&other.address).is_err());
        assert!(messages.try_recv().is_ok());
        assert!(messages.try_recv().is_ok());
        scan.report_device(&out, &other);
        scan.finish(&out).await;
        scan.notify(&out, "discoverDidFail", json!({})).await;
        assert!(messages.try_recv().is_err());
    }

    #[tokio::test]
    async fn confirmed_device_grants_survive_later_choosers_until_the_session_ends() {
        let session = SessionState::default();
        let other_client = SessionState::default();
        let lego = device("Hub A", &[LEGO_SERVICE], &[]);
        let mut battery = device("Hub B", &[BATTERY_SERVICE], &[]);
        battery.address = "11:22:33:44:55:66".into();
        let (out, _messages) = mpsc::channel(10);
        let first = json!({"filters": [{"services": [LEGO_SERVICE]}], "scanId": 1});
        session
            .begin_discovery(&first, &parse_filters(&first).unwrap())
            .unwrap()
            .report_device(&out, &lego);
        session.stop_discovery(1, Some(&lego.address)).unwrap();
        assert!(session.has_confirmed_selection(&lego.address));

        let second = json!({"filters": [{"namePrefix": "Hub"}], "optionalServices": [BATTERY_SERVICE], "scanId": 2});
        let specs = parse_filters(&second).unwrap();
        let scan = session.begin_discovery(&second, &specs).unwrap();
        scan.report_device(&out, &battery);
        scan.report_device(&out, &lego);
        other_client.begin_discovery(&second, &specs).unwrap();
        assert!(other_client.connection_allowance(&lego.address).is_err());
        assert!(!other_client.has_confirmed_selection(&lego.address));
        assert_eq!(
            session.connection_allowance(&lego.address).unwrap(),
            HashSet::from([Uuid::parse_str(LEGO_SERVICE).unwrap()])
        );

        session.stop_discovery(2, Some(&battery.address)).unwrap();
        let cancelled = json!({"filters": [{"namePrefix": "Hub"}], "scanId": 3});
        session
            .begin_discovery(&cancelled, &parse_filters(&cancelled).unwrap())
            .unwrap();
        session.stop_discovery(3, None).unwrap();
        assert_eq!(
            session.connection_allowance(&lego.address).unwrap(),
            HashSet::from([Uuid::parse_str(LEGO_SERVICE).unwrap()])
        );
        assert_eq!(
            session.connection_allowance(&battery.address).unwrap(),
            HashSet::from([Uuid::parse_str(BATTERY_SERVICE).unwrap()])
        );

        cleanup(&session).await;
        assert!(session
            .connection_allowance(&lego.address)
            .unwrap()
            .is_empty());
        assert!(session
            .connection_allowance(&battery.address)
            .unwrap()
            .is_empty());
    }

    #[tokio::test]
    async fn confirmed_cache_miss_refreshes_before_one_retry() {
        let mut attempts = 0;
        let refreshes = AtomicUsize::new(0);
        connect_with_cache_refresh(
            true,
            || {
                attempts += 1;
                if attempts == 1 {
                    assert_eq!(refreshes.load(Ordering::Relaxed), 0);
                    std::future::ready(Err(BleError::UnknownPeripheral("hub".into())))
                } else {
                    assert_eq!(refreshes.load(Ordering::Relaxed), 1);
                    std::future::ready(Ok(()))
                }
            },
            async {
                refreshes.fetch_add(1, Ordering::Relaxed);
                Ok(())
            },
        )
        .await
        .unwrap();
        assert_eq!(attempts, 2);
    }

    #[tokio::test]
    async fn a_successful_connection_publishes_its_services_without_releasing_the_link() {
        let session = SessionState::default();
        session
            .initialize_connection("hub", Some(7), async { Ok(test_services()) }, async {
                panic!("successful connection was released")
            })
            .await
            .unwrap();
        assert!(session.require_connection().is_ok());
        assert!(session.has_connected_services().unwrap());
        let peripheral = session.peripheral.lock().unwrap();
        assert!(peripheral.as_ref().unwrap().disconnect_tokens.contains(&7));
    }

    #[tokio::test]
    async fn an_unreported_device_does_not_start_connection_initialization() {
        let session = SessionState::default();
        let _scan = test_scan(&session);
        let error = session
            .initialize_connection(
                "unknown hub",
                None,
                async { panic!("unreported device reached the adapter") },
                async { panic!("unreported device had nothing to release") },
            )
            .await
            .unwrap_err();
        assert_eq!(error, "invalid peripheralId: unknown hub");
        assert!(!session.connection.owned.load(Ordering::Acquire));
    }

    #[tokio::test]
    async fn a_failed_connection_rolls_back_but_keeps_confirmed_grants_for_retry() {
        let session = SessionState::default();
        let hub = device("Hub", &[LEGO_SERVICE], &[]);
        let params = json!({"filters": [{"services": [LEGO_SERVICE]}], "scanId": 1});
        let scan = session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        let (out, _messages) = mpsc::channel(1);
        scan.report_device(&out, &hub);
        session.stop_discovery(1, Some(&hub.address)).unwrap();
        let mut released = false;
        let error = session
            .initialize_connection(
                &hub.address,
                Some(7),
                async { Err("GATT discovery failed".into()) },
                async {
                    released = true;
                    Ok(())
                },
            )
            .await
            .unwrap_err();
        assert!(released);
        assert_eq!(error, "GATT discovery failed");
        assert!(session.require_connection().is_err());
        assert!(session.peripheral.lock().unwrap().is_none());
        assert!(session.has_confirmed_selection(&hub.address));
        session
            .initialize_connection(&hub.address, Some(8), async { Ok(vec![]) }, async {
                panic!("successful retry was released")
            })
            .await
            .unwrap();
        assert!(session
            .check_allowed_service(&json!({"serviceId": LEGO_SERVICE}))
            .is_ok());
    }

    #[tokio::test]
    async fn failed_rollback_keeps_the_link_owned_but_refuses_gatt_calls() {
        let session = SessionState::default();
        let error = session
            .initialize_connection(
                "hub",
                Some(7),
                async { Err("GATT discovery failed".into()) },
                async { Err("disconnect failed".into()) },
            )
            .await
            .unwrap_err();
        assert_eq!(error, "GATT discovery failed");
        assert!(session.connection.owned.load(Ordering::Acquire));
        assert!(!session.has_connected_services().unwrap());
        let (out, _messages) = mpsc::channel(1);
        let error = handle("write", &json!({}), &out, &session)
            .await
            .unwrap_err();
        assert_eq!(error, "Bluetooth services are unavailable");
        session
            .disconnect_peripheral("hub", None, async { Ok(()) })
            .await
            .unwrap();
        assert!(!session.connection.owned.load(Ordering::Acquire));
    }

    #[tokio::test]
    async fn a_session_closed_during_initialization_releases_the_link_without_publishing_services()
    {
        let session = SessionState::default();
        let mut released = false;
        let error = session
            .initialize_connection(
                "hub",
                Some(7),
                async {
                    session.connection.closed.store(true, Ordering::Release);
                    Ok(vec![])
                },
                async {
                    released = true;
                    Ok(())
                },
            )
            .await
            .unwrap_err();
        assert_eq!(error, "Bluetooth session closed");
        assert!(released);
        assert!(!session.has_connected_services().unwrap());
        let retry = session
            .initialize_connection(
                "hub",
                Some(8),
                async { panic!("closed session began another connection") },
                async { panic!("closed session had nothing to release") },
            )
            .await
            .unwrap_err();
        assert_eq!(retry, "Bluetooth session closed");
    }

    #[tokio::test]
    async fn failed_initialization_does_not_release_a_link_that_already_dropped() {
        let session = SessionState::default();
        let error = session
            .initialize_connection(
                "hub",
                None,
                async {
                    session.connection.owned.store(false, Ordering::Release);
                    *session.peripheral.lock().unwrap() = None;
                    Err("link lost".into())
                },
                async { panic!("dropped link was released again") },
            )
            .await
            .unwrap_err();
        assert_eq!(error, "link lost");
        assert!(session.peripheral.lock().unwrap().is_none());
    }

    #[tokio::test]
    async fn cache_refresh_is_skipped_for_unconfirmed_devices_and_other_errors() {
        for (confirmed, result) in [
            (
                false,
                Err(BleError::UnknownPeripheral("unconfirmed".into())),
            ),
            (true, Err(BleError::ConnectionFailed)),
            (true, Ok(())),
        ] {
            let expected = result.as_ref().err().map(ToString::to_string);
            let mut initial_result = Some(result);
            let actual = connect_with_cache_refresh(
                confirmed,
                || std::future::ready(initial_result.take().expect("unexpected retry")),
                async { panic!("unexpected adapter scan") },
            )
            .await;
            assert_eq!(actual.err().map(|error| error.to_string()), expected);
        }
    }

    #[tokio::test]
    async fn a_failed_refresh_does_not_retry_and_a_second_cache_miss_ends_recovery() {
        for (refresh, expected_attempts) in [(Err(BleError::NoAdapters), 1), (Ok(()), 2)] {
            let mut attempts = 0;
            let result = connect_with_cache_refresh(
                true,
                || {
                    attempts += 1;
                    std::future::ready(Err(BleError::UnknownPeripheral("hub".into())))
                },
                std::future::ready(refresh),
            )
            .await;
            assert_eq!(attempts, expected_attempts);
            if attempts == 1 {
                assert!(matches!(result, Err(BleError::NoAdapters)));
            } else {
                assert!(matches!(result, Err(BleError::UnknownPeripheral(id)) if id == "hub"));
            }
        }
    }

    #[tokio::test]
    async fn adapter_cache_refresh_matches_the_selected_address_even_with_identical_names() {
        let chosen = device("Hub", &[], &[]);
        let mut other = chosen.clone();
        other.address = "11:22:33:44:55:66".into();
        let (send, mut receive) = mpsc::channel(2);
        send.send(vec![other.clone()]).await.unwrap();
        drop(send);
        assert!(!wait_for_peripheral(&mut receive, &chosen.address).await);

        let (send, mut receive) = mpsc::channel(2);
        send.send(vec![other]).await.unwrap();
        send.send(vec![chosen.clone()]).await.unwrap();
        assert!(wait_for_peripheral(&mut receive, &chosen.address).await);
        assert!(!receive.is_closed());
    }

    #[tokio::test]
    async fn forgetting_only_releases_the_target_and_requires_a_new_selection() {
        let session = SessionState::default();
        let hub = device("Hub", &[LEGO_SERVICE, BATTERY_SERVICE], &[]);
        let mut other = device("Other hub", &[BATTERY_SERVICE], &[]);
        other.address = "11:22:33:44:55:66".into();
        let (out, _messages) = mpsc::channel(8);

        for (scan_id, peripheral, service) in
            [(1, &other, BATTERY_SERVICE), (2, &hub, LEGO_SERVICE)]
        {
            let params = json!({"filters": [{"services": [service]}], "scanId": scan_id});
            let scan = session
                .begin_discovery(&params, &parse_filters(&params).unwrap())
                .unwrap();
            scan.report_device(&out, peripheral);
            session
                .stop_discovery(scan_id, Some(&peripheral.address))
                .unwrap();
        }
        session.prepare_connection(&hub.address).unwrap();
        session.connection.owned.store(true, Ordering::Release);
        session.set_connected_services(test_services()).unwrap();
        session
            .forget_device(&other.address, async {
                panic!("forgetting another device reached the adapter")
            })
            .await
            .unwrap();
        assert!(session.require_connection().is_ok());

        let mut released = false;
        session
            .forget_device(&hub.address, async {
                released = true;
                Ok(())
            })
            .await
            .unwrap();
        assert!(released);
        assert!(session.require_connection().is_err());
        assert!(session.connection_allowance(&hub.address).is_err());
        session
            .forget_device(&hub.address, async {
                panic!("forgetting an already forgotten device reached the adapter")
            })
            .await
            .unwrap();

        let params = json!({"filters": [{"services": [BATTERY_SERVICE]}], "scanId": 3});
        let scan = session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        scan.report_device(&out, &hub);
        assert!(session.connection_allowance(&hub.address).is_err());
        session.stop_discovery(3, Some(&hub.address)).unwrap();
        assert_eq!(
            session.connection_allowance(&hub.address).unwrap(),
            HashSet::from([Uuid::parse_str(BATTERY_SERVICE).unwrap()])
        );
        assert!(session.connection_allowance(&other.address).is_err());
    }

    #[tokio::test]
    async fn a_failed_forget_release_leaves_the_device_connected_and_selected() {
        let session = SessionState::default();
        let hub = device("Hub", &[LEGO_SERVICE], &[]);
        let (out, _messages) = mpsc::channel(4);
        let params = json!({"filters": [{"services": [LEGO_SERVICE]}], "scanId": 1});
        let scan = session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        scan.report_device(&out, &hub);
        session.stop_discovery(1, Some(&hub.address)).unwrap();
        session.prepare_connection(&hub.address).unwrap();
        session.connection.owned.store(true, Ordering::Release);

        let error = session
            .forget_device(&hub.address, async { Err("release failed".into()) })
            .await
            .unwrap_err();
        assert_eq!(error, "release failed");
        assert!(session.require_connection().is_ok());
        assert!(session.has_confirmed_selection(&hub.address));
        assert!(session
            .check_allowed_service(&json!({"serviceId": LEGO_SERVICE}))
            .is_ok());
    }

    #[tokio::test]
    async fn reselecting_a_device_adds_confirmed_services_for_its_next_connection() {
        let session = SessionState::default();
        let hub = device("Hub", &[LEGO_SERVICE, BATTERY_SERVICE], &[]);
        let (out, _messages) = mpsc::channel(4);
        for (scan_id, service) in [(1, LEGO_SERVICE), (2, BATTERY_SERVICE)] {
            let params = json!({"filters": [{"services": [service]}], "scanId": scan_id});
            let scan = session
                .begin_discovery(&params, &parse_filters(&params).unwrap())
                .unwrap();
            scan.report_device(&out, &hub);
            session.stop_discovery(scan_id, Some(&hub.address)).unwrap();
            if scan_id == 1 {
                session.prepare_connection(&hub.address).unwrap();
            }
        }

        let battery_params = json!({"serviceId": BATTERY_SERVICE});
        assert!(session.check_allowed_service(&battery_params).is_err());
        session.prepare_connection(&hub.address).unwrap();
        assert!(session.check_allowed_service(&battery_params).is_ok());
        assert!(session
            .check_allowed_service(&json!({"serviceId": LEGO_SERVICE}))
            .is_ok());
    }

    #[tokio::test]
    async fn a_stale_or_withdrawn_selection_gets_a_retryable_rpc_error() {
        let session = SessionState::default();
        let hub = device("Hub", &[LEGO_SERVICE], &[]);
        let (out, mut replies) = mpsc::channel(8);

        for id in [1, 2] {
            let params = json!({"scanId": id, "filters": [{"services": [LEGO_SERVICE]}]});
            let scan = session
                .begin_discovery(&params, &parse_filters(&params).unwrap())
                .unwrap();
            scan.report_device(&out, &hub);
            assert!(replies.try_recv().is_ok());
            if id == 2 {
                assert!(scan.withdraw_device(&hub.address));
            }
        }

        for id in [1, 2] {
            let frame = json!({
                "jsonrpc": "2.0", "id": id, "method": "stopDiscovery",
                "params": {"scanId": id, "peripheralId": hub.address}
            });
            dispatch(&frame.to_string(), &out, &session).await;
            let response: Value =
                serde_json::from_str(&replies.try_recv().unwrap().into_text().unwrap()).unwrap();
            assert_eq!(response["error"]["code"], SELECTION_UNAVAILABLE);
            assert!(!session.has_confirmed_selection(&hub.address));
        }
    }

    #[tokio::test]
    async fn a_closed_scan_confirms_only_an_existing_selection() {
        let session = SessionState::default();
        let hub = device("Hub", &[LEGO_SERVICE], &[]);
        let params = json!({"scanId": 3, "filters": [{"services": [LEGO_SERVICE]}]});
        let scan = session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        let (out, _messages) = mpsc::channel(4);
        scan.report_device(&out, &hub);
        session.stop_discovery(3, Some(&hub.address)).unwrap();
        session.stop_discovery(3, Some(&hub.address)).unwrap();
        assert!(session.stop_discovery(3, Some("another device")).is_err());
        assert!(session.stop_discovery(2, None).is_ok());

        session
            .forget_device(&hub.address, async { panic!("no connection to release") })
            .await
            .unwrap();
        assert!(session.stop_discovery(3, Some(&hub.address)).is_err());

        let params = json!({"scanId": 4, "filters": [{"services": [LEGO_SERVICE]}]});
        let replacement = session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        replacement.report_device(&out, &hub);
        session.stop_discovery(4, None).unwrap();
        assert!(session.stop_discovery(4, Some(&hub.address)).is_err());
    }

    #[tokio::test]
    async fn cancelling_discovery_releases_a_worker_waiting_to_publish_completion() {
        let client = SessionState::default();
        let params = json!({"filters": [{"namePrefix": "Hub"}], "scanId": 8});
        let specs = parse_filters(&params).unwrap();
        let scan = client.begin_discovery(&params, &specs).unwrap();
        let hub = device("Hub", &[], &[]);
        let (out, _messages) = mpsc::channel(1);
        scan.report_device(&out, &hub);
        let (feed, updates) = watch::channel(None);
        drop(feed);

        let worker = scan.until_stopped(stream_scan(&scan, &specs, &[], &out, updates));
        tokio::pin!(worker);
        assert!(
            tokio::time::timeout(std::time::Duration::from_millis(10), &mut worker)
                .await
                .is_err()
        );
        client.stop_discovery(8, None).unwrap();
        assert!(tokio::time::timeout(Duration::from_secs(1), worker)
            .await
            .unwrap()
            .is_none());
        assert!(client.connection_allowance(&hub.address).is_err());
    }

    #[test]
    fn malformed_fields_are_rejected_even_when_other_scan_criteria_are_valid() {
        for (field, invalid) in [
            ("name", json!(false)),
            ("namePrefix", json!("")),
            ("namePrefix", json!("é".repeat(125))),
            ("services", json!([])),
            ("services", json!(LEGO_SERVICE)),
            ("services", json!([4_294_967_296u64])),
            ("manufacturerData", json!({})),
            ("serviceData", json!({})),
        ] {
            let mut filter = json!({"name": "Hub", "namePrefix": "Hub"});
            filter[field] = invalid;
            assert!(
                parse_filters(&json!({"filters": [filter.clone()]})).is_err(),
                "{field}"
            );
            assert!(
                parse_exclusion_filters(&json!({"exclusionFilters": [filter]})).is_err(),
                "{field}"
            );
        }
    }

    #[tokio::test]
    async fn malformed_discovery_is_refused_before_the_radio_is_needed() {
        let session = SessionState::default();
        let (out, _messages) = mpsc::channel(4);
        let params = json!({"filters": [{"name": "Hub", "services": null}]});
        let error = handle("discover", &params, &out, &session)
            .await
            .unwrap_err();
        assert_eq!(error, "services must be a nonempty array");
        assert!(session.discovery.lock().unwrap().current.is_none());
    }

    #[test]
    fn name_filters_use_utf8_byte_lengths_and_empty_exact_names_are_restrictive() {
        let name = "é".repeat(124);
        let specs =
            parse_filters(&json!({"filters": [{"name": name, "namePrefix": name}]})).unwrap();
        assert!(device_matches(&specs, &device(&name, &[], &[])));
        assert!(!device_matches(&specs, &device("Hub", &[], &[])));

        let exact_empty =
            parse_filters(&json!({"filters": [{"name": "", "services": [LEGO_SERVICE]}]})).unwrap();
        assert!(!device_matches(
            &exact_empty,
            &device("Hub", &[LEGO_SERVICE], &[])
        ));
        assert!(!device_matches(
            &exact_empty,
            &device("", &[LEGO_SERVICE], &[])
        ));
    }

    #[test]
    fn uuid_numbers_must_fit_the_short_uuid_width() {
        assert_eq!(
            parse_uuid(Some(&json!(u32::MAX))).unwrap(),
            short_uuid(u32::MAX)
        );
        for invalid in [json!(-1), json!(1.5), json!(4_294_967_296u64)] {
            assert!(parse_uuid(Some(&invalid)).is_err());
        }
    }

    #[test]
    fn service_data_requires_each_advertised_uuid_and_matches_masked_prefixes() {
        let specs = parse_filters(&json!({"filters": [{"serviceData": {
            BATTERY_SERVICE: {"dataPrefix": [0x40, 0x55], "mask": [0xf0, 0xff]},
            LEGO_SERVICE: {"dataPrefix": []}
        }}]}))
        .unwrap();
        let battery = Uuid::parse_str(BATTERY_SERVICE).unwrap();
        let lego = Uuid::parse_str(LEGO_SERVICE).unwrap();
        let mut hub = device("Hub", &[BATTERY_SERVICE], &[]);
        hub.service_data.insert(battery, vec![0x4f, 0x55, 0x66]);
        assert!(!device_matches(&specs, &hub));

        hub.service_data.insert(lego, vec![]);
        assert!(device_matches(&specs, &hub));
        for data in [vec![0x4f], vec![0x3f, 0x55], vec![0x4f, 0x56]] {
            hub.service_data.insert(battery, data);
            assert!(!device_matches(&specs, &hub));
        }
    }

    #[test]
    fn malformed_advertisement_filters_are_rejected() {
        for pattern in [
            json!({"dataPrefix": [1], "mask": null}),
            json!({"dataPrefix": [1], "mask": [256]}),
            json!({"dataPrefix": [1, 2], "mask": [255]}),
            json!({"dataPrefix": [256]}),
        ] {
            assert!(parse_filters(&json!({"filters": [{"serviceData": {
                BATTERY_SERVICE: pattern
            }}]}))
            .is_err());
        }
        for options in [
            json!({"exclusionFilters": []}),
            json!({"exclusionFilters": [{}]}),
            json!({"exclusionFilters": [{"name": "Hub"}], "acceptAllDevices": true}),
        ] {
            assert!(parse_exclusion_filters(&options).is_err());
        }
    }

    #[tokio::test]
    async fn exclusions_apply_before_results_are_reported_or_authorized() {
        let params = json!({
            "filters": [{"services": [LEGO_SERVICE], "serviceData": {
                BATTERY_SERVICE: {"dataPrefix": []}
            }}],
            "exclusionFilters": [
                {"namePrefix": "Test", "serviceData": {BATTERY_SERVICE: {"dataPrefix": [0xff]}}},
                {"services": ["180d"]}
            ],
            "optionalServices": ["180a"]
        });
        let specs = parse_filters(&params).unwrap();
        let exclusions = parse_exclusion_filters(&params).unwrap();
        let battery = Uuid::parse_str(BATTERY_SERVICE).unwrap();
        let mut visible = device("Test hub", &[LEGO_SERVICE], &[]);
        visible.service_data.insert(battery, vec![0x01]);
        let mut hidden_by_data = visible.clone();
        hidden_by_data.address = "11:22:33:44:55:66".into();
        hidden_by_data.service_data.insert(battery, vec![0xff]);
        let mut hidden_by_service = visible.clone();
        hidden_by_service.address = "11:22:33:44:55:77".into();
        hidden_by_service.services.push(short_uuid(0x180d));
        let (feed, updates) = watch::channel(Some(vec![
            hidden_by_data.clone(),
            visible.clone(),
            hidden_by_service.clone(),
        ]));
        drop(feed);

        let client = SessionState::default();
        let scan = client.begin_discovery(&params, &specs).unwrap();
        let (out, mut messages) = mpsc::channel(4);
        stream_scan(&scan, &specs, &exclusions, &out, updates).await;
        let row: Value =
            serde_json::from_str(&messages.try_recv().unwrap().into_text().unwrap()).unwrap();
        let done: Value =
            serde_json::from_str(&messages.try_recv().unwrap().into_text().unwrap()).unwrap();
        assert_eq!(row["params"]["peripheralId"], visible.address);
        assert_eq!(done["params"]["count"], 1);
        assert!(messages.try_recv().is_err());
        assert_eq!(
            client.connection_allowance(&visible.address).unwrap(),
            HashSet::from([Uuid::parse_str(LEGO_SERVICE).unwrap(), short_uuid(0x180a)])
        );
        assert!(client
            .connection_allowance(&hidden_by_data.address)
            .is_err());
        assert!(client
            .connection_allowance(&hidden_by_service.address)
            .is_err());
    }

    #[tokio::test]
    async fn an_updated_excluded_advertisement_withdraws_before_notifying_the_chooser() {
        let session = SessionState::default();
        let params = json!({
            "scanId": 3,
            "filters": [{"namePrefix": "Hub"}],
            "exclusionFilters": [{"serviceData": {BATTERY_SERVICE: {"dataPrefix": [255]}}}]
        });
        let specs = parse_filters(&params).unwrap();
        let exclusions = parse_exclusion_filters(&params).unwrap();
        let scan = session.begin_discovery(&params, &specs).unwrap();
        let hub = device("Hub", &[], &[]);
        let mut excluded = hub.clone();
        excluded.service_data.insert(short_uuid(0x180f), vec![255]);
        let (feed, updates) = watch::channel(Some(vec![hub.clone()]));
        let (out, mut messages) = mpsc::channel(1);
        let worker = stream_scan(&scan, &specs, &exclusions, &out, updates);
        tokio::pin!(worker);

        assert!(futures_util::poll!(&mut worker).is_pending());
        assert!(session.connection_allowance(&hub.address).is_ok());
        feed.send_replace(Some(vec![excluded]));
        assert!(futures_util::poll!(&mut worker).is_pending());
        assert!(session.connection_allowance(&hub.address).is_err());
        assert!(session.stop_discovery(3, Some(&hub.address)).is_err());

        let reported: Value =
            serde_json::from_str(&messages.try_recv().unwrap().into_text().unwrap()).unwrap();
        assert_eq!(reported["method"], "didDiscoverPeripheral");
        assert!(futures_util::poll!(&mut worker).is_pending());
        let lost: Value =
            serde_json::from_str(&messages.try_recv().unwrap().into_text().unwrap()).unwrap();
        assert_eq!(lost["method"], "didLosePeripheral");
        assert_eq!(
            lost["params"],
            json!({"scanId": 3, "peripheralId": hub.address})
        );

        feed.send_replace(Some(vec![hub.clone()]));
        assert!(futures_util::poll!(&mut worker).is_pending());
        let reappeared: Value =
            serde_json::from_str(&messages.try_recv().unwrap().into_text().unwrap()).unwrap();
        assert_eq!(reappeared["method"], "didDiscoverPeripheral");
        assert!(session.connection_allowance(&hub.address).is_ok());
        drop(feed);
        worker.await;
    }

    #[tokio::test]
    async fn withdrawing_a_provisional_device_keeps_earlier_confirmed_services() {
        let session = SessionState::default();
        let (out, mut messages) = mpsc::channel(4);
        let hub = device("Hub", &[LEGO_SERVICE, BATTERY_SERVICE], &[]);
        let first = json!({"scanId": 1, "filters": [{"services": [LEGO_SERVICE]}]});
        let scan = session
            .begin_discovery(&first, &parse_filters(&first).unwrap())
            .unwrap();
        scan.report_device(&out, &hub);
        session.stop_discovery(1, Some(&hub.address)).unwrap();
        assert!(!scan.withdraw_device(&hub.address));
        assert!(messages.try_recv().is_ok());

        let second = json!({
            "scanId": 2, "filters": [{"services": [BATTERY_SERVICE]}],
            "exclusionFilters": [{"name": "Development hub"}]
        });
        let specs = parse_filters(&second).unwrap();
        let exclusions = parse_exclusion_filters(&second).unwrap();
        let scan = session.begin_discovery(&second, &specs).unwrap();
        scan.report_device(&out, &hub);
        assert!(messages.try_recv().is_ok());
        let mut excluded = hub.clone();
        excluded.name = "Development hub".into();
        let (feed, updates) = watch::channel(Some(vec![excluded]));
        drop(feed);
        stream_scan(&scan, &specs, &exclusions, &out, updates).await;

        assert_eq!(
            session.connection_allowance(&hub.address).unwrap(),
            HashSet::from([Uuid::parse_str(LEGO_SERVICE).unwrap()])
        );
        assert!(session.stop_discovery(2, Some(&hub.address)).is_err());
        let lost: Value =
            serde_json::from_str(&messages.try_recv().unwrap().into_text().unwrap()).unwrap();
        assert_eq!(lost["method"], "didLosePeripheral");
        let done: Value =
            serde_json::from_str(&messages.try_recv().unwrap().into_text().unwrap()).unwrap();
        assert_eq!(done["params"]["count"], 0);
    }

    #[test]
    fn scan_updates_retry_changed_advertisements_and_skip_duplicate_payloads() {
        let session = SessionState::default();
        let params = json!({"scanId": 18, "filters": [{"namePrefix": "Hub"}]});
        let scan = session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        let mut hub = device("Hub", &[], &[]);
        let (out, mut messages) = mpsc::channel(1);
        scan.report_device(&out, &hub);
        let old_rssi = hub.rssi.unwrap();
        hub.name = "Hub renamed".into();
        hub.rssi = Some(-72);
        scan.report_device(&out, &hub);

        let first: Value =
            serde_json::from_str(&messages.try_recv().unwrap().into_text().unwrap()).unwrap();
        assert_eq!(first["method"], "didDiscoverPeripheral");
        assert_eq!(first["params"]["rssi"], old_rssi);
        assert!(messages.try_recv().is_err());

        scan.report_device(&out, &hub);
        let changed: Value =
            serde_json::from_str(&messages.try_recv().unwrap().into_text().unwrap()).unwrap();
        assert_eq!(changed["method"], "didUpdatePeripheral");
        assert_eq!(
            changed["params"],
            json!({
                "scanId": 18, "peripheralId": hub.address, "name": hub.name, "rssi": -72
            })
        );

        scan.report_device(&out, &hub);
        assert!(messages.try_recv().is_err());
        hub.rssi = None;
        scan.report_device(&out, &hub);
        let unknown: Value =
            serde_json::from_str(&messages.try_recv().unwrap().into_text().unwrap()).unwrap();
        assert_eq!(unknown["params"]["rssi"], 127);
    }

    #[tokio::test]
    async fn changed_names_can_withdraw_modern_rows_while_legacy_discovery_is_one_shot() {
        for scan_id in [Some(18), None] {
            let session = SessionState::default();
            let params = json!({"scanId": scan_id, "filters": [{"name": "Hub"}]});
            let specs = parse_filters(&params).unwrap();
            let scan = session.begin_discovery(&params, &specs).unwrap();
            let mut hub = device("Hub", &[], &[]);
            let (out, mut messages) = mpsc::channel(4);
            scan.report_device(&out, &hub);
            assert!(messages.try_recv().is_ok());

            hub.rssi = Some(-61);
            scan.report_device(&out, &hub);
            assert_eq!(messages.try_recv().is_ok(), scan_id.is_some());

            hub.name = "Different name".into();
            let (feed, updates) = watch::channel(Some(vec![hub.clone()]));
            drop(feed);
            stream_scan(&scan, &specs, &[], &out, updates).await;
            if scan_id.is_some() {
                let lost: Value =
                    serde_json::from_str(&messages.try_recv().unwrap().into_text().unwrap())
                        .unwrap();
                assert_eq!(lost["method"], "didLosePeripheral");
                assert!(session.connection_allowance(&hub.address).is_err());
            } else {
                assert!(session.connection_allowance(&hub.address).is_ok());
            }
            let done: Value =
                serde_json::from_str(&messages.try_recv().unwrap().into_text().unwrap()).unwrap();
            assert_eq!(done["method"], "discoverDidFinish");
            assert!(messages.try_recv().is_err());
        }
    }

    #[tokio::test]
    async fn a_closed_scan_suppresses_late_rows_and_failure_notifications() {
        let session = SessionState::default();
        let params = json!({"filters": [{"namePrefix": "Hub"}]});
        let specs = parse_filters(&params).unwrap();
        let scan = session.begin_discovery(&params, &specs).unwrap();
        let (out, mut messages) = mpsc::channel(4);
        cleanup(&session).await;
        scan.report_device(&out, &device("Hub", &[], &[]));
        scan.finish(&out).await;
        scan_failed(&scan, &out, "late failure").await;
        assert!(messages.try_recv().is_err());
        assert!(session.begin_discovery(&params, &specs).is_err());
    }

    #[test]
    fn backpressure_does_not_authorize_an_unreported_device() {
        let session = SessionState::default();
        let params = json!({"filters": [{"namePrefix": "Hub"}]});
        let scan = session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        let hub = device("Hub", &[], &[]);
        let (out, mut messages) = mpsc::channel(1);

        out.try_send(Message::Text("busy".into())).unwrap();
        scan.report_device(&out, &hub);
        assert!(session.connection_allowance(&hub.address).is_err());
        assert!(messages.try_recv().is_ok());

        scan.report_device(&out, &hub);
        assert!(session.connection_allowance(&hub.address).is_ok());
        assert!(messages.try_recv().is_ok());
        scan.report_device(&out, &hub);
        assert!(messages.try_recv().is_err());
    }

    async fn scan_frame(messages: &mut mpsc::Receiver<Message>) -> Value {
        let frame = tokio::time::timeout(Duration::from_secs(1), messages.recv())
            .await
            .expect("client did not receive a scan notification")
            .unwrap();
        serde_json::from_str(&frame.into_text().unwrap()).unwrap()
    }

    async fn expect_pending_scan(mut worker: std::pin::Pin<&mut impl Future<Output = ()>>) {
        tokio::select! {
            biased;
            _ = &mut worker => panic!("scan ended while a notification was pending"),
            _ = std::future::ready(()) => {}
        }
    }

    #[tokio::test]
    async fn a_blocked_loss_does_not_delay_revoking_a_second_device() {
        let session = SessionState::default();
        let scan = test_scan(&session);
        let specs = [ScanFilterSpec {
            name_prefix: Some("Hub".into()),
            ..Default::default()
        }];
        let mut first = device("Hub A", &[], &[]);
        let mut second = device("Hub B", &[], &[]);
        second.address = "11:22:33:44:55:66".into();
        let (out, mut messages) = mpsc::channel(1);
        assert!(scan.report_device(&out, &first));
        assert!(messages.try_recv().is_ok());
        assert!(scan.report_device(&out, &second));

        first.name = "Excluded A".into();
        let (feed, updates) = watch::channel(Some(vec![first.clone(), second.clone()]));
        let worker = stream_scan(&scan, &specs, &[], &out, updates);
        tokio::pin!(worker);
        expect_pending_scan(worker.as_mut()).await;
        assert!(session.connection_allowance(&first.address).is_err());
        assert!(session.connection_allowance(&second.address).is_ok());

        second.name = "Excluded B".into();
        feed.send_replace(Some(vec![first, second.clone()]));
        expect_pending_scan(worker.as_mut()).await;
        assert!(session.connection_allowance(&second.address).is_err());
        assert!(session.stop_discovery(1, Some(&second.address)).is_err());
    }

    #[tokio::test]
    async fn a_rediscovered_device_is_reported_after_its_queued_loss() {
        let session = SessionState::default();
        let scan = test_scan(&session);
        let specs = [ScanFilterSpec {
            name_prefix: Some("Hub".into()),
            ..Default::default()
        }];
        let (out, mut messages) = mpsc::channel(1);
        let hub = device("Hub", &[], &[]);
        assert!(scan.report_device(&out, &hub));

        let mut renamed = hub.clone();
        renamed.name = "Excluded".into();
        let (feed, updates) = watch::channel(Some(vec![renamed]));
        let worker = stream_scan(&scan, &specs, &[], &out, updates);
        tokio::pin!(worker);
        expect_pending_scan(worker.as_mut()).await;
        feed.send_replace(Some(vec![hub.clone()]));
        drop(feed);

        let consumer = async {
            for expected in [
                "didDiscoverPeripheral",
                "didLosePeripheral",
                "didDiscoverPeripheral",
            ] {
                let frame = scan_frame(&mut messages).await;
                assert_eq!(frame["method"], expected);
                assert_eq!(frame["params"]["peripheralId"], hub.address);
            }
            assert_eq!(scan_frame(&mut messages).await["params"]["count"], 1);
            assert!(session.connection_allowance(&hub.address).is_ok());
        };
        tokio::join!(worker, consumer);
    }

    #[tokio::test]
    async fn repeated_nonmatching_snapshots_send_one_loss_before_completion() {
        let session = SessionState::default();
        let scan = test_scan(&session);
        let specs = [ScanFilterSpec {
            name_prefix: Some("Hub".into()),
            ..Default::default()
        }];
        let (out, mut messages) = mpsc::channel(1);
        let mut hub = device("Hub", &[], &[]);
        assert!(scan.report_device(&out, &hub));
        hub.name = "Excluded".into();
        let (feed, updates) = watch::channel(Some(vec![hub.clone()]));
        let worker = stream_scan(&scan, &specs, &[], &out, updates);
        tokio::pin!(worker);
        expect_pending_scan(worker.as_mut()).await;
        feed.send_replace(Some(vec![hub]));
        expect_pending_scan(worker.as_mut()).await;
        drop(feed);

        let consumer = async {
            assert_eq!(
                scan_frame(&mut messages).await["method"],
                "didDiscoverPeripheral"
            );
            assert_eq!(
                scan_frame(&mut messages).await["method"],
                "didLosePeripheral"
            );
            let finish = scan_frame(&mut messages).await;
            assert_eq!(finish["method"], "discoverDidFinish");
            assert_eq!(finish["params"]["count"], 0);
        };
        tokio::join!(worker, consumer);
    }

    #[tokio::test]
    async fn pending_losses_leave_the_queue_when_the_chooser_cancels() {
        let session = SessionState::default();
        let scan = test_scan(&session);
        let specs = [ScanFilterSpec {
            name_prefix: Some("Hub".into()),
            ..Default::default()
        }];
        let (out, mut messages) = mpsc::channel(1);
        let mut hub = device("Hub", &[], &[]);
        assert!(scan.report_device(&out, &hub));
        hub.name = "Excluded".into();
        let (_feed, updates) = watch::channel(Some(vec![hub]));
        let worker = async {
            let _ = scan
                .until_stopped(stream_scan(&scan, &specs, &[], &out, updates))
                .await;
        };
        tokio::pin!(worker);
        expect_pending_scan(worker.as_mut()).await;
        session.stop_discovery(1, None).unwrap();
        tokio::time::timeout(Duration::from_secs(1), worker)
            .await
            .unwrap();
        assert!(messages.try_recv().is_ok());
        assert!(messages.try_recv().is_err());
    }

    #[tokio::test]
    async fn queued_losses_precede_new_results_in_the_same_snapshot() {
        let session = SessionState::default();
        let scan = test_scan(&session);
        let specs = [ScanFilterSpec {
            name_prefix: Some("Hub".into()),
            ..Default::default()
        }];
        let (out, mut messages) = mpsc::channel(1);
        let mut first = device("Hub A", &[], &[]);
        let mut second = device("Hub B", &[], &[]);
        second.address = "11:22:33:44:55:66".into();
        assert!(scan.report_device(&out, &first));
        assert!(messages.try_recv().is_ok());
        first.name = "Excluded".into();
        let (feed, updates) = watch::channel(Some(vec![second, first]));
        drop(feed);

        let consumer = async {
            assert_eq!(
                scan_frame(&mut messages).await["method"],
                "didLosePeripheral"
            );
            assert_eq!(
                scan_frame(&mut messages).await["method"],
                "didDiscoverPeripheral"
            );
            assert_eq!(
                scan_frame(&mut messages).await["method"],
                "discoverDidFinish"
            );
        };
        tokio::join!(stream_scan(&scan, &specs, &[], &out, updates), consumer);
    }

    #[tokio::test]
    async fn discovery_flushes_all_matching_rows_before_sending_the_final_count() {
        let session = SessionState::default();
        let scan = test_scan(&session);
        let specs = parse_filters(&json!({"filters": [{"namePrefix": "Hub"}]})).unwrap();
        let first = device("Hub A", &[], &[]);
        let mut second = device("Hub B", &[], &[]);
        second.address = "11:22:33:44:55:66".into();
        let (feed, updates) = watch::channel(Some(vec![first.clone(), second.clone()]));
        drop(feed);
        let (out, mut messages) = mpsc::channel(1);
        let consumer = async {
            for hub in [&first, &second] {
                let row = scan_frame(&mut messages).await;
                assert_eq!(row["method"], "didDiscoverPeripheral");
                assert_eq!(row["params"]["peripheralId"], hub.address);
                assert!(session.connection_allowance(&hub.address).is_ok());
            }
            let finish = scan_frame(&mut messages).await;
            assert_eq!(finish["method"], "discoverDidFinish");
            assert_eq!(finish["params"]["count"], 2);
        };
        tokio::join!(stream_scan(&scan, &specs, &[], &out, updates), consumer);
    }

    #[tokio::test]
    async fn a_blocked_update_retries_without_another_advertisement() {
        let session = SessionState::default();
        let scan = test_scan(&session);
        let specs = parse_filters(&json!({"filters": [{"namePrefix": "Hub"}]})).unwrap();
        let (out, mut messages) = mpsc::channel(1);
        let mut hub = device("Hub", &[], &[]);
        assert!(scan.report_device(&out, &hub));
        hub.rssi = Some(-72);
        let (feed, updates) = watch::channel(Some(vec![hub]));
        let consumer = async {
            assert_eq!(
                scan_frame(&mut messages).await["method"],
                "didDiscoverPeripheral"
            );
            let updated = scan_frame(&mut messages).await;
            assert_eq!(updated["method"], "didUpdatePeripheral");
            assert_eq!(updated["params"]["rssi"], -72);
            drop(feed);
        };
        tokio::join!(stream_scan(&scan, &specs, &[], &out, updates), consumer);
    }

    #[tokio::test]
    async fn a_later_snapshot_can_disqualify_a_blocked_device_before_it_is_reported() {
        let session = SessionState::default();
        let scan = test_scan(&session);
        let specs = parse_filters(&json!({"filters": [{"namePrefix": "Hub"}]})).unwrap();
        let (out, mut messages) = mpsc::channel(1);
        out.try_send(Message::Text("busy".into())).unwrap();
        let mut hub = device("Hub", &[], &[]);
        let (feed, updates) = watch::channel(Some(vec![hub.clone()]));
        let consumer = async {
            assert!(session.connection_allowance(&hub.address).is_err());
            hub.name = "Excluded".into();
            feed.send_replace(Some(vec![hub.clone()]));
            drop(feed);
            assert_eq!(messages.try_recv().unwrap().into_text().unwrap(), "busy");
            let done = scan_frame(&mut messages).await;
            assert_eq!(done["method"], "discoverDidFinish");
            assert_eq!(done["params"]["count"], 0);
            assert!(session.connection_allowance(&hub.address).is_err());
        };
        tokio::join!(stream_scan(&scan, &specs, &[], &out, updates), consumer);
    }

    #[tokio::test]
    async fn a_saturated_client_does_not_delay_other_clients_on_the_shared_scan() {
        let slow_session = SessionState::default();
        let slow = test_scan(&slow_session);
        let fast_session = SessionState::default();
        let fast = test_scan(&fast_session);
        let specs = parse_filters(&json!({"filters": [{"namePrefix": "Hub"}]})).unwrap();
        let hub = device("Hub", &[], &[]);
        let (_feed, updates) = watch::channel(Some(vec![hub.clone()]));
        let (slow_out, _slow_messages) = mpsc::channel(1);
        slow_out.try_send(Message::Text("busy".into())).unwrap();
        let (fast_out, mut fast_messages) = mpsc::channel(2);
        let inspect = async {
            let row = scan_frame(&mut fast_messages).await;
            assert_eq!(row["method"], "didDiscoverPeripheral");
            assert!(fast_session.connection_allowance(&hub.address).is_ok());
            assert!(slow_session.connection_allowance(&hub.address).is_err());
            slow_session.stop_discovery(1, None).unwrap();
            fast_session.stop_discovery(1, None).unwrap();
        };
        tokio::join!(
            slow.until_stopped(stream_scan(&slow, &specs, &[], &slow_out, updates.clone())),
            fast.until_stopped(stream_scan(&fast, &specs, &[], &fast_out, updates)),
            inspect,
        );
    }

    #[tokio::test]
    async fn closing_the_outbound_queue_releases_a_worker_with_pending_reports() {
        let session = SessionState::default();
        let scan = test_scan(&session);
        let specs = parse_filters(&json!({"filters": [{"namePrefix": "Hub"}]})).unwrap();
        let hub = device("Hub", &[], &[]);
        let (_feed, updates) = watch::channel(Some(vec![hub.clone()]));
        let (out, messages) = mpsc::channel(1);
        out.try_send(Message::Text("busy".into())).unwrap();
        let worker = stream_scan(&scan, &specs, &[], &out, updates);
        tokio::pin!(worker);
        tokio::select! {
            biased;
            _ = &mut worker => panic!("worker ended with reports still queued"),
            _ = std::future::ready(()) => {}
        }
        drop(messages);
        tokio::time::timeout(Duration::from_secs(1), worker)
            .await
            .unwrap();
        assert!(session.connection_allowance(&hub.address).is_err());
    }

    #[tokio::test]
    async fn discovery_notifications_echo_the_chooser_scan_id() {
        let session = SessionState::default();
        let params = json!({"filters": [{"namePrefix": "Hub"}], "scanId": 73});
        let scan = session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        let (out, mut messages) = mpsc::channel(4);
        scan.report_device(&out, &device("Hub", &[], &[]));
        scan.finish(&out).await;
        scan_failed(&scan, &out, "failed").await;

        for method in [
            "didDiscoverPeripheral",
            "discoverDidFinish",
            "discoverDidFail",
            "userDidNotPickPeripheral",
        ] {
            let frame = messages.try_recv().unwrap().into_text().unwrap();
            let frame: Value = serde_json::from_str(&frame).unwrap();
            assert_eq!(frame["method"], method);
            assert_eq!(frame["params"]["scanId"], 73);
        }
    }

    #[test]
    fn only_explicit_accept_all_makes_an_empty_filter_list_unrestricted() {
        let scan = parse_filters(&json!({"filters": [], "acceptAllDevices": true})).unwrap();
        assert!(device_matches(&scan, &device("", &[], &[])));
        assert!(parse_filters(&json!({"filters": []})).is_err());

        let scan = parse_filters(&json!({
            "filters": [{"name": "Hub"}],
            "acceptAllDevices": true
        })).unwrap();
        assert!(!device_matches(&scan, &device("Other hub", &[], &[])));
    }

    #[tokio::test]
    async fn discovery_completion_waits_for_a_full_outbound_queue() {
        let session = SessionState::default();
        let params = json!({"filters": [{"namePrefix": "Hub"}]});
        let scan = session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        let (out, mut messages) = mpsc::channel(1);
        scan.report_device(&out, &device("Hub", &[], &[]));

        let finish = scan.finish(&out);
        tokio::pin!(finish);
        assert!(futures_util::poll!(&mut finish).is_pending());
        assert!(messages.try_recv().is_ok());
        finish.await;
        let done: Value =
            serde_json::from_str(&messages.try_recv().unwrap().into_text().unwrap()).unwrap();
        assert_eq!(done["method"], "discoverDidFinish");
        assert_eq!(done["params"]["count"], 1);
    }

    // ── message encoding, where our default was INVERTED ─────────────────

    #[test]
    fn an_absent_encoding_means_a_plain_string_not_base64() {
        // EncodingHelpers.decodeBuffer: no `encoding` key means the message is
        // a Unicode string and its UTF-8 bytes are sent. We defaulted to
        // base64, so "hello" was either a decode error or whatever bytes it
        // happened to decode to — wrong data written to a hub.
        let p = json!({"message": "hello"});
        assert_eq!(decode_message(&p).unwrap(), b"hello".to_vec());
    }

    #[test]
    fn base64_is_decoded_when_it_is_asked_for() {
        let p = json!({"message": "aGVsbG8=", "encoding": "base64"});
        assert_eq!(decode_message(&p).unwrap(), b"hello".to_vec());
    }

    #[test]
    fn an_unknown_encoding_is_refused_rather_than_guessed() {
        let p = json!({"message": "68656c6c6f", "encoding": "hex"});
        assert!(decode_message(&p).is_err());
    }

    #[test]
    fn a_missing_message_is_an_error() {
        assert!(decode_message(&json!({"encoding": "base64"})).is_err());
    }

    #[test]
    fn a_reply_carries_the_encoding_key_only_when_base64() {
        // encodeBuffer removes the key for a plain string, and a client reads
        // that difference to know how to interpret `message`.
        let b64 = encode_message(b"hello", Some("base64")).unwrap();
        assert_eq!(b64["message"], "aGVsbG8=");
        assert_eq!(b64["encoding"], "base64");

        let plain = encode_message(b"hello", None).unwrap();
        assert_eq!(plain["message"], "hello");
        assert!(plain.get("encoding").is_none(), "a plain string carries no encoding key");
    }

    #[test]
    fn non_utf8_bytes_cannot_be_returned_as_a_plain_string() {
        // Silently replacing them would hand back data that is not what the
        // characteristic holds.
        assert!(encode_message(&[0xFF, 0xFE], None).is_err());
        assert!(encode_message(&[0xFF, 0xFE], Some("base64")).is_ok());
    }

    // ── the GATT blocklist we did not have at all ────────────────────────

    const HID: &str = "00001812-0000-1000-8000-00805f9b34fb";
    const SERIAL_NUMBER: &str = "00002a25-0000-1000-8000-00805f9b34fb";
    const PRIVACY_FLAG: &str = "00002a02-0000-1000-8000-00805f9b34fb";
    const CCCD: &str = "00002902-0000-1000-8000-00805f9b34fb";

    #[test]
    fn hid_is_refused_for_reads_and_writes() {
        // Upstream's reason, verbatim: direct access to HID devices would let a
        // page become a keylogger. We had no blocklist, so this went through.
        let p = json!({"serviceId": HID, "characteristicId": "1234"});
        assert!(check_blocklist(&p, false).is_err(), "reading HID must be refused");
        assert!(check_blocklist(&p, true).is_err(), "writing HID must be refused");
    }

    #[test]
    fn the_serial_number_is_refused_because_it_is_a_tracking_id() {
        let p = json!({"characteristicId": SERIAL_NUMBER});
        assert!(check_blocklist(&p, false).is_err());
    }

    #[test]
    fn write_only_entries_still_allow_reading() {
        // The privacy flag and the CCCD are ExcludeWrites, not Exclude.
        // Blocking their reads too would break legitimate use — the blocklist
        // is meant to be exactly as wide as it needs to be.
        for uuid in [PRIVACY_FLAG, CCCD] {
            let p = json!({"characteristicId": uuid});
            assert!(check_blocklist(&p, false).is_ok(), "{uuid} should be readable");
            assert!(check_blocklist(&p, true).is_err(), "{uuid} must not be writable");
        }
    }

    #[test]
    fn a_blocked_characteristic_inside_an_allowed_service_is_still_refused() {
        // The reference checks BOTH ids. Checking only the service would let a
        // blocked characteristic through whenever its service is innocuous.
        let p = json!({"serviceId": "00001623-1212-efde-1623-785feabcd123",
                       "characteristicId": SERIAL_NUMBER});
        assert!(check_blocklist(&p, false).is_err());
    }

    #[test]
    fn ordinary_lego_endpoints_are_untouched() {
        // The blocklist must not cost us the hardware it exists to protect.
        let p = json!({"serviceId": "00001623-1212-efde-1623-785feabcd123",
                       "characteristicId": "00001624-1212-efde-1623-785feabcd123"});
        assert!(check_blocklist(&p, false).is_ok());
        assert!(check_blocklist(&p, true).is_ok());
    }

    #[test]
    fn service_allowance_is_the_union_of_filters_and_optional_services() {
        let session = SessionState::default();
        let params = json!({
            "filters": [{"services": [LEGO_SERVICE]}],
            "optionalServices": [BATTERY_SERVICE]
        });
        let specs = parse_filters(&params).unwrap();
        let scan = session.begin_discovery(&params, &specs).unwrap();
        assert_eq!(
            scan.allowed_services,
            [LEGO_SERVICE, BATTERY_SERVICE]
                .into_iter()
                .map(|uuid| Uuid::parse_str(uuid).unwrap())
                .collect()
        );
    }

    #[test]
    fn a_short_uuid_form_is_blocked_too() {
        // Extensions may send "2a25" rather than the full form; parse_uuid
        // expands it, so the blocklist must catch it after expansion or the
        // block is trivially bypassed by writing the id differently.
        let p = json!({"characteristicId": "2a25"});
        assert!(check_blocklist(&p, false).is_err());
    }

    #[test]
    fn gdx_for_name_prefix_excludes_everything_else() {
        // scratch3_gdx_for filters on namePrefix alone. We honoured only
        // `services`, so with none given we scanned unfiltered and offered
        // every BLE device in range as a force sensor.
        let specs = parse_filters(&json!({"filters": [{"namePrefix": "GDX-FOR"}]})).unwrap();
        assert!(device_matches(&specs, &device("GDX-FOR 07100456", &[], &[])));
        assert!(!device_matches(&specs, &device("LEGO Move Hub", &[], &[])));
        assert!(!device_matches(&specs, &device("", &[], &[])), "a nameless device cannot match a name filter");
    }

    #[test]
    fn boost_manufacturer_data_distinguishes_lego_hubs() {
        // scratch3_boost filters on the LEGO service AND manufacturer data.
        // The service alone is shared with WeDo 2.0 and Powered Up, so honouring
        // only the service offered those as Boost hubs — connect, and every
        // block afterwards is plausible and wrong.
        let specs = parse_filters(&json!({"filters": [{
            "services": [LEGO_SERVICE],
            "manufacturerData": {"919": {"dataPrefix": [0x00, 0x40], "mask": [0x00, 0xFF]}}
        }]}))
        .unwrap();
        // 0x40 in the masked byte: a Boost Move Hub.
        assert!(device_matches(&specs, &device("LEGO Move Hub", &[LEGO_SERVICE], &[(919, &[0x00, 0x40, 0x01])])));
        // Same service, different hub type — must NOT match.
        assert!(!device_matches(&specs, &device("LEGO Hub", &[LEGO_SERVICE], &[(919, &[0x00, 0x41, 0x01])])));
        // Right service, no manufacturer data at all.
        assert!(!device_matches(&specs, &device("LEGO Hub", &[LEGO_SERVICE], &[])));
    }

    #[test]
    fn the_mask_selects_which_bytes_matter() {
        // mask 00 FF means byte 0 is ignored entirely and byte 1 must match.
        let specs = parse_filters(&json!({"filters": [{
            "manufacturerData": {"919": {"dataPrefix": [0x00, 0x40], "mask": [0x00, 0xFF]}}
        }]}))
        .unwrap();
        assert!(device_matches(&specs, &device("x", &[], &[(919, &[0xFF, 0x40])])), "byte 0 is masked out");
        assert!(!device_matches(&specs, &device("x", &[], &[(919, &[0x00, 0x00])])));
    }

    #[test]
    fn an_absent_mask_matches_every_prefix_byte() {
        let specs = parse_filters(&json!({"filters": [{
            "manufacturerData": {"919": {"dataPrefix": [0x00, 0x40]}}
        }]}))
        .unwrap();
        assert!(device_matches(&specs, &device("x", &[], &[(919, &[0x00, 0x40])])));
        assert!(!device_matches(&specs, &device("x", &[], &[(919, &[0x01, 0x40])])));
    }

    // ── the reference's own validation, which we did not have ─────────────

    #[test]
    fn filters_are_required_and_must_constrain_something() {
        assert!(parse_filters(&json!({})).is_err(), "missing filters");
        assert!(parse_filters(&json!({"filters": []})).is_err(), "empty filters array");
        assert!(parse_filters(&json!({"filters": [{}]})).is_err(), "a filter that constrains nothing");
        // Returning Ok here is what made a malformed request scan unfiltered.
    }

    #[test]
    fn a_mask_of_the_wrong_length_is_refused() {
        let r = parse_filters(&json!({"filters": [{
            "manufacturerData": {"919": {"dataPrefix": [0x00, 0x40], "mask": [0xFF]}}
        }]}));
        assert!(r.is_err(), "prefix and mask lengths must match");
    }

    #[test]
    fn manufacturer_data_needs_a_prefix() {
        let r = parse_filters(&json!({"filters": [{"manufacturerData": {"919": {}}}]}));
        assert!(r.is_err());
    }

    // ── general Web Bluetooth semantics ───────────────────────────────────

    #[test]
    fn required_services_must_all_be_present_not_merely_one() {
        let other = "0000180f-0000-1000-8000-00805f9b34fb";
        let specs = parse_filters(&json!({"filters": [{"services": [LEGO_SERVICE, other]}]})).unwrap();
        assert!(device_matches(&specs, &device("hub", &[LEGO_SERVICE, other], &[])));
        assert!(!device_matches(&specs, &device("hub", &[LEGO_SERVICE], &[])), "subset, not intersection");
    }

    #[test]
    fn a_device_matches_if_any_filter_matches() {
        let specs = parse_filters(&json!({"filters": [
            {"namePrefix": "GDX-FOR"},
            {"services": [LEGO_SERVICE]}
        ]}))
        .unwrap();
        assert!(device_matches(&specs, &device("GDX-FOR 1", &[], &[])));
        assert!(device_matches(&specs, &device("LEGO Move Hub", &[LEGO_SERVICE], &[])));
        assert!(!device_matches(&specs, &device("Some Speaker", &[], &[])));
    }

    #[test]
    fn an_exact_name_must_match_exactly() {
        let specs = parse_filters(&json!({"filters": [{"name": "LEGO Move Hub"}]})).unwrap();
        assert!(device_matches(&specs, &device("LEGO Move Hub", &[], &[])));
        assert!(!device_matches(&specs, &device("LEGO Move Hub 2", &[], &[])), "name is equality, not prefix");
    }

    #[test]
    fn parse_full_uuid() {
        let v = json!("00001623-1212-efde-1623-785feabcd123");
        assert_eq!(
            parse_uuid(Some(&v)).unwrap().to_string(),
            "00001623-1212-efde-1623-785feabcd123"
        );
    }

    #[test]
    fn parse_short_uuid_hex_string() {
        let v = json!("1623");
        assert_eq!(parse_uuid(Some(&v)).unwrap().to_string(), format!("00001623{BASE}"));
    }

    #[test]
    fn parse_short_uuid_with_0x_prefix() {
        let v = json!("0x1623");
        assert_eq!(parse_uuid(Some(&v)).unwrap().to_string(), format!("00001623{BASE}"));
    }

    #[test]
    fn parse_short_uuid_numeric() {
        let v = json!(0x1623);
        assert_eq!(parse_uuid(Some(&v)).unwrap().to_string(), format!("00001623{BASE}"));
    }

    #[test]
    fn parse_uuid_rejects_garbage_and_none() {
        assert!(parse_uuid(Some(&json!("nope"))).is_err());
        assert!(parse_uuid(None).is_err());
    }

    #[test]
    fn decode_base64_message() {
        let p = json!({ "message": "AQID", "encoding": "base64" });
        assert_eq!(decode_message(&p).unwrap(), vec![1u8, 2, 3]);
    }

    #[test]
    fn decode_treats_an_absent_encoding_as_a_plain_string() {
        // This test used to assert the OPPOSITE — that an absent encoding
        // meant base64 — and cargo caught it the moment the behaviour was
        // corrected. It was pinning the bug: EncodingHelpers.decodeBuffer
        // treats no `encoding` as "the message is a Unicode string", and only
        // "base64" as base64. Keeping the old assertion would have made the
        // suite defend the defect against its own fix.
        let p = json!({ "message": "AQID" });
        assert_eq!(decode_message(&p).unwrap(), b"AQID".to_vec());
    }

    #[test]
    fn decode_rejects_missing_and_unknown_encoding() {
        assert!(decode_message(&json!({})).is_err());
        assert!(decode_message(&json!({ "message": "AQID", "encoding": "hex" })).is_err());
    }

    #[tokio::test]
    async fn a_failed_scan_tells_both_dialects() {
        // Our own web code needs the reason; the stock VM needs a method it
        // already understands, or it waits out its own timeout in silence.
        let (tx, mut rx) = mpsc::channel(4);
        let session = SessionState::default();
        let params = json!({"filters": [{"namePrefix": "Hub"}]});
        let scan = session
            .begin_discovery(&params, &parse_filters(&params).unwrap())
            .unwrap();
        scan_failed(&scan, &tx, "Bluetooth is switched off.").await;

        let first: Value = serde_json::from_str(&rx.recv().await.unwrap().into_text().unwrap()).unwrap();
        assert_eq!(first["method"], json!("discoverDidFail"));
        assert_eq!(first["params"]["message"], json!("Bluetooth is switched off."));
        assert!(first["params"].get("scanId").is_none());

        let second: Value = serde_json::from_str(&rx.recv().await.unwrap().into_text().unwrap()).unwrap();
        assert_eq!(second["method"], json!("userDidNotPickPeripheral"));
    }

}
