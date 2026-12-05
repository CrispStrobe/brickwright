import {remoteToolchainsAllowed} from '../distribution-policy.js';
import {defaultCowgolLocalCompiler} from '../cowgol-wasm/client.js';
import {ackWasmExternalEm22Targets, ackWasmExternalEm44Targets} from './ack-packaged-profiles.js';
import {COWGOL_EM_HEADERS} from '../cowgol-wasm/pipeline.js';
import {ackArtifactExportRoutes, ackArtifactFormat, ackDiskImage, ackRouteFor, compileAck} from './ack.js';
export {cowgolDosConfig, cowgolDosVariantForDevice, COWGOL_DOS_VARIANTS} from './cowgol-dos.js';
export {cowgolDosDiskConfig, prepareCowgolDosDisk, COWGOL_DOS_DISK_VARIANTS} from './cowgol-dos-disk.js';

export const COWGOL_APPLICATION_TARGETS = Object.freeze(['wasm32-wasi', 'wasm32-brickwright']);

let hostedEndpoint = null;
let applicationEndpoint = null;
let configuredTargets = '';
try {
    hostedEndpoint = process.env.BW_COWGOL_COMPILE_ENDPOINT || null;
    applicationEndpoint = process.env.BW_COWGOL_APPLICATION_ENDPOINT || null;
    configuredTargets = process.env.BW_COWGOL_HOSTED_TARGETS || '';
} catch { /* Standalone browser harnesses have no build environment. */ }
export const COWGOL_COMPILE_ENDPOINT = hostedEndpoint;
const hostedTargets = new Set(configuredTargets.split(',').map(target => target.trim()));
const applicationEndpointFor = target => COWGOL_APPLICATION_TARGETS.includes(target) ? applicationEndpoint : null;
const hostedEndpointFor = target => applicationEndpointFor(target) || COWGOL_COMPILE_ENDPOINT;
export const isCowgolEmTarget = target => Object.hasOwn(COWGOL_EM_HEADERS, target);
const hostedCowgolAvailable = target => Boolean(!isCowgolEmTarget(target) && remoteToolchainsAllowed() &&
    (applicationEndpointFor(target) || COWGOL_COMPILE_ENDPOINT && hostedTargets.has(target)));

/** Compiler host, independent of the CPU that will execute its output. */
export const cowgolCompilerLocation = target => !target ? null :
    defaultCowgolLocalCompiler()?.supports(target) ? 'browser-wasm' :
        hostedCowgolAvailable(target) ? 'hosted' : null;
export const cowgolCompilerAvailable = target => cowgolCompilerLocation(target) !== null;
export const cowgolApplicationAvailable = target => COWGOL_APPLICATION_TARGETS.includes(target) &&
    hostedCowgolAvailable(target);
const emLinkTargets = {em22: ackWasmExternalEm22Targets, em44: ackWasmExternalEm44Targets};
export const COWGOL_IN_APP_TARGETS = Object.freeze(['z80-cpm', 'i8080-cpm', ...Object.keys(COWGOL_EM_HEADERS)]);
export const cowgolInAppAvailable = target => COWGOL_IN_APP_TARGETS.includes(target) &&
    (!isCowgolEmTarget(target) || emLinkTargets[target].includes(target)) && cowgolCompilerAvailable(target);

const emExportPlatforms = {em22: 'pc86', em44: 'linux386'};
export const cowgolEmExportRoute = (target, platform = emExportPlatforms[target]) => isCowgolEmTarget(target) ?
    ackArtifactExportRoutes(`ack-${target}`).find(route => route.platform === platform) : undefined;

export const COWGOL_PCXT_PROFILE = 'em22-pc86';
export const COWGOL_DOS_PROFILE = 'em22-msdos86';
// The same CP/M machine as the native Z80 and 8080 backends, reached through
// EM22 and ACK's 8080 code generator instead: a second route to compare.
export const COWGOL_CPM_EM22_PROFILE = 'em22-cpm';

export const cowgolEm22BootRoutes = () =>
    [[COWGOL_PCXT_PROFILE, 'pc86'], [COWGOL_DOS_PROFILE, 'msdos86'], [COWGOL_CPM_EM22_PROFILE, 'cpm']]
        .flatMap(([profile, platform]) => {
            const route = ackRouteFor('ack-em22', null, platform);
            return route ? [{...route, profile}] : [];
        });

