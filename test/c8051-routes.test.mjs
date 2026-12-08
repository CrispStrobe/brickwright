// ack I51-PLAN M6.2: the 8051 C compile routes as capability data, an ACK route
// whose result has exactly the in-page SDCC route's shape, and the level-5 gate.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {quietConsole} from './helpers/quiet-console.mjs';
// intercept.js logs its routing decisions (docs/GATES-THAT-CANNOT-FAIL.md, species 26).
quietConsole();

import {
    ACK_I51_EVIDENCE, C8051_PARTS, C8051_ROUTES, REQUIRED_LEVEL, TOOLCHAIN_PREFERENCE_KEY,
    probeAckService, routeLabel, routeReadiness, routeRequirement, routeSummaries, selectAckRoute
} from '../overlay/scratch-gui/src/lib/bw-matrix/c8051-routes.js';
import {
    compileAckHosted, compileAckWasm, i51FacadeFromPackage, normalizeAckResult
} from '../overlay/scratch-gui/src/lib/bw-lang/ack-i51-route.js';
import {compileWithToolchain} from '../overlay/scratch-gui/src/lib/sdcc-wasm/compiler.js';
import {createCompilerFetch} from '../overlay/scratch-gui/src/lib/sdcc-wasm/intercept.js';
import {compilerMatrix} from '../overlay/scratch-gui/src/lib/bw-matrix/compiler-routes.js';

const PARTS = Object.keys(C8051_PARTS);
const HEX = ':03000000020003F8\n:00000001FF\n';
const b64 = text => Buffer.from(text).toString('base64');
const storage = value => ({getItem: key => (key === TOOLCHAIN_PREFERENCE_KEY ? value : null), setItem () {}});
const levelFive = {...ACK_I51_EVIDENCE, 'stc12:c': {level: 5, record: 'test: a recorded bench run'}};
const service = {available: true, source: 'https://github.com/CrispStrobe/ack', revision: 'x',
    platforms: ['stc12', 'stc15', 'stc15w', 'stc89'], targets: PARTS, languages: ['c'], debug: true};

// ---------------------------------------------------------------------------
// The SDCC route's shape, taken from compileWithToolchain itself rather than
// copied into this file: four fake Emscripten stages that produce the files
// the real ones do. A change to that function's result changes this oracle.
// ---------------------------------------------------------------------------
const fakeStage = outputs => async options => {
    const files = new Map();
    const FS = {
        mkdir () {}, chdir () {}, unlink () {}, symlink () {}, close () {}, getStream: () => null,
        init: Object.assign(() => {}, {initialized: true}),
        open: () => ({fd: 0}),
        writeFile: (name, data) => files.set(name, typeof data === 'string' ? Buffer.from(data) : data),
        readFile: name => {
            if (!files.has(name)) throw new Error(`ENOENT ${name}`);
            return new Uint8Array(files.get(name));
        },
        analyzePath: name => ({exists: files.has(name)}),
        readdir: () => [...files.keys()]
    };
    for (const step of options.preRun) step({FS});
    for (const [name, text] of Object.entries(outputs)) FS.writeFile(name, text);
    return {FS};
};
const RST = '                                    ; main.c:1: void main(void) {}\n' +
    '      000000 02 00 03         [24]  ljmp\n';
const fakeSdcc = {
    factories: [
        fakeStage({'/work/main.i': 'void main(void) {}\n'}),
        fakeStage({'/work/main.asm': '\t.module main\n'}),
        fakeStage({'/work/main.rel': 'XL3\n'}),
        fakeStage({'/work/main.ihx': HEX, '/work/main.rst': RST, '/work/main.cdb': 'M:main\n'})
    ],
    // The compiler refuses a package without the selected model's runtime library (9ba35118d).
    runtime: new Map([['/lib/small/mcs51.lib', new Uint8Array()]]),
    resolve: name => name
};
const sdcc = options => compileWithToolchain('void main(void) {}\n', options, fakeSdcc);

const assertSameShape = (ack, sdccResult, what) => {
    assert.deepEqual(Object.keys(ack), Object.keys(sdccResult), `${what}: keys and their order`);
    for (const key of Object.keys(sdccResult)) {
        if (sdccResult[key] === null || ack[key] === null) continue;
        assert.equal(typeof ack[key], typeof sdccResult[key], `${what}: type of ${key}`);
    }
    if (sdccResult.success) {
        for (const key of ['filename', 'format', 'f_cpu']) assert.equal(ack[key], sdccResult[key], `${what}: ${key}`);
        assert.equal(Buffer.from(ack.base64, 'base64').toString(), ack.hex, `${what}: base64 encodes the hex text`);
        assert.equal(ack.bytes, Buffer.byteLength(ack.hex), `${what}: bytes is the hex text length`);
    }
};

