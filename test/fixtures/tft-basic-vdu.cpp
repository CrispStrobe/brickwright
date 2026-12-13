// SPDX-License-Identifier: BSD-3-Clause
#include <algorithm>
#include <cassert>
#include <cstdint>
#include <cstdio>
#include <cstdlib>

namespace {
constexpr int width = 128;
constexpr int height = 160;
uint16_t pixels[height][width];
using std::max;
using std::min;

void initialise() {
    // The production transports clear the panel during initialisation.
    for (auto &row : pixels) std::fill(row, row + width, 0);
}

void fill(int left, int top, int right, int bottom, uint16_t color) {
    assert(0 <= left && left <= right && right < width);
    assert(0 <= top && top <= bottom && bottom < height);
    for (int y = top; y <= bottom; ++y) {
        std::fill(pixels[y] + left, pixels[y] + right + 1, color);
    }
}

#include "../../services/pybadge-crispbasic/st7735-basic-vdu.h"

void dump() {
    for (const auto &row : pixels) {
        for (const uint16_t color : row) {
            std::putchar(color & 0xff);
            std::putchar(color >> 8);
        }
    }
}
} // namespace

#ifdef BW_COMPILED_BASIC
extern "C" {
int crispbasic_sdk_main();
void crispbasic_sdk_init() {}
void crispbasic_sdk_putchar(unsigned char byte) { receiveVdu(byte); }
int crispbasic_sdk_getchar() { return EOF; }
void crispbasic_sdk_mode(int, int, int) {}
void crispbasic_sdk_write(int, int) {}
int crispbasic_sdk_read(int) { return 0; }
unsigned long crispbasic_sdk_millis() { return 0; }
void crispbasic_sdk_delay(unsigned long) {}
void crispbasic_microbit_matrix_plot(unsigned, unsigned, unsigned) {}
void crispbasic_microbit_matrix_clear() {}
void crispbasic_sdk_exit(int status) { std::exit(status); }
}

int main() {
    std::atexit(dump);
    return crispbasic_sdk_main();
}
#else
int main() {
    for (int byte; (byte = std::getchar()) != EOF;) receiveVdu(uint8_t(byte));
    dump();
}
#endif
