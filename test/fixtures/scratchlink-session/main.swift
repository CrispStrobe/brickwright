import Foundation
import PerfectWebSockets

final class TestSession: Session {
    var pending: JSONRPCCompletionHandler?
    var notificationCount = 0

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

func request(_ frame: [String: Any]) {
    var message = frame
    message["jsonrpc"] = "2.0"
    let bytes = try! JSONSerialization.data(withJSONObject: message)
    session.didReceiveText(String(decoding: bytes, as: UTF8.self))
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
request(["id": 15, "method": "defer"])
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
