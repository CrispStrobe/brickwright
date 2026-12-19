// SPDX-License-Identifier: BSD-3-Clause
import {createCodeDocument, editCodeDocument, readCodeDocument, serializeCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {setImmediate as nextTurn} from 'node:timers/promises';
import {BbcZ80Runner} from 'bw-board/bbc-z80-runner.js';
import {BbcAcornZ80Runner} from '../overlay/scratch-gui/src/lib/bbc-acorn-z80-runner.js';
import {LiveBbcZ80Runner} from '../overlay/scratch-gui/src/lib/bw-basic/live-bbc-z80.js';
import {BasicMachineRunner} from 'bw-board/basic-machine-runner.js';
import {ackArtifactExportRoutes, ackArtifactFormat, ackAvailableRoutes, ackMachineConfig, ackRouteAvailable, ackRouteFor, ackUsesPackagedCompiler, isAckEm} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {ackWasmHasPascalDebug} from '../overlay/scratch-gui/src/lib/bw-lang/ack-packaged-profiles.js';
import {PDP11_DEVICE} from '../overlay/scratch-gui/src/lib/bw-lang/ack-pdp11.js';
import * as actualCowgolCompiler from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
import {cowgolTargetForDevice} from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
import {CRISPBASIC_CPM_PROFILE, crispBasicCpmAvailable} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {basicProfileCompatible, basicProfileFor} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const source = readPseudocodeImporterSource();
const methods = [
    'syncCodeRunRoute () {',
    'async switchTab (to) {',
    'async exportPascualDesktopC () {',
    'selectedSqlProfile () {',
    'stopInAppSql = () => {',
    'executeInAppSql = async (operation, file) => {',
    'saveInAppSql = async () => {',
    'saveBlob (bytes, name, mime, options) {',
    'async runAckEmDebug (route, image, {source, lang, file = ackEntryFile(lang),\n' +
        '        isAuthored = ackLineStopAuthored(lang), emText = null, pascalDebug,\n' +
        '        selection, signal, current}) {',
    '_onExplicitStopCodeRun = () => {',
    'beginCodeBuild (readSource, {running = false, allowLanguageSwitch = false} = {}) {',
    'cancelBasicCompilation () {',
    'async downloadPicoBasicFirmware (profile) {',
    'async runSpectrumBasic ({download = false} = {}) {',
    'async runMicrobitBasic ({download = false, tft = false} = {}) {',
    'stopCodeRun () {',
    'disposeCodeRun ({retainBbcScreen = false, consoleAdmission} = {}) {',
    'async runAckConsole (route, image, signal, current) {',
    'setCodeActionPreference (key, selected) {',
    'preparePdp11DiskRequest () {',
    'choosePdp11Disk () {',
    'async loadPdp11Disk (file, hosted = false) {',
    'async runAck (download = false, compilerDevice = this.codeDevice(), platform) {',
    "async runNativeCowgol ({download = false, surface = 'bench', compilerTarget, exportPlatform, bootProfile} = {}) {",
    'async runForthOnCpm () {',
    'async runPicoBasic (source, profile) {',
    'async runGuestBasic (source, profile) {',
    'async selectBasicProfile (id) {',
    'async runBasic () {',
    // The program screen faces a BASIC run opens and closes (#2641/#2647).
    'closeCrispBasicScreen () {',
    'closeBbcZ80Screen () {',
    'directBasicKey (event) {',
    'async compileCrispBasic ({runOnBoard = false, chooseTarget = false, download = false} = {}) {'
].map(signature => codeEditorMethod(source, signature)).join('\n')
    .replace(/import\(\/\* webpackChunkName: "bw-board" \*\/ 'bw-board\/(bbc-z80|basic-machine)-runner\.js'\)/g,
        (_match, runner) => `loadRetroBasicModule('${runner}')`)
    // The Z80 bench's BBC BASIC runs BBCZ80's Acorn build over a MOS shim.
    .replace(`import(/* webpackChunkName: "bw-bbc-acorn" */ '../../lib/bbc-acorn-z80-runner.js')`,
        "loadRetroBasicModule('bbc-acorn-z80')")
    .replace(`import(/* webpackChunkName: "bw-board" */ '../../lib/bw-basic/live-bbc-z80.js')`, "loadRetroBasicModule('live-bbc-z80')")
    .replace("import('../../lib/bw-lang/cowgol-compile.js')", 'loadCowgolCompiler()')
    .replace("import('../../lib/bw-lang/em-ide-adapter.js')", 'loadEmIdeAdapter()')
    .replace("import('../../lib/bw-lang/sqlite-in-app.js')", 'loadSqlite()');

function deferred () {
    let resolve, reject;
    const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
    return {promise, resolve, reject};
}

function editorFor (device, lang, text, bindings, state = {}) {
    const Editor = codeDocumentEditorClass(source, methods, {
        remoteMachineImagesAllowed: () => true,
        remoteToolchainsAllowed: () => true,
        basicCompilerTarget: device => device,
        isSpectrumAssemblyTarget: device => ['zx48', 'zx128'].includes(device),
        MICROBIT_BASIC_SOURCE_PROFILE: 'microbit-basic-test',
        microbitBasicRunAvailable: () => true,
        microbitBasicFirmwareAvailable: () => true,
        loadLabwired: async () => true,
        setCircuitView: () => {},
        ackAvailableRoutes, ackRouteAvailable, ackRouteFor, ackUsesPackagedCompiler, isAckEm, PDP11_DEVICE,
        loadCowgolCompiler: async () => actualCowgolCompiler,
        ackEntryFile: () => 'main.pas', ackLineStopAuthored: () => () => true,
        PASCUAL_EXPORT_ACTION: 'bw-pascual-export',
        // #2825: a standalone Pascal EM44 debug build compiles through the
        // packaged Pascal-debug door when the pinned ACK Wasm has it.
        ackWasmHasPascalDebug,
        compileAckPascalDebug: () => assert.fail('unexpected Pascal debug compile'),
        ...bindings
    });
    const editor = new Editor();
    editor.props = {vm: {runtime: {}}};
    editor.state = {lang, libraryTarget: device, buffers: {[lang]: text}, ...state};
    editor.L = {ackLoading: 'Preparing compiler', stCompiling: 'Compiling', basicLoading: 'Loading', basicC99Compiling: 'Compiling BASIC', stError: message => `Error: ${message}`};
    editor.activeCode = () => editor.state.buffers[editor.state.lang];
    editor.basicGenerationPlaceholder = () => false;
    editor.setState = (update, done) => {
        Object.assign(editor.state, typeof update === 'function' ? update(editor.state) : update);
        editor.syncCodeRunRoute();
        done?.();
    };
    editor.syncCodeRunRoute();
    return editor;
}

for (const outcome of ['resolves', 'rejects']) {
    test(`ACK Pascal can change profiles on the same Z80 while its previous compile ${outcome}`, async () => {
        const compiles = [];
        const boots = [];
        const editor = editorFor('z80', 'pascal', 'program Demo; begin end.', {
            ackAvailableRoutes: (lang, device) => ['cpm', 'z80bench'].map(platform => ackRouteFor(lang, device, platform)),
            ackRouteAvailable: (lang, device, platform) => Boolean(ackRouteFor(lang, device, platform)),
            compileAck: (_text, route, {signal}) => {
                const job = deferred();
                compiles.push({...job, platform: route.platform, signal});
                return job.promise;
            },
            ackArtifactFormat, ackMachineConfig,
            runMachineConfig: async (config, options) => boots.push({config, options})
        });
        editor.setCodeActionPreference('run:pascal:z80', 'bw-ack-run');
        const abandoned = editor.runAck(false, 'z80', 'cpm');
        const original = editor._codeRunRoute;
        editor.setCodeActionPreference('run:pascal:z80', 'bw-ack-z80bench-run');
        assert.equal(compiles[0].signal.aborted, true);
        assert.equal(editor.state.busy, false);
        assert.equal(editor.state.status, '');
        assert.notEqual(editor._codeRunRoute, original);
        const replacement = editor.runAck(false, 'z80', 'z80bench');
        if (outcome === 'rejects') compiles[0].reject(new Error('old compiler failure'));
        else compiles[0].resolve(Uint8Array.of(1));
        await abandoned;
        assert.equal(editor.state.busy, true);
        assert.match(editor.state.status, /Z80 bench ROM/);
        assert.equal(boots.length, 0);
        const replacementBytes = Uint8Array.of(2);
        compiles[1].resolve(replacementBytes);
        await replacement;
        assert.equal(boots.length, 1);
        assert.equal(boots[0].options.codeRoute, editor._codeRunRoute);
        assert.equal(boots[0].options.fetcher().bytes, replacementBytes);
        assert.equal(boots[0].options.isCurrent(), true);
        assert.equal(editor.state.busy, false);
        assert.equal(editor.state.status, '');
    });
}

test('an ACK compile reports initialization and current progress, then aborts on a same-route edit', async () => {
    const job = deferred();
    const boots = [];
    let pending;
    const c = 'int main(void) { return 0; }';
    const editor = editorFor('z80', 'c', c, {
        ackArtifactFormat, ackMachineConfig,
        compileAck: (_text, _route, options) => { pending = options; return job.promise; },
        runMachineConfig: async config => boots.push(config)
    }, {output: 'old output'});
    const run = editor.runAck(false, 'z80', 'cpm');
    assert.match(editor.state.status, /Preparing compiler/);
    assert.equal(editor.state.output, null);
    pending.onProgress({event: 'start', index: 0});
    assert.match(editor.state.status, /Compiling/);
    editor.setState({buffers: {c: 'int main(void) { return 1; }'}});
    assert.equal(pending.signal.aborted, true);
    assert.equal(editor.state.busy, false);
    editor.setState({buffers: {c}, status: 'new document'});
    pending.onProgress({event: 'start', index: 0});
    job.resolve(Uint8Array.of(1));
    await run;
    assert.equal(editor.state.status, 'new document');
    assert.deepEqual(boots, []);
});

test('Code Stop aborts an ACK Run before an old artifact can launch', async () => {
    const builds = [];
    const boots = [];
    const editor = editorFor('i8086', 'occam', "output ! 'X'; '*n'", {
        ackArtifactFormat, ackMachineConfig,
        compileAck: (_source, route, {signal}) => {
            const job = deferred();
            builds.push({...job, platform: route.platform, signal});
            return job.promise;
        },
        runMachineConfig: async (config, options) => boots.push({config, options})
    });
    const first = editor.runAck(false, 'i8086', 'msdos86');
    assert.equal(builds[0].platform, 'msdos86');
    editor.stopCodeRun();
    assert.equal(builds[0].signal.aborted, true);
    assert.equal(editor.state.busy, false);
    const second = editor.runAck(false, 'i8086', 'msdos86');
    builds[0].resolve(Uint8Array.of(1));
    await first;
    assert.equal(editor.state.busy, true);
    assert.equal(boots.length, 0);
    builds[1].resolve(Uint8Array.of(2));
    await second;
    assert.equal(editor.state.busy, false);
    assert.equal(boots.length, 1);
    assert.deepEqual(boots[0].options.fetcher().bytes, Uint8Array.of(2));
});

test('Code Stop aborts a pending CP/M Forth fetch and lets a replacement run', async () => {
    const media = {id: 'forth-cpm'};
    const loads = [];
    const boots = [];
    const editor = editorFor('z80', 'forth', '21 2 * . cr', {
        libraryMedia: [media],
        openLibraryMedia: (item, {signal}) => {
            assert.equal(item, media);
            const load = {...deferred(), signal};
            loads.push(load);
            return load.promise;
        },
        runCpmForth: async (config, source, options) => boots.push({config, source, options})
    });
    editor.L.forthCpmRunning = 'Starting zForth on CP/M';
    const abandoned = editor.runForthOnCpm();
    assert.equal(editor.state.busy, true);

    editor.stopCodeRun();
    assert.equal(loads[0].signal.aborted, true);
    assert.equal(editor.state.busy, false);
    const replacement = editor.runForthOnCpm();
    loads[0].resolve({id: 'abandoned'});
    await abandoned;
    assert.equal(boots.length, 0);
    assert.equal(editor.state.busy, true);

    const config = {id: 'replacement'};
    loads[1].resolve(config);
    await replacement;
    assert.equal(boots.length, 1);
    assert.equal(boots[0].config, config);
    assert.equal(boots[0].source, '21 2 * . cr');
    assert.equal(boots[0].options.controllerConsole, true);
    assert.equal(boots[0].options.signal.aborted, false);
    assert.equal(editor.state.busy, false);
});

test('Code Stop revokes a CP/M Forth launch that is waiting for attachment', async () => {
    const ready = deferred();
    const attach = deferred();
    const editor = editorFor('z80', 'forth', '42 . cr', {
        libraryMedia: [{id: 'forth-cpm'}],
        openLibraryMedia: async () => ({}),
        runCpmForth: async (_config, _source, options) => {
            ready.resolve(options);
            await attach.promise;
            throw new Error('obsolete attachment failure');
        }
    }, {output: 'old output'});
    editor.L.forthCpmRunning = 'Starting zForth on CP/M';
    editor.L.forthCpmFailed = message => message;
    const run = editor.runForthOnCpm();
    const options = await ready.promise;
    assert.equal(options.awaitBoot, true);
    assert.equal(options.isCurrent(), true);
    assert.equal(editor.state.output, null);

    editor.stopCodeRun();
    assert.equal(options.signal.aborted, true);
    assert.equal(options.isCurrent(), false);
    attach.resolve();
    await run;
    assert.equal(editor.state.busy, false);
    assert.equal(editor.state.status, '');
});

test('Cowgol revokes the first run after changing the Scratch Stage CP/M profile and back', async () => {
    const editor = editorFor(null, 'cowgol', 'include "cowgol.coh";', {
        cowgolApplicationAvailable: () => false,
        cowgolInAppAvailable: target => ['z80-cpm', 'i8080-cpm'].includes(target),
        cowgolTargetForDevice,
        cowgolCompilerAvailable: Boolean
    });
    editor.setCodeActionPreference('run:cowgol:', 'bw-cowgol-in-app-z80-cpm');
    const original = editor._codeRunRoute;
    const run = editor.runNativeCowgol({compilerTarget: 'z80-cpm'});
    const {signal} = editor._libraryBuild;
    assert.equal(editor.state.busy, true);
    editor.setCodeActionPreference('run:cowgol:', 'bw-cowgol-in-app-i8080-cpm');
    editor.setCodeActionPreference('run:cowgol:', original.profile);
    assert.notEqual(editor._codeRunRoute, original);
    assert.equal(signal.aborted, true);
    await run;
    assert.equal(editor.state.busy, false);
    assert.equal(editor.state.status, '');
});

const basicRuns = [
    {device: 'pico', profile: 'pico-crispbasic', media: 'picobb-rp2040', launcher: 'runPicoBasic'},
    {device: 'i8086', profile: 'gwbasic-dos', media: 'gwbasic-dos', launcher: 'runGuestBasic'}
];
function basicFixture ({device, profile, media, launcher}) {
    const loads = [];
    const boots = [];
    const config = {};
    const listing = '10 PRINT 42';
    const item = {id: media, codeFromFloppy: disk => ({
        rebuild: (text, signal) => ({config: disk, fetcher: () => ({text, signal})})
    })};
    const load = (selected, signal) => {
        assert.equal(selected, item);
        const pending = deferred();
        loads.push({...pending, signal});
        return pending.promise;
    };
    const editor = editorFor(device, 'basic', listing, {
        libraryMedia: [item],
        openLibraryMedia: (selected, {signal}) => load(selected, signal),
        loadLibraryFloppy: (selected, _local, signal) => load(selected, signal),
        runMachineConfig: async (selected, options) => {
            assert.equal(selected, config);
            const boot = deferred();
            boots.push({...boot, options});
            if (options.awaitBoot) await boot.promise;
        }
    }, {basicProfile: profile, basicEngine: 'crispbasic'});
    const run = () => editor[launcher](editor.activeCode(), editor.selectedBasicProfile());
    return {editor, run, loads, boots, config, listing};
}

for (const route of basicRuns) {
    test(`${route.profile} keeps its Code run alive until the debugger acknowledges attachment`, async () => {
        const {editor, run, loads, boots, config, listing} = basicFixture(route);
        const active = run();
        loads[0].resolve(config);
        await Promise.resolve();
        const boot = boots[0];
        assert.equal(boot.options.codeRoute, editor._codeRunRoute);
        assert.equal(boot.options.signal, loads[0].signal);
        assert.equal(boot.options.awaitBoot, true);
        assert.equal(boot.options.isCurrent(), true);
        assert.equal(editor.state.busy, true);
        if (route.device === 'pico') {
            assert.equal(boot.options.picoBasicSource, listing);
            assert.equal(boot.options.picoBasicLibrary, 'crispbasic');
        } else {
            assert.deepEqual(boot.options.fetcher(), {text: listing, signal: loads[0].signal});
        }
        boot.resolve();
        await active;
        assert.equal(editor.state.busy, false);
        assert.equal(editor.state.status, '');
    });

    test(`${route.profile} rejects an obsolete media download after a profile round trip`, async () => {
        const {editor, run, loads, boots, config} = basicFixture(route);
        const old = run();
        editor.setState({basicProfile: 'crispbasic'});
        assert.equal(loads[0].signal.aborted, true);
        assert.equal(editor.state.busy, false);
        editor.setState({basicProfile: route.profile});
        const replacement = run();
        loads[0].reject(new Error('obsolete disk failure'));
        await old;
        assert.equal(boots.length, 0);
        assert.equal(editor.state.busy, true);
        assert.equal(editor.state.status, 'Loading');
        loads[1].resolve(config);
        await Promise.resolve();
        boots[0].reject(new Error('current attachment failed'));
        await replacement;
        assert.equal(editor.state.status, 'current attachment failed');
        assert.equal(editor.state.busy, false);
    });

    test(`${route.profile} invalidates a queued attachment when the machine changes`, async () => {
        const {editor, run, loads, boots, config} = basicFixture(route);
        const active = run();
        loads[0].resolve(config);
        await Promise.resolve();
        editor.setState({libraryTarget: 'z80'});
        assert.equal(boots[0].options.signal.aborted, true);
        assert.equal(boots[0].options.isCurrent(), false);
        assert.equal(editor.state.busy, false);
        editor.setState({status: 'Z80 ready'});
        boots[0].reject(new Error('old debugger rejected the attach'));
        await active;
        assert.equal(editor.state.status, 'Z80 ready');
    });
}

test('Pico BASIC releases its launch when the profile changes during USB serial shutdown', async () => {
    const closed = deferred();
    const {editor, run, loads, boots} = basicFixture(basicRuns[0]);
    editor.closePicoBasicHardware = () => closed.promise;
    const active = run();
    assert.equal(editor.state.busy, true);
    editor.setState({basicProfile: 'pico-piccolo'});
    assert.equal(editor.state.busy, false);
    assert.equal(editor.state.status, '');
    closed.resolve();
    await active;
    assert.deepEqual(loads, []);
    assert.deepEqual(boots, []);
});

test('Compiled CrispBASIC ignores a target chooser left open across a profile round trip', async () => {
    const target = deferred();
    const compiles = [];
    const editor = editorFor('z80', 'basic', '10 PRINT 42', {
        pickLocale: () => 'en',
        crispBasicSourceTargets: [{id: 'cpm8080', label: 'CP/M'}],
        prepareCompiledBasic: options => compiles.push(options)
    }, {basicProfile: 'crispbasic'});
    editor.chooseCodeTarget = () => target.promise;
    const compile = editor.compileCrispBasic({chooseTarget: true});
    editor.setState({basicProfile: 'bbc'});
    editor.setState({basicProfile: 'crispbasic'});
    target.resolve('cpm8080');
    await compile;
    assert.deepEqual(compiles, []);
    assert.ok(!editor.state.busy);
});

test('choosing CrispBASIC CP/M clears the attached BBC BASIC profile on the same machine', async () => {
    const source = '10 PRINT 42';
    const editor = editorFor('z80', 'basic', source, {basicProfileCompatible}, {
        basicProfile: 'bbc',
        libraryProgram: {language: 'basic', machine: 'z80', basicProfile: basicProfileFor('z80', 'bbc')}
    });
    editor.setGenOpt = patch => editor.setState(patch);
    await editor.selectBasicProfile(CRISPBASIC_CPM_PROFILE);
    assert.equal(editor.selectedBasicProfile().id, CRISPBASIC_CPM_PROFILE);
    assert.equal(editor.codeDevice(), 'z80');
    assert.equal(editor.state.libraryProgram, null);
    assert.equal(editor.activeCode(), source);
});

test('Run on the Z80 CrispBASIC profile hands an 8080 CP/M image to the Controller', async () => {
    const source = '10 PRINT 42';
    const bytes = Uint8Array.of(1, 2, 3);
    const launches = [];
    const editor = editorFor('z80', 'basic', source, {
        crispBasicCpmAvailable, ackMachineConfig,
        prepareCompiledBasic: async options => {
            assert.equal(options.device, 'z80');
            assert.equal(options.source, source);
            return {target: 'cpm8080', c: 'int main(void) { return 0; }'};
        },
        compileAck: async (_c, route) => {
            assert.equal(route.platform, 'cpm');
            assert.equal(route.device, 'z80');
            return bytes;
        },
        runMachineConfig: (config, options) => runMachineConfig(config, {...options,
            dispatch: detail => {
                launches.push({config, options, detail});
                detail.bootCompletion?.resolve();
            }})
    }, {basicProfile: CRISPBASIC_CPM_PROFILE});
    await editor.runBasic();
    assert.equal(launches.length, 1);
    const [{config, options, detail}] = launches;
    assert.equal(detail.machineView, 'controller');
    assert.equal(detail.slotId, 'com');
    assert.deepEqual(detail.bytes, bytes);
    assert.equal(config.machine, 'z80');
    assert.deepEqual(config.provenance, {language: 'basic', compilerTarget: 'cpm8080'});
    assert.deepEqual(Object.keys(config.slots), ['com']);
    assert.equal(options.fetcher().bytes, bytes);
    assert.equal(options.awaitBoot, true);
    assert.equal(options.signal.aborted, false);
    assert.equal(editor.selectedBasicProfile().id, CRISPBASIC_CPM_PROFILE);
    assert.equal(editor.activeCode(), source);
    assert.equal(editor.state.busy, false);
});

test('Compiled CrispBASIC revokes a queued CP/M attachment after changing profiles and back', async () => {
    const attachment = deferred();
    const reachedDebugger = deferred();
    const editor = editorFor(null, 'basic', '10 PRINT 42', {
        prepareCompiledBasic: async () => ({target: 'cpm8080', c: 'int main(void) { return 0; }'}),
        ackRouteFor, ackMachineConfig,
        crispBasicCpmAvailable: device => device === null,
        compileAck: async () => Uint8Array.of(1),
        runMachineConfig: async (_config, options) => {
            reachedDebugger.resolve(options);
            await attachment.promise;
        }
    }, {basicProfile: 'crispbasic'});
    const active = editor.compileCrispBasic({runOnBoard: true});
    const options = await Promise.race([reachedDebugger.promise, active]);
    assert.ok(options, 'Run must queue a CP/M attachment');
    assert.equal(options.codeRoute, editor._codeRunRoute);
    assert.equal(options.isCurrent(), true);
    editor.setState({basicProfile: 'crispbasic-sdl'});
    editor.setState({basicProfile: 'crispbasic'});
    assert.equal(options.isCurrent(), false);
    attachment.resolve();
    await active;
    assert.equal(editor.state.busy, false);
    assert.equal(editor.state.status, '');
});

test('the ACK EM console owns output and clears its Controller terminal on Stop or profile change', async () => {
    const runs = [];
    let terminal;
    let displayed;
    const editor = editorFor(null, 'fortran', '      END\n', {
        ackArtifactFormat,
        compileAck: async () => Uint8Array.of(42),
        runAckEmWorker: (platform, image, options) => {
            const job = deferred();
            runs.push({...job, platform, image, ...options});
            return job.promise;
        },
        window: {dispatchEvent: () => {}, bwMirrorMachineTerminal: (session, focus) => {
            assert.equal(focus, true);
            assert.equal(session.focusOnOpen, true);
            terminal = session;
            const unsubscribe = session.subscribe(output => { displayed = output; });
            return () => {
                unsubscribe();
                if (terminal === session) terminal = null;
            };
        }}
    });
    const output = new TextEncoder();
    editor.setCodeActionPreference('run:fortran:', 'bw-ack-in-app-em22-run');
    const first = editor.runAck(false, null, 'em22');
    await Promise.resolve();
    assert.equal(runs[0].platform, 'em22');
    assert.equal(terminal.title, 'EM22 console');
    runs[0].onOutput(output.encode('partial'));
    assert.equal(displayed, 'partial');
    editor.stopCodeRun();
    assert.equal(runs[0].signal.aborted, true);
    assert.equal(terminal, null);

    editor.setCodeActionPreference('run:fortran:', 'bw-ack-in-app-em24-run');
    const second = editor.runAck(false, null, 'em24');
    await Promise.resolve();
    assert.equal(terminal.title, 'EM24 console');
    runs[0].onOutput(output.encode('stale'));
    runs[0].resolve(0);
    await first;
    assert.equal(editor.state.busy, true);
    assert.equal(displayed, '');
    const hello = output.encode('Grüße\n');
    runs[1].onOutput(hello.subarray(0, 3));
    runs[1].onOutput(hello.subarray(3));
    runs[1].resolve(0);
    await second;
    assert.equal(displayed, 'Grüße\n');
    assert.equal(editor.state.output, 'Grüße\n');
    assert.equal(editor.state.busy, false);

    editor.setCodeActionPreference('run:fortran:', 'bw-ack-in-app-em44-run');
    assert.equal(terminal, null);
});

for (const [platform, language, program, title, expectedCpu] of [
    ['linux68k', 'algol68', '.BEGIN .END', 'Linux 68K console', 68040],
    ['linux68000', 'c', 'int main(void) { return 0; }', 'Linux Motorola 68000 console', 68000]
]) {
    test(`the ACK ${platform} profile revokes an old worker and shows its replacement in Controller`, async () => {
        const workers = [];
        let terminal;
        let displayed;
        const editor = editorFor(null, language, program, {
            ackAvailableRoutes: (lang, device) => lang === language && !device ? [ackRouteFor(lang, null, platform)] : [],
            ackRouteAvailable: (lang, device, target) => lang === language && !device && target === platform,
            ackArtifactFormat,
            compileAck: async () => Uint8Array.of(42),
            runLinux68kWorker: (_bytes, {signal, cpu}) => {
                assert.equal(cpu, expectedCpu);
                const job = deferred();
                workers.push({...job, signal});
                return job.promise;
            },
            window: {dispatchEvent: () => {}, bwMirrorMachineTerminal: session => {
                terminal = session;
                const unsubscribe = session.subscribe(output => { displayed = output; });
                return () => {
                    unsubscribe();
                    if (terminal === session) terminal = null;
                };
            }}
        });
        editor.setCodeActionPreference(`run:${language}:`, `bw-ack-in-app-${platform}-run`);
        const old = editor.runAck(false, null, platform);
        await Promise.resolve();
        assert.equal(terminal.title, title);
        editor.stopCodeRun();
        assert.equal(workers[0].signal.aborted, true);
        assert.equal(terminal, null);

        const replacement = editor.runAck(false, null, platform);
        await Promise.resolve();
        workers[0].resolve({stdout: 'stale', stderr: '', exitCode: 0});
        await old;
        assert.equal(displayed, '');
        assert.equal(editor.state.busy, true);

        workers[1].resolve({stdout: 'new output\n', stderr: 'guest stderr\n', exitCode: 6});
        await replacement;
        assert.equal(displayed, 'new output\nguest stderr\n');
        assert.equal(editor.state.output, displayed);
        assert.ok(editor.state.status.includes(`${title} exited with status 6`));
        assert.equal(editor.state.busy, false);
        editor.setCodeActionPreference(`run:${language}:`, 'bw-ack-in-app-em24-run');
        assert.equal(terminal, null);
    });
}

test('the compact EMVM Download action saves the linked bytecode without opening Controller', async () => {
    const downloads = [];
    const compiled = Uint8Array.of(42);
    const editor = editorFor(null, 'pascal', 'program Demo; begin end.', {
        ackArtifactFormat,
        compileAck: async (_source, route) => {
            assert.equal(route.platform, 'emvm');
            return compiled;
        },
        window: {bwMirrorMachineTerminal: () => assert.fail('Download has no console')},
        downloadBlob: async (name, blob) => downloads.push([name, blob.type, new Uint8Array(await blob.arrayBuffer())])
    });
    await editor.runAck(true, null, 'emvm');
    assert.deepEqual(downloads, [['ack-emvm.out', 'application/octet-stream', compiled]]);
    assert.equal(editor.state.busy, false);
});

test('ACK Linux ELF downloads save exact bytes from Scratch Stage and never launch a runner', async () => {
    const builds = [];
    const saves = [];
    const artifact = Uint8Array.of(0x7f, 0x45, 0x4c, 0x46);
    const bindings = {
        ackArtifactExportRoutes, ackArtifactFormat,
        compileAck: async (_source, route) => {
            builds.push(route.platform);
            return artifact;
        },
        downloadBlob: async (name, blob) => saves.push([name, new Uint8Array(await blob.arrayBuffer())])
    };
    const editor = editorFor(null, 'fortran', '      END\n', bindings);
    for (const platform of ['linux386', 'linuxmips', 'linuxppc']) {
        await editor.runAck(false, null, platform);
        assert.ok(!editor.state.busy);
        assert.equal(builds.includes(platform), false);
        await editor.runAck(true, null, platform);
    }
    const board = editorFor('z80', 'fortran', '      END\n', bindings);
    await board.runAck(true, 'z80', 'linux386');
    assert.deepEqual(builds, ['linux386', 'linuxmips', 'linuxppc']);
    assert.deepEqual(saves, builds.map(platform => [`ack-${platform}.elf`, artifact]));
});

test('the generic 8052 Run and Download use the ACK UART profile', async () => {
    const terminal = {title: null, text: null};
    const downloads = [];
    const image = Uint8Array.of(42);
    const editor = editorFor('generic-8052', 'c', 'int main(void) { return 0; }', {
        ackArtifactFormat,
        compileAck: async (_source, route) => {
            assert.equal(route.device, 'generic-8052');
            assert.equal(route.platform, 'mcs51');
            return image;
        },
        window: {bwMirrorMachineTerminal: session => {
            terminal.title = session.title;
            return session.subscribe(text => { terminal.text = text; });
        }},
        runAck8052Worker: async (bytes, {onOutput, signal}) => {
            assert.equal(bytes, image);
            assert.equal(signal.aborted, false);
            onOutput(new TextEncoder().encode('8052 UART 42\n'));
            return 0;
        },
        downloadBlob: async (name, blob) => downloads.push([name, new Uint8Array(await blob.arrayBuffer())])
    });
    await editor.runAck(false, 'generic-8052', 'mcs51');
    assert.match(terminal.title, /Generic 8052/);
    assert.equal(terminal.text, '8052 UART 42\n');
    assert.equal(editor.state.output, terminal.text);
    await editor.runAck(true, 'generic-8052', 'mcs51');
    assert.deepEqual(downloads, [['ack-mcs51.ihx', image]]);
    assert.equal(editor.state.busy, false);
});

test('PDP-11 uses explicit disk loading, discards stale verification, and waits for Run', async () => {
    const reads = [];
    const boots = [];
    let picks = 0;
    let displayed;
    const firmware = Uint8Array.of(7, 1);
    const v7Disk = Uint8Array.of(42);
    const editor = editorFor('pdp11-v7', 'c', 'int main(void) { return 0; }', {
        ackArtifactFormat,
        readPdp11Disk: file => {
            const job = deferred();
            reads.push({...job, file});
            return job.promise;
        },
        compileAck: async (_source, route) => {
            assert.equal(route.platform, 'pdpv7');
            return firmware;
        },
        runAckPdp11: async (disk, image, {signal}) => {
            boots.push({disk, image, signal});
            return {stdout: 'UNIX V7 42\n', exitCode: 0};
        },
        window: {bwMirrorMachineTerminal: session => session.subscribe(text => { displayed = text; })}
    });
    editor.pdp11DiskPicker = {click: () => { picks++; }};

    await editor.runAck(false);
    assert.equal(picks, 0);
    assert.match(editor.state.status, /Load unix_v7_rl.dsk/);
    assert.equal(boots.length, 0);
    editor.choosePdp11Disk();
    assert.equal(picks, 1);
    const first = editor.loadPdp11Disk('original');
    editor.stopCodeRun();
    reads[0].resolve(v7Disk);
    await first;
    assert.equal(boots.length, 0);

    editor.choosePdp11Disk();
    assert.equal(picks, 2);
    const second = editor.loadPdp11Disk('replacement');
    reads[1].resolve(v7Disk);
    await second;
    assert.equal(boots.length, 0);
    assert.equal(editor.state.pdp11DiskLoaded, true);
    await editor.runAck(false);
    assert.equal(boots.length, 1);
    assert.equal(boots[0].image, firmware);
    assert.equal(boots[0].disk, v7Disk);
    assert.equal(displayed, 'UNIX V7 42\n');
    assert.equal(editor.state.output, displayed);
});

test('a saved Pascal engine, provider or profile unavailable here never invokes ACK', async () => {
    const source = 'program Saved(output); { Straße }\r\nbegin writeln(42) end.\r\n';
    const editor = editorFor(null, 'pascal', source, {compileAck: () => assert.fail('unexpected compiler')});
    for (const [engine, provider, action, expected] of [
        ['future-pascal', null, 'bw-ack-in-app-em44-run', /future-pascal/],
        ['ack', 'foreign-c89', 'bw-ack-in-app-em44-run', /foreign-c89/],
        ['ack', null, 'missing-action', /missing-action/]
    ]) {
        const saved = createCodeDocument({lang: 'pascal', code: source,
            pascal: {engine, provider, profiles: {'scratch-stage': action}}});
        Object.assign(editor.state, editor.codeDocumentState(readCodeDocument(JSON.parse(serializeCodeDocument(saved)))));
        for (const download of [false, true]) {
            await editor.runAck(download, null, 'em44');
            assert.match(editor.state.status, expected);
        }
        assert.equal(editor.activeCode(), source);
        assert.equal(editor.codeActionPreference('run:pascal:'), action);
    }
});

test('opening a legacy Pascal project adopts the browser ACK choice once and reopens independently', () => {
    const source = 'program Old;\r\n{ Grüße } begin end.\r\n';
    const raw = new Map([['bw-run:pascal:', 'bw-ack-in-app-em44-run']]);
    const editor = editorFor(null, 'pascal', source, {localStorage: {
        getItem: key => raw.get(key), setItem: (key, value) => raw.set(key, value)
    }});
    editor.state = {...editor.state, ...editor.codeDocumentState(readCodeDocument({lang: 'pascal', code: source}))};
    editor.setCodeActionPreference('run:pascal:', 'bw-ack-in-app-em22-run');
    const doc = editCodeDocument(editor.codeDocumentSnapshot(), {lang: 'pascal', code: source.replace('Old', 'Edited')});
    raw.set('bw-run:pascal:', 'bw-ack-in-app-em24-run');
    editor.state = {...editor.state, ...editor.codeDocumentState(readCodeDocument(JSON.parse(serializeCodeDocument(doc))))};
    assert.equal(editor.codeActionPreference('run:pascal:'), 'bw-ack-in-app-em22-run');
    assert.equal(editor.activeCode(), source.replace('Old', 'Edited'));
});

test('an ACK Pascal run without an explicit platform honors the reopened Stage action', async () => {
    const source = 'program Sum(output); begin writeln(42) end.';
    const document = createCodeDocument({lang: 'pascal', code: source,
        pascal: {engine: 'ack', provider: 'standalone-pascal', profiles: {'scratch-stage': 'bw-ack-in-app-em44-run'}}});
    const compiled = [];
    const editor = editorFor(null, 'pascal', source, {ackArtifactFormat,
        compileAck: async (_source, route) => { compiled.push(route.platform); return Uint8Array.of(1); }
    }, {codeDocument: readCodeDocument(JSON.parse(serializeCodeDocument(document)))});
    editor.runAckConsole = async route => { assert.equal(route.platform, 'em44'); };
    await editor.runAck();
    assert.deepEqual(compiled, ['em44']);
    await editor.runAck(false, null, 'em22');
    assert.deepEqual(compiled, ['em44']);
    assert.match(editor.state.status, /EM44/);
});

for (const route of basicRuns) {
    test(`explicit Stop cancels a ${route.profile} media fetch and permits a fresh run`, async () => {
        const {editor, run, loads, boots, config} = basicFixture(route);
        const first = run();
        editor._onExplicitStopCodeRun();
        assert.equal(loads[0].signal.aborted, true);
        assert.equal(editor.state.busy, false);
        const next = run();
        loads[0].resolve(config);
        await first;
        assert.equal(boots.length, 0);
        assert.equal(editor.state.busy, true);
        loads[1].resolve(config);
        await Promise.resolve();
        boots[0].resolve();
        await next;
        assert.equal(editor.state.busy, false);
    });

    test(`${route.profile} cancels its attachment on edit even when the source is restored quickly`, async () => {
        const {editor, run, listing, loads, boots, config} = basicFixture(route);
        const first = run();
        loads[0].resolve(config);
        await Promise.resolve();
        assert.equal(boots[0].options.isCurrent(), true);
        editor.setState({buffers: {basic: '10 PRINT 99'}});
        editor.setState({buffers: {basic: listing}});
        assert.equal(boots[0].options.signal.aborted, true);
        assert.equal(boots[0].options.isCurrent(), false);
        assert.equal(editor.state.busy, false);
        boots[0].resolve();
        await first;
        assert.equal(editor.state.status, '');
    });
}

test('Stop aborts the compiled BASIC CP/M compiler and a late artifact cannot boot over a second run', async () => {
    const compiles = [];
    const launches = [];
    const editor = editorFor('z80', 'basic', '10 PRINT 42', {
        crispBasicCpmAvailable, ackMachineConfig, basicCompilerTarget: () => 'cpm8080',
        prepareCompiledBasic: async () => ({target: 'cpm8080', c: 'built source'}),
        compileAck: (_c, _route, {signal} = {}) => {
            const job = deferred();
            compiles.push({...job, signal});
            return job.promise;
        },
        runMachineConfig: async (_config, options) => launches.push(options)
    }, {basicProfile: CRISPBASIC_CPM_PROFILE});
    const old = editor.runBasic();
    await nextTurn();
    editor._onExplicitStopCodeRun();
    assert.equal(compiles[0].signal?.aborted, true);
    assert.equal(editor.state.busy, false);
    const fresh = editor.runBasic();
    await nextTurn();
    compiles[0].resolve(Uint8Array.of(1));
    await old;
    assert.equal(editor.state.busy, true);
    assert.deepEqual(launches, []);
    compiles[1].resolve(Uint8Array.of(2));
    await fresh;
    assert.deepEqual(launches[0].fetcher().bytes, Uint8Array.of(2));
    assert.equal(editor.state.busy, false);
});

test('Stop cancels compiled BASIC during CP/M attachment', async () => {
    const boot = deferred(), entered = deferred();
    const editor = editorFor('z80', 'basic', '10 PRINT 42', {
        crispBasicCpmAvailable, ackMachineConfig, basicCompilerTarget: () => 'cpm8080',
        prepareCompiledBasic: async () => ({target: 'cpm8080', c: 'built source'}),
        compileAck: async () => Uint8Array.of(1),
        runMachineConfig: async (_config, options) => { entered.resolve(options); return boot.promise; }
    }, {basicProfile: CRISPBASIC_CPM_PROFILE});
    const run = editor.runBasic();
    const options = await entered.promise;
    editor._onExplicitStopCodeRun();
    assert.equal(options.signal?.aborted, true);
    assert.equal(options.isCurrent(), false);
    assert.equal(editor.state.busy, false);
    boot.resolve();
    await run;
});

test('compiled STC BASIC stays stopped when the local compiler module arrives late', async () => {
    const install = deferred(), entered = deferred();
    const editor = editorFor('stc89c52rc', 'basic', '10 PRINT 42', {
        prepareCompiledBasic: async () => ({target: 'stc89c52rc', c: 'built source'}),
        requestCompiledBasicStcBuild: () => assert.fail('superseded STC build reached compiler')
    }, {basicProfile: 'bbc-c89'});
    editor.installLocalCompilerRouting = () => { entered.resolve(); return install.promise; };
    const pending = editor.compileCrispBasic({runOnBoard: true});
    await entered.promise;
    editor._onExplicitStopCodeRun();
    install.resolve();
    await pending;
    assert.equal(editor.state.busy, false);
    assert.equal(editor.state.status, '');
});

test('editing compiled Uno BASIC aborts the compiler and releases the editor immediately', async () => {
    const pending = deferred(), entered = deferred();
    const editor = editorFor('arduino-uno', 'basic', '10 PRINT 42', {
        prepareCompiledBasic: async () => ({target: 'arduino-uno', c: 'built source'}),
        requestCompiledBasicBuild: ({compile}) => compile('built source', 'atmega328p', 'hex', 'c', {})
    }, {basicProfile: 'bbc-c99'});
    editor.hostedCompileC = (...args) => { entered.resolve(args.at(-1)); return pending.promise; };
    editor.deliverAssembly = () => assert.fail('stale BASIC firmware was delivered');
    const run = editor.compileCrispBasic({runOnBoard: true});
    const signal = await entered.promise;
    editor.setState({buffers: {basic: '10 PRINT 99'}});
    assert.equal(signal?.aborted, true);
    assert.equal(editor.state.busy, false);
    pending.resolve({hex: 'old'});
    await run;
    assert.equal(editor.activeCode(), '10 PRINT 99');
});

test('Pico firmware and Spectrum ROM exports invalidate the deferred save on Stop', async () => {
    for (const device of ['pico', 'zx48']) {
        const picker = deferred(), entered = deferred();
        const editor = editorFor(device, 'basic', '10 PRINT 42', {
            loadPicoBasicFirmware: async () => Uint8Array.of(1),
            buildCrispBasicSpectrumImage: async () => ({rom: Uint8Array.of(1)}),
            downloadBlob: (_name, _blob, options) => { entered.resolve(options); return picker.promise; }
        });
        editor.picoBasicHardwareText = () => 'firmware ready';
        if (device === 'pico') editor.selectedBasicProfile = () => ({id: 'pico-bbcbasic'});
        const pending = device === 'pico' ? editor.downloadPicoBasicFirmware({media: 'picobb-rp2040'}) :
            editor.runSpectrumBasic({download: true});
        const options = await entered.promise;
        assert.equal(options?.isCurrent?.(), true);
        editor._onExplicitStopCodeRun();
        assert.equal(options?.isCurrent?.(), false);
        picker.resolve();
        await pending;
        assert.equal(editor.state.status, '');
    }
});

test('a stopped micro:bit BASIC build cannot enter the firmware conversion or deferred save', async () => {
    for (const download of [false, true]) {
        const firmware = deferred(), entered = deferred();
        const editor = editorFor('microbit', 'basic', '10 PRINT 42', {
            buildMicrobitBasicFirmware: (_src, signal) => { entered.resolve(signal); return firmware.promise; },
            microbitV2HexToElf: () => assert.fail('conversion started after Stop')
        });
        editor.selectedBasicProfile = () => ({id: 'microbit-basic-test'});
        editor.saveBlob = () => assert.fail('save started after Stop');
        const pending = editor.runMicrobitBasic({download});
        const signal = await entered.promise;
        editor._onExplicitStopCodeRun();
        assert.equal(signal.aborted, true);
        firmware.resolve({hex: 'old'});
        await pending;
        assert.equal(editor.state.busy, false);
    }
});

test('a micro:bit HEX export supplies current ownership throughout the save', async () => {
    const picker = deferred(), entered = deferred();
    const editor = editorFor('microbit', 'basic', '10 PRINT 42', {
        buildMicrobitBasicFirmware: async () => ({hex: 'new'})
    });
    editor.selectedBasicProfile = () => ({id: 'microbit-basic-test'});
    editor.saveBlob = (_source, _name, _mime, options) => { entered.resolve(options); return picker.promise; };
    const pending = editor.runMicrobitBasic({download: true});
    const options = await entered.promise;
    assert.equal(options.isCurrent?.(), true);
    editor._onExplicitStopCodeRun();
    assert.equal(options.isCurrent?.(), false);
    picker.resolve();
    await pending;
});

function retroFixture (device, {module, fetch, pulseError} = {}) {
    const frames = new Map();
    const next = () => {
        const [id, callback] = frames.entries().next().value;
        frames.delete(id);
        callback();
    };
    let frameId = 0;
    const profile = device === 'z80' ? 'bbc' : 'msbasic';
    const editor = editorFor(device, 'basic', '10 PRINT 42\n20 END', {
        fetch: fetch ?? (async url => ({ok: true, arrayBuffer: async () =>
            Uint8Array.from(readFileSync(new URL(`../packages/scratch-gui/${url}`, import.meta.url))).buffer})),
        loadRetroBasicModule: module ?? (async () => ({BbcZ80Runner, BbcAcornZ80Runner, LiveBbcZ80Runner, BasicMachineRunner:
            pulseError ? class { start () { return this; } pump () { throw pulseError; } } : BasicMachineRunner})),
        requestAnimationFrame: callback => { frames.set(++frameId, callback); return frameId; },
        cancelAnimationFrame: id => frames.delete(id),
        editBasicLineNumbers: text => text
    }, {basicOutputRunId: 0});
    editor.selectedBasicProfile = () => ({id: profile});
    editor.z80BasicNumberingIssue = () => null;
    return {editor, frames, next};
}

for (const device of ['z80', 'eater6502']) {
    test(`${device} BASIC executes its bundled ROM and releases the run after an actual output`, async () => {
        const {editor, frames, next} = retroFixture(device);
        await editor.runBasic();
        assert.equal(editor.state.running, true);
        for (let i = 0; i < 200 && frames.size; i++) next();
        assert.equal(editor.state.running, false);
        assert.match(editor.state.output, /^\s*42\s*$/);
    });
}

test('Z80 Direct keys reach the running interpreter only and VDU omits the CP/M source echo', async () => {
    const {editor, frames, next} = retroFixture('z80');
    const key = (key, modifiers = {}) => {
        let captured = false;
        editor.directBasicKey({key, ...modifiers, preventDefault () { captured = true; }, stopPropagation () {}});
        return captured;
    };
    const advance = until => {
        for (let i = 0; i < 100 && frames.size && !until(); i++) next();
        assert.ok(until(), editor.state.output);
    };
    editor.state.buffers.basic = '10 REM loader must stay hidden\n20 VDU 22,1\n30 PRINT GET\n40 END';
    await editor.runBasic();
    assert.equal(key('Z'), false);
    advance(() => editor.state.basicDirectKeys);
    assert.equal(key('s', {ctrlKey: true}), false);
    assert.equal(key('Tab', {shiftKey: true}), false);
    assert.equal(key('x', {nativeEvent: {isComposing: true}}), false);
    assert.equal(key('A'), true);
    advance(() => !editor.state.running);
    assert.match(editor.state.basicRawOutput, /^\x16\x01\s*65\s*$/);
    assert.equal(editor.state.basicDirectKeys, false);
    assert.equal(key('B'), false);
    assert.equal(frames.size, 0);

    for (const action of ['stop', 'edit', 'device']) {
        editor.state.buffers.basic = '10 INPUT A$\n20 PRINT A$';
        await editor.runBasic();
        advance(() => editor.state.basicDirectKeys);
        const stale = [...frames.values()][0];
        if (action === 'stop') editor.stopCodeRun();
        if (action === 'edit') editor.setState({buffers: {basic: '10 END'}});
        if (action === 'device') editor.setState({libraryTarget: 'eater6502'});
        assert.equal(editor.state.running, false);
        assert.equal(editor.state.basicDirectKeys, false);
        assert.equal(key('B'), false);
        assert.equal(frames.size, 0);
        stale();
        assert.equal(frames.size, 0);
    }
});

test('Stop during an INTRO transition revokes the load and retains the edited launcher', async () => {
    const requested = deferred();
    const response = deferred();
    const source = '1 REM BW-LIVE\n2 REM BW-INTRO de\n3 U%=2:Z%=&454C53:C%=246:CALL 5,S%,T%,U%,V%,W%,X%,Y%,Z%:END';
    const fetch = async (path, {signal}) => {
        if (path === 'static/roms/bbcbasic.com') {
            return {ok: true, arrayBuffer: async () => Uint8Array.from(readFileSync(
                new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url))).buffer};
        }
        requested.resolve({path, signal});
        return response.promise;
    };
    const {editor, frames, next} = retroFixture('z80', {fetch});
    editor.state.buffers.basic = source;
    await editor.runBasic();
    for (let i = 0; i < 100 && frames.size; i++) next();
    assert.equal(frames.size, 0);
    assert.equal(editor.state.running, true);
    const {path, signal} = await requested.promise;
    assert.equal(path, 'static/crispbasic/electron-z80/de-piano.bas');
    editor.stopCodeRun();
    assert.ok(signal.aborted);
    response.resolve({ok: true, text: async () => '1 REM BW-LIVE\n2 PROCmain\n3 END'});
    await nextTurn();
    assert.equal(frames.size, 0);
    assert.equal(editor.activeCode(), source);
    assert.equal(editor.state.running, false);
    assert.equal(editor.state.basicDirectKeys, false);
    assert.equal(editor._z80Sound, null);
});

