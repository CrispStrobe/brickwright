# Connect a hub and diagnose the connection

Start with the exact hub and extension used by your project. In Robot Lab,
check **Program connection** to see how the program is connected to its
model. A physical hub uses the connection controls for its extension or
firmware.

| What the project uses | Where to start |
| --- | --- |
| SPIKE Prime running LEGO MINDSTORMS MicroPython over USB | Use `brickwright spike probe` and follow the [SPIKE USB guide](../scripts/spike/README-usb-stream.md) |
| An extension with a direct Bluetooth connection | Choose the extension's Bluetooth route, then use its connect action and device chooser |
| An extension with a Scratch Link connection | Choose Scratch Link in the extension and use the carrier settings below |
| An extension configured for a separately running bridge | Use the bridge address supplied for that project |
| Mould King 18001 or CaDA C61051W | Use **Settings → Mould King 4.0 remote…** in the iPad app for the MK 4.0 box. For the ESP32 routes and stock CaDA handset wiring, see the [Technic remote guide](../firmware/technic-remote/README.md) |

## Choose how Scratch Link connects

For Scratch Link, open **Settings → How Scratch Link connects…**. This
setting controls how Scratch Link messages reach the radio after the
extension has selected that connection route.

| Choice | When it is available |
| --- | --- |
| **Automatic (recommended)** | Tries the local service first. The installed app can fall back to its native channel when the socket does not open. |
| **In-app service (WebSocket)** | Reaches the app's local service or, in a browser, a compatible Scratch Link service on the computer. |
| **Native channel (no socket)** | Uses the installed app's native transport. |
| **Original Scratch Link (Apple)** | Uses the original Swift implementation on supported iPhone, iPad, and Mac app builds. |

Reconnect the extension after changing this setting. Check the carrier's
availability note if a choice is disabled.

## Diagnose a missing device

1. Turn on the hub and confirm the extension uses the intended connection
   route. If a browser lacks the direct Bluetooth capability the extension
   needs, use a supported host or the installed app.
2. In Brickwright, set **Settings → Workspace → Debug diagnostics** to
   **On**. Open **Settings → Connection diagnostics…** and choose
   **Run Bluetooth self-test**.
3. Check **local Bluetooth service** for reachability and **ping** for a
   reply. Where the carrier reports adapter status, check **bluetooth
   permission** and **adapter power**. Completed checks stay visible if a
   later step times out. A reachable service can still fail to discover
   a hub. Return to the extension and retry its connect action.
4. Reopen **Connection diagnostics…**, run the self-test, and choose
   **Copy** to capture the report and recent connection events. If clipboard
   access is unavailable, the panel selects the report for manual copying.
   Review the log for local identifiers or connection details before sharing.
   The panel keeps the latest 1,000 connection events. Copy soon after
   reproducing a problem to retain the start of the attempt.

Report the hub model, host and app version, extension route, selected Scratch
Link carrier, and the step where it stopped. For issues in Code, Controller,
or a machine launch, use the [app diagnostic log](DIAGNOSTIC-WORKFLOWS.md)
as well. The [Bluetooth engineering notes](BLUETOOTH.md) describe the
transport implementations and earlier device investigations.
