import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCircuitModel} from '../scripts/lib/polarity-oracle.mjs';
import {fileURLToPath} from 'node:url';
const {Circuit} = await loadCircuitModel(fileURLToPath(new URL('..', import.meta.url)));
import {planCircuitMachineSwitch, sketchBoardCircuit} from '../overlay/scratch-gui/src/lib/circuit-machine-switch.js';

test('removing CP1 keeps the breadboard and unrelated wires', () => {
    const original = {vcc: 5, parts: [{id: 'cpu', kind: 'kosmos-cp1'}, {id: 'bench', kind: 'breadboard'},
        {id: 'a', kind: 'led'}, {id: 'b', kind: 'resistor'}], wires: [
        {from: {part: 'cpu', terminal: '1'}, to: {part: 'a', terminal: 'anode'}},
        {from: {part: 'a', terminal: 'cathode'}, to: {part: 'b', terminal: 'a'}}
    ]};
    const planned = planCircuitMachineSwitch(original, {from: 'kosmos-cp1', to: 'pico'});
    assert.deepEqual(planned.removed.parts.map(part => part.id), ['bench', 'a', 'b']);
    assert.deepEqual(planned.removed.wires, [original.wires[1]]);
    assert.equal(planned.rewired, undefined);
    assert.equal(original.parts.length, 4);
});

test('rewiring a breadboard preserves connected nets and rejects an incompatible supply', () => {
    const source = JSON.parse(readFileSync(new URL('../overlay/scratch-gui/examples/01-blink/circuit.stc12c5a60s2.json',
        import.meta.url)));
    const live = Circuit.fromJSON(source);
    const data = live.toJSON();
    const {rewired, removed} = planCircuitMachineSwitch(data, {from: 'stc12c5a60s2', to: 'arduino-uno',
        pinMap: [{from: 'P1.0', to: 'D13'}], nets: live.board.getNets()});
    assert.equal(removed.parts.some(part => part.id === 'MCU'), false);
    assert.ok(rewired);
    const next = Circuit.fromJSON(rewired);
    assert.equal(next.netlistError, null);
    const pin = next.board.getNets().find(net => net.terminals.some(end =>
        end.part === 'MCU' && end.terminal.toLowerCase() === 'd13'));
    assert.ok(pin.terminals.some(end => end.part === 'LED_led1' && end.terminal === 'cathode'));
    assert.equal(next.parts.find(part => part.id === 'MCU').kind, 'arduino_uno');
    assert.equal(planCircuitMachineSwitch(data, {from: 'stc12c5a60s2', to: 'pico',
        pinMap: [{from: 'P1.0', to: 'GP4'}], nets: live.board.getNets()}).rewired, undefined);
});

test('a trainer leaves the circuit even when Code reports a different machine it is leaving', () => {
    // Microtronic was loaded into Circuit and Controller while Code edited a
    // Cowgol program, so the machine Code leaves is not the trainer.
    const circuit = {vcc: 5, parts: [
        {id: 'trainer', kind: 'busch-microtronic'},
        {id: 'led', kind: 'led'}
    ], wires: [{from: {part: 'trainer', terminal: 'out1'}, to: {part: 'led', terminal: 'a'}}]};
    const plan = planCircuitMachineSwitch(circuit, {from: 'i8086', to: 'arduino-nano'});
    assert.deepEqual(plan.removed.parts.map(part => part.id), ['led']);
    assert.deepEqual(plan.removed.wires, []);
    assert.equal(plan.rewired, undefined);
    for (const kind of ['kim-1', 'cardiac', 'kosmos-cp1']) {
        const other = planCircuitMachineSwitch({vcc: 5, parts: [{id: 't', kind}], wires: []}, {from: null, to: 'pico'});
        assert.deepEqual(other.removed.parts, [], kind);
    }
    // The trainer that is the target stays.
    assert.equal(planCircuitMachineSwitch(circuit, {from: 'i8086', to: 'microtronic'}), null);
});

