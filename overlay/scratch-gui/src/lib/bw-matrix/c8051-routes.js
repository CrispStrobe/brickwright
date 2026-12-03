// SPDX-License-Identifier: BSD-3-Clause
/**
 * The 8051 C compile routes as capability data (ack I51-PLAN M6.2).
 *
 * One record per route (toolchain x where it runs), one per part, and one
 * evidence record per ACK platform and language. Every label and every
 * "ready / not ready, because ..." the app shows for these routes is computed
 * from these records by `routeLabel` and `routeReadiness`; nothing downstream
 * spells a route name or a readiness reason by hand.
 *
 * THE GATE. The ACK routes are on the I51-PLAN qualification ladder, whose
 * rule is that a route is advertised to editors only at level 5 (hardware):
 *   1 build, 2 compile receipt, 3 emulator run (emu8051-stc and ucsim-stc),
 *   4 differential (same I/O trace as the SDCC build), 5 hardware (the HEX
 *   runs on the real part, flashed by the existing tools, observation recorded).
 * A lower level never implies a higher one. On 2026-12-01 no ACK cell is at
 * level 5, so both ACK routes ship visible and NOT ready, with the level they
 * have reached as the reason. Recording a level-5 result in ACK_I51_EVIDENCE
 * is the whole of enabling one; test/c8051-routes.test.mjs proves that flip.
 *
 * The SDCC routes are the established ones and are not on that ladder; their
 * readiness is the existing distribution policy and the user's download.
 */
import {ackWasmLanguagesByTarget} from '../bw-lang/ack-packaged-profiles.js';
import {compileAckHosted, compileAckWasm} from '../bw-lang/ack-i51-route.js';

export const REQUIRED_LEVEL = 5;

export const EVIDENCE_LEVELS = Object.freeze({
    1: 'build', 2: 'compile receipt', 3: 'emulator run', 4: 'differential', 5: 'hardware'
});

/** Parts the 8051 C route builds for; `ackPlatform` and limits agree with stc-compiler's ACK table. */
export const C8051_PARTS = Object.freeze({
    stc12c5a60s2: Object.freeze({name: 'STC12C5A60S2', ackPlatform: 'stc12', flashBytes: 61440}),
    stc12c5a16s2: Object.freeze({name: 'STC12C5A16S2', ackPlatform: 'stc12', flashBytes: 16384}),
    stc15f2k60s2: Object.freeze({name: 'STC15F2K60S2', ackPlatform: 'stc15', flashBytes: 61440}),
    stc15w408as: Object.freeze({name: 'STC15W408AS', ackPlatform: 'stc15w', flashBytes: 8185}),
    stc89c52rc: Object.freeze({name: 'STC89C52RC', ackPlatform: 'stc89', flashBytes: 8192})
});

/**
 * The highest level each ACK cell has reached, as recorded in ack's
 * doc/I51-PLAN.md (status 2026-12-01). Keyed `<ack platform>:<language>`.
 */
export const ACK_I51_EVIDENCE = Object.freeze({
    'stc12:c': Object.freeze({level: 4,
        record: 'I51-PLAN M3.8: the C parity sweep gives the same emu8051-stc I/O trace with ACK and SDCC'}),
    'stc15:c': Object.freeze({level: 3, record: 'I51-PLAN M3.6: blink and hello on the emulator'}),
    'stc15w:c': Object.freeze({level: 3, record: 'I51-PLAN M3.6: blink and hello on the emulator'}),
    'stc89:c': Object.freeze({level: 3, record: 'I51-PLAN M3.6: blink and hello on the emulator'})
});

const ROUTE = (id, toolchain, toolchainLabel, where, extra) =>
    Object.freeze({id, toolchain, toolchainLabel, where, languages: Object.freeze(['c']), ...extra});

export const C8051_ROUTES = Object.freeze([
    ROUTE('sdcc-hosted', 'sdcc', 'SDCC', 'hosted', {ladder: false, testId: 'bw-8051-route-sdcc-hosted',
        needs: 'Compiler service (default)'}),
    ROUTE('sdcc-wasm', 'sdcc', 'SDCC', 'browser', {ladder: false, testId: 'bw-8051-route-sdcc-wasm',
        needs: 'SDCC toolchain downloaded on request from its own GPL origin'}),
    ROUTE('ack-wasm', 'ack', 'ACK', 'browser', {ladder: true, testId: 'bw-8051-route-ack-wasm',
        needs: 'Packaged ACK WASM compiler'}),
    ROUTE('ack-hosted', 'ack', 'ACK', 'hosted', {ladder: true, testId: 'bw-8051-route-ack-hosted',
        needs: 'Compiler service reporting ACK in /health'})
]);

