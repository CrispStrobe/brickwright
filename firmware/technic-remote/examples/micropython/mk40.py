"""Direct MK 4.0 BLE advertisement for ESP32 or Pico W MicroPython."""

def reverse(value, bits):
    result = 0
    for _ in range(bits):
        result = (result << 1) | (value & 1)
        value >>= 1
    return result


def whiten(data, start, state):
    for index in range(start, len(data)):
        for bit in range(8):
            output = state & 1
            data[index] ^= output << bit
            feedback = ((state >> 3) ^ state) & 1
            state = ((state >> 1) & ~4) | (output << 6) | (feedback << 2)


def packet(transmitter, outputs=(0, 0, 0, 0), bind=False):
    if not 1 <= transmitter <= 65535 or len(outputs) != 4:
        raise ValueError("use a nonzero 16-bit transmitter and four outputs")
    if any(not isinstance(value, int) or abs(value) > 7 for value in outputs):
        raise ValueError("outputs must be integers from -7 to 7")
    tx = (transmitter & 255, transmitter >> 8)
    if bind:
        telegram = bytes((0xAD,) + tx + (0x80, 0x80, 0x80, 0x4F, 0x52))
    else:
        nibbles = [p if p > 0 else 8 - p for p in outputs]
        telegram = bytes((0x7D,) + tx + (nibbles[0] * 16 + nibbles[1],
                         nibbles[2] * 16 + nibbles[3], 0x88, 0x88, 0x88, 0x88, 0x82))
    seed = (0xC5, 0xC4, 0xC3, 0xC2, 0xC1)
    crc = 65535
    for byte in seed + tuple(reverse(value, 8) for value in telegram):
        crc ^= byte << 8
        for _ in range(8):
            crc = ((crc << 1) ^ (0x1021 if crc & 32768 else 0)) & 65535
    crc = reverse(crc, 16) ^ 65535
    offset = 15
    raw = bytearray(offset)
    for byte in (0x71, 0x0F, 0x55) + seed:
        raw.append(reverse(byte, 8))
    raw.extend(telegram)
    raw.extend((crc & 255, crc >> 8))
    whiten(raw, offset + 3, 0x7F)
    whiten(raw, 0, 0x65)
    encoded = raw[offset:]
    for pad in range(len(encoded) + 1, 25):
        encoded.append(pad)
    return bytes((2, 1, 6, 27, 255, 0xF0, 0xFF)) + encoded


def demo():
    import bluetooth
    import machine
    import time

    radio = bluetooth.BLE()
    radio.active(True)
    ident = machine.unique_id()
    transmitter = ((ident[-2] << 8) | ident[-1]) or 1
    def advertise(payload):
        radio.gap_advertise(None)
        radio.gap_advertise(20000, payload, connectable=False)

    try:
        advertise(packet(transmitter, bind=True))
        time.sleep_ms(1000)
        advertise(packet(transmitter, (3, 0, 0, 0)))
        time.sleep_ms(500)
    finally:
        try:
            advertise(packet(transmitter))
            time.sleep_ms(400)
        finally:
            radio.gap_advertise(None)


if __name__ == "__main__":
    demo()
