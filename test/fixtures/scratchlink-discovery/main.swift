import Foundation

func wait(_ interval: TimeInterval) {
    RunLoop.main.run(until: Date().addingTimeInterval(interval))
}

func awaitScan(_ condition: () -> Bool) {
    let deadline = Date().addingTimeInterval(1)
    while !condition() && Date() < deadline {
        wait(0.01)
    }
    precondition(condition(), "scan deadline did not run")
}

let scan = ScratchLinkDiscovery<String>()
let first = UUID()
let second = UUID()
var counts: [Int] = []

precondition(!scan.record("before scan", id: first))
scan.start(scanId: 7, duration: .milliseconds(50)) { counts.append($0) }
precondition(scan.isScanning && scan.scanId == 7)
precondition(scan.record("hub A", id: first))
precondition(scan.record("hub A updated", id: first))
precondition(scan.record("hub B", id: second))
awaitScan { !counts.isEmpty }
precondition(counts == [2] && !scan.isScanning && scan.scanId == 7)
precondition(scan.candidate(first) == "hub A updated")
precondition(scan.candidate(second) == "hub B")
precondition(!scan.record("after scan", id: first))
precondition(scan.candidate(first) == "hub A updated")

scan.start(scanId: 8, duration: .milliseconds(40)) { _ in
    preconditionFailure("a stopped scan fired its deadline")
}
precondition(scan.candidate(first) == nil && scan.candidate(second) == nil)
precondition(scan.record("chosen hub", id: second))
scan.stop(keepingCandidates: true)
wait(0.08)
precondition(!scan.isScanning && scan.candidate(second) == "chosen hub")

scan.start(scanId: 9, duration: .milliseconds(35)) { _ in
    preconditionFailure("an old scan fired after replacement")
}
precondition(scan.record("old result", id: first))
scan.start(scanId: 9, duration: .milliseconds(50)) { counts.append($0) }
precondition(scan.candidate(first) == nil)
awaitScan { counts.count == 2 }
precondition(counts == [2, 0])

scan.start(scanId: nil, duration: .milliseconds(35)) { _ in
    preconditionFailure("a closed scan fired its deadline")
}
precondition(scan.scanId == nil)
precondition(scan.record("lost with adapter", id: first))
scan.stop(keepingCandidates: false)
wait(0.08)
precondition(scan.candidate(first) == nil && scan.scanId == nil)