test('an example without its own circuit removes only stale trainers, never the bench chips', () => {
    const bench = {vcc: 5, parts: [{id: 'nano', kind: 'arduino_nano'}, {id: 'led', kind: 'led'}], wires: []};
    assert.equal(planCircuitMachineSwitch(bench, {from: 'code-example', to: null}), null);
    assert.equal(planCircuitMachineSwitch(bench, {from: 'code-example', to: 'pico'}), null);
    const withTrainer = {...bench, parts: [...bench.parts, {id: 'kim', kind: 'kim-1'}]};
    assert.deepEqual(planCircuitMachineSwitch(withTrainer, {from: 'code-example', to: null}).removed.parts.map(part => part.id),
        ['nano', 'led']);
});

test('the previous ESP8266 and micro:bit variants are removed with their own wires', () => {
    for (const [kind, from] of [
        ['esp8266', 'esp8266'], ['microbit', 'microbit'], ['microbit_breakout', 'microbit'], ['stc15_mcu', 'stc15f2k60s2']
    ]) {
        const original = {vcc: 3.3, parts: [{id: 'cpu', kind}, {id: 'bench', kind: 'breadboard'},
            {id: 'led', kind: 'led'}, {id: 'load', kind: 'resistor'}], wires: [
            {from: {part: 'cpu', terminal: 'out'}, to: {part: 'led', terminal: 'anode'}},
            {from: {part: 'led', terminal: 'cathode'}, to: {part: 'load', terminal: 'a'}}
        ]};
        const plan = planCircuitMachineSwitch(original, {from, to: 'pico'});
        assert.deepEqual(plan.removed.parts.map(part => part.id), ['bench', 'led', 'load'], kind);
        assert.deepEqual(plan.removed.wires, [original.wires[1]], kind);
        assert.equal(planCircuitMachineSwitch(original, {from, to: from}), null, kind);
        assert.equal(planCircuitMachineSwitch(original, {from: 'code-example', to: 'pico'}), null, kind);
    }
});

test('legacy generic 8051 fixtures use the machine being left when the part has no device ID', () => {
    const original = {vcc: 5, parts: [{id: 'cpu', kind: 'mcu', params: {}}], wires: []};
    const plan = planCircuitMachineSwitch(original, {from: 'stc89c52rc', to: 'pico'});
    assert.deepEqual(plan.removed.parts, []);
    assert.equal(planCircuitMachineSwitch(original, {from: 'stc89c52rc', to: 'stc89c52rc'}), null);
});

test('a same-voltage switch maps real supply terminals and keeps the signal and load connected', () => {
    const original = {vcc: 3.3, parts: [
        {id: 'cpu', kind: 'microbit_breakout', x: 0, y: 0, terminals: ['p0', '3v_r', 'gnd_r']},
        {id: 'power', kind: 'vcc', x: 150, y: 0},
        {id: 'ground', kind: 'gnd', x: 150, y: 50},
        {id: 'load', kind: 'resistor', x: 150, y: 100, params: {ohms: 220}}
    ], wires: [
        {id: 'signal', from: {part: 'cpu', terminal: 'p0'}, to: {part: 'load', terminal: 'a'}},
        {id: 'positive', from: {part: 'cpu', terminal: '3v_r'}, to: {part: 'power', terminal: 'vcc'}},
        {id: 'ground', from: {part: 'cpu', terminal: 'gnd_r'}, to: {part: 'ground', terminal: 'gnd'}},
        {id: 'return', from: {part: 'load', terminal: 'b'}, to: {part: 'ground', terminal: 'gnd'}}
    ]};
    const live = Circuit.fromJSON(original);
    assert.equal(live.netlistError, null);
    const {rewired} = planCircuitMachineSwitch(live.toJSON(), {from: 'microbit', to: 'pico',
        pinMap: [{from: 'P0', to: 'GP15'}], nets: live.board.getNets()});
    const next = Circuit.fromJSON(rewired);
    assert.equal(next.netlistError, null);
    assert.equal(next.parts.find(part => part.id === 'cpu').kind, 'pi_pico');
    const netFor = terminal => next.board.getNets().find(net =>
        net.terminals.some(end => end.part === 'cpu' && end.terminal.toLowerCase() === terminal));
    assert.ok(netFor('gp15').terminals.some(end => end.part === 'load'));
    assert.ok(netFor('3v3').terminals.some(end => end.part === 'power'));
    assert.ok(netFor('gnd_1').terminals.some(end => end.part === 'ground'));
    next.board.setPower(true);
    next.setPin('cpu.gp15', 'pushpull', true);
    next.advanceTo(next.board.timeNs + 5_000_000n);
    assert.ok(Math.abs(next.board.branchCurrent('load', 'a')) > 0.01, 'the GPIO drives current through the load');
});

