// SPDX-License-Identifier: BSD-3-Clause
#pragma once

// Included by each board transport inside its private namespace.
// The transport supplies the logical panel dimensions and pixel writes.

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
void receiveVdu(uint8_t byte) {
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
