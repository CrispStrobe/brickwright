// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {ACK_EM_MAX_IMAGE_BYTES, ACK_EM_MODELS, executeAckEm, readAckEmImagePlatform}
    from '../overlay/scratch-gui/static/ack-em22/runtime.mjs';
import createLegacyEmModule from '../overlay/scratch-gui/static/ack-em22/stage-em-int.mjs';
import {ackArtifactFormat, ackDiskImage, ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {readLocalCodeProgram} from '../overlay/scratch-gui/src/lib/bw-machines/local-code-program.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {createI8086DosBench} from '../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js';
import {runDosProgram} from '../overlay/scratch-gui/src/lib/bw-debug/dos-compile.js';
import {runAckExternalEm} from '../overlay/scratch-gui/src/lib/bw-lang/ack-em-console.js';
import {ackWasmBundle, loadAckCompiler} from './helpers/ack-wasm-package.mjs';
import {scopeAfter} from './helpers/js-scope.mjs';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {createCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const importer = readPseudocodeImporterSource();
const methods = ['pickLinkedAckImage () {', 'pickCodeArtifact (kind, target = null) {', "async openCodeArtifact (file, kind = 'ack-em') {",
    'async runAckConsole (route, image, signal, current) {', 'stopCodeRun () {', 'syncCodeRunRoute () {']
    .map(signature => codeEditorMethod(importer, signature)).join('\n');
const legacyBinary = readFileSync(new URL('../overlay/scratch-gui/static/ack-em22/stage-em-int.wasm', import.meta.url));
const loadRunner = () => import(new URL('em.mjs', ackWasmBundle));
const encode = text => new TextEncoder().encode(text);

const editor = bindings => {
    const terminals = [];
    const window = {
        bwMirrorMachineTerminal (session, focus) {
            assert.equal(focus, true);
            const terminal = {label: session.title, updates: []};
            terminals.push(terminal);
            const unsubscribe = session.subscribe(text => terminal.updates.push(text));
            return () => { terminal.closed = true; unsubscribe(); };
        }
    };
    const Editor = codeDocumentEditorClass(importer, methods, {
        ACK_EM_MAX_IMAGE_BYTES, readAckEmImagePlatform, readLocalCodeProgram, window, ackArtifactFormat, ...bindings
    });
    const pane = new Editor();
    const code = 'DEVICE Z80\nWHEN flag clicked:\n  say "keep this"\n';
    const circuitModel = {};
    pane.props = {vm: {runtime: {circuitModel}}, isVisible: false};
    pane.state = {lang: 'pseudocode', buffers: {pseudocode: code},
        codeDocument: createCodeDocument({lang: 'pseudocode', code})};
    pane.setState = update => {
        Object.assign(pane.state, typeof update === 'function' ? update(pane.state) : update);
        pane.syncCodeRunRoute();
    };
    pane.L = {ackReadingLinked: 'Reading the EM image…', ackLinkedExited: (label, status) => `${label}: exit ${status}`,
        stError: message => `Error: ${message}`, codeNoOutput: '(no output)'};
    let picks = 0;
    pane.linkedAckImagePicker = {click: () => { picks++; }};
    pane.syncCodeRunRoute();
    const open = file => {
        pane.pickLinkedAckImage();
        return pane.openCodeArtifact(file);
    };
    return {pane, terminals, circuitModel, open, get picks () { return picks; }};
};

const localFile = (name, bytes) => ({name, size: bytes.length, arrayBuffer: async () => Uint8Array.from(bytes).buffer});
const linkedHeader = (word, pointer) => {
    const image = new Uint8Array(16 + 8 * pointer);
    const header = new DataView(image.buffer);
    header.setUint16(0, 0x0ead, true);
    header.setUint16(6, 3, true);
    header.setUint16(8, word, true);
    header.setUint16(10, pointer, true);
    return image;
};

test('linked EM detection checks the real model and validates sliced binary inputs', () => {
    for (const [platform, {word, pointer}] of Object.entries(ACK_EM_MODELS)) {
        const image = linkedHeader(word, pointer);
        const padded = new Uint8Array(image.length + 12);
        padded.set(image, 5);
        assert.equal(readAckEmImagePlatform(padded.subarray(5, 5 + image.length)), platform);
        assert.throws(() => readAckEmImagePlatform(image.subarray(0, -1)), /executable size/);
        image[6] = 2;
        assert.throws(() => readAckEmImagePlatform(image), /version 3/);
    }
    assert.throws(() => readAckEmImagePlatform(Uint8Array.of(0xad, 0)), /compact EM module/);
    assert.throws(() => readAckEmImagePlatform(linkedHeader(8, 8)), /data model 8\/8/);
    assert.throws(() => readAckEmImagePlatform(encode('not a linked image')), /linked ACK EM/);
});

for (const platform of Object.keys(ACK_EM_MODELS)) {
    test(`opening an already linked ${platform} image runs in Controller and preserves the Code document`, async t => {
        const {createCompiler} = await loadAckCompiler();
        const compiler = createCompiler({baseURL: ackWasmBundle, timeoutMs: 90000});
        t.after(() => compiler.dispose());
        const code = '#include <stdio.h>\nint main(void) { puts("Hello linked EM"); return 17; }\n';
        const {artifact} = await compiler.compile({language: 'c', target: platform, files: {'program.c': code}});
        const f = editor({
            runAckEmWorker: (model, image, {onOutput}) => {
                assert.notEqual(platform, 'em44');
                assert.equal(model, platform);
                return executeAckEm(createLegacyEmModule, legacyBinary, image, model, onOutput);
            },
            runAckExternalEm: (image, {signal}) => {
                assert.equal(platform, 'em44');
                return runAckExternalEm(image, {signal, loadRunner});
            }
        });
        const {codeDocument, buffers} = f.pane.state;
        await f.open(localFile('program.out', artifact));
        assert.equal(f.picks, 1);
        assert.equal(f.pane.state.codeDocument, codeDocument);
        assert.equal(f.pane.state.buffers, buffers);
        assert.equal(f.pane.props.vm.runtime.circuitModel, f.circuitModel);
        assert.equal(f.pane.state.output, 'Hello linked EM\n');
        assert.equal(f.pane.state.status, `${platform.toUpperCase()} · program.out: exit 17`);
        assert.equal(f.terminals[0].updates.at(-1), 'Hello linked EM\n');
        assert.equal(f.pane.state.busy, false);
    });
}

test('invalid images and oversized reads leave the previous transcript intact', async () => {
    const f = editor();
    f.pane.state.output = 'previous output';
    let clears = 0;
    f.pane._ackConsoleUnmirror = () => { clears++; };
    await f.open(localFile('wrong.out', Uint8Array.of(0xad, 0)));
    assert.match(f.pane.state.status, /Link the compact EM module/);
    await f.open({name: 'oversize.out', size: ACK_EM_MAX_IMAGE_BYTES + 1,
        arrayBuffer: () => assert.fail('an oversized file was read')});
    assert.match(f.pane.state.status, /exceeds 16 MiB/);
    assert.equal(f.pane.state.output, 'previous output');
    assert.equal(f.terminals.length, 0);
    assert.equal(clears, 0);
    assert.equal(f.pane.state.busy, false);
});

test('Stop during the file read revokes the launch, then a different image can run', async () => {
    const f = editor({runAckExternalEm: async () => ({stdout: encode('replacement'), stderr: new Uint8Array(), exitCode: 0})});
    let resolveRead;
    const delayedRead = new Promise(resolve => { resolveRead = resolve; });
    const pending = f.open({name: 'old.out', size: 48, arrayBuffer: () => delayedRead});
    assert.equal(f.pane.state.busy, true);
    f.pane.stopCodeRun();
    assert.equal(f.pane.state.busy, false);
    await f.open(localFile('new.out', linkedHeader(4, 4)));
    resolveRead(linkedHeader(4, 4).buffer);
    await pending;
    assert.equal(f.terminals.length, 1);
    assert.equal(f.pane.state.output, 'replacement');
    assert.equal(f.pane.state.status, 'EM44 · new.out: exit 0');
});

test('editing the source while a linked EM worker is running suppresses its late output', async () => {
    let finish;
    let entered;
    const ready = new Promise(resolve => { entered = resolve; });
    const f = editor({runAckExternalEm: (_image, {signal}) => new Promise(resolve => {
        finish = resolve;
        entered(signal);
    })});
    const pending = f.open(localFile('old.out', linkedHeader(4, 4)));
    const signal = await ready;
    f.pane.setState({buffers: {pseudocode: 'newer edit'}});
    assert.equal(signal.aborted, true);
    assert.equal(f.terminals[0].closed, true);
    finish({stdout: encode('retired run'), stderr: new Uint8Array(), exitCode: 0});
    await pending;
    assert.equal(f.pane.state.output, null);
    assert.equal(f.pane.state.status, '');
    assert.equal(f.pane.state.busy, false);
});

test('an image choice from a retired Code route does not read the file', async () => {
    const f = editor();
    f.pane.pickLinkedAckImage();
    f.pane.setState({lang: 'c'});
    await f.pane.openCodeArtifact({name: 'wrong-route.out', size: 48,
        arrayBuffer: () => assert.fail('retired picker started reading')});
    assert.equal(f.terminals.length, 0);
    assert.equal(f.pane.state.busy, undefined);
});

test('focusing a Controller terminal expands the right pane and selects the Controller dock', () => {
    const gui = readFileSync(new URL('../overlay/scratch-gui/src/components/gui/gui.jsx', import.meta.url), 'utf8');
    const events = [];
    const panel = {setMode: mode => events.push(mode)};
    let active;
    const setTerminal = update => { active = typeof update === 'function' ? update(active) : update; };
    const window = {dispatchEvent: event => events.push(event.detail)};
    const controllerRuntime = {};
    const vm = {runtime: controllerRuntime};
    const createMirror = new Function('window', 'setCodeDisplay', 'setMachineTerminal', 'controllerPanel',
        'controllerRuntime', 'current',
        `return (session, focus) => ${scopeAfter(gui, 'window.bwMirrorMachineTerminal = (session, focus) => {')}`);
    const focus = createMirror(window, () => {}, setTerminal, panel, controllerRuntime,
        () => vm.runtime === controllerRuntime);
    const old = {};
    const replacement = {};
    const unmount = focus(old, false);
    assert.deepEqual(events, ['play'], 'the terminal is playable without changing the dock');
    focus(replacement, true);
    unmount();
    assert.equal(active.runtime, controllerRuntime);
    assert.equal(active.session, replacement);
    vm.runtime = {};
    focus(old, true)();
    assert.equal(active.session, replacement, 'a stale mirror cannot replace the mounted terminal');
    assert.deepEqual(events, ['play', 'play', {key: 'bw-right-pane-hidden', value: '0'}, {key: 'bw-debug-dock', value: 'controller'}]);
});

test('a newly mounted Controller selects a terminal that requested focus', () => {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/controller-panel-view.jsx',
        import.meta.url), 'utf8');
    const view = source.slice(source.indexOf('class ControllerPanelView'));
    const constructor = codeEditorMethod(view, 'constructor(props) {');
    const Panel = new Function(`return class extends Object {${constructor} _onPanelEvent () {}}`)();
    // Serial terminals are Controller widgets, so a terminal asking for focus opens the widget surface.
    assert.equal(new Panel({machineTerminal: {focusOnOpen: true}}).state.machineSurface, 'widgets');
    assert.equal(new Panel({machineTerminal: {}}).state.machineSurface, null);
});


