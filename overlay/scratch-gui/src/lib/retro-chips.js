// SPDX-License-Identifier: BSD-3-Clause
// Real 8-bit machines on the floooh/chips WebAssembly core (static/chips/,
// zlib): a Commodore 64 on open ROMs, an Amstrad CPC 6128 on open ROMs
// (Open CPC firmware + CrispBASIC CPC), and a CPC 6128 on ROMs the user
// supplies. A session boots the machine, types the editor's BASIC
// listing in through the machine's own keyboard path, runs it and streams
// RGBA frames to the Code tab. No Commodore or Amstrad code ships here.

const C64 = 2;
const CPC6128 = 1;
const FRAME_US = 20000;          // one PAL frame
const BOOT_FRAMES = 150;         // both machines reach READY well within 3 s
const MAX_LINE = 64;             // the CPC edit-line helper copies at most 64 chars

// Messages a session can raise to the Code tab. Errors carry `code` so the
// caller can show the German text from the same table.
export const RETRO_MESSAGES = Object.freeze({
    en: {
        romSize: name => `The CPC ${name} ROM must be exactly 16 KiB.`,
        noStart: 'The machine did not start.',
        typingTimeout: 'Typing the program into the C64 timed out.',
        cpcTypingTimeout: 'Typing the program into the CPC timed out.',
        lineNumber: line => `Every line needs a line number: "${line}"`,
        cpcLine: (max, line) => `CPC lines are limited to ${max} characters here: "${line}…"`,
        basicLine: line => `BASIC lines are limited to 238 characters: "${line}…"`,
        c64Line: line => `C64 BASIC lines are limited to 80 characters: "${line}…"`
    },
    de: {
        romSize: name => `Das CPC-${name}-ROM muss genau 16 KiB groß sein.`,
        noStart: 'Die Maschine ist nicht gestartet.',
        typingTimeout: 'Das Eintippen des Programms in den C64 hat zu lange gedauert.',
        cpcTypingTimeout: 'Das Eintippen des Programms in den CPC hat zu lange gedauert.',
        lineNumber: line => `Jede Zeile braucht eine Zeilennummer: "${line}"`,
        cpcLine: (max, line) => `CPC-Zeilen sind hier auf ${max} Zeichen begrenzt: "${line}…"`,
        basicLine: line => `BASIC-Zeilen sind auf 238 Zeichen begrenzt: "${line}…"`,
        c64Line: line => `C64-BASIC-Zeilen sind auf 80 Zeichen begrenzt: "${line}…"`
    }
});
const retroError = (code, ...args) => {
    const text = RETRO_MESSAGES.en[code];
    return Object.assign(new Error(typeof text === 'function' ? text(...args) : text), {code, args});
};
/** The message of a retro-chips error in the given locale ('de' or English). */
export const retroErrorMessage = (error, locale) => {
    const text = (locale === 'de' ? RETRO_MESSAGES.de : RETRO_MESSAGES.en)[error?.code];
    if (!text) return error?.message || String(error);
    return typeof text === 'function' ? text(...(error.args || [])) : text;
};

export const RETRO_PROFILES = Object.freeze({
    'c64-basic': {machine: 'c64', label: 'Commodore 64 BASIC (open ROMs)',
        labelDe: 'Commodore-64-BASIC (offene ROMs)'},
    'crispbasic-cpc': {machine: 'cpc6128', open: true, label: 'CrispBASIC CPC (open ROMs)',
        labelDe: 'CrispBASIC CPC (offene ROMs)'},
    'cpc6128-basic': {machine: 'cpc6128', label: 'Amstrad CPC 6128 BASIC (your ROMs)',
        labelDe: 'Amstrad-CPC-6128-BASIC (eigene ROMs)'}
});

export const isRetroProfile = id => Object.prototype.hasOwnProperty.call(RETRO_PROFILES, id);

let corePromise = null;
export function loadChipsCore (baseURI = globalThis.document?.baseURI) {
    if (!corePromise) {
        const url = new URL('static/chips/bw-chips.mjs', baseURI).href;
        corePromise = import(/* webpackIgnore: true */ url)
            .then(({default: create}) => create({locateFile: file => new URL(`static/chips/${file}`, baseURI).href}))
            .catch(error => {
                corePromise = null;
                throw error;
            });
    }
    return corePromise;
}

async function fetchBytes (path, baseURI) {
    const response = await fetch(new URL(path, baseURI));
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    return new Uint8Array(await response.arrayBuffer());
}

/** The open C64 set: Pascual's BASIC and KERNAL (MIT) plus our character ROM. */
export async function loadOpenC64Roms (baseURI = globalThis.document?.baseURI) {
    const [kernal, basic, chars] = await Promise.all(['kernal.bin', 'basic.bin', 'chargen.bin']
        .map(file => fetchBytes(`static/c64-open/${file}`, baseURI)));
    return {kernal, basic, chars};
}

