import Foundation
import PerfectWebSockets

final class TestSession: Session {
    var pending: JSONRPCCompletionHandler?
    var notificationCount = 0
    var timeout = DispatchTimeInterval.seconds(15)
    override var requestTimeout: DispatchTimeInterval { timeout }

    override func didReceiveCall(_ method: String, withParams params: [String: Any],
                                 completion: @escaping JSONRPCCompletionHandler) throws {
        switch method {
        case "waitForPeer":
            sendRemoteRequest("peerWork", completion: completion)
        case "defer":
            pending = completion
        case "note":
            notificationCount += 1
            completion(nil, nil)
        case "invalidResult":
            completion(Date(), nil)
        default:
            try super.didReceiveCall(method, withParams: params, completion: completion)
        }
    }
}

func awaitFrames(_ condition: () -> Bool) {
    let deadline = Date().addingTimeInterval(1)
    while !condition() && Date() < deadline {
        RunLoop.main.run(until: Date().addingTimeInterval(0.01))
    }
    precondition(condition(), "session did not deliver the expected frames")
}

var frames: [[String: Any]] = []
let socket = WebSocket { text in
    let frame = try! JSONSerialization.jsonObject(with: Data(text.utf8)) as! [String: Any]
    precondition(frame["jsonrpc"] as? String == "2.0")
    frames.append(frame)
}
let session = try TestSession(withSocket: socket)

func request(_ frame: [String: Any], to target: TestSession = session) {
    var message = frame
    message["jsonrpc"] = "2.0"
    let bytes = try! JSONSerialization.data(withJSONObject: message)
    target.didReceiveText(String(decoding: bytes, as: UTF8.self))
}

func expectError(_ code: Int, id: AnyHashable = NSNull()) {
    let frame = frames.removeFirst()
    precondition(frame["id"] as? AnyHashable == id)
    precondition((frame["error"] as? [String: Any])?["code"] as? Int == code)
    precondition(frame["result"] == nil)
}

// Basic round trips, including a request in the other direction.
request(["id": "version", "method": "getVersion"])
precondition(frames.first?["id"] as? String == "version")
precondition((frames.removeFirst()["result"] as? [String: String])?["protocol"] == "1.2")
request(["id": 8, "method": "pingMe"])
precondition(frames.removeFirst()["result"] as? String == "willPing")
let ping = frames.removeFirst()
precondition(ping["method"] as? String == "ping")
request(["id": ping["id"]!, "result": 42])
precondition(frames.isEmpty)

// A peer response bypasses work queued behind a request that needs it.
request(["id": 10, "method": "waitForPeer"])
let peer = frames.removeFirst()
precondition(peer["method"] as? String == "peerWork")
request(["id": 11, "method": "getVersion"])
request(["id": peer["id"]!, "result": "ambiguous", "error": ["code": -32603, "message": "failed"]])
request(["id": true, "result": "boolean is not a request ID"])
request(["id": peer["id"]!, "error": ["code": "invalid"]])
precondition(frames.isEmpty)
request(["id": peer["id"]!, "result": "ready"])
awaitFrames { frames.count == 2 }
precondition(frames[0]["id"] as? Int == 10 && frames[0]["result"] as? String == "ready")
precondition(frames[1]["id"] as? Int == 11)
frames.removeAll()
request(["id": peer["id"]!, "result": "late duplicate"])
precondition(frames.isEmpty, "a stray reply must not start a reply loop")

var peerFailureDelivered = false
session.sendRemoteRequest("willFail") { result, error in
    peerFailureDelivered = true
    precondition(result == nil && error?.code == -32500 && error?.data == "unavailable")
}
let rejected = frames.removeFirst()
request(["id": rejected["id"]!, "error": ["code": -32500, "message": "Application Error", "data": "unavailable"]])
precondition(peerFailureDelivered && frames.isEmpty)

// Invalid requests return an error. Notifications execute without a response.
session.didReceiveText("{")
expectError(-32700)
session.didReceiveText("42")
expectError(-32600)
request(["id": true, "method": "getVersion"])
expectError(-32600)
request(["id": "params", "method": "getVersion", "params": 3])
expectError(-32602, id: "params")
request(["id": "missing", "method": "missing"])
expectError(-32601, id: "missing")
request(["method": "note"])
request(["method": "missing"])
request(["method": "note", "params": false])
precondition(session.notificationCount == 1 && frames.isEmpty)
request(["id": 13, "method": "invalidResult"])
expectError(-32603, id: 13)

