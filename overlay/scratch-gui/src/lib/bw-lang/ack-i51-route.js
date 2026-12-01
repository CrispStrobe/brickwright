// SPDX-License-Identifier: BSD-3-Clause
/**
 * ACK as a second toolchain for the 8051 C compile route (ack I51-PLAN M6.2).
 *
 * Two ways to reach ACK, one result:
 *   - in this page: the browser ACK build. Its contract is the one ack's
 *     doc/WASM-I51.md (M5.4) defines, `compile({language, source, platform,
 *     defines})` returning the stc-compiler result shape. The ACK package this
 *     app already ships (static/ack-wasm-cpm, BSD, the same fork) is adapted to
 *     that contract by `i51FacadeFromPackage`, so either build plugs in.
 *   - the compiler service: stc-compiler's `/compile` with `toolchain: "ack"`
 *     (M6.1), which answers in the same stc-compiler shape.
 *
 * `normalizeAckResult` turns that shape into EXACTLY the object the in-page
 * SDCC route returns (sdcc-wasm/compiler.js, `compileWithToolchain`): the same
 * keys in the same order, with the same meaning — `hex` is Intel HEX text,
 * `base64` encodes that text, `bytes` is its length, `filename`/`format` name
 * an .ihx, and a failure is `{success: false, error}`. Every /compile caller
 * reads those fields; none of them can be allowed to learn which toolchain ran
 * by tripping over a field only one of them sets. test/c8051-routes.test.mjs
 * derives the SDCC shape from `compileWithToolchain` itself and compares.
 *
 * Which route is offered, and when, is not decided here: see
 * bw-matrix/c8051-routes.js (capability records and the level-5 gate).
 */
import {validate8051Hex} from '../bw-asm/stc-image.js';

export const ACK_HOSTED_URL = 'https://stc-compiler.vercel.app/compile';

// The suffix ACK's driver picks the front end by (ack/plat/*/descr).
const SUFFIX = Object.freeze({c: 'c', pascal: 'p', modula2: 'mod', basic: 'bas'});

const failure = error => ({success: false, error});

const bytesToBase64 = bytes => {
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
};

const base64ToText = text => new TextDecoder().decode(Uint8Array.from(atob(text), c => c.charCodeAt(0)));

/** `"main.c", line 3: message` — the form ACK's front ends and stc-compiler both use. */
export function ackDiagnostics (text) {
    const errors = [];
    for (const match of String(text || '').matchAll(/^"([^"]*)", line (\d+): (?:\(warning\) )?(.*)$/gm)) {
        errors.push({line: Number(match[2]), message: match[3].trim(), file: match[1]});
    }
    return errors;
}

const describe = raw => {
    const listed = (Array.isArray(raw.errors) ? raw.errors : []).map(item => (typeof item === 'string' ? item :
        [item && item.line ? `line ${item.line}` : '', item && item.message].filter(Boolean).join(': ')))
        .filter(Boolean);
    if (listed.length) return listed.join('; ');
    if (raw.error) return String(raw.error);
    const log = String(raw.log || '').trim().split('\n').filter(Boolean);
    return log.length ? log[log.length - 1] : 'ACK reported no diagnostic';
};

/**
 * stc-compiler / WASM-I51 result -> the in-page SDCC route's result.
 *
 * @param {object} raw `{success, hex?, base64, bytes, errors[], log, toolchain, listing?, symbols?...}`
 * @param {object} request the /compile request's `fosc`, `symbols`, `disassemble` and the part's `flashBytes`
 */
export function normalizeAckResult (raw, {fosc = 11059200, symbols = false, disassemble = false,
    flashBytes = 0x10000} = {}) {
    if (!raw || typeof raw !== 'object') return failure('ACK compilation failed: no result');
    if (raw.toolchain !== undefined && raw.toolchain !== 'ack') {
        return failure(`ACK compilation failed: the result came from '${raw.toolchain}', not ACK`);
    }
    if (raw.success !== true) return failure(`ACK compilation failed: ${describe(raw)}`);
    let hex;
    try {
        hex = typeof raw.hex === 'string' && raw.hex ? raw.hex : base64ToText(String(raw.base64 || ''));
        if (raw.base64 && base64ToText(raw.base64) !== hex) throw new Error('its hex and base64 fields disagree');
        validate8051Hex(hex, flashBytes);
    } catch (e) {
        return failure(`ACK compilation failed: unusable Intel HEX: ${e.message}`);
    }
    const encoded = new TextEncoder().encode(hex);
    const result = {success: true, hex, base64: bytesToBase64(encoded), bytes: encoded.length,
        filename: 'firmware.ihx', format: 'ihx', f_cpu: fosc};
    if (disassemble) {
        // The SDCC route fails a build whose listing is missing rather than
        // returning an image without one; the same here.
        const listing = raw.listing;
        if (!listing || typeof listing.asm !== 'string' || !listing.asm || !Array.isArray(listing.lineMap)) {
            return failure('ACK compilation failed: this ACK route produced no linked listing');
        }
        result.listing = listing;
        result.disassembly = listing.asm;
    }
    if (symbols) {
        result.symbols = raw.symbols || null;
        result.symbols_error = result.symbols ? null :
            (raw.symbols_error || 'this ACK route produced no symbol table');
    }
    return result;
}

