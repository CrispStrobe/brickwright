# Bluetooth in the app — how it actually connects

For current connection steps and self-test instructions, see
[Hardware connections](HARDWARE-CONNECTIONS.md).

*Written 2026-08-26, after "nothing happens with the LEGO Boost extension, on none of
the three paths, on iOS".*

## The finding

It was never an iOS entitlement or Info.plist problem. `Info.ios.plist` has carried
`NSBluetoothAlwaysUsageDescription`, `NSBluetoothPeripheralUsageDescription` and the
`CoreBluetooth` framework all along, and `.github/workflows/mobile.yml` fails the build if
any of them goes missing from the produced app. Three separate defects, all of them silent:

| # | Path (`set connection to …`) | What it did | Why nothing happened |
|---|---|---|---|
| 1 | **`ble`** — the default | `navigator.bluetooth.requestDevice` | **No webview we ship on implements Web Bluetooth.** WKWebView (iOS *and* macOS) never has; WebKitGTK does not; WebView2 keeps it behind a flag. The call threw `undefined is not an object` inside the extension's own `try/catch` and logged to a console that does not exist on a phone. |
| 2 | **`scratchlink`** | `wss://device-manager.scratch.mit.edu:20110/scratch/ble` | That is **legacy** Scratch Link, which nothing in the app listens on — the app's own service is `ws://127.0.0.1:20111`. And the flow read `.peripheralId` off `discover`'s reply, which is `null`: Scratch Link streams what it finds as `didDiscoverPeripheral` notifications. Broken even against a real Scratch Link. |
| 3 | **`bridge`** | a user-supplied `ws://` URL | Works as designed; it needs a bridge server the user runs. Untouched. |

A fourth, underneath all of them: on Apple platforms btleplug's `start_scan` against a
central that is **not powered on** is a silent no-op — CoreBluetooth logs "API MISUSE" to
the device console and returns nothing. So "Bluetooth is switched off" and "no hub in
range" produced byte-identical behaviour: a 15-second wait and then "no device found".

## What the transport looks like now

Two separate choices, and confusing them wastes days — I did it twice.

**WHICH PROTOCOL** an extension speaks is the extension's own menu: Web
Bluetooth direct, Scratch Link, or a user-run bridge server. Untouched by
anything below.

**HOW the Scratch Link protocol reaches the radio** is ours, and four
carriers are available (Settings › "How Scratch Link connects…", `scratchlink-transport.js`):

| carrier | what answers | where |
|---|---|---|
| `socket` | our Rust, over `ws://127.0.0.1:20111` | everywhere; the only one in a browser, where it reaches a desktop Scratch Link |
| `native` | our Rust, over Tauri IPC — no socket at all | the installed app |
| `auto` (default) | socket first, `native` if the handshake fails or stalls for two seconds | the installed app |
| `original` | the Scratch Foundation’s Swift BLE session over Tauri IPC | the iPhone and iPad app |

When Original Scratch Link is selected, BLE uses the Swift session and
Bluetooth Classic uses the native Rust channel. Other platforms use
Automatic if a synced preference selects Original Scratch Link.
The carrier preference applies to Scratch Link’s BLE and Bluetooth Classic
endpoints on loopback and to the legacy Scratch device-manager endpoint.
Other WebSocket connections use their requested destination.

```
  extension (navigator.bluetooth)          extension ("scratchlink")      stock Scratch ext
            │                                       │                        (io/ble.js)
   native-web-bluetooth.js  ─────┐                  │                            │
            │                    │                  │                            │
   native-ble.js  ──────────►  ws://127.0.0.1:20111/scratch/ble  ◄────────────────┘
                                       │
                     ┌─────────────────┴────────────────────┐
                     │                                      │
        scratchlink/ble.rs                    plugins/scratchlink-original
        → tauri-plugin-blec → btleplug        → vendored Swift BLESession
                     │                        → CoreBluetooth        (Apple only)
        scratchlink/ble_state.rs
        → ble_apple.m → CoreBluetooth
```

`native-scratch-link-bridge.js` is the seam: it wraps `window.WebSocket` and
intercepts ONLY scratch-link URLs, so a project's own sockets and the user-run
bridge path are never touched. That is CodePM's design — it and Scrub both
carry the same JSON-RPC over a native channel because they load
`https://scratch.mit.edu`, where WebKit blocks `ws://` as mixed content.

