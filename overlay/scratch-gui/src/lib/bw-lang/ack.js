// SPDX-License-Identifier: BSD-3-Clause
import {ackWasmArtifactProfiles, ackWasmLanguagesByTarget, ackWasmSupportsTargets} from './ack-packaged-profiles.js';
import {PDP11_DEVICE, PDP11_LABEL, PDP11_PROGRAM_MAX_BYTES} from './ack-pdp11.js';
import {EMVM_MAX_IMAGE_BYTES, validateEmvmImage} from '../../../static/ack-emvm/runtime.mjs';
import {ACK_EM_MAX_IMAGE_BYTES, ACK_EM_MODELS, validateAckEmImage} from '../../../static/ack-em22/runtime.mjs';
import {ackEmConsoleLabel, ACK_EMVM_LABEL} from './ack-emvm.js';
import {ACK_8052_DEVICE, ACK_8052_LABEL} from './ack-8052.js';
import {stcAssemblyFirmware, validate8051Hex} from '../bw-asm/stc-image.js';
import {assertAckSourceProfile} from './ack-source-profile.js';
import {remoteMachineImagesAllowed, remoteToolchainsAllowed} from '../distribution-policy.js';

export const ACK_SOURCE_LANGUAGES = Object.freeze({
    pascal: {label: 'Pascal', suffix: 'pas', language: 'pascal'},
    modula2: {label: 'Modula-2', suffix: 'mod', language: 'modula2'},
    'ack-basic': {label: 'ACK BASIC', suffix: 'bas', language: 'basic'},
    fortran: {label: 'Fortran', suffix: 'f', language: 'fortran', targets: ['cpm', 'msdos86', 'em22', 'em24', 'em44', 'linux68k']},
    occam: {label: 'Occam', suffix: 'ocm', language: 'occam', targets: ['cpm', 'msdos86', 'em22', 'em24', 'em44', 'linux68k']},
    algol68: {label: 'Algol 68S', suffix: 'a68', language: 'algol68', targets: ['em24', 'em44', 'linux68k']}
});

const stcPlatform = (device, label, flashBytes, languages) => ({
    device, label, format: 'ihx', execution: '8051 firmware', flashBytes, languages
});

export const ACK_PLATFORMS = Object.freeze({
    cpm: {device: 'z80', cpu: 'i8080', abi: 'cpm', label: 'CP/M (8080)', format: 'com', execution: 'Native .COM'},
    msdos86: {device: 'i8086', cpu: 'i8086', abi: 'dos', label: 'DOS 8086', format: 'com', execution: 'Native .COM'},
    z80bench: {device: 'z80', cpu: 'i8080', abi: 'z80bench', label: 'Z80 bench ROM', format: 'bin', execution: 'Native ROM'},
    emvm: {device: null, label: ACK_EMVM_LABEL, format: 'out', maxBytes: EMVM_MAX_IMAGE_BYTES,
        execution: 'EMVM · 16-bit integer bytecode console'},
    ...Object.fromEntries(Object.keys(ACK_EM_MODELS).map(platform => [platform, {
        device: null, label: ackEmConsoleLabel(platform), format: 'out', maxBytes: ACK_EM_MAX_IMAGE_BYTES,
        execution: 'ACK EM interpreter with floating point'
    }])),
    linux68k: {device: null, label: 'Linux 68K console', format: 'elf', compilerSuffix: 'exe', execution: 'Musashi · Linux ELF console'},
    msdos386: {device: 'i80386', label: 'FreeDOS 386 (DPMI)', format: 'exe', execution: 'DPMI .EXE', guest: true},
    pc86: {device: 'i8086', label: 'PC/XT boot floppy', format: 'img', execution: 'Bootable floppy'},
    mcs51: {device: ACK_8052_DEVICE, label: ACK_8052_LABEL, format: 'ihx',
        execution: 'Standard 8052 UART console', requiresMachine: true},
    pdpv7: {device: PDP11_DEVICE, label: PDP11_LABEL, format: 'out', maxBytes: PDP11_PROGRAM_MAX_BYTES,
        languages: ['c', 'pascal', 'modula2', 'basic'], execution: 'Open SIMH · RL02 guest console',
        media: 'Local UNIX V7 RL02 disk (unix_v7_rl.dsk)', requiresMachine: true},
    stc12: stcPlatform('stc12c5a60s2', 'STC12C5A60S2 (limited RAM)', 60 * 1024, ['c', 'pascal']),
    stc15: stcPlatform('stc15f2k60s2', 'STC15F2K60S2 (limited RAM)', 60 * 1024),
    stc15w: stcPlatform('stc15w408as', 'STC15W408AS (compact C)', 8185, ['c']),
    stc89: stcPlatform('stc89c52rc', 'STC89C52RC (compact C)', 8192, ['c'])
});

