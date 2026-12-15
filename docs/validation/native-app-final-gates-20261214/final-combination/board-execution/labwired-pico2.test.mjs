// SPDX-License-Identifier: MIT
// Bridge and JS adapter contracts. The recorded compiled-firmware qualification
// separately exercises the real WASM engine and physical peripheral circuits.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createDebugTarget} from '../src/debug-target-factory.js';
import {buildLabwiredSystem, labwiredAdapterOptionsFor} from '../src/labwired-bridge.js';
import {LABWIRED_CHIPS} from '../src/labwired-chips.js';
import {LABWIRED_CATALOG} from '../src/labwired-catalog.js';

const net = (id, ...terminals) => ({
    id, terminals: terminals.map(([part, terminal]) => ({part, terminal}))
});
const elf = Uint8Array.from([0x7f, 0x45, 0x4c, 0x46, 1, 1, 1, 0, ...new Array(44).fill(0)]);
const circuit = () => ({
    parts: [{id: 'pico', kind: 'pi_pico'}, {id: 'sensor', kind: 'bmp280'}],
    nets: [net('sda', ['pico', 'gp4'], ['sensor', 'sda']),
        net('scl', ['pico', 'gp5'], ['sensor', 'scl']),
        net('power', ['pico', '3v3'], ['sensor', 'vcc']),
        net('ground', ['pico', 'gnd_1'], ['sensor', 'gnd'])]
});

test('Pico 2 keeps its RP2350 execution descriptor and admitted board pads', () => {
    const chip = LABWIRED_CHIPS.pico2;
    assert.ok(chip, 'the Pico 2 board route must be registered');
    assert.equal(chip.chipYaml, LABWIRED_CATALOG.rp2350.chipYaml);
    assert.equal(chip.clockHz, LABWIRED_CATALOG.rp2350.clockHz);
    assert.equal(chip.flashOrigin, 0x10000000);
    assert.deepEqual(chip.boardKinds, ['pi_pico']);
    assert.equal(chip.physicalKindOnly, true);
    const expected = [...Array.from({length: 23}, (_, pin) => pin), 25, 26, 27, 28];
    assert.deepEqual(Object.keys(chip.pins), expected.map(pin => `gp${pin}`));
    for (const pin of expected) assert.deepEqual(chip.pins[`gp${pin}`], {peripheral: 'sio', pin});
    for (const absent of ['gp23', 'gp24', 'gp29', '3v3', 'gnd_1'])
        assert.equal(chip.pins[absent], undefined, `${absent} is not an admitted GPIO binding`);
});

test('Pico 2 adapter options retain physical attachments and exclude supply rails', () => {
    const data = circuit();
    const built = buildLabwiredSystem({netlist: data, chipKind: 'pico2'});
    assert.equal(built.ok, true);
    assert.deepEqual(built.refusals, []);
    const options = labwiredAdapterOptionsFor({netlist: data, chipKind: 'pico2', firmware: elf});
    assert.deepEqual(options.attachments, built.attachments);
    assert.equal(options.firmwareAddress, 0x10000000);
    const attached = options.attachments.filter(pin => pin.parts.length);
    assert.deepEqual(attached.map(pin => pin.pin), ['gp4', 'gp5']);
    assert.ok(attached[0].parts.some(({kind, terminal}) => kind === 'bmp280' && terminal === 'sda'));
    assert.ok(attached[1].parts.some(({kind, terminal}) => kind === 'bmp280' && terminal === 'scl'));
});

test('Pico 2 refuses a generic controller and names an unsupported physical pad', () => {
    const generic = circuit();
    generic.parts[0].kind = 'mcu';
    const missing = buildLabwiredSystem({netlist: generic, chipKind: 'pico2'});
    assert.equal(missing.ok, false);
    assert.equal(missing.refusals[0].code, 'mcu-absent');
    const wrongPad = circuit();
    wrongPad.nets[0].terminals[0].terminal = 'gp23';
    const bad = buildLabwiredSystem({netlist: wrongPad, chipKind: 'pico2'});
    assert.ok(bad.refusals.some(({code, subject}) => code === 'pin-unmapped' && subject === 'gp23'));
});

