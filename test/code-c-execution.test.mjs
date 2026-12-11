// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {createDebugSession, createDebugTarget} from 'bw-board';
import {loadCircuitModel} from '../scripts/lib/polarity-oracle.mjs';
import {hardwareCodeExamples} from '../overlay/scratch-gui/src/lib/code-example-hardware.js';
import {showDebuggerOnStage} from '../overlay/scratch-gui/src/lib/bw-debug/show-debugger-on-stage.js';
import {readStdioC} from '../overlay/scratch-gui/src/lib/sb3-creator-c-stdio.js';
import {directCProfile} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {codeEditorMethod} from './helpers/code-document-editor.mjs';
import {armRunFor} from '../overlay/scratch-gui/src/lib/bw-asm/arm-image.js';
import {asmTargetForDevice} from '../overlay/scratch-gui/src/lib/bw-asm/assemble-route.js';
import {stcAssemblyFirmware, stcRunFor} from '../overlay/scratch-gui/src/lib/bw-asm/stc-image.js';
import {sdccSourceDebugInfo, sdccDataSymbols, sdccLocalSymbols, sourceDigest} from '../overlay/scratch-gui/src/lib/code-debug-info.js';

const editorSource = readFileSync(new URL(
    '../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx', import.meta.url), 'utf8');
const methods = ['directCExecutionTarget () {', 'async runDirectC ({pseudocode = false} = {}) {', 'captureWiredCodeCircuit (kind) {',
    "async wired6502FirmwareRoute (circuit = this.captureWiredCodeCircuit('w65c02')) {",
    "beginCodeCBuild (readSource = () => this.state.buffers.c || '', options) {",
    'beginCodeBuild (readSource, {running = false, allowLanguageSwitch = false} = {}) {',
    "withSourceDebugInfo (detail, listing, source, {authoredFile = 'main.c', lang = 'c', statementStride = 0} = {}) {",
    "codeSourceDebugIdentity (text = this.activeCode(), lang = 'c') {"]
    .map(signature => codeEditorMethod(editorSource, signature)).join('\n');

const fixture = ({source, device = null, remote = true, compile = () => assert.fail('unexpected stage build'),
    hostedCompileC = () => assert.fail('unexpected native build')}) => {
    const events = [];
    const window = {dispatchEvent: event => events.push(event)};
    const Editor = new Function('asmTargetForDevice', 'armRunFor', 'stcRunFor', 'stcAssemblyFirmware',
        'remoteToolchainsAllowed', 'pickLocale', 'DEVICE_BY_ID', 'directCProfile', 'showDebuggerOnStage', 'window',
        'sdccSourceDebugInfo', 'sourceDigest', 'sdccDataSymbols', 'sdccLocalSymbols', 'setCircuitView', `return class {${methods}}`)(
        asmTargetForDevice, armRunFor, stcRunFor, stcAssemblyFirmware, () => remote, locale => locale, {}, directCProfile,
        showDebuggerOnStage, window, sdccSourceDebugInfo, sourceDigest, sdccDataSymbols, sdccLocalSymbols,
        view => events.push(view));
    const editor = new Editor();
    let starts = 0;
    const launched = [];
    Object.assign(editor, {
        props: {locale: 'en', vm: {start () {}, greenFlag: () => { starts++; }}},
        state: {lang: 'c', busy: false, buffers: {c: source}, ideBreakpoints: []},
        L: {noChips: 'Scratch stage', stError: message => message},
        setState: patch => Object.assign(editor.state, patch),
        activeCode: () => editor.state.buffers.c,
        codeDevice: () => device,
        currentStc: () => ({clock: 11059200}),
        arduboySourceMismatch: () => false,
        installLocalCompilerRouting: async () => events.push('local compiler routing'),
        leaveCardiac: () => events.push('CARDIAC cleanup'),
        deliverAssembly: detail => {
            launched.push(detail);
            events.push('firmware delivered');
            editor.setState({busy: false});
        },
        compile, hostedCompileC
    });
    return {editor, starts: () => starts, launched, events};
};

const stageSource = '/* @bw-program */\nstatic void s0_when_flag_clicked(void)\n{\n scratch_say(bw_str("42"));\n}\n';

test('Brickwright stage C starts the Scratch flag only when the checked conversion was applied and still owns the project', async () => {
    for (const [current, expected] of [[true, 1], [false, 0]]) {
        const f = fixture({source: stageSource, remote: false, compile: async options => {
            assert.deepEqual(options, {strict: true, scratchExample: true});
            return {isCurrent: () => current};
        }});
        await f.editor.runDirectC();
        assert.equal(f.starts(), expected);
    }
    const authored = fixture({source: 'int main(void) { return 42; }',
        compile: async () => { throw new Error('Unsupported C statement'); }});
    await authored.editor.runDirectC();
    assert.match(authored.editor.state.status, /Unsupported C statement/);
    assert.equal(authored.starts(), 0);
});

