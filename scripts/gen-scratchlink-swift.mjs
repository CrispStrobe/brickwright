#!/usr/bin/env node
/**
 * Generate the buildable copy of the vendored Scratch Link Swift.
 *
 * `vendor/scratch-link-swift/Sources` is byte-identical to upstream and gated
 * to stay that way, because it is what our Rust gets audited against — a tree
 * we have quietly "improved" is worth nothing as a reference.
 *
 * But it does not compile: `BLESession.swift:431` dereferences
 * `CBCharacteristic.service` and `CBService.peripheral`, which Apple made weak
 * OPTIONALS in iOS 15 / macOS 12. The snapshot predates that being enforced.
 *
 * So the plugin builds from THIS copy: the pristine files plus `patches/`,
 * generated rather than hand-maintained, and `--check` fails if it has drifted.
 * BTSession.swift is left out — it is macOS-only (IOBluetooth) and iOS reaches
 * Bluetooth Classic through MFi ExternalAccessory instead, which bt_ios.rs
 * already implements.
 */
import {readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync} from 'node:fs';
import {join, dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'apps/tauri/src-tauri/vendor/scratch-link-swift/Sources');
// Generated INTO the plugin's own target, not beside it as a separate module.
// The vendored classes are declared `internal` — `class Session`, not `public
// class Session` — so another module cannot see them, and adding `public` would
// modify the pristine sources this whole arrangement exists to keep pristine.
// One module it is; SwiftPM compiles a target's subdirectories too.
const OUT = join(ROOT, 'apps/tauri/src-tauri/plugins/scratchlink-original/ios/Sources/ScratchLinkOriginal/vendored');

/** macOS-only: uses IOBluetooth, which iOS does not have. */
const SKIP = new Set(['BTSession.swift']);

/**
 * Exact edits rather than patch files, because a
 * three-line context diff against a moving upstream is more fragile than an
 * exact string that either matches or fails loudly.
 */
const EDITS = [{
    file: 'Session.swift',
    from: '    private let sessionSemaphore = DispatchSemaphore(value: 1)',
    to: '    private let requests = ScratchLinkRequestQueue()',
    why: 'keep CoreBluetooth callbacks and session closure responsive while a request waits',
}, {
    file: 'BLESession.swift',
    from: '    private var connectedPeripheral: CBPeripheral?',
    to: '    private var connectingPeripheral: CBPeripheral?\n    private var connectedPeripheral: CBPeripheral?',
    why: 'retain the pending peripheral so close can cancel it',
}, {
    file: 'BLESession.swift',
    from: '        connectionCompletion = completion\n        central.stopScan()',
    to: '        connectingPeripheral = peripheral\n        connectionCompletion = completion\n        stopDiscovery(keepingCandidates: true)',
    why: 'stop scanning and track the peripheral before starting the native connection',
}, {
    file: 'BLESession.swift',
    from: '        connectedPeripheral = peripheral\n\n        // discover services',
    to: '        connectingPeripheral = nil\n        connectedPeripheral = peripheral\n\n        // discover services',
    why: 'the pending peripheral becomes the connected peripheral',
}];

/**
 * Pattern rewrites for aliases and complete algorithm blocks.
 *
 * `uint16`/`uint32` are Darwin's lowercase C typealiases. They resolve when
 * building for macOS and NOT for iOS — which is why a clean local macOS build
 * said "one line to patch" and the iOS job then found nine more. The lesson is
 * in the asymmetry: verifying on the platform you have is not verifying.
 *
 * The knock-on was worse than the aliases. With the element type of
 * `AssignedNumbersTable` unresolved, the 250-entry dictionary literal below it
 * made the type checker give up entirely — "unable to type-check this
 * expression in reasonable time" — which reads like a code-size problem and is
 * really just the unresolved alias.
 */