test('Stop during the legacy BASIC module import prevents an obsolete ROM download', async () => {
    const chunk = deferred();
    const {editor} = retroFixture('z80', {
        module: () => chunk.promise,
        fetch: () => assert.fail('requested a ROM after Stop')
    });
    const run = editor.runBasic();
    editor.stopCodeRun();
    chunk.resolve({BbcZ80Runner, BbcAcornZ80Runner, LiveBbcZ80Runner});
    await run;
    assert.equal(editor.state.running, false);
});

test('editing 6502 BASIC aborts its ROM body read and does not create a stale runner', async () => {
    const body = deferred(), entered = deferred();
    const {editor, frames} = retroFixture('eater6502', {
        module: async () => ({BasicMachineRunner: class { constructor () { assert.fail('started a stale runner'); } }}),
        fetch: async (_url, {signal} = {}) => ({ok: true, arrayBuffer: () => { entered.resolve(signal); return body.promise; }})
    });
    const run = editor.runBasic();
    const signal = await entered.promise;
    editor.setState({buffers: {basic: '10 PRINT 99'}});
    assert.equal(signal?.aborted, true);
    assert.equal(editor.state.running, false);
    body.resolve(Uint8Array.of(0).buffer);
    await run;
    assert.equal(frames.size, 0);
});