/**
 * The open CPC set: Open CPC firmware as the lower ROM and CrispBASIC CPC
 * (BBCZ80 interpreter + CPC layer) as the BASIC ROM. chips maps every empty
 * upper slot to its BASIC ROM, so CrispBASIC answers in slot 0.
 */
export async function loadOpenCpcRoms (baseURI = globalThis.document?.baseURI) {
    const [os, basic] = await Promise.all(['cpc-firmware.rom', 'crispbasic-cpc.rom']
        .map(file => fetchBytes(`static/cpc-open/${file}`, baseURI)));
    return {os, basic, amsdos: null};
}

const CPC_ROM_KEY = 'bw-cpc6128-roms-v1';
const toBase64 = bytes => btoa(String.fromCharCode(...bytes));
const fromBase64 = text => Uint8Array.from(atob(text), ch => ch.charCodeAt(0));

/** CPC ROMs the user loaded earlier in this browser, or null. */
export function storedCpcRoms (storage = globalThis.localStorage) {
    try {
        const saved = JSON.parse(storage?.getItem(CPC_ROM_KEY) || 'null');
        if (!saved?.os || !saved?.basic) return null;
        return {os: fromBase64(saved.os), basic: fromBase64(saved.basic), amsdos: saved.amsdos ? fromBase64(saved.amsdos) : null};
    } catch {
        return null;
    }
}

export function storeCpcRoms (roms, storage = globalThis.localStorage) {
    validateCpcRoms(roms);
    storage?.setItem(CPC_ROM_KEY, JSON.stringify({os: toBase64(roms.os), basic: toBase64(roms.basic),
        ...(roms.amsdos && {amsdos: toBase64(roms.amsdos)})}));
}

export function forgetCpcRoms (storage = globalThis.localStorage) {
    storage?.removeItem(CPC_ROM_KEY);
}

export function validateCpcRoms ({os, basic, amsdos}) {
    for (const [name, rom] of [['OS', os], ['BASIC', basic], ['AMSDOS', amsdos]]) {
        if (name === 'AMSDOS' && !rom) continue;
        if (!(rom instanceof Uint8Array) || rom.length !== 16384) {
            throw retroError('romSize', name);
        }
    }
}

// Keyboard: chips takes ASCII-style key codes. Printable characters pass
// through unchanged (case selects shift on both machines).
const SPECIAL_KEYS = {
    Enter: 0x0D, Backspace: 0x01, Delete: 0x01, ArrowLeft: 0x08, ArrowRight: 0x09,
    ArrowDown: 0x0A, ArrowUp: 0x0B, Home: 0x0C, Escape: 0x03
};
export function chipsKeyCode (key, machine = 'cpc6128') {
    if (SPECIAL_KEYS[key] !== undefined) return SPECIAL_KEYS[key];
    if (key.length !== 1 || key.charCodeAt(0) < 0x20 || key.charCodeAt(0) >= 0x7F) return null;
    // chips' C64 key map has the unshifted letter keys as upper-case ASCII
    // and their shifted (PETSCII graphics) as lower case: swap so typing
    // "print" gives the BASIC keyword, not graphics.
    if (machine === 'c64' && /[a-z]/i.test(key)) {
        return (key === key.toLowerCase() ? key.toUpperCase() : key.toLowerCase()).charCodeAt(0);
    }
    return key.charCodeAt(0);
}

// A key must be down while the machine scans its keyboard (once per frame);
// a quick press can otherwise go down and up between two emulated frames.
const KEY_HOLD_FRAMES = 2;

/** BASIC source lines, normalised for typing into the machine. */
export function basicLines (source, machine, {keyboard = false} = {}) {
    const lines = String(source || '').replace(/\r\n?/g, '\n').split('\n')
        .map(line => line.replace(/\s+$/, ''))
        .filter(line => line.trim());
    for (const line of lines) {
        if (!/^\s*\d+/.test(line)) throw retroError('lineNumber', line.slice(0, 40));
        if (machine === 'cpc6128' && !keyboard && line.length > MAX_LINE) {
            throw retroError('cpcLine', MAX_LINE, line.slice(0, 40));
        }
        if (keyboard && line.length > 238) {
            throw retroError('basicLine', line.slice(0, 40));
        }
        if (machine === 'c64' && line.length > 80) {
            throw retroError('c64Line', line.slice(0, 40));
        }
    }
    // The C64 screen editor reads unshifted letters as BASIC keywords and names.
    return machine === 'c64' ? lines.map(line => line.toUpperCase()) : lines;
}

/**
 * Boot a machine, type the program in, RUN it and stream frames.
 * Returns {stop, keyDown, keyUp, promise}.
 */