request(["id": 14, "method": "defer"])
session.pending?("first", nil)
session.pending?("duplicate", nil)
precondition(frames.count == 1)
precondition(frames.removeFirst()["result"] as? String == "first")

// Unsendable requests fail immediately and a closed session becomes silent.
var peerErrors: [String] = []
session.sendRemoteRequest("unsendable", withParams: ["date": Date()]) { _, error in
    peerErrors.append(error?.data ?? "missing error")
}
precondition(peerErrors == ["Could not encode peer request"])
precondition(frames.isEmpty)
session.sendRemoteRequest("stillPending") { _, error in
    peerErrors.append(error?.data ?? "missing error")
}
let pending = frames.removeFirst()
session.pending = nil
request(["id": 15, "method": "defer"])
awaitFrames { session.pending != nil }
request(["id": 16, "method": "getVersion"])
session.sessionWasClosed()
session.sessionWasClosed()
session.pending?("too late", nil)
session.sendRemoteRequest("afterClose")
request(["id": pending["id"]!, "result": "too late"])
request(["id": 17, "method": "getVersion"])
RunLoop.main.run(until: Date().addingTimeInterval(0.02))
precondition(peerErrors == ["Could not encode peer request", "Session closed"])
precondition(frames.isEmpty)


// An unanswered peer RPC releases its callback without closing the BLE session.
let peerSession = try TestSession(withSocket: socket)
peerSession.timeout = .milliseconds(35)
var peerTimeout: JSONRPCError?
peerSession.sendRemoteRequest("noReply") { _, error in peerTimeout = error }
let unanswered = frames.removeFirst()
awaitFrames { peerTimeout != nil }
precondition(peerTimeout?.data == "Peer request timed out: noReply")
request(["id": unanswered["id"]!, "result": "late"], to: peerSession)
precondition(frames.isEmpty)
request(["id": "still usable", "method": "getVersion"], to: peerSession)
precondition(frames.removeFirst()["id"] as? String == "still usable")
peerSession.sessionWasClosed()

// A stalled incoming operation reports its ID and closes before queued work runs.
let stalled = try TestSession(withSocket: socket)
stalled.timeout = .milliseconds(35)
var closedReasons: [String] = []
stalled.onTransportClosed = { closedReasons.append($0) }
request(["id": "stalled", "method": "defer"], to: stalled)
request(["id": "queued", "method": "getVersion"], to: stalled)
awaitFrames { !closedReasons.isEmpty }
precondition(closedReasons == ["Bluetooth request timed out: defer"])
precondition((frames.first?["error"] as? [String: Any])?["data"] as? String == closedReasons.first)
expectError(-32500, id: "stalled")
stalled.pending?("late native completion", nil)
stalled.pending = nil
request(["id": "after timeout", "method": "getVersion"], to: stalled)
precondition(frames.isEmpty)

// A suspended notification times out silently. Closing first cancels the deadline.
let silent = try TestSession(withSocket: socket)
silent.timeout = .milliseconds(35)
silent.onTransportClosed = { closedReasons.append($0) }
request(["method": "defer"], to: silent)
awaitFrames { closedReasons.count == 2 }
precondition(frames.isEmpty)
silent.pending = nil
let cancelled = try TestSession(withSocket: socket)
cancelled.timeout = .milliseconds(35)
cancelled.onTransportClosed = { _ in preconditionFailure("manual close emitted a timeout") }
request(["id": "cancelled", "method": "defer"], to: cancelled)
cancelled.sessionWasClosed()
cancelled.pending = nil
RunLoop.main.run(until: Date().addingTimeInterval(0.08))
precondition(frames.isEmpty)

// A completed operation cancels its own deadline without ending the session.
let completedSession = try TestSession(withSocket: socket)
completedSession.timeout = .milliseconds(35)
completedSession.onTransportClosed = { _ in preconditionFailure("completed operation emitted a timeout") }
request(["id": "finished", "method": "defer"], to: completedSession)
completedSession.pending?("done", nil)
completedSession.pending = nil
precondition(frames.removeFirst()["result"] as? String == "done")
RunLoop.main.run(until: Date().addingTimeInterval(0.08))
request(["id": "still connected", "method": "getVersion"], to: completedSession)
precondition(frames.removeFirst()["id"] as? String == "still connected")
completedSession.sessionWasClosed()
