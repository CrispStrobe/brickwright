import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
    createWired386DXCOM1Terminal, hasWired386DXCOM1, openWired386DXBench, selectWired386DXProfile,
    WIRED_386DX_COM1_LESSON, WIRED_386DX_IRQ_LESSON, WIRED_386DX_LESSON
} from '../overlay/scratch-gui/src/lib/bw-machines/wired-386dx.js';

const fixture = {vcc: 5, parts: [{id: 'cpu', kind: 'i80386dx_pga'}], wires: []};
const loadDocument = async () => fixture;
const benchEvent = 'bw-example-bench';

test('the 386DX Machines launcher hands the generated circuit to the bench and waits for acceptance', async () => {
    const host = new EventTarget();
    let finish;
    const controller = new AbortController();
    host.addEventListener(benchEvent, event => {
        event.preventDefault();
        const {data, exampleId, device, signal, onResult} = event.detail;
        assert.equal(data, fixture);
        assert.equal(exampleId, WIRED_386DX_LESSON);
        assert.equal(device, 'i80386');
        assert.equal(signal, controller.signal);
        assert.equal(event.detail.benchPath, undefined);
        assert.equal(event.detail.openInstruments, undefined);
        finish = onResult;
    });
    let accepted = false;
    const opening = openWired386DXBench(host, {signal: controller.signal, loadDocument});
    opening.then(result => { accepted = result; });
    await Promise.resolve();
    assert.equal(typeof finish, 'function');
    assert.equal(accepted, false);
    finish({ok: true});
    assert.equal(await opening, true);
    assert.equal(accepted, true);
});

test('superseding a lazy launch prevents bench publication', async () => {
    const host = new EventTarget();
    let received = false;
    host.addEventListener(benchEvent, () => { received = true; });
    let ready;
    const waiting = new Promise(resolve => { ready = resolve; });
    const controller = new AbortController();
    const opening = openWired386DXBench(host, {signal: controller.signal, loadDocument: () => waiting});
    controller.abort();
    ready(fixture);
    assert.equal(await opening, false);
    assert.equal(received, false);
});

test('closing Machines cancels an outstanding bench request and later replies cannot focus the bench', async () => {
    const host = new EventTarget();
    const controller = new AbortController();
    let request;
    host.addEventListener(benchEvent, event => {
        event.preventDefault();
        request = event.detail;
    });
    const opening = openWired386DXBench(host, {signal: controller.signal, loadDocument});
    await Promise.resolve();
    assert.equal(request.isCurrent(), true);
    controller.abort();
    assert.equal(await opening, false);
    assert.equal(request.isCurrent(), false);
    request.onResult({ok: true});
});

test('a replaced project and a refused circuit do not launch the 386DX lesson', async () => {
    const ignored = new EventTarget();
    assert.equal(await openWired386DXBench(ignored, {loadDocument, isCurrent: () => false}), false);
    await assert.rejects(openWired386DXBench(ignored, {loadDocument}), /Circuit example loader is unavailable/);
    const rejected = new EventTarget();
    rejected.addEventListener(benchEvent, event => {
        event.preventDefault();
        event.detail.onResult({ok: false, error: 'invalid 386DX wire'});
    });
    await assert.rejects(openWired386DXBench(rejected, {loadDocument}), /invalid 386DX wire/);
});

const overlay = path => readFileSync(new URL(`../overlay/scratch-gui/src/${path}`, import.meta.url), 'utf8');

