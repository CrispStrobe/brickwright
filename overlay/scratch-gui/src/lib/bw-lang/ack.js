// SPDX-License-Identifier: BSD-3-Clause
import {ackWasmArtifactProfiles, ackWasmExternalEm22Targets, ackWasmExternalEm44Targets,
    ackWasmLanguagesByTarget, ackWasmSupportsTargets} from './ack-packaged-profiles.js';
import {ACK_EM_MAX_IMAGE_BYTES, ACK_EM_MODELS, validateAckEmImage} from '../../../static/ack-em22/runtime.mjs';
import {EMVM_MAX_IMAGE_BYTES, validateEmvmImage} from '../../../static/ack-emvm/runtime.mjs';
import {PDP11_DEVICE, PDP11_LABEL, PDP11_PROGRAM_MAX_BYTES, validatePdp11Program} from './ack-pdp11.js';
import {ACK_8052_DEVICE, ACK_8052_LABEL} from './ack-8052.js';
import {stcAssemblyFirmware, validate8051Hex} from '../bw-asm/stc-image.js';
import {assertAckSourceProfile} from './ack-source-profile.js';
import {ACK_PASCAL_C89_PROVIDER} from './ack-ids.js';
import {remoteMachineImagesAllowed, remoteToolchainsAllowed} from '../distribution-policy.js';

const emTargets = Object.keys(ACK_EM_MODELS);
export const isAckEm = platform => platform === 'emvm' || Object.hasOwn(ACK_EM_MODELS, platform);

export const ACK_SOURCE_LANGUAGES = Object.freeze({
    pascal: {label: 'Pascal', suffix: 'pas', language: 'pascal'},
    modula2: {label: 'Modula-2', suffix: 'mod', language: 'modula2'},
    'ack-basic': {label: 'ACK BASIC', suffix: 'bas', language: 'basic'},
    fortran: {label: 'Fortran', suffix: 'f', language: 'fortran', targets: ['cpm', 'msdos86', 'msdos386', ...emTargets, 'linux68k']},
    occam: {label: 'Occam', suffix: 'ocm', language: 'occam', targets: ['cpm', 'msdos86', 'msdos386', ...emTargets, 'linux68k']},
    algol68: {label: 'Algol 68S', suffix: 'a68', language: 'algol68', targets: ['em24', 'em44', 'linux68k']},
    'ack-em22': {label: 'EM22', suffix: 'e', language: 'em', model: 'em22', targets: ackWasmExternalEm22Targets},
    'ack-em44': {label: 'EM44', suffix: 'e', language: 'em', model: 'em44', targets: ackWasmExternalEm44Targets}
});

export const ackExternalEmSourceLanguage = source => {
    const header = source.slice(0, 4096).split('\n').map(line => line.trim())
        .find(line => line && !line.startsWith('#'));
    const sizes = /^mes[ \t]+2[ \t]*,[ \t]*(\d+)[ \t]*,[ \t]*(\d+)$/.exec(header || '');
    if (!sizes) return null;
    return Object.entries(ACK_SOURCE_LANGUAGES).find(([, profile]) =>
        profile.model === `em${Number(sizes[1])}${Number(sizes[2])}`)?.[0] ?? null;
};

const stcPlatform = (device, label, flashBytes, languages) => ({
    device, label, format: 'ihx', execution: '8051 firmware', flashBytes, languages
});