- **`overlay/scratch-gui/src/lib/native-web-bluetooth.js`** implements the slice of Web
  Bluetooth the extensions use (`requestDevice` + a device chooser, GATT server/service/
  characteristic, notifications, read/write) on top of the app's own Scratch-Link service.
  It installs **only** when Web Bluetooth is genuinely absent *and* `window.__TAURI__`
  exists — a real implementation always wins, and a browser has no local server to talk to.
  Every gallery extension written against Web Bluetooth gains the app for free.
- **`native-ble.js`** is the one shared JSON-RPC session. One radio, one connected
  peripheral on the native side; a second session would only fight the first.
- **GATT access is declaration-bounded.** Each client can use the required and
  optional services it declared when selecting a peripheral. Confirmed
  selections stay available for the lifetime of that WebSocket or native
  bridge session. Read, write and notification operations also pass through
  the universal blocklist. Service enumeration shows only the allowed subset.
- **`ble.rs`** exposes the adapter state through `getStatus` and returns
  service and characteristic metadata through `getServices`.
- **The built-in Web Bluetooth transport** keeps the Scratch Link session open
  when a peripheral disconnects, including when a hub is turned off or moves out
  of range. A subsequent `gatt.connect()` on the same selection can reuse that
  session's service grants and fetch fresh metadata. For an unexpected loss, the
  shim opts in through `gattDisconnectNotification` and receives
  `peripheralDidDisconnect`. Clients that omit the opt-in still receive a socket
  close. A dropped socket ends the discovery grant, so choose the device again
  if its services are unavailable after reconnecting.
- **`ble_state.rs` + `ble_apple.m`** read `CBManager.authorization` (a class property — no
  central created, no prompt) and a silent probe central's `state`. `requestDevice` asks
  before it scans and refuses with the reason, so the powered-off case is now a sentence
  rather than a timeout.
- A failed scan sends **two** notifications: `discoverDidFail` (ours, carries the reason)
  and the legacy `userDidNotPickPeripheral`. Brickwright shows the reason once.
  Older clients can still use the legacy notification to end the scan.
- `didDiscoverPeripheral` is now **deduplicated**. blec re-reports every peripheral on each
  200 ms poll, so a 15-second scan announced one hub ~75 times; the outbound channel holds
  64 frames and drops on overflow, so the flood could evict a real reply.

## Reading what happened, on the device

There is no console on iOS, and attaching Safari's Web Inspector is not something a
classroom can do. So **Settings › Connection diagnostics…** opens an in-app panel
(`ble-diagnostics.js`) that carries:

- the environment (native app? Web Bluetooth present, shimmed, or absent? origin?),
- every `console.*` call, uncaught error and unhandled rejection — mirrored, never
  replaced, so devtools still see everything,
- every frame of the BLE JSON-RPC,
- **Run Bluetooth self-test**: reachability of the local service, `ping`, then the adapter's
  permission and power state, followed by a discovery probe on the selected Scratch Link carrier,
- **Copy**, with a select-the-text fallback for when WKWebView refuses the clipboard.

Also reachable as `#ble-debug` in the URL and as `window.__brickwrightDiagnostics.open()`.
The discovery probe reports the carrier that opened and, for the Swift plugin,
the Scratch Link protocol version. It reflects advertisement updates and
removals through scan completion or the probe deadline. The self-test closes
any connection it opens and leaves an existing Web Bluetooth session open.
When Original Scratch Link is selected, the Web Bluetooth shim continues to
use Brickwright’s service for its adapter and GATT commands.

The connection dialog shows the failure reason when Scratch Link reports one.
Stock BLE and Bluetooth Classic events carry the extension ID, so a scan or
connection in one extension cannot update another extension’s dialog. When a
scan finishes, any hubs still in the list remain selectable. If a Scratch Link
server provides no completion notification, Brickwright ends the scan after
15 seconds. The built-in Bluetooth clients discard any unanswered discovery
request when a scan ends or restarts.