test('route labels come from the capability records', () => {
    assert.deepEqual(C8051_ROUTES.map(route => routeLabel(route.id)),
        ['SDCC · hosted compiler', 'SDCC · in-app WASM', 'ACK · in-app WASM', 'ACK · hosted compiler']);
    assert.equal(routeLabel('ack-wasm', 'STC12C5A60S2'), 'ACK · in-app WASM · STC12C5A60S2');
    assert.throws(() => routeLabel('keil'), /no 8051 compile route/);
    // The matrix rows and the settings panel are generated, not spelled.
    for (const route of C8051_ROUTES) {
        const row = compilerMatrix.find(entry => entry.label === `C (${routeLabel(route.id)})`);
        assert.ok(row, route.id);
        assert.equal(row.requirement, routeRequirement(route.id));
    }
    assert.match(routeRequirement('ack-wasm'), /evidence level 5 \(hardware\).*stc12 4, stc15 3, stc15w 3, stc89 3/);
    const manager = readFileSync('overlay/scratch-gui/src/lib/toolchain-manager.js', 'utf8');
    assert.match(manager, /routeLabel\('sdcc-hosted'\)/);
    assert.match(manager, /routeLabel\('sdcc-wasm'\)/);
    assert.match(manager, /routeSummaries\(/);
    assert.doesNotMatch(manager, /'Build online \(default\)'|'Build in this page'/);
});

test('today no ACK cell is at level 5, so both ACK routes are visible and not ready, with the reason', () => {
    assert.equal(REQUIRED_LEVEL, 5);
    assert.ok(Object.values(ACK_I51_EVIDENCE).every(record => record.level < 5));
    for (const target of PARTS) {
        for (const id of ['ack-wasm', 'ack-hosted']) {
            const readiness = routeReadiness(id, {target}, {ackService: service});
            assert.equal(readiness.ready, false, `${id} ${target}`);
            assert.equal(readiness.required, 5);
            assert.deepEqual(readiness.reasons.map(reason => reason.code), ['evidence']);
            assert.match(readiness.reasons[0].text, /evidence level [34] \((emulator run|differential)\); a route is offered from level 5 \(hardware\)/);
        }
        assert.equal(routeReadiness('sdcc-hosted', {target}).ready, true);
        assert.equal(routeReadiness('sdcc-wasm', {target}).ready, false);
        assert.equal(routeReadiness('sdcc-wasm', {target}, {localSdcc: true}).ready, true);
    }
    assert.equal(routeReadiness('ack-wasm', {target: 'stc12c5a60s2'}).level, 4);
    assert.equal(routeReadiness('ack-wasm', {target: 'atmega328p'}).reasons[0].code, 'target');
    assert.equal(routeReadiness('ack-wasm', {target: 'stc12c5a60s2', language: 'pascal'}).reasons[0].code, 'language');
    const summaries = routeSummaries();
    assert.deepEqual(summaries.filter(route => route.ladder).map(route => route.ready), [[], []]);
    assert.equal(summaries.find(route => route.id === 'sdcc-hosted').ready.length, PARTS.length);
    assert.equal(compilerMatrix.find(row => row.label === 'C (ACK · in-app WASM)').available(), false);
    // A user who prefers ACK still gets SDCC: the route does not exist yet.
    assert.equal(selectAckRoute('stc12c5a60s2', {storage: storage('ack')}), null);
});

test('recording level 5 is the whole of enabling the ACK route, for exactly that cell', async () => {
    const env = {evidence: levelFive};
    assert.equal(routeReadiness('ack-wasm', {target: 'stc12c5a60s2'}, env).ready, true);
    assert.equal(routeReadiness('ack-wasm', {target: 'stc12c5a16s2'}, env).ready, true);
    for (const target of ['stc15f2k60s2', 'stc15w408as', 'stc89c52rc']) {
        assert.equal(routeReadiness('ack-wasm', {target}, env).ready, false, target);
    }
    // The hosted route also needs the service to say it has ACK for the part.
    assert.deepEqual(routeReadiness('ack-hosted', {target: 'stc12c5a60s2'}, env).reasons.map(r => r.code), ['service']);
    assert.equal(routeReadiness('ack-hosted', {target: 'stc12c5a60s2'}, {...env, ackService: service}).ready, true);
    assert.equal(routeReadiness('ack-hosted', {target: 'stc12c5a60s2'},
        {...env, ackService: {...service, available: false}}).ready, false);
    // ...and the packaged build must have the language for the platform.
    assert.equal(routeReadiness('ack-wasm', {target: 'stc12c5a60s2'},
        {...env, packagedLanguages: {stc12: ['pascal']}}).reasons[0].code, 'package');
    assert.deepEqual(routeSummaries(env).find(route => route.id === 'ack-wasm').ready, ['STC12C5A60S2', 'STC12C5A16S2']);

    // Selection follows the same gate and still needs the user's preference.
    assert.equal(selectAckRoute('stc12c5a60s2', {storage: storage(null), env}), null);
    const calls = [];
    const loadCompiler = async () => ({compile: async request => {
        calls.push(request);
        return {success: true, hex: HEX, base64: b64(HEX), bytes: HEX.length, errors: [], log: '', toolchain: 'ack'};
    }});
    const route = selectAckRoute('STC12C5A60S2', {storage: storage('ack'), env, loadCompiler});
    assert.equal(route.id, 'ack-wasm');
    assert.equal(route.label, 'ACK · in-app WASM · STC12C5A60S2');
    const result = await route.compile('int main(void){return 0;}', {target: 'stc12c5a60s2', fosc: 12000000});
    assert.equal(result.success, true);
    assert.deepEqual(calls[0], {language: 'c', source: 'int main(void){return 0;}', platform: 'stc12',
        optimize: true, defines: {FOSC_HZ: '12000000UL'}});
    assert.equal(selectAckRoute('stc15f2k60s2', {storage: storage('ack'), env, loadCompiler}), null);
});

test('the /health probe is not sent while no part could pass the evidence gate', async () => {
    let asked = 0;
    const fetch = async () => { asked++; return {ok: true, json: async () => ({ack: service})}; };
    assert.equal(await probeAckService({fetch}), null);
    assert.equal(asked, 0);
    assert.deepEqual(await probeAckService({fetch, evidence: levelFive}), service);
    assert.equal(asked, 1);
});

test('an ACK result has exactly the shape of the in-page SDCC result', async t => {
    const m54 = {success: true, hex: HEX, base64: b64(HEX), filename: 'main.ihx', bytes: HEX.length,
        errors: [], log: '', toolchain: 'ack', platform: 'stc12', language: 'c', exitCode: 0,
        stages: [], elapsedMs: 12};
    const rest = {success: true, toolchain: 'ack', provenance: {source: 'ack', revision: 'x'},
        platform: 'stc12', language: 'c', filename: 'main.ihx', base64: b64(HEX), bytes: HEX.length,
        size: {code: 3, flash: 61440}, errors: [], log: ''};
    const fosc = 12000000;
    for (const [name, options] of [['plain', {}], ['symbols', {symbols: true}],
        ['disassemble', {disassemble: true}], ['both', {symbols: true, disassemble: true}]]) {
        await t.test(name, async () => {
            const reference = await sdcc({target: 'stc12c5a60s2', fosc, ...options});
            assert.equal(reference.success, true, reference.error);
            const listing = {asm: '0000 02 00 03 ljmp', lineMap: [{addr: 0, file: 'main.c', line: 1}], format: 'ack', v: 1};
            const restDebug = options.disassemble || options.symbols ? {disassembly: listing.asm, listing,
                symbols: null, symbols_error: 'no symbols in this test'} : {};
            assertSameShape(normalizeAckResult({...rest, ...restDebug}, {fosc, flashBytes: 61440, ...options}),
                reference, 'stc-compiler toolchain:"ack"');
            const hosted = await compileAckHosted('x', {target: 'stc12c5a60s2', fosc, flashBytes: 61440, ...options},
                {fetch: async (url, init) => {
                    const body = JSON.parse(init.body);
                    assert.equal(body.toolchain, 'ack');
                    assert.equal(body.format, 'ihx');
                    assert.equal(Boolean(body.disassemble), Boolean(options.disassemble));
                    return {status: 200, json: async () => ({...rest, ...restDebug})};
                }});
            assertSameShape(hosted, reference, 'hosted route');
            const browser = await compileAckWasm('x', {platform: 'stc12', fosc, flashBytes: 61440, ...options},
                {loadCompiler: async () => ({compile: async () => m54})});
            // The browser build has no listings (WASM-I51.md); like SDCC without
            // one, the build fails rather than returning half a result.
            if (options.disassemble) assertSameShape(browser, {success: false, error: ''}, 'browser, no listing');
            else assertSameShape(browser, reference, 'browser route');
        });
    }
});

test('failures have the SDCC failure shape and keep ACK\'s diagnostics', async () => {
    const sdccFailure = await compileWithToolchain('x', {target: 'stc12c5a60s2'}, {...fakeSdcc,
        factories: [fakeStage({}), ...fakeSdcc.factories.slice(1)]});
    assert.equal(sdccFailure.success, false);
    const cases = [
        [{success: false, toolchain: 'ack', stage: 'compile', errors: [{line: 2, message: 'x undefined'}], log: ''},
            /line 2: x undefined/],
        [{success: false, toolchain: 'ack', stage: 'link', error: 'the image is 70000 bytes; stc12c5a60s2 has 61440'},
            /70000 bytes/],
        [{success: true, toolchain: 'sdcc', base64: b64(HEX)}, /not ACK/],
        [{success: true, toolchain: 'ack', base64: b64(':00000001FF\n')}, /unusable Intel HEX/],
        [{success: true, toolchain: 'ack', hex: HEX, base64: b64(':00000001FF\n')}, /disagree/],
        [null, /no result/]
    ];
    for (const [raw, message] of cases) {
        const out = normalizeAckResult(raw, {flashBytes: 61440});
        assertSameShape(out, sdccFailure, JSON.stringify(raw));
        assert.match(out.error, message);
    }
    // An image past the part's flash is refused, as SDCC's linker would.
    const big = normalizeAckResult({success: true, base64: b64(HEX)}, {flashBytes: 2});
    assert.match(big.error, /exceeds the 2-byte/);
    const thrown = await compileAckHosted('x', {target: 't'}, {fetch: async () => { throw new Error('offline'); }});
    assert.deepEqual(thrown, {success: false, error: 'ACK compilation failed: offline'});
});

test('the intercept routes to ACK only when the gate allows it, and answers in the SDCC shape', async () => {
    const request = ['https://stc-compiler.vercel.app/compile', {method: 'POST',
        body: JSON.stringify({language: 'c', code: 'int main(void){return 0;}', target: 'stc12c5a60s2', fosc: 12000000})}];
    let local = 0;
    const compileLocal = async (_code, options) => { local++; return sdcc(options); };
    const loadCompiler = async () => ({compile: async () => ({success: true, toolchain: 'ack', hex: HEX,
        base64: b64(HEX), errors: [], log: ''})});
    const hostedFetch = () => assert.fail('the compiler service must not be reached');
    const gated = (target, options) => selectAckRoute(target, {...options, storage: storage('ack'), loadCompiler});
    const opened = (target, options) => selectAckRoute(target, {...options, storage: storage('ack'),
        env: {evidence: levelFive}, loadCompiler});

    // Level 4 today: the ACK preference changes nothing, local SDCC builds it.
    const viaSdcc = await (await createCompilerFetch(hostedFetch, compileLocal, () => true, gated)(...request)).json();
    assert.equal(local, 1);
    const viaAck = await (await createCompilerFetch(hostedFetch, compileLocal, () => true, opened)(...request)).json();
    assert.equal(local, 1, 'at level 5 the ACK route claims the request');
    assertSameShape(viaAck, viaSdcc, 'through /compile');
    assert.equal(viaAck.f_cpu, 12000000);

    // The hosted ACK route goes out through the ORIGINAL fetch, once.
    let posted = 0;
    const original = async (_url, init) => {
        posted++;
        assert.equal(JSON.parse(init.body).toolchain, 'ack');
        return new Response(JSON.stringify({success: true, toolchain: 'ack', base64: b64(HEX), bytes: HEX.length,
            filename: 'main.ihx', errors: [], log: ''}));
    };
    const hostedOnly = (target, options) => selectAckRoute(target, {...options, storage: storage('ack'),
        env: {evidence: levelFive, packagedLanguages: {}, ackService: service}});
    const viaService = await (await createCompilerFetch(original, compileLocal, () => false, hostedOnly)(...request)).json();
    assert.equal(posted, 1);
    assertSameShape(viaService, viaSdcc, 'hosted ACK through /compile');
});

test('the packaged browser ACK build compiles through the WASM-I51 contract into the SDCC shape', async () => {
    const loadCompiler = async () => i51FacadeFromPackage(
        await import('../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs'));
    const fosc = 12000000;
    const source = 'int main(void) {\n    volatile unsigned long f = FOSC_HZ;\n    return 0;\n}\n';
    const out = await compileAckWasm(source, {platform: 'stc12', fosc, flashBytes: 61440}, {loadCompiler});
    assertSameShape(out, await sdcc({target: 'stc12c5a60s2', fosc}), 'packaged ACK, stc12');
    const failed = await compileAckWasm('int main(void) {\n    return missing;\n}\n',
        {platform: 'stc12', fosc, flashBytes: 61440}, {loadCompiler});
    assert.equal(failed.success, false);
    // The FOSC_HZ prelude ends in #line 1, so the user's line numbers survive.
    assert.match(failed.error, /line 2: missing undefined/);
});