export async function createRetroSession ({profile, source, roms, onFrame, onStatus = () => {},
    core: coreModule, now = () => performance.now(), schedule = fn => setInterval(fn, FRAME_US / 1000),
    unschedule = clearInterval}) {
    const spec = RETRO_PROFILES[profile];
    if (!spec) throw new Error(`Unknown machine profile ${profile}`);
    const lines = basicLines(source, spec.machine, {keyboard: Boolean(spec.open)});
    const M = coreModule || await loadChipsCore();
    const copy = bytes => {
        if (!bytes || !bytes.length) return [0, 0];
        const ptr = M._malloc(bytes.length);
        M.HEAPU8.set(bytes, ptr);
        return [ptr, bytes.length];
    };
    const c64 = spec.machine === 'c64';
    const parts = c64 ? [roms.kernal, roms.basic, roms.chars] : [roms.os, roms.basic, roms.amsdos];
    const ptrs = parts.map(copy);
    const handle = M._bw_create(c64 ? C64 : CPC6128, ...ptrs.flat(), 44100);
    for (const [ptr] of ptrs) if (ptr) M._free(ptr);
    if (!handle) { const detail = M.UTF8ToString(M._bw_last_error()); throw detail ? new Error(detail) : retroError('noStart'); }

    let stopped = false;
    let timer = null;
    let frameNo = 0;
    const held = new Map();      // chips key code -> frame it went down
    const releases = new Set();  // key codes waiting for their hold to end
    let finish;
    const promise = new Promise(resolve => { finish = resolve; });
    const frame = () => {
        const ptr = M._bw_rgba(handle);
        const width = M._bw_screen_width(handle);
        const height = M._bw_screen_height(handle);
        onFrame?.({width, height, pixels: new Uint8ClampedArray(M.HEAPU8.slice(ptr, ptr + width * height * 4)),
            aspect: c64 ? width / height : width / (height * 2)});
    };
    const run = frames => {
        for (let i = 0; i < frames; i++) {
            M._bw_exec(handle, FRAME_US);
            frameNo++;
            for (const code of releases) {
                if (frameNo - held.get(code) >= KEY_HOLD_FRAMES) {
                    M._bw_key_up(handle, code);
                    held.delete(code);
                    releases.delete(code);
                }
            }
        }
        M._bw_audio_clear(handle);
    };
    const stop = reason => {
        if (stopped) return;
        stopped = true;
        if (timer !== null) unschedule(timer);
        M._bw_destroy(handle);
        finish(reason || 'stopped');
    };

    onStatus('boot');
    run(BOOT_FRAMES);
    frame();
    onStatus('typing');
    // Type the listing through the machine's own input path, faster than
    // real time, then RUN it.
    const typed = [...lines, 'RUN'];
    if (c64) {
        const bytes = [];
        for (const line of typed) {
            for (const ch of line) bytes.push(ch.charCodeAt(0) & 0x7F);
            bytes.push(0x0D);
        }
        let at = 0;
        const started = now();
        while (at < bytes.length && !stopped) {
            if (M._bw_mem_read(handle, 0xC6) === 0) {
                const chunk = bytes.slice(at, at + 10);
                chunk.forEach((value, i) => M._bw_mem_write(handle, 0x0277 + i, value));
                M._bw_mem_write(handle, 0xC6, chunk.length);
                at += chunk.length;
            }
            run(1);
            if (now() - started > 10000) throw retroError('typingTimeout');
        }
    } else if (spec.open) {
        // The open firmware reads the keyboard matrix, so type key by key;
        // it reports a key once it has stayed down across a 300 Hz tick.
        const started = now();
        for (const line of typed) {
            for (const code of [...[...line].map(ch => ch.charCodeAt(0)), 0x0D]) {
                if (stopped) break;
                M._bw_key_down(handle, code);
                run(2);
                M._bw_key_up(handle, code);
                run(1);
            }
            run(2);
            if (now() - started > 20000) throw retroError('cpcTypingTimeout');
        }
    } else {
        for (const line of typed) {
            const text = new TextEncoder().encode(`${line}\0`);
            const [ptr] = copy(text);
            M._bw_cpc_basic_command(handle, ptr);
            M._free(ptr);
            run(4);
        }
    }
    onStatus('running');
    frame();
    timer = schedule(() => {
        if (stopped) return;
        run(1);
        frame();
    });
    return {
        promise,
        stop: () => stop('stopped'),
        keyDown: key => {
            const code = chipsKeyCode(key, spec.machine);
            if (code === null || stopped) return;
            releases.delete(code);
            if (!held.has(code)) M._bw_key_down(handle, code);
            held.set(code, frameNo);
        },
        keyUp: key => {
            const code = chipsKeyCode(key, spec.machine);
            if (code !== null && held.has(code)) releases.add(code);
        },
        peek: address => M._bw_mem_read(handle, address),
        // CPC screen memory (&C000-&FFFF, RAM bank 3) as stored, also while an
        // upper ROM covers it for the CPU
        screen: address => M.HEAPU8[M._bw_ram_ptr(handle) + 3 * 0x4000 + (address - 0xC000)]
    };
}
