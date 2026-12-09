// SPDX-License-Identifier: BSD-3-Clause
// C99 compilation is supplied by the independent crispbasic package. This
// adapter owns only editor target selection and existing C-route handoff.
import {hexImageBytes} from './bw-debug/arduino-sketch.js';
import {remoteToolchainsAllowed} from './distribution-policy.js';
import {ackRouteAvailable, ackRouteFor, ackUsesPackagedCompiler} from './bw-lang/ack.js';
import {isCompactTarget} from '../../../../packages/crisp-basic/src/compiler/compact-platforms.mjs';
import {localToolchainEnabled} from './sdcc-wasm/toolchain-source.js';
import {withBasicLineMarkers, STATEMENT_STRIDE} from './basic-source-lines.js';

const emModels = ['em44', 'em22'];
export const crispBasicEmTargets = Object.freeze(emModels.filter(isCompactTarget));
export const CRISPBASIC_RISCV_PROFILE = 'crispbasic-riscv32';
export const crispBasicSpectrumProfile = device => device === 'zx48' || device === 'zx128' ?
    `crispbasic-spectrum-rom:${device}` : null;
export const CRISPBASIC_SPECTRUM_TARGET = 'zx-spectrum-rom';
export const crispBasicSourceTargets = Object.freeze([
    {id: 'native', label: 'Native computer', devices: ['native']},
    {id: 'pico', label: 'Raspberry Pi Pico', devices: ['pico', 'pi_pico', 'rp2040']},
    {id: 'arduino-uno', label: 'Arduino Uno / ATmega328P', devices: ['arduino-uno', 'arduino_uno', 'atmega328p']},
    {id: 'arduino-nano', label: 'Arduino Nano', devices: ['arduino-nano']},
    {id: 'arduino-mega', label: 'Arduino Mega', devices: ['arduino-mega']},
    {id: 'atmega168p', label: 'ATmega168P', devices: ['atmega168p']},
    {id: 'riscv32', label: 'RISC-V console', devices: ['riscv32']},
    {id: 'esp8266', label: 'NodeMCU ESP8266', devices: ['esp8266']},
    {id: 'pybadge', label: 'Adafruit PyBadge', devices: ['pybadge']},
    {id: 'cpm8080', label: 'CP/M (8080)', devices: ['z80'], compact: true},
    ...crispBasicEmTargets.map(id => ({id, label: `ACK ${id.toUpperCase()} console`, devices: [], compact: true})),
    {id: 'cpmz80', label: 'CP/M (Z80)', devices: [], compact: true},
    {id: CRISPBASIC_SPECTRUM_TARGET, label: 'ZX Spectrum 48K / 128K', devices: ['zx48', 'zx128'], compact: true},
    {id: 'msdos', label: 'MS-DOS', devices: ['i8086', 'i80386'], compact: true},
    {id: 'eater6502', label: 'Ben Eater 6502', devices: ['eater6502'], compact: true},
    {id: 'kim1', label: 'Expanded KIM-1', devices: ['kim1'], compact: true},
    {id: 'stc89c52rc', label: 'STC89C52RC', devices: ['stc89c52rc'], compact: true},
    {id: 'calliope-mini-v1', label: 'Calliope mini 1.x', devices: ['calliopemini']},
    {id: 'microbit-v2', label: 'micro:bit V2', devices: ['microbit']},
    {id: 'stm32', label: 'STM32F103 Blue Pill', devices: ['stm32f103']},
    {id: 'esp32', label: 'ESP32 DevKit', devices: []},
    {id: 'esp32-c3', label: 'ESP32-C3 DevKitM-1', devices: []},
    {id: 'esp32-s3', label: 'ESP32-S3 DevKitC-1', devices: []},
    {id: 'rp2040-sram', label: 'RP2040 SRAM', devices: []},
    {id: 'wasm32-wasi', label: 'WASI console', devices: []},
    {id: 'wasm32-brickwright', label: 'WASI with Brickwright I/O', devices: []},
    {id: 'lx386', label: 'Linux x86', devices: []},
    {id: 'lxthumb2', label: 'Linux ARMv7-A Thumb-2', devices: []},
    {id: 'lxppc', label: 'Linux PowerPC', devices: []},
    {id: 'lx68k', label: 'Linux m68k', devices: []},
    {id: 'unixv7', label: 'PDP-11 UNIX V7', devices: [], compact: true},
    {id: 'bbct', label: 'BBC MOS / Tube 65C02', devices: [], compact: true},
    {id: 'bbctiny', label: 'BBC MOS / Tube compact', devices: [], compact: true},
    {id: 'bbct6502', label: 'BBC MOS / Tube NMOS 6502', devices: [], compact: true},
    {id: 'fuzix6303', label: 'FUZIX 6303', devices: [], compact: true},
    {id: 'bk10dx', label: 'BK DX-DOS', devices: [], compact: true},
    {id: 'ataritos', label: 'Atari TOS', devices: [], compact: true},
    {id: 'amigacpm', label: 'Amiga CP/M-68K', devices: [], compact: true}
]);
const targetIds = new Set(crispBasicSourceTargets.map(route => route.id));
export const crispBasicCpmAvailable = device => (!device || device === 'z80') && ackRouteAvailable('c', 'z80', 'cpm');
export const crispBasicEmAvailable = (device, target) => !device && crispBasicEmTargets.includes(target) &&
    ackRouteAvailable('c', null, target);