// The same words ack.js uses for the ACK language profiles (ackProfileLabel).
const WHERE = Object.freeze({hosted: 'hosted compiler', browser: 'in-app WASM'});

export const c8051Route = id => C8051_ROUTES.find(route => route.id === id) || null;

/** "ACK · in-app WASM", or with a part: "ACK · in-app WASM · STC12C5A60S2". */
export function routeLabel (id, target) {
    const route = c8051Route(id);
    if (!route) throw new Error(`no 8051 compile route '${id}'`);
    const part = target && C8051_PARTS[String(target).toLowerCase()];
    return [route.toolchainLabel, WHERE[route.where], part && part.name].filter(Boolean).join(' · ');
}

/**
 * Is `id` usable for this part and language, and if not, every reason why.
 *
 * @param {object} env what the running app knows; all injectable so the gate is testable:
 *   evidence           ACK_I51_EVIDENCE, or a replacement (the level flip)
 *   localSdcc          the in-page SDCC toolchain is enabled (toolchain-source.js)
 *   packagedLanguages  languages per ACK platform in the packaged ACK build
 *   ackService         stc-compiler's `/health` `ack` record, or null if not asked
 */
export function routeReadiness (id, {target, language = 'c'} = {}, {
    evidence = ACK_I51_EVIDENCE, localSdcc = false, packagedLanguages = ackWasmLanguagesByTarget,
    ackService = null
} = {}) {
    const route = c8051Route(id);
    if (!route) throw new Error(`no 8051 compile route '${id}'`);
    const key = String(target || '').toLowerCase();
    const part = C8051_PARTS[key] || null;
    const reasons = [];
    const because = (code, text) => reasons.push({code, text});
    if (!part) because('target', `${target || 'this device'} is not an 8051 part these routes build for`);
    if (!route.languages.includes(language)) because('language', `${route.toolchainLabel} here builds C, not ${language}`);

    let level = null;
    if (route.ladder && part) {
        const record = evidence[`${part.ackPlatform}:${language}`];
        level = record && Number.isInteger(record.level) ? record.level : 0;
        if (level < REQUIRED_LEVEL) {
            because('evidence', level ?
                `ACK ${language} on ${part.ackPlatform} has reached evidence level ${level} ` +
                `(${EVIDENCE_LEVELS[level]}); a route is offered from level ${REQUIRED_LEVEL} ` +
                `(${EVIDENCE_LEVELS[REQUIRED_LEVEL]})` :
                `ACK ${language} on ${part.ackPlatform} has no recorded evidence; ` +
                `a route is offered from level ${REQUIRED_LEVEL} (${EVIDENCE_LEVELS[REQUIRED_LEVEL]})`);
        }
    }
    if (id === 'sdcc-wasm' && !localSdcc) {
        because('download', 'the SDCC toolchain is not downloaded and selected for this page');
    }
    if (id === 'ack-wasm' && part && !(packagedLanguages[part.ackPlatform] || []).includes(language)) {
        because('package', `the packaged ACK build has no ${language} for ${part.ackPlatform}`);
    }
    if (id === 'ack-hosted' && part) {
        if (!ackService) {
            because('service', 'the compiler service has not reported an ACK toolchain (/health)');
        } else if (!ackService.available || !(ackService.targets || []).includes(key) ||
            !(ackService.languages || []).includes(language)) {
            because('service', `the compiler service's ACK toolchain does not build ${language} for ${key}`);
        }
    }
    return {id, label: routeLabel(id, part ? key : null), toolchain: route.toolchain, where: route.where,
        level, required: route.ladder ? REQUIRED_LEVEL : null, ready: reasons.length === 0, reasons};
}

/** One line per route for a settings surface: which parts it serves and why not the rest. */
export function routeSummaries (env = {}) {
    return C8051_ROUTES.map(route => {
        const parts = Object.entries(C8051_PARTS).map(([target, part]) =>
            ({part: part.name, ...routeReadiness(route.id, {target}, env)}));
        return {id: route.id, testId: route.testId, label: routeLabel(route.id), ladder: route.ladder,
            ready: parts.filter(part => part.ready).map(part => part.part),
            blocked: parts.filter(part => !part.ready)};
    });
}