An empty scan releases its connection attempt. Cancelling an active search,
closing the dialog, or entering the micro:bit update flow also releases any
pending attempt. Closing the dialog after connecting leaves the hub connected.
When a Scratch Link carrier has its own device picker, choosing a hub there
starts pairing with that hub in Brickwright.
If the built-in BLE or Bluetooth Classic client receives no pairing reply
within 30 seconds, Brickwright closes the attempt and offers **Try again**. An open connection dialog also
offers a retry when the connected hub disconnects.
During a connection, unanswered read, write, send, and notification setup
requests also time out after 30 seconds. Brickwright closes the stalled
session, reports which operation timed out, and settles requests still waiting
on that session.

The built-in BLE client routes a notification by its service and
characteristic UUIDs. If a carrier omits either ID, Brickwright delivers the
value only when the matching subscriptions use the same callback.
Extensions can use `stopNotifications(serviceId, characteristicId)` to
stop delivery for one subscription. Carriers that support the call also
unsubscribe on the hub.

## Device and extension coverage

| Device or extension | Bluetooth route |
|---|---|
| Scratch micro:bit, LEGO BOOST, WeDo 2.0, Vernier Go Direct | Shared Scratch VM BLE client |
| Scratch LEGO MINDSTORMS EV3 | Shared Scratch VM Bluetooth Classic client |
| LEGO SPIKE Prime and Essential | SPIKE extension BLE transports. Legacy SPIKE Prime firmware can use Scratch Link Classic. |
| WeDo 2.0 Unified | Extension-specific Scratch Link BLE and Web Bluetooth drivers |
| BOOST Unified | Extension-specific Web Bluetooth driver |
| EV3 Comprehensive and LEGO NXT | Extension-specific Scratch Link Classic drivers. USB and bridge modes have separate paths. |

The VM lifecycle tests exercise scoped discovery through all five stock
drivers. They also run a micro:bit sensor update and an EV3 Classic poll over
simulated Scratch Link. The unified extensions have separate transport tests.
The Controller's micro:bit and Calliope mini simulators and the micro:bit USB
firmware updater use separate routes.

The shared VM sends notification starts and stops in order on each BLE
characteristic. A restart waits for the previous stop before enabling delivery.

The stock micro:bit driver ignores malformed or truncated sensor packets. If
valid updates stop for 4.5 seconds, the connection dialog reports that the
micro:bit stopped sending data. Reconnecting clears the previous session's
sensor and write timers.

The stock Go Direct driver releases sensor listeners and the SDK write timer
when the BLE session ends. The connection dialog reports SDK setup failures
and also reports when measurements stop arriving.

The stock BOOST driver ends pending motor actions when a motor detaches or
the link closes. Each connection has its own firmware query and port mapping
and sends one health check at a time.

The stock WeDo 2.0 driver cancels scheduled motor commands when a motor
stops, detaches, or loses its connection. It uses one subscription for input
values and one battery check at a time, and discards truncated sensor data.

The stock EV3 driver assembles length-prefixed replies from the Bluetooth
Classic byte stream. It accepts both replies split across reads and multiple
replies in a single read. Reconnecting clears any partial reply and starts
with a new device-list poll. That poll retries until the brick replies.
If no valid poll reply arrives for 4.5 seconds, Brickwright closes the
connection and shows **Try again**.

## Gates

The default pull-request source checks run the Bluetooth lifecycle, dialog,
transport, and protocol tests with simulated peers. The integrated suite also
compares the installed Scratch VM drivers with the checked-in copies, so a
missing build-time patch fails the build. It also loads each stock extension
through the installed VM. Simulated Scratch Link peers exercise discovery
results, timeout, failure, and native device selection, as well as pairing
and reconnect after an unexpected disconnect. The source checks also verify that
stock drivers can receive valid replies after malformed WebSocket frames.

On macOS, `node --test test/scratchlink-vendor-integrity.test.mjs` compiles
the generated Swift session and sends JSON-RPC through the production socket
shim. The test exercises peer replies, notifications and shutdown without
opening CoreBluetooth. The unsigned iOS workflow runs it before building the app.

- `test/native-bluetooth.test.mjs` — drives the shim against a fake native server through
  the whole chain (requestDevice → connect → service → characteristic → notify → write),
  plus the powered-off refusal, `optionalServices` forwarding, and assertions that both
  extensions dial the local service first and take their peripheral from
  `didDiscoverPeripheral`. Both halves were checked red by mutation.
