import Foundation

// Tracks CoreBluetooth operations that have been sent but not confirmed.
final class ScratchLinkNotificationChanges<Key: Hashable> {
    private struct Change {
        let enabled: Bool
        let completion: (JSONRPCError?) -> Void
    }

    private var pending: [Key: Change] = [:]

    func set(_ enabled: Bool, for key: Key, current: Bool, issue: () -> Void,
             completion: @escaping (JSONRPCError?) -> Void) {
        guard pending[key] == nil else {
            completion(.invalidRequest(data: "A notification change is already pending"))
            return
        }
        guard enabled != current else {
            completion(nil)
            return
        }

        pending[key] = Change(enabled: enabled, completion: completion)
        issue()
    }

    func resolve(_ key: Key, current: Bool, error: Error?) {
        guard let change = pending.removeValue(forKey: key) else { return }
        if let error {
            change.completion(.applicationError(data: error.localizedDescription))
        } else if current != change.enabled {
            change.completion(.applicationError(data: "The peripheral did not change its notification state"))
        } else {
            change.completion(nil)
        }
    }

    func removeAll(failingWith error: JSONRPCError? = nil) {
        let changes = pending.values
        pending.removeAll()
        if let error {
            for change in changes {
                change.completion(error)
            }
        }
    }
}
