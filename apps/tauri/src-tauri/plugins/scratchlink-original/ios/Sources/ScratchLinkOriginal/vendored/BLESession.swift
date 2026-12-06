import CoreBluetooth
import CoreFoundation
import Foundation
import PerfectWebSockets

class BLESession: Session, SwiftCBCentralManagerDelegate, SwiftCBPeripheralDelegate {
    private static let MinimumSignalStrength = -70

    private let central: CBCentralManager
    private let centralDelegateHelper: CBCentralManagerDelegateHelper

    private let peripheralDelegateHelper: CBPeripheralDelegateHelper

    private var filters: [BLEScanFilter]?
    private let discovery = ScratchLinkDiscovery<CBPeripheral>()
    private var allowedServices: Set<CBUUID>?

    private var connectingPeripheral: CBPeripheral?
    private var connectedPeripheral: CBPeripheral?  // patched: retain the pending peripheral so close can cancel it
    private var connectionCompletion: JSONRPCCompletionHandler?

    typealias DelegateHandler = (Error?) -> Void

    private var characteristicDiscoveryCompletion: [ObjectIdentifier: [DelegateHandler]]

    private var valueUpdateHandlers: [CBCharacteristic: [DelegateHandler]]
    private let notificationChanges = ScratchLinkNotificationChanges<ObjectIdentifier>()
    private let writes = ScratchLinkWrites<ObjectIdentifier>()

    private var onBluetoothReadyTasks: [(JSONRPCError?) -> Void]

    private enum BluetoothState {
        case unavailable
        case available
        case unknown
    }

    private var currentState: BluetoothState {
        switch central.state {
        case .unsupported: return .unavailable
        case .unauthorized: return .unavailable
        case .poweredOff: return .unavailable

        case .poweredOn: return .available

        case .resetting: return .unknown // probably the OS Bluetooth stack crashed and will "power on" again soon
        case .unknown: return .unknown
        @unknown default: return .unknown
        }
    }

    required init(withSocket webSocket: WebSocket) throws {
        self.central = CBCentralManager()
        self.centralDelegateHelper = CBCentralManagerDelegateHelper()
        self.peripheralDelegateHelper = CBPeripheralDelegateHelper()
        self.valueUpdateHandlers = [:]
        self.characteristicDiscoveryCompletion = [:]
        self.onBluetoothReadyTasks = []
        try super.init(withSocket: webSocket)
        self.centralDelegateHelper.delegate = self
        self.central.delegate = self.centralDelegateHelper
        self.peripheralDelegateHelper.delegate = self
    }