export async function linkCowgolEm (artifact, {exportPlatform, ...options} = {}) {
    const {target, bytes} = artifact;
    // A boot platform without a download export (CP/M) links through its run route.
    const route = !exportPlatform ? ackRouteFor(`ack-${target}`, null, target) :
        cowgolEmExportRoute(target, exportPlatform) ||
        (target === 'em22' ? cowgolEm22BootRoutes().find(boot => boot.platform === exportPlatform) : undefined);
    if (!isCowgolEmTarget(target) || !route || (exportPlatform && route.platform !== exportPlatform)) {
        throw new Error('This Cowgol EM link target is unavailable.');
    }
    const module = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
    const image = await compileAck(module, route, options);
    return {
        route,
        bytes: route.format === 'img' ? ackDiskImage(image) : image,
        filename: `program.${exportPlatform ? ackArtifactFormat(route) : 'em'}`
    };
}

export const COWGOL_COMPILE_TARGETS = Object.freeze({
    em22: {format: 'em', toolchain: 'cowgol-em22', filename: 'program.e', maxBytes: 4 * 1024 * 1024},
    em44: {format: 'em', toolchain: 'cowgol-em44', filename: 'program.e', maxBytes: 4 * 1024 * 1024},
    'z80-cpm': {format: 'bin', toolchain: 'cowgol-cpmz', filename: 'program.com', maxBytes: 0xcf00},
    'i8080-cpm': {format: 'bin', toolchain: 'cowgol-cpm', filename: 'program.com', maxBytes: 0xcf00},
    dos: {format: 'bin', toolchain: 'cowgol-msdos', filename: 'program.exe', maxBytes: 1024 * 1024},
    riscv32: {format: 'elf', toolchain: 'cowgol-riscv32', filename: 'program.elf', maxBytes: 4 * 1024 * 1024},
    eater6502: {format: 'bin', toolchain: 'cowgol-eater6502', filename: 'program.bin', maxBytes: 0x8000},
    atmega328p: {format: 'hex', toolchain: 'cowgol-atmega328p', filename: 'program.hex', maxBytes: 128 * 1024},
    'arduino-nano': {format: 'hex', toolchain: 'cowgol-arduino-nano', filename: 'nano.hex', maxBytes: 128 * 1024},
    atmega168p: {format: 'hex', toolchain: 'cowgol-atmega168p', filename: 'atmega168p.hex', maxBytes: 128 * 1024},
    'wasm32-wasi': {format: 'wasm', toolchain: 'cowgol-wasm32-wasi', filename: 'cowgol-console.wasm', maxBytes: 4 * 1024 * 1024},
    'wasm32-brickwright': {format: 'wasm', toolchain: 'cowgol-wasm32-brickwright', filename: 'cowgol-canvas.wasm', maxBytes: 4 * 1024 * 1024},
    'cowgol-cgen': {format: 'c', toolchain: 'cowgol-cgen', filename: 'program.c', maxBytes: 8 * 1024 * 1024}
});

/** Exact qualified boards, rather than all boards with a related processor. */
export const COWGOL_MACHINES = Object.freeze({
    z80: {label: 'Z80 bench', targets: ['z80-cpm', 'i8080-cpm']},
    i8086: {label: '8086', targets: ['dos']},
    i80386: {label: '80386 AT', targets: ['dos']},
    riscv32: {label: 'RISC-V console', targets: ['riscv32']},
    eater6502: {label: 'Ben Eater 6502', targets: ['eater6502']},
    'arduino-uno': {label: 'Arduino Uno', targets: ['atmega328p']},
    atmega328p: {label: 'ATmega328P', targets: ['atmega328p']},
    'arduino-nano': {label: 'Arduino Nano', targets: ['arduino-nano']},
    atmega168p: {label: 'ATmega168P', targets: ['atmega168p']}
});
/** Source-language aliases for these exact boards, not processor-family aliases. */
export const cowgolCanonicalDevice = device => {
    const key = String(device || '').toLowerCase();
    if (key === 'uno') return 'arduino-uno';
    if (key === 'nano') return 'arduino-nano';
    return key || null;
};
/** An explicit compiler choice must still belong to the selected machine.
 * CP/M's qualified 8080-compatible output runs on the same Z80 computer.
 * Invalid explicit choices never fall back to the device's default compiler.
 */