test('handwritten C stdio converts literal output and rejects partial conversions', () => {
    const source = String.raw`#include <stdio.h>
int main(void) {
    printf("%s\n", "Hello, Brickwright!");
    return 0;
}`;
    assert.equal(readStdioC(source).pseudocode, 'SPRITE Main:\n  WHEN flag clicked:\n    say "Hello, Brickwright!"\n');
    assert.match(readStdioC(source.replace('return 0;', 'puts("another line"); return 0;')).pseudocode,
        /Hello, Brickwright!\\nanother line/);
    assert.equal(readStdioC(source.replace('return 0;', 'unrecognised(); return 0;')), null);
    assert.equal(readStdioC(source.replace('%s', '%f')), null);
    assert.equal(readStdioC(source.replace('%s', '%%s')), null);
});

test('Direct C runs deliver the exact target artifact in the existing simulator event format', async () => {
    const routes = [
        ['stc12c5a60s2', 'stc12c5a60s2', 'ihx', 'emulator'],
        ['pico', 'rp2040', 'bin', 'rp2040js'],
        ['stm32f030', 'stm32f030', 'bin', 'stm32f0'],
        ['eater6502', 'eater6502', 'bin', null],
        ['w65c02', 'eater6502', 'bin', null],
        ['esp8266', 'esp8266', 'bin', 'esp8266']
    ];
    for (const [device, target, format, kind] of routes) {
        const source = 'void main(void) {}';
        const image = format === 'ihx' ? ':0100000000FF\n:00000001FF\n' : '\xe9\x00';
        const f = fixture({device, source, hostedCompileC: async (code, forTarget, asFormat, lang, options) => {
            assert.deepEqual([code, forTarget, asFormat], [source, target, format]);
            // Only the 8051 route asks for the relocated listing with its image.
            assert.equal(options.disassemble === true, kind === 'emulator');
            return {base64: btoa(image), filename: 'program.bin'};
        }});
        await f.editor.runDirectC();
        const [detail] = f.launched;
        assert.equal(f.events.includes('local compiler routing'), kind === 'emulator',
            'only the 8051 route installs the in-page SDCC routing');
        assert.equal(detail.target, target);
        assert.equal(detail.kind || null, kind);
        assert.equal(Boolean(detail.firmware?.focusController), device === 'esp8266');
        if (format === 'ihx') {
            assert.equal(detail.firmware.text, image);
            assert.equal(detail.firmware.device, device);
        } else {
            assert.deepEqual([...(detail.firmware?.bytes || detail.rom)], [0xe9, 0]);
        }
        assert.equal(f.editor.state.busy, false);
    }
});

test('only generated ESP8266 C opts out of treating scheduler fallthrough as an error', async () => {
    for (const generated of [false, true]) {
        const source = (generated ? '/* @bw device esp8266 */\n' : '') + 'void setup(void) {}';
        const f = fixture({device: 'esp8266', source, hostedCompileC: async (code, target, format, lang, options) => {
            assert.deepEqual([code, target, format, lang], [source, 'esp8266', 'bin', 'c']);
            assert.deepEqual(options, generated ? {options: ['-Wno-error=implicit-fallthrough']} : {});
            return {base64: btoa('EX')};
        }});
        await f.editor.runDirectC();
        assert.equal(f.launched.length, 1);
    }
});

test('an unavailable compiler policy or stale source does not launch a hardware program', async () => {
    const disabled = fixture({device: 'pico', remote: false, source: 'int main(void) {}'});
    await disabled.editor.runDirectC();
    assert.deepEqual(disabled.launched, []);
    const superseded = fixture({device: 'pico', source: 'int main(void) {}', hostedCompileC: async () => {
        superseded.editor.state.buffers = {c: 'int main(void) { return 2; }'};
        return {base64: btoa('EX')};
    }});
    await superseded.editor.runDirectC();
    assert.deepEqual(superseded.launched, []);
    assert.equal(superseded.editor.state.busy, false);
});

test('STM32 C opens the debugger and gives it the exact image that lights the example’s seated PA5 LED', async () => {
    const example = hardwareCodeExamples.find(item => item.id === 'stm32f030-starter-pa5');
    const rom = JSON.parse(readFileSync(new URL('./fixtures/stm32-pa5-c.json', import.meta.url)));
    assert.equal(createHash('sha256').update(example.source).digest('hex'), rom.sourceSha256);
    assert.equal(example.runProfile, 'bw-run-direct-c');
    const f = fixture({source: example.source, device: example.machine, hostedCompileC: async (code, target, format) => {
        assert.deepEqual([code, target, format], [example.source, rom.target, rom.format]);
        return {base64: rom.base64};
    }});
    await f.editor.runDirectC();
    assert.deepEqual(f.events.map(event => event.detail ? [event.detail.key, event.detail.value] : event), [
        'CARDIAC cleanup', ['bw-right-pane-hidden', '0'], ['bw-stage-circuit', '1'], ['bw-debug-dock', 'right'], 'firmware delivered'
    ]);
    const [{firmware, kind}] = f.launched;
    const root = fileURLToPath(new URL('../', import.meta.url));
    const {Circuit} = await loadCircuitModel(root);
    const circuit = Circuit.fromJSON(JSON.parse(readFileSync(new URL(`../overlay/scratch-gui/static/code-examples/${example.circuitPath}`, import.meta.url))));
    assert.equal(circuit.netlistError, null);
    assert.equal(circuit.getPart('LED_led1').seat.boardId, 'bb1');
    assert.equal(circuit.getPart('stm321').seat.leadMap.pa5, 'e12');
    circuit.setPower(true);
    const board = circuit.board;
    assert.equal(board.ledBrightness('LED_led1'), 0);
    const {target, adapter} = await createDebugTarget(kind, {board, program: firmware.bytes, symbols: null});
    createDebugSession(target, {onChange() {}}).start();
    for (let frame = 0; frame < 8; frame++) adapter.advanceNs(5_000_000);
    assert.ok(board.ledBrightness('LED_led1') > 0.1);
});