test('rewiring an Arduino header ground keeps the circuit return connected', () => {
    const original = {vcc: 5, parts: [{id: 'cpu', kind: 'arduino_uno', terminals: ['d13', 'gnd2']},
        {id: 'load', kind: 'resistor', terminals: ['a', 'b'], params: {ohms: 220}}], wires: [
        {from: {part: 'cpu', terminal: 'd13'}, to: {part: 'load', terminal: 'a'}},
        {from: {part: 'cpu', terminal: 'gnd2'}, to: {part: 'load', terminal: 'b'}}
    ]};
    const live = Circuit.fromJSON(original);
    const {rewired} = planCircuitMachineSwitch(live.toJSON(), {from: 'arduino-uno', to: 'arduino-nano',
        pinMap: [{from: 'D13', to: 'D13'}], nets: live.board.getNets()});
    const next = Circuit.fromJSON(rewired);
    assert.equal(next.netlistError, null);
    const ground = next.board.getNets().find(net =>
        net.terminals.some(end => end.part === 'cpu' && end.terminal.toLowerCase() === 'gnd'));
    assert.ok(ground.terminals.some(end => end.part === 'load' && end.terminal === 'b'));
});

test('rewiring cannot move a 3.3 V peripheral supply onto the destination 5 V rail', () => {
    const circuit = {vcc: 5, parts: [{id: 'cpu', kind: 'arduino_uno'}, {id: 'sensor', kind: 'bh1750'}], wires: [
        {from: {part: 'cpu', terminal: '3v3'}, to: {part: 'sensor', terminal: 'vcc'}}
    ]};
    const plan = planCircuitMachineSwitch(circuit, {from: 'arduino-uno', to: 'arduino-nano',
        pinMap: [{from: 'd2', to: 'd2'}]});
    assert.equal(plan.rewired, undefined);
    assert.deepEqual(plan.removed.parts.map(part => part.id), ['sensor']);
});

test('an example without its own circuit exchanges an old circuit for its bare board', async () => {
    const {bareMachineCircuit} = await import('../overlay/scratch-gui/src/lib/circuit-machine-switch.js');
    // A restored project's Uno with wiring and extra parts is replaced by a bare Uno.
    const old = {vcc: 5, parts: [{id: 'uno', kind: 'arduino_uno', x: 0, y: 0, terminals: ['d13', 'gnd']},
        {id: 'led', kind: 'led'}], wires: [{from: {part: 'uno', terminal: 'd13'}, to: {part: 'led', terminal: 'anode'}}]};
    const bare = bareMachineCircuit('arduino-uno', old);
    assert.deepEqual(bare.parts.map(part => part.kind), ['arduino_uno']);
    assert.deepEqual(bare.wires, []);
    assert.equal(Circuit.fromJSON(bare).netlistError, null);
    // Already bare: nothing to exchange.
    assert.equal(bareMachineCircuit('arduino-uno', bare), null);
    // Each whole board gets its own kind; a different board is exchanged too.
    for (const [machine, kind] of [['arduino-nano', 'arduino_nano'], ['arduino-mega', 'arduino_mega'], ['pico', 'pi_pico']]) {
        assert.deepEqual(bareMachineCircuit(machine, old).parts.map(part => part.kind), [kind]);
        assert.equal(Circuit.fromJSON(bareMachineCircuit(machine)).netlistError, null);
    }
    // Bare chips need a supply and a seat; their benches own that circuit.
    for (const machine of ['stc12c5a60s2', 'atmega328p', 'kim1', null]) assert.equal(bareMachineCircuit(machine, old), null);
    assert.equal(old.parts.length, 2, 'the current circuit is not mutated');
});

