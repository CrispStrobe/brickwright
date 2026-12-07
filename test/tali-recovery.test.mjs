// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {KIM1_PASCAL_TARGET} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-pascal-worksheet.js';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {balancedFrom} from './helpers/js-scope.mjs';
import {codeEditorMethod} from './helpers/code-document-editor.mjs';
import {runCodeActionFromFlag} from '../overlay/scratch-gui/src/components/tw-pseudocode/code-toolbar-options.js';
import {libraryMedia, readTaliRecovery} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {sha256Hex} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {bindGrayFramebufferToCircuit} from '../overlay/scratch-gui/src/lib/bw-machines/gray-framebuffer.js';
import {createTaliWorksheetCode, parseTaliRecovery, runTaliRecovery} from '../overlay/scratch-gui/src/lib/bw-machines/tali-recovery.js';

test('Tali recovery reads the pinned worksheet and preserves command order and receipts', async t => {
    const item = libraryMedia.find(row => row.id === 'tali-forth-65c02');
    const text = '\\ comment\r\n\\ expect: Data stack underflow\r\n99 +\r\ndepth drop\n';
    const sha256 = await sha256Hex(new TextEncoder().encode(text));
    t.mock.method(globalThis, 'fetch', async url => {
        const ref = new URL(url);
        assert.equal(ref.hostname, 'raw.githubusercontent.com');
        assert.equal(ref.pathname,
            '/CrispStrobe/brickwright-media-lab/8bb4288034e4ceeb0a7ace60c368d0fc5ac9170c/projects/tali-forth-65c02/samples/recovery.fs');
        return new Response(text);
    });
    const parsed = await readTaliRecovery({...item, taliRecovery: {...item.taliRecovery, sha256}});
    assert.deepEqual(parsed, [
        {number: 3, line: '99 +', expected: 'Data stack underflow'},
        {number: 4, line: 'depth drop', expected: null}
    ]);
    await assert.rejects(readTaliRecovery(item), /sha256 mismatch/);
});

test('Tali recovery rejects unpaired receipts and out-of-range commands', () => {
    assert.throws(() => parseTaliRecovery('drop\n\\ expect: error'), /incomplete command/);
    assert.throws(() => parseTaliRecovery('\\ expect: a\n\\ expect: b\nbye'), /one receipt/);
    assert.throws(() => parseTaliRecovery('x'.repeat(80)), /79 printable/);
    assert.throws(() => parseTaliRecovery('Guten Tag, Grüße'), /ASCII/);
});

test('Tali recovery sends each line only after its own complete guest reply', async () => {
    const program = parseTaliRecovery('\\ expect: Data stack underflow\n99 +\nanchor drop');
    const serialOutput = ["Type 'bye' to exit", '99 + Data stack underflow', ''];
    const sent = [];
    let prompted = false;
    const runner = {
        state: () => ({phase: 'running', serialOutput}),
        sendSerial (bytes) {
            sent.push(bytes);
            if (sent.length === 1) {
                serialOutput[2] = '99 + Data stack underflow';
                setTimeout(() => {
                    prompted = true;
                    serialOutput.push('');
                }, 30);
            } else {
                assert.ok(prompted, 'old receipt and partial line must never release the next command');
                serialOutput[3] = 'anchor drop  ok';
                serialOutput.push('');
            }
            return true;
        }
    };
    assert.equal(await runTaliRecovery(runner, program, () => true), true);
    assert.deepEqual(sent, ['99 +\r', 'anchor drop\r']);
});

test('Tali recovery stops sending if the run loses ownership', async () => {
    const commands = parseTaliRecovery('depth drop\nbye');
    const sent = [];
    let current = true;
    const runner = {
        state: () => ({phase: 'running', serialOutput: ["Type 'bye' to exit", '']}),
        sendSerial (bytes) {
            sent.push(bytes);
            current = false;
        }
    };
    assert.equal(await runTaliRecovery(runner, commands, () => current), false);
    assert.deepEqual(sent, ['depth drop\r']);
});

test('Tali accepts editable Forth with same-line output and multiline definitions', async () => {
    const source = ': twice\n2 * ;\n8 twice .';
    const serialOutput = ["Type 'bye' to exit", ''];
    const replies = new Map([
        [': twice\r', ': twice  compiled'],
        ['2 * ;\r', '2 * ;  ok'],
        ['8 twice .\r', '8 twice . 16  ok']
    ]);
    const runner = {
        state: () => ({phase: 'running', serialOutput}),
        sendSerial (bytes) {
            assert.ok(replies.has(bytes));
            serialOutput[serialOutput.length - 1] = replies.get(bytes);
            serialOutput.push('');
        }
    };
    assert.equal(await runTaliRecovery(runner, parseTaliRecovery(source), () => true), true);
    await assert.rejects(runTaliRecovery(runner, parseTaliRecovery(': twice'), () => true), /unfinished definition/);
});

