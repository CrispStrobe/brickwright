import Dispatch
import Foundation

// A completed scan keeps its reported peripherals available for selection.
// Replacement, adapter loss and close discard them.
final class ScratchLinkDiscovery<Peripheral> {
    private var deadline: DispatchWorkItem?
    private var candidates: [UUID: Peripheral] = [:]
    private(set) var scanId: UInt64?

    var isScanning: Bool { deadline != nil }

    func start(scanId: UInt64?, duration: DispatchTimeInterval = .seconds(15), finished: @escaping (Int) -> Void) {
        stop(keepingCandidates: false)
        self.scanId = scanId
        let deadline = DispatchWorkItem { [weak self] in
            guard let self, self.isScanning else { return }
            self.stop(keepingCandidates: true)
            finished(self.candidates.count)
        }
        self.deadline = deadline
        DispatchQueue.main.asyncAfter(deadline: .now() + duration, execute: deadline)
    }

    func record(_ peripheral: Peripheral, id: UUID) -> Bool {
        guard isScanning else { return false }
        candidates[id] = peripheral
        return true
    }

    func candidate(_ id: UUID) -> Peripheral? {
        return candidates[id]
    }

    func stop(keepingCandidates: Bool) {
        deadline?.cancel()
        deadline = nil
        if !keepingCandidates {
            candidates.removeAll()
            scanId = nil
        }
    }
}