const metaFor = lang => lang === 'c' ? {language: 'c', label: 'C', suffix: 'c'} : ACK_SOURCE_LANGUAGES[lang];
let endpoint = null;
let profiles = '';
try {
    endpoint = process.env.BW_ACK_COMPILE_ENDPOINT || null;
    profiles = process.env.BW_ACK_COMPILE_PROFILES || '';
} catch { /* Standalone browser harnesses have no build environment. */ }
const enabled = new Set(profiles.split(',').map(key => key.trim()));

export const isAckFullEm = platform => Object.hasOwn(ACK_EM_MODELS, platform);

export const isAckSourceLanguage = lang => Object.hasOwn(ACK_SOURCE_LANGUAGES, lang);

export const ackArtifactFormat = route => route.exportOnly ? route.format : ACK_PLATFORMS[route.platform]?.format;

export const ackActionPrefix = (route, device) => {
    if (!device) return `bw-ack-in-app-${route.platform}`;
    return ['pc86', 'z80bench'].includes(route.platform) ? `bw-ack-${route.platform}` : 'bw-ack';
};

export const ackSupportsRunProfile = (lang, platform) => {
    const meta = metaFor(lang);
    const info = ACK_PLATFORMS[platform];
    return Boolean(meta && info && (!meta.targets || meta.targets.includes(platform)) &&
        (!info.languages || info.languages.includes(meta.language)));
};

const ackRoutesFor = (lang, device = null) => Object.entries(ACK_PLATFORMS)
    .filter(([platform, info]) => (!device || info.device === device) && ackSupportsRunProfile(lang, platform))
    .map(([platform, info]) => ({lang, language: metaFor(lang).language, platform, ...info}));

export const ackRouteFor = (lang, device, platform) => device ?
    (ackRoutesFor(lang, device).find(route => !platform || route.platform === platform) || null) :
    (platform ? ackRoutesFor(lang).find(route => route.device === null && route.platform === platform) || null : null);

// These are build outputs for targets without a Brickwright Run adapter.
const exportFormats = Object.freeze({
    linux386: 'elf', linuxmips: 'elf', linuxppc: 'elf', mcs51: 'ihx',
    minix68k: 'out', osx386: 'macho', osxppc: 'macho', pdpv7: 'out', rpi: 'bin'
});

const linuxExportTargets = Object.freeze({
    linux386: {machine: 3, littleEndian: true},
    linuxmips: {machine: 8, littleEndian: true},
    linuxppc: {machine: 20, littleEndian: false}
});

export const ackArtifactExportRoutes = lang => {
    const meta = metaFor(lang);
    if (!meta) return [];
    return Object.entries(exportFormats).flatMap(([platform, format]) => {
        if (meta.targets && !Object.hasOwn(linuxExportTargets, platform)) return [];
        const profile = ackWasmArtifactProfiles[platform];
        return profile && ackWasmLanguagesByTarget[platform]?.includes(meta.language) ? [{
            lang, language: meta.language, platform, device: null, format, label: profile.label,
            compilerSuffix: profile.extension.slice(1), maxBytes: profile.maxBytes, exportOnly: true
        }] : [];
    });
};

function validLinuxExport (bytes, {machine, littleEndian}) {
    if (bytes.length < 52 || bytes[0] !== 0x7f || bytes[1] !== 69 || bytes[2] !== 76 || bytes[3] !== 70 ||
        bytes[4] !== 1 || bytes[5] !== (littleEndian ? 1 : 2) || bytes[6] !== 1) return false;
    const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const word = at => header.getUint16(at, littleEndian);
    const long = at => header.getUint32(at, littleEndian);
    const entry = long(24), table = long(28), count = word(44);
    if (word(16) !== 2 || word(18) !== machine || long(20) !== 1 || word(40) !== 52 ||
        word(42) !== 32 || !count || table < 52 || table + count * 32 > bytes.length) return false;
    let executableEntry = false;
    for (let index = 0; index < count; index++) {
        const segment = table + index * 32;
        if (long(segment) !== 1) continue;
        const offset = long(segment + 4), start = long(segment + 8);
        const fileSize = long(segment + 16), memorySize = long(segment + 20);
        if (fileSize > memorySize || offset + fileSize > bytes.length || start + memorySize > 0x100000000) return false;
        if ((long(segment + 24) & 1) && entry >= start && entry < start + fileSize) executableEntry = true;
    }
    return executableEntry;
}