test('Tali Code Run and green flag launch the edited worksheet on the selected 65C02', async () => {
    const gui = readFileSync(new URL('../overlay/scratch-gui/src/components/gui/gui.jsx', import.meta.url), 'utf8');
    const signature = 'onRun={async (cfg, opts) => {';
    const start = gui.indexOf(signature);
    assert.ok(start >= 0);
    const onRunBody = balancedFrom(gui, start + signature.lastIndexOf('{'), '{', '}');
    const launches = [];
    const tabs = [];
    const vm = {runtime: {}};
    const runMachine = async (config, options) => {
        launches.push({config, options});
        return {mode: 'functional'};
    };
    const onRun = new Function('runMachineConfig', 'props', 'vm', 'window', 'CODE_TAB_INDEX', 'setStandaloneMachine',
        `return async (cfg, opts) => ${onRunBody}`)(
        runMachine, {paneLayout: {middle: {upper: 'code'}}, onActivateTab: tab => tabs.push(tab)}, vm,
        {dispatchEvent () {}}, 3, () => {});
    const config = {machine: 'eater6502'};
    const code = createTaliWorksheetCode(config, ': anchor 42 ;', 'Recovery worksheet');
    await onRun(config, {code});
    assert.equal(launches[0].options.taliRecovery, undefined, 'opening Code boots an interactive guest');
    assert.deepEqual(tabs, [0], 'the library opens Code in the selected workspace layout');

    const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
        import.meta.url), 'utf8');
    const methods = ['openLibraryCode = event => {', 'allowsCodeLanguage (lang) {',
        'runLibraryProgram = async () => {', 'runActiveCode = event => {']
        .map(signature => codeEditorMethod(importer, signature)).join('\n');
    const Editor = new Function('isDosSourceLanguage', 'runCodeActionFromFlag', 'recordDiagnostic', 'KIM1_PASCAL_TARGET',
        `return class {${methods}}`)(() => false, runCodeActionFromFlag, () => {}, KIM1_PASCAL_TARGET);
    const editor = Object.assign(new Editor(), {
        props: {vm, isVisible: true}, state: {lang: 'basic', buffers: {pseudocode: 'DEVICE Z80\n'}},
        _codeRunRoute: {},
        authoredCodeState: (lang, text, target) => ({codeDocument: {lang, code: text, target}}),
        setState (update) {Object.assign(this.state, typeof update === 'function' ? update(this.state) : update);},
        cancelLibraryBuild () {}, cancelLibraryProgramRun () {},
        selectedPicoBasicMachine: () => null,
        codeModeSupported: () => false,
        codeDevice () {return this.state.libraryTarget;},
        activeCode () {return this.state.buffers[this.state.lang];}
    });
    editor.openLibraryCode({detail: vm.runtime.bwLibraryCode});
    assert.equal(editor.state.codeDocument.target, 'eater6502');
    assert.equal(editor.state.lang, 'forth');
    assert.equal(editor.allowsCodeLanguage('forth'), true);
    assert.equal(editor.activeCode(), ': anchor 42 ;');
    editor.state.buffers.forth = ': anchor 43 ;\n\\ expect: 43\nanchor . cr';
    await editor.runLibraryProgram();
    assert.equal(launches[1].options.taliRecovery.at(-1).expected, '43');

    editor.state.buffers.forth = ': anchor 44 ;\n\\ expect: 44\nanchor . cr';
    let flagged;
    editor._committedCodeRun = {device: 'eater6502', language: 'forth', choice: {
        id: 'bw-library-code-run',
        action () {flagged = editor.runLibraryProgram();}
    }};
    const event = new CustomEvent('bw-run-active-code', {cancelable: true, detail: {}});
    editor.runActiveCode(event);
    assert.equal(event.defaultPrevented, true);
    await flagged;
    assert.equal(launches[2].config, config);
    assert.equal(launches[2].options.taliRecovery.at(-1).expected, '44');
    assert.equal(launches[2].options.isCurrent(), true);
    editor.state.buffers.forth += '\n: another 45 ;';
    assert.equal(launches[2].options.isCurrent(), false);
    assert.equal(editor.state.busy, false);
});