test('a 65C02 build only launches on the wired circuit that requested it', async () => {
    for (const replace of [false, true]) {
        const started = Promise.withResolvers(), binary = Promise.withResolvers();
        const f = fixture({source: 'int main(void) {}', device: 'eater6502', hostedCompileC: () => {
            started.resolve();
            return binary.promise;
        }});
        const board = () => ({getParts: () => [{kind: 'w65c02'}]});
        const originalBoard = board();
        const runtime = f.editor.props.vm.runtime = {circuitBoard: originalBoard, circuitModel: {}};
        f.editor.blinkCircuitConfig = async () => ({regions: [], chips: []});
        const run = f.editor.runDirectC();
        await started.promise;
        if (replace) {
            runtime.circuitBoard = board();
            runtime.circuitModel = {};
        }
        binary.resolve({base64: 'AAEC'});
        await run;
        assert.equal(f.editor.state.busy, false);
        if (replace) {
            assert.deepEqual(f.launched, []);
            assert.deepEqual(f.events, []);
            assert.equal(f.editor.state.status, 'The circuit changed. Run the program again.');
        } else {
            assert.equal(f.launched.length, 1);
            assert.equal(f.launched[0].wired6502Board, originalBoard);
            assert.equal(f.launched[0].wiredCircuitCurrent(), true);
            runtime.circuitModel = {};
            assert.equal(f.launched[0].wiredCircuitCurrent(), false);
            assert.deepEqual(f.launched[0].machineConfig6502, {regions: [], chips: []});
        }
    }
});

test('a late direct C build cannot deliver STM32 firmware or clear a newer build’s status', async () => {
    const pending = Promise.withResolvers();
    const f = fixture({source: 'int main(void) {}', device: 'stm32f030', hostedCompileC: () => pending.promise});
    const run = f.editor.runDirectC();
    f.editor._codeRunRoute = {};
    f.editor._codeBuild = {};
    f.editor.state.status = 'New work';
    pending.resolve({base64: 'AAEC'});
    await run;
    assert.deepEqual(f.launched, []);
    assert.deepEqual(f.events, []);
    assert.equal(f.editor.state.busy, true);
    assert.equal(f.editor.state.status, 'New work');
});

test('an 8051 C run carries the image\'s own source map and the editor breakpoints', async () => {
    const source = 'void main(void) {\n    P1 = 0;\n}\n';
    const image = ':0100000000FF\n:00000001FF\n';
    const asm = [
        '                                    1 ;\t/work/main.c:2: P1 = 0;',
        '      000040 75 90 00         [24]  2 \tmov\t_P1,#0x00',
        '                                    3 \t.area DSEG    (DATA)',
        '      000008                        4 _count::',
        '      000008                        5 \t.ds 1'
    ].join('\n');
    const f = fixture({device: 'stc12c5a60s2', source, hostedCompileC: async () =>
        ({base64: btoa(image), listing: {asm, lineMap: [], format: 'sdcc', v: 1}})});
    f.editor.state.ideBreakpoints = [2];
    await f.editor.runDirectC();
    const {firmware} = f.launched[0];
    assert.deepEqual(firmware.sourceBreakpoints, [2]);
    assert.deepEqual(firmware.sourceVariables, [{name: 'count', space: 'iram', addr: 8, size: 1}]);
    assert.deepEqual(firmware.sourceLocals, [], 'this listing allocates no locals');
    assert.equal(firmware.debugInfo.image.digest, sourceDigest(firmware.text), 'the map names the delivered image');
    assert.equal(firmware.debugInfo.describes({id: `c-source:${sourceDigest(source)}`, digest: sourceDigest(source)}), true);
    assert.deepEqual(firmware.debugInfo.resolveLine(2).sites.map(site => site.start), [0x40]);
    // A listing from another producer is not read as SDCC; the image still runs.
    const other = fixture({device: 'stc12c5a60s2', source, hostedCompileC: async () =>
        ({base64: btoa(image), listing: {asm, lineMap: [], format: 'ack', v: 1}})});
    await other.editor.runDirectC();
    assert.equal(other.launched[0].firmware.debugInfo, undefined);
});
