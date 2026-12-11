import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {BoardImpl} from 'bw-board/board.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {ControllerPanel} from 'bw-board/controller.js';
import {bindPanelToBoard} from 'bw-board/controller-binding.js';
import {createDebugTarget} from 'bw-board/debug-target-factory.js';
import {createM6502Adapter} from 'bw-board/m6502-adapter.js';
import {extract6502Machine} from 'bw-board/m6502-extract.js';
import {createI8086Adapter} from 'bw-board/i8086-adapter.js';
import {extract8086Machine} from 'bw-board/i8086-extract.js';
import {extractZ80Machine} from 'bw-board/z80-extract.js';
import {BLINK8086, PCAT80286, PCXT8086} from 'bw-board/i8086-machine.js';
import {checkZ80Bench} from '../scripts/lib/circuit-retro-lessons.mjs';
import {warningsBadge, warningsView} from '../overlay/scratch-gui/src/lib/circuit-panels-model.js';
import {boardAtClockOrigin} from '../overlay/scratch-gui/src/lib/bw-debug/board-clock-origin.js';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {createRunnerOwnership} from '../overlay/scratch-gui/src/lib/bw-debug/runner-ownership.js';

import {MS_PROFILE} from 'bw-board/basic-machine-runner.js';
import {createBasicStartup, isBundledMicrosoftBasic, microsoftBasicLine} from '../overlay/scratch-gui/src/lib/bw-debug/basic-startup.js';

import {add6502ControllerDevices} from '../overlay/scratch-gui/src/lib/bw-debug/6502-controller-devices.js';
import {isConsoleMonitor, sendConsoleLine} from '../overlay/scratch-gui/src/lib/bw-debug/console-6502.js';
import {addCardiacFace, hasCardiacFace, addSerialFace, isSerialFace} from '../overlay/scratch-gui/src/lib/controller-machine-faces.js';

const require = createRequire(import.meta.url);
const cui = new URL('file://' + require.resolve('bw-circuit-ui'));
const {Circuit} = await import(new URL('./model/circuit.js', cui));
const {setEngine} = await import(new URL('./engine.js', cui));
const {flatWire} = await import(new URL('./model/wire-endpoints.js', cui));
const {canBootZ80SwitchMirror} = await import(new URL('./model/machine-extract.js', cui));
const {registerSidecar} = await import(new URL('./model/parts-registry.js', cui));
const {find6502LcdWiring, make6502LcdHelloRom} =
    await import(new URL('./model/m6502-lcd-preset.js', cui));
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

const examples = new URL('../overlay/scratch-gui/examples/', import.meta.url);
const roms = new URL('../overlay/scratch-gui/static/roms/', import.meta.url);
const json = (base, path) => JSON.parse(readFileSync(new URL(path, base)));
const index = json(examples, 'index.json');
function bench(id) {
    const files = index.find(item => item.id === id).files;
    const circuit = Circuit.fromJSON(json(examples, files.circuit));
    assert.equal(circuit.netlistError, null);
    const result = extract6502Machine({
        parts: circuit.parts, wires: circuit.wires.map(flatWire)
    });
    assert.equal(result.ok, true, result.reasons.join(', '));
    const config = {clockHz: 1_000_000, regions: result.regions, chips: result.chips};
    return {files, circuit, config, result};
}

function consoleMachine(config, startup) {
    const rom = readFileSync(new URL('basic.rom', roms));
    const adapter = createM6502Adapter({rom, config});
    adapter.attachBoard({setPin() {}});
    let output = '';
    adapter.onSerial(byte => { output += String.fromCharCode(byte & 0x7f); });
    return {
        adapter,
        line(input) {
            for (const char of input + '\r') assert.equal(adapter.sendSerial(char.charCodeAt(0)), true);
        },
        waitFor(text) {
            for (let step = 0; step < 160 && !output.includes(text); step++) {
                adapter.advanceNs(50_000_000);
                startup?.answer(output.slice(output.lastIndexOf('\n') + 1), value => adapter.sendSerial(value.charCodeAt(0)));
            }
            assert.ok(output.includes(text), output);
            output = '';
        }
    };
}

test('the supplied BASIC ROM reproduces startup syntax errors and reaches OK on the extracted Aurora map', () => {
    const {config} = bench('aurora65-workstation');
    const serial = consoleMachine(config);
    serial.waitFor('MEMORY SIZE?');
    serial.line('PRINT 2+2');
    serial.waitFor('?SN ERROR');
    serial.line('');
    serial.waitFor('WIDTH?');
    serial.line('');
    serial.waitFor('OK');
    serial.line('PRINT 2+2');
    serial.waitFor(' 4');
});

test('the qualified BASIC image boots straight to OK with two ordered startup replies', async () => {
    const rom = readFileSync(new URL('basic.rom', roms));
    assert.equal(await isBundledMicrosoftBasic(rom), true);
    rom[0] ^= 1;
    assert.equal(await isBundledMicrosoftBasic(rom), false);
    const {config} = bench('aurora65-workstation');
    const startup = createBasicStartup(MS_PROFILE.bootPrompts);
    for (let boot = 0; boot < 2; boot++) {
        const serial = consoleMachine(config, startup);
        serial.waitFor('OK');
        serial.line('PRINT 2+2');
        serial.waitFor(' 4');
        startup.reset();
    }
});

test('BASIC sends text to the ACIA and leaves the SimpleVGA framebuffer untouched', () => {
    const {config} = bench('aurora65-workstation');
    const serial = consoleMachine(config, createBasicStartup(MS_PROFILE.bootPrompts));
    serial.waitFor('OK');
    const runner = {
        sendSerial: line => serial.line(line.slice(0, -1)),
        sendBasicLine: line => runner.sendSerial(microsoftBasicLine(line))
    };
    assert.equal(sendConsoleLine(runner, 'print 2+2'), true);
    serial.waitFor(' 4');
    assert.equal(serial.adapter.machine.chips.vga.videoFrame().signal, false);
    assert.equal(microsoftBasicLine('print "Hello world"'), 'PRINT "Hello world"\r');
});

test('Tali Forth answers through the py65mon serial route', async () => {
    const rom = readFileSync(new URL('taliforth-py65mon.bin', roms));
    const {adapter} = await createDebugTarget('eater6502', {rom, py65mon: true});
    let output = '';
    adapter.onSerial(byte => { output += String.fromCharCode(byte & 0x7f); });
    const waitFor = text => {
        for (let step = 0; step < 60 && !text.test(output); step++) adapter.advanceNs(25_000_000);
        assert.match(output, text);
    };
    waitFor(/Tali Forth/i);
    output = '';
    assert.ok(sendConsoleLine({sendSerial: line => [...line].every(char => adapter.sendSerial(char.charCodeAt(0)))},
        '2 2 + .'));
    waitFor(/(?:^|\s)4\s/);
});

test('the console link can use a terminal or part-bound video and sends a carriage return', () => {
    assert.equal(isConsoleMonitor({type: 'terminal'}), true);
    assert.equal(isConsoleMonitor({type: 'simplevga', binding: {target: 'part'}}), true);
    assert.equal(isConsoleMonitor({type: 'simplevga', binding: {target: 'variable'}}), false);
    assert.equal(isConsoleMonitor({type: 'oled', binding: {target: 'part'}}), false);
    let sent;
    assert.equal(sendConsoleLine({sendSerial: line => { sent = line; }}, '2 2 + .'), true);
    assert.equal(sent, '2 2 + .\r');
    assert.equal(sendConsoleLine({sendSerial: line => { sent = line; }}, ''), true);
    assert.equal(sent, '\r');
    assert.equal(sendConsoleLine({sendSerial: () => false}, 'test'), false);
    assert.equal(sendConsoleLine(null, 'test'), false);
});