test('an example without its own circuit clears what another machine left in Circuit', async () => {
    const {exampleCircuitWithoutBench} = await import('../overlay/scratch-gui/src/lib/circuit-machine-switch.js');
    const old = {vcc: 5, parts: [{id: 'u1', kind: 'stm32f030'}, {id: 'led', kind: 'led'}],
        wires: [{from: {part: 'u1', terminal: 'pa0'}, to: {part: 'led', terminal: 'anode'}}]};
    // A machine that is not a whole board runs on no circuit at all.
    for (const machine of ['stm32f030', 'z80', null]) {
        const next = exampleCircuitWithoutBench(machine, old);
        assert.deepEqual([next.parts, next.wires, next.holeWires], [[], [], []], String(machine));
        assert.equal(Circuit.fromJSON(next).netlistError, null);
        assert.equal(exampleCircuitWithoutBench(machine, next), null, 'already empty: nothing to load');
    }
    // A whole board keeps its bare board.
    assert.deepEqual(exampleCircuitWithoutBench('arduino-uno', old).parts.map(part => part.kind), ['arduino_uno']);
});

test('the Arduino sketch bench preserves the built-in LED and wires a second LED on the declared pin', () => {
    const boards = {'arduino-uno': 'arduino_uno', 'arduino-nano': 'arduino_nano', 'arduino-mega': 'arduino_mega'};
    for (const [machine, kind] of Object.entries(boards)) {
        const bare = Circuit.fromJSON(sketchBoardCircuit(machine));
        assert.deepEqual(bare.board.getParts().map(part => part.kind), [kind]);
        const circuit = Circuit.fromJSON(sketchBoardCircuit(machine, 'd3'));
        assert.ok(!circuit.netlistError, circuit.netlistError);
        circuit.board.setPower(true);
        circuit.board.setPin('d3', 'pushpull', true);
        assert.ok(circuit.board.ledBrightnessNow('output-led') > 0.02, machine);
        circuit.board.setPin('d3', 'pushpull', false);
        assert.ok(circuit.board.ledBrightnessNow('output-led') < 0.02, machine);
    }
    assert.equal(sketchBoardCircuit('attiny85'), null);
});

test('Arduino sketch input benches pull D2 to ground only while the button is pressed', () => {
    for (const machine of ['arduino-uno', 'arduino-nano', 'arduino-mega']) {
        const circuit = Circuit.fromJSON(sketchBoardCircuit(machine, undefined, 'd2'));
        assert.equal(circuit.netlistError, null, machine);
        const {board} = circuit;
        circuit.setPower(true);
        board.setPin('d2', 'input-pullup', true);
        for (const [pressed, expected] of [[0, 1], [1, 0], [0, 1]]) {
            board.setControl('input-button', pressed);
            assert.equal(board.readPin('d2'), expected, `${machine}: button=${pressed}`);
        }
    }
});

test('the shipped Mega blink bench drives the wired LED from the declared D13 header', () => {
    for (const file of ['circuit.json', 'circuit-flat.json']) {
        const fixture = new URL(`../overlay/scratch-gui/examples/mega01-blink/${file}`, import.meta.url);
        const circuit = Circuit.fromJSON(JSON.parse(readFileSync(fixture, 'utf8')));
        assert.ok(!circuit.netlistError, circuit.netlistError);
        assert.ok(circuit.getPart('mega1').terminals.includes('d13'), file);
        const d13 = circuit.wires.flatMap(wire => [wire.from, wire.to])
            .find(end => end.part === 'mega1' && end.terminal.toLowerCase() === 'd13');
        assert.equal(d13?.terminal, 'd13', `${file}: wire must use the face's D13 anchor`);
        circuit.setPower(true);
        for (const high of [false, true, false]) {
            circuit.setPin('d13', 'pushpull', high);
            circuit.advanceTo(circuit.board.timeNs + 10_000_000n);
            assert.equal(circuit.board.ledBrightnessNow('led1') > 0.02, high, `${file} D13=${Number(high)}`);
        }
    }
});

