// SPDX-License-Identifier: BSD-3-Clause
import {ackWasmLanguagesByTarget, ackWasmSupportsTargets} from './ack-packaged-profiles.js';
import {remoteToolchainsAllowed} from '../distribution-policy.js';

export const ACK_SOURCE_LANGUAGES = Object.freeze({
    pascal: {label: 'Pascal', suffix: 'pas', language: 'pascal'},
    modula2: {label: 'Modula-2', suffix: 'mod', language: 'modula2'},
    'ack-basic': {label: 'ACK BASIC', suffix: 'bas', language: 'basic'}
});

export const ACK_PLATFORMS = Object.freeze({
    cpm: {device: 'z80', cpu: 'i8080', abi: 'cpm', label: 'CP/M (8080)'},
    msdos86: {device: 'i8086', cpu: 'i8086', abi: 'dos', label: 'DOS 8086'},
    z80bench: {device: 'z80', cpu: 'i8080', abi: 'z80bench', label: 'Z80 bench ROM'}
});

const metaFor = lang => lang === 'c' ? {language: 'c', label: 'C', suffix: 'c'} : ACK_SOURCE_LANGUAGES[lang];
let endpoint = null;
let profiles = '';
try {
    endpoint = process.env.BW_ACK_COMPILE_ENDPOINT || null;
    profiles = process.env.BW_ACK_COMPILE_PROFILES || '';
} catch { /* Standalone browser harnesses have no build environment. */ }
const enabled = new Set(profiles.split(',').map(key => key.trim()));

export const isAckSourceLanguage = lang => Object.hasOwn(ACK_SOURCE_LANGUAGES, lang);

export const ackArtifactFormat = route => route.platform === 'z80bench' ? 'bin' : 'com';

export const ackActionPrefix = (route, device) => device ? (route.platform === 'z80bench' ? 'bw-ack-z80bench' : 'bw-ack') :
    `bw-ack-in-app-${route.platform}`;

const ackRoutesFor = (lang, device = null) => {
    const meta = metaFor(lang);
    if (!meta) return [];
    return Object.entries(ACK_PLATFORMS).filter(([, info]) => !device || info.device === device)
        .map(([platform, info]) => ({lang, language: meta.language, platform, ...info}));
};

export const ackRouteFor = (lang, device, platform) => device ?
    (ackRoutesFor(lang, device).find(route => !platform || route.platform === platform) || null) : null;

export const ackUsesPackagedCompiler = route => ackWasmLanguagesByTarget[route.platform]?.includes(route.language) === true &&
    metaFor(route.lang)?.language === route.language;

export const ackProfileLabel = (route, locale = 'en') => {
    const compiler = ackUsesPackagedCompiler(route) ?
        (locale === 'de' ? 'in der App, WASM' : 'in-app WASM') :
        (locale === 'de' ? 'Compiler-Dienst' : 'hosted compiler');
    return `ACK (${compiler}) · ${route.label}`;
};

const enabledRoute = route => ackUsesPackagedCompiler(route) ||
    Boolean(endpoint && remoteToolchainsAllowed() && enabled.has(`${route.platform}:${route.language}`));

export const ackAvailableRoutes = (lang, device) => ackRoutesFor(lang, device).filter(enabledRoute);

export const ackRouteAvailable = (lang, device, platform) =>
    Boolean(device && ackAvailableRoutes(lang, device).some(route => !platform || route.platform === platform));

export const ackInAppRoutes = lang => ackAvailableRoutes(lang)
    .sort((left, right) => Number(ackUsesPackagedCompiler(right)) - Number(ackUsesPackagedCompiler(left)));

const base64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

const loadPackagedCompiler = () => import(/* webpackIgnore: true */ new URL('static/ack-wasm-cpm/ack.mjs',
    globalThis.document?.baseURI || globalThis.location?.href).href);

export async function compileAck (source, route, options = {}) {
    const {fetcher = globalThis.fetch, url = endpoint, signal, loadCompiler = loadPackagedCompiler} = options;
    const expected = route && ackRouteFor(route.lang, route.device, route.platform);
    if (!expected) throw new Error('This ACK compiler route is unavailable.');
    if (typeof source !== 'string' || !source.trim()) throw new Error('Write a program first.');
    const {language, platform, cpu, abi} = expected;
    // The BASIC scanner needs an end-of-line token even on the final editor line.
    const text = language === 'basic' && !source.endsWith('\n') ? `${source}\n` : source;
    if (new TextEncoder().encode(text).byteLength > 512 * 1024) throw new Error('ACK source exceeds 512 KiB.');
    const format = ackArtifactFormat(expected);
    const limit = format === 'bin' ? 0x8000 : 0xff00;
    if (!Object.hasOwn(options, 'url') && ackUsesPackagedCompiler(expected)) {
        const {createCompiler} = await loadCompiler();
        signal?.throwIfAborted();
        const compiler = createCompiler();
        try {
            const entry = `main.${metaFor(expected.lang).suffix}`;
            const output = `program.${format}`;
            const result = await compiler.compile({language, files: {[entry]: text}, entrypoints: [entry],
                output, optimize: 1, ...(ackWasmSupportsTargets && {target: platform})}, {signal});
            const {artifact} = result;
            if (result.language !== language || result.filename !== output ||
                (ackWasmSupportsTargets && result.target !== platform) ||
                !(artifact instanceof Uint8Array) || artifact.length < 1 || artifact.length > limit) {
                throw new Error(`ACK WASM returned an invalid ${expected.label} executable.`);
            }
            return artifact;
        } finally {
            compiler.dispose();
        }
    }
    if (!url || !remoteToolchainsAllowed()) throw new Error('This ACK compiler route is unavailable.');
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

export const ackMachineConfig = route => {
    const format = ackArtifactFormat(route);
    const slot = format === 'bin' ? 'rom' : 'com';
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