test('6502 firmware fills missing Controller devices using the active circuit part IDs', () => {
    const panel = new ControllerPanel();
    const parts = [
        {id: 'vd1', kind: 'tms9918'}, {id: 'lcd', kind: 'hd44780'},
        {id: 'keyboard', kind: 'ps2'}, {id: 'olo', kind: 'ssd1306'},
        {id: 'unwired', kind: 'hd44780'}
    ];
    const states = {vd1: {videoFrame() {}}, lcd: {text: []}, olo: {fb: new Uint8Array(1024)}};
    const active = {getParts: () => parts, getDeviceState: name => states[name]};
    panel.addWidget('My Video', 'simplevga');
    panel.bindToPart('My Video', 'vd1');
    assert.equal(add6502ControllerDevices(panel, active), 3);
    assert.equal(add6502ControllerDevices(panel, active), 0);
    assert.equal(panel.mode, 'play');
    assert.deepEqual(panel.getWidgets().map(widget => [widget.type, widget.binding.partId]), [
        ['simplevga', 'vd1'], ['lcd', 'lcd'], ['keyboard', 'keyboard'], ['oled', 'olo']
    ]);
});

test('a CARDIAC face uses the normal widget layout and serialization', () => {
    const panel = new ControllerPanel();
    panel.addWidget('cardiac', 'button', {}, {x: 24, y: 32, h: 64});
    const face = addCardiacFace(panel);
    assert.equal(face.name, 'cardiac1');
    assert.equal(face.layout.y, 112);
    panel.setWidgetLayout(face.name, {x: 96, y: 144});
    const restored = ControllerPanel.fromJSON(panel.toJSON());
    assert.equal(restored.getWidget(face.name).config.face, 'cardiac');
    assert.equal(restored.getWidget(face.name).layout.x, 96);
    assert.equal(addCardiacFace(restored), undefined);
    restored.removeWidget(face.name);
    assert.equal(hasCardiacFace(restored), false);
    assert.equal(restored.getWidget('cardiac').type, 'button');
});

test('BASIC startup ignores other lines, retries refused serial input and stops after width', () => {
    const startup = createBasicStartup(MS_PROFILE.bootPrompts);
    const calls = [];
    const send = accepted => value => { calls.push(value); return accepted; };
    startup.answer('WIDTH?', send(true));
    startup.answer('PRINT "MEMORY SIZE?"', send(true));
    startup.answer('MEMORY SIZE? ', send(false));
    startup.answer('MEMORY SIZE? ', send(true));
    startup.answer('MEMORY SIZE? ', send(true));
    startup.answer('WIDTH? ', send(true));
    startup.answer('WIDTH? ', send(true));
    assert.deepEqual(calls, ['\r', '\r', '\r']);
});

function installRunnerController(method, panel, runner, options) {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx',
        import.meta.url), 'utf8');
    const methodLine = source.indexOf(`\n    ${method} (`);
    assert.ok(methodLine >= 0);
    const start = methodLine + 5;
    const end = source.indexOf('\n    }', start);
    const install = new Function('setCircuitView', `return function ${source.slice(start, end + 6)};`)(() => {});
    const host = {props: {vm: {runtime: {controllerPanel: panel}}}, _showPcController () {}, forceUpdate () {}};
    install.call(host, runner, options);
    return host;
}

function installPcController(panel, runner, options = {}) {
    return installRunnerController('_installPcController', panel, runner, options);
}

test('the assembly Blink indicator follows the original Controller widget through a rename', () => {
    const panel = new ControllerPanel();
    let value = 0;
    const runner = {asmBlinkValue: () => value};
    const name = 'Blink 0 · Test';
    const host = installRunnerController('_installBlinkController', panel, runner, {label: 'Test'});
    try {
        panel.renameWidget(name, 'Activity');
        panel.addWidget(name, 'bargraph', {value: 42});
        value = 1;
        host._updatePcController(runner);
        assert.equal(panel.getWidget('Activity').state.value, 1);
        assert.equal(panel.getWidget(name).state.value, 42);
    } finally {
        host._pcControllerCleanup();
    }
    assert.equal(panel.getWidget('Activity'), null);
    assert.equal(panel.getWidget(name).state.value, 42);
});

test('the virtual 8086 Controller and Debugger drive and read the same PC0 switch', () => {
    const rom = readFileSync(new URL('i8086-blink-demo.bin', roms));
    const adapter = createI8086Adapter({config: BLINK8086, rom, romAt: 0x100000 - rom.length});
    const {machine} = adapter;
    adapter.advanceNs(30_000_000);
    const controllerWrites = [];
    const runner = {board: () => null, inputs: machine.inputPoints(), outputs: () => machine.outputPoints(),
        setInput: (...args) => {
            controllerWrites.push(args);
            return machine.setInput(...args);
        }, i8086MediaIo: {gpio: 'B'}};
    const panel = new ControllerPanel();
    const host = installPcController(panel, runner);
    const pressed = () => panel.getWidget('PC switch').state.pressed;
    const pc0 = () => runner.outputs().find(port => port.port === 'c').pins & 1;
    try {
        assert.equal(pressed(), false);
        assert.equal(pc0(), 1);
        assert.equal(machine.setInput('ppi1', 'c', 0, 0), true);
        host._updatePcController(runner);
        assert.equal(pressed(), true, 'Controller reflects closing the virtual switch in Debugger');
        assert.deepEqual(controllerWrites, [], 'reflecting a machine input does not write it back');
        panel.setButtonInput('PC switch', true);
        assert.equal(pc0(), 1, 'the next press opens the same virtual switch');
        panel.setButtonInput('PC switch', true);
        assert.equal(pc0(), 0, 'Controller closes PC0 again');
        assert.equal(pressed(), true);
        assert.deepEqual(controllerWrites, [['ppi1', 'c', 0, 1], ['ppi1', 'c', 0, 0]]);
        machine.chips.ppi1.write(3, 0x80);
        host._updatePcController(runner);
        assert.equal(panel.getWidget('PC switch').config.inputDisabled, true);
        assert.equal(pressed(), false, 'a firmware-driven output is not a closed switch');
        panel.setButtonInput('PC switch', true);
        assert.equal(pressed(), false);
        assert.equal(controllerWrites.length, 2, 'Controller does not write a firmware-driven output');
        machine.chips.ppi1.write(3, 0x89);
        host._updatePcController(runner);
        assert.equal(panel.getWidget('PC switch').config.inputDisabled, false);
        panel.renameWidget('PC switch', 'Input 0');
        panel.addWidget('PC switch', 'button', {toggle: true});
        const before = pc0();
        panel.setButtonInput('PC switch', true);
        assert.equal(pc0(), before, 'a new widget reusing the old name cannot drive PC0');
        assert.equal(controllerWrites.length, 2);

        assert.equal(machine.setInput('ppi1', 'c', 0, 0), true);
        host._updatePcController(runner);
        assert.equal(panel.getWidget('Input 0').state.pressed, true, 'the renamed control still reflects PC0');
        panel.setButtonInput('Input 0', true);
        assert.equal(pc0(), 1, 'the renamed control still drives PC0');
    } finally {
        host._pcControllerCleanup();
    }
    assert.equal(panel.getWidget('Input 0'), null, 'cleanup removes the renamed automatic control');
    assert.ok(panel.getWidget('PC switch'), 'cleanup preserves the new user widget');
});

test('virtual 8086 GPIO lamps show only firmware-driven outputs', () => {
    const rom = readFileSync(new URL('i8086-blink-demo.bin', roms));
    const {machine} = createI8086Adapter({config: BLINK8086, rom, romAt: 0x100000 - rom.length});
    const chip = machine.chips.ppi1;
    for (const [gpio, address] of [['A', 0], ['B', 1]]) {
        const runner = {board: () => null, outputs: () => machine.outputPoints(), i8086MediaIo: {gpio}};
        const panel = new ControllerPanel();
        const host = installPcController(panel, runner);
        const indicator = () => panel.getWidget('PC GPIO').state.value;
        try {
            chip.write(3, 0x89);
            chip.write(address, 0xa5);
            host._updatePcController(runner);
            assert.equal(indicator(), 0xa5, `P${gpio} drives its output pattern`);

            chip.write(3, 0x9b);
            chip.setInputPort(gpio.toLowerCase(), 0xff);
            chip.write(address, 0xa5);
            host._updatePcController(runner);
            assert.equal(chip.read(address), 0xff, `P${gpio} reads the external input`);
            assert.equal(indicator(), 0, `P${gpio} leaves its lamps dark in input mode`);
        } finally {
            host._pcControllerCleanup();
        }
    }
});