export const ACK_PLATFORMS = Object.freeze({
    cpm: {device: 'z80', cpu: 'i8080', abi: 'cpm', label: 'CP/M (8080)', format: 'com', execution: 'Native .COM'},
    msdos86: {device: 'i8086', cpu: 'i8086', abi: 'dos', label: 'DOS 8086', format: 'com', execution: 'Native .COM'},
    z80bench: {device: 'z80', cpu: 'i8080', abi: 'z80bench', label: 'Z80 bench ROM', format: 'bin', execution: 'Native ROM'},
    eater65c02: {device: 'eater6502', label: 'Eater 65C02 VIA console', format: 'rom',
        maxBytes: 0x8000, execution: '65C02 ROM · VIA serial', languages: ['c', 'pascal'], requiresMachine: true},
    z80native: {device: 'z80', cpu: 'z80', label: 'Z80 bench ROM (Z80)', format: 'bin',
        maxBytes: 0x8000, execution: 'Native Z80 ROM', languages: ['c', 'pascal', 'modula2']},
    ...Object.fromEntries(emTargets.map(platform => [platform, {
        device: null, label: `${platform.toUpperCase()} console`, format: 'out', maxBytes: ACK_EM_MAX_IMAGE_BYTES,
        execution: 'ACK EM interpreter with floating point',
        languages: ACK_SOURCE_LANGUAGES[`ack-${platform}`]?.targets.includes(platform) ?
            [...ackWasmLanguagesByTarget[platform], 'em'] : ackWasmLanguagesByTarget[platform]
    }])),
    emvm: {device: null, label: 'EMVM console', format: 'out', maxBytes: EMVM_MAX_IMAGE_BYTES,
        execution: 'EMVM · 16-bit integer bytecode console', languages: ['c', 'pascal', 'modula2', 'basic']},
    linux68k: {device: null, linuxCpu: 68040, label: 'Linux 68K console', format: 'elf', compilerSuffix: 'exe',
        maxBytes: 1024 * 1024, execution: 'Musashi · Linux ELF console'},
    linux68000: {device: null, linuxCpu: 68000, label: 'Linux Motorola 68000 console', format: 'elf', compilerSuffix: 'exe',
        maxBytes: 1024 * 1024, execution: 'Musashi · Linux ELF console', languages: ['c', 'pascal', 'modula2']},
    msdos386: {device: 'i80386', label: 'FreeDOS 386 (DPMI)', format: 'exe', execution: 'DPMI .EXE', guest: true},
    pc86: {device: 'i8086', label: 'PC/XT boot floppy', format: 'img', execution: 'Bootable floppy'},
    pdpv7: {device: PDP11_DEVICE, label: PDP11_LABEL, format: 'out', maxBytes: PDP11_PROGRAM_MAX_BYTES,
        languages: ['c', 'pascal', 'modula2', 'basic'], execution: 'Open SIMH · RL02 guest console', requiresMachine: true},
    mcs51: {device: ACK_8052_DEVICE, label: ACK_8052_LABEL, format: 'ihx',
        execution: 'Standard 8052 UART console', requiresMachine: true, languages: ['c', 'pascal', 'modula2', 'basic']},
    stc12: stcPlatform('stc12c5a60s2', 'STC12C5A60S2 (limited RAM)', 60 * 1024, ['c', 'pascal']),
    stc15: stcPlatform('stc15f2k60s2', 'STC15F2K60S2 (limited RAM)', 60 * 1024),
    stc15w: stcPlatform('stc15w408as', 'STC15W408AS (compact)', 8185, ['c', 'pascal']),
    stc89: stcPlatform('stc89c52rc', 'STC89C52RC (compact)', 8192, ['c', 'pascal'])
});

// The Fortran DOS386 route's label qualifies what the route can do rather than
// naming a target, so unlike the target labels above it is prose and carries
// its German; ackProfileLabel picks it.
const FORTRAN_DOS386_LABEL = Object.freeze({en: 'FreeDOS 386 (integer and text)', de: 'FreeDOS 386 (Ganzzahlen und Text)'});

const metaFor = lang => lang === 'c' ? {language: 'c', label: 'C', suffix: 'c'} : ACK_SOURCE_LANGUAGES[lang];
/** The file name the packaged compiler records for a one-file program (FIL of its line stops). */
export const ackEntryFile = lang => metaFor(lang) ? `main.${metaFor(lang).suffix}` : null;
// em_int line stops name the file from the frontend's FIL record. ACK BASIC
// and Algol 68S record line numbers but no file, so their stops report
// "<unknown>"; runtime libraries built without -NL emit no line events, so
// such a stop is on the program. Fortran runs through f2c: its line numbers
// belong to a temporary C file and cannot be shown in the editor.
const NAMELESS_LINE_LANGUAGES = new Set(['basic', 'algol68']);
const UNMAPPED_LINE_LANGUAGES = new Set(['em', 'fortran']);
/** Routes whose programs can run under em_int source line stops. */
export const ackEmSourceDebuggable = route => Boolean(route && ['em22', 'em44'].includes(route.platform) &&
    metaFor(route.lang) && !UNMAPPED_LINE_LANGUAGES.has(metaFor(route.lang).language));
