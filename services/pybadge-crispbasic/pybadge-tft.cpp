// SPDX-License-Identifier: BSD-3-Clause
#include <Arduino.h>

extern "C" void crispbasic_sdk_delay(unsigned long ms);

namespace {
constexpr int width = 128;
constexpr int height = 160;
constexpr uint8_t selectPin = 44;
constexpr uint8_t dataPin = 45;
constexpr uint8_t resetPin = 46;
constexpr uint8_t backlightPin = 47;

void send(uint8_t byte) {
    auto &spi = SERCOM4->SPI;
    while (!spi.INTFLAG.bit.DRE) {}
    spi.DATA.reg = byte;
    // A receive word marks completion on both SERCOM4 implementations.
    while (!spi.INTFLAG.bit.RXC) {}
    (void)spi.DATA.reg;
}

void command(uint8_t opcode, const uint8_t *bytes = nullptr, size_t count = 0) {
    digitalWrite(selectPin, LOW);
    digitalWrite(dataPin, LOW);
    send(opcode);
    digitalWrite(dataPin, HIGH);
    for (size_t i = 0; i < count; ++i) send(bytes[i]);
    digitalWrite(selectPin, HIGH);
}

void fill(int left, int top, int right, int bottom, uint16_t color) {
    const uint8_t columns[] = {0, uint8_t(left), 0, uint8_t(right)};
    const uint8_t rows[] = {0, uint8_t(top + 2), 0, uint8_t(bottom + 2)};
    command(0x2a, columns, sizeof columns);
    command(0x2b, rows, sizeof rows);
    digitalWrite(selectPin, LOW);
    digitalWrite(dataPin, LOW);
    send(0x2c);
    digitalWrite(dataPin, HIGH);
    for (int count = (right - left + 1) * (bottom - top + 1); count > 0; --count) {
        send(uint8_t(color >> 8));
        send(uint8_t(color));
    }
    digitalWrite(selectPin, HIGH);
}

void initialise() {
    MCLK->APBDMASK.reg |= MCLK_APBDMASK_SERCOM4;
    GCLK->PCHCTRL[SERCOM4_GCLK_ID_CORE].reg = GCLK_PCHCTRL_GEN(1) | GCLK_PCHCTRL_CHEN;
    // The board routes PB13/PB15 to SERCOM4 pads 1/3 via function C.
    auto &port = PORT->Group[1];
    port.PMUX[6].bit.PMUXO = 2;
    port.PMUX[7].bit.PMUXO = 2;
    port.PINCFG[13].reg = PORT_PINCFG_PMUXEN;
    port.PINCFG[15].reg = PORT_PINCFG_PMUXEN;
    auto &spi = SERCOM4->SPI;
    spi.CTRLA.reg = SERCOM_SPI_CTRLA_MODE(3) | SERCOM_SPI_CTRLA_DOPO(2);
    spi.CTRLB.reg = SERCOM_SPI_CTRLB_RXEN;
    while (spi.SYNCBUSY.bit.CTRLB) {}
    // Faster SPI keeps the simulator-only first frame responsive.
    spi.BAUD.reg = 2;
    spi.CTRLA.bit.ENABLE = 1;
    while (spi.SYNCBUSY.bit.ENABLE) {}

    pinMode(selectPin, OUTPUT);
    digitalWrite(selectPin, HIGH);
    pinMode(dataPin, OUTPUT);
    pinMode(resetPin, OUTPUT);
    pinMode(backlightPin, OUTPUT);
    digitalWrite(resetPin, LOW);
    crispbasic_sdk_delay(2);
    digitalWrite(resetPin, HIGH);
    crispbasic_sdk_delay(10);
    // The simulator applies Sleep Out synchronously. The physical SDK does
    // not use this driver and retains its own panel timings.
    command(0x11);
    const uint8_t rgb565 = 5;
    command(0x3a, &rgb565, 1);
    const uint8_t orientation = 0;
    command(0x36, &orientation, 1);
    // Expand 5/6/5-bit components into the ST7735R's RGB666 palette.
    uint8_t lookup[128];
    for (unsigned i = 0; i < 32; ++i) lookup[i] = lookup[96 + i] = (i << 1) | (i >> 4);
    for (unsigned i = 0; i < 64; ++i) lookup[32 + i] = i;
    command(0x2d, lookup, sizeof lookup);
    command(0x29); // Display on
    digitalWrite(backlightPin, HIGH);
    // Controller RAM is unknown at reset. Publish a complete frame before
    // drawing over it so the video decoder can present defined pixels.
    fill(0, 0, width - 1, height - 1, 0);
}

#include "st7735-basic-vdu.h"
} // namespace

extern "C" void bw_pybadge_tft_vdu(uint8_t byte) { receiveVdu(byte); }