test('the host takes Circuit ownership only after the bench acknowledges the wired lesson', () => {
    const gui = overlay('components/gui/gui.jsx');
    assert.match(gui, /const openWiredCircuit = lesson => async signal => \{[\s\S]*?await openWired386DXBench[\s\S]*?return false;\s+vm\.stopAll\(\);[\s\S]*?props\.onActivateTab\(CIRCUIT_TAB_INDEX\);/);
    assert.match(gui, /onOpenWired386DX=\{openWiredCircuit\(\)\}/);
    assert.match(gui, /onOpenWired386DXIRQ=\{hasWiredIRQ \? openWiredCircuit\(WIRED_386DX_IRQ_LESSON\)/);
    const circuit = overlay('components/tw-pseudocode/circuit-tab.jsx');
    assert.match(circuit, /if \(!benchPath && !providedData\) return;/);
    assert.match(circuit, /this\.retireCircuitDebugger\(wired386DX\);/);
    assert.match(circuit, /createWired386DXBoard=\{this\.state\.createWired386DXBoard\}/);
});


test('the COM1 lesson requires both supplier capabilities and uses its own bench identity', async () => {
    const board = {createI80386DXCOM1EchoROM: () => new Uint8Array()};
    const editor = {WIRED_386DX_COM1: 'com1-echo-v1'};
    assert.equal(hasWired386DXCOM1(board, editor), true);
    assert.equal(hasWired386DXCOM1({}, editor), false);
    assert.equal(hasWired386DXCOM1(board, {}), false);
    const host = new EventTarget();
    host.addEventListener(benchEvent, event => {
        event.preventDefault();
        assert.equal(event.detail.exampleId, WIRED_386DX_COM1_LESSON);
        assert.equal(event.detail.device, 'i80386');
        event.detail.onResult({ok: true});
    });
    assert.equal(await openWired386DXBench(host, {
        lesson: WIRED_386DX_COM1_LESSON,
        loadDocument(lesson) {
            assert.equal(lesson, WIRED_386DX_COM1_LESSON);
            return fixture;
        }
    }), true);
});

test('Controller sends UTF-8 lines atomically, decodes the echo and releases retired terminals', () => {
    let uartOutput;
    let unsubscribed = 0;
    let accepting = true;
    const sent = [];
    const terminal = createWired386DXCOM1Terminal({
        onSerial(callback) {
            uartOutput = callback;
            return () => { unsubscribed++; };
        },
        sendSerialBytes(bytes) {
            if (!accepting) return false;
            sent.push([...bytes]);
            return true;
        }
    }, {title: 'COM1', help: 'Run the circuit.'});
    assert.equal(terminal.send('Gö'), true);
    assert.deepEqual(sent, [[0x47, 0xc3, 0xb6, 10]]);
    accepting = false;
    assert.equal(terminal.send('Rejected'), false);
    assert.equal(sent.length, 1);
    const outputs = [];
    const close = terminal.subscribe(text => outputs.push(text));
    for (const byte of sent[0]) uartOutput(byte);
    assert.deepEqual(outputs, ['', 'G', 'Gö', 'Gö\n']);
    close();
    const replay = [];
    terminal.subscribe(text => replay.push(text));
    terminal.dispose();
    terminal.dispose();
    uartOutput(0x41);
    assert.deepEqual(replay, ['Gö\n']);
    assert.equal(unsubscribed, 1);
    assert.equal(terminal.send('Retired'), false);
});

test('COM1 attaches separately from POST and releases on machine changes', () => {
    const gui = overlay('components/gui/gui.jsx');
    assert.match(gui, /onOpenWired386DXCOM1=\{hasWiredCOM1 \? async signal =>/);
    assert.match(gui, /if \(!opened \|\| signal.aborted \|\| !isCurrent\(\)\) return false;[\s\S]*?setWiredCOM1Selected\(true\);[\s\S]*?setCircuitView\(\{fullWidth: false, dock: 'controller'\}\)/);
    assert.match(gui, /const onMachineChange = \(\) => \{\s+setWiredCOM1Selected\(false\)/);
    assert.match(gui, /<CircuitTab onWired386DXTerminal=\{setWiredCOM1Port\}/);
    assert.match(gui, /machineTerminal=\{wiredCOM1Selected \? wiredCOM1Terminal : machineTerminal\}/);
    const circuit = overlay('components/tw-pseudocode/circuit-tab.jsx');
    assert.match(circuit, /onWired386DXTerminal=\{this.props.onWired386DXTerminal\}/);
    const manager = overlay('components/tw-pseudocode/machine-manager.jsx');
    assert.match(manager, /wired386COM1: circuit && group.wired386COM1/);
});

test('Machines opens the IRQ-specific document only when both suppliers expose the lesson', async () => {
    const board = {createI80386DXTimerInterruptROM: () => Uint8Array.of(0x86)};
    const editor = {WIRED_386DX_IRQ: 'timer-irq-v1'};
    assert.throws(() => selectWired386DXProfile(WIRED_386DX_IRQ_LESSON, {}, editor), /does not include/);
    assert.throws(() => selectWired386DXProfile(WIRED_386DX_IRQ_LESSON, board, {}), /does not include/);
    assert.deepEqual(selectWired386DXProfile(WIRED_386DX_IRQ_LESSON, board, editor), {profile: 'timer-irq-v1'});
    const host = new EventTarget();
    host.addEventListener(benchEvent, event => {
        event.preventDefault();
        assert.equal(event.detail.exampleId, WIRED_386DX_IRQ_LESSON);
        assert.equal(event.detail.openInstruments, undefined);
        event.detail.onResult({ok: true});
    });
    assert.equal(await openWired386DXBench(host, {
        lesson: WIRED_386DX_IRQ_LESSON,
        loadDocument: async lesson => {
            assert.equal(lesson, WIRED_386DX_IRQ_LESSON);
            return fixture;
        }
    }), true);
});