test('changing machines removes the pending BASIC frame and an emulator exception releases the editor', async () => {
    const first = retroFixture('eater6502');
    await first.editor.runBasic();
    assert.equal(first.frames.size, 1);
    first.editor.setState({libraryTarget: 'z80'});
    assert.equal(first.frames.size, 0);
    assert.equal(first.editor.state.running, false);

    const second = retroFixture('eater6502', {pulseError: new Error('test CPU trap')});
    await second.editor.runBasic();
    second.next();
    assert.equal(second.frames.size, 0);
    assert.equal(second.editor.state.running, false);
    assert.match(second.editor.state.output, /test CPU trap/);
});

test('a local UNIX V7 disk can supersede an in-flight Media Lab download without a stuck download state', async () => {
    const hosted = deferred(), local = deferred();
    let signal, reads = 0;
    const editor = editorFor(PDP11_DEVICE, 'c', 'program', {
        downloadPdp11Disk: abort => { signal = abort; return hosted.promise; },
        readPdp11Disk: () => { reads++; return local.promise; }
    });
    editor.preparePdp11DiskRequest();
    const old = editor.loadPdp11Disk(null, true);
    assert.equal(editor.state.pdp11DiskDownloading, true);
    editor.preparePdp11DiskRequest();
    assert.equal(signal.aborted, true);
    assert.equal(editor.state.pdp11DiskDownloading, false);
    const active = editor.loadPdp11Disk('unix_v7_rl.dsk');
    await editor.loadPdp11Disk('duplicate notification');
    assert.equal(reads, 1);
    hosted.resolve(Uint8Array.of(1));
    await old;
    editor.setState({buffers: {c: 'edited while reading'}});
    const bytes = Uint8Array.of(2);
    local.resolve(bytes);
    await active;
    assert.equal(editor._pdp11Disk, bytes);
    assert.equal(editor.state.pdp11DiskLoaded, true);
    assert.equal(editor.state.pdp11DiskDownloading, false);
});