async function feedbackContract(topology) {
    const data = circuit();
    if (topology === 'shifted') {
        data.parts.push({id: 'level', kind: 'level_shifter4'});
        data.nets.splice(0, 2,
            net('data-lv', ['pico', 'gp4'], ['level', 'lv1']),
            net('clock-lv', ['pico', 'gp5'], ['level', 'lv2']),
            net('data-hv', ['level', 'hv1'], ['sensor', 'sda']),
            net('clock-hv', ['level', 'hv2'], ['sensor', 'scl']));
    } else if (topology === 'led') {
        data.parts = [{id: 'pico', kind: 'pi_pico'}, {id: 'led', kind: 'led'}];
        data.nets = [net('signal', ['pico', 'gp9'], ['led', 'anode'])];
    }
    const history = [], injected = [], batches = [];
    let refs, now = 0, at = 0n;
    const halfMicrosecond = Math.floor(LABWIRED_CATALOG.rp2350.clockHz / 2_000_000);
    const sim = {
        get_pc: () => 0x10000008,
        watch_logic_signals(selected) { refs = selected; return selected.map(() => ({value: false})); },
        sample_logic_signals: selected => selected.map(() => ({value: false})),
        get_peripheral_snapshot: () => ({}),
        pin_routing: selected => selected.map(ref => ({
            mode: ref.pin === 4 && now !== halfMicrosecond ? 'output' : 'input'
        })),
        set_board_io_input(pin, high) { injected.push({pin, high, now}); },
        step_batch(cycles) { batches.push(cycles); now += cycles; return cycles; },
        // The pad stays low across release and re-drive because the slave is
        // acknowledging. Direction changes therefore produce no logic edge.
        read_logic_edges: () => ({nowCycle: now, cursor: now, edges: []})
    };
    const board = {
        ...data,
        getNets: () => data.nets,
        advanceTo(time) { at = time; },
        setPin(pin, mode, high) { history.push({pin, mode, high, at}); },
        readPin: pin => Number(pin !== 'gp4')
    };
    const {target, adapter, refusals} = await createDebugTarget('labwired', {
        wasm: {WasmSimulator: {new_from_config: () => sim}}, board, firmware: elf, chipKind: 'pico2'
    });
    assert.deepEqual(refusals, []);
    if (topology === 'led') {
        assert.equal(adapter.maxBatchCycles, undefined, 'an ordinary output does not request I2C feedback');
        assert.equal(refs.length, 27, 'ordinary output watches retain the complete admitted pad map');
        return;
    }
    assert.equal(adapter.maxBatchCycles, halfMicrosecond);
    assert.deepEqual(refs.map(({peripheral, pin}) => [peripheral, pin]), [['sio', 4], ['sio', 5]],
        'tight feedback watches only the attached header pins');
    target.run();
    target.runFor(1000);
    assert.deepEqual(batches, [halfMicrosecond, halfMicrosecond]);
    assert.deepEqual(history.filter(({pin}) => pin === 'gp4'), [
        {pin: 'gp4', mode: 'pushpull', high: false, at: 0n},
        {pin: 'gp4', mode: 'input', high: false, at: 500n},
        {pin: 'gp4', mode: 'pushpull', high: false, at: 1000n}
    ]);
    assert.ok(injected.some(sample => sample.pin === 'gp4' && sample.now === halfMicrosecond && !sample.high),
        'the released pad must sample the peripheral ACK in the same transaction');
    assert.ok(!injected.some(sample => sample.pin === 'gp4' && sample.now === halfMicrosecond * 2),
        'a driven pad must not receive an input injection');
}

for (const topology of ['direct', 'shifted'])
    test(`Pico 2 ${topology} I2C republishes direction with no pad edge`, () => feedbackContract(topology));
test('Pico 2 ordinary GPIO keeps its complete watch map without tight feedback', () => feedbackContract('led'));

