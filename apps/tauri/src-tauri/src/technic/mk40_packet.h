#pragma once

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <string.h>

// The MK 4.0 telegram and whitening parameters are documented by MouldKingino.
// Apple puts the packet in a list of 16-bit UUIDs at a different RF offset
// from Android and ESP32. See BrickController2's iOS MKPlatformService.
enum { MK40_AD_BYTES = 26 };

static inline uint16_t mk40_reverse(uint16_t value, unsigned bits) {
    uint16_t result = 0;
    for (unsigned index = 0; index < bits; ++index) {
        result = (uint16_t)((result << 1) | (value & 1));
        value >>= 1;
    }
    return result;
}

static inline uint16_t mk40_crc_byte(uint16_t crc, uint8_t value) {
    crc ^= (uint16_t)(value << 8);
    for (unsigned bit = 0; bit < 8; ++bit) {
        const uint16_t polynomial = (crc & 0x8000) ? 0x1021 : 0;
        crc = (uint16_t)((crc << 1) ^ polynomial);
    }
    return crc;
}

static inline void mk40_whiten(uint8_t *bytes, size_t count, uint8_t state) {
    for (size_t index = 0; index < count; ++index) {
        for (unsigned bit = 0; bit < 8; ++bit) {
            const uint8_t output = (uint8_t)(state & 1);
            bytes[index] ^= (uint8_t)(output << bit);
            const uint8_t feedback = (uint8_t)(((state >> 3) ^ state) & 1);
            state = (uint8_t)(((state >> 1) & ~4u) | (output << 6) | (feedback << 2));
        }
    }
}

static inline uint8_t mk40_motor_nibble(int8_t power) {
    if (power < -7 || power > 7) return 8;
    return (uint8_t)(power > 0 ? power : 8 - power);
}

static inline void mk40_ios_packet(bool bind, uint16_t transmitter, const int8_t power[4],
                                    uint8_t advertisement[MK40_AD_BYTES]) {
    const uint8_t header[] = {0x71, 0x0F, 0x55};
    const uint8_t reversed_seed[] = {0xC5, 0xC4, 0xC3, 0xC2, 0xC1};
    uint8_t telegram[] = {0x7D, (uint8_t)transmitter, (uint8_t)(transmitter >> 8),
                          0x88, 0x88, 0x88, 0x88, 0x88, 0x88, 0x82};
    size_t telegram_size = sizeof(telegram);
    if (bind) {
        telegram[0] = 0xAD;
        telegram[3] = telegram[4] = telegram[5] = 0x80;
        telegram[6] = 0x4F;
        telegram[7] = 0x52;
        telegram_size = 8;
    } else {
        for (size_t pair = 0; pair < 2; ++pair) {
            telegram[3 + pair] = (uint8_t)((mk40_motor_nibble(power[2 * pair]) << 4) |
                                          mk40_motor_nibble(power[2 * pair + 1]));
        }
    }

    enum { header_offset = 13, seed_offset = header_offset + 3, data_offset = seed_offset + 5 };
    uint8_t packet[data_offset + sizeof(telegram) + 2] = {0};
    for (size_t i = 0; i < sizeof(header); ++i) {
        packet[header_offset + i] = (uint8_t)mk40_reverse(header[i], 8);
    }
    uint16_t crc = 0xFFFF;
    for (size_t i = 0; i < sizeof(reversed_seed); ++i) {
        packet[seed_offset + i] = (uint8_t)mk40_reverse(reversed_seed[i], 8);
        crc = mk40_crc_byte(crc, reversed_seed[i]);
    }
    for (size_t i = 0; i < telegram_size; ++i) {
        crc = mk40_crc_byte(crc, (uint8_t)mk40_reverse(telegram[i], 8));
        packet[data_offset + i] = telegram[i];
    }
    crc = (uint16_t)(mk40_reverse(crc, 16) ^ 0xFFFF);
    const size_t checksum_offset = data_offset + telegram_size;
    packet[checksum_offset] = (uint8_t)crc;
    packet[checksum_offset + 1] = (uint8_t)(crc >> 8);
    const size_t packet_size = checksum_offset + 2;

    mk40_whiten(packet + seed_offset, packet_size - seed_offset, (1 << 6) | 0x3F);
    mk40_whiten(packet, packet_size, (1 << 6) | 0x25);
    const size_t payload_size = packet_size - header_offset;
    memcpy(advertisement, packet + header_offset, payload_size);
    for (size_t i = payload_size; i < MK40_AD_BYTES; ++i) {
        advertisement[i] = (uint8_t)(0x12 + i - payload_size);
    }
}