test('switching language cancels a pending ACK translation and its late fallback', async () => {
    const entered = deferred();
    const pending = deferred();
    let calls = 0;
    const editor = editorFor(null, 'pascal', 'program Demo; begin end.', {
        compileAck: (_text, _route, {signal}) => {
            calls++;
            entered.resolve(signal);
            return pending.promise;
        },
        // Since #2825 the debug build of standalone Pascal on EM44 is the
        // packaged Pascal-debug compile; its refusal must not fall back either.
        compileAckPascalDebug: (_text, {signal}) => {
            calls++;
            entered.resolve(signal);
            return pending.promise;
        },
        window: {bwMirrorMachineTerminal: () => assert.fail('obsolete ACK request reached Controller')}
    });
    editor.props.isVisible = false;
    editor.ackEmDebugRequested = () => true;
    const run = editor.runAck(false, null, 'em44');
    const signal = await entered.promise;
    await editor.switchTab('pascal-m');
    assert.equal(editor.state.lang, 'pascal-m');
    assert.equal(signal.aborted, true);
    pending.reject(Object.assign(new Error('line numbers unavailable'), {code: 'UNSUPPORTED_OPTION'}));
    await run;
    assert.equal(calls, 1, 'a retired build never falls back to a second compile');
    assert.equal(editor.state.busy, false);
});

