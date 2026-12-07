// SPDX-License-Identifier: BSD-3-Clause
// Independent inventory shared by source and real-browser qualification.
// Update deliberately when a canonical route is added or removed.
export const CANONICAL_COMPACT_TARGETS = Object.freeze([
    'cpm8080', 'cpmz80', 'msdos', 'unixv7', 'eater6502', 'kim1', 'stc89c52rc', 'bbct', 'bbctiny',
    'bbct6502', 'fuzix6303', 'bk10dx', 'ataritos', 'amigacpm', 'em44', 'em22', 'zx-spectrum-rom'
]);

export const CANONICAL_COMPILER_TARGETS = Object.freeze([
    'native', 'pico', 'arduino-uno', 'arduino-nano', 'arduino-mega', 'atmega168p',
    'wasm32-wasi', 'wasm32-brickwright', 'microbit-v2', 'esp8266', 'stm32', 'pybadge',
    'esp32', 'esp32-c3', 'esp32-s3', 'rp2040-sram', 'riscv32', 'lx386', 'lxthumb2', 'lxppc', 'lx68k',
    ...CANONICAL_COMPACT_TARGETS
]);