const nativeConsoleProfiles = Object.freeze({
    pc86: {sourceTarget: 'em22', label: 'PC/XT boot floppy'},
    msdos86: {sourceTarget: 'msdos', label: 'DOS 8086'}
});
export const crispBasicConsoleTargets = Object.freeze([...crispBasicEmTargets, ...Object.keys(nativeConsoleProfiles)]);
export const crispBasicConsoleLabel = target => nativeConsoleProfiles[target]?.label ?? target.toUpperCase();
export function crispBasicConsoleRoute (device, target) {
    if (device) return null;
    const profile = nativeConsoleProfiles[target];
    if (profile && isCompactTarget(profile.sourceTarget)) {
        const route = ackRouteFor('c', 'i8086', target);
        return route && ackUsesPackagedCompiler(route) ? {...route, sourceTarget: profile.sourceTarget} : null;
    }
    return crispBasicEmAvailable(device, target) ? ackRouteFor('c', null, target) : null;
}
export const isCrispBasicConsoleRunProfile = id => crispBasicConsoleTargets.some(
    target => id === `bw-basic-${target}-compiled-run`);

let avrEndpoint = null;
try { avrEndpoint = process.env.BW_CRISPBASIC_AVR_ENDPOINT || null; } catch { /* Unbundled browser. */ }
export const crispBasicAvrEndpoint = avrEndpoint;
/**
 * Compiled BASIC on the emulated STC89C52RC: CrispBASIC C89 built by the
 * user's opted-in local SDCC with the large memory model. The hosted service
 * does not offer that build, so the route exists only with the local toolchain.
 */
export const crispBasicStcAvailable = device => device === 'stc89c52rc' && remoteToolchainsAllowed() &&
    localToolchainEnabled();
export const crispBasicAvrAvailable = device => ['arduino-uno', 'atmega328p'].includes(device) &&
    Boolean(crispBasicAvrEndpoint && remoteToolchainsAllowed());

const marker = /^\/\* CrispBASIC C(?:89|99) target: ([a-z0-9-]+) \*\//;
const importCompiler = url => import(/* webpackIgnore: true */ url);

export function compiledBasicTarget (source) {
    const target = marker.exec(String(source))?.[1];
    return targetIds.has(target) ? target : null;
}

export function basicCompilerTarget (device) {
    if (!device) return 'native';
    const route = crispBasicSourceTargets.find(item => item.id === device || item.devices.includes(device));
    if (!route) throw new Error(`Compile BASIC has no platform adapter for '${device}'. Choose a supported target.`);
    return route.id;
}

const KEYBOARD_WORDS = new Set(['INKEY', 'INKEY$', 'GET', 'GET$']);
const SOUND_WORDS = new Set(['SOUND', 'ENVELOPE']);
// Where a refused BBC BASIC feature does run in the Code tab.
const FULL_RUNNERS = 'CrispBASIC · SDL (Controller) (graphics, keyboard and sound) or CrispBASIC (in app)';

/**
 * Turn a compiler refusal into the message the Code tab shows: which source
 * construct, why this target cannot run it, and which profile can. The error
 * keeps its code, filename, line and column, so the editor still highlights
 * the line; `explained` tells crispBasicDiagnostic not to prefix "file:line:col".
 */