    override func sessionWasClosed() {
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
                print("Failed to report Bluetooth connection loss: \(error)")
            }
            terminateTransport(reason)
        }
    }

    func centralManagerDidUpdateState(_ central: CBCentralManager) {
        // debugging
        switch central.state {
        case .resetting:
            print("Bluetooth is resetting")
        case .unsupported:
            print("Bluetooth is unsupported")
        case .unauthorized:
            print("Bluetooth is unauthorized")
        case .poweredOff:
            print("Bluetooth is now powered off")
        case .poweredOn:
            print("Bluetooth is now powered on")
        case .unknown: fallthrough
        @unknown default:
            print("Bluetooth transitioned to unknown state")
        }

        // actual work
        let btState = self.currentState
        if central.state == .resetting {
            connectionWasLost("Bluetooth is resetting")
        }

        if btState == .unknown {
            // just wait until the OS makes a decision
            return
        }

        let error = (btState == .unavailable) ?
            JSONRPCError.applicationError(data: "Bluetooth became unavailable: \(String(describing: central.state))") :
            nil

        while let task = onBluetoothReadyTasks.popLast() {
            task(error)
        }

        if btState == .unavailable {
            connectionWasLost("Bluetooth became unavailable: \(central.state)")
        }
    }

    func discover(withParams params: [String: Any], completion: @escaping JSONRPCCompletionHandler) throws {
        guard connectedPeripheral == nil else {
            throw JSONRPCError.invalidRequest(data: "peripheral already connected")
        }
        guard let jsonFilters = params["filters"] as? [[String: Any]] else {
            throw JSONRPCError.invalidParams(data: "could not parse filters in discovery request")
        }

        if jsonFilters.count < 1 {
            throw JSONRPCError.invalidParams(data: "discovery request must include filters")
        }

        let newFilters = try jsonFilters.map({ try BLEScanFilter(fromJSON: $0) })

        if newFilters.contains(where: { $0.isEmpty }) {
            throw JSONRPCError.invalidParams(data: "discovery request includes empty filter")
        }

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

        let newOptionalServices: Set<CBUUID>?
        if let jsonOptionalServices = params["optionalServices"] as? [String] {
            newOptionalServices = Set<CBUUID>(try jsonOptionalServices.compactMap({
                guard let uuid = GATTHelpers.getUUID(forService: $0) else {
                    throw JSONRPCError.invalidParams(data: "could not resolve UUID for optional service \($0)")
                }
                return uuid
            }))
        } else {
            newOptionalServices = nil
        }

        var newAllowedServices = Set<CBUUID>(newOptionalServices ?? [])
        for filter in newFilters {
            if let filterServices = filter.requiredServices {
                newAllowedServices.formUnion(filterServices)
            }
        }

        func doDiscover(error: JSONRPCError?) {
            if let error = error {
                completion(nil, error)
            } else {
                stopDiscovery(keepingCandidates: false)
                filters = newFilters
                allowedServices = newAllowedServices
                discovery.start(scanId: scanId) { [weak self] count in
                    guard let self else { return }
                    self.stopNativeScan()
                    var params: [String: Any] = ["count": count]
                    params["scanId"] = scanId
                    self.sendRemoteRequest("discoverDidFinish", withParams: params)
                }
                central.scanForPeripherals(withServices: nil)

                completion(nil, nil)
            }
        }

        switch currentState {
        case .available: doDiscover(error: nil)
        case .unavailable:
            completion(nil, JSONRPCError.applicationError(
                data: "Bluetooth became unavailable: \(String(describing: central.state))"))
        case .unknown:
            onBluetoothReadyTasks.insert(doDiscover, at: 0)
        }
    }

    private func stopNativeScan() {
        if central.state == .poweredOn, central.isScanning { central.stopScan() }
    }

    private func stopDiscovery(keepingCandidates: Bool) {
        discovery.stop(keepingCandidates: keepingCandidates)
        stopNativeScan()
    }

    func centralManager(_ central: CBCentralManager, didDiscover peripheral: CBPeripheral,
                        advertisementData: [String: Any], rssi rssiRaw: NSNumber) {
        guard discovery.isScanning, central.isScanning else { return }
        let rssi = RSSI(rawValue: rssiRaw)
        if case .valid(let value) = rssi, value < BLESession.MinimumSignalStrength {
            // signal too weak
            return
        }

        if peripheral.state != .disconnected {
            // doesn't look like we could connect
            return
        }

        if filters?.contains(where: { return $0.matches(peripheral, advertisementData) }) != true {
            // no passing filters
            return
        }

        let uuid = peripheral.identifier
        var peripheralData: [String: Any] = [
            "name": peripheral.name ?? "",
            "peripheralId": uuid.uuidString,
            "rssi": rssi.rawValue as Any
        ]

        guard discovery.record(peripheral, id: uuid) else { return }
        peripheralData["scanId"] = discovery.scanId
        sendRemoteRequest("didDiscoverPeripheral", withParams: peripheralData)
    }

    func connect(withParams params: [String: Any], completion: @escaping JSONRPCCompletionHandler) throws {
        guard central.state == .poweredOn else {
            throw JSONRPCError.applicationError(data: "Bluetooth is unavailable")
        }
        guard connectedPeripheral == nil else {
            throw JSONRPCError.invalidRequest(data: "peripheral already connected")
        }
        guard let peripheralIdString = params["peripheralId"] as? String,
              let peripheralId = UUID(uuidString: peripheralIdString) else {
            throw JSONRPCError.invalidParams(data: "missing or invalid peripheralId")
        }

        guard let peripheral = discovery.candidate(peripheralId) else {
            throw JSONRPCError.invalidParams(data: "invalid peripheralId: \(peripheralId)")
        }

        if connectionCompletion != nil {
            throw JSONRPCError.invalidRequest(data: "connection already pending")
        }

        connectingPeripheral = peripheral
        connectionCompletion = completion
        stopDiscovery(keepingCandidates: true)  // patched: stop scanning and track the peripheral before starting the native connection
        central.connect(peripheral)
    }

    func centralManager(_ central: CBCentralManager, didConnect peripheral: CBPeripheral) {
        guard peripheral == connectingPeripheral else {
            central.cancelPeripheralConnection(peripheral)
            return
        }
        connectingPeripheral = nil
        connectedPeripheral = peripheral

        // discover services  // patched: the pending peripheral becomes the connected peripheral before we report that we're connected
        // TODO: the documentation says "setting the parameter to nil is considerably slower and is not recommended"
        // but if I provide `allowedServices` then `peripheral.services` doesn't get populated...
        peripheral.delegate = peripheralDelegateHelper
        peripheral.discoverServices(nil)
    }

    func peripheral(_ peripheral: CBPeripheral, didModifyServices invalidatedServices: [CBService]) {
        guard peripheral == connectedPeripheral else { return }
        // Clients hold subscriptions to the old GATT database. Reconnecting
        // discovers fresh service handles and lets the client subscribe again.
        connectionWasLost("Bluetooth services changed. Reconnect to the peripheral.")
        central.cancelPeripheralConnection(peripheral)
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverServices error: Error?) {
        if peripheral != connectedPeripheral {
            print("didDiscoverServices on wrong peripheral")
            return
        }

        guard let completion = connectionCompletion else {
            print("didDiscoverServices with no completion handler")
            return
        }

        if let error = error {
            connectionWasLost(error.localizedDescription)
            central.cancelPeripheralConnection(peripheral)
            return
        }

        connectionCompletion = nil
        completion(nil, nil)
    }

    func write(withParams params: [String: Any], completion: @escaping JSONRPCCompletionHandler) throws {
        let buffer = try EncodingHelpers.decodeBuffer(fromJSON: params)
        let withResponse = params["withResponse"] as? Bool

        getEndpoint(for: "write request", withParams: params, blockedBy: .ExcludeWrites) { endpoint, error in
            if let error = error {
                completion(nil, error)
                return
            }

            guard let peripheral = self.connectedPeripheral else {
                // this should never happen
                completion(nil, JSONRPCError.internalError(data: "write request without connected peripheral"))
                return
            }

            guard let endpoint = endpoint else {
                // this should never happen
                completion(nil, JSONRPCError.internalError(data: "failed to find characteristic"))
                return
            }

            let needsResponse = withResponse ?? !endpoint.properties.contains(.writeWithoutResponse)
            let requiredProperty: CBCharacteristicProperties = needsResponse ? .write : .writeWithoutResponse
            guard endpoint.properties.contains(requiredProperty) else {
                completion(nil, JSONRPCError.invalidParams(data: "Characteristic does not support the requested write type"))
                return
            }
            let writeType: CBCharacteristicWriteType = needsResponse ? .withResponse : .withoutResponse
            let maximum = peripheral.maximumWriteValueLength(for: writeType)
            guard buffer.count <= maximum else {
                completion(nil, JSONRPCError.invalidParams(data: "Bluetooth write exceeds \(maximum) bytes"))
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

    private func read(withParams params: [String: Any], completion: @escaping JSONRPCCompletionHandler) throws {
        let requestedEncoding = params["encoding"] as? String ?? "base64"
        let startNotifications = params["startNotifications"] as? Bool ?? false

        getEndpoint(for: "read request", withParams: params, blockedBy: .ExcludeReads) { endpoint, error in
            if let error = error {
                completion(nil, error)
                return
            }

            guard let peripheral = self.connectedPeripheral else {
                // this should never happen
                completion(nil, JSONRPCError.internalError(data: "read request without connected peripheral"))
                return
            }

            guard let endpoint = endpoint else {
                // this should never happen
                completion(nil, JSONRPCError.internalError(data: "failed to find characteristic"))
                return
            }

            self.addCallback(toRegistry: &self.valueUpdateHandlers, forKey: endpoint) { error in
                if let error = error {
                    completion(nil, JSONRPCError.applicationError(data: error.localizedDescription))
                    return
                }

                guard let value = endpoint.value else {
                    completion(nil, JSONRPCError.internalError(data: "failed to retrieve value of characteristic"))
                    return
                }

                guard let json = EncodingHelpers.encodeBuffer(value, withEncoding: requestedEncoding) else {
                    completion(nil, JSONRPCError.invalidRequest(
                            data: "failed to encode read result with \(requestedEncoding)"))
                    return
                }

                if startNotifications {
                    self.setNotifications(true, for: endpoint, on: peripheral) { error in
                        completion(error == nil ? json : nil, error)
                    }
                } else {
                    completion(json, nil)
                }
            }

            peripheral.readValue(for: endpoint)
        }
    }

    private func changeNotifications(_ enabled: Bool, withParams params: [String: Any],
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

    func peripheral(_ peripheral: CBPeripheral, didUpdateValueFor characteristic: CBCharacteristic, error: Error?) {
        if peripheral != connectedPeripheral {
            print("didUpdateValueFor characteristic on wrong peripheral")
            return
        }

        let wasNotifying = characteristic.isNotifying
        if let handlers = valueUpdateHandlers.removeValue(forKey: characteristic) {
            for handler in handlers {
                handler(error)
            }
        }

        if error == nil && wasNotifying {
            guard let value = characteristic.value else {
                print("failed to retrieve value of watched characteristic")
                return
            }

            // TODO: share this JSON with the handlers above to avoid encoding multiple times
            guard var json = EncodingHelpers.encodeBuffer(value, withEncoding: "base64") else {
                print("failed to encode value of watched characteristic")
                return
            }

            json["serviceId"] = characteristic.service?.uuid.uuidString
            json["characteristicId"] = characteristic.uuid.uuidString
            sendRemoteRequest("characteristicDidChange", withParams: json)
        }
    }

    typealias GetEndpointCompletionHandler = (_ result: CBCharacteristic?, _ error: JSONRPCError?) -> Void
    private func getEndpoint(
            for context: String, withParams params: [String: Any], blockedBy checkFlag: GATTBlockListStatus,
            completion: @escaping GetEndpointCompletionHandler) {
        guard let peripheral = connectedPeripheral else {
            completion(nil, JSONRPCError.invalidRequest(data: "no peripheral for \(context)"))
            return
        }

        if peripheral.state != .connected {
            completion(nil, JSONRPCError.invalidRequest(data: "not connected for \(context)"))
            connectionWasLost("Peripheral disconnected")
            return
        }

        guard let serviceName = params["serviceId"] else {
            completion(nil, JSONRPCError.invalidParams(data: "missing service UUID for \(context)"))
            return
        }

        guard let serviceId = GATTHelpers.getUUID(forService: serviceName) else {
            completion(nil, JSONRPCError.invalidParams(data: "could not determine service UUID for \(serviceName)"))
            return
        }

        if allowedServices?.contains(serviceId) != true {
            completion(nil, JSONRPCError.invalidParams(data: "attempt to access unexpected service: \(serviceName)"))
            return
        }

        if let blockStatus = GATTHelpers.getBlockListStatus(ofUUID: serviceId), blockStatus.contains(checkFlag) {
            completion(nil, JSONRPCError.invalidParams(
                data: "service is block-listed with \(blockStatus): \(serviceName)"))
            return
        }

        guard let characteristicName = params["characteristicId"] else {
            completion(nil, JSONRPCError.invalidParams(data: "missing characteristic UUID for \(context)"))
            return
        }

        guard let characteristicId = GATTHelpers.getUUID(forCharacteristic: characteristicName) else {
            completion(nil, JSONRPCError.invalidParams(
                data: "could not determine characteristic UUID for \(characteristicName)"))
            return
        }

        if let blockStatus = GATTHelpers.getBlockListStatus(ofUUID: characteristicId) {
            completion(nil, JSONRPCError.invalidParams(
                data: "characteristic is block-listed with \(blockStatus): \(characteristicName)"))
            return
        }

        guard let service = connectedPeripheral?.services?.first(where: {return GATTHelpers.canonicalize($0.uuid) == serviceId}) else {
            completion(nil, JSONRPCError.invalidParams(data: "could not find service \(serviceName)"))
            return
        }

        func onCharacteristicsDiscovered(_ error: Error?) {
            if let error = error {
                completion(nil, JSONRPCError.applicationError(data: error.localizedDescription))
                return
            }

            guard let characteristic = service.characteristics?.first(
                where: {return GATTHelpers.canonicalize($0.uuid) == characteristicId}) else {
                completion(nil, JSONRPCError.invalidParams(
                    data: "could not find characteristic \(characteristicName) on service \(serviceName)"))
                return
            }

            completion(characteristic, nil)
        }

        if service.characteristics == nil {
            addCallback(
                    toRegistry: &characteristicDiscoveryCompletion,
                    forKey: ObjectIdentifier(service),
                    callback: onCharacteristicsDiscovered)
            peripheral.discoverCharacteristics(nil, for: service)
        } else {
            onCharacteristicsDiscovered(nil)
        }
    }

    func addCallback<T, U>(toRegistry registry: inout [T: [U]], forKey key: T, callback: U) {
        registry[key, default: []].append(callback)
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error?) {
        guard peripheral == connectedPeripheral else { return }
        guard let handlers = characteristicDiscoveryCompletion.removeValue(forKey: ObjectIdentifier(service)) else {
            print("didDiscoverCharacteristicsFor service but found no handlers")
            return
        }

        for handler in handlers {
            handler(error)
        }
    }

    override func didReceiveCall(_ method: String, withParams params: [String: Any],
                                 completion: @escaping JSONRPCCompletionHandler) throws {
        switch method {
        case "discover":
            try discover(withParams: params, completion: completion)
        case "connect":
            try connect(withParams: params, completion: completion)
        case "write":
            try write(withParams: params, completion: completion)
        case "read":
            try read(withParams: params, completion: completion)
        case "startNotifications":
            changeNotifications(true, withParams: params, completion: completion)
        case "stopNotifications":
            changeNotifications(false, withParams: params, completion: completion)
        case "getServices":
            guard let peripheral = connectedPeripheral, peripheral.state == .connected,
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
            completion(visible.map { GATTHelpers.canonicalUUIDString($0.uuid) }, nil)
        default:
            // unrecognized method: pass to base class
            try super.didReceiveCall(method, withParams: params, completion: completion)
        }
    }
}

struct BLEScanFilter {
    public let name: String?
    public let namePrefix: String?
    public let requiredServices: Set<CBUUID>?
    public let manufacturerData: [UInt16:[String:[UInt8]]]?
    public var isEmpty: Bool {
        return (name?.isEmpty ?? true) && (namePrefix?.isEmpty ?? true) && (requiredServices?.isEmpty ?? true) && (manufacturerData?.isEmpty ?? true)
    }

    // See https://webbluetoothcg.github.io/web-bluetooth/#bluetoothlescanfilterinit-canonicalizing
    init(fromJSON json: [String: Any]) throws {
        if let name = json["name"] as? String {
            self.name = name
        } else {
            self.name = nil
        }

        if let namePrefix = json["namePrefix"] as? String {
            self.namePrefix = namePrefix
        } else {
            self.namePrefix = nil
        }

        if let requiredServices = json["services"] as? [Any] {
            self.requiredServices = Set<CBUUID>(try requiredServices.map({
                guard let uuid = GATTHelpers.getUUID(forService: $0) else {
                    throw JSONRPCError.invalidParams(data: "could not determine UUID for service \($0)")
                }
                return uuid
            }))
        } else {
            self.requiredServices = nil
        }

        if let manufacturerData = json["manufacturerData"] as? [String: Any] {
            // Javascript sends over object-indexes as strings, so it's necessary to cast to the proper datatypes
            var dict = [UInt16: [String: [UInt8]]]()
            for (k, v) in manufacturerData {
                // Make sure that manufacturerData is [UInt16: [String: [UInt8]]]
                guard let key = UInt16(k), var values = v as? [String: [UInt8]] else {
                    throw JSONRPCError.invalidParams(data: "could not parse manufacturer data")
                }

                guard let dataPrefix = values["dataPrefix"] else {
                    throw JSONRPCError.invalidParams(data: "no data prefix specified")
                }

                // If no mask is supplied, create a mask matching the length of dataPrefix
                let mask = (values["mask"] ?? [UInt8](Array(repeating: 0xFF, count: dataPrefix.count)))
                values["mask"] = mask

                if dataPrefix.count != mask.count {
                    throw JSONRPCError.invalidParams(data: "length of data prefix does not match length of mask")
                }

                dict[key] = values
            }
            self.manufacturerData = dict
        } else {
            self.manufacturerData = nil
        }
    }

    // See https://webbluetoothcg.github.io/web-bluetooth/#matches-a-filter
    public func matches(_ peripheral: CBPeripheral, _ advertisementData: [String: Any]) -> Bool {
        if let peripheralName = peripheral.name {
            if let name = name, !name.isEmpty, peripheralName != name {
                // peripheral name doesn't match filter name
                return false
            }

            if let namePrefix = namePrefix, !namePrefix.isEmpty, !peripheralName.starts(with: namePrefix) {
                // peripheral name doesn't start with filter name prefix
                return false
            }
        } else {
            if !((name?.isEmpty ?? true) && (namePrefix?.isEmpty ?? true)) {
                // filter is looking for a name or name prefix but we don't have a name
                return false
            }
        }

        if let required = requiredServices, !required.isEmpty {
            var available = Set<CBUUID>()
            if let services = peripheral.services {
                available.formUnion(services.map { GATTHelpers.canonicalize($0.uuid) })
            }
            if let serviceUUIDs = advertisementData[CBAdvertisementDataServiceUUIDsKey] as? [CBUUID] {
                available.formUnion(serviceUUIDs.map(GATTHelpers.canonicalize))
            }
            if !required.isSubset(of: available) {
                return false
            }
        }

        if let manufacturer = manufacturerData, !manufacturer.isEmpty {
            // TODO: figure out whether it's possible to have a device with two manufacturerData items
            // if so, fix this code to handle that
            for i in manufacturer {
                // check if a prefix and mask have been supplied by the extension and that their lengths match
                let id = i.key
                guard let prefix = i.value["dataPrefix"], let mask = i.value["mask"] else {
                    return false
                }
                guard let deviceData = advertisementData[CBAdvertisementDataManufacturerDataKey] as? Data,
                      matchesManufacturerAdvertisement(deviceData, companyIdentifier: id,
                                                       prefix: prefix, mask: mask) else {
                    return false
                }
            }
        }

        // nothing failed so the filter as a whole matches
        return true
    }
}
