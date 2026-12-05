// The fifth connection path: the REFERENCE Scratch Link, running in-process.
//
// Everything here is plumbing. The protocol — discover filters, the GATT
// blocklist, encodings, error codes — is the Scratch Foundation's own code in
// `vendored/`, reached through the two seams Session exposes:
//
//     Session.init(withSocket:)   outbound frames leave via the socket's onSend
//     Session.didReceiveText(_:)  inbound frames go straight in
//
// Nothing re-implements JSON-RPC. That is the entire reason to carry the
// reference rather than a third translation of it: auditing our Rust against
// this found stopNotifications, getVersion, pingMe, three of four discover
// filter criteria, a ten-entry GATT blocklist and an inverted encoding default
// all missing. Where this and our Rust disagree, this one is right by
// definition.
import Foundation
import Tauri
// WebSocket lives here, not in Foundation: it is the shim standing in for the
// type the vendored sources import. Without this the plugin cannot name the
// very object it hands to BLESession.
import PerfectWebSockets

/// `kind` picks the session type, mirroring the socket route's URL path
/// (`/scratch/ble` vs `/scratch/bt`).
class OpenArgs: Decodable {
    let kind: String?
}

class SendArgs: Decodable {
    let frame: String
}

class ScratchLinkOriginalPlugin: Plugin {
    /// One session at a time, matching the socket route where a single client
    /// owns the adapter.
    private var session: Session?

    @objc public func openSession(_ invoke: Invoke) throws {
        let args = try invoke.parseArgs(OpenArgs.self)
        let kind = args.kind ?? "ble"

        // Bluetooth Classic is NOT available from here. The reference's
        // BTSession is macOS-only (IOBluetooth), which iOS does not have — on
        // iOS, BTC goes through MFi ExternalAccessory, which bt_ios.rs already
        // implements. Refusing plainly beats a session that cannot work.
        guard kind == "ble" else {
            invoke.reject("the original Scratch Link path supports BLE only on this platform; " +
                          "Bluetooth Classic goes through the app's own MFi backend")
            return
        }

        // Keep session commands on the same queue as CoreBluetooth delegates.
        DispatchQueue.main.async {
            self.session?.sessionWasClosed()
            self.session = nil
            let socket = WebSocket(onSend: { [weak self] frame in
                self?.trigger("scratchlink://message", data: ["frame": frame])
            })
            do {
                self.session = try BLESession(withSocket: socket)
                invoke.resolve()
            } catch {
                invoke.reject(error.localizedDescription)
            }
        }
    }

    @objc public func sendFrame(_ invoke: Invoke) throws {
        let args = try invoke.parseArgs(SendArgs.self)
        DispatchQueue.main.async {
            guard let session = self.session else {
                invoke.reject("the original Scratch Link session is not open")
                return
            }
            session.didReceiveText(args.frame)
            invoke.resolve()
        }
    }

    @objc public func closeSession(_ invoke: Invoke) throws {
        DispatchQueue.main.async {
            self.session?.sessionWasClosed()
            self.session = nil
            invoke.resolve()
        }
    }
}

@_cdecl("init_plugin_scratchlink_original")
func initPlugin() -> Plugin {
    return ScratchLinkOriginalPlugin()
}
