// SPDX-License-Identifier: BSD-3-Clause
// Compact Logo is compiled by CrispLogo's own logoc (WebAssembly, locked in
// crisplogo-compiler.lock.json). This adapter only selects the EM console
// route and reports logoc's diagnostics; it never interprets Logo itself.
import {ackRouteAvailable, ackRouteFor} from './bw-lang/ack.js';

export const LOGO_BERKELEY_PROFILE = 'berkeley-dos';
export const logoEmTargets = Object.freeze(['em44', 'em22']);
export const logoEmProfile = target => `logo-${target}`;
export const logoEmTargetFor = profile => logoEmTargets.find(target => profile === logoEmProfile(target)) || null;
export const logoEmLabel = target => `Compact Logo · ACK ${target.toUpperCase()}`;
export const logoEmAvailable = (device, target) => !device && logoEmTargets.includes(target) &&
    ackRouteAvailable('c', null, target);
export const logoEmRoute = (device, target) => logoEmAvailable(device, target) ? ackRouteFor('c', null, target) : null;

const importCompiler = url => import(/* webpackIgnore: true */ url);
const location = /^([A-Za-z0-9_][A-Za-z0-9_.-]*\.lgo):(\d+):(\d+): /;

/** FILE:LINE:COLUMN from logoc or from a compiled program's error report. */
export function logoDiagnostic (text) {
    const lines = String(text || '').split('\n');
    for (const line of lines) {
        const match = location.exec(line);
        if (match) return {filename: match[1], line: Number(match[2]), column: Number(match[3]), message: line.trim()};
    }
    return null;
}

/** Compile Logo to compact C89 with the locked logoc worker package. */
export async function prepareCompactLogo ({source, filename = 'editor.lgo', signal, baseURL,
    loadCompiler = importCompiler} = {}) {
    const url = new URL('compiler/compile-logo.mjs', baseURL ||
        new URL('static/crisplogo-compiler/', globalThis.document?.baseURI || globalThis.location?.href)).href;
    let compiler;
    try { compiler = await loadCompiler(url); }
    catch (error) {
        throw new Error(`The Logo compiler is unavailable. Restore its locked package with npm run package:crisplogo:compiler. ${error.message}`);
    }
    if (typeof compiler.compileLogo !== 'function') throw new Error('The staged Logo compiler has no compileLogo entrypoint.');
    try {
        return {c: await compiler.compileLogo(source, {profile: 'c89', filename, signal}), standard: 'C89'};
    } catch (error) {
        if (error?.name === 'AbortError' || error?.name === 'TimeoutError') throw error;
        const diagnostic = logoDiagnostic(error?.message);
        throw Object.assign(new Error(String(error?.message || error).trim()), diagnostic && {
            filename: diagnostic.filename, line: diagnostic.line, column: diagnostic.column, kind: 'logoc'
        });
    }
}