export const cowgolTargetForDevice = (device, compilerTarget) => {
    const key = cowgolCanonicalDevice(device);
    const supported = Object.hasOwn(COWGOL_MACHINES, key) ? COWGOL_MACHINES[key].targets : [];
    if (compilerTarget === undefined) {
        return supported.find(cowgolCompilerAvailable) || supported[0] || null;
    }
    return supported.includes(compilerTarget) ? compilerTarget : null;
};

export const cowgolRunProfileFor = (device, target) => {
    if (!device) return `bw-cowgol-in-app-${target}`;
    return target === 'i8080-cpm' && cowgolTargetForDevice(device) === 'z80-cpm' ?
        'cowgol-cpm-8080' : 'bw-cowgol-native-run';
};

export const cowgolExampleRunProfile = profile =>
    ['cowgol-display', 'cowgol-system'].includes(profile) ? 'bw-cowgol-native-run' : profile;

export const cowgolCompilerLabel = target => ({
    em22: 'EM22 (Controller)',
    em44: 'EM44 (Controller)',
    [COWGOL_PCXT_PROFILE]: 'PC/XT boot floppy',
    [COWGOL_DOS_PROFILE]: 'DOS 8086',
    [COWGOL_CPM_EM22_PROFILE]: 'CP/M (8080, via EM22)',
    'z80-cpm': 'CP/M (Z80)',
    'i8080-cpm': 'CP/M (8080)',
    'wasm32-wasi': 'WASI console',
    'wasm32-brickwright': 'Wasm canvas and turtle'
})[target] || COWGOL_MACHINES[target]?.label || target;

const AVR_PROFILES = Object.freeze({
    atmega328p: {mcu: 'atmega328p', board: 'arduino-uno', flashBytes: 0x8000,
        flashLimit: 0x7e00, ramEnd: 0x900, heapBytes: 512, bootloaderReserve: 512},
    'arduino-nano': {mcu: 'atmega328p', board: 'arduino-nano', flashBytes: 0x8000,
        flashLimit: 0x7800, ramEnd: 0x900, heapBytes: 512, bootloaderReserve: 2048},
    atmega168p: {mcu: 'atmega168p', board: 'atmega168p', flashBytes: 0x4000,
        flashLimit: 0x4000, ramEnd: 0x500, heapBytes: 128, bootloaderReserve: 0}
});
const avrProfile = target => Object.prototype.hasOwnProperty.call(AVR_PROFILES, target) ? AVR_PROFILES[target] : null;

/** Same arbitrary-firmware path as an AVR sketch; the image fixes chip and clock. */
export const cowgolAvrDetail = (bytes, {target = 'atmega328p'} = {}) => {
    const profile = avrProfile(target);
    if (!profile) throw new Error('Unqualified Cowgol AVR board.');
    return {
        format: 'firmware', target, kind: 'avr8js',
        firmware: {name: COWGOL_COMPILE_TARGETS[target].filename, bytes: null, text: new TextDecoder().decode(bytes),
            fCpu: 16_000_000, device: profile.mcu},
        rom: null, image: null, listing: null
    };
};