- `npm run verify:bluetooth` — the production bundle in Chromium with Web Bluetooth deleted
  and `__TAURI__` faked: the shim installs, the panel opens **from the Settings menu**, its
  Close button is on-screen and finger-sized, and the self-test names the unreachable
  service.
- `cargo test` in `apps/tauri/src-tauri` covers the advice table, the two-dialect scan
  failure, and the per-session service union/replacement/refusal/enumeration rules.

## What the first device report established (2026-08-27)

First run on a real iPhone. Two sentences came back: Direct now shows "Choose a
Bluetooth device / Searching…", and Scratch Link "does seemingly NOTHING".

**Read carefully, the first sentence rules out most of the stack.** `requestDevice`
calls `getNativeStatus()` and RE-THROWS anything that is not "unknown method",
and it does that *before* it draws the chooser. So a chooser on screen proves,
without anyone testing further:

- `ws://127.0.0.1:20111` opens from inside WKWebView — the transport is fine, and
  App Transport Security is not blocking cleartext to loopback;
- the Rust ScratchLink server is up and answering in the app;
- `getStatus` came back `usable`, so CoreBluetooth is **authorized and powered
  on** — the permission strings and the entitlement question are settled.

It is tempting to read "Searching… forever" as "the socket died", and that would
be wrong for this build: the socket is proven by the dialog existing at all.

**Also ruled out by inspection, so nobody re-checks them:**

- `NSAllowsLocalNetworking` IS in the shipped app. Verified by unzipping the IPA
  CI actually built and reading `Payload/Brickwright.app/Info.plist` — not by
  reading `Info.ios.plist` and assuming Tauri merges it (`src-tauri/gen` is
  gitignored, so the generated copy on a dev machine proves nothing).
- The protocol matches. The extension sends `discover`, `connect`,
  `startNotifications`, `write` and listens for `didDiscoverPeripheral` and
  `characteristicDidChange`; `ble.rs` implements every one of them.
- The endpoint order is right — the extension dials `127.0.0.1:20111` first and
  keeps the legacy host only as a fallback.
- The server is not single-client: `serve_on` spawns a task per connection, so
  the extension's socket and the shim's session can coexist.

**One cause found and fixed, which produces exactly the reported symptom.**
`connect()` returned in silence when a peripheral was already connected —
without comparing transports. Connect over Direct, switch the menu to Scratch
Link, press connect: the guard sees a live peripheral and returns, logging only
to a console no phone displays. It now compares the requested transport with the
live one and reconnects when they differ. Whether or not this was THE cause of
the report, a connect block that silently does nothing is wrong on its own terms.

**What is still open**, and what to read next time:

The extension's own `DebugLogger` writes through `console.*`, and the diagnostics
panel mirrors `console.*` — so its entire trace is already in the log: "Dialling
Scratch Link at …", "✓ WebSocket connected", "Already connected", "Connection
failed: …". On top of that, the diagnostics layer now wraps the WebSocket
constructor for scratch-link endpoints and records the URL, open/error/close with
the close code, and the JSON-RPC frames both ways.

So the next report should not need guessing. In the log:

- no "Dialling Scratch Link" line at all → the block never ran; suspect the
  already-connected guard above, or a script that stopped earlier;
- "dialling" then ERROR/CLOSE with no OPEN → the socket is refused, and the close
  code says which way;
- OPEN then a `→` frame with no matching `←` → the server received a request it
  never answered, and the frame names the method;
- frames both ways then nothing → the failure is above the transport, in the
  extension's own chain.

## Closing the device chooser

The chooser starts with focus on Cancel. Use Tab or Shift+Tab to move between
device rows and Cancel, Enter to activate the focused button, or Escape to
cancel. Focus returns to the control that opened the chooser when it is still
available.

The built-in chooser stops its discovery when you cancel or pick a device.
Cancelling discards the scan's provisional permissions. Picking keeps the
selected peripheral and its declared services available for connection after
native confirms the selection. You can open another chooser and still reconnect
to a device selected earlier in the same Scratch Link session.
Other clients can continue using the shared scan. Brickwright stops scanning
at the adapter after the last client leaves.

If a device becomes unavailable before its selection is confirmed, the chooser
reopens once with the original filters so you can pick again.

