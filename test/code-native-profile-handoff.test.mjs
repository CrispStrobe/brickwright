// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {ackArtifactFormat, ackAvailableRoutes, ackMachineConfig, ackRouteAvailable, ackRouteFor, ackUsesPackagedCompiler, isAckFullEm} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {cowgolTargetForDevice} from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
import {ackEmConsoleLabel} from '../overlay/scratch-gui/src/lib/bw-lang/ack-emvm.js';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const methods = [
    'syncCodeRunRoute () {',
    'disposeCodeRun () {',
    'stopCodeRun () {',
    'async runAckConsole (job, image, current, {platform, label}) {',
    'setCodeActionPreference (key, selected) {',
    'async runAck (download = false, compilerDevice = this.codeDevice(), platform) {',
    "async runNativeCowgol ({download = false, surface = 'bench', compilerTarget} = {}) {",
    'async runPicoBasic (source, profile) {',
    'async runGuestBasic (source, profile) {',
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
        ackAvailableRoutes, ackRouteAvailable, ackRouteFor, ackUsesPackagedCompiler, isAckFullEm, ackEmConsoleLabel,
        ...bindings
    });
    const editor = new Editor();
    editor.props = {vm: {runtime: {}}};
    editor.state = {lang, libraryTarget: device, buffers: {[lang]: text}, ...state};
    editor.L = {ackLoading: 'Preparing compiler', stCompiling: 'Compiling', basicLoading: 'Loading', basicC99Compiling: 'Compiling BASIC', stError: message => `Error: ${message}`};
    editor.activeCode = () => editor.state.buffers[editor.state.lang];
    editor.setState = update => {
        Object.assign(editor.state, typeof update === 'function' ? update(editor.state) : update);
        editor.syncCodeRunRoute();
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

test('editing EM24 source cancels its console startup and releases the Run and Stop state', async () => {
    const jobs = [];
    const runs = [];
    const editor = editorFor(null, 'c', 'old source', {
        ackArtifactFormat, ackMachineConfig,
        compileAck: (text, _route, {signal}) => {
            const job = deferred();
            jobs.push({...job, text, signal});
            return job.promise;
        }
    });
    editor.runAckConsole = async (_job, bytes) => runs.push(bytes);
    const first = editor.runAck(false, null, 'em24');
    assert.equal(editor.state.codeSessionRunning, true);
    editor.setState({buffers: {c: 'new source'}});
    assert.equal(jobs[0].signal.aborted, true);
    assert.equal(editor.state.codeSessionRunning, false);
    assert.equal(editor.state.codeRunLabel, '');
    assert.equal(editor.state.busy, false);

    const second = editor.runAck(false, null, 'em24');
    jobs[0].resolve(Uint8Array.of(1));
    await first;
    assert.equal(editor.state.codeSessionRunning, true);
    assert.deepEqual(runs, []);
    assert.equal(jobs[1].text, 'new source');
    const replacement = Uint8Array.of(2);
    jobs[1].resolve(replacement);
    await second;
    assert.deepEqual(runs, [replacement]);
    assert.equal(editor.state.codeSessionRunning, false);
});

test('Stop cancels a pending compiled ACK guest launch', async () => {
    const job = deferred();
    const boots = [];
    let signal;
    const editor = editorFor('i8086', 'fortran', '      END\n', {
        ackArtifactFormat, ackMachineConfig,
        compileAck: (_text, _route, options) => {
            signal = options.signal;
            return job.promise;
        },
        runMachineConfig: async config => boots.push(config)
    });
    const run = editor.runAck(false, 'i8086', 'msdos86');
    editor.stopCodeRun();
    assert.equal(signal.aborted, true);
    assert.equal(editor.state.busy, false);
    job.resolve(Uint8Array.of(0xc3));
    await run;
    assert.deepEqual(boots, []);
});

test('Cowgol revokes the first run after changing the Scratch Stage CP/M profile and back', async () => {
    const editor = editorFor(null, 'cowgol', 'include "cowgol.coh";', {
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

test('Compiled CrispBASIC revokes a queued CP/M attachment after changing profiles and back', async () => {
    const attachment = deferred();
    const reachedDebugger = deferred();
    const editor = editorFor('z80', 'basic', '10 PRINT 42', {
        prepareCompiledBasic: async () => ({target: 'cpm8080', c: 'int main(void) { return 0; }'}),
        ackRouteFor, ackMachineConfig,
        compileAck: async () => Uint8Array.of(1),
        runMachineConfig: async (_config, options) => {
            reachedDebugger.resolve(options);
            await attachment.promise;
        }
    }, {basicProfile: 'crispbasic'});
    const active = editor.compileCrispBasic({runOnBoard: true});
    const options = await reachedDebugger.promise;
    assert.equal(options.codeRoute, editor._codeRunRoute);
    assert.equal(options.isCurrent(), true);
    editor.setState({basicProfile: 'bbc'});
    editor.setState({basicProfile: 'crispbasic'});
    assert.equal(options.isCurrent(), false);
    attachment.resolve();
    await active;
    assert.equal(editor.state.busy, false);
    assert.equal(editor.state.status, '');
});

test('the ACK EM console retains stopped output and clears its Controller terminal on profile change', async () => {
    const runs = [];
    let terminal;
    let displayed;
    const editor = editorFor(null, 'fortran', '      END\n', {
        ackArtifactFormat,
        compileAck: async () => Uint8Array.of(42),
        runAckFullEmWorker: (platform, image, options) => {
            const job = deferred();
            runs.push({...job, platform, image, ...options});
            return job.promise;
        },
        window: {dispatchEvent: () => {}, bwMirrorMachineTerminal: (session, focus) => {
            assert.equal(focus, true);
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
    assert.equal(displayed, 'partial');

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
    assert.equal(editor.state.output, null);
    assert.equal(editor.state.busy, false);

    editor.setCodeActionPreference('run:fortran:', 'bw-ack-in-app-em44-run');
    assert.equal(terminal, null);
});
