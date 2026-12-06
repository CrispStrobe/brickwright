import Foundation

let changes = ScratchLinkNotificationChanges<String>()
var issued: [Bool] = []
var acknowledged: [JSONRPCError?] = []

func change(_ enabled: Bool, on key: String, current: Bool) {
    changes.set(enabled, for: key, current: current, issue: {
        issued.append(enabled)
    }, completion: {
        acknowledged.append($0)
    })
}

change(true, on: "A", current: false)
precondition(issued == [true] && acknowledged.isEmpty)
changes.resolve("B", current: true, error: nil)
precondition(acknowledged.isEmpty, "a different endpoint must not settle this change")
change(false, on: "A", current: false)
precondition(issued == [true] && acknowledged.removeFirst()?.code == -32600)
changes.resolve("A", current: true, error: nil)
precondition(acknowledged.count == 1 && acknowledged.removeFirst() == nil)
changes.resolve("A", current: true, error: nil)
precondition(acknowledged.isEmpty, "a duplicate callback must not reply")

change(true, on: "A", current: true)
precondition(issued == [true] && acknowledged.count == 1 && acknowledged.removeFirst() == nil)

change(false, on: "A", current: true)
precondition(issued == [true, false] && acknowledged.isEmpty)
let failure = NSError(domain: "Fixture", code: 1, userInfo: [NSLocalizedDescriptionKey: "Hub denied unsubscribe"])
changes.resolve("A", current: true, error: failure)
precondition(acknowledged.removeFirst()?.data == "Hub denied unsubscribe")
change(false, on: "A", current: true)
changes.resolve("A", current: true, error: nil)
precondition(acknowledged.removeFirst()?.data == "The peripheral did not change its notification state")
change(false, on: "A", current: true)
changes.resolve("A", current: false, error: nil)
precondition(issued == [true, false, false, false])
precondition(acknowledged.count == 1 && acknowledged.removeFirst() == nil)

change(true, on: "A", current: false)
changes.removeAll(failingWith: .applicationError(data: "Hub disconnected"))
changes.resolve("A", current: true, error: nil)
precondition(acknowledged.count == 1 && acknowledged.removeFirst()?.data == "Hub disconnected")
change(true, on: "B", current: false)
changes.removeAll()
changes.resolve("B", current: true, error: nil)
precondition(acknowledged.isEmpty, "closing drops pending callbacks")