test('a replaced UNIX V7 disk invalidates the ACK run that began with the previous disk', async () => {
    const entered = deferred();
    const pending = deferred();
    const editor = editorFor(PDP11_DEVICE, 'c', 'int main(void) { return 0; }', {
        ackAvailableRoutes: (lang, device) => [ackRouteFor(lang, device, 'pdpv7')],
        ackRouteAvailable: () => true,
        compileAck: (_source, route, {signal}) => {
            assert.equal(route.platform, 'pdpv7');
            entered.resolve(signal);
            return pending.promise;
        },
        runAckPdp11: () => assert.fail('old run attached the replacement disk')
    });
    editor._pdp11Disk = Uint8Array.of(1);
    const run = editor.runAck(false, PDP11_DEVICE, 'pdpv7');
    const signal = await entered.promise;
    editor._pdp11Disk = Uint8Array.of(2);
    editor.setState({pdp11DiskLoaded: true});
    assert.equal(signal.aborted, true);
    pending.resolve(Uint8Array.of(42));
    await run;
    assert.equal(editor.state.busy, false);
});

for (const [kind, name, action] of [
    ['ack', 'ack-emvm.out', editor => editor.runAck(true, null, 'emvm')],
    ['pascual', 'demo-pascual-c.zip', editor => editor.exportPascualDesktopC()],
    ['cowgol-em', 'cowgol.out', editor => editor.runNativeCowgol({download: true, compilerTarget: 'em44'})],
    ['cowgol-wasm', 'cowgol.wasm', editor => editor.runNativeCowgol({download: true, compilerTarget: 'wasm32'})]
]) {
    test(`explicit Stop withdraws a deferred ${kind} download without stale status`, async () => {
        const entered = deferred();
        const dismissed = deferred();
        const compiled = Uint8Array.of(42);
        const cowgol = kind.startsWith('cowgol');
        const editor = editorFor(null, cowgol ? 'cowgol' : 'pascal', cowgol ? 'print(42);' : 'program Demo; begin end.', {
            ackArtifactFormat, compileAck: async () => compiled,
            exportPascalDesktopC: async () => ({filename: name, bytes: compiled, receipt: {}}),
            pascualExportSummary: () => assert.fail('obsolete Pascual export was reported'),
            cowgolApplicationAvailable: target => target === 'wasm32',
            cowgolInAppAvailable: target => target === 'em44',
            cowgolCompilerAvailable: Boolean,
            isCowgolEmTarget: target => target === 'em44',
            loadCowgolCompiler: async () => ({
                compileCowgol: async () => ({filename: name, bytes: compiled}),
                linkCowgolEm: async () => ({filename: name, bytes: compiled})
            }),
            downloadBlob: async (filename, blob, {isCurrent}) => {
                entered.resolve({filename, blob, isCurrent});
                await dismissed.promise;
                throw new Error('obsolete dialog result');
            }
        });
        const pending = action(editor);
        const {filename, blob, isCurrent} = await entered.promise;
        try {
            assert.equal(filename, name);
            assert.deepEqual(new Uint8Array(await blob.arrayBuffer()), compiled);
            assert.equal(isCurrent(), true);
            editor._onExplicitStopCodeRun();
            editor.setState({status: 'Current operation'});
            assert.equal(isCurrent(), false);
        } finally {
            dismissed.resolve();
            await pending;
        }
        assert.equal(editor.state.status, 'Current operation');
        assert.equal(editor.state.busy, false);
    });
}

