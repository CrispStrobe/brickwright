import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFile} from 'node:fs/promises';
import {loadCircuitModel} from '../scripts/lib/polarity-oracle.mjs';
import {REPO, SB3Creator, projectOpcodes, runCreatedProgram} from './helpers/bw-vm.mjs';
import {bundledExtensionIds, loadExtensionClass} from './helpers/bw-extensions.mjs';

const example = new URL('../overlay/scratch-gui/examples/rf24-arduino-motor/', import.meta.url);
const expectedOpcodes = ['rf24_configure', 'rf24_motor', 'rf24_receive', 'rf24_send'];
const rf24Opcodes = creator => [...projectOpcodes(creator.project)]
    .filter(opcode => opcode.startsWith('rf24_')).sort();

async function makeCircuit () {
    const {Circuit} = await loadCircuitModel(REPO);
    const circuit = Circuit.fromJSON(JSON.parse(await readFile(new URL('circuit.json', example), 'utf8')));
    assert.equal(circuit.netlistError || '', '');
    circuit.setPower(true);
    return circuit;
}

const settle = circuit => circuit.advanceTo(circuit.board.timeNs + 50_000_000n);

test('the RF24 gallery program round-trips and the real VM moves the simulated motor', async () => {
    const creator = new SB3Creator();
    creator.parse(await readFile(new URL('program.bw', example), 'utf8'));
    assert.deepEqual(rf24Opcodes(creator), expectedOpcodes);
    assert.ok(creator.project.extensions.includes('rf24'));
    const rebuilt = new SB3Creator();
    rebuilt.parse(creator.decompile());
    assert.deepEqual(rf24Opcodes(rebuilt), expectedOpcodes);

    const circuit = await makeCircuit();
    const board = circuit.board;
    const run = await runCreatedProgram(rebuilt, {frames: 2, circuitBoard: board});
    try {
        assert.deepEqual(run.errors, []);
        assert.ok(run.loadedExtensions.has('rf24'));
        settle(circuit);
        assert.ok(board.ledBrightness('forward') > 0.01);
        assert.equal(board.readPin('rf24rx.d4'), 1);
    } finally {
        run.vm.stopAll();
    }
    settle(circuit);
    assert.equal(board.readPin('rf24rx.d4'), 0);
    assert.ok(board.ledBrightness('forward') < 0.01);
});

test('RF24 SPI delivers FIFO data only on the active address and channel', async () => {
    const {board} = await makeCircuit();
    const runtime = Object.assign(new EventEmitter(), {circuitBoard: board});
    const RF24 = loadExtensionClass(bundledExtensionIds().get('rf24'));
    const extension = new RF24(runtime);
    const address = '1122334455';
    const configure = (ROLE, CHANNEL, ADDRESS = address) => extension.configure({ROLE, CHANNEL, ADDRESS});
    const send = BYTE => extension.send({BYTE});
    try {
        configure('sender', 76);
        configure('receiver', 76);
        assert.equal(extension.receive(), -1);
        send(0);
        send(255);
        assert.equal(extension.receive(), 0);
        assert.equal(extension.receive(), 255);
        assert.equal(extension.receive(), -1);

        configure('receiver', 77);
        send(14);
        assert.equal(extension.receive(), -1);
        configure('receiver', 76, '1122334488');
        send(14);
        assert.equal(extension.receive(), -1);
        configure('receiver', 76);
        send(7);
        assert.equal(extension.receive(), 7);
        assert.equal(extension.receive(), -1);
    } finally {
        runtime.emit('PROJECT_STOP_ALL');
    }
});
