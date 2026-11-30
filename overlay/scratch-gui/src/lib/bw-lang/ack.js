// SPDX-License-Identifier: BSD-3-Clause
import {remoteToolchainsAllowed} from '../distribution-policy.js';

export const ACK_SOURCE_LANGUAGES = Object.freeze({
    pascal: {label: 'Pascal', suffix: 'pas', language: 'pascal'},
    modula2: {label: 'Modula-2', suffix: 'mod', language: 'modula2'},
    'ack-basic': {label: 'ACK BASIC', suffix: 'bas', language: 'basic'}
});

export const ACK_PLATFORMS = Object.freeze({
    msdos86: {device: 'i8086', cpu: 'i8086', abi: 'dos', label: 'DOS 8086'},
    cpm: {device: 'z80', cpu: 'i8080', abi: 'cpm', label: 'CP/M (8080)'}
});

const metaFor = lang => lang === 'c' ? {language: 'c', label: 'C'} : ACK_SOURCE_LANGUAGES[lang];
let endpoint = null;
let profiles = '';
try {
    endpoint = process.env.BW_ACK_COMPILE_ENDPOINT || null;
    profiles = process.env.BW_ACK_COMPILE_PROFILES || '';
} catch { /* Standalone browser harnesses have no build environment. */ }
const enabled = new Set(profiles.split(',').map(key => key.trim()));

export const isAckSourceLanguage = lang => Object.hasOwn(ACK_SOURCE_LANGUAGES, lang);

export const ackRouteFor = (lang, device) => {
    const meta = metaFor(lang);
    if (!meta) return null;
    const match = Object.entries(ACK_PLATFORMS).find(([, info]) => info.device === device);
    return match && {lang, language: meta.language, platform: match[0], ...match[1]};
};

export const ackRouteAvailable = (lang, device) => {
    const route = ackRouteFor(lang, device);
    return Boolean(route && endpoint && remoteToolchainsAllowed() && enabled.has(`${route.platform}:${route.language}`));
};

export const ackInAppRoutes = lang => Object.values(ACK_PLATFORMS)
    .filter(({device}) => ackRouteAvailable(lang, device)).map(({device}) => ackRouteFor(lang, device));

const base64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

export async function compileAck (source, route, {fetcher = globalThis.fetch, url = endpoint, signal} = {}) {
    const expected = route && ackRouteFor(route.lang, route.device);
    if (!url || !remoteToolchainsAllowed() || !expected) throw new Error('This ACK compiler route is unavailable.');
    if (typeof source !== 'string' || !source.trim()) throw new Error('Write a program first.');
    const {language, platform, cpu, abi} = expected;
    // The BASIC scanner needs an end-of-line token even on the final editor line.
    const text = language === 'basic' && !source.endsWith('\n') ? `${source}\n` : source;
    if (new TextEncoder().encode(text).byteLength > 512 * 1024) throw new Error('ACK source exceeds 512 KiB.');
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
        result.format !== 'com' || result.stage !== 'compile' || !Number.isInteger(result.bytes) ||
        result.bytes < 1 || result.bytes > 0xff00 || typeof result.base64 !== 'string' ||
        result.base64.length !== Math.ceil(result.bytes / 3) * 4 || !base64.test(result.base64)) {
        throw new Error('ACK returned a binary for an unexpected language, machine or format.');
    }
    const bytes = Uint8Array.from(atob(result.base64), char => char.charCodeAt(0));
    if (bytes.length !== result.bytes) throw new Error('ACK returned an invalid binary size.');
    return bytes;
}

export const ackMachineConfig = route => ({
    id: `ack-${route.language}-${route.platform}`, title: `ACK · ${route.label}`,
    machine: route.device, executionMode: 'functional',
    cpu: {variant: route.platform === 'cpm' ? 'z80' : '8086'},
    slots: {com: {url: 'local-media:ack.com'}}, bootOrder: ['com'], widgets: [],
    provenance: {language: route.language, compilerTarget: route.platform}
});