The native shim uses the `stopDiscovery` capability to check whether the
selected peer supports early stop. Older Scratch Link peers finish their scan
on their own.

## Listing devices already selected

In the built-in Web Bluetooth transport, `navigator.bluetooth.getDevices()`
returns the devices you have selected and Brickwright has confirmed during
the current Scratch Link session. Reading the list uses those selections directly.
Selecting the same device again returns the same device object, including its
current GATT connection. Closing the Scratch Link session clears the list.
Use the chooser again before connecting from a new session.

Call `await device.forget()` to remove a device from this session and release
its GATT connection if active. Select that device again to grant it service
access. Other selected devices keep their grants.
New connection calls for that device return `NetworkError` while the forget
request is pending. If the request fails, the existing selection can still
connect.

Reselect a connected hub with additional `optionalServices` to use them on
its existing GATT connection. Brickwright refreshes the service list after
confirming that selection and preserves service objects already in use.

## Reconnecting to an earlier selection

If a later scan replaces the adapter's discovery cache, Brickwright can still
look for a peripheral you selected in the same Scratch Link session. It makes
one short scan for that device's address and retries the connection if the
device appears. A device with the same advertised name has its own address.
The reconnect retains the services you previously approved.

On the built-in transport, looking up a service UUID outside the device's
grants rejects with `SecurityError`. A granted service that the peripheral
does not expose returns `NotFoundError`.

Successful reads and incoming notifications both update the characteristic's
`value` before dispatching `characteristicvaluechanged`. Use
`oncharacteristicvaluechanged` or `addEventListener` to receive it. The device's
`ongattserverdisconnected` handler runs after its GATT connection closes.
Starting notifications on a characteristic whose reported flags support
neither notifications nor indications returns `NotSupportedError`.
When values arrive during subscription startup, the shim retains the latest
32 and delivers them in order after `startNotifications()` resolves, so callers
can attach a handler after awaiting it. A failed subscription, stop, or
disconnect discards buffered notifications.
On the built-in transport, each characteristic subscription also has a
32-value queue for temporary client congestion. Values are sent in order
within that subscription. If the queue fills, newly arriving values are
dropped until space opens.
The Bluetooth self-test reports how many values this queue dropped on the
shim's current Scratch Link session. It counts native queue overflow and
starts at zero on a new session.
Stock Scratch Link sends notification values without service or characteristic
UUIDs. The shim supports one subscribed characteristic at a time on that
transport. Stop that subscription before subscribing to another characteristic.
Reads and writes also check the reported characteristic flags. Writes accept
up to 512 bytes and update the cached `value` from the transmitted bytes after
the transport reports success. A write does not emit a value-change event.

Use a numeric or full UUID for any device-specific service or characteristic.
The shim also recognizes common names such as the `heart_rate` and
`environmental_sensing` services and the `heart_rate_measurement` and
`battery_level` characteristics. The Brickwright service alias `nordic_uart`
resolves to Nordic's vendor UUID `6e400001-b5a3-f393-e0a9-e50e24dcca9e`.

Connection attempts, reads, and writes report `NetworkError` if the transport
drops while they are pending. A write still rejects if the connection closes
after acknowledgement and before the operation finishes. Refusals on a live
connection keep their original error details.
When the native bridge or stock Scratch Link supplies a reason for closing
the session, the chooser and pending operations report it as a `NetworkError`.
This includes replies acknowledged just before the connection closes. Stock
Scratch VM drivers also handle a Scratch Link carrier-wide error as soon as
it arrives, including when a socket close event never follows.
The bridge reports an open or send failure while native teardown is pending.
A retry waits for teardown before opening its replacement session. If the
native service rejected the close, reconnecting retries it using the previous
session ID.

Call `gatt.disconnect()` while `gatt.connect()` is pending to cancel the
attempt with `AbortError`. The built-in transport releases that attempted
connection and keeps the selected device available for retry. A retry waits
for the radio to finish cleaning up the previous attempt.
If the radio connects but GATT discovery fails, the built-in transport
releases the partial connection and keeps the selected device available for
retry. If release fails, the next attempt retries it before opening a fresh
link.

## Filtering BLE advertisements