test('Pico 2 I2C publishes the driven latch instead of a stale captured input level', async () => {
    const data = circuit(), history = [], reads = [];
    const sim = {
        get_pc: () => 0x10000008,
        watch_logic_signals: selected => selected.map(() => ({value: true})),
        sample_logic_signals: selected => selected.map(() => ({value: true})),
        get_peripheral_snapshot: () => ({}),
        pin_routing: selected => selected.map(() => ({mode: 'output'})),
        read_memory(address, width) {
            reads.push([address, width]);
            assert.equal(address, 0xd0000010);
            assert.equal(width, 4);
            return Uint8Array.of(1 << 5, 0, 0, 0);
        }
    };
    const board = {
        ...data, getNets: () => data.nets, advanceTo() {}, readPin: () => 1,
        setPin(pin, mode, high) { history.push({pin, mode, high}); }
    };
    const {refusals} = await createDebugTarget('labwired', {
        wasm: {WasmSimulator: {new_from_config: () => sim}}, board, firmware: elf, chipKind: 'pico2'
    });
    assert.deepEqual(refusals, []);
    assert.deepEqual(history, [
        {pin: 'gp4', mode: 'pushpull', high: false},
        {pin: 'gp5', mode: 'pushpull', high: true}
    ]);
    assert.ok(reads.length >= 2, 'both driven I2C pads must use the actual latch');
});

for (const [kind, terminal] of [['keypad_4x4', 'r1'], ['74hc165', 'q7'], ['mcp3008', 'dout']]) {
    test(`Pico 2 ${kind} feedback follows direction changes while the pad remains low`, async () => {
        const data = {
            parts: [{id: 'pico', kind: 'pi_pico'}, {id: 'peripheral', kind}],
            nets: [net('signal', ['pico', 'gp4'], ['peripheral', terminal])]
        };
        const history = [], reads = [], injected = [];
        const halfMicrosecond = Math.floor(LABWIRED_CATALOG.rp2350.clockHz / 2_000_000);
        let now = 0, at = 0n, refs;
        const output = () => now === halfMicrosecond;
        const sim = {
            get_pc: () => 0x10000008,
            watch_logic_signals(selected) { refs = selected; return selected.map(() => ({value: false})); },
            sample_logic_signals: selected => selected.map(() => ({value: false})),
            get_peripheral_snapshot: () => ({}),
            pin_routing: selected => selected.map(() => ({mode: output() ? 'output' : 'input'})),
            set_board_io_input(pin, high) { injected.push({pin, high, now}); },
            step_batch(cycles) { now += cycles; return cycles; },
            read_logic_edges: () => ({nowCycle: now, cursor: now, edges: []}),
            read_memory(address, width) {
                reads.push([address, width]);
                assert.equal(address, 0xd0000030);
                assert.equal(width, 4);
                return Uint8Array.of(output() ? 1 << 4 : 0, 0, 0, 0);
            }
        };
        const board = {
            ...data, getNets: () => data.nets, advanceTo(time) { at = time; }, readPin: () => 0,
            setPin(pin, mode, high) { history.push({pin, mode, high, at}); }
        };
        const {target, adapter, refusals} = await createDebugTarget('labwired', {
            wasm: {WasmSimulator: {new_from_config: () => sim}}, board, firmware: elf, chipKind: 'pico2'
        });
        assert.deepEqual(refusals, []);
        assert.equal(adapter.maxBatchCycles, halfMicrosecond);
        assert.deepEqual(refs.map(({peripheral, pin}) => [peripheral, pin]), [['sio', 4]]);
        target.run();
        target.runFor(1000);
        assert.deepEqual(history, [
            {pin: 'gp4', mode: 'input', high: false, at: 0n},
            {pin: 'gp4', mode: 'pushpull', high: false, at: 500n},
            {pin: 'gp4', mode: 'input', high: false, at: 1000n}
        ]);
        assert.ok(reads.length >= 2, 'each bounded slice observes SIO direction');
        assert.ok(!injected.some(sample => sample.now === halfMicrosecond), 'the driven pad cannot receive an input');
        assert.ok(injected.some(sample => sample.now === halfMicrosecond * 2 && !sample.high),
            'the released pad receives the held-low device response');
    });
}