function checkExportArtifact (route, bytes) {
    const starts = (...signature) => signature.every((value, index) => bytes[index] === value);
    const valid = {
        mcs51: () => /^:[0-9A-Fa-f]+/.test(new TextDecoder().decode(bytes)) &&
            new TextDecoder().decode(bytes.subarray(-32)).trimEnd().endsWith(':00000001FF'),
        minix68k: () => starts(4, 16, 3, 1), osx386: () => starts(0xce, 0xfa, 0xed, 0xfe, 7, 0, 0, 0),
        osxppc: () => starts(0xfe, 0xed, 0xfa, 0xce, 0, 0, 0, 18),
        pdpv7: () => starts(7, 1), rpi: () => bytes.length % 4 === 0
    };
    const linux = linuxExportTargets[route.platform];
    if (!(linux ? validLinuxExport(bytes, linux) : bytes.length >= 20 && valid[route.platform]())) {
        throw new Error(`ACK returned an invalid ${route.label} artifact.`);
    }
}

export const ackUsesPackagedCompiler = route => ackWasmLanguagesByTarget[route.platform]?.includes(route.language) === true &&
    metaFor(route.lang)?.language === route.language;

export const ackProfileLabel = (route, locale = 'en') => {
    const compiler = ackUsesPackagedCompiler(route) ?
        (locale === 'de' ? 'in der App, WASM' : 'in-app WASM') :
        (locale === 'de' ? 'Compiler-Dienst' : 'hosted compiler');
    return `ACK (${compiler}) · ${route.label}`;
};

const enabledRoute = route => (!route.guest || remoteMachineImagesAllowed()) && (ackUsesPackagedCompiler(route) ||
    Boolean(!metaFor(route.lang)?.targets && route.abi && endpoint && remoteToolchainsAllowed() && enabled.has(`${route.platform}:${route.language}`)));

export const ackAvailableRoutes = (lang, device) => ackRoutesFor(lang, device).filter(enabledRoute);

export const ackRouteAvailable = (lang, device, platform) =>
    ackAvailableRoutes(lang, device).some(route => route.device === device && (!platform || route.platform === platform));

export const ackInAppRoutes = lang => ackAvailableRoutes(lang)
    .filter(route => !route.requiresMachine)
    .sort((left, right) => Number(ackUsesPackagedCompiler(right)) - Number(ackUsesPackagedCompiler(left)));

const base64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

// The packaged toolchain has to initialize its virtual filesystem before the first stage.
const packagedCompileTimeoutMs = 90000;

const loadPackagedCompiler = () => import(/* webpackIgnore: true */ new URL('static/ack-wasm-cpm/ack.mjs',
    globalThis.document?.baseURI || globalThis.location?.href).href);

