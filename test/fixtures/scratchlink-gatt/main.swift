import CoreBluetooth
import Foundation

let battery = "0000180f-0000-1000-8000-00805f9b34fb"
for alias: Any in [UInt32(0x180f), "battery_service", "180F", "0000180F", battery.uppercased()] {
    let resolved = GATTHelpers.getUUID(forService: alias)
    precondition(resolved.map(GATTHelpers.canonicalUUIDString) == battery)
    precondition(resolved == GATTHelpers.canonicalize(CBUUID(string: "180F")))
}

let vendor = "fedcba98-7654-4321-8123-456789abcdef"
precondition(GATTHelpers.canonicalUUIDString(CBUUID(string: vendor)) == vendor)
precondition(GATTHelpers.getUUID(forService: vendor.uppercased()) == CBUUID(string: vendor))
precondition(GATTHelpers.canonicalUUIDString(CBUUID(string: "FEDCBA98")) == "fedcba98-0000-1000-8000-00805f9b34fb")

for invalid: Any in [true, false, -1, 0.5, UInt64(0x1_0000_0000), "18G0", "180", "180f ", "not-a-uuid", NSNull()] {
    precondition(GATTHelpers.getUUID(forService: invalid) == nil, "invalid GATT alias accepted")
}

let hidShort = CBUUID(string: "1812")
let hidFull = CBUUID(string: "00001812-0000-1000-8000-00805f9b34fb")
precondition(GATTHelpers.getBlockListStatus(ofUUID: hidShort) == .Exclude)
precondition(GATTHelpers.getBlockListStatus(ofUUID: hidFull) == .Exclude)
precondition(GATTHelpers.getBlockListStatus(ofUUID: CBUUID(string: "180F")) == nil)
precondition(GATTHelpers.getUUID(forCharacteristic: "battery_level").map(GATTHelpers.canonicalUUIDString)
             == "00002a19-0000-1000-8000-00805f9b34fb")