/** Check addressed flash bytes as well as the SRAM facts from the AVR ELF. */
function validateAvrHex (bytes, out, target) {
    const fail = () => { throw new Error('Cowgol compiler returned an invalid AVR HEX image or memory layout.'); };
    const profile = avrProfile(target);
    if (!profile) return fail();
    const expectedStackStart = profile.ramEnd - 512;
    // Uno's older envelope omitted board identity. New profiles must state
    // their exact board and bootloader reservation, including zero for 168P.
    if ((target !== 'atmega328p' || out.board !== undefined) && out.board !== profile.board) return fail();
    if ((target !== 'atmega328p' || out.bootloader_reserve !== undefined) &&
        out.bootloader_reserve !== profile.bootloaderReserve) return fail();
    const layout = out.memory_layout;
    const names = ['flash_end', 'flash_limit', 'data_start', 'data_end', 'bss_end',
        'heap_start', 'heap_end', 'stack_start', 'stack_reserve', 'ram_end', 'halted_addr', 'status_addr'];
    if (out.format !== 'hex' || out.artifact_kind !== 'executable' || out.mcu !== profile.mcu ||
        out.origin !== 0 || out.entry !== 0 || out.f_cpu !== 16_000_000 || out.uart_baud !== 9600 ||
        !layout || names.some(name => !Number.isSafeInteger(layout[name])) ||
        bytes.some(byte => byte > 127)) return fail();
    for (const [name, expected] of Object.entries({mcu: profile.mcu, flash_size: profile.flashBytes, heap_size: profile.heapBytes})) {
        if ((target === 'atmega168p' || layout[name] !== undefined) && layout[name] !== expected) return fail();
    }
    const {flash_end: flashEnd, flash_limit: flashLimit, data_start: dataStart, data_end: dataEnd,
        bss_end: bssEnd, heap_start: heapStart, heap_end: heapEnd, stack_start: stackStart,
        stack_reserve: stackReserve, ram_end: ramEnd, halted_addr: halted, status_addr: status} = layout;
    if (flashLimit !== profile.flashLimit || flashEnd < 4 || flashEnd > flashLimit || flashEnd % 2 !== 0 ||
        dataStart !== 0x100 || dataEnd < dataStart || bssEnd < dataEnd || bssEnd > expectedStackStart ||
        out.memory_end !== bssEnd || heapStart < dataEnd || heapEnd - heapStart !== profile.heapBytes || heapEnd > bssEnd ||
        stackStart !== expectedStackStart || stackReserve !== 512 || ramEnd !== profile.ramEnd ||
        halted < dataEnd || halted >= bssEnd || status < dataEnd || status >= bssEnd || halted === status ||
        (halted >= heapStart && halted < heapEnd) || (status >= heapStart && status < heapEnd)) return fail();
    const text = new TextDecoder().decode(bytes);
    const lines = text.trimEnd().split(/\r?\n/);
    let next = 0;
    let ended = false;
    const reset = [];
    for (const line of lines) {
        if (ended || !/^:(?:[0-9a-fA-F]{2}){5,}$/.test(line)) return fail();
        const record = [];
        for (let i = 1; i < line.length; i += 2) record.push(parseInt(line.slice(i, i + 2), 16));
        const [count, high, low, type] = record;
        const address = (high << 8) | low;
        if (record.length !== count + 5 || (record.reduce((sum, byte) => sum + byte, 0) & 255)) return fail();
        if (type === 1) {
            if (count !== 0 || address !== 0) return fail();
            ended = true;
        } else if (type === 0) {
            // avr-objcopy emits one contiguous flash image, including .data's
            // ROM initializers. SRAM, EEPROM and bootloader records are refused.
            if (!count || address !== next || address + count > flashLimit) return fail();
            for (let i = 0; i < count && reset.length < 4; i++) reset.push(record[4 + i]);
            next += count;
        } else return fail();
    }
    const resetAddress = ((reset[3] << 8) | reset[2]) * 2;
    const codeEnd = flashEnd - (dataEnd - dataStart);
    if (!ended || next !== flashEnd || reset[0] !== 0x0c || reset[1] !== 0x94 ||
        resetAddress < 104 || resetAddress + 2 > codeEnd) return fail();
}
const base64Pattern = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
// The RV32 console has 4 MiB RAM. Keep the upper 32 KiB for its C stack.
const RISCV_LOAD_LIMIT = 0x3f8000;

