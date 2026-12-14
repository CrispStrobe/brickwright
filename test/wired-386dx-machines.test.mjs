import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire, registerHooks} from 'node:module';
import {
    createWired386DXCOM1Terminal, hasWired386DXCOM1, loadWired386DXBoardModule, loadWired386DXSupport,
    openWired386DXBench, selectWired386DXProfile, wired386DXEchoROM, wired386DXInterruptROM, wired386DXSupport,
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
    assert.match(gui, /onOpenWired386DX=\{hasWiredMemory \? openWiredCircuit\(\) : undefined\}/);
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

test('COM1 is presented as a Controller terminal beside the circuit', () => {
    const gui = overlay('components/gui/gui.jsx');
    assert.match(gui, /onOpenWired386DXCOM1=\{hasWiredCOM1 \? openWiredCircuit\(WIRED_386DX_COM1_LESSON\) : undefined\}/);
    assert.match(gui, /<CircuitTab onWired386DXTerminal=\{wiredCOM1\.publishPort\}/);
    assert.match(gui, /machineTerminal=\{dockMode === 'controller' \? wiredCOM1\.terminal \|\| machineTerminal : machineTerminal\}/);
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

test('incomplete supplier packages never advertise a wired 386DX lesson', () => {
    const board = {
        createI80386DXMemoryBoard () {},
        createI80386DXCOM1EchoROM () {},
        createI80386DXTimerInterruptROM () {}
    };
    const editor = {createI80386DXLesson () {}, WIRED_386DX_COM1: 'com1', WIRED_386DX_IRQ: 'irq'};
    assert.deepEqual(wired386DXSupport(board, editor), {memory: true, com1: true, irq: true});
    assert.deepEqual(wired386DXSupport(board, {...editor, WIRED_386DX_IRQ: null}),
        {memory: true, com1: true, irq: false});
    assert.deepEqual(wired386DXSupport({...board, createI80386DXMemoryBoard: null}, editor),
        {memory: false, com1: false, irq: false});
    assert.deepEqual(wired386DXSupport(board, {...editor, createI80386DXLesson: null}),
        {memory: false, com1: false, irq: false});
});

function routeFixture ({onView} = {}) {
    const gui = overlay('components/gui/gui.jsx');
    const start = gui.indexOf('    const openWiredCircuit =');
    const end = gui.indexOf('    const returnToCode', start);
    const calls = [];
    const parked = [];
    const wiredLaunch = {current: null};
    const stage = {};
    const runtime = {getTargetForStage: () => stage};
    const vm = {runtime, stopAll: () => calls.push('stop')};
    const bindings = {
        vm, wiredLaunch, window: {},
        openWired386DXBench: (_window, detail) => new Promise(resolve => parked.push({...detail, resolve})),
        announceMachineChange: () => { calls.push('change'); wiredLaunch.current = null; },
        setStandaloneMachine: value => calls.push(['standalone', value]),
        wiredCOM1: {select: owner => calls.push(['serial', owner])}, WIRED_386DX_COM1_LESSON,
        controllerPanel: {setMode: mode => calls.push(['mode', mode])},
        setCircuitView: view => { calls.push(['view', view]); onView?.(wiredLaunch); },
        isCollapsed: value => value === 'collapsed', CIRCUIT_TAB_INDEX: 4,
        props: {paneLayout: {right: {size: 'collapsed'}},
            onSetPaneSize: (...args) => calls.push(args), onActivateTab: tab => calls.push(['tab', tab])}
    };
    const open = new Function(...Object.keys(bindings), gui.slice(start, end) + '\nreturn openWiredCircuit;')(...Object.values(bindings));
    return {vm, stage, parked, calls, wiredLaunch, open};
}

for (const lesson of [WIRED_386DX_LESSON, WIRED_386DX_COM1_LESSON, WIRED_386DX_IRQ_LESSON]) {
    test(`${lesson} hands off the workspace only after Circuit acknowledges its bench`, async () => {
        const f = routeFixture();
        const abort = new AbortController();
        const opening = f.open(lesson)(abort.signal);
        assert.equal(f.parked[0].lesson, lesson);
        assert.equal(f.parked[0].isCurrent(), true);
        assert.deepEqual(f.calls, []);
        f.parked[0].resolve(true);
        assert.equal(await opening, true);
        const serial = lesson === WIRED_386DX_COM1_LESSON;
        const expected = ['stop', 'change', ['standalone', false]];
        if (serial) expected.push(['serial', {vm: f.vm, runtime: f.vm.runtime, stage: f.stage}], ['mode', 'play']);
        expected.push(['view', serial ? {fullWidth: false, dock: 'controller'} :
            {fullWidth: true, dock: 'off', rightPaneVisible: false}]);
        if (serial) expected.push(['right', 'm']);
        expected.push(['tab', 4]);
        assert.deepEqual(f.calls, expected);
    });
}

for (const replacement of ['request', 'runtime', 'stage', 'signal', 'machine']) {
    test(`a late COM1 bench acknowledgement loses ownership after a replacement ${replacement}`, async () => {
        const f = routeFixture();
        const abort = new AbortController();
        const old = f.open(WIRED_386DX_COM1_LESSON)(abort.signal);
        let successor;
        if (replacement === 'request') successor = f.open(WIRED_386DX_IRQ_LESSON)(abort.signal);
        else if (replacement === 'runtime') f.vm.runtime = {getTargetForStage: () => f.stage};
        else if (replacement === 'stage') f.vm.runtime.getTargetForStage = () => ({});
        else if (replacement === 'signal') abort.abort();
        else f.wiredLaunch.current = null;
        assert.equal(f.parked[0].isCurrent(), false);
        f.parked[0].resolve(true);
        assert.equal(await old, false);
        assert.deepEqual(f.calls, []);
        if (successor) {
            assert.equal(f.parked[1].isCurrent(), true);
            f.parked[1].resolve(true);
            assert.equal(await successor, true);
            assert.equal(f.calls.some(call => call[0] === 'serial'), false);
        }
    });
}

test('COM1 cannot dock after Stop synchronously replaces its project', async () => {
    const f = routeFixture();
    const currentRuntime = f.vm.runtime;
    f.vm.stopAll = () => {
        f.calls.push('stop');
        f.vm.runtime = {...currentRuntime};
    };
    const opening = f.open(WIRED_386DX_COM1_LESSON)();
    f.parked[0].resolve(true);
    assert.equal(await opening, false);
    assert.deepEqual(f.calls, ['stop']);
});

const requireGui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = requireGui('react');
const {act, create} = requireGui('react-test-renderer');
const useWired386DXTerminal = new Function(
    'useCallback', 'useLayoutEffect', 'useMemo', 'useRef', 'useState', 'createWired386DXCOM1Terminal',
    overlay('lib/bw-machines/wired-386dx-terminal.js').replace(/^import .*;$/gm, '')
        .replace('export function ', 'return function ')
)(React.useCallback, React.useLayoutEffect, React.useMemo, React.useRef, React.useState, createWired386DXCOM1Terminal);
function terminalFixture (context) {
    let runtime = {stage: {}, getTargetForStage () { return this.stage; }};
    let vm = {runtime};
    let controls;
    const Host = props => {
        controls = useWired386DXTerminal(props.vm, props.vm.runtime, 'en');
        return null;
    };
    let renderer;
    act(() => { renderer = create(React.createElement(Host, {vm})); });
    context.after(() => act(() => renderer.unmount()));
    return {
        controls: () => controls,
        vm,
        select () { act(() => controls.select({vm, runtime, stage: runtime.stage})); },
        replaceRuntime () {
            runtime = {...runtime};
            vm.runtime = runtime;
            act(() => renderer.update(React.createElement(Host, {vm})));
        },
        replaceVm () {
            vm = {runtime};
            act(() => renderer.update(React.createElement(Host, {vm})));
        }
    };
}

function serialPort () {
    let receive;
    const sent = [];
    let subscribed = 0;
    let unsubscribed = 0;
    return {
        sent, subscriptions: () => subscribed, unsubscriptions: () => unsubscribed,
        onSerial (callback) { receive = callback; subscribed++; return () => { unsubscribed++; }; },
        sendSerialBytes (bytes) { sent.push([...bytes]); return true; },
        output (byte) { receive?.(byte); }
    };
}

test('a port published before Machines accepts COM1 binds when the selection arrives', context => {
    const f = terminalFixture(context);
    const port = serialPort();
    act(() => f.controls().publishPort(port));
    assert.equal(f.controls().terminal, null);
    f.select();
    const first = f.controls().terminal;
    assert.ok(first);
    assert.equal(first.send('READY'), true);
    assert.equal(first.send('bad\nline'), false);
    assert.equal(first.send('bad\rline'), false);
    assert.equal(first.send('bad\x00line'), false);
    assert.equal(first.send(undefined), false);
    assert.equal(first.send(''), true);
    assert.deepEqual(port.sent, [[82, 69, 65, 68, 89, 10], [10]]);
});

test('Controller retirement rejects serial callbacks before React commits the handoff', context => {
    const f = terminalFixture(context);
    const port = serialPort();
    f.select();
    act(() => f.controls().publishPort(port));
    const old = f.controls().terminal;
    const observed = [];
    old.subscribe(text => observed.push(text));
    act(() => {
        f.controls().retire();
        port.output(65);
        assert.equal(old.send('late'), false);
    });
    assert.equal(f.controls().terminal, null);
    assert.deepEqual(observed, ['']);
    assert.equal(port.unsubscriptions(), 1);
});

for (const replacement of ['runtime', 'VM']) {
    test(`a retired Circuit provider cannot overwrite or disconnect COM1 after replacing the ${replacement}`, context => {
        const f = terminalFixture(context);
        const oldPort = serialPort();
        f.select();
        const previous = f.controls();
        act(() => previous.publishPort(oldPort));
        if (replacement === 'runtime') f.replaceRuntime();
        else f.replaceVm();
        assert.equal(oldPort.unsubscriptions(), 1);
        assert.equal(f.controls().terminal, null);
        const newPort = serialPort();
        f.select();
        act(() => f.controls().publishPort(newPort));
        const active = f.controls().terminal;
        act(() => { previous.publishPort(oldPort); previous.publishPort(null); });
        assert.equal(f.controls().terminal, active);
        assert.equal(newPort.subscriptions(), 1);
        assert.equal(newPort.unsubscriptions(), 0);
    });
}

test('COM1 follows a Circuit port replacement without leaking bytes across its two runs', context => {
    const f = terminalFixture(context);
    const oldPort = serialPort();
    const newPort = serialPort();
    f.select();
    act(() => f.controls().publishPort(oldPort));
    const first = f.controls().terminal;
    const previous = [];
    first.subscribe(value => previous.push(value));
    oldPort.output(65);
    act(() => {
        f.controls().publishPort(newPort);
        oldPort.output(66);
        assert.equal(first.send('late'), false);
    });
    const output = [];
    const current = f.controls().terminal;
    current.subscribe(value => output.push(value));
    newPort.output(67);
    assert.deepEqual(previous, ['', 'A']);
    assert.deepEqual(output, ['', 'C']);
    act(() => f.controls().publishPort(null));
    assert.equal(current.send('disconnected'), false);
});

test('a subscriber retiring COM1 mid-byte stops publication to the other subscribers', () => {
    const port = serialPort();
    let current = true;
    const terminal = createWired386DXCOM1Terminal(port, {title: 'COM1', isCurrent: () => current});
    terminal.subscribe(value => { if (value) current = false; });
    const output = [];
    terminal.subscribe(value => output.push(value));
    port.output(65);
    assert.deepEqual(output, ['']);
    terminal.dispose();
});

test('a later machine switch during docking keeps the old launch from activating Circuit', async () => {
    const f = routeFixture({onView: launch => { launch.current = null; }});
    const opening = f.open(WIRED_386DX_COM1_LESSON)();
    f.parked[0].resolve(true);
    assert.equal(await opening, false);
    assert.equal(f.calls.some(call => call[0] === 'tab'), false);
});

test('the installed supplier pair opens and runs all three wired 386DX lessons', async t => {
    // Match webpack's handling of the Circuit UI's JSON sidecars for this Node-only test.
    const hook = registerHooks({resolve (specifier, context, next) {
        const resolved = next(specifier, context);
        if (resolved.url.includes('/node_modules/bw-circuit-ui/src/parts-data/') && resolved.url.endsWith('.json')) {
            return {...resolved, importAttributes: {...resolved.importAttributes, type: 'json'}};
        }
        return resolved;
    }});
    t.after(() => hook.deregister());
    assert.deepEqual(await loadWired386DXSupport(), {memory: true, com1: true, irq: true});
    const board = await loadWired386DXBoardModule();
    const {startI80386DXLessonExecution} = await import('bw-circuit-ui/model/i80386dx-lesson-execution.js');
    const encoder = new TextEncoder();
    for (const [lesson, post] of [[WIRED_386DX_LESSON, 0x5a], [WIRED_386DX_COM1_LESSON, null], [WIRED_386DX_IRQ_LESSON, 0x86]]) {
        const host = new EventTarget();
        let document;
        host.addEventListener(benchEvent, event => {
            assert.equal(event.detail.exampleId, lesson);
            document = JSON.parse(JSON.stringify(event.detail.data));
            event.detail.onResult({ok: true});
        });
        assert.equal(await openWired386DXBench(host, {lesson}), true);
        assert.ok(document.parts.length > 1 && document.wires.length > 0);
        const queue = [];
        const output = [];
        let receipt;
        const stop = startI80386DXLessonExecution(document, board.createI80386DXMemoryBoard, next => { receipt = next; }, {
            schedule: step => queue.push(step), cancel: () => { queue.length = 0; },
            createEchoROM: wired386DXEchoROM(board), createInterruptROM: wired386DXInterruptROM(board),
            onSerial: byte => output.push(byte)
        });
        try {
            if (lesson === WIRED_386DX_COM1_LESSON) assert.equal(stop.sendSerialBytes(encoder.encode('Gö\n')), true);
            for (let steps = 0; steps < 1000 && queue.length; steps++) queue.shift()();
            assert.equal(queue.length, 0, 'the wired lesson finishes or waits for new serial input');
            if (lesson === WIRED_386DX_COM1_LESSON) {
                assert.equal(receipt.status, 'running');
                assert.equal(new TextDecoder().decode(Uint8Array.from(output)), 'Gö\n');
            } else {
                assert.equal(receipt.status, 'halted');
                assert.equal(receipt.postByte, post);
                if (lesson === WIRED_386DX_IRQ_LESSON) assert.equal(receipt.irq.count, 1);
            }
        } finally { stop(); }
    }
});