const nativeFixtureSource = ' mes 2,2,2\n exp $main\n exp $putchar\n pro $main,0\n loc 81\n cal $putchar\n asp 2\n loc 10\n cal $putchar\n asp 2\n loc 0\n ret 2\n end 0\n';
for (const [platform, filename, kind, slot] of [
    ['msdos86', 'hello.com', 'i8086', 'com'],
    ['cpm', 'hello.com', 'z80', 'cpmsys'],
    ['pc86', 'hello.img', 'i8086', 'disk']
]) {
    test(`Code opens a downloaded ${platform} program while preserving the editor document`, async t => {
        const route = ackRouteFor('ack-em22', null, platform);
        const artifact = await compileAck(nativeFixtureSource, route, {loadCompiler: loadAckCompiler});
        const bytes = slot === 'disk' ? ackDiskImage(artifact) : artifact;
        const {promise, resolve: dispatch} = Promise.withResolvers();
        const {pane, circuitModel} = editor({
            runMachineConfig: (config, options) => runMachineConfig(config, {...options, dispatch})
        });
        let picked = false;
        pane.nativeCodeProgramPicker = {click: () => { picked = true; }};
        pane.pickCodeArtifact('native-program', platform);
        assert.equal(pane.nativeCodeProgramPicker.accept, slot === 'disk' ? '.img' : '.com');
        assert.equal(picked, true);
        const before = pane.state.codeDocument;
        const pending = pane.openCodeArtifact(localFile(filename, bytes), 'native-program');
        t.after(async () => { if (pane.state.busy) pane.stopCodeRun(); await pending; });
        const detail = await Promise.race([promise, pending.then(() => null)]);
        assert.ok(detail, pane.state.status);
        assert.equal(detail.kind, kind);
        assert.equal(detail.slotId, slot);
        assert.deepEqual(detail.bytes, bytes);
        assert.equal(detail.codeRoute, pane._codeRunRoute);
        if (slot === 'cpmsys') {
            assert.equal(detail.profile, 'cpm-system');
            assert.equal(detail.cpmLaunch, 'PROGRAM');
            assert.equal(detail.machineView, 'controller');
        }
        detail.bootCompletion.resolve();
        await pending;
        assert.equal(pane.state.busy, false);
        assert.equal(pane.state.status, '');
        assert.equal(pane.state.codeDocument, before);
        assert.equal(pane.props.vm.runtime.circuitModel, circuitModel);

        if (slot === 'cpmsys') {
            const {createCpmRunner} = await import(new URL('cpm.mjs', ackWasmBundle));
            const guest = createCpmRunner({baseURL: ackWasmBundle});
            t.after(() => guest.dispose());
            const result = await guest.run({artifact: detail.bytes});
            assert.equal(Buffer.from(result.stdout).toString(), 'Q\r\n');
        } else if (slot === 'com') {
            const result = await runDosProgram({bytes: detail.bytes, maxSteps: 300000});
            assert.deepEqual([result.terminated, result.exitCode, result.screen], [true, 0, 'Q\r\n']);
        } else {
            const guest = await createI8086DosBench({bytes: detail.bytes, format: 'disk'});
            for (let step = 0; step < 300000; step++) {
                guest.step();
                if (step % 1024 === 0 && guest.screenText().some(line => line.trim() === 'Q')) break;
            }
            assert.ok(guest.screenText().some(line => line.trim() === 'Q'), guest.screenText().join('\n'));
        }
    });
}