/** Validate both the downloadable ELF and the exact image the debugger boots. */
export function cowgolRiscvImage (bytes, reported) {
    const fail = () => { throw new Error('Cowgol compiler returned an invalid RISC-V executable image.'); };
    if (!(bytes instanceof Uint8Array) || bytes.length < 52) return fail();
    const elf = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (elf.getUint32(0, false) !== 0x7f454c46 || bytes[4] !== 1 || bytes[5] !== 1 || bytes[6] !== 1 ||
        elf.getUint16(16, true) !== 2 || elf.getUint16(18, true) !== 243 || elf.getUint32(20, true) !== 1 ||
        elf.getUint16(40, true) !== 52 || elf.getUint16(42, true) !== 32) return fail();
    const entry = elf.getUint32(24, true);
    const table = elf.getUint32(28, true);
    const count = elf.getUint16(44, true);
    if (!count || count > 32 || table < 52 || table + count * 32 > bytes.length || (entry & 1)) return fail();
    const segments = [];
    let executableEntry = false;
    for (let i = 0; i < count; i++) {
        const at = table + i * 32;
        if (elf.getUint32(at, true) !== 1) continue;
        const offset = elf.getUint32(at + 4, true);
        const addr = elf.getUint32(at + 8, true);
        const physical = elf.getUint32(at + 12, true);
        const size = elf.getUint32(at + 16, true);
        const memory = elf.getUint32(at + 20, true);
        const flags = elf.getUint32(at + 24, true);
        const align = elf.getUint32(at + 28, true);
        if (!memory) {
            if (size) return fail();
            continue;
        }
        if ((align > 1 && ((align & (align - 1)) !== 0 || addr % align !== offset % align)) ||
            physical !== addr || addr < 0x1000 || memory < size || addr + memory > RISCV_LOAD_LIMIT ||
            offset + size > bytes.length || segments.some(s => addr < s.addr + s.bytes.length && s.addr < addr + memory)) return fail();
        const data = new Uint8Array(memory);
        data.set(bytes.subarray(offset, offset + size));
        segments.push({addr, bytes: data});
        if ((flags & 1) && entry >= addr && entry < addr + size) executableEntry = true;
    }
    if (!executableEntry || !reported || reported.entry !== entry ||
        !Array.isArray(reported.segments) || reported.segments.length !== segments.length) return fail();
    segments.sort((a, b) => a.addr - b.addr);
    for (let i = 0; i < segments.length; i++) {
        const actual = segments[i], supplied = reported.segments[i];
        if (!supplied || supplied.addr !== actual.addr || typeof supplied.bytes !== 'string' ||
            supplied.bytes.length !== Math.ceil(actual.bytes.length / 3) * 4 || !base64Pattern.test(supplied.bytes)) return fail();
        const data = atob(supplied.bytes);
        if (data.length !== actual.bytes.length || actual.bytes.some((byte, n) => byte !== data.charCodeAt(n))) return fail();
    }
    return {entry, segments};
}

/** Same image handoff used by the RISC-V C and assembler actions. */
export const cowgolRiscvDetail = image => ({
    rom: null, image, listing: null, target: 'riscv32',
    slotId: 'riscv', profile: 'riscv', format: 'riscv'
});

/** The ROM and its compiler workspace must fit the canonical Eater board. */
function validateEaterRom (bytes, out) {
    const fail = () => { throw new Error('Cowgol compiler returned an invalid Eater 6502 ROM or memory layout.'); };
    const layout = out.memory_layout;
    const names = ['lomem', 'eater_workspace_end', 'eater_zp_end', 'eater_code_end',
        'eater_data_load', 'eater_data_size', 'eater_reset', 'eater_irq', 'eater_halt'];
    if (bytes.length !== 0x8000 || out.format !== 'bin' || out.artifact_kind !== 'executable' ||
        out.origin !== 0x8000 || out.entry !== 0x8000 || out.mcu !== 'w65c02' || !layout ||
        names.some(name => !Number.isSafeInteger(layout[name]))) return fail();
    const {lomem, eater_workspace_end: workspace, eater_zp_end: zeroPage,
        eater_code_end: end, eater_data_load: data, eater_data_size: size,
        eater_reset: reset, eater_irq: irq, eater_halt: halt} = layout;
    if (workspace < 0x200 || workspace > lomem || lomem > 0x3ff8 || out.memory_end !== lomem ||
        zeroPage < 0 || zeroPage > 0x100 || data <= 0x8000 || data + size !== end ||
        size !== lomem - workspace || end > 0xfffa || reset !== 0x8000 ||
        halt <= 0x8000 || halt >= data || irq <= 0x8000 || irq >= data ||
        bytes[halt - 0x8000] !== 0xdb || bytes[irq - 0x8000] !== 0x40) return fail();
    const word = offset => bytes[offset] | (bytes[offset + 1] << 8);
    if (word(0x7ffa) !== irq || word(0x7ffc) !== reset || word(0x7ffe) !== irq) return fail();
}

/** Use an explicit board map, even if a different 6502 circuit was selected. */
export const cowgolEaterDetail = bytes => ({
    rom: bytes, image: null, listing: null, target: 'eater6502',
    slotId: 'rom', profile: 'eater', format: 'bin',
    machineConfig6502: {
        clockHz: 1_000_000,
        regions: [{kind: 'ram', start: 0x0000, end: 0x3fff}, {kind: 'rom', start: 0x8000, end: 0xffff}],
        chips: [{kind: 'via', name: 'via1', at: 0x6000}, {kind: 'acia', name: 'acia1', at: 0x5000}]
    }
});

