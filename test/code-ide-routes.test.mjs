// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import test from 'node:test';
import {codeIdeRouteSummary} from '../overlay/scratch-gui/src/lib/code-ide-routes.js';
import {codeLanguageRoutes, codeProfileLanguages, codeProfileMachines}
    from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {ACK_PLATFORMS, ACK_SOURCE_LANGUAGES, ackAvailableRoutes}
    from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {ackWasmLanguagesByTarget} from '../overlay/scratch-gui/src/lib/bw-lang/ack-packaged-profiles.js';
import {COWGOL_COMPILE_TARGETS} from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
import {STC_ASM_TARGETS} from '../overlay/scratch-gui/src/lib/bw-asm/stc-image.js';
import {basicCompilerTarget, crispBasicSourceTargets, prepareCompiledBasic}
    from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {listCompilerTargets} from '../packages/crisp-basic/src/compiler-targets.mjs';
import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';

const ids = items => items.map(item => item.id);
const options = {remoteImages: false, remoteToolchains: false, riscvHosted: false, usbAvailable: false};

test('IDE summaries retain every registered language/machine route and its availability gates', () => {
    for (const {id: language} of codeProfileLanguages) {
        for (const {id: device} of codeProfileMachines) {
            for (const policy of [{}, options]) {
                const source = codeLanguageRoutes(language, device, policy);
                const summary = codeIdeRouteSummary(language, device, policy);
                assert.deepEqual(summary.routes.map(({id, kind, available}) => ({id, kind, available})),
                    source.map(({id, kind, available}) => ({id, kind, available: available !== false})),
                    `${language} × ${device}`);
                for (const route of summary.routes) {
                    for (const field of ['compiler', 'output', 'execution']) {
                        for (const locale of ['en', 'de']) assert.ok(route[field]?.[locale],
                            `${language} × ${device} × ${route.id}: ${field}.${locale}`);
                    }
                    assert.ok(['adapter-required', 'unavailable', 'not-applicable'].includes(route.sourceDebug));
                    assert.notEqual(route.sourceDebug, true, 'static compiler metadata cannot enable source stepping');
                }
            }
        }
    }
});

test('all pinned CrispBASIC targets remain source exports, including both application-WASM targets', () => {
    const summary = codeIdeRouteSummary('basic');
    assert.deepEqual(ids(summary.buildTargets), ids(crispBasicSourceTargets));
    // The catalog's targets, plus board variants the generator accepts without a
    // catalog entry (Calliope mini 1.x shares the micro:bit SDK with its own pin map).
    const catalog = listCompilerTargets();
    const extra = ids(summary.buildTargets).filter(id => !catalog.some(target => target.id === id));
    assert.deepEqual(extra, ['calliope-mini-v1']);
    for (const target of extra) {
        assert.match(compileSource('PRINT 1\n', {filename: 'main.bas', target}).c, /\S/, `${target} generates C`);
    }
    assert.deepEqual(Object.fromEntries(summary.buildTargets.map(target => [target.id, target.output.format])),
        Object.fromEntries([...catalog.map(target => [target.id,
            target.backend === 'crispbasic-c89' ? 'C89' : 'C99']), ...extra.map(id => [id, 'C99'])]));
    for (const target of summary.buildTargets) {
        assert.equal(target.compiler.id, 'browser-js');
        assert.equal(target.output.kind, 'source');
        assert.equal(target.execution.id, 'external-build');
        assert.equal(target.sourceDebug, 'not-applicable');
    }
    for (const id of ['wasm32-wasi', 'wasm32-brickwright']) {
        const target = summary.buildTargets.find(item => item.id === id);
        assert.equal(target.output.format, 'C99');
        assert.notEqual(target.output.kind, 'wasm', 'C generation is not a finished WASM application');
    }
    const interpreter = summary.routes.find(route => route.id === 'crispbasic');
    assert.equal(interpreter.compiler.id, 'none');
    assert.equal(interpreter.execution.id, 'crispbasic-wasm');
    assert.equal(interpreter.sourceDebug, 'unavailable');
});