function assertSeated(circuit, id, terminals) {
    const {boardId, leadMap} = circuit.getPart(id)?.seat ?? {};
    assert.equal(circuit.getPart(boardId)?.kind, 'breadboard', `${id} is mounted on a breadboard`);
    assert.deepEqual(Object.keys(leadMap).sort(), terminals.slice().sort(), `${id} has a hole for each pin`);
    assert.equal(new Set(Object.values(leadMap)).size, terminals.length, `${id} has distinct holes`);
}

test('the extracted 8086 drives the seated LEDs on the physical board', () => {
    const {files} = index.find(item => item.id === 'i8086-blink');
    for (const kind of ['i8255', '74hc138', '74hc04']) {
        registerSidecar(json(cui, `./parts-data/${kind}.json`));
    }
    const circuit = Circuit.fromJSON(json(examples, files.circuit));
    assert.equal(circuit.netlistError, null);
    assert.ok(circuit.getPart('ppi86').seat);
    for (let bit = 0; bit < 8; bit++) {
        assertSeated(circuit, `led${bit}`, ['anode', 'cathode']);
        assertSeated(circuit, `rl${bit}`, ['a', 'b']);
    }
    const config = extract8086Machine({parts: circuit.parts, wires: circuit.wires.map(flatWire)});
    assert.ok(config.ok, config.reasons.join(', '));
    const rom = readFileSync(new URL(files.rom, examples));
    const adapter = createI8086Adapter({config: {clockHz: 4_772_727, ...config}, rom,
        romAt: 0x100000 - rom.length});
    adapter.attachBoard(circuit.board);
    const panel = new ControllerPanel();
    const runner = {board: () => circuit.board, outputs: () => adapter.machine.outputPoints(),
        i8086MediaIo: {gpio: 'B'}};
    const host = installPcController(panel, runner, {blinkLed: true});
    panel.renameWidget('PC GPIO', 'Breadboard LED');
    panel.addWidget('PC GPIO', 'bargraph', {value: 42});
    const indicator = () => panel.getWidget('Breadboard LED').state.value;
    try {
        for (const [milliseconds, lit] of [[250, true], [500, false], [500, true]]) {
            adapter.advanceNs(milliseconds * 1_000_000);
            host._updatePcController(runner);
            assert.equal(circuit.board.ledBrightness('led0') > 0.1, lit);
            assert.equal(indicator(), Number(lit));
            for (let led = 1; led < 8; led++) assert.equal(circuit.board.ledBrightness(`led${led}`), 0);
        }
        circuit.setPower(false);
        assert.equal(runner.outputs().find(port => port.port === 'b').value & 1, 1, 'the latch is still high');
        assert.equal(circuit.board.ledBrightnessNow('led0'), 0);
        assert.equal(indicator(), 0, 'turning off breadboard power clears Controller even while the CPU is paused');
        circuit.setPower(true);
        assert.equal(indicator(), 1, 'restoring power lights the still-driven LED');
        circuit.board.setPartParam('rl0', 'ohms', 1e9);
        host._updatePcController(runner);
        assert.equal(runner.outputs().find(port => port.port === 'b').value & 1, 1);
        assert.equal(indicator(), 0, 'a stopped current path leaves the indicator dark while the latch stays high');
        assert.equal(panel.getWidget('PC GPIO').state.value, 42, 'the replacement has its own value');
    } finally {
        host._pcControllerCleanup();
    }
    assert.equal(panel.getWidget('Breadboard LED'), null, 'cleanup removes the renamed automatic indicator');
    assert.equal(panel.getWidget('PC GPIO').state.value, 42, 'cleanup preserves the replacement');
});

function z80UsbFifoBench () {
    const {files} = index.find(item => item.id === 'z80-pd-bench');
    for (const kind of ['74hc32', '74hc374', '74hc244', 'dip_switch']) {
        const sidecar = new URL(`./parts-data/${kind}.json`, cui);
        registerSidecar(JSON.parse(readFileSync(sidecar)));
    }
    const circuit = Circuit.fromJSON(json(examples, files.circuit));
    assert.equal(circuit.netlistError, null);
    return {files, circuit};
}

test('Switch Mirror is offered for the USB-FIFO bench and absent on the serial Z80 bench', () => {
    const usbFifo = z80UsbFifoBench().circuit;
    const serial = json(examples, index.find(item => item.id === 'z80-bench').files.circuit);
    for (const [parts, wires, expected] of [
        [usbFifo.parts, usbFifo.wires, true],
        [serial.parts, serial.wires, false]
    ]) {
        const result = extractZ80Machine({parts, wires: wires.map(flatWire)});
        assert.ok(result.ok, result.reasons.join(', '));
        assert.equal(canBootZ80SwitchMirror({...result, kind: 'z80'}), expected);
    }
});

test('the shipped Z80 USB-FIFO bench seats its hardware and exercises the LED walk and all DIP bits', async () => {
    const {files, circuit} = z80UsbFifoBench();
    for (const [boardId, parts] of [
        ['bb1', ['cpu', 'ram', 'rom']],
        ['bb2', ['glue1', 'glue2', 'glue3', 'glue4']],
        ['bb3', ['ior1', 'latch1', 'in1', 'dip1']]
    ]) {
        assert.equal(circuit.getPart(boardId)?.kind, 'breadboard');
        for (const id of parts) assert.equal(circuit.getPart(id)?.seat?.boardId, boardId, id);
    }
    for (let bit = 0; bit < 8; bit++) {
        assertSeated(circuit, `led${bit}`, ['anode', 'cathode']);
        assertSeated(circuit, `lr${bit}`, ['a', 'b']);
        assert.equal(circuit.getPart(`led${bit}`)?.seat?.boardId, 'bb4');
    }
    assertSeated(circuit, 'dip1', Array.from({length: 4}, (_, bit) => [`s${bit}_a`, `s${bit}_b`]).flat());
    circuit.setPower(true);
    const result = await checkZ80Bench({id: 'z80-pd-bench', rom: files.rom}, circuit, fileURLToPath(examples));
    assert.equal(result.status, 'pass', JSON.stringify(result.checks));
});

test('the Z80 USB-FIFO extractor runs from another directory with either bw-board source', () => {
    const cwd = fileURLToPath(examples);
    const command = 'z80-pd-bench/check-extract.mjs';
    const env = {...process.env};
    delete env.BW_BOARD_DIR;
    const run = () => execFileSync(process.execPath, [command], {cwd, env, encoding: 'utf8'});
    assert.match(run(), /memory map and port 0 — PASS/);
    env.BW_BOARD_DIR = resolve(require.resolve('bw-board/z80-extract.js'), '../..');
    assert.match(run(), /memory map and port 0 — PASS/);
});

test('the actual display bench selects the four-bit ROM and mirrors physical LCD text into Controller', () => {
    const {files, circuit, config} = bench('eater6502-full-build');
    const lcd = find6502LcdWiring(circuit.parts, circuit.wires, config.chips);
    assert.deepEqual(lcd, {bits: 4, at: 0x6000});
    const {circuit: aurora, config: vgaConfig} = bench('aurora65-workstation');
    assert.equal(find6502LcdWiring(aurora.parts, aurora.wires, vgaConfig.chips), null);
    const panel = ControllerPanel.fromJSON(json(examples, files.controller));
    assert.equal(panel.mode, 'play');
    assert.deepEqual(panel.getWidget('LCD').binding, {target: 'part', partId: 'lcd'});
    const adapter = createM6502Adapter({rom: make6502LcdHelloRom(lcd.at), config});
    circuit.board.advanceTo(30_000_000n);
    adapter.attachBoard(boardAtClockOrigin(circuit.board));
    const binding = bindPanelToBoard(panel, circuit.board);
    try {
        binding.pumpDisplays();
        assert.doesNotMatch(String(panel.getWidget('LCD').state.text ?? ''), /HI BRICKWRIGHT/);
        adapter.advanceNs(41_000_000);
        binding.pumpDisplays();
        assert.match(circuit.board.getDeviceState('lcd').text[0], /HI BRICKWRIGHT/);
        assert.match(panel.getWidget('LCD').state.text, /HI BRICKWRIGHT/);
    } finally {
        binding.dispose();
    }
});

