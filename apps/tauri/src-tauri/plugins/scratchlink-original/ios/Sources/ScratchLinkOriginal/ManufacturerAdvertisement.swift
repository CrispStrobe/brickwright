import Foundation

func matchesManufacturerAdvertisement(
    _ data: Data,
    companyIdentifier: UInt16,
    prefix: [UInt8],
    mask: [UInt8]
) -> Bool {
    guard data.count >= 2, prefix.count == mask.count else { return false }

    let identifier = data.prefix(2)
    guard let low = identifier.first, let high = identifier.last,
          (UInt16(low) | (UInt16(high) << 8)) == companyIdentifier else { return false }

    let payload = data.dropFirst(2)
    guard payload.count >= prefix.count else { return false }
    return zip(zip(payload, prefix), mask).allSatisfy { pair, mask in
        (pair.0 & mask) == (pair.1 & mask)
    }
}
