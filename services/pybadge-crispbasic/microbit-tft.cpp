// SPDX-License-Identifier: BSD-3-Clause
#include <Arduino.h>
#include <nrf.h>
#include <string.h>

extern "C" void crispbasic_sdk_delay(unsigned long ms);

namespace {
constexpr int width = 128;
constexpr int height = 160;
#include "microbit-tft-pins.h"
alignas(4) uint8_t transmit[128];
#ifdef BW_MICROBIT_TFT_GPIO_SPI
bool hasDrawing;
#endif

#ifdef BW_MICROBIT_TFT_GPIO_SPI
// The wired bench consumes GPIO edges. Keep the two transports separate so
// the built-in Controller display can still use the native EasyDMA model.
void transfer(size_t count) {
    const uint32_t clockMask = 1u << g_ADigitalPinMap[clockPin];
    const uint32_t mosiMask = 1u << g_ADigitalPinMap[mosiPin];
    for (size_t i = 0; i < count; ++i) {
        for (unsigned bit = 0x80; bit; bit >>= 1) {
            if (transmit[i] & bit) NRF_P0->OUTSET = mosiMask;
            else NRF_P0->OUTCLR = mosiMask;
            __NOP(); __NOP(); __NOP(); __NOP();
            NRF_P0->OUTSET = clockMask;
            __NOP(); __NOP(); __NOP(); __NOP();
            NRF_P0->OUTCLR = clockMask;
        }
    }
}
#else
void transfer(size_t count) {
    NRF_SPIM2->TXD.PTR = reinterpret_cast<uint32_t>(transmit);
    NRF_SPIM2->TXD.MAXCNT = count;
    NRF_SPIM2->EVENTS_END = 0;
    NRF_SPIM2->TASKS_START = 1;
    while (!NRF_SPIM2->EVENTS_END) {}
}
#endif

void command(uint8_t opcode, const uint8_t *bytes = nullptr, size_t count = 0) {
    digitalWrite(selectPin, LOW);
    digitalWrite(dataPin, LOW);
    transmit[0] = opcode;
    transfer(1);
    if (count) {
        digitalWrite(dataPin, HIGH);
        memcpy(transmit, bytes, count);
        transfer(count);
    }
    digitalWrite(selectPin, HIGH);
}

void fill(int left, int top, int right, int bottom, uint16_t color) {
#ifdef BW_MICROBIT_TFT_GPIO_SPI
    // The circuit module starts with black GRAM after reset. Avoid sending
    // thousands of identical black pixels through the electrical solver.
    if (!color && !hasDrawing) return;
    if (color) hasDrawing = true;
    else if (left == 0 && top == 0 && right == width - 1 && bottom == height - 1) hasDrawing = false;
#endif
    const uint8_t columns[] = {0, uint8_t(left), 0, uint8_t(right)};
    const uint8_t rows[] = {0, uint8_t(top + 2), 0, uint8_t(bottom + 2)};
    command(0x2a, columns, sizeof columns);
    command(0x2b, rows, sizeof rows);
    digitalWrite(selectPin, LOW);
    digitalWrite(dataPin, LOW);
    transmit[0] = 0x2c;
    transfer(1);
    digitalWrite(dataPin, HIGH);
    for (size_t i = 0; i < sizeof transmit; i += 2) {
        transmit[i] = uint8_t(color >> 8);
        transmit[i + 1] = uint8_t(color);
    }
    size_t bytes = 2 * (right - left + 1) * (bottom - top + 1);
    while (bytes) {
        const size_t count = min(bytes, sizeof transmit);
        transfer(count);
        bytes -= count;
    }
    digitalWrite(selectPin, HIGH);
}

void initialise() {
    pinMode(selectPin, OUTPUT);
    digitalWrite(selectPin, HIGH);
    pinMode(dataPin, OUTPUT);
#ifdef BW_MICROBIT_TFT_GPIO_SPI
    pinMode(clockPin, OUTPUT);
    pinMode(mosiPin, OUTPUT);
    // Drive the bus to a defined idle state while CS is high and before the
    // reset delay. In the wired bridge the original latch may match an input
    // sample, so an explicit transition also establishes the output level.
    const unsigned busPins[] = {dataPin, clockPin, mosiPin};
    for (const unsigned pin : busPins) {
        digitalWrite(pin, HIGH);
        digitalWrite(pin, LOW);
    }
#endif
    pinMode(resetPin, OUTPUT);
    digitalWrite(resetPin, LOW);
    crispbasic_sdk_delay(2);
    digitalWrite(resetPin, HIGH);
    crispbasic_sdk_delay(10);

#ifndef BW_MICROBIT_TFT_GPIO_SPI
    // Keep the internal sensor bus on its own shared serial instance.
    // P13 and P15 are the SDK's SCK and MOSI edge pads.
    NRF_SPIM2->PSEL.SCK = g_ADigitalPinMap[PIN_SPI_SCK];
    NRF_SPIM2->PSEL.MOSI = g_ADigitalPinMap[PIN_SPI_MOSI];
    NRF_SPIM2->PSEL.MISO = 0xffffffffu;
    NRF_SPIM2->FREQUENCY = SPIM_FREQUENCY_FREQUENCY_M8;
    NRF_SPIM2->ENABLE = SPIM_ENABLE_ENABLE_Enabled;
#endif

    command(0x11);
    const uint8_t rgb565 = 5;
    command(0x3a, &rgb565, 1);
    const uint8_t orientation = 0;
    command(0x36, &orientation, 1);
    uint8_t lookup[128];
    for (unsigned i = 0; i < 32; ++i) lookup[i] = lookup[96 + i] = (i << 1) | (i >> 4);
    for (unsigned i = 0; i < 64; ++i) lookup[32 + i] = i;
    command(0x2d, lookup, sizeof lookup);
    command(0x29);
#ifndef BW_MICROBIT_TFT_GPIO_SPI
    fill(0, 0, width - 1, height - 1, 0);
#endif
}

#include "st7735-basic-vdu.h"
} // namespace

extern "C" void bw_microbit_tft_vdu(uint8_t byte) { receiveVdu(byte); }