test('the wired Tali worksheet follows the extracted board and stops on a circuit replacement', () => {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx',
        import.meta.url), 'utf8');
    const method = codeEditorMethod(source, 'handleWiredBootReady = (data, board, result) => {');
    const events = [];
    const ownership = {current: true};
    const host = {dispatchEvent: event => events.push(event)};
    const {callback, fixture} = wiredTaliFixture();
    const CircuitTab = new Function('window', 'bindGrayFramebufferToCircuit',
        `return class {${method}}`)(host, bindGrayFramebufferToCircuit);
    const editor = Object.assign(new CircuitTab(), fixture);
    editor._wiredExample.isCurrent = () => ownership.current;
    editor.handleWiredBootReady(editor.state.circuitData, fixture.board, callback);
    assert.deepEqual(events.map(event => event.type), ['bw-board-ready', 'bw-machine-media-load']);
    const media = events[1].detail;
    assert.equal(media.wired6502Board, fixture.board);
    assert.equal(media.machineConfig6502.pacedConsole, 'acia');
    assert.equal(media.taliRecoveryIsCurrent(), true);
    ownership.current = false;
    assert.equal(media.taliRecoveryIsCurrent(), false);
    ownership.current = true;
    fixture.board.nets = [];
    assert.equal(media.taliRecoveryIsCurrent(), false);
    fixture.board.nets = fixture.originalNets;
    assert.equal(media.taliRecoveryIsCurrent(), true);
    editor.props.vm.runtime.circuitBoard = {};
    assert.equal(media.taliRecoveryIsCurrent(), false);

    const cancelled = wiredTaliFixture();
    const replaced = Object.assign(new CircuitTab(), cancelled.fixture);
    replaced._wiredExample.isCurrent = () => false;
    replaced.handleWiredBootReady(replaced.state.circuitData, cancelled.fixture.board, cancelled.callback);
    assert.equal(cancelled.fixture.cancelled(), true);
    assert.equal(events.length, 2, 'a stale gallery request must never dispatch worksheet media');
});

test('reattaching the Tali ROM skips the original worksheet, while a fresh Run sends it', async () => {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx',
        import.meta.url), 'utf8');
    const browser = {};
    const methods = ['async _onMediaLoad (e) {', 'async _bootFromMedia (e) {', '_ownsCodeMedia (detail) {']
        .map(signature => codeEditorMethod(source, signature)).join('\n');
    const Panel = new Function('window', 'runTaliRecovery', `return class {${methods}}`)(browser, runTaliRecovery);
    const sent = [];
    const images = [];
    const completions = [];
    const open = () => {
        const serialOutput = ["Type 'bye' to exit", ''];
        const runner = {
            state: () => ({phase: 'running', serialOutput}),
            sendSerial (bytes) {
                sent.push(bytes);
                serialOutput[serialOutput.length - 1] = '42 . 42  ok';
                serialOutput.push('');
            }
        };
        return Object.assign(new Panel(), {
            state: {kind: 'eater6502', ui: {phase: 'idle'}},
            props: {vm: {runtime: {}}},
            _teardownRunner () {},
            _mountGuestTerminal () {},
            setState (update, done) { Object.assign(this.state, update()); done(); },
            runner () {
                images.push(this._bootMedia.bytes);
                this._runnerPromise = Promise.resolve(runner);
                return this._runnerPromise;
            },
            _startRunner: async () => ({accepted: true})
        });
    };
    const bytes = Uint8Array.of(0xea);
    const event = {detail: {slotId: 'rom', kind: 'eater6502', bytes,
        widgets: [{name: 'CRT', source: 'video'}], taliRecovery: parseTaliRecovery('42 .'),
        bootCompletion: {resolve: () => completions.push('first')}}};
    browser.__bwPendingMedia = {type: 'media', detail: event.detail};
    await open()._onMediaLoad(event);
    await open()._onMediaLoad(event);
    assert.deepEqual(images, [bytes, bytes]);
    assert.deepEqual(sent, ['42 .\r']);
    assert.deepEqual(completions, ['first']);

    const fresh = {detail: {...event.detail, bootCompletion: {resolve: () => completions.push('fresh')}}};
    browser.__bwPendingMedia = {type: 'media', detail: fresh.detail};
    await open()._onMediaLoad(fresh);
    assert.deepEqual(sent, ['42 .\r', '42 .\r']);
    assert.deepEqual(completions, ['first', 'fresh']);
});

function wiredTaliFixture () {
    const data = {};
    const originalNets = [];
    const board = {parts: [{}], nets: originalNets, getNets () {return this.nets;}};
    const regions = [{kind: 'ram', start: 0, end: 0x3fff}, {kind: 'rom', start: 0x8000, end: 0xffff}];
    const chips = [{kind: 'via', name: 'via', at: 0x6000}, {kind: 'acia', name: 'acia', at: 0x5000}];
    const machine = {
        regions, chips: [...chips, {kind: 'framebuffer', name: 'screen', at: 0x3000, size: 2048}],
        pacedConsole: 'acia', grayFramebuffer: {chip: 'screen', at: 0x3000, width: 64, height: 32, stride: 64, format: 'gray8'}
    };
    let cancelled = false;
    return {
        callback: {ok: true, regions, chips},
        fixture: {
            board, originalNets, cancelled: () => cancelled,
            props: {vm: {runtime: {}}}, state: {circuitData: data},
            _wiredExample: {data, media: {kind: 'eater6502', circuitVideo6502: machine,
                taliRecovery: parseTaliRecovery('42 .'), bootCompletion: {cancel: () => {cancelled = true;}}}}
        }
    };
}