for (const stage of ['adapter', 'session']) {
    test(`an obsolete EM debug ${stage} cannot mount or register on a replacement route`, async () => {
        const entered = deferred();
        const ready = deferred();
        const controller = new AbortController();
        const original = {};
        let releaseCount = 0;
        const editor = editorFor(null, 'pascal', 'program Demo; begin end.', {
            window: {bwMirrorMachineTerminal: () => assert.fail('obsolete debug console mounted')},
            codeIdeSessionFor: () => assert.fail('obsolete EM session registered'),
            loadEmIdeAdapter: async () => {
                if (stage === 'adapter') { entered.resolve(); return ready.promise; }
                return {};
            },
            createAckEmDebugSession: async () => {
                if (stage === 'adapter') assert.fail('obsolete adapter started a worker');
                entered.resolve();
                await ready.promise;
                return {session: {}, release: () => { releaseCount++; }};
            }
        });
        editor.codeSourceDebugIdentity = () => ({id: 'main.pas'});
        editor._codeRunRoute = original;
        const run = editor.runAckEmDebug({label: 'EM44'}, Uint8Array.of(42), {
            source: editor.activeCode(), lang: 'pascal', selection: original,
            signal: controller.signal, current: () => editor._codeRunRoute === original
        });
        await entered.promise;
        editor._codeRunRoute = {};
        controller.abort();
        ready.resolve({});
        await run;
        assert.equal(releaseCount, stage === 'session' ? 1 : 0);
    });
}

