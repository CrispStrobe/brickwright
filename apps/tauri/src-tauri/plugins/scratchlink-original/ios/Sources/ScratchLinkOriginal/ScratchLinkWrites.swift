import Foundation

// The session dispatches one GATT RPC at a time. This tracks the active write
// while it waits for either an acknowledgement or transmit capacity.
final class ScratchLinkWrites<Key: Equatable> {
    typealias Completion = (Int?, JSONRPCError?) -> Void

    private enum Wait {
        case acknowledgement(Key)
        case capacity(() -> Void)
    }

    private struct Write {
        let wait: Wait
        let byteCount: Int
        let completion: Completion
    }

    private var pending: Write?

    func submit(to key: Key, byteCount: Int, withResponse: Bool, canSendWithoutResponse: Bool,
                issue: @escaping () -> Void, completion: @escaping Completion) {
        guard pending == nil else {
            completion(nil, .invalidRequest(data: "A Bluetooth write is already pending"))
            return
        }

        if withResponse {
            pending = Write(wait: .acknowledgement(key), byteCount: byteCount, completion: completion)
            issue()
        } else if canSendWithoutResponse {
            issue()
            completion(byteCount, nil)
        } else {
            pending = Write(wait: .capacity(issue), byteCount: byteCount, completion: completion)
        }
    }

    func acknowledge(_ key: Key, error: Error?) {
        guard let write = pending, case let .acknowledgement(expected) = write.wait,
              key == expected else { return }
        pending = nil
        if let error {
            write.completion(nil, .applicationError(data: error.localizedDescription))
        } else {
            write.completion(write.byteCount, nil)
        }
    }

    func transmitCapacityAvailable() {
        guard let write = pending, case let .capacity(issue) = write.wait else { return }
        pending = nil
        issue()
        write.completion(write.byteCount, nil)
    }

    func removePending(failingWith error: JSONRPCError? = nil) {
        let write = pending
        pending = nil
        if let error {
            write?.completion(nil, error)
        }
    }
}