/** Is an em_int line stop on the editor's text for an ACK source language? */
export const ackLineStopAuthored = lang => {
    const entry = ackEntryFile(lang);
    const nameless = NAMELESS_LINE_LANGUAGES.has(metaFor(lang)?.language);
    return at => at.file === entry || (nameless && at.file === '<unknown>');
};
const packagedLanguageAvailable = (platform, meta) => meta.model ?
    meta.targets.includes(platform) : ackWasmLanguagesByTarget[platform]?.includes(meta.language) === true;
let endpoint = null;
let profiles = '';
try {
    endpoint = process.env.BW_ACK_COMPILE_ENDPOINT || null;
    profiles = process.env.BW_ACK_COMPILE_PROFILES || '';
} catch { /* Standalone browser harnesses have no build environment. */ }
const enabled = new Set(profiles.split(',').map(key => key.trim()));

export const isAckSourceLanguage = lang => Object.hasOwn(ACK_SOURCE_LANGUAGES, lang);

export const ackArtifactFormat = route => route.exportOnly ? route.format : ACK_PLATFORMS[route.platform]?.format;

export const ackActionPrefix = (route, device) => {
    if (!device) return `bw-ack-in-app-${route.platform}`;
    return ['pc86', 'z80bench', 'eater65c02', 'z80native'].includes(route.platform) ? `bw-ack-${route.platform}` : 'bw-ack';
};

const ackRoutesFor = (lang, device = null) => {
    const meta = metaFor(lang);
    if (!meta) return [];
    const routes = Object.entries(ACK_PLATFORMS).filter(([platform, info]) => (!device || info.device === device) &&
        (!meta.targets || meta.targets.includes(platform)) &&
        (!meta.model || platform === meta.model) &&
        (!info.languages || info.languages.includes(meta.language)))
        .map(([platform, info]) => ({lang, language: meta.language, platform, ...info,
            ...(lang === 'fortran' && platform === 'msdos386' ?
                {label: FORTRAN_DOS386_LABEL.en, labelDe: FORTRAN_DOS386_LABEL.de} : {})}));
    if (!device && meta.model === 'em22') {
        if (packagedLanguageAvailable('cpm', meta)) {
            const cpm = ACK_PLATFORMS.cpm;
            // The program loads at 0x0100 below the resident CCP at 0xe400.
            routes.push({lang, language: meta.language, platform: 'cpm', device: null, bootDevice: cpm.device,
                label: cpm.label, maxBytes: 0xe400 - 0x0100});
        }
        for (const artifact of ackArtifactExportRoutes(lang)) {
            const {device: bootDevice, label} = ACK_PLATFORMS[artifact.platform];
            routes.push({...artifact, bootDevice, exportOnly: false, label});
        }
    }
    return routes;
};

export const ackRouteFor = (lang, device, platform) => {
    if (!device && !platform) return null;
    return ackRoutesFor(lang, device).find(route => route.device === device && (!platform || route.platform === platform)) || null;
};

const linuxExportTargets = Object.freeze({
    linux386: {machine: 3, littleEndian: true},
    linuxmips: {machine: 8, littleEndian: true},
    linuxppc: {machine: 20, littleEndian: false}
});

export const ackArtifactExportRoutes = lang => {
    const meta = metaFor(lang);
    if (!meta) return [];
    const destinations = meta.model === 'em22' ? ['pc86', 'msdos86'] : Object.keys(linuxExportTargets);
    return destinations.flatMap(platform => {
        const profile = ackWasmArtifactProfiles[platform];
        return profile && packagedLanguageAvailable(platform, meta) ? [{
            lang, language: meta.language, platform, device: null, format: ACK_PLATFORMS[platform]?.format || 'elf',
            label: profile.label, compilerSuffix: profile.extension.slice(1),
            maxBytes: platform === 'msdos86' ? Math.min(0xff00, profile.maxBytes) : profile.maxBytes, exportOnly: true
        }] : [];
    });
};