On the built-in transport, `getAvailability()` still reports Bluetooth
support when the adapter is switched off. It returns false for unsupported
hardware, denied or restricted system access, a failed native handler, or a
failed status request. A later call checks again. The chooser checks whether
the adapter can scan and surfaces available system advice before opening.
While the chooser is open, it keeps keyboard focus inside the dialog and
disables background controls added during the scan. If the focused device
disappears, focus moves to a neighboring row or to Cancel.

In the desktop app, `navigator.bluetooth.requestDevice()` can match names,
advertised services, manufacturer data and service data through the built-in
Rust scanner. A peripheral must match at least one entry in `filters` to
appear in the chooser. Each entry requires all of its criteria.
Use `exclusionFilters` to hide peripherals that match any of those entries.
The built-in chooser refreshes each listed device's name and signal strength
as its advertisements arrive. If an updated advertisement stops passing the
filters, the chooser removes the peripheral and cancels that scan's
provisional permission. A later matching advertisement can bring it back.
Once discovery ends or the peer reports a timeout, the chooser closes if it
has no selectable devices. If a scan fails with devices still listed, the
chooser keeps the failure message visible while those devices remain selectable.
If the built-in service omits its completion notice, the chooser stops
collecting results after 18 seconds. It keeps any reported devices selectable
and releases the scan when an empty chooser closes.
For stock Scratch Link, the chooser stops collecting results after 15 seconds
if the peer hasn't reported completion. Devices already listed remain selectable.
Cancelling or closing an empty stock chooser releases its scan socket. A
successful selection keeps the socket open for the connection. Stock Scratch
Link shares connection and discovery state, so disconnect the current device
before opening another chooser on that transport.
A new stock scan or a closed socket expires the previous selection. Use the
chooser again before reconnecting in either case.
Cancelling a scan releases its place in the adapter queue. When the transport
closes, its discovery stops while the native service waits to release any
connection owned by that session.
If the chooser's connection is busy, the scanner retries pending rows from
the latest advertisement snapshot as space becomes available. It delivers
those rows before reporting that discovery has finished.
The scanner still revokes a nonmatching device's provisional permission
while its removal notice waits for room. If the device matches again, the
chooser receives the removal before the new result.

Filter names and prefixes use a 248-byte UTF-8 limit, and prefixes must be
nonempty. Supply at least one entry when including a service or advertisement
data filter list. Invalid criteria cause `requestDevice()` to reject before
opening the chooser.

For example, to find production sensors by the high nibble of a service data
byte while leaving development devices out of the chooser:

```js
const device = await navigator.bluetooth.requestDevice({
    filters: [{
        serviceData: [{
            service: 0x181a,
            dataPrefix: new Uint8Array([0x40]),
            mask: new Uint8Array([0xf0])
        }]
    }],
    exclusionFilters: [{namePrefix: 'Dev Sensor'}],
    optionalServices: [0x181a]
});
```

Include any services you intend to access in `filters[].services` or
`optionalServices`. Service data matches only the advertisement. The native
shim checks for service-data and exclusion support before scanning and reports
`NotSupportedError` when the selected Scratch Link peer lacks either requested
feature.
Stock Scratch Link requires at least one filter and supports one manufacturer
identifier per filter. To match any of several identifiers, use a separate
filter for each one.

## Our Rust vs the reference, line by line (2026-08-28)

The vendored Swift (`apps/tauri/src-tauri/vendor/scratch-link-swift`) is the
Scratch Foundation's own implementation, BSD-3, pinned at a 2022 commit that
predates their AGPL relicence. Reading our `scratchlink/ble.rs` against it found
**eight** defects. None of them announced itself; every one produced plausible
behaviour.

| what was wrong | what it did |
|---|---|
| `stopNotifications` missing | a client unsubscribing got "unknown method"; notifications kept arriving |
| `getVersion`, `pingMe` missing | we implemented no base session at all |
| discover filter honoured only `services` | **GDX-FOR offered every BLE device in range; Boost offered WeDo/Powered Up hubs as Boost hubs** |
| no discover validation | a malformed request scanned unfiltered instead of erroring |
| **no GATT blocklist** | HID, FIDO U2F, bootloaders and the serial number were all reachable |
| encoding default INVERTED | absent `encoding` means a plain string upstream; we assumed base64, so a string write became garbage bytes |
| write type hardcoded | writes vanish on characteristics lacking write-without-response |
| **`connect` accepted any address** | knowing a MAC bypassed the filter AND the blocklist |
| Android BT ignored the device class | every bonded device listed as an EV3 |

