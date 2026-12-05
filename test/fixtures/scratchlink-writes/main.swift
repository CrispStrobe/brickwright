import Foundation

let writes = ScratchLinkWrites<String>()
var sent: [String] = []
var results: [(Int?, JSONRPCError?)] = []

func submit(_ key: String, withResponse: Bool, ready: Bool, tag: String) {
    writes.submit(to: key, byteCount: tag.utf8.count, withResponse: withResponse, canSendWithoutResponse: ready,
                  issue: { sent.append(tag) }, completion: { results.append(($0, $1)) })
}

submit("A", withResponse: true, ready: false, tag: "first")
precondition(sent == ["first"] && results.isEmpty)
writes.transmitCapacityAvailable()
writes.acknowledge("B", error: nil)
precondition(results.isEmpty, "only the requested endpoint can acknowledge this write")
submit("B", withResponse: true, ready: true, tag: "overlap")
precondition(sent == ["first"])
precondition(results.count == 1 && results.removeFirst().1?.code == -32600)
writes.acknowledge("A", error: nil)
writes.acknowledge("A", error: nil)
precondition(results.count == 1 && results[0].0 == 5 && results[0].1 == nil)
results.removeAll()

submit("A", withResponse: true, ready: true, tag: "denied")
let error = NSError(domain: "Fixture", code: 4, userInfo: [NSLocalizedDescriptionKey: "Hub denied write"])
writes.acknowledge("A", error: error)
precondition(results.count == 1 && results[0].0 == nil && results[0].1?.data == "Hub denied write")
results.removeAll()

submit("A", withResponse: false, ready: false, tag: "blocked")
writes.acknowledge("A", error: nil)
precondition(sent == ["first", "denied"] && results.isEmpty)
writes.transmitCapacityAvailable()
writes.transmitCapacityAvailable()
precondition(sent == ["first", "denied", "blocked"])
precondition(results.count == 1 && results[0].0 == 7 && results[0].1 == nil)
results.removeAll()

submit("A", withResponse: false, ready: true, tag: "ready")
precondition(sent.last == "ready" && results.count == 1 && results[0].0 == 5 && results[0].1 == nil)
results.removeAll()

submit("A", withResponse: false, ready: false, tag: "disconnected")
writes.removePending(failingWith: .applicationError(data: "Hub disconnected"))
writes.transmitCapacityAvailable()
precondition(!sent.contains("disconnected"))
precondition(results.count == 1 && results[0].0 == nil && results[0].1?.data == "Hub disconnected")
results.removeAll()

submit("A", withResponse: true, ready: true, tag: "closing")
writes.removePending()
writes.acknowledge("A", error: nil)
precondition(results.isEmpty)