test('native imports reject wrong extensions, incompatible headers and invalid floppy sectors', async () => {
    await assert.rejects(readLocalCodeProgram(localFile('program.exe', Uint8Array.of(0xc3)), 'msdos86'), /\.COM file/);
    await assert.rejects(readLocalCodeProgram(localFile('program.com', encode('MZ')), 'msdos86'), /raw \.COM/);
    await assert.rejects(readLocalCodeProgram(localFile('program.com', new Uint8Array(0xe301)), 'cpm'), /between/);
    await assert.rejects(readLocalCodeProgram(localFile('program.img', new Uint8Array(512)), 'pc86'), /360 KiB/);
    await assert.rejects(readLocalCodeProgram(localFile('program.img', new Uint8Array(360 * 1024)), 'pc86'), /boot sector/);
});

test('Stop during a local file read and a stale file picker both avoid dispatching media', async () => {
    const {pane} = editor({runMachineConfig: () => assert.fail('superseded media was dispatched')});
    pane.nativeCodeProgramPicker = {click: () => {}};
    const read = Promise.withResolvers();
    pane.pickCodeArtifact('native-program', 'msdos86');
    await pane.openCodeArtifact(localFile('old.em', Uint8Array.of(1)));
    const pending = pane.openCodeArtifact({name: 'new.com', size: 1, arrayBuffer: () => read.promise}, 'native-program');
    assert.equal(pane.state.busy, true);
    pane.stopCodeRun();
    read.resolve(Uint8Array.of(0xc3).buffer);
    await pending;
    assert.equal(pane.state.busy, false);
    pane.pickCodeArtifact('native-program', 'msdos86');
    pane.setState({buffers: {...pane.state.buffers}});
    await pane.openCodeArtifact(localFile('changed.com', Uint8Array.of(0xc3)), 'native-program');
    assert.equal(pane.state.busy, false);
});