Two are worth dwelling on. The **Boost** filter needs `manufacturerData`
(`0x0397`, prefix `00 40`, mask `00 FF`) because the LEGO service alone does not
distinguish a Boost hub from WeDo 2.0 or Powered Up — so the user connected to
the wrong hub and every block afterwards was confidently wrong. And **`connect`**
is what makes the other two boundaries real: filtering discovery and blocking
GATT endpoints constrain nothing if connect will dial anything it is handed.

`test/scratchlink-protocol-parity.test.mjs` pins the surface against that list.
It reads the Rust rather than running it, because the server needs a real radio
and a parity check that only runs where hardware exists never runs.

## The reference does not compile as-is, and that is documented

Two things a reader will otherwise rediscover the hard way:

- **Ten patches, not one.** `CBCharacteristic.service` and `CBService.peripheral`
  became weak optionals in iOS 15; `uint16`/`uint32` are Darwin aliases that
  resolve on macOS and DO NOT EXIST on iOS. A clean local macOS build said "one
  line" and the iOS job found nine more — verifying on the platform you have is
  not verifying.
- **`BTSession.swift` is unusable here.** It is macOS-only (IOBluetooth). iOS
  reaches Bluetooth Classic through MFi ExternalAccessory, which `bt_ios.rs`
  already implements, so the `original` carrier answers BLE only and refuses
  `bt` with that sentence.

`scripts/gen-scratchlink-swift.mjs` produces the buildable copy and exits
non-zero if any patch rule stops matching — a patch that silently applies to
nothing is worse than one that fails.
The generated scanner checks the company identifier and payload length before
applying a manufacturer data filter. Incomplete advertisements are skipped
for that filter. The iOS session processes requests in order while allowing
CoreBluetooth callbacks and transport close to run. Closing the session stops
any active scan and cancels any pending or established BLE connection. If the
adapter resets or a peripheral drops the link, the Swift session fails pending
connection and GATT requests and clears stale discovery results so it can scan
again.

The Swift route acknowledges notification changes when CoreBluetooth confirms
the requested state. A read that also starts notifications reads first and
waits for subscription confirmation before replying. This keeps the initial
read separate from updates sent by the new subscription. The iOS bridge
includes the originating service and characteristic UUIDs in those updates.

Writes with a response wait for the hub’s acknowledgement. Writes without a
response wait for transmit capacity and report when the bridge submits the
write to CoreBluetooth. The selected write mode sets the
maximum payload size for a single request.

The Swift route lists the connected hub’s allowed GATT services with
canonical UUIDs. If the hub changes its GATT database, the route closes the
connection and releases in-flight work. Reconnecting discovers fresh
handles and allows the client to resubscribe.

If an active Swift Scratch Link request waits 15 seconds for completion,
the bridge reports a timeout and closes the session. Reconnect before
retrying so a late CoreBluetooth callback cannot complete a different
request. An unanswered peer request such as a ping releases its callback
after the same interval.

The Scratch VM cancels pending BLE and Bluetooth Classic requests when the
transport closes. Cancelling discovery also closes both candidate sockets if
the app is still trying the current and legacy Scratch Link endpoints.

Swift Scratch Link scans for 15 seconds and keeps the hubs it reported
available for selection. Connecting stops an active scan. Starting another
scan, losing the adapter, or closing the session clears the previous
results. A client-supplied scan ID is echoed with discoveries and the
completion count.

## Still unverified, and only a device can settle it

Nobody has run this on a physical iPhone/iPad with a hub. What the diagnostics panel is
for: `Run Bluetooth self-test` answers, in order, whether the local service is reachable
(Rust side up), whether `getStatus` returns `handler: initialised` (btleplug/CoreBluetooth
came up), and what `bluetooth permission` and `adapter power` actually are. If all four are
healthy and a scan still finds nothing, the next suspect is the scan filter — LEGO hubs
advertise their primary service UUID, and `ScanFilter::AnyService` is matched against the
advertisement, so a hub that only advertises manufacturer data would need
`build_scan_filter` extended.
