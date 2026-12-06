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

private struct OpenArgs: Decodable {
    let kind: String
    let sessionId: String
    let channel: Channel
}

private struct SessionArgs: Decodable {
    let sessionId: String
}

private struct SendArgs: Decodable {
    let sessionId: String
    let frame: String
}

class ScratchLinkOriginalPlugin: Plugin {
    private var session: BLESession?
    private var sessionId: String?

    private func closeCurrentSession() {
        let closing = session
        session = nil
        sessionId = nil
        closing?.sessionWasClosed()
    }

    @objc public func openSession(_ invoke: Invoke) throws {
        let args = try invoke.parseArgs(OpenArgs.self)
        guard args.kind == "ble" else {
            invoke.reject("Original Scratch Link supports BLE. Use the native bridge for Bluetooth Classic.")
            return
        }

        // Keep session commands on the same queue as CoreBluetooth delegates.
        DispatchQueue.main.async {
            self.closeCurrentSession()
            let socket = WebSocket(onSend: { [weak self] frame in
                guard self?.sessionId == args.sessionId else { return }
                args.channel.send(["sessionId": args.sessionId, "frame": frame] as JsonObject)
            })
            do {
                let session = try BLESession(withSocket: socket)
                session.onTransportClosed = { [weak self] reason in
                    guard let self, self.sessionId == args.sessionId else { return }
                    self.session = nil
                    self.sessionId = nil
                    args.channel.send(["sessionId": args.sessionId, "code": 1011, "reason": reason] as JsonObject)
                }
                self.session = session
                self.sessionId = args.sessionId
                invoke.resolve()
            } catch {
                invoke.reject(error.localizedDescription)
            }
        }
    }

    @objc public func sendFrame(_ invoke: Invoke) throws {
        let args = try invoke.parseArgs(SendArgs.self)
        DispatchQueue.main.async {
            guard self.sessionId == args.sessionId, let session = self.session else {
                invoke.reject("The Original Scratch Link session is not open")
                return
            }
            session.didReceiveText(args.frame)
            invoke.resolve()
        }
    }

    @objc public func closeSession(_ invoke: Invoke) throws {
        let args = try invoke.parseArgs(SessionArgs.self)
        DispatchQueue.main.async {
            if self.sessionId == args.sessionId {
                self.closeCurrentSession()
            }
            invoke.resolve()
        }
    }
}

@_cdecl("init_plugin_scratchlink_original")
func initPlugin() -> Plugin {
    return ScratchLinkOriginalPlugin()
}