export function explainCompileRefusal (error, {source = '', target, label} = {}) {
    // Compact targets refuse screen statements (MODE, GCOL …) as outside their
    // integer subset; that is the same text-console limit.
    const compactScreen = error?.code === 'target-profile' && /statement (vdu|graphics|sound)/.test(String(error.message));
    if (!error || !(compactScreen || ['unsupported-graphics-target', 'unsupported-chain'].includes(error.code))) return error;
    const name = label || crispBasicSourceTargets.find(route => route.id === target)?.label || target || 'This target';
    const text = String(source).replace(/\r\n?/g, '\n').split('\n')[error.line - 1] ?? '';
    const word = (/^[A-Za-z]+\$?/.exec(text.slice(Math.max(0, (error.column ?? 1) - 1)))?.[0] ?? '').toUpperCase();
    const line = Number.isInteger(error.line) ? `Line ${error.line}` : 'This program';
    let message;
    if (error.code === 'unsupported-chain') {
        message = `${line} uses ${word || 'CHAIN'} to start another program file. Compiled CrispBASIC for ${name} ` +
            `runs one program; CHAIN needs the full BBC BASIC interpreter of CrispBASIC · SDL (Controller).`;
    } else {
        const what = KEYBOARD_WORDS.has(word) ? `${word} (reading single keys while the program runs)` :
            SOUND_WORDS.has(word) ? `${word} (sound)` : word ? `${word} (screen graphics)` : 'screen graphics';
        message = `${line} uses ${what}. Compiled CrispBASIC for ${name} is a text console without a graphics ` +
            `screen or live keyboard, so it cannot run this program. Run it with ${FULL_RUNNERS}.`;
    }
    const explained = new Error(message);
    for (const key of ['name', 'code', 'filename', 'line', 'column', 'basicLine', 'diagnostics']) {
        if (error[key] !== undefined) explained[key] = error[key];
    }
    explained.compilerMessage = error.message;
    explained.explained = true;
    return explained;
}

export async function prepareCompiledBasic ({source, device, filename = 'editor.bas',
    loadCompiler = importCompiler, baseURL} = {}) {
    const target = basicCompilerTarget(device);
    const url = new URL('src/compiler/index.mjs', baseURL ||
        new URL('static/crispbasic-compiler/', globalThis.document?.baseURI || globalThis.location?.href)).href;
    let compiler;
    try { compiler = await loadCompiler(url); }
    catch (error) {
        throw new Error(`The C99 BASIC compiler is unavailable. Rebuild the app or restore its locked assets with npm run package:crispbasic:compiler. ${error.message}`);
    }
    if (typeof compiler.compileSource !== 'function') throw new Error('The staged BASIC compiler has no compileSource entrypoint.');
    let result;
    try { result = compiler.compileSource(source, {filename, target}); }
    catch (error) { throw explainCompileRefusal(error, {source, target}); }
    const standard = crispBasicSourceTargets.find(route => route.id === target)?.compact ? 'C89' : 'C99';
    return {...result, c: `/* CrispBASIC ${standard} target: ${target} */\n${result.c}`, target, standard,
        evidence: {build: 'not-run', simulator: 'not-run', hardware: 'not-run'}};
}

// The hosted RV32 console compiler already supplies libc and its ECALL
// startup/exit. Link only the CrispBASIC callbacks it does not supply.
const riscvHostedBoard = `
static uint32_t cb_logical_ms;
void cb_board_init(void) { cb_logical_ms = 0; }
void cb_board_putchar(unsigned char byte) { (void)putchar(byte); }
int cb_board_getchar(void) { return -1; }
uint32_t cb_board_millis(void) { return cb_logical_ms; }
void cb_board_delay(uint32_t milliseconds) { cb_logical_ms += milliseconds; }
`;

export async function prepareCrispBasicRiscv (options) {
    const compiled = await prepareCompiledBasic({...options, device: 'riscv32'});
    return {...compiled, c: compiled.c + riscvHostedBoard};
}

/** Do not send Pico SDK C to the SRAM-only hosted RP2040 compiler. */
export function assertCompiledBasicRoute (source, target, language = 'c') {
    const compiled = compiledBasicTarget(source);
    if (!compiled) return;
    if (compiled === 'pico') {
        throw new Error('This BASIC program requires the Pico SDK. Build with crispbasic compile --target pico, then load the resulting UF2/ELF with the existing firmware route. The hosted SRAM C compiler does not supply the Pico SDK.');
    }
    if (compiled === 'native') throw new Error('This BASIC program targets native gcc. Save the C file or use crispbasic compile to build it locally.');
    if (compiled === 'stc89c52rc' && target === 'stc89c52rc' && language === 'c') return;
    if (compiled === CRISPBASIC_SPECTRUM_TARGET && target === 'z80' && language === 'c') return;
    if (compiled !== 'arduino-uno') {
        throw new Error(`Build this platform-specific program with crispbasic compile --target ${compiled}.`);
    }
    if (target !== 'atmega328p' || language !== 'c') {
        throw new Error('Compiled Uno BASIC requires the atmega328p C route, not the Arduino C++ sketch route.');
    }
}

/**
 * Build compiled STC89C52RC BASIC with the in-browser SDCC (large model,
 * xram at 8 as the supplier's profile declares) and return the image with
 * its relocated listing. Each C line of a BASIC statement carries a #line
 * for its editor line, so the listing maps machine code to the BASIC text.
 */
