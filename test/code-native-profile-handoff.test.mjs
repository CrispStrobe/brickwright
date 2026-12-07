// SPDX-License-Identifier: BSD-3-Clause
import {createCodeDocument, editCodeDocument, readCodeDocument, serializeCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {ackArtifactExportRoutes, ackArtifactFormat, ackAvailableRoutes, ackMachineConfig, ackRouteAvailable, ackRouteFor, ackUsesPackagedCompiler, isAckEm} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {PDP11_DEVICE} from '../overlay/scratch-gui/src/lib/bw-lang/ack-pdp11.js';
import {cowgolTargetForDevice} from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
import {CRISPBASIC_CPM_PROFILE, crispBasicCpmAvailable} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {basicProfileCompatible, basicProfileFor} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const methods = [
    'syncCodeRunRoute () {',
    'stopCodeRun () {',
    'disposeCodeRun () {',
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
    'async compileCrispBasic ({runOnBoard = false, chooseTarget = false} = {}) {'
].map(signature => codeEditorMethod(source, signature)).join('\n');

function deferred () {
    let resolve, reject;
    const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
    return {promise, resolve, reject};
}

function editorFor (device, lang, text, bindings, state = {}) {
    const Editor = codeDocumentEditorClass(source, methods, {
        remoteMachineImagesAllowed: () => true,
        setCircuitView: () => {},
        ackAvailableRoutes, ackRouteAvailable, ackRouteFor, ackUsesPackagedCompiler, isAckEm, PDP11_DEVICE,
        ...bindings
    });
    const editor = new Editor();
    editor.props = {vm: {runtime: {}}};
    editor.state = {lang, libraryTarget: device, buffers: {[lang]: text}, ...state};
    editor.L = {ackLoading: 'Preparing compiler', stCompiling: 'Compiling', basicLoading: 'Loading', basicC99Compiling: 'Compiling BASIC', stError: message => `Error: ${message}`};
    editor.activeCode = () => editor.state.buffers[editor.state.lang];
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
            dispatch: detail => launches.push({config, options, detail})})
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
