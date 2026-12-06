import Dispatch

// Used on the same queue as the CoreBluetooth callbacks.
final class ScratchLinkRequestQueue {
    typealias Request = (@escaping () -> Void) -> Void

    private var waiting: [Request] = []
    private var running = false
    private var draining = false
    private(set) var closed = false

    func enqueue(_ request: @escaping Request) {
        guard !closed else { return }
        waiting.append(request)
        drain()
    }

    func close() {
        closed = true
        waiting.removeAll()
    }

    private func drain() {
        guard !draining else { return }
        draining = true
        defer { draining = false }
        while !closed && !running && !waiting.isEmpty {
            running = true
            let request = waiting.removeFirst()
            var finished = false
            request { [weak self] in
                guard let self, !self.closed, !finished else { return }
                finished = true
                if self.draining {
                    self.running = false
                } else {
                    // Finish the delegate callback before starting another request.
                    DispatchQueue.main.async { [weak self] in
                        guard let self, !self.closed else { return }
                        self.running = false
                        self.drain()
                    }
                }
            }
        }
    }
}