test('F103 selects the precise SDK source target while F030/G030 remain refused', async () => {
    assert.equal(basicCompilerTarget('stm32f103'), 'stm32');
    for (const device of ['stm32f030', 'stm32g030']) assert.throws(() => basicCompilerTarget(device), /no platform adapter/);
    const result = await prepareCompiledBasic({source: 'PRINT 42\nEND\n', device: 'stm32f103',
        baseURL: 'https://example.invalid/compiler/',
        loadCompiler: () => import('../packages/crisp-basic/src/compiler/index.mjs')});
    assert.equal(result.target, 'stm32');
    assert.match(result.c, /^\/\* CrispBASIC C99 target: stm32 \*\//);
    assert.equal(result.evidence.build, 'not-run');
    const source = codeIdeRouteSummary('basic', 'stm32f103').routes.find(route => route.id === 'source:stm32');
    assert.equal(source.kind, 'export');
    assert.equal(source.output.kind, 'source');
    assert.ok(!codeIdeRouteSummary('basic', 'stm32f030').routes.some(route => route.id === 'source:stm32'));
});

test('ACK compiler-package coverage is exhaustive without creating unintegrated Run routes', () => {
    for (const language of ['c', ...Object.keys(ACK_SOURCE_LANGUAGES)]) {
        const ackLanguage = language === 'c' ? 'c' : ACK_SOURCE_LANGUAGES[language].language;
        const summary = codeIdeRouteSummary(language);
        assert.deepEqual(ids(summary.buildTargets), Object.entries(ackWasmLanguagesByTarget)
            .filter(([, languages]) => languages.includes(ackLanguage)).map(([target]) => target));
        const available = new Set(ackAvailableRoutes(language).map(route => route.platform));
        for (const target of summary.buildTargets) {
            const profile = ACK_PLATFORMS[target.id];
            assert.equal(target.integrated, Boolean(profile && (!profile.languages || profile.languages.includes(ackLanguage))));
            assert.equal(target.available, available.has(target.id));
            assert.equal(target.compiler.id, 'browser-wasm');
            assert.equal(target.output.kind, 'target-artifact');
            if (!target.integrated) {
                assert.equal(target.execution.id, 'catalog-only');
                assert.ok(!summary.routes.some(route => route.id === `ack:${target.id}`));
            }
        }
    }
    const pascal = codeIdeRouteSummary('pascal');
    assert.equal(pascal.buildTargets.find(target => target.id === 'stc89').integrated, true,
        'packaged compact Pascal is an integrated STC89 route (#2284)');
    const videoCore = pascal.buildTargets.find(target => target.id === 'rpi');
    assert.equal(videoCore?.integrated, false, 'packaged VideoCore Pascal remains a catalog target');
    assert.ok(!pascal.routes.some(route => route.id === 'ack:rpi'));
});

test('ACK in-app WASM compilation remains a native guest artifact and gets no implied source debugger', () => {
    const route = codeIdeRouteSummary('pascal', 'z80').routes.find(item => item.id === 'ack:cpm');
    assert.equal(route.compiler.id, 'browser-wasm');
    assert.equal(route.output.format, 'com');
    assert.equal(route.execution.id, 'simulator');
    assert.equal(route.sourceDebug, 'adapter-required');
    const source = codeIdeRouteSummary('basic', 'z80').routes.find(item => item.id === 'source:cpm8080');
    assert.equal(source.output.kind, 'source');
    assert.equal(source.output.format, 'C89');
    const restricted = codeIdeRouteSummary('pascal', null, {remoteImages: false});
    assert.equal(restricted.buildTargets.find(target => target.id === 'msdos386').available, false);
});

test('RISC-V editor handoffs are program images, separately from Cowgol downloadable ELF output', () => {
    for (const language of ['asm', 'c', 'fe', 'forth', 'tcl']) {
        const routes = codeIdeRouteSummary(language, 'riscv32').routes;
        assert.ok(routes.length > 0);
        assert.ok(routes.every(route => route.output.format === 'riscv-image'));
    }
    const cowgol = codeIdeRouteSummary('cowgol').buildTargets.find(target => target.id === 'riscv32');
    assert.equal(cowgol.output.format, 'elf');
});

test('direct STC C routes preserve compiler selection instead of promising a hosted build', () => {
    for (const device of STC_ASM_TARGETS) {
        const route = codeIdeRouteSummary('c', device).routes.find(item => item.id === 'direct-c');
        assert.equal(route.compiler.id, 'selected-toolchain', device);
        assert.equal(route.output.format, 'ihx', device);
        assert.ok(!codeIdeRouteSummary('c', device, {remoteToolchains: false}).routes
            .some(item => item.id === 'direct-c'), 'the summary does not bypass the existing policy gate');
    }
    assert.equal(codeIdeRouteSummary('c', 'pico').routes.find(item => item.id === 'direct-c').compiler.id, 'hosted');
    assert.equal(codeIdeRouteSummary('c', 'stc89c52rc').routes.find(item => item.id === 'ack:stc89').compiler.id,
        'browser-wasm', 'the separate packaged ACK route keeps its actual host');
});

test('Cowgol metadata uses real compiler selection without starting a worker or fetching assets', () => {
    const moduleURL = new URL('../overlay/scratch-gui/src/lib/code-ide-routes.js', import.meta.url).href;
    const script = `
        globalThis.window = {localStorage: {getItem: () => null}};
        globalThis.document = {baseURI: 'https://example.invalid/app/'};
        globalThis.Worker = class {constructor () {throw new Error('metadata spawned a worker');}};
        globalThis.fetch = () => {throw new Error('metadata fetched assets');};
        const {codeIdeRouteSummary} = await import(${JSON.stringify(moduleURL)});
        const {routes, buildTargets} = codeIdeRouteSummary('cowgol');
        console.log(JSON.stringify({routes: routes.map(r => [r.id, r.compiler.id]),
            targets: buildTargets.map(t => [t.id, t.compiler.id, t.available])}));
    `;
    for (const policy of ['allow', 'deny']) {
        const child = spawnSync(process.execPath, ['--input-type=module', '-e', script], {encoding: 'utf8', timeout: 10000,
            env: {...process.env, BW_COWGOL_COMPILE_ENDPOINT: 'https://compiler.example/compile',
                BW_COWGOL_HOSTED_TARGETS: 'riscv32,atmega328p', BW_REMOTE_TOOLCHAINS_POLICY: policy}});
        assert.equal(child.status, 0, child.stderr);
        const data = JSON.parse(child.stdout);
        assert.deepEqual(data.routes, [
            ['z80-cpm', 'browser-wasm'], ['i8080-cpm', 'browser-wasm'],
            // Main's Cowgol EM routes: compiled in the browser, and the two
            // EM22 guest file routes that hand an image to an existing machine.
            ['em22', 'browser-wasm'], ['em44', 'browser-wasm'],
            ['em22-pc86', 'none'], ['em22-msdos86', 'none'], ['em22-cpm', 'none'],
            ['cowgol-wasi-file', 'none'], ['cowgol-canvas-file', 'none']
        ]);
        assert.deepEqual(data.targets.map(([id]) => id), Object.keys(COWGOL_COMPILE_TARGETS));
        const target = id => data.targets.find(entry => entry[0] === id).slice(1);
        assert.deepEqual(target('z80-cpm'), ['browser-wasm', true]);
        assert.deepEqual(target('riscv32'), policy === 'allow' ? ['hosted', true] : ['unavailable', false]);
        assert.deepEqual(target('atmega328p'), policy === 'allow' ? ['hosted', true] : ['unavailable', false]);
        assert.deepEqual(target('dos'), ['unavailable', false], 'optional DOS tools were not opted in or configured');
    }
});

test('source views are detached from shared catalogs and unknown languages add no actions', () => {
    const summary = codeIdeRouteSummary('basic');
    summary.buildTargets[0].devices.push('invented');
    summary.buildTargets[0].output.kind = 'firmware';
    assert.ok(!crispBasicSourceTargets[0].devices.includes('invented'));
    assert.equal(codeIdeRouteSummary('basic').buildTargets[0].output.kind, 'source');
    assert.deepEqual(codeIdeRouteSummary('unknown').routes, []);
    assert.deepEqual(codeIdeRouteSummary('unknown').buildTargets, []);
});

test('IDE route summaries and touched compiler adapters retain exact GUI mirrors', () => {
    for (const file of ['code-ide-routes.js', 'crispbasic-compiler.js', 'bw-lang/cowgol-compile.js']) {
        assert.deepEqual(readFileSync(new URL(`../overlay/scratch-gui/src/lib/${file}`, import.meta.url)),
            readFileSync(new URL(`../packages/scratch-gui/src/lib/${file}`, import.meta.url)), file);
    }
});