test('replacing a console releases its previous mirror, and an aborted request mounts nothing', async () => {
    let attached = 0;
    let detached = 0;
    const editor = editorFor(null, 'pascal', 'program Demo; begin end.', {
        ackArtifactFormat,
        runAckEmWorker: async () => 0,
        window: {bwMirrorMachineTerminal: () => {
            attached++;
            return () => { detached++; };
        }}
    });
    const origin = new AbortController();
    const label = {platform: 'em44', label: 'EM44'};
    await editor.runAckConsole(label, Uint8Array.of(1), origin.signal, () => true);
    await editor.runAckConsole(label, Uint8Array.of(2), origin.signal, () => true);
    assert.deepEqual([attached, detached], [2, 1]);
    origin.abort();
    await editor.runAckConsole(label, Uint8Array.of(3), origin.signal, () => false);
    assert.deepEqual([attached, detached], [2, 1]);
    editor._ackConsoleUnmirror();
    assert.equal(detached, 2);
});

test('a later SQLite database cannot be replaced by a pending native Save or its error', async () => {
    const entered = deferred();
    const dismissed = deferred();
    const editor = editorFor(null, 'sql', 'SELECT 42;', {
        downloadBlob: async (name, blob, {isCurrent}) => {
            entered.resolve({name, blob, isCurrent});
            await dismissed.promise;
            throw new Error('obsolete save error');
        }
    });
    editor._sqliteDatabase = Uint8Array.of(42);
    const old = editor.saveInAppSql();
    const {name, blob, isCurrent} = await entered.promise;
    assert.equal(name, 'LAB.DB');
    assert.equal(blob.type, 'application/vnd.sqlite3');
    assert.equal(isCurrent(), true);
    editor._sqliteDatabase = Uint8Array.of(3);
    editor.setState({status: 'New database ready'});
    assert.equal(isCurrent(), false);
    dismissed.resolve();
    await old;
    assert.equal(editor.state.status, 'New database ready');
});

