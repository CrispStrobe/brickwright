// SPDX-License-Identifier: BSD-3-Clause
// Unexpanded Electron. See The Advanced User Guide for the Acorn Electron,
// ch. 14 (ULA), §15.4 (ROMs) and app. C (video). The CPU, MOS and language
// ROM execute separately. The host supplies keyboard input and files at MOS
// entry points. No expansion, tape waveform, RAM contention or raster effects.
import {NMOS6502} from 'bw-board/nmos6502.js';

const RAM_END = 0x8000;
const FIELD = 40000; // Nominal 2 MHz, 50 fields per second.
const CLOCK = 8;
const DISPLAY = 4;

// Slots in the four even/odd ULA register pairs for each logical colour.
const slots = {
    1: [0, 2],
    2: [0, 1, 2, 3],
    4: [0, 12, 1, 13, 4, 8, 5, 9, 2, 14, 3, 15, 6, 10, 7, 11]
};

// One byte runs across 8, 4 or 2 pixels. High colour bits occupy the
// high planes. Index a byte's pixels directly when drawing a whole frame.
const layout = (base, width, planes, text = false) => {
    const span = 8 / planes;
    const pixels = Uint8Array.from({length: 256 * span}, (_, index) => {
        const value = Math.floor(index / span);
        let colour = 0;
        for (let bit = 7 - (index % span); bit >= 0; bit -= span) {
            colour = (colour << 1) | ((value >> bit) & 1);
        }
        return colour;
    });
    return {base, width, span, pixels, slots: slots[planes], height: text ? 250 : 256, pitch: text ? 10 : 8};
};

const layouts = [
    layout(0x3000, 640, 1), layout(0x3000, 320, 2), layout(0x3000, 160, 4),
    layout(0x4000, 640, 1, true), layout(0x5800, 320, 1), layout(0x5800, 160, 2),
    layout(0x6000, 320, 1, true)
];

const screen = (ram, mode, origin, registers) => {
    const {base, width, height, pitch, span, pixels, slots: colours} = layouts[mode];
    const data = new Uint8ClampedArray(width * height * 4);
    const rgba = new Uint32Array(data.buffer);
    // Use the host byte order for both the palette and the destination.
    const palette = new Uint8ClampedArray(colours.length * 4);
    const lookup = new Uint32Array(palette.buffer);
    colours.forEach((slot, logical) => {
        const reg = 8 + (2 * (slot >> 2));
        const bit = slot & 3;
        const even = ~registers[reg];
        const odd = ~registers[reg + 1];
        const green = bit < 2 ? odd >> 4 : even;
        palette[4 * logical] = (odd >> bit) & 1 ? 255 : 0;
        palette[(4 * logical) + 1] = (green >> bit) & 1 ? 255 : 0;
        palette[(4 * logical) + 2] = (even >> (bit + 4)) & 1 ? 255 : 0;
        palette[(4 * logical) + 3] = 255;
    });
    let address = Math.max(origin, base);
    for (let y = 0; y < height; y += pitch) {
        if (pitch === 10) rgba.fill(lookup[0], (y + 8) * width, (y + 10) * width);
        for (let x = 0; x < width; x += span) {
            // Consecutive screen bytes run downwards within a character.
            for (let line = 0; line < 8; line++) {
                const start = ram[address++] * span;
                const offset = ((y + line) * width) + x;
                for (let i = 0; i < span; i++) rgba[offset + i] = lookup[pixels[start + i]];
            }
            if (address === RAM_END) address = base;
        }
    }
    return {width, height, data};
};

export const createElectronMachine = ({os, basic}) => {
    for (const rom of [os, basic]) {
        if (!(rom instanceof Uint8Array) || rom.length !== 0x4000) {
            throw new TypeError('Expected two 16 KiB Electron ROMs');
        }
    }
    const ram = new Uint8Array(RAM_END);
    const ula = new Uint8Array(16);
    let page = 10;
    let pending = 2; // Power-on flag clears on first status read.
    let mode = 0;
    let phase = 0;

    const irq = () => pending & ula[0] & (CLOCK | DISPLAY);
    const read = address => {
        if (address < RAM_END) return ram[address];
        if (address < 0xc000) {
            if (page === 10 || page === 11) return basic[address - RAM_END];
            if (page === 8 || page === 9) return 0; // keyboard, no keys held
            return 255;
        }
        if (address < 0xfc00 || address >= 0xff00) return os[address - 0xc000];
        if ((address & 0xff0f) !== 0xfe00) return 255;
        const status = pending | (irq() ? 1 : 0);
        pending &= ~2;
        return status;
    };
    const write = (address, value) => {
        if (address < RAM_END) {
            ram[address] = value;
        } else if ((address & 0xff00) === 0xfe00) {
            const reg = address & 15;
            if (reg === 7 && (value & 0x38) === 0x38) throw Error('Electron video mode 7 is unavailable');
            ula[reg] = value;
            if (reg === 5) {
                pending &= ~((value & 0x30) >> 2);
                // Select an external page (12–15) before paging 0–7 in.
                if ((value & 8) || page < 8 || page > 11) page = value & 15;
            } else if (reg === 7) {
                mode = (value >> 3) & 7;
            }
        }
    };
    const cpu = new NMOS6502({read, write});

    // Two latched interrupts per field. The ROM handles both through its
    // own IRQ vector, advancing TIME and servicing sound and keyboard.
    const tick = cycles => {
        const end = phase + cycles;
        const bottom = layouts[mode].height * 128;
        if (end >= (phase < 12800 ? 12800 : FIELD + 12800)) pending |= CLOCK;
        if (end >= (phase < bottom ? bottom : FIELD + bottom)) pending |= DISPLAY;
        phase = end < FIELD ? end : end % FIELD;
    };
    // The host can dispatch a pending IRQ before observing a MOS call.
    // Otherwise RTI could make the same entry appear twice.
    const interrupt = () => {
        if (!irq() || !cpu.irq()) return false;
        tick(7);
        return true;
    };
    const step = () => {
        if (interrupt()) return 7;
        const cycles = cpu.step();
        tick(cycles);
        return cycles;
    };
    const advance = cycles => {
        if (!Number.isSafeInteger(cycles) || cycles < 0 || !Number.isSafeInteger(cpu.cycles + cycles)) {
            throw new RangeError('Expected a non-negative cycle count');
        }
        cpu.cycles += cycles;
        tick(cycles);
    };
    const render = () => {
        const origin = ((ula[3] & 63) << 9) | ((ula[2] & 224) << 1);
        return screen(ram, mode, origin, ula);
    };
    cpu.reset();
    tick(cpu.cycles);
    return {
        cpu,
        ram,
        read,
        write,
        step,
        interrupt,
        advance,
        render,
        get mode () {
            return mode;
        }
    };
};
