// SPDX-License-Identifier: BSD-3-Clause
// The standalone SDCC ROM starts at reset. Spectrum screen RAM is fixed at
// 0x4000 on both models and the crt0 initializes C data starting at 0x8000.
import {SPECTRUM_C_PROFILE} from './bw-asm/spectrum-assembly.js';

const ula = '__sfr __at (0xfe) ula;';
const attributes = '#define ATTR ((volatile unsigned char *)0x5800)';
const bitmap = '#define BITMAP ((volatile unsigned char *)0x4000)';
const stop = `    for (;;) {
        __asm halt __endasm;
    }`;

const lesson = (id, en, de, body, header = '', finish = stop) => ({
    id: `c-spectrum-${id}`, title: {en, de}, machines: ['zx48', 'zx128'],
    language: 'c', kind: 'simulator', routes: [SPECTRUM_C_PROFILE], runProfile: 'bw-run-c-spectrum',
    source: `${header ? `${header}\n\n` : ''}void main(void) {\n${body}\n${finish}\n}\n`
});

export default [
    lesson('border', 'Set the border to red', 'Den Rahmen rot färben', `    ula = 2;`, ula),
    lesson('paper', 'Fill the screen with blue paper', 'Den Bildschirm mit blauer Papierfarbe füllen', `    unsigned short cell;
    for (cell = 0; cell < 768; ++cell) {
        ATTR[cell] = 1 << 3; /* blue paper, black ink */
    }`, attributes),
    lesson('pinstripes', 'Draw alternating bitmap pixels', 'Abwechselnde Bildpunkte zeichnen', `    unsigned short offset;
    for (offset = 0; offset < 768; ++offset) ATTR[offset] = 0x47;
    for (offset = 0; offset < 6144; ++offset) BITMAP[offset] = 0xaa;`, `${attributes}\n${bitmap}`),
    lesson('scanlines', 'Draw green scanlines', 'Grüne Scanlines zeichnen', `    unsigned short offset;
    for (offset = 0; offset < 768; ++offset) ATTR[offset] = 0x44;
    /* Bitmap address bits 8 to 10 pick the scanline within a row of cells. */
    for (offset = 0; offset < 6144; ++offset) {
        BITMAP[offset] = (offset & 0x100) ? 0xff : 0;
    }`, `${attributes}\n${bitmap}`),
    lesson('checkerboard', 'Draw a red and yellow checkerboard', 'Ein rot-gelbes Schachbrett zeichnen', `    unsigned char row, column;
    for (row = 0; row < 24; ++row) {
        for (column = 0; column < 32; ++column) {
            ATTR[row * 32 + column] = ((row ^ column) & 1 ? 6 : 2) << 3;
        }
    }`, attributes),
    lesson('rainbow', 'Draw horizontal colour bands', 'Horizontale Farbstreifen zeichnen', `    unsigned char row, column;
    for (row = 0; row < 24; ++row) {
        unsigned char paper = (row / 3) << 3;
        for (column = 0; column < 32; ++column) {
            ATTR[row * 32 + column] = paper;
        }
    }`, attributes),
    lesson('glyph', 'Draw a letter from a byte array', 'Einen Buchstaben aus einer Bytefolge zeichnen', `    unsigned char line;
    ATTR[15] = 0x46; /* bright yellow ink */
    for (line = 0; line < 8; ++line) BITMAP[line * 256 + 15] = letter[line];`,
    `${attributes}\n${bitmap}\nstatic const unsigned char letter[] = {0x18, 0x24, 0x42, 0x42, 0x7e, 0x42, 0x42, 0};`),
    lesson('diagonal', 'Shift one pixel across eight rows', 'Einen Bildpunkt über acht Zeilen verschieben', `    unsigned char line;
    ATTR[8] = 0x45;
    for (line = 0; line < 8; ++line) BITMAP[line * 256 + 8] = 0x80 >> line;`, `${attributes}\n${bitmap}`),
    lesson('window', 'Fill two colour panels', 'Zwei Farbflächen füllen', `    unsigned char row, column;
    for (row = 5; row < 19; ++row) {
        for (column = 4; column < 28; ++column) {
            ATTR[row * 32 + column] = column < 16 ? 0x30 : 0x68;
        }
    }`, attributes),
    lesson('bright', 'Compare normal and bright red', 'Normales und helles Rot vergleichen', `    unsigned short cell;
    for (cell = 0; cell < 768; ++cell) ATTR[cell] = cell < 384 ? 0x10 : 0x50;`, attributes),
    lesson('bars', 'Draw vertical colour bars', 'Vertikale Farbbalken zeichnen', `    unsigned char row, column;
    for (row = 0; row < 24; ++row) {
        for (column = 0; column < 32; ++column) {
            ATTR[row * 32 + column] = (column / 4) << 3;
        }
    }`, attributes),
    lesson('keyboard', 'Change the border with the Z key', 'Die Rahmenfarbe mit der Taste Z ändern', `    /* The low byte selects the ULA, the high byte selects the Z row. */
    for (;;) {
        ula = (keyRow & 2) ? 1 : 6;
    }`, `${ula}\n__sfr __banked __at (0xfefe) keyRow;`, '')
];