for (const [id, widgetName, partId, width, height] of [
    ['eater6502-vdp-hello', 'Video', 'vdp1', 256, 192],
    ['eater6502-crtc80', 'CRTC Screen', 'crtc1', 640, 256],
    ['aurora65-workstation', 'vgaMonitor', 'vga', 160, 128]
]) {
    test(id + ' boots the shipped ROM and paints its part-bound Controller display', () => {
        const {files, circuit, config} = bench(id);
        const panel = ControllerPanel.fromJSON(json(examples, files.controller));
        const widget = panel.getWidget(widgetName);
        assert.deepEqual(widget.binding, {target: 'part', partId});
        assert.equal(panel.mode, 'play');
        const adapter = createM6502Adapter({config, rom: readFileSync(new URL(files.rom, examples))});
        // Both framebuffers live on the machine bus. Retain the real board's
        // video state while leaving the unrelated electrical time advance out.
        const board = circuit.board;
        adapter.attachBoard({getDeviceState: id => board.getDeviceState(id), setPin() {}});
        const binding = bindPanelToBoard(panel, board);
        const hasPicture = () => widget.state.signal && widget.state.rgba?.some((value, i) => i % 4 !== 3 && value > 30);
        try {
            binding.pumpDisplays();
            assert.ok(!hasPicture(), 'the Controller should stay blank before the ROM runs');
            for (let frame = 0; frame < 75 && !hasPicture(); frame++) {
                adapter.advanceNs(20_000_000);
                binding.pumpDisplays();
            }
            assert.ok(hasPicture(), 'the Controller should have live pixels');
            assert.equal(widget.config.width, width);
            assert.equal(widget.config.height, height);
        } finally {
            binding.dispose();
        }
    });
}