export async function requestCompiledBasicStcBuild ({c, basicSource, compile}) {
    if (compiledBasicTarget(c) !== 'stc89c52rc') throw new Error('This C is not compiled STC89C52RC BASIC.');
    const out = await compile(withBasicLineMarkers(c), 'stc89c52rc', 'ihx', 'c',
        {disassemble: true, model: 'large', xramLoc: 8, sources: {'/work/editor.bas': basicSource}});
    if (!out?.base64) throw new Error('The 8051 compiler returned no image.');
    const bytes = Uint8Array.from(atob(out.base64), character => character.charCodeAt(0));
    return {bytes, listing: out.listing || null, fCpu: Number(out.f_cpu) || 11059200, statementStride: STATEMENT_STRIDE};
}

export async function buildCrispBasicSpectrumRom (options) {
    return (await buildCrispBasicSpectrumImage(options)).rom;
}

/**
 * The Spectrum ROM, and with `lines` SDCC's line records for it: `#line`
 * markers name `filename` (stride 0, so statements sharing a BASIC line share
 * one stop) and the hosted build returns its .cdb rows. The markers change
 * only debug records, not the image.
 */
export async function buildCrispBasicSpectrumImage ({source, device, signal, compile, loadCompiler, baseURL,
    lines = false, filename = 'editor.bas'}) {
    if (basicCompilerTarget(device) !== CRISPBASIC_SPECTRUM_TARGET) {
        throw new Error('Choose a ZX Spectrum model for the BASIC ROM.');
    }
    const built = await prepareCompiledBasic({source, device, loadCompiler, baseURL, filename});
    signal?.throwIfAborted();
    const basicFile = String(filename).split(/[\\/]/).pop();
    const result = lines
        ? await compile(withBasicLineMarkers(built.c, {basicPath: basicFile, cPath: 'main.c', stride: 0}),
            'z80', 'bin', 'c', {lines: true}, signal)
        : await compile(built.c, 'z80', 'bin', 'c', {}, signal);
    signal?.throwIfAborted();
    if (result.toolchain !== 'sdcc-z80' || result.origin !== 0 || typeof result.base64 !== 'string' ||
        result.base64.length > 43692) {
        throw new Error('The compiler did not return a standalone Z80 ROM.');
    }
    const image = Uint8Array.from(atob(result.base64), byte => byte.charCodeAt(0));
    const reset = image[1] | (image[2] << 8);
    if (image.length < 4 || image[0] !== 0xc3 || reset < 3 || reset >= Math.min(image.length, 0x4000) ||
        image[reset] === 0xff || image.subarray(0x4000).some(byte => byte !== 0xff)) {
        throw new Error('The BASIC program must fit in a 16 KiB Spectrum ROM and contain a reset jump.');
    }
    const rom = new Uint8Array(0x4000).fill(0xff);
    rom.set(image.subarray(0, rom.length));
    const records = lines && result.lines?.format === 'sdcc-cdb' && typeof result.lines.cdb === 'string'
        ? {...result.lines, file: basicFile} : null;
    return {rom, lines: records};
}

/** Same output object as requestSketchBuild, so the existing firmware/flash
 * handoff is reused. Compilation alone supplies no MCU execution evidence. */
export async function requestCompiledBasicBuild ({source, device, compile}) {
    if (basicCompilerTarget(device) !== 'arduino-uno' || compiledBasicTarget(source) !== 'arduino-uno') {
        throw new Error('The compiled BASIC target does not match the selected Arduino Uno.');
    }
    const out = await compile(source, 'atmega328p', 'hex', 'c', {symbols: true, fosc: 16000000,
        options: ['-mdouble=64', '-mlong-double=64', '-Wl,-u,vfprintf', '-lprintf_flt', '-lm']});
    const hex = atob(String(out.base64 || ''));
    if (!/^\s*:/.test(hex) || !/:00000001FF\s*$/i.test(hex)) throw new Error('The C compiler did not return a complete Intel HEX image.');
    if (out.f_cpu && Number(out.f_cpu) !== 16000000) throw new Error('The C compiler returned firmware for the wrong Uno clock.');
    const bytes = hexImageBytes(hex);
    if (bytes > 32256) throw new Error('Compiled BASIC exceeds the Uno application flash capacity.');
    return {hex, bytes, target: 'atmega328p', kind: 'avr8js', clockHz: 16000000,
        builtForHz: Number(out.f_cpu) || null, symbols: out.symbols || null,
        prototypes: [], libraries: [], log: out.log || '', memory: out.memory || '',
        evidence: {build: 'passed', simulator: 'not-run', hardware: 'not-run'}};
}