export async function compileAck (source, route, options = {}) {
    const {fetcher = globalThis.fetch, url = endpoint, signal, onProgress,
        loadCompiler = loadPackagedCompiler, optimize = 1} = options;
    const expected = route && (route.exportOnly ?
        ackArtifactExportRoutes(route.lang).find(candidate => candidate.platform === route.platform) :
        ackRouteFor(route.lang, route.device, route.platform));
    if (!expected) throw new Error('This ACK compiler route is unavailable.');
    if (typeof source !== 'string' || !source.trim()) throw new Error('Write a program first.');
    const {language, platform, cpu, abi} = expected;
    // These frontends consume line endings as source tokens.
    const text = ['basic', 'fortran', 'occam', 'algol68'].includes(language) && !source.endsWith('\n') ? `${source}\n` : source;
    if (new TextEncoder().encode(text).byteLength > 512 * 1024) throw new Error('ACK source exceeds 512 KiB.');
    assertAckSourceProfile(source, expected, {filename: options.filename});
    const format = ackArtifactFormat(expected);
    const limit = expected.maxBytes || {bin: 0x8000, com: 0xff00, img: 0x10000, exe: 256 * 1024, elf: 1024 * 1024, ihx: 256 * 1024}[format];
    if (!Object.hasOwn(options, 'url') && ackUsesPackagedCompiler(expected)) {
        const {createCompiler} = await loadCompiler();
        signal?.throwIfAborted();
        const compiler = createCompiler({timeoutMs: packagedCompileTimeoutMs});
        try {
            const entry = `main.${metaFor(expected.lang).suffix}`;
            const output = `program.${expected.compilerSuffix || format}`;
            const result = await compiler.compile({language, files: {[entry]: text}, entrypoints: [entry],
                output, optimize, ...(ackWasmSupportsTargets && {target: platform})}, {signal, onProgress});
            const {artifact} = result;
            if (result.language !== language || result.filename !== output ||
                (ackWasmSupportsTargets && result.target !== platform) ||
                !(artifact instanceof Uint8Array) || artifact.length < 1 || artifact.length > limit) {
                throw new Error(`ACK WASM returned an invalid ${expected.label} executable.`);
            }
            if (platform === 'emvm') {
                validateEmvmImage(artifact);
                return artifact;
            }
            if (isAckFullEm(platform)) {
                validateAckEmImage(artifact, platform);
                return artifact;
            }
            if (expected.exportOnly || format === 'out') {
                checkExportArtifact(expected, artifact);
                return artifact;
            }
            if (format === 'img' && (artifact.length < 512 || artifact[510] !== 0x55 || artifact[511] !== 0xaa)) {
                throw new Error('ACK returned a floppy without a valid boot sector.');
            }
            if (format === 'exe' && (artifact.length < 64 || artifact[0] !== 0x4d || artifact[1] !== 0x5a)) {
                throw new Error('ACK returned an invalid DOS executable.');
            }
            if (format === 'elf' && (artifact.length < 52 || artifact[0] !== 0x7f ||
                artifact[1] !== 0x45 || artifact[2] !== 0x4c || artifact[3] !== 0x46)) {
                throw new Error('ACK returned an invalid Linux ELF executable.');
            }
            if (expected.platform === 'mcs51') validate8051Hex(new TextDecoder().decode(artifact));
            else if (format === 'ihx') ackFirmware(expected, artifact);
            return artifact;
        } finally {
            compiler.dispose();
        }
    }
    if (metaFor(expected.lang)?.targets || !abi || !url || !remoteToolchainsAllowed()) throw new Error('This ACK compiler route is unavailable.');
    const response = await fetcher(url, {
        method: 'POST', headers: {'Content-Type': 'application/json'}, signal,
        body: JSON.stringify({source: text, language, platform})
    });
    let result;
    try {
        result = await response.json();
    } catch {
        throw new Error(`ACK compiler returned an invalid response (HTTP ${response.status}).`);
    }
    if (!response.ok || !result?.success) {
        const diagnostics = (result?.errors || []).map(item => typeof item === 'string' ? item :
            [item.line && `Line ${item.line}`, item.message].filter(Boolean).join(': ')).filter(Boolean);
        throw new Error(diagnostics.join('\n') || result?.error || `ACK compiler HTTP ${response.status}`);
    }
    if (result.language !== language || result.platform !== platform || result.cpu !== cpu || result.abi !== abi ||
        result.format !== format || result.stage !== 'compile' || !Number.isInteger(result.bytes) ||
        result.bytes < 1 || result.bytes > limit || typeof result.base64 !== 'string' ||
        result.base64.length !== Math.ceil(result.bytes / 3) * 4 || !base64.test(result.base64)) {
        throw new Error('ACK returned a binary for an unexpected language, machine or format.');
    }
    const bytes = Uint8Array.from(atob(result.base64), char => char.charCodeAt(0));
    if (bytes.length !== result.bytes) throw new Error('ACK returned an invalid binary size.');
    return bytes;
}

export const ackFirmware = (route, artifact, project) => {
    const clock = String(project?.device).toLowerCase() === route.device ? Number(project.clock) : 0;
    const detail = stcAssemblyFirmware({target: route.device, bytes: artifact}, clock || 11059200, route.flashBytes);
    detail.firmware.focusController = true;
    return detail;
};

// ACK emits the used sectors only. The PC bench and exported floppy both
// need the full 40-cylinder, 2-head, 9-sector disk.
export function ackDiskImage (artifact) {
    const image = new Uint8Array(360 * 1024);
    image.set(artifact);
    return image;
}

export const ackMachineConfig = route => {
    const format = ackArtifactFormat(route);
    const slot = {bin: 'rom', com: 'com', img: 'disk'}[format];
    if (!slot) throw new Error('This ACK target requires the firmware runner.');
    return {
        id: `ack-${route.language}-${route.platform}`, title: `ACK · ${route.label}`,
        machine: route.device, executionMode: 'functional',
        cpu: {variant: route.device === 'z80' ? 'z80' : '8086'},
        slots: {[slot]: {url: `local-media:ack.${format}`}}, bootOrder: [slot], widgets: [],
        ...(slot === 'rom' && {machineConfig: {
            clockHz: 4_000_000,
            latchConsole: 'latch1',
            regions: [{kind: 'rom', start: 0, end: 0x7fff}, {kind: 'ram', start: 0x8000, end: 0xffff}],
            ports: [{kind: 'latch', name: 'latch1', at: 0}, {kind: 'buffer', name: 'buf1', at: 0}]
        }}),
        provenance: {language: route.language, compilerTarget: route.platform}
    };
};