/**
 * Full Cowgol compilation, independent of the deliberately smaller Blocks reader.
 *
 * ROUTES. A target the offline WebAssembly compiler supports in this
 * installation (`local.supports(target)`; see lib/cowgol-wasm/) compiles in a
 * Web Worker with no network: it needs no remote-toolchain permission. Its
 * reply has the hosted service's exact JSON shape and passes through the SAME
 * validation below. A compile failure is reported, never retried on the
 * network. Only an unavailable local toolchain (missing or unverifiable
 * payload, worker failure) falls back, and only where the distribution's
 * remote-toolchain policy allows the hosted service. Targets the local
 * compiler does not serve use the hosted service as before.
 */
/**
 * `lines` asks for EM line information (EM targets, offline compiler only). A
 * compiler without it throws an error with code UNSUPPORTED_OPTION.
 */
export async function compileCowgol (code, target, {fetcher = globalThis.fetch, signal,
    endpoint = hostedEndpointFor(target), local = defaultCowgolLocalCompiler(), lines = false} = {}) {
    signal?.throwIfAborted();
    const spec = Object.prototype.hasOwnProperty.call(COWGOL_COMPILE_TARGETS, target) ? COWGOL_COMPILE_TARGETS[target] : null;
    const useLocal = Boolean(spec && local && local.supports(target));
    if (!spec) throw new Error(`Unsupported Cowgol compiler target: ${target}`);
    const hosted = !isCowgolEmTarget(target) && endpoint && remoteToolchainsAllowed() &&
        (endpoint !== hostedEndpointFor(target) || hostedCowgolAvailable(target));
    if (!useLocal && !hosted) throw new Error(isCowgolEmTarget(target) ?
        `The offline Cowgol ${target.toUpperCase()} compiler is unavailable.` : 'Hosted Cowgol compilation is unavailable in this build.');
    if (typeof code !== 'string' || !code.trim()) throw new Error('Write a Cowgol program first.');
    // Earlier Brickwright examples opened with brickwright.coh alone. Supply
    // the standard prelude on that line so saved drafts retain diagnostic line numbers.
    if (!/^[ \t]*include[ \t]+"cowgol\.coh"[ \t]*;/m.test(code)) {
        code = code.replace(/^([ \t]*)(include[ \t]+"brickwright\.coh"[ \t]*;)/m,
            '$1include "cowgol.coh"; $2');
    }
    if (new TextEncoder().encode(code).byteLength > 256 * 1024) throw new Error('Cowgol source exceeds 256 KiB.');
    const request = {language: 'cowgol', code, target, format: spec.format, ...(lines ? {lines: true} : {})};
    let out;
    let route = 'hosted';
    if (useLocal) {
        try {
            out = await local.compile(request, {signal});
            route = 'wasm';
        } catch (error) {
            signal?.throwIfAborted();
            if (error?.name !== 'CowgolLocalUnavailable' || !hosted) throw error;
        }
    }
    if (route === 'hosted') {
        const response = await fetcher(endpoint, {
            method: 'POST', headers: {'Content-Type': 'application/json'}, signal,
            body: JSON.stringify(request)
        });
        signal?.throwIfAborted();
        try { out = await response.json(); } catch {
            signal?.throwIfAborted();
            throw new Error(`Cowgol compiler returned an invalid response (HTTP ${response.status}).`);
        }
        signal?.throwIfAborted();
        if (!response.ok) {
            const error = new Error(out?.error || `Cowgol compiler HTTP ${response.status}`);
            error.log = out?.log || '';
            throw error;
        }
    }
    signal?.throwIfAborted();
    if (!out?.success) {
        const error = new Error(out?.error || 'Cowgol compilation failed.');
        error.log = out?.log || '';
        if (out?.unsupported && out?.stage === 'options') error.code = 'UNSUPPORTED_OPTION';
        throw error;
    }
    const artifact = await validateCowgolReply(out, target, spec);
    signal?.throwIfAborted();
    return {...artifact, route};
}

