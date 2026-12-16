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

async function makeCircuit (file = 'circuit.json') {
    const {Circuit} = await loadCircuitModel(REPO);
    const circuit = Circuit.fromJSON(JSON.parse(await readFile(new URL(file, example), 'utf8')));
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

test('RF24 network Blocks round-trip and exchange queued packets on each bench', async t => {
    const creator = new SB3Creator();
    creator.parse(await readFile(new URL('network.bw', example), 'utf8'));
    const rebuilt = new SB3Creator();
    rebuilt.parse(creator.decompile());
    assert.deepEqual(rf24Opcodes(rebuilt), [
        'rf24_abortQueue', 'rf24_ackPacket', 'rf24_configureNetwork', 'rf24_destination',
        'rf24_motor', 'rf24_openPipe', 'rf24_queue', 'rf24_queueReply', 'rf24_receivePacket',
        'rf24_receivedPipe', 'rf24_startQueue', 'rf24_txStatus'
    ]);
    assert.ok(rebuilt.project.extensions.includes('rf24'));

    for (const [file, enable] of [
        ['circuit.json', 'rf24rx.d4'],
        ['circuit.pico.json', 'rf24rx.gp4'],
        ['circuit.esp32.json', 'rf24rx.gpio25']
    ]) {
        await t.test(file, async () => {
            const circuit = await makeCircuit(file);
            const {board} = circuit;
            const run = await runCreatedProgram(rebuilt, {frames: 24, circuitBoard: board});
            try {
                assert.deepEqual(run.errors, []);
                const variables = Object.fromEntries(run.vm.runtime.targets.flatMap(
                    target => Object.values(target.variables).map(variable => [variable.name, variable.value])));
                assert.equal(variables.txStatus, 1);
                assert.equal(variables.reply, '2A2B2C');
                assert.equal(variables.firstPacket, '0E');
                assert.equal(variables.firstPipe, 2);
                assert.equal(variables.secondPacket, '0F01');
                assert.equal(variables.secondPipe, 2);
                settle(circuit);
                assert.equal(board.readPin(enable), 1);
                assert.ok(board.ledBrightness('forward') > 0.01);
            } finally {
                run.vm.stopAll();
            }
            settle(circuit);
            assert.equal(board.readPin(enable), 0);
            assert.ok(board.ledBrightness('forward') < 0.01);
        });
    }
});

test('RF24 queue retains three entries after MAX_RT and drains them in order after the peer joins', async () => {
    const {board} = await makeCircuit();
    const runtime = Object.assign(new EventEmitter(), {circuitBoard: board});
    const RF24 = loadExtensionClass(bundledExtensionIds().get('rf24'));
    const extension = new RF24(runtime);
    const configure = (ROLE, CHANNEL) => extension.configureNetwork({ROLE, CHANNEL, ADDRESS: '42334455'});
    const queue = PACKET => extension.queue({PACKET, ACK: 'with ack'});
    const status = () => {
        board.advanceTo(board.getTime() + 5_000_000n);
        return extension.txStatus();
    };
    try {
        configure('sender', 76);
        configure('receiver', 77);
        for (const packet of ['01', '0203', '04']) queue(packet);
        assert.throws(() => queue('05'), /slots are full/);
        assert.equal(extension.txStatus(), 0);
        assert.throws(() => extension.destination({ADDRESS: '55334455'}), /drain or abort/i);
        extension.startQueue();
        assert.equal(status(), -4);
        assert.throws(() => queue('05'), /slots are full/);
        assert.equal(extension.receivePacket(), '');

        configure('receiver', 76);
        extension.startQueue();
        assert.equal(status(), 1);
        assert.deepEqual([extension.receivePacket(), extension.receivePacket(), extension.receivePacket()], [
            '01', '0203', '04'
        ]);
        assert.equal(extension.receivedPipe(), 0);
        assert.equal(extension.receivePacket(), '');
        assert.equal(extension.receivedPipe(), -1);
        extension.openPipe({PIPE: 1, ADDRESS: '13334455'});
        assert.throws(() => extension.openPipe({PIPE: 2, ADDRESS: '42554455'}), /share the final address/);
        queue('05');
        extension.abortQueue();
        assert.equal(extension.txStatus(), 1);
    } finally {
        runtime.emit('PROJECT_STOP_ALL');
    }
});