function frameClock(t) {
    const descriptors = new Map(['requestAnimationFrame', 'cancelAnimationFrame'].map(name =>
        [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
    const callbacks = new Map();
    let next = 0;
    Object.defineProperty(globalThis, 'requestAnimationFrame', {
        configurable: true, value: callback => {
            callbacks.set(++next, callback);
            return next;
        }
    });
    Object.defineProperty(globalThis, 'cancelAnimationFrame', {
        configurable: true, value: id => callbacks.delete(id)
    });
    t.after(() => {
        for (const [name, descriptor] of descriptors) {
            if (descriptor) Object.defineProperty(globalThis, name, descriptor);
            else delete globalThis[name];
        }
    });
    return {
        pending: () => callbacks.size,
        advance() {
            const frame = [...callbacks.values()];
            callbacks.clear();
            for (const callback of frame) callback();
        }
    };
}

test('ACK Eater ROMs use the VIA machine and stop on completion in the debugger', async t => {
    const {ackActionPrefix, ackMachineConfig, ackRouteFor} =
        await import('../overlay/scratch-gui/src/lib/bw-lang/ack.js');
    const {runMachineConfig} = await import('../overlay/scratch-gui/src/lib/bw-machines/run-machine.js');
    const {loadAckCompiler} = await import('./helpers/ack-wasm-package.mjs');
    const {getCompilerCapabilities, createCompiler} = await loadAckCompiler();
    const available = (await getCompilerCapabilities()).targets.includes('eater65c02');
    const clock = available ? frameClock(t) : null;
    const compiler = available ? createCompiler() : null;
    t.after(() => compiler?.dispose());
    for (const [language, file, source] of [
        ['c', 'main.c', '#include <stdio.h>\nint main(void) { puts("ACK VIA C"); return 0; }'],
        ['pascal', 'main.p', "program probe(output); begin writeln('ACK VIA PASCAL') end."]
    ]) {
        const route = ackRouteFor(language, 'eater6502', 'eater65c02');
        assert.equal(ackActionPrefix(route, 'eater6502'), 'bw-ack-eater65c02');
        const config = ackMachineConfig(route);
        assert.equal(config.machineConfig, 'ack-eater65c02');
        assert.equal(config.slots.rom.url, 'local-media:ack.rom');
        if (!available) continue;

        const {artifact} = await compiler.compile({language, target: 'eater65c02',
            files: {[file]: source}, entrypoints: [file], output: 'program.rom'});
        let detail;
        await runMachineConfig(config, {fetcher: () => ({bytes: artifact}), controllerConsole: true,
            dispatch: message => { detail = message; }});
        assert.equal(detail.kind, 'eater6502');
        assert.equal(detail.machineView, 'controller');
        assert.equal(detail.machinePreset, 'ack-eater65c02');
        const runner = createDebugRunner({targetKind: detail.kind, bootMedia: {
            slot: detail.slotId, bytes: detail.bytes, machinePreset: detail.machinePreset, name: detail.name
        }});
        try {
            await runner.start();
            assert.equal(runner.terminalName, 'ACK · VIA serial');
            for (let frame = 0; frame < 300 && runner.state().phase === 'running'; frame++) clock.advance();
            assert.equal(runner.state().phase, 'paused', runner.state().message);
            assert.equal(runner.state().serialOutput.join('\n').trim(), `ACK VIA ${language.toUpperCase()}`);
        } finally {
            runner.destroy();
        }
    }
});

test('the wired Z80 runner waits for Run and drives the same breadboard after loading Switch Mirror', async t => {
    const {circuit, files} = z80UsbFifoBench();
    const board = circuit.board;
    const config = extractZ80Machine({parts: circuit.parts, wires: circuit.wires.map(flatWire)});
    assert.ok(config.ok, config.reasons.join(', '));
    const runtime = {circuitBoard: board};
    const runners = [];
    t.after(() => runners.forEach(runner => runner.destroy()));
    const clock = frameClock(t);
    const makeRunner = bootMedia => {
        const runner = createDebugRunner({vm: {runtime}, targetKind: 'z80', machineConfig: config, bootMedia});
        runners.push(runner);
        return runner;
    };
    const leds = () => Array.from({length: 8}, (_, bit) =>
        board.ledBrightnessNow(`led${bit}`) > 0.1 ? 1 << bit : 0).reduce((a, b) => a | b, 0);

    const walk = makeRunner({slot: 'rom', name: files.rom, wiredZ80Board: board,
        bytes: readFileSync(new URL(files.rom, examples))});
    await walk.start({paused: true});
    assert.equal(walk.state().phase, 'paused', walk.state().message);
    assert.equal(runtime.bwRunBoard, board);
    assert.equal(clock.pending(), 0);
    const pausedAt = walk.timeMs();
    clock.advance();
    assert.equal(walk.timeMs(), pausedAt);
    assert.equal(leds(), 0);

    walk.resume();
    for (let frame = 0; frame < 20 && !leds(); frame++) clock.advance();
    assert.equal(leds(), 1);
    walk.pause();
    const heldAt = walk.timeMs();
    clock.advance();
    assert.equal(walk.timeMs(), heldAt);
    assert.equal(leds(), 1);
    walk.destroy();

    const mirror = makeRunner({slot: 'rom', name: 'z80-mirror.bin', wiredZ80Board: board,
        bytes: readFileSync(new URL('z80-mirror.bin', roms))});
    await mirror.start();
    assert.equal(mirror.state().phase, 'running', mirror.state().message);
    assert.equal(mirror.board(), board);
    for (const switches of [5, 8, 0]) {
        circuit.setPartParam('dip1', 'switches', switches);
        clock.advance();
        assert.equal(leds(), switches);
    }
});

function wiredRomFixture (t, targetKind, exampleId, boardKey, extract, bootOptions = () => ({})) {
    if (targetKind === 'i8086') {
        for (const kind of ['i8255', '74hc138', '74hc04']) {
            registerSidecar(json(cui, `./parts-data/${kind}.json`));
        }
    }
    const files = exampleId ? index.find(item => item.id === exampleId).files : null;
    const loadCircuit = files ? () => Circuit.fromJSON(json(examples, files.circuit)) : () => z80UsbFifoBench().circuit;
    const original = loadCircuit();
    const replacement = loadCircuit();
    const machineConfig = extract({parts: original.parts, wires: original.wires.map(flatWire)});
    assert.ok(machineConfig.ok, machineConfig.reasons.join(', '));
    const clock = frameClock(t);
    const runtime = {circuitBoard: original.board};
    const runner = createDebugRunner({vm: {runtime}, targetKind, machineConfig, bootMedia: {
        slot: 'rom', [boardKey]: original.board,
        bytes: readFileSync(files ? new URL(files.rom, examples) : new URL('z80-mirror.bin', roms)),
        ...(targetKind === 'i8086' ? {i8086Hardware: 'wired'} : {}),
        ...bootOptions(original.board, machineConfig)
    }});
    t.after(() => runner.destroy());
    return {original: original.board, replacement: replacement.board, runner, runtime, clock};
}

for (const [label, targetKind, exampleId, boardKey, extract] of [
    ['65C02', 'eater6502', 'eater6502-vdp-hello', 'wired6502Board', extract6502Machine],
    ['Z80', 'z80', null, 'wiredZ80Board', extractZ80Machine],
    ['8086', 'i8086', 'i8086-blink', 'wired8086Board', extract8086Machine]
]) {
    const fixture = t => wiredRomFixture(t, targetKind, exampleId, boardKey, extract);
    const boardChanged = new RegExp(`${label} circuit changed before boot`);

    test(`a late ${label} netlist edit prevents the runner from resetting the original board`, async t => {
        let current = true;
        const {original, runner, runtime, clock} = wiredRomFixture(t, targetKind, exampleId, boardKey, extract,
            () => ({[targetKind === 'i8086' ? 'wired8086CircuitCurrent' : 'wiredCircuitCurrent']: () => {
                if (current) queueMicrotask(() => { current = false; });
                return current;
            }}));
        const pins = [];
        const setPin = original.setPin.bind(original);
        original.setPin = (...args) => { pins.push(args); return setPin(...args); };

        await runner.start();

        assert.equal(runtime.circuitBoard, original);
        assert.equal(runner.state().phase, 'error');
        assert.match(runner.state().message, boardChanged);
        assert.deepEqual(pins, []);
        assert.equal(runtime.bwRunBoard, undefined);
        assert.equal(clock.pending(), 0);
    });

    if (targetKind !== 'i8086') {
        test(`wired ${label} Blink can start on its own board and refuses a changed netlist on restart`, async t => {
            let current = true;
            const {original, runner, runtime} = wiredRomFixture(t, targetKind, exampleId, boardKey, extract,
                (board, extracted) => {
                    const config = {...extracted, clockHz: targetKind === 'z80' ? 7_372_800 : 1_000_000};
                    const map = targetKind === 'z80' ? {machineConfigZ80: config} : {machineConfig6502: config};
                    return {...map, asmBlink: {board, config}, wiredCircuitCurrent: () => current};
                });

            await runner.start({paused: true});
            assert.equal(runner.state().phase, 'paused', runner.state().message);
            assert.equal(runtime.bwRunBoard, original);
            runner.stop();
            current = false;

            await runner.start();
            assert.equal(runner.state().phase, 'error');
            assert.match(runner.state().message, boardChanged);
            assert.equal(runtime.bwRunBoard, undefined);
        });
    }

    test(`a queued ${label} ROM refuses an equivalent replacement board before CPU execution`, async t => {
        const {replacement, runner, runtime, clock} = fixture(t);
        runtime.circuitBoard = replacement;
        await runner.start();
        assert.equal(runner.state().phase, 'error');
        assert.match(runner.state().message, boardChanged);
        assert.equal(runtime.bwRunBoard, undefined);
        assert.equal(clock.pending(), 0);
    });

    for (const action of ['circuit swap', 'debugger teardown', 'Stop']) {
        test(`a ${label} target awaiting construction leaves the original board alone after ${action}`, async t => {
            const {original, replacement, runner, runtime, clock} = fixture(t);
            const io = [];
            for (const method of ['setPin', 'advanceTo', 'readPin', 'getDeviceState']) {
                const originalMethod = original[method].bind(original);
                original[method] = (...args) => {
                    io.push(method);
                    return originalMethod(...args);
                };
            }
            // Let the old circuit pass preflight, then switch as the factory yields.
            let current = original;
            let acquisition = true;
            Object.defineProperty(runtime, 'circuitBoard', {get () {
                if (acquisition) {
                    acquisition = false;
                    queueMicrotask(() => {
                        if (action !== 'Stop') current = replacement;
                        if (action === 'debugger teardown') runner.destroy();
                        if (action === 'Stop') runner.stop();
                    });
                }
                return current;
            }});
            const result = await runner.start();
            assert.equal(runtime.circuitBoard, action === 'Stop' ? original : replacement);
            if (action === 'debugger teardown') assert.equal(result.accepted, false);
            else if (action === 'Stop') {
                assert.deepEqual(result, {accepted: false, code: 'cancelled'});
                assert.equal(runner.state().phase, 'idle');
            } else {
                assert.equal(runner.state().phase, 'error');
                assert.match(runner.state().message, boardChanged);
            }
            assert.deepEqual(io, [], 'an abandoned target must never reset or read the old board');
            assert.equal(runner.board(), null);
            assert.equal(runtime.bwRunBoard, undefined);
            assert.equal(clock.pending(), 0);
            if (action === 'Stop') {
                await runner.start({paused: true});
                assert.equal(runner.state().phase, 'paused', runner.state().message);
                assert.equal(runtime.bwRunBoard, original);
            }
        });
    }

    test(`a stopped wired ${label} debugger cannot restart after the circuit changes`, async t => {
        const {original, replacement, runner, runtime, clock} = fixture(t);
        await runner.start({paused: true});
        assert.equal(runner.state().phase, 'paused', runner.state().message);
        assert.equal(runtime.bwRunBoard, original);
        runner.stop();
        runtime.circuitBoard = replacement;
        await runner.start();
        assert.equal(runner.state().phase, 'error');
        assert.match(runner.state().message, boardChanged);
        assert.equal(runtime.bwRunBoard, undefined);
        assert.equal(clock.pending(), 0);
    });
}

function z80RunBoardFixture(t) {
    const {circuit} = z80UsbFifoBench();
    const config = extractZ80Machine({parts: circuit.parts, wires: circuit.wires.map(flatWire)});
    assert.ok(config.ok, config.reasons.join(', '));
    const board = circuit.board;
    const runtime = {circuitBoard: board};
    const bytes = readFileSync(new URL('z80-mirror.bin', roms));
    const runners = [];
    t.after(() => runners.forEach(runner => runner.destroy()));
    const clock = frameClock(t);
    const createRunner = (wiredBoard = null, ownsRunner) => {
        const runner = createDebugRunner({vm: {runtime}, targetKind: 'z80', machineConfig: config, ownsRunner, bootMedia: {
            slot: 'rom', bytes, wiredZ80Board: wiredBoard,
            ...(wiredBoard ? {} : {machineConfigZ80: {clockHz: 4_000_000, ...config}})
        }});
        runners.push(runner);
        return runner;
    };
    return {board, runtime, clock, createRunner};
}

for (const action of ['stop', 'destroy']) {
    test(`an old Z80 debugger cannot ${action} the binding of a newer run on the same board`, async t => {
        const {board, runtime, clock, createRunner} = z80RunBoardFixture(t);
        const previous = createRunner(board);
        const current = createRunner(board);
        await previous.start({paused: true});
        await current.start();
        assert.equal(previous.board(), board);
        assert.equal(current.board(), board);
        assert.equal(current.state().phase, 'running', current.state().message);
        assert.equal(runtime.bwRunBoard, board);
        previous[action]();
        assert.equal(runtime.bwRunBoard, board);
        assert.equal(clock.pending(), 1);
        current.stop();
        assert.equal(runtime.bwRunBoard, undefined);
        assert.equal(clock.pending(), 0);
    });
}

test('after a same-board handoff, only the replacement debugger can edit target breakpoints', async t => {
    const {board, createRunner} = z80RunBoardFixture(t);
    const previous = createRunner(board);
    const current = createRunner(board);
    await previous.start({paused: true});
    assert.equal(previous.state().phase, 'paused', previous.state().message);
    assert.equal(previous.toggleAddressBreakpoint(1), true);
    assert.equal(previous.toggleWatchpoint('mem', 0x8000).added, true);
    await current.start({paused: true});
    assert.equal(current.state().phase, 'paused', current.state().message);
    assert.equal(previous.toggleAddressBreakpoint(1), false);
    assert.equal(previous.toggleWatchpoint('mem', 0x8000).code, 'circuit-owned');
    assert.deepEqual(previous.addressBreakpoints(), [1]);
    assert.equal(previous.watchpoints().length, 1);
    assert.equal(current.toggleAddressBreakpoint(2), true);
    assert.equal(current.toggleWatchpoint('mem', 0x8001).added, true);
});

for (const [command, args] of [
    ['pause', []],
    ['resume', []],
    ['step', ['insn']],
    ['setSpeed', [2]],
    ['resetCpu', []],
    ['loadRom', [Uint8Array.of(0x76), 0]],
]) {
    test(`a retired Z80 runner refuses ${command} before its board is replaced`, async t => {
        const {board, runtime, clock, createRunner} = z80RunBoardFixture(t);
        const owner = createRunnerOwnership();
        const claim = owner.claim();
        const runner = createRunner(board, () => owner.isCurrent(claim));
        await runner.start({paused: command !== 'pause'});
        const phase = command === 'pause' ? 'running' : 'paused';
        assert.equal(runner.state().phase, phase, runner.state().message);
        const time = runner.timeMs();
        owner.release();
        assert.equal(runtime.bwRunBoard, board, 'the previous runner still has its board during handoff');
        assert.equal(runner[command](...args).code, 'cancelled');
        assert.equal(runner.state().phase, phase);
        clock.advance();
        assert.equal(runner.timeMs(), time);
        assert.equal(clock.pending(), 0);
    });
}

test('debugger prompt identity changes on Stop and expires at handoff', async t => {
    const {board, createRunner} = z80RunBoardFixture(t);
    const owner = createRunnerOwnership();
    const claim = owner.claim();
    const runner = createRunner(board, () => owner.isCurrent(claim));
    await runner.start({paused: true});
    assert.equal(runner.state().phase, 'paused', runner.state().message);
    const first = runner.debugEditIdentity();
    assert.ok(first);
    runner.stop();
    await runner.start({paused: true});
    assert.equal(runner.state().phase, 'paused', runner.state().message);
    assert.ok(runner.debugEditIdentity());
    assert.notEqual(runner.debugEditIdentity(), first);
    owner.release();
    assert.equal(runner.debugEditIdentity(), null);
});

test('a replaced runner cannot start again while awaiting teardown', async t => {
    const {board, runtime, createRunner} = z80RunBoardFixture(t);
    const owner = createRunnerOwnership();
    const claim = owner.claim();
    const runner = createRunner(board, () => owner.isCurrent(claim));
    await runner.start({paused: true});
    assert.equal(runner.state().phase, 'paused', runner.state().message);
    runner.stop();
    owner.release();
    assert.deepEqual(await runner.start(), {accepted: false, code: 'cancelled'});
    assert.equal(runtime.bwRunBoard, undefined);
});

test('a retired CARDIAC controller cannot queue cards or reset the program', async t => {
    const owner = createRunnerOwnership();
    const claim = owner.claim();
    const runner = createDebugRunner({targetKind: 'cardiac', ownsRunner: () => owner.isCurrent(claim)});
    t.after(() => runner.destroy());
    await runner.start({paused: true});
    assert.equal(runner.state().phase, 'paused', runner.state().message);
    const before = runner.cardiacControl('enqueueInput', [21]);
    owner.release();
    assert.throws(() => runner.cardiacControl('enqueueInput', [42]), /no longer active/);
    assert.throws(() => runner.cardiacControl('reset'), /no longer active/);
    assert.deepEqual(runner.cardiacSnapshot(), before);
});

for (const retire of ['panel release', 'runner destruction']) {
    test(`a captured CP/M console rejects input after ${retire}`, async t => {
        const owner = createRunnerOwnership();
        const claim = owner.claim();
        const runner = createDebugRunner({targetKind: 'z80', ownsRunner: () => owner.isCurrent(claim),
            bootMedia: {slot: 'com', profile: 'cpm', bytes: Uint8Array.of(0xc9)}});
        t.after(() => runner.destroy());
        await runner.start({paused: true});
        assert.equal(runner.state().phase, 'paused', runner.state().message);
        const send = runner.sendSerial;
        assert.equal(send('x'), true);
        if (retire === 'panel release') owner.release();
        else runner.destroy();
        assert.equal(send('y'), false);
    });
}

test('a captured serial callback refuses input after another runner takes the board', async t => {
    const {circuit} = z80UsbFifoBench();
    const runtime = {circuitBoard: circuit.board};
    const createRunner = () => createDebugRunner({vm: {runtime}, targetKind: 'z80',
        bootMedia: {slot: 'com', profile: 'cpm', bytes: Uint8Array.of(0xc9)}});
    const old = createRunner(), current = createRunner();
    t.after(() => { old.destroy(); current.destroy(); });
    await old.start({paused: true});
    assert.equal(old.state().phase, 'paused', old.state().message);
    const send = old.sendSerial;
    assert.equal(send('x'), true);
    await current.start({paused: true});
    assert.equal(current.state().phase, 'paused', current.state().message);
    assert.equal(current.board(), old.board());
    assert.equal(runtime.bwRunBoard, circuit.board);
    assert.equal(send('y'), false);
    assert.equal(current.sendSerial('z'), true);
});

test('retired XT keyboard and UART callbacks refuse bytes at the front of their queues', async t => {
    const owner = createRunnerOwnership();
    const claim = owner.claim();
    const bytes = readFileSync(new URL('i8086-bios.bin', roms));
    const machineConfig8086 = {...PCXT8086, chips: [...PCXT8086.chips,
        {kind: 'uart16550', name: 'uart1', at: 0x3f8, irq: 4}]};
    const runner = createDebugRunner({targetKind: 'i8086', ownsRunner: () => owner.isCurrent(claim),
        bootMedia: {slot: 'rom', i8086Hardware: 'virtual', bytes, machineConfig8086}});
    t.after(() => runner.destroy());
    await runner.start({paused: true});
    assert.equal(runner.state().phase, 'paused', runner.state().message);
    const {keyIn, sendSerial} = runner;
    assert.equal(keyIn(0x20), true);
    assert.equal(sendSerial(0x41), true);
    owner.claim();
    assert.equal(keyIn(0xa0), false);
    assert.equal(sendSerial(0x42), false);
});

test('a retained AT mouse callback refuses packets once its panel is replaced', async t => {
    const owner = createRunnerOwnership();
    const claim = owner.claim();
    const machineConfig8086 = {...PCAT80286, a20: {...PCAT80286.a20, mouse: true}};
    const runner = createDebugRunner({targetKind: 'i80286', ownsRunner: () => owner.isCurrent(claim),
        bootMedia: {slot: 'rom', i8086Hardware: 'virtual', machineConfig8086,
            bytes: readFileSync(new URL('i8086-bios.bin', roms))}});
    t.after(() => runner.destroy());
    await runner.start({paused: true});
    assert.equal(runner.state().phase, 'paused', runner.state().message);
    const mouse = runner.mouseIn;
    assert.equal(typeof mouse, 'function');
    owner.claim();
    assert.equal(mouse({dx: 1, dy: 2, buttons: 1}), false);
});

test('a queued frame from a superseded Z80 runner leaves the shared board clock to its successor', async t => {
    const {board, runtime, clock, createRunner} = z80RunBoardFixture(t);
    const previous = createRunner(board);
    const current = createRunner(board);
    await previous.start();
    await current.start();
    assert.equal(clock.pending(), 2, 'both callbacks were queued before the handoff');
    const before = previous.timeMs();
    for (let frame = 0; frame < 3; frame++) clock.advance();
    assert.equal(previous.timeMs(), before);
    assert.ok(current.timeMs() > 0);
    assert.equal(previous.state().phase, 'idle');
    assert.equal(runtime.bwRunBoard, board);
    assert.equal(clock.pending(), 1);
});

for (const [command, args] of [
    ['resume', []], ['step', []], ['stepInstruction', []], ['stepCycle', []],
    ['runToAddress', [0]], ['resetCpu', []], ['loadRom', [Uint8Array.of(0)]], ['start', []]
]) {
    test(`a superseded Z80 runner refuses ${command} before changing its machine`, async t => {
        const {board, runtime, clock, createRunner} = z80RunBoardFixture(t);
        const previous = createRunner(board);
        const current = createRunner(board);
        await previous.start({paused: true});
        await current.start({paused: true});
        const originalTime = previous.timeMs();
        const originalPc = previous.inspect().regs.pc;
        const result = await previous[command](...args);
        assert.equal(result.code, 'circuit-owned');
        assert.equal(previous.timeMs(), originalTime);
        assert.equal(previous.inspect().regs.pc, originalPc);
        assert.equal(runtime.bwRunBoard, board);
        assert.equal(clock.pending(), 0);
    });
}

test('a superseded wired debugger refuses history mutations before looking up or restoring a checkpoint', async t => {
    const {board, runtime, clock, createRunner} = z80RunBoardFixture(t);
    const previous = createRunner(board);
    const current = createRunner(board);
    await previous.start({paused: true});
    await current.start({paused: true});
    const oldTime = previous.timeMs();
    for (const [command, args] of [
        ['restoreDebugCheckpoint', [0]], ['activateDebugBranch', [{branchId: 'main', eventCursor: 0}]],
        ['reverseDebugToEvent', [0]], ['reverseDebugToCycle', [0]],
        ['reverseStepDebugInstruction', []], ['reverseStepDebugCycle', []],
        ['reverseContinueDebug', []], ['seekSelectedDebugEvent', []],
        ['startDebugBisection', []], ['restoreCorrelatedDebugTargets', []]
    ]) {
        assert.equal((await previous[command](...args)).code, 'circuit-owned', command);
    }
    assert.equal(runtime.bwRunBoard, board);
    assert.equal(previous.timeMs(), oldTime);
    assert.equal(current.state().phase, 'paused');
    assert.equal(clock.pending(), 0);
});

test('releasing the board does not let a superseded debugger resume by itself', async t => {
    const {board, runtime, clock, createRunner} = z80RunBoardFixture(t);
    const previous = createRunner(board);
    const current = createRunner(board);
    await previous.start({paused: true});
    await current.start({paused: true});
    current.stop();
    assert.equal(runtime.bwRunBoard, undefined);
    assert.equal(previous.resume().code, 'circuit-owned');
    assert.equal((await previous.start()).code, 'circuit-owned');
    assert.equal(clock.pending(), 0);
    await current.start({paused: true});
    assert.equal(current.state().phase, 'paused', current.state().message);
    assert.equal(runtime.bwRunBoard, board);
});

test('Stop on a superseded 65C02 runner skips the CPU reset on the borrowed board', async t => {
    const {files, circuit, config} = bench('eater6502-vdp-hello');
    const board = circuit.board;
    const runtime = {circuitBoard: board};
    const bytes = readFileSync(new URL(files.rom, examples));
    const createRunner = () => createDebugRunner({
        vm: {runtime}, targetKind: 'eater6502', machineConfig: config,
        bootMedia: {slot: 'rom', wired6502Board: board, bytes}
    });
    const previous = createRunner();
    const current = createRunner();
    t.after(() => { previous.destroy(); current.destroy(); });
    await previous.start({paused: true});
    await current.start({paused: true});
    const oldTime = previous.timeMs();
    const currentTime = current.timeMs();
    previous.stop();
    assert.equal(previous.timeMs(), oldTime, 'the 65C02 reset sequence would advance its clock');
    assert.equal(current.timeMs(), currentTime);
    assert.equal(runtime.bwRunBoard, board);
    assert.equal(previous.state().phase, 'idle');
});

test('stopping a virtual Z80 run preserves the wired run board on the same VM', async t => {
    const {board, runtime, clock, createRunner} = z80RunBoardFixture(t);
    const virtual = createRunner();
    const wired = createRunner(board);
    await virtual.start();
    assert.equal(virtual.state().phase, 'running', virtual.state().message);
    assert.equal(virtual.board(), null);
    await wired.start();
    assert.equal(runtime.bwRunBoard, board);
    virtual.stop();
    assert.equal(runtime.bwRunBoard, board);
    assert.equal(clock.pending(), 1);
});

test('stopping a debugger preserves a different simulator’s board', async t => {
    const {board, runtime, createRunner} = z80RunBoardFixture(t);
    const runner = createRunner(board);
    await runner.start({paused: true});
    assert.equal(runtime.bwRunBoard, board);
    const simulatorBoard = {};
    runtime.bwRunBoard = simulatorBoard;
    runner.stop();
    assert.equal(runtime.bwRunBoard, simulatorBoard);
});

test('a debugger supersedes an aborted Pico preparation and still excludes a live one', async t => {
    const {board, runtime, createRunner} = z80RunBoardFixture(t);
    const runner = createRunner(board);
    const pico = new AbortController();
    const preparingPico = {picoSignal: pico.signal};
    runtime.bwCircuitRunPreparing = preparingPico;
    await assert.rejects(runner.start(), /Another circuit run is preparing/);
    assert.equal(runtime.bwCircuitRunPreparing, preparingPico);
    pico.abort();
    await runner.start({paused: true});
    assert.equal(runner.state().phase, 'paused', runner.state().message);
    assert.equal(runtime.bwRunBoard, board);
    assert.equal(runtime.bwCircuitRunPreparing, undefined);
});

function wiredDisplayRunner (t, id) {
    const {files, circuit, config} = bench(id);
    const board = circuit.board;
    board.advanceTo(30_000_000n);
    const runtime = {circuitBoard: board};
    const bytes = files.rom ? readFileSync(new URL(files.rom, examples)) : make6502LcdHelloRom(0x6000);
    const runner = createDebugRunner({
        vm: {runtime},
        targetKind: 'eater6502',
        machineConfig: config,
        bootMedia: {slot: 'rom', wired6502Board: board, name: files.rom || 'LCD Hello', bytes}
    });
    t.after(() => runner.destroy());
    const panel = ControllerPanel.fromJSON(json(examples, files.controller));
    return {runner, runtime, board, panel};
}

const videoHasPixels = widget => widget.state.signal === true &&
    widget.state.rgba?.some((value, i) => i % 4 !== 3 && value > 30);

function vdpShowsHello (widget) {
    const {rgba, signal} = widget.state;
    const {width} = widget.config;
    if (!signal || !rgba || width !== 256) return false;
    // The white glyphs in the centre of the ROM's Graphics I picture.
    const glyphs = [
        [0x42, 0x42, 0x42, 0x7e, 0x42, 0x42, 0x42, 0],
        [0x7e, 0x40, 0x40, 0x7c, 0x40, 0x40, 0x7e, 0],
        [0x40, 0x40, 0x40, 0x40, 0x40, 0x40, 0x7e, 0],
        [0x40, 0x40, 0x40, 0x40, 0x40, 0x40, 0x7e, 0],
        [0x3c, 0x42, 0x42, 0x42, 0x42, 0x42, 0x3c, 0]
    ];
    return glyphs.every((rows, column) => rows.every((expected, y) => {
        let bits = 0;
        for (let x = 0; x < 8; x++) {
            const pixel = ((88 + y) * width + (13 + column) * 8 + x) * 4;
            const white = rgba[pixel] > 200 && rgba[pixel + 1] > 200 && rgba[pixel + 2] > 200;
            bits = (bits << 1) | Number(white);
        }
        return bits === expected;
    }));
}

for (const [id, widgetName, lit] of [
    ['eater6502-full-build', 'LCD', widget => widget.state.text?.includes('HI BRICKWRIGHT')],
    ['eater6502-vdp-hello', 'Video', vdpShowsHello],
    ['eater6502-crtc80', 'CRTC Screen', videoHasPixels],
    ['aurora65-workstation', 'vgaMonitor', videoHasPixels]
]) {
    test(`${id} stays blank while its wired runner is paused and paints after Run`, async t => {
        const {runner, runtime, board, panel} = wiredDisplayRunner(t, id);
        const binding = bindPanelToBoard(panel, board);
        t.after(() => binding.dispose());
        const clock = frameClock(t);
        const widget = panel.getWidget(widgetName);

        await runner.start({paused: true});
        assert.equal(runner.state().phase, 'paused', runner.state().message);
        assert.equal(runner.board(), board);
        assert.equal(runtime.bwRunBoard, board);
        assert.equal(clock.pending(), 0, 'loading should not queue CPU execution');
        const pausedTime = runner.timeMs();
        for (let frame = 0; frame < 3; frame++) {
            clock.advance();
            binding.pumpDisplays();
        }
        assert.equal(runner.timeMs(), pausedTime);
        const visible = widget.type === 'simplevga' ? videoHasPixels : lit;
        assert.ok(!visible(widget), 'the display stays blank while the firmware is staged');

        runner.resume();
        for (let frame = 0; frame < 150 && !lit(widget); frame++) {
            clock.advance();
            binding.pumpDisplays();
        }
        assert.ok(lit(widget), 'Run displays the firmware output');
        assert.ok(runner.timeMs() > pausedTime);
        runner.pause();
        const displayedTime = runner.timeMs();
        assert.equal(clock.pending(), 0);
        clock.advance();
        binding.pumpDisplays();
        assert.equal(runner.timeMs(), displayedTime);
        assert.ok(lit(widget), 'Pause holds the current display');
    });
}

test('reopening the 6502 VDP example clears the old picture before the new Run', async t => {
    const previous = wiredDisplayRunner(t, 'eater6502-vdp-hello');
    const before = bindPanelToBoard(previous.panel, previous.board);
    t.after(() => before.dispose());
    const current = wiredDisplayRunner(t, 'eater6502-vdp-hello');
    const clock = frameClock(t);

    await previous.runner.start();
    const widget = previous.panel.getWidget('Video');
    for (let frame = 0; frame < 150 && !vdpShowsHello(widget); frame++) {
        clock.advance();
        before.pumpDisplays();
    }
    assert.ok(vdpShowsHello(widget));
    previous.runner.destroy();
    before.dispose();

    const after = bindPanelToBoard(previous.panel, current.board);
    t.after(() => after.dispose());
    await current.runner.start({paused: true});
    after.pumpDisplays();
    assert.equal(current.runner.state().phase, 'paused', current.runner.state().message);
    assert.ok(!videoHasPixels(widget), 'the new blank frame replaces the previous HELLO picture');
});

test('the CRTC demo programs 80×32 and renders the last cell from CPU RAM', () => {
    const {files, circuit, config} = bench('eater6502-crtc80');
    const board = circuit.board;
    const adapter = createM6502Adapter({config, rom: readFileSync(new URL(files.rom, examples))});
    adapter.attachBoard({parts: board.parts, getDeviceState: id => board.getDeviceState(id), setPin() {}});
    const video = board.getDeviceState('crtc1');
    assert.equal(video.videoFrame().signal, false);
    adapter.advanceNs(50_000_000);
    const chip = adapter.machine.chips.crtc1;
    assert.equal(chip.cols, 80);
    assert.equal(chip.rows, 32);
    assert.equal(adapter.machine.mem[0x39ff], '+'.charCodeAt(0));
    const frame = video.videoFrame();
    assert.equal(frame.width, 640);
    assert.equal(frame.height, 256);
    const pixels = (x, y) => Array.from({length: 8}, (_, line) =>
        frame.rgba.slice(((y + line) * frame.width + x) * 4, ((y + line) * frame.width + x + 8) * 4));
    assert.ok(pixels(632, 248).some(row => row.some((value, index) => index % 4 !== 3 && value > 0)));
    assert.deepEqual(pixels(632, 248), pixels(0, 0), 'the four corner glyphs match');
    const panel = ControllerPanel.fromJSON(json(examples, files.controller));
    const screen = panel.getWidget('CRTC Screen');
    const binding = bindPanelToBoard(panel, board);
    try {
        binding.pumpDisplays();
        assert.equal(screen.config.width, 640);
        adapter.machine._write(0x4000, 1);
        adapter.machine._write(0x4001, 40);
        binding.pumpDisplays();
        assert.equal(video.videoFrame().width, 320);
        assert.equal(screen.config.width, 320);
        adapter.machine._write(0x4001, 20);
        binding.pumpDisplays();
        assert.equal(video.videoFrame().width, 160);
        assert.equal(screen.config.width, 160);
        adapter.machine._write(0x4001, 255);
        binding.pumpDisplays();
        assert.equal(video.videoFrame().signal, false, 'oversized timing must not allocate a huge frame');
        assert.equal(screen.state.signal, false, 'the Controller clears the old picture immediately');
        assert.equal(screen.state.rgba, null);
        assert.equal(video.videoFrame().frame, frame.frame, 'the CPU did not advance to the next frame');
    } finally {
        binding.dispose();
    }
});

test('BASIC works through serial on the new display bench', () => {
    const {config} = bench('eater6502-crtc80');
    const serial = consoleMachine(config, createBasicStartup(MS_PROFILE.bootPrompts));
    serial.waitFor('OK');
    serial.line('PRINT 2+2');
    serial.waitFor(' 4');
    assert.equal(serial.adapter.machine.chips.crtc1.videoFrame().signal, false);
});

test('all five Aurora decode findings survive as notes while real wiring faults earn a warning badge', () => {
    const {result} = bench('aurora65-workstation');
    assert.equal(result.notes.length, 5);
    assert.match(result.notes.join('\n'), /4096 addresses decode to nothing/);
    const warnings = result.notes.map(explanation => ({severity: 'info', explanation}));
    assert.equal(warningsBadge({warnings}), null);
    assert.equal(warningsView('en', {warnings}).warnings.length, 5);
    assert.deepEqual(warningsBadge({warnings: [...warnings, {severity: 'danger'}]}), {count: 1, danger: true});
});

test('the library lists ROM projects and all six CARDIAC programs under their actual targets', async () => {
    const {libraryCircuitPrograms} = await import('../overlay/scratch-gui/src/lib/bw-machines/library-circuits.js');
    const programs = libraryCircuitPrograms(index);
    assert.equal(programs.find(program => program.id === 'eater6502-vdp-hello').machine, 'eater6502');
    assert.equal(programs.find(program => program.id === 'eater6502-crtc80').machine, 'eater6502');
    assert.equal(programs.find(program => program.id === 'i8086-blink').machine, 'i8086');
    assert.equal(programs.find(program => program.id === 'kim1-wired-io').machine, 'kim1');
    assert.equal(programs.filter(program => program.machine === 'cardiac').length, 6);
    assert.equal(programs.find(program => program.id === 'cardiac-echo').codeOnly, true);
    assert.equal(programs.find(program => program.id === 'cardiac-night-light').codeOnly, false);
});

test('serial consoles share the Controller widget layout while retaining their live sessions', () => {
    const panel = new ControllerPanel();
    const serial = addSerialFace(panel);
    assert.ok(isSerialFace(serial));
    panel.setWidgetLayout(serial.name, {w: 300, h: 220, label: 'Pico UART'});
    assert.equal(addSerialFace(panel), undefined);
    const restored = ControllerPanel.fromJSON(panel.toJSON());
    const widget = restored.getWidgets().find(isSerialFace);
    assert.equal(widget.layout.w, 300);
    assert.equal(widget.layout.h, 220);
    assert.equal(widget.layout.label, 'Pico UART');
});