/** Every reply, hosted or offline, must name exactly the requested compiler. */
async function validateCowgolReply (out, target, spec) {
    // The native route must never accept the ordinary C compiler's reply or
    // mistake a generated-C file for a runnable CP/M program.
    const emHeader = COWGOL_EM_HEADERS[target];
    if (out.toolchain !== spec.toolchain || out.target !== target || out.language !== 'cowgol' ||
        out.format !== spec.format || out.artifact_kind !== (emHeader || target === 'cowgol-cgen' ? 'source' : 'executable') ||
        typeof out.base64 !== 'string' ||
        out.base64.length > Math.ceil(spec.maxBytes / 3) * 4 ||
        !base64Pattern.test(out.base64)) {
        throw new Error('Cowgol compiler returned an invalid artifact.');
    }
    const bytes = Uint8Array.from(atob(out.base64), char => char.charCodeAt(0));
    if (!bytes.length || bytes.length > spec.maxBytes || bytes.length !== out.bytes ||
        (target.endsWith('-cpm') && out.origin !== 0x100) ||
        (target === 'dos' && (bytes[0] !== 0x4d || bytes[1] !== 0x5a))) {
        throw new Error('Cowgol compiler returned an invalid artifact size or load address.');
    }
    if (target === 'riscv32') {
        if (out.format !== 'elf' || out.artifact_kind !== 'executable') {
            throw new Error('Cowgol compiler returned an invalid RISC-V artifact format.');
        }
        const image = cowgolRiscvImage(bytes, out.image);
        if (out.entry !== image.entry) throw new Error('Cowgol compiler returned an invalid RISC-V entry point.');
        return {...out, bytes, image, target, filename: spec.filename};
    }
    if (spec.format === 'wasm') {
        let module;
        try {
            module = await WebAssembly.compile(bytes);
        } catch {
            throw new Error('Cowgol compiler returned an invalid WebAssembly module.');
        }
        const exports = WebAssembly.Module.exports(module);
        if (!exports.some(entry => entry.name === '_start' && entry.kind === 'function') ||
            !exports.some(entry => entry.name === 'memory' && entry.kind === 'memory') ||
            WebAssembly.Module.imports(module).some(entry => entry.kind !== 'function' ||
                (entry.module !== 'wasi_snapshot_preview1' &&
                    (target !== 'wasm32-brickwright' || entry.module !== 'brickwright')))) {
            throw new Error('Cowgol compiler returned a module incompatible with the selected application profile.');
        }
    }
    if (target === 'eater6502') validateEaterRom(bytes, out);
    if (emHeader && new TextDecoder().decode(bytes.subarray(0, emHeader.length)) !== emHeader) {
        throw new Error(`Cowgol compiler returned an invalid ${target.toUpperCase()} module.`);
    }
    if (avrProfile(target)) validateAvrHex(bytes, out, target);
    return {...out, bytes, target, filename: spec.filename};
}

/** A CP/M transient program uses the existing Z80 service machine loader. */
export const cowgolCpmConfig = ({target = 'z80-cpm'} = {}) => {
    if (!['z80-cpm', 'i8080-cpm'].includes(target)) {
        throw new Error('The CP/M program bench needs a Z80 or 8080 CP/M program.');
    }
    return {
        id: 'cowgol-cpm', title: 'Cowgol — CP/M Z80', machine: 'z80',
        executionMode: 'functional', cpu: {variant: 'z80'},
        slots: {}, bootOrder: ['com'], widgets: [],
        provenance: {language: 'cowgol', compilerTarget: target}
    };
};

/** Mount the compiled program on the existing real CP/M 2.2 Z80 machine. */
export function cowgolCpmSystemConfig ({display = false, target = 'z80-cpm'} = {}) {
    if (typeof display !== 'boolean' || !['z80-cpm', 'i8080-cpm'].includes(target)) {
        throw new Error('The CP/M 2.2 machine needs a Z80 or 8080 CP/M program.');
    }
    return {
        id: display ? 'cowgol-cpm22-vdp' : 'cowgol-cpm22',
        title: display ? 'Cowgol — CP/M 2.2 Z80 / TMS9918' : 'Cowgol — CP/M 2.2 Z80',
        machine: 'z80', executionMode: 'functional', cpu: {variant: 'z80'},
        ...(display ? {machineConfig: 'CPM64K_TMS9918'} : {}),
        slots: {cpmsys: {url: 'local-media:cowgol.com'}}, bootOrder: ['cpmsys'],
        widgets: display ? [{name: 'TMS9918A', type: 'simplevga', source: 'video',
            config: {width: 256, height: 192}}] : [],
        provenance: {language: 'cowgol', compilerTarget: target,
            program: {name: 'COWGOL.COM'}, cpmLaunch: 'COWGOL.COM'}
    };
}