export const validAckPc86Image = bytes =>
    bytes.length > 512 && bytes.length <= 512 + 0x10000 && bytes[510] === 0x55 && bytes[511] === 0xaa;

export const validAckDosCom = bytes => {
    const header = String.fromCharCode(...bytes.subarray(0, 4));
    return bytes.length > 0 && bytes.length <= 0xff00 &&
        !header.startsWith('MZ') && !header.startsWith('ZM') && header !== '\x7fELF';
};

export function validAckLinuxExport (bytes, platform) {
    if (!Object.hasOwn(linuxExportTargets, platform)) return false;
    const {machine, littleEndian} = linuxExportTargets[platform];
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

export const ackUsesPackagedCompiler = route => {
    const meta = metaFor(route.lang);
    return Boolean(meta && meta.language === route.language && packagedLanguageAvailable(route.platform, meta));
};

export const ackProfileLabel = (route, locale = 'en') => {
    const compiler = ackUsesPackagedCompiler(route) ?
        (locale === 'de' ? 'in der App, WASM' : 'in-app WASM') :
        (locale === 'de' ? 'Compiler-Dienst' : 'hosted compiler');
    return `ACK (${compiler}) · ${(locale === 'de' && route.labelDe) || route.label}`;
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

function expectedAckRoute (route) {
    const expected = route && (route.exportOnly && route.device === null ?
        ackArtifactExportRoutes(route.lang).find(candidate => candidate.platform === route.platform) :
        ackRouteFor(route.lang, route.device, route.platform));
    if (!expected) throw new Error('This ACK compiler route is unavailable.');
    return expected;
}

function prepareAckSource (source, expected, filename) {
    if (typeof source !== 'string' || !source.trim()) throw new Error('Write a program first.');
    // These frontends consume line endings as source tokens.
    const text = ['basic', 'fortran', 'occam', 'algol68'].includes(expected.language) && !source.endsWith('\n') ? `${source}\n` : source;
    if (new TextEncoder().encode(text).byteLength > 512 * 1024) throw new Error('ACK source exceeds 512 KiB.');
    assertAckSourceProfile(source, expected, {filename});
    return text;
}

const ackArtifactLimit = (route, format) =>
    route.maxBytes || {bin: 0x8000, com: 0xff00, img: 0x10000, exe: 256 * 1024, ihx: 256 * 1024}[format];

export {ACK_PASCAL_C89_PROVIDER};
export async function ackPascalC89Available (loadCompiler = loadPackagedCompiler) {
    const {getCompilerCapabilities} = await loadCompiler();
    if (!getCompilerCapabilities) return false;
    const caps = await getCompilerCapabilities();
    const em44 = caps.targetDetails?.em44;
    return em44?.pascalCProviderVersion === 1 && em44.languages?.includes('pascal') &&
        em44.languages?.includes('c') && em44.runner === 'em';
}

async function compilePackagedAck (files, entrypoints, expected, options, mixedRequest, debugSymbols = false) {
    const {signal, onProgress, optimize = 1, loadCompiler = loadPackagedCompiler} = options;
    const {language, platform} = expected;
    const format = ackArtifactFormat(expected);
    const limit = ackArtifactLimit(expected, format);
    const {createCompiler} = await loadCompiler();
    signal?.throwIfAborted();
    const compiler = createCompiler({timeoutMs: packagedCompileTimeoutMs});
    try {
        const output = mixedRequest?.output || `program.${expected.compilerSuffix || format}`;
        const model = language === 'em' ? {model: metaFor(expected.lang).model, runtime: 'c'} : {};
        // lineNumbers (ack -NL) gives em_int line stops for source debugging.
        const lines = options.lineNumbers && language !== 'em' && {lineNumbers: true};
        const request = mixedRequest ? {...mixedRequest, files, ...lines} : {language, ...model, files, entrypoints,
            output, optimize, ...(ackWasmSupportsTargets && {target: platform}), ...lines,
            ...(debugSymbols && {debugSymbols})};
        const result = await compiler.compile(request, {signal, onProgress});
        if (mixedRequest) {
            const actual = result.pascalProvider;
            const requested = mixedRequest.pascalProvider;
            if (!actual || actual.id !== requested.id || actual.schemaVersion !== requested.schemaVersion ||
                actual.model !== requested.model || !Array.isArray(actual.sources) ||
                actual.sources.length !== requested.sources.length ||
                actual.sources.some((name, index) => name !== requested.sources[index])) {
                throw new Error('ACK returned a different Pascal provider.');
            }
        }
        signal?.throwIfAborted();
        const {artifact} = result;
        if (result.language !== language || result.filename !== output ||
            (ackWasmSupportsTargets && result.target !== platform) ||
            !(artifact instanceof Uint8Array) || artifact.length < 1 || artifact.length > limit) {
            throw new Error(`ACK WASM returned an invalid ${expected.label} executable.`);
        }
        if (platform === 'emvm') validateEmvmImage(artifact);
        else if (isAckEm(platform)) validateAckEmImage(artifact, platform);
        if (platform === 'pc86' && language === 'em' && !validAckPc86Image(artifact)) {
            throw new Error('ACK returned an invalid PC/XT boot image.');
        }
        if (platform === 'msdos86' && language === 'em' && !validAckDosCom(artifact)) {
            throw new Error('ACK returned an invalid DOS .COM program.');
        }
        if (expected.exportOnly) {
            if (format === 'elf' && !validAckLinuxExport(artifact, platform)) {
                throw new Error(`ACK returned an invalid ${expected.label} ELF executable.`);
            }
            return artifact;
        }
        if (format === 'elf' && (artifact.length < 52 ||
            ![0x7f, 0x45, 0x4c, 0x46, 1, 2, 1].every((byte, index) => artifact[index] === byte) ||
            artifact[16] !== 0 || artifact[17] !== 2 || artifact[18] !== 0 || artifact[19] !== 4)) {
            throw new Error('ACK returned an invalid Linux 68K ELF executable.');
        }
        if (format === 'img' && (artifact.length < 512 || artifact[510] !== 0x55 || artifact[511] !== 0xaa)) {
            throw new Error('ACK returned a floppy without a valid boot sector.');
        }
        if (format === 'exe' && (artifact.length < 64 || artifact[0] !== 0x4d || artifact[1] !== 0x5a)) {
            throw new Error('ACK returned an invalid DOS executable.');
        }
        if (platform === 'eater65c02' && (artifact.length !== limit || artifact[0x7ffd] < 0x80)) {
            throw new Error('ACK returned an invalid Eater 65C02 ROM or reset vector.');
        }
        if (platform === 'pdpv7') validatePdp11Program(artifact);
        if (platform === 'mcs51') validate8051Hex(new TextDecoder().decode(artifact));
        else if (format === 'ihx') ackFirmware(expected, artifact);
        if (debugSymbols) {
            if (!result.debugSymbols) throw new Error('The installed ACK compiler did not return Pascal debug symbols.');
            return {artifact, pascalDebug: {request, debugSymbols: result.debugSymbols}};
        }
        return artifact;
    } finally {
        compiler.dispose();
    }
}

export async function compileAckProject (files, entrypoints, route, options = {}) {
    options.signal?.throwIfAborted();
    const expected = expectedAckRoute(route);
    if (!ackUsesPackagedCompiler(expected)) throw new Error('This offline ACK compiler route is unavailable.');
    const prepared = {...files};
    for (const entry of entrypoints) {
        if (!Object.hasOwn(prepared, entry)) throw new Error(`Missing project source: ${entry}`);
        prepared[entry] = prepareAckSource(prepared[entry], expected, entry);
    }
    return compilePackagedAck(prepared, entrypoints, expected, options);
}

/** Compile a single EM44 Pascal editor document for named value inspection. */
export async function compileAckPascalDebug (source, options = {}) {
    options.signal?.throwIfAborted();
    const route = expectedAckRoute(ackRouteFor('pascal', null, 'em44'));
    if (!ackUsesPackagedCompiler(route)) throw new Error('Pascal symbol inspection requires the packaged ACK compiler.');
    const entry = ackEntryFile('pascal');
    const text = prepareAckSource(source, route, entry);
    return compilePackagedAck({[entry]: text}, [entry], route,
        {...options, lineNumbers: true, optimize: 0}, undefined, true);
}

export async function compileAck (source, route, options = {}) {
    const {fetcher = globalThis.fetch, url = endpoint, signal} = options;
    signal?.throwIfAborted();
    const expected = expectedAckRoute(route);
    if (options.pascalProvider != null && options.pascalProvider !== 'standalone-pascal') {
        if (options.pascalProvider !== ACK_PASCAL_C89_PROVIDER || expected.lang !== 'pascal' ||
            expected.platform !== 'em44' || expected.device || Object.hasOwn(options, 'url') ||
            !ackUsesPackagedCompiler(expected) || !await ackPascalC89Available(options.loadCompiler)) {
            throw new Error('The C89 provider requires the installed ACK EM44 Pascal C provider v1.');
        }
        signal?.throwIfAborted();
        const {c89Files, c89Request} = await import('./crisplib-pascal-c89.js');
        const files = {...c89Files, 'checksum.p': prepareAckSource(source, expected, 'checksum.p')};
        return compilePackagedAck(files, c89Request.entrypoints, expected, options, c89Request);
    }
    const text = prepareAckSource(source, expected, options.filename);
    const {language, platform, cpu, abi} = expected;
    const format = ackArtifactFormat(expected);
    const limit = ackArtifactLimit(expected, format);
    if (!Object.hasOwn(options, 'url') && ackUsesPackagedCompiler(expected)) {
        const entry = `main.${metaFor(expected.lang).suffix}`;
        return compilePackagedAck({[entry]: text}, [entry], expected, options);
    }
    if (metaFor(expected.lang)?.targets || !abi || !url || !remoteToolchainsAllowed()) throw new Error('This ACK compiler route is unavailable.');
    const response = await fetcher(url, {
        method: 'POST', headers: {'Content-Type': 'application/json'}, signal,
        body: JSON.stringify({source: text, language, platform})
    });
    signal?.throwIfAborted();
    let result;
    try {
        result = await response.json();
    } catch {
        signal?.throwIfAborted();
        throw new Error(`ACK compiler returned an invalid response (HTTP ${response.status}).`);
    }
    signal?.throwIfAborted();
    if (!response.ok || !result?.success) {
        const reported = result?.errors;
        const items = Array.isArray(reported) ? reported : [reported];
        const diagnostics = items.map(item => {
            if (typeof item === 'string') return item;
            if (typeof item?.message !== 'string' || !item.message) return '';
            return item.line ? `Line ${item.line}: ${item.message}` : item.message;
        }).filter(Boolean);
        const summary = typeof result?.error === 'string' ? result.error : '';
        throw new Error(diagnostics.join('\n') || summary || `ACK compiler HTTP ${response.status}`);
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
    const cpmGuest = route.platform === 'cpm' && route.bootDevice === 'z80';
    const slot = cpmGuest ? 'cpmsys' : {bin: 'rom', rom: 'rom', com: 'com', img: 'disk'}[format];
    if (!slot) throw new Error('This ACK target requires the firmware runner.');
    const machine = route.bootDevice ?? route.device;
    return {
        id: `ack-${route.language}-${route.platform}`, title: `ACK · ${route.label}`,
        machine, executionMode: 'functional',
        cpu: {variant: machine === 'eater6502' ? '6502' : machine === 'z80' ? 'z80' : '8086'},
        slots: {[slot]: {url: `local-media:ack.${format}`}}, bootOrder: [slot], widgets: [],
        ...(route.platform === 'eater65c02' && {machineConfig: 'ack-eater65c02'}),
        ...(format === 'bin' && {machineConfig: {
            clockHz: 4_000_000,
            latchConsole: 'latch1',
            regions: [{kind: 'rom', start: 0, end: 0x7fff}, {kind: 'ram', start: 0x8000, end: 0xffff}],
            ports: [{kind: 'latch', name: 'latch1', at: 0}, {kind: 'buffer', name: 'buf1', at: 0}]
        }}),
        provenance: {language: route.language, compilerTarget: route.platform, ...(cpmGuest && {cpmLaunch: 'ACK.COM'})}
    };
};