test('switching from in-app SQL cancels the real Code worker request', async () => {
    const entered = deferred();
    const pending = deferred();
    const editor = editorFor(null, 'sql', 'SELECT 42;', {
        loadSqlite: async () => ({SQLITE_DB_BYTES: 512 * 1024, requestSqlite: (_request, {signal}) => {
            entered.resolve(signal);
            return pending.promise;
        }})
    });
    const query = editor.executeInAppSql('run');
    const signal = await entered.promise;
    await editor.switchTab('pascal-m');
    assert.equal(signal.aborted, true);
    assert.equal(editor.state.lang, 'pascal-m');
    pending.resolve({database: Uint8Array.of(42)});
    await query;
    assert.equal(editor._sqliteDatabase, undefined);
    assert.equal(editor.state.busy, false);
});

test('Stop releases a running EM debug worker before waiting for its startup result', async () => {
    const entered = deferred();
    const workerResult = deferred();
    const controller = new AbortController();
    const hooks = [];
    const editor = editorFor(null, 'pascal', 'program Demo; begin end.', {
        loadEmIdeAdapter: async () => ({createEmIdeAdapter: () => ({})}),
        createAckEmDebugSession: async () => ({
            session: {setBreakpoints () {}, start () { entered.resolve(); return workerResult.promise; }},
            release: () => { hooks.push('worker stopped'); workerResult.resolve(); }
        }),
        codeIdeSessionFor: () => ({register: () => ({release: () => hooks.push('debugger released')})}),
        window: {bwMirrorMachineTerminal: () => () => hooks.push('console detached')}
    }, {ideBreakpoints: [1]});
    editor.codeSourceDebugIdentity = () => ({id: 'main.pas'});
    const running = editor.runAckEmDebug({label: 'EM44'}, Uint8Array.of(42), {
        source: editor.activeCode(), lang: 'pascal', selection: editor._codeRunRoute,
        signal: controller.signal, current: () => !controller.signal.aborted
    });
    await entered.promise;
    controller.abort();
    assert.deepEqual(hooks, ['console detached', 'worker stopped']);
    await running;
    assert.deepEqual(hooks, ['console detached', 'worker stopped', 'debugger released']);
});
