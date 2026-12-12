// SPDX-License-Identifier: BSD-3-Clause
#include <nrf.h>
#include <stdint.h>

namespace {
// micro:bit V2 matrix net names from the board's nRF52833 pin map.
// Rows source current. Columns sink it. Column D is the only P1 pad.
constexpr uint32_t rows[] = {1u << 21, 1u << 22, 1u << 15, 1u << 24, 1u << 19};
constexpr uint32_t columns[] = {1u << 28, 1u << 11, 1u << 31, 0, 1u << 30};
constexpr uint32_t allRows = rows[0] | rows[1] | rows[2] | rows[3] | rows[4];
constexpr uint32_t allColumns = columns[0] | columns[1] | columns[2] | columns[4];
constexpr uint32_t columnD = 1u << 5;
constexpr uint32_t unitMicroseconds = 150;
volatile uint8_t brightness[5][5];
unsigned row;
unsigned plane;
bool active;

void blank() {
    NRF_P0->OUTCLR = allRows;
    NRF_P0->OUTSET = allColumns;
    NRF_P1->OUTSET = columnD;
}

void startMatrix() {
    if (active) return;
    active = true;
    row = 0;
    plane = 0;
    blank();
    NRF_P0->DIRSET = allRows | allColumns;
    NRF_P1->DIRSET = columnD;
    // A dedicated nRF52833 timer keeps the panel scanning during BASIC
    // delays, computation and serial input, alongside the SDK timebase.
    NRF_TIMER4->TASKS_STOP = 1;
    NRF_TIMER4->TASKS_CLEAR = 1;
    NRF_TIMER4->MODE = TIMER_MODE_MODE_Timer;
    NRF_TIMER4->BITMODE = TIMER_BITMODE_BITMODE_16Bit;
    NRF_TIMER4->PRESCALER = 4;
    NRF_TIMER4->CC[0] = unitMicroseconds;
    NRF_TIMER4->SHORTS = TIMER_SHORTS_COMPARE0_STOP_Msk;
    NRF_TIMER4->EVENTS_COMPARE[0] = 0;
    NRF_TIMER4->INTENSET = TIMER_INTENSET_COMPARE0_Msk;
    NVIC_ClearPendingIRQ(TIMER4_IRQn);
    NVIC_SetPriority(TIMER4_IRQn, (1u << __NVIC_PRIO_BITS) - 1);
    NVIC_EnableIRQ(TIMER4_IRQn);
    NRF_TIMER4->TASKS_START = 1;
}
}

// The four bit planes use binary-weighted dwell. Blanking rows before
// touching columns avoids showing pixels from a previous row or plane.
extern "C" void TIMER4_IRQHandler() {
    NRF_TIMER4->EVENTS_COMPARE[0] = 0;
    blank();
    const unsigned weight = 1u << plane;
    uint32_t lowColumns = 0;
    for (unsigned column = 0; column < 5; ++column) {
        if (brightness[row][column] & weight) lowColumns |= columns[column];
    }
    NRF_P0->OUTCLR = lowColumns;
    if (brightness[row][3] & weight) NRF_P1->OUTCLR = columnD;
    NRF_P0->OUTSET = rows[row];
    row++;
    if (row == 5) {
        row = 0;
        plane = (plane + 1) & 3u;
    }
    NRF_TIMER4->TASKS_CLEAR = 1;
    NRF_TIMER4->CC[0] = unitMicroseconds * weight;
    NRF_TIMER4->TASKS_START = 1;
}

extern "C" void crispbasic_microbit_matrix_plot(unsigned x, unsigned y, unsigned level) {
    brightness[y][x] = static_cast<uint8_t>(level);
    startMatrix();
}

extern "C" void crispbasic_microbit_matrix_clear() {
    if (!active) return;
    NVIC_DisableIRQ(TIMER4_IRQn);
    NRF_TIMER4->TASKS_STOP = 1;
    blank();
    active = false;
    for (auto &rowPixels : brightness) {
        for (auto &pixel : rowPixels) pixel = 0;
    }
}