const REWRITES = [{
    file: 'GATTHelpers.swift',
    pattern: /\buint(8|16|32|64)\b/g,
    replace: (_, bits) => `UInt${bits}`,
    why: 'lowercase Darwin uint aliases do not exist on iOS',
}, {
    file: 'GATTHelpers.swift',
    pattern: /^import CoreBluetooth$/m,
    replace: 'import CoreBluetooth\nimport CoreFoundation',
    why: 'distinguish JSON booleans from numeric UUID aliases',
}, {
    file: 'GATTHelpers.swift',
    pattern: /^    public static func resolveUUID\([\s\S]*?(?=^    \/\/\/ Generate a full UUID)/m,
    replace: `    public static func resolveUUID(fromName name: Any, withTable assignedNumbers: AssignedNumbersTable) -> CBUUID? {
        if let number = name as? NSNumber, CFGetTypeID(number) != CFBooleanGetTypeID(),
           let alias = number as? UInt32 {
            return canonicalUUID(fromAlias: alias)
        }
        guard let text = name as? String else { return nil }
        if let alias = assignedNumbers[text] {
            return canonicalUUID(fromAlias: UInt32(alias))
        }
        guard let uuid = UUID(uuidString: expandUUID(text)) else { return nil }
        return CBUUID(string: uuid.uuidString)
    }

    private static func expandUUID(_ text: String) -> String {
        switch text.utf8.count {
        case 4: return "0000" + text + "-0000-1000-8000-00805f9b34fb"
        case 8: return text + "-0000-1000-8000-00805f9b34fb"
        default: return text
        }
    }

    static func canonicalUUIDString(_ uuid: CBUUID) -> String {
        return expandUUID(uuid.uuidString).lowercased()
    }

    static func canonicalize(_ uuid: CBUUID) -> CBUUID {
        return CBUUID(string: canonicalUUIDString(uuid))
    }

`,
    why: 'normalize short and full UUIDs without passing unvalidated strings to CoreBluetooth',
}, {
    file: 'GATTHelpers.swift',
    pattern: /^        return BlockList\[uuid\]$/m,
    replace: '        return BlockList[canonicalize(uuid)]',
    why: 'apply the same GATT blocklist to short and full UUID representations',
}, {
    file: 'BLESession.swift',
    pattern: /^import CoreBluetooth$/m,
    replace: 'import CoreBluetooth\nimport CoreFoundation',
    why: 'distinguish JSON booleans from numeric scan IDs',
}, {
    file: 'BLESession.swift',
    pattern: /^    private var optionalServices: Set<CBUUID>\?\n    private var reportedPeripherals: \[CBUUID: CBPeripheral\]\?$/m,
    replace: '    private let discovery = ScratchLinkDiscovery<CBPeripheral>()',
    why: 'track discovery deadlines and retain candidates only for the current scan',
}, {
    file: 'BLESession.swift',
    pattern: /(^        if newFilters\.contains\(where: \{ \$0\.isEmpty \}\) \{[\s\S]*?^        })\n\n(?=        let newOptionalServices)/m,
    replace: `$1

        let scanId: UInt64?
        if let value = params["scanId"] {
            guard let number = value as? NSNumber, CFGetTypeID(number) != CFBooleanGetTypeID(),
                  let id = number as? UInt64 else {
                throw JSONRPCError.invalidParams(data: "invalid scanId")
            }
            scanId = id
        } else {
            scanId = nil
        }

`,
    why: 'validate a scan ID before replacing the current scan',
}, {
    file: 'BLESession.swift',
    pattern: /^                connectedPeripheral = nil\n                filters = newFilters\n                optionalServices = newOptionalServices\n                allowedServices = newAllowedServices\n                reportedPeripherals = \[:\]\n                central\.scanForPeripherals\(withServices: nil\)$/m,
    replace: `                stopDiscovery(keepingCandidates: false)
                filters = newFilters
                allowedServices = newAllowedServices
                discovery.start(scanId: scanId) { [weak self] count in
                    guard let self else { return }
                    self.stopNativeScan()
                    var params: [String: Any] = ["count": count]
                    params["scanId"] = scanId
                    self.sendRemoteRequest("discoverDidFinish", withParams: params)
                }
                central.scanForPeripherals(withServices: nil)`,
    why: 'stop native discovery after 15 seconds and report its result count',
}, {
    file: 'BLESession.swift',
    pattern: /^    \/\/ Work around bug\(\?\) in 10\.13 SDK[\s\S]*?(?=^    func centralManager\(_ central: CBCentralManager, didDiscover peripheral)/m,
    replace: '',
    why: 'remove the legacy KVC identifier workaround and incorrect UUID expansion',
}, {
    file: 'BLESession.swift',
    pattern: /^(    func centralManager\(_ central: CBCentralManager, didDiscover peripheral: CBPeripheral,\n[^\n]*\{)\n/m,
    replace: `    private func stopNativeScan() {
        if central.state == .poweredOn, central.isScanning { central.stopScan() }
    }

    private func stopDiscovery(keepingCandidates: Bool) {
        discovery.stop(keepingCandidates: keepingCandidates)
        stopNativeScan()
    }

$1
        guard discovery.isScanning, central.isScanning else { return }
`,
    why: 'ignore callbacks after cancellation or scan completion',
}, {
    file: 'BLESession.swift',
    pattern: /^        let peripheralData: \[String: Any\] = \[([\s\S]*?)^        reportedPeripherals!\[uuid\] = peripheral$/m,
    replace: `        var peripheralData: [String: Any] = [$1        guard discovery.record(peripheral, id: uuid) else { return }
        peripheralData["scanId"] = discovery.scanId`,
    why: 'report only candidates accepted by the active scan and echo its ID',
}, {
    file: 'BLESession.swift',
    pattern: /guard let peripheral = reportedPeripherals\?\[peripheralId\] else/,
    replace: 'guard let peripheral = discovery.candidate(peripheralId) else',
    why: 'allow selection after discovery finishes while rejecting stale selections',
}, {
    file: 'BLESession.swift',
    pattern: /^        let uuid = getUUID\(forPeripheral: peripheral\)$/m,
    replace: '        let uuid = peripheral.identifier',
    why: 'advertise the same identifier that connect validates',
}, {
    file: 'BLESession.swift',
    pattern: /^        guard let peripheralIdString = params\["peripheralId"\] as\? String else \{[\s\S]*?^        let peripheralId = CBUUID\(string: peripheralIdString\)$/m,
    replace: `        guard let peripheralIdString = params["peripheralId"] as? String,
              let peripheralId = UUID(uuidString: peripheralIdString) else {
            throw JSONRPCError.invalidParams(data: "missing or invalid peripheralId")
        }`,
    why: 'reject invalid peripheral identifiers before attempting a connection',
}, {
    file: 'BLESession.swift',
    pattern: /^(    func peripheral\(_ peripheral: CBPeripheral, didDiscoverServices error: Error\?\) \{)/m,
    replace: `    func peripheral(_ peripheral: CBPeripheral, didModifyServices invalidatedServices: [CBService]) {
        guard peripheral == connectedPeripheral else { return }
        // Clients hold subscriptions to the old GATT database. Reconnecting
        // discovers fresh service handles and lets the client subscribe again.
        connectionWasLost("Bluetooth services changed. Reconnect to the peripheral.")
        central.cancelPeripheralConnection(peripheral)
    }

$1`,
    why: 'invalidate in-flight GATT work and require a fresh connection after a database change',
}, {
    file: 'BLESession.swift',
    pattern: /^    private var characteristicDiscoveryCompletion: \[CBUUID: \[DelegateHandler\]\]$/m,
    replace: '    private var characteristicDiscoveryCompletion: [ObjectIdentifier: [DelegateHandler]]',
    why: 'associate characteristic discovery with a service instance rather than just its UUID',
}, {
    file: 'BLESession.swift',
    pattern: /forKey: serviceId,\n                    callback: onCharacteristicsDiscovered/,
    replace: 'forKey: ObjectIdentifier(service),\n                    callback: onCharacteristicsDiscovered',
    why: 'retain the callback by the exact CoreBluetooth service instance',
}, {
    file: 'BLESession.swift',
    pattern: /characteristicDiscoveryCompletion\.removeValue\(forKey: service\.uuid\)/,
    replace: 'characteristicDiscoveryCompletion.removeValue(forKey: ObjectIdentifier(service))',
    why: 'ignore callbacks from a different service object with the same UUID',
}, {
    file: 'BLESession.swift',
    pattern: /\$0\.uuid == (serviceId|characteristicId)/g,
    replace: (_, id) => `GATTHelpers.canonicalize($0.uuid) == ${id}`,
    why: 'match endpoints independently of CoreBluetooth UUID width',
}, {
    file: 'BLESession.swift',
    pattern: /^            var services = \[String\]\(\)\n            connectedPeripheral\?\.services\?\.forEach\{[\s\S]*?^            completion\(services, nil\)$/m,
    replace: `            guard let peripheral = connectedPeripheral, peripheral.state == .connected,
                  let services = peripheral.services else {
                completion(nil, JSONRPCError.invalidRequest(data: "Bluetooth services are unavailable"))
                return
            }
            if let id = params["peripheralId"] {
                guard let text = id as? String, UUID(uuidString: text) == peripheral.identifier else {
                    completion(nil, JSONRPCError.invalidParams(data: "peripheralId does not match the connected peripheral"))
                    return
                }
            }
            let visible = services.filter {
                let uuid = GATTHelpers.canonicalize($0.uuid)
                return allowedServices?.contains(uuid) == true && GATTHelpers.getBlockListStatus(ofUUID: uuid) != .Exclude
            }
            completion(visible.map { GATTHelpers.canonicalUUIDString($0.uuid) }, nil)`,
    why: 'list canonical UUIDs only for accessible services on the requested peripheral',
}, {
    file: 'BLESession.swift',
    pattern: /^                available\.formUnion\(services\.map \{\$0\.uuid\}\)\n            }\n            if let serviceUUIDs = advertisementData\["kCBAdvDataServiceUUIDs"\] as\? \[CBUUID\] \{\n                available\.formUnion\(serviceUUIDs\)/m,
    replace: `                available.formUnion(services.map { GATTHelpers.canonicalize($0.uuid) })
            }
            if let serviceUUIDs = advertisementData[CBAdvertisementDataServiceUUIDsKey] as? [CBUUID] {
                available.formUnion(serviceUUIDs.map(GATTHelpers.canonicalize))`,
    why: 'match requested GATT services against both short-form and full-form advertised UUIDs',
}, {
    file: 'BLESession.swift',
    pattern: /^                \/\/ create an array that is the result of the prefix and mask AND'ed\n[\s\S]*?\n(?=            }\n        }\n\n        \/\/ nothing failed)/m,
    replace: [
        '                guard let deviceData = advertisementData[CBAdvertisementDataManufacturerDataKey] as? Data,',
        '                      matchesManufacturerAdvertisement(deviceData, companyIdentifier: id,',
        '                                                       prefix: prefix, mask: mask) else {',
        '                    return false',
        '                }',
        '',
    ].join('\n'),
    why: 'validate manufacturer data before comparing the identifier and payload',
}, {
    file: 'Session.swift',
    pattern: /^    private var completionHandlers = \[RequestID: JSONRPCCompletionHandler\]\(\)$/m,
    replace: `    private var completionHandlers: [RequestID: (complete: JSONRPCCompletionHandler, deadline: DispatchWorkItem)] = [:]
    private var activeRequestDeadline: DispatchWorkItem?
    var requestTimeout: DispatchTimeInterval { .seconds(15) }
    var onTransportClosed: ((String) -> Void)?`,
    why: 'bound how long native operations and outgoing RPCs can hold session state',
}, {
    file: 'Session.swift',
    pattern: /^    func sessionWasClosed\(\) \{[\s\S]*?^    }\n\n    func didReceiveText\(_ text: String\) \{[\s\S]*?^    }/m,
    replace: `    func sessionWasClosed() {
        guard !requests.closed else { return }
        requests.close()
        onTransportClosed = nil
        activeRequestDeadline?.cancel()
        activeRequestDeadline = nil
        let pending = completionHandlers.values
        completionHandlers.removeAll()
        for request in pending {
            request.deadline.cancel()
            request.complete(nil, JSONRPCError.internalError(data: "Session closed"))
        }
        webSocket.close()
    }

    func terminateTransport(_ reason: String) {
        let onClose = onTransportClosed
        sessionWasClosed()
        onClose?(reason)
    }

    func didReceiveText(_ text: String) {
        guard !requests.closed else { return }
        let decoded = try? JSONSerialization.jsonObject(with: Data(text.utf8), options: [.fragmentsAllowed])
        if let message = decoded as? [String: Any], message["method"] == nil,
           message["result"] != nil || message["error"] != nil {
            // Replies can unblock the active request. They must not wait behind it.
            didReceiveResponse(message)
            return
        }

        requests.enqueue { [weak self] finished in
            guard let self else {
                finished()
                return
            }
            self.didReceiveMessage(decoded) { [weak self] response in
                defer { finished() }
                guard let self, !self.requests.closed, let response else { return }
                self.writeFrame(response)
            }
        }
    }`,
    why: 'serialize asynchronous requests without blocking the main dispatch queue',
}, {
    file: 'Session.swift',
    pattern: /^import Foundation$/m,
    replace: 'import CoreFoundation\nimport Foundation',
    why: 'distinguish JSON booleans from numeric request identifiers',
}, {
    file: 'Session.swift',
    pattern: /^    private let socketWriteSemaphore[^\n]*\n/m,
    replace: '',
    why: 'outbound frames are already serialized on the main queue',
}, {
    file: 'Session.swift',
    pattern: /^    func sendRemoteRequest\([\s\S]*?(?=^    func makeResponse)/m,
    replace: `    func sendRemoteRequest(_ method: String, withParams params: [String: Any]? = nil,
                           completion: JSONRPCCompletionHandler? = nil) {
        guard !requests.closed else {
            completion?(nil, JSONRPCError.internalError(data: "Session closed"))
            return
        }
        var request: [String: Any] = ["jsonrpc": "2.0", "method": method]
        request["params"] = params
        let requestId = completion.map { _ in getNextId() }
        request["id"] = requestId
        guard let data = encodeFrame(request) else {
            completion?(nil, JSONRPCError.internalError(data: "Could not encode peer request"))
            return
        }
        if let requestId, let completion {
            let deadline = DispatchWorkItem { [weak self] in
                self?.completePeerRequest(requestId, nil, .applicationError(data: "Peer request timed out: \\(method)"))
            }
            completionHandlers[requestId] = (completion, deadline)
            DispatchQueue.main.asyncAfter(deadline: .now() + requestTimeout, execute: deadline)
        }
        writeFrame(data)
    }

    func sendErrorNotification(_ error: JSONRPCError) throws {
        guard !requests.closed else { return }
        guard let data = encodeFrame(makeResponse(forId: NSNull(), nil, error)) else {
            throw SerializationError.internalError("Could not encode error notification")
        }
        writeFrame(data)
    }

    private func encodeFrame(_ message: [String: Any]) -> Data? {
        guard JSONSerialization.isValidJSONObject(message) else { return nil }
        return try? JSONSerialization.data(withJSONObject: message)
    }

    private func writeFrame(_ data: Data) {
        webSocket.sendStringMessage(string: String(decoding: data, as: UTF8.self), final: true) {}
    }

`,
    why: 'reject unsendable peer calls and keep closed sessions silent',
}, {
    file: 'Session.swift',
    pattern: /^    func didReceiveData\([\s\S]*?(?=^    private func getNextId)/m,
    replace: `    private func didReceiveMessage(_ decoded: Any?, completion: @escaping (Data?) -> Void) {
        func respond(_ id: Any, _ result: Any?, _ error: JSONRPCError?) {
            if let data = encodeFrame(makeResponse(forId: id, result, error)) {
                completion(data)
            } else {
                completion(encodeFrame(makeResponse(forId: id, nil,
                    JSONRPCError.internalError(data: "Could not encode response"))))
            }
        }

        guard let decoded else {
            respond(NSNull(), nil, JSONRPCError.parseError(data: "Invalid JSON"))
            return
        }
        guard let message = decoded as? [String: Any],
              message["jsonrpc"] as? String == "2.0",
              let method = message["method"] as? String,
              message["result"] == nil, message["error"] == nil else {
            respond(NSNull(), nil, JSONRPCError.invalidRequest(data: "Invalid request envelope"))
            return
        }

        let id = message["id"]
        if let id, !(id is String || id is NSNull || numericID(id) != nil) {
            respond(NSNull(), nil, JSONRPCError.invalidRequest(data: "Invalid request ID"))
            return
        }
        var completed = false
        func complete(_ result: Any?, _ error: JSONRPCError?) {
            guard !completed, !requests.closed else { return }
            completed = true
            activeRequestDeadline?.cancel()
            activeRequestDeadline = nil
            if let id {
                respond(id, result, error)
            } else {
                // Notifications still execute their method and release the queue.
                completion(nil)
            }
        }
        let params = message["params"] as? [String: Any]
        if message["params"] != nil && params == nil {
            complete(nil, JSONRPCError.invalidParams(data: "Expected named parameters"))
            return
        }
        do {
            try didReceiveCall(method, withParams: params ?? [:], completion: complete)
        } catch {
            complete(nil, (error as? JSONRPCError) ?? JSONRPCError.internalError())
        }

        guard !completed, !requests.closed else { return }
        let deadline = DispatchWorkItem { [weak self] in
            guard let self, !self.requests.closed else { return }
            let reason = "Bluetooth request timed out: \\(method)"
            if let id, let data = self.encodeFrame(self.makeResponse(forId: id, nil, .applicationError(data: reason))) {
                self.writeFrame(data)
            }
            // A late CoreBluetooth callback cannot be assigned to a later RPC.
            self.terminateTransport(reason)
        }
        activeRequestDeadline = deadline
        DispatchQueue.main.asyncAfter(deadline: .now() + requestTimeout, execute: deadline)
    }

    private func numericID(_ value: Any?) -> NSNumber? {
        guard let number = value as? NSNumber, CFGetTypeID(number) != CFBooleanGetTypeID() else { return nil }
        return number
    }

    private func didReceiveResponse(_ message: [String: Any]) {
        guard message["jsonrpc"] as? String == "2.0",
              let requestId = numericID(message["id"]) as? RequestID else { return }
        let result = message["result"]
        let errorValue = message["error"]
        guard (result == nil) != (errorValue == nil) else { return }
        if let errorValue {
            guard let error = errorValue as? [String: Any],
                  numericID(error["code"]) as? Int != nil,
                  error["message"] is String else { return }
            completePeerRequest(requestId, nil, JSONRPCError(fromJSON: error))
        } else {
            completePeerRequest(requestId, result is NSNull ? nil : result, nil)
        }
    }

    private func completePeerRequest(_ id: RequestID, _ result: Any?, _ error: JSONRPCError?) {
        guard let request = completionHandlers.removeValue(forKey: id) else { return }
        request.deadline.cancel()
        request.complete(result, error)
    }

`,
    why: 'validate frames and bound incomplete requests',
}, {
    file: 'BLESession.swift',
    pattern: /^(    func centralManagerDidUpdateState\(_ central: CBCentralManager\) \{)/m,
    replace: `    override func sessionWasClosed() {
        super.sessionWasClosed()
        centralDelegateHelper.delegate = nil
        peripheralDelegateHelper.delegate = nil
        stopDiscovery(keepingCandidates: false)
        if central.state == .poweredOn {
            if let peripheral = connectedPeripheral ?? connectingPeripheral {
                central.cancelPeripheralConnection(peripheral)
            }
        }
        connectingPeripheral = nil
        connectedPeripheral = nil
        connectionCompletion = nil
        onBluetoothReadyTasks.removeAll()
        characteristicDiscoveryCompletion.removeAll()
        valueUpdateHandlers.removeAll()
        notificationChanges.removeAll()
        writes.removePending()
    }

    func centralManager(_ central: CBCentralManager, didFailToConnect peripheral: CBPeripheral, error: Error?) {
        guard peripheral == connectingPeripheral, let completion = connectionCompletion else { return }
        connectingPeripheral = nil
        connectionCompletion = nil
        completion(nil, JSONRPCError.applicationError(data: error?.localizedDescription ?? "Bluetooth connection failed"))
    }

    func centralManager(_ central: CBCentralManager, didDisconnectPeripheral peripheral: CBPeripheral, error: Error?) {
        guard peripheral == connectedPeripheral || peripheral == connectingPeripheral else { return }
        connectionWasLost(error?.localizedDescription ?? "Peripheral disconnected")
    }

    private func connectionWasLost(_ reason: String) {
        let connection = connectionCompletion
        let established = connectedPeripheral != nil && connection == nil
        let discoveries = characteristicDiscoveryCompletion
        let reads = valueUpdateHandlers
        let scanning = discovery.isScanning
        stopDiscovery(keepingCandidates: false)

        connectedPeripheral?.delegate = nil
        connectingPeripheral = nil
        connectedPeripheral = nil
        connectionCompletion = nil
        characteristicDiscoveryCompletion.removeAll()
        valueUpdateHandlers.removeAll()

        let error = JSONRPCError.applicationError(data: reason)
        notificationChanges.removeAll(failingWith: error)
        writes.removePending(failingWith: error)
        connection?(nil, error)
        let nativeError = NSError(domain: "ScratchLinkOriginal", code: error.code,
                                  userInfo: [NSLocalizedDescriptionKey: reason])
        for callbacks in discoveries.values {
            for callback in callbacks { callback(nativeError) }
        }
        for callbacks in reads.values {
            for callback in callbacks { callback(nativeError) }
        }
        if established || scanning {
            do {
                try sendErrorNotification(error)
            } catch {
                print("Failed to report Bluetooth connection loss: \\(error)")
            }
            terminateTransport(reason)
        }
    }

$1`,
    why: 'stop discovery and cancel pending native work when the transport closes',
}, {
    file: 'BLESession.swift',
    pattern: /^        if let peripheral = self\.connectedPeripheral \{[\s\S]*?(?=^    }\n\n    func discover)/m,
    replace: `        if btState == .unavailable {
            connectionWasLost("Bluetooth became unavailable: \\(central.state)")
        }
`,
    why: 'retire pending connections and stale scan results when the adapter goes away',
}, {
    file: 'BLESession.swift',
    pattern: /(^        let btState = self\.currentState\n)(?=\n        if btState == \.unknown)/m,
    replace: '$1        if central.state == .resetting {\n            connectionWasLost("Bluetooth is resetting")\n        }\n',
    why: 'retire active GATT work on reset while pending discovery can still wait for power',
}, {
    file: 'BLESession.swift',
    pattern: /^(    func discover\(withParams params: \[String: Any\], completion: @escaping JSONRPCCompletionHandler\) throws \{)\n/m,
    replace: '$1\n        guard connectedPeripheral == nil else {\n            throw JSONRPCError.invalidRequest(data: "peripheral already connected")\n        }\n',
    why: 'keep discovery from abandoning an established connection',
}, {
    file: 'BLESession.swift',
    pattern: /^(    func connect\(withParams params: \[String: Any\], completion: @escaping JSONRPCCompletionHandler\) throws \{)\n/m,
    replace: '$1\n        guard central.state == .poweredOn else {\n            throw JSONRPCError.applicationError(data: "Bluetooth is unavailable")\n        }\n        guard connectedPeripheral == nil else {\n            throw JSONRPCError.invalidRequest(data: "peripheral already connected")\n        }\n',
    why: 'avoid starting an operation that cannot receive a connection callback',
}, {
    file: 'BLESession.swift',
    pattern: /(^    func centralManager\(_ central: CBCentralManager, didConnect peripheral: CBPeripheral\) \{)\n/m,
    replace: '$1\n        guard peripheral == connectingPeripheral else {\n            central.cancelPeripheralConnection(peripheral)\n            return\n        }\n',
    why: 'discard late success after the pending connection was invalidated',
}, {
    file: 'BLESession.swift',
    pattern: /(^    func peripheral\(_ peripheral: CBPeripheral, didDiscoverServices error: Error\?\) \{[\s\S]*?)^        if let error = error \{[\s\S]*?^        connectionCompletion = nil$/m,
    replace: `$1        if let error = error {
            connectionWasLost(error.localizedDescription)
            central.cancelPeripheralConnection(peripheral)
            return
        }

        connectionCompletion = nil
        completion(nil, nil)`,
    why: 'release a partially connected peripheral if service discovery fails',
}, {
    file: 'BLESession.swift',
    pattern: /(^    func peripheral\(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error\?\) \{)\n/m,
    replace: '$1\n        guard peripheral == connectedPeripheral else { return }\n',
    why: 'keep late callbacks from consuming a different peripheral’s pending discovery',
}, {
    file: 'BLESession.swift',
    pattern: /(^    func write\(withParams[^\n]*\n[\s\S]*?)^            \/\/ If the client specified a write type[\s\S]*?(?=^    private func read\()/m,
    replace: `$1            let needsResponse = withResponse ?? !endpoint.properties.contains(.writeWithoutResponse)
            let requiredProperty: CBCharacteristicProperties = needsResponse ? .write : .writeWithoutResponse
            guard endpoint.properties.contains(requiredProperty) else {
                completion(nil, JSONRPCError.invalidParams(data: "Characteristic does not support the requested write type"))
                return
            }
            let writeType: CBCharacteristicWriteType = needsResponse ? .withResponse : .withoutResponse
            let maximum = peripheral.maximumWriteValueLength(for: writeType)
            guard buffer.count <= maximum else {
                completion(nil, JSONRPCError.invalidParams(data: "Bluetooth write exceeds \\(maximum) bytes"))
                return
            }

            self.writes.submit(to: ObjectIdentifier(endpoint), byteCount: buffer.count, withResponse: needsResponse,
                canSendWithoutResponse: peripheral.canSendWriteWithoutResponse,
                issue: { peripheral.writeValue(buffer, for: endpoint, type: writeType) },
                completion: { count, error in completion(count, error) })
        }
    }

    func peripheral(_ peripheral: CBPeripheral, didWriteValueFor characteristic: CBCharacteristic, error: Error?) {
        guard peripheral == connectedPeripheral else { return }
        writes.acknowledge(ObjectIdentifier(characteristic), error: error)
    }

    func peripheralIsReady(toSendWriteWithoutResponse peripheral: CBPeripheral) {
        guard peripheral == connectedPeripheral, peripheral.state == .connected,
              peripheral.canSendWriteWithoutResponse else { return }
        writes.transmitCapacityAvailable()
    }

`,
    why: 'validate the requested write and wait for CoreBluetooth acknowledgement or capacity',
}, {
    file: 'BLESession.swift',
    pattern: /^    private var watchedCharacteristics: Set<CBCharacteristic>$/m,
    replace: '    private let notificationChanges = ScratchLinkNotificationChanges<ObjectIdentifier>()\n' +
        '    private let writes = ScratchLinkWrites<ObjectIdentifier>()',
    why: 'retain notification requests until the characteristic confirms a state change',
}, {
    file: 'BLESession.swift',
    pattern: /^        self\.watchedCharacteristics = \[\]\n/m,
    replace: '',
    why: 'the current notification state comes from CoreBluetooth',
}, {
    file: 'BLESession.swift',
    pattern: /(^                completion\(json, nil\)\n            })\n\n            if startNotifications \{[\s\S]*?\n            }(?=\n\n            peripheral\.readValue)/m,
    replace: `                if startNotifications {
                    self.setNotifications(true, for: endpoint, on: peripheral) { error in
                        completion(error == nil ? json : nil, error)
                    }
                } else {
                    completion(json, nil)
                }
            }`,
    why: 'read before enabling notifications and wait for confirmation before replying',
}, {
    file: 'BLESession.swift',
    pattern: /^    private func startNotifications\([\s\S]*?(?=^    func peripheral\(_ peripheral: CBPeripheral, didUpdateValueFor)/m,
    replace: `    private func changeNotifications(_ enabled: Bool, withParams params: [String: Any],
                                     completion: @escaping JSONRPCCompletionHandler) {
        getEndpoint(for: "notification request", withParams: params, blockedBy: .ExcludeReads) { endpoint, error in
            if let error {
                completion(nil, error)
                return
            }
            guard let peripheral = self.connectedPeripheral, let endpoint else {
                completion(nil, JSONRPCError.internalError(data: "Missing notification endpoint"))
                return
            }
            self.setNotifications(enabled, for: endpoint, on: peripheral) { error in
                completion(nil, error)
            }
        }
    }

    private func setNotifications(_ enabled: Bool, for characteristic: CBCharacteristic, on peripheral: CBPeripheral,
                                  completion: @escaping (JSONRPCError?) -> Void) {
        notificationChanges.set(enabled, for: ObjectIdentifier(characteristic), current: characteristic.isNotifying,
            issue: { peripheral.setNotifyValue(enabled, for: characteristic) }, completion: completion)
    }

    func peripheral(_ peripheral: CBPeripheral, didUpdateNotificationStateFor characteristic: CBCharacteristic, error: Error?) {
        guard peripheral == connectedPeripheral else { return }
        notificationChanges.resolve(ObjectIdentifier(characteristic), current: characteristic.isNotifying, error: error)
    }

`,
    why: 'complete notification changes from the CoreBluetooth delegate',
}, {
    file: 'BLESession.swift',
    pattern: /^(        if let handlers = valueUpdateHandlers\.removeValue\(forKey: characteristic\) \{)$/m,
    replace: '        let wasNotifying = characteristic.isNotifying\n$1',
    why: 'capture the source state before a combined read starts notifications',
}, {
    file: 'BLESession.swift',
    pattern: /^        if watchedCharacteristics\.contains\(characteristic\) \{$/m,
    replace: '        if error == nil && wasNotifying {',
    why: 'drop failed value updates and forward only while notifications are confirmed',
}, {
    file: 'BLESession.swift',
    pattern: /(^            guard )let( json = EncodingHelpers\.encodeBuffer\(value, withEncoding: "base64"\) else \{[\s\S]*?^            \}\n\n)(            sendRemoteRequest\("characteristicDidChange", withParams: json\))$/m,
    replace: '$1var$2            json["serviceId"] = characteristic.service?.uuid.uuidString\n' +
        '            json["characteristicId"] = characteristic.uuid.uuidString\n$3',
    why: 'identify the service and characteristic that produced each notification',
}, {
    file: 'BLESession.swift',
    pattern: /^    private func stopNotifications\([\s\S]*?(?=^    typealias GetEndpointCompletionHandler)/m,
    replace: '',
    why: 'enable and disable notifications through the same confirmed operation',
}, {
    file: 'BLESession.swift',
    pattern: /^(            )(startNotifications|stopNotifications)\(withParams: params, completion: completion\)$/gm,
    replace: (_, indent, method) => `${indent}changeNotifications(${method === 'startNotifications'}, withParams: params, completion: completion)`,
    why: 'route both RPCs through the shared notification path',
}, {
    file: 'BLESession.swift',
    pattern: /(^        if peripheral\.state != \.connected \{\n)            central\.cancelPeripheralConnection\(peripheral\)\n            connectedPeripheral = nil\n(            completion\(nil, [^\n]*\n)/m,
    replace: '$1$2            connectionWasLost("Peripheral disconnected")\n',
    why: 'retire GATT work when a request detects a link loss before the delegate does',
}, {
    file: 'BLESession.swift',
    pattern: /^        if var handlers = registry\[key\] \{[\s\S]*?^        }(?=\n    })/m,
    replace: '        registry[key, default: []].append(callback)',
    why: 'retain additional registered read and discovery callbacks',
}];

const check = process.argv.includes('--check');
const generated = new Map();

for (const name of readdirSync(SRC).filter(f => f.endsWith('.swift')).sort()) {
    if (SKIP.has(name)) continue;
    let text = readFileSync(join(SRC, name), 'utf8');
    for (const rw of REWRITES.filter(r => r.file === name)) {
        const before = text;
        text = text.replace(rw.pattern, rw.replace);
        if (text === before) {
            console.error(`\n${name}: nothing matched ${rw.pattern} — ${rw.why}\n` +
                'Upstream moved; re-check whether this rewrite is still needed.');
            process.exit(2);
        }
    }
    for (const edit of EDITS.filter(e => e.file === name)) {
        if (!text.includes(edit.from)) {
            console.error(`\n${name}: the line this patch targets is gone.\n` +
                `  looking for: ${edit.from.trim()}\n` +
                `  because:     ${edit.why}\n` +
                'Upstream moved. Re-check whether the fix is still needed before editing this script.');
            process.exit(2);
        }
        text = text.replace(edit.from, `${edit.to}  // patched: ${edit.why}`);
    }
    generated.set(name, text);
}

const extra = existsSync(OUT)
    ? readdirSync(OUT).filter(name => name.endsWith('.swift') && !generated.has(name))
    : [];
const drifted = [...generated].filter(([name, text]) => {
    const path = join(OUT, name);
    return !existsSync(path) || readFileSync(path, 'utf8') !== text;
});

if (check) {
    if (drifted.length || extra.length) {
        console.error(`generated Swift is out of date: ${[...drifted.map(([name]) => name), ...extra.map(name => `${name} (unexpected)`)].join(', ')}`);
        console.error('run `node scripts/gen-scratchlink-swift.mjs`');
        process.exit(1);
    }
    console.log(`generated Swift up to date (${generated.size} files)`);
    process.exit(0);
}

mkdirSync(OUT, {recursive: true});
for (const name of extra) rmSync(join(OUT, name));
for (const [name, text] of drifted) writeFileSync(join(OUT, name), text);
console.log(`generated ${generated.size} files into ${OUT.replace(ROOT + '/', '')}`);
console.log(`  skipped: ${[...SKIP].join(', ')} (macOS-only)`);
console.log(`  patched: ${EDITS.map(e => e.file).join(', ')}`);