/** What a route needs, including, for ACK, the level each platform has reached. */
export function routeRequirement (id, {evidence = ACK_I51_EVIDENCE} = {}) {
    const route = c8051Route(id);
    if (!route) throw new Error(`no 8051 compile route '${id}'`);
    if (!route.ladder) return route.needs;
    const platforms = [...new Set(Object.values(C8051_PARTS).map(part => part.ackPlatform))];
    const reached = platforms.map(platform => `${platform} ${evidence[`${platform}:c`]?.level || 0}`).join(', ');
    return `${route.needs} · evidence level ${REQUIRED_LEVEL} (${EVIDENCE_LEVELS[REQUIRED_LEVEL]}) per part; ` +
        `C reached: ${reached}`;
}

// The user's toolchain preference. SDCC unless they chose ACK; choosing ACK
// does nothing for a part whose ACK routes are not ready (see the gate above).
export const TOOLCHAIN_PREFERENCE_KEY = 'bw-8051-c-toolchain';

export function preferredToolchain (storage) {
    const store = storage || (typeof localStorage === 'undefined' ? null : localStorage);
    try {
        return store && store.getItem(TOOLCHAIN_PREFERENCE_KEY) === 'ack' ? 'ack' : 'sdcc';
    } catch {
        return 'sdcc';
    }
}

export function setPreferredToolchain (value, storage) {
    const store = storage || (typeof localStorage === 'undefined' ? null : localStorage);
    const chosen = value === 'ack' ? 'ack' : 'sdcc';
    try {
        if (store) store.setItem(TOOLCHAIN_PREFERENCE_KEY, chosen);
    } catch { /* refused: the getter falls back to SDCC */ }
    return chosen;
}

let serviceRecord = null;
/** Record what stc-compiler's `/health` said about ACK (`{available, targets, languages, ...}`). */
export const noteAckService = record => {
    serviceRecord = record && typeof record === 'object' ? record : null;
    return serviceRecord;
};

export const ACK_SERVICE_HEALTH_URL = 'https://stc-compiler.vercel.app/health';

/**
 * Ask the service, but only when its answer could matter: if no part's hosted
 * ACK route passes the evidence gate, the service cannot make one ready, and
 * nothing is sent. With today's evidence this never reaches the network.
 */
export async function probeAckService ({fetch: fetcher = globalThis.fetch, evidence = ACK_I51_EVIDENCE} = {}) {
    const couldMatter = Object.keys(C8051_PARTS).some(target =>
        !routeReadiness('ack-hosted', {target}, {evidence, ackService: {available: true,
            targets: [target], languages: ['c']}}).reasons.some(reason => reason.code === 'evidence'));
    if (!couldMatter) return serviceRecord;
    try {
        const response = await fetcher(ACK_SERVICE_HEALTH_URL);
        return noteAckService(response.ok ? (await response.json()).ack : null);
    } catch {
        return noteAckService(null);
    }
}

/**
 * The ACK route for one /compile request, or null.
 *
 * Null unless the user prefers ACK AND an ACK route is ready for this part —
 * so with today's evidence it is always null and SDCC builds every program,
 * exactly as before. The in-page route is tried before the service.
 */
export function selectAckRoute (target, {language = 'c', storage, env = {}, fetch, loadCompiler} = {}) {
    if (preferredToolchain(storage) !== 'ack') return null;
    const key = String(target || '').toLowerCase();
    const part = C8051_PARTS[key];
    for (const id of ['ack-wasm', 'ack-hosted']) {
        const readiness = routeReadiness(id, {target: key, language}, {ackService: serviceRecord, ...env});
        if (!readiness.ready) continue;
        const common = {target: key, platform: part.ackPlatform, language, flashBytes: part.flashBytes};
        return {...readiness, compile: (code, options = {}) => (id === 'ack-wasm' ?
            compileAckWasm(code, {...options, ...common}, loadCompiler ? {loadCompiler} : {}) :
            compileAckHosted(code, {...options, ...common}, fetch ? {fetch} : {}))};
    }
    return null;
}