/**
 * The ACK package this app ships (static/ack-wasm-cpm: `createCompiler()` ->
 * `compile({files, entrypoints, output, target})` -> `{artifact}`), presented
 * through the WASM-I51 contract. Defines become a prelude followed by `#line 1`
 * so diagnostics keep the user's line numbers.
 */
export function i51FacadeFromPackage ({createCompiler}) {
    return {
        async compile ({language = 'c', source, platform, defines = {}, optimize = true}) {
            const suffix = SUFFIX[language];
            if (!suffix) return {success: false, toolchain: 'ack', errors: [], log: `no ACK front end for ${language}`};
            const entry = `main.${suffix}`;
            const prelude = language === 'c' ? Object.entries(defines)
                .map(([name, value]) => `#ifndef ${name}\n#define ${name} ${value}\n#endif\n`).join('') : '';
            const text = prelude ? `${prelude}#line 1 "${entry}"\n${source}` : source;
            const compiler = createCompiler();
            try {
                const out = await compiler.compile({language, files: {[entry]: text}, entrypoints: [entry],
                    output: 'main.ihx', optimize: optimize ? 1 : 0, target: platform});
                const hex = new TextDecoder().decode(out.artifact);
                return {success: true, toolchain: 'ack', platform, language, hex,
                    base64: bytesToBase64(out.artifact), bytes: out.artifact.length, filename: 'main.ihx',
                    errors: [], log: String(out.diagnostics || '')};
            } catch (e) {
                const log = String(e && e.message || e);
                return {success: false, toolchain: 'ack', platform, language, errors: ackDiagnostics(log), log};
            } finally {
                compiler.dispose();
            }
        }
    };
}

const documentBase = () => globalThis.document?.baseURI || globalThis.location?.href;

/** The packaged browser ACK build, behind the WASM-I51 contract. */
export const loadPackagedI51Compiler = async () => i51FacadeFromPackage(
    await import(/* webpackIgnore: true */ new URL('static/ack-wasm-cpm/ack.mjs', documentBase()).href));

/** In this page. `loadCompiler` resolves to anything with WASM-I51's `compile()`. */
export async function compileAckWasm (code, {platform, language = 'c', fosc = 11059200, symbols = false,
    disassemble = false, flashBytes} = {}, {loadCompiler = loadPackagedI51Compiler} = {}) {
    // WASM-I51.md, Limitations: no listings through the browser API.
    if (disassemble) return failure('ACK compilation failed: the browser ACK build produces no linked listing');
    try {
        const compiler = await loadCompiler();
        const raw = await compiler.compile({language, source: code, platform, optimize: true,
            defines: language === 'c' ? {FOSC_HZ: `${Math.round(fosc)}UL`} : {}});
        return normalizeAckResult(raw, {fosc, symbols, disassemble, flashBytes});
    } catch (e) {
        return failure(`ACK compilation failed: ${e && e.message || e}`);
    }
}

/**
 * The compiler service. `fetch` must be the UNPATCHED fetch: the patched one
 * would see an 8051 C request and route it straight back here.
 */
export async function compileAckHosted (code, {target, language = 'c', fosc = 11059200, symbols = false,
    disassemble = false, flashBytes} = {}, {fetch: fetcher = globalThis.fetch, url = ACK_HOSTED_URL} = {}) {
    try {
        const response = await fetcher(url, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({code, language, target, format: 'ihx', toolchain: 'ack', fosc,
                ...(symbols && {symbols: true}), ...(disassemble && {disassemble: true})})
        });
        let raw;
        try {
            raw = await response.json();
        } catch {
            return failure(`ACK compilation failed: the compiler service answered HTTP ${response.status} without JSON`);
        }
        return normalizeAckResult(raw, {fosc, symbols, disassemble, flashBytes});
    } catch (e) {
        return failure(`ACK compilation failed: ${e && e.message || e}`);
    }
}