test('the Mega current and ADC lessons expose their wired signals on the board headers', () => {
    const load = slug => Circuit.fromJSON(JSON.parse(readFileSync(
        new URL(`../overlay/scratch-gui/examples/${slug}/circuit.json`, import.meta.url), 'utf8')));
    const current = load('mega03-port-current');
    current.setPower(true);
    for (let i = 0; i < 8; i++) {
        const pin = `d${22 + i}`;
        assert.ok(current.getPart('mega1').terminals.includes(pin));
        current.setPin(pin, 'pushpull', true);
        current.advanceTo(current.board.timeNs + 10_000_000n);
        assert.deepEqual(current.board.getLeds().filter(id => current.board.ledBrightnessNow(id) > 0.02),
            [`led${i + 1}`]);
        current.setPin(pin, 'pushpull', false);
    }

    const adc = load('mega02-adc-print');
    assert.ok(adc.getPart('mega1').terminals.includes('a9'));
    assert.ok(adc.wires.some(wire => wire.to.part === 'mega1' && wire.to.terminal === 'a9'));
    adc.setPower(true);
    for (const position of [0.2, 0.5, 0.8]) {
        adc.board.setControl('pot1', position);
        adc.advanceTo(adc.board.timeNs + 50_000_000n);
        assert.ok(Math.abs(adc.board.readAnalog('a9') - 5 * position) < 0.05);
    }
});

test('the retargeted ultrasonic benches expose the pins where their echoes arrive', () => {
    const fixtures = [['circuit.arduino-mega.json', 'd13', 'd22'], ['circuit.atmega168p.json', 'd13', 'd12']];
    for (const machine of ['stc12c5a60s2', 'stc15f2k60s2', 'stc89c52rc']) {
        for (const layout of ['circuit', 'circuit-flat']) {
            fixtures.push([`${layout}.${machine}.json`, 'P1.0', 'P1.1']);
        }
    }
    for (const [file, trigger, echo] of fixtures) {
        const fixture = new URL(`../overlay/scratch-gui/examples/arduino-06-ping/${file}`, import.meta.url);
        const model = Circuit.fromJSON(JSON.parse(readFileSync(fixture, 'utf8')));
        assert.ok(model.getPart('board').terminals.includes(echo), file);
        model.setPower(true);
        model.setPin(echo, 'input', false);
        model.setPin(trigger, 'pushpull', false);
        model.advanceTo(10_000n);
        assert.equal(model.board.readPin(echo), 0);
        model.setPin(trigger, 'pushpull', true);
        model.advanceTo(30_000n);
        model.setPin(trigger, 'pushpull', false);
        model.advanceTo(250_000n);
        assert.equal(model.board.readPin(echo), 1);
        model.advanceTo(20_000_000n);
        assert.equal(model.board.readPin(echo), 0);
    }
});

test('STC12 calibration uses the wired P1.4 PWM LED on the seated and flat benches', () => {
    for (const layout of ['circuit', 'circuit-flat']) {
        const fixture = new URL(`../overlay/scratch-gui/examples/arduino-05-while-statement/${layout}.stc12c5a60s2.json`,
            import.meta.url);
        const model = Circuit.fromJSON(JSON.parse(readFileSync(fixture, 'utf8')));
        assert.ok(model.getPart('board').terminals.includes('P1.4'), layout);
        model.setPower(true);
        for (const high of [false, true, false]) {
            model.setPin('P1.4', 'pushpull', high);
            model.advanceTo(model.board.timeNs + 10_000_000n);
            assert.equal(model.board.ledBrightnessNow('led1') > 0.02, high, layout);
        }
    }
});

test('the ATmega168P BASIC LED bench uses the bare chip and both supply pairs', () => {
    const drawing = sketchBoardCircuit('atmega168p', 'd13');
    const circuit = Circuit.fromJSON(drawing);
    assert.equal(circuit.netlistError, null);
    assert.equal(circuit.parts.find(part => part.id === 'board').params.device, 'atmega168p');
    const nets = circuit.board.getNets();
    const connected = (a, ap, b, bp) => nets.some(net =>
        net.terminals.some(end => end.part === a && end.terminal.toLowerCase() === ap) &&
        net.terminals.some(end => end.part === b && end.terminal.toLowerCase() === bp));
    for (const pin of ['vcc', 'avcc']) assert.ok(connected('power', 'vcc', 'board', pin), pin);
    for (const pin of ['gnd', 'gnd2']) assert.ok(connected('ground', 'gnd', 'board', pin), pin);
    assert.ok(connected('board', 'd13', 'output-resistor', 'a'));
    assert.ok(connected('output-resistor', 'b', 'output-led', 'anode'));
    assert.ok(connected('output-led', 'cathode', 'ground', 'gnd'));
});
