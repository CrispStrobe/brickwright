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

int clamp(int value, int upper) {
    return value < 0 ? 0 : value > upper ? upper : value;
}

int logicalWord(const uint8_t *bytes) {
    return int16_t(uint16_t(bytes[0]) | (uint16_t(bytes[1]) << 8));
}

int absolute(int value) { return value < 0 ? -value : value; }

void line(int x, int y, int endX, int endY, uint16_t color) {
    if (y == endY || x == endX) {
        fill(min(x, endX), min(y, endY), max(x, endX), max(y, endY), color);
        return;
    }
    int dx = absolute(endX - x);
    int dy = -absolute(endY - y);
    const int stepX = endX > x ? 1 : -1;
    const int stepY = endY > y ? 1 : -1;
    int error = dx + dy;
    for (;;) {
        fill(x, y, x, y, color);
        if (x == endX && y == endY) break;
        int doubled = 2 * error;
        if (doubled >= dy) { error += dy; x += stepX; }
        if (doubled <= dx) { error += dx; y += stepY; }
    }
}

constexpr uint16_t palette[] = {0, 0xf800, 0x07e0, 0xffe0, 0x001f, 0xf81f, 0x07ff, 0xffff};
constexpr uint8_t lengths[] = {0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 1, 2, 5, 0, 0, 1, 9, 8, 5, 0, 0, 4, 4, 0, 2};

bool ready;
uint8_t opcode, remaining, offset, mode;
uint8_t data[9];
int logicalX, logicalY;
uint16_t ink = 0xffff;

void clearDisplay() {
    if (ready) fill(0, 0, width - 1, height - 1, 0);
    else {
        initialise();
        ready = true;
    }
}

void plot() {
    const unsigned kind = data[0];
    if (kind != 4 && kind != 5 && kind != 65 && kind != 69 && kind != 97 && kind != 101) return;
    if (kind != 4 && !ready) clearDisplay();
    const int nextX = clamp(logicalWord(data + 1) + ((kind & 4) ? 0 : logicalX), 1279);
    const int nextY = clamp(logicalWord(data + 3) + ((kind & 4) ? 0 : logicalY), 1023);
    const int x = logicalX * width / 1280;
    const int y = height - 1 - logicalY * height / 1024;
    const int endX = nextX * width / 1280;
    const int endY = height - 1 - nextY * height / 1024;
    if (kind == 5) line(x, y, endX, endY, ink);
    if (kind == 65 || kind == 69) fill(endX, endY, endX, endY, ink);
    if (kind == 97 || kind == 101)
        fill(min(x, endX), min(y, endY), max(x, endX), max(y, endY), ink);
    logicalX = nextX;
    logicalY = nextY;
}

void dispatch() {
    switch (opcode) {
    case 16:
        clearDisplay();
        break;
    case 18:
        if (data[0] == 0 && data[1] < 128) {
            unsigned color = data[1] & 7;
            if (mode == 1) color = (color & 3) == 1 ? 5 : (color & 3) == 2 ? 2 : (color & 3) == 3 ? 7 : 0;
            ink = palette[color];
        }
        break;
    case 22:
        mode = data[0];
        logicalX = logicalY = 0;
        ink = 0xffff;
        clearDisplay();
        break;
    case 25:
        plot();
        break;
    }
}
} // namespace

extern "C" void bw_pybadge_tft_vdu(uint8_t byte) {
    if (remaining) {
        data[offset++] = byte;
        if (--remaining == 0) dispatch();
        return;
    }
    if (byte >= sizeof lengths) return;
    opcode = byte;
    offset = 0;
    remaining = lengths[byte];
    if (!remaining) dispatch();
}
