// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {BoardImpl, createDebugSession, createDebugTarget} from 'bw-board';
import {loadCircuitModel} from '../scripts/lib/polarity-oracle.mjs';
import {hardwareCodeExamples} from '../overlay/scratch-gui/src/lib/code-example-hardware.js';
import {directCProfile} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const receipt = JSON.parse(readFileSync(new URL('./fixtures/stm32f030-c-starters.json', import.meta.url)));
const examples = hardwareCodeExamples.filter(example => example.machine === 'stm32f030' && example.language === 'c');
const hash = data => createHash('sha256').update(data).digest('hex');
const millis = value => value * 1_000_000;

const ledTests = {
    'tim3-blink': {duration: 1040, intervals: [250, 250, 250, 250]},
    'pulse-train': {duration: 940, highWidths: [120, 120, 120]},
    'morse-v': {duration: 990, highWidths: [100, 100, 100, 300]},
    'software-pwm': {duration: 530, highWidths: [...Array(25).fill(4), 16]},
    'tim14-blink': {duration: 850, intervals: [200, 200, 200]},
    'duty-ramp': {duration: 990, highWidths: [60, 120, 180, 240]}
};
const serialTests = {
    'serial-hello': 'Hello from STM32F030!\n',
    'serial-countdown': '5\n4\n3\n2\n1\n0\n',
    'serial-hex': 'AB 2A\n',
    'serial-echo': 'HIZ\n',
    'serial-xor': '2A\n'
};

test('The STM32F030 direct C profile has twelve distinct examples and eleven new compiler receipts', () => {
    assert.equal(examples.length, 12);
    assert.equal(new Set(examples.map(example => example.source)).size, 12);
    assert.deepEqual(Object.keys(receipt.images).sort(), [...Object.keys(ledTests), ...Object.keys(serialTests)].sort());
    assert.equal(directCProfile('stm32f030', true).target, receipt.target);
    assert.equal(directCProfile('stm32f030', true).format, receipt.format);
    for (const example of examples) {
        assert.deepEqual(example.routes, ['direct-c']);
        assert.equal(example.runProfile, 'bw-run-direct-c');
    }
});

const {Circuit} = await loadCircuitModel(root);

function assertIntervals (actual, expected) {
    assert.equal(actual.length, expected.length, JSON.stringify(actual));
    for (const [index, time] of actual.entries()) {
        assert.ok(Math.abs(time - expected[index]) < 0.1, JSON.stringify({actual, expected}));
    }
}

for (const [id, compiled] of Object.entries(receipt.images)) {
    test(`STM32F030 C executes ${id} on the pinned board engine`, async () => {
        const example = examples.find(item => item.id === `stm32f030-starter-${id}`);
        assert.equal(hash(example.source), compiled.sourceSha256);
        const program = Buffer.from(compiled.base64, 'base64');
        assert.equal(hash(program), compiled.firmwareSha256);

        const ledTest = ledTests[id];
        const circuit = ledTest && Circuit.fromJSON(JSON.parse(readFileSync(
            new URL(`../overlay/scratch-gui/static/code-examples/${example.circuitPath}`, import.meta.url))));
        const board = circuit ? circuit.board : new BoardImpl(3.3);
        if (circuit) {
            assert.equal(circuit.netlistError, null);
            assert.equal(circuit.getPart('LED_led1').seat.boardId, 'bb1');
            circuit.setPower(true);
        } else {
            board.setNetlist([], []);
            board.setPower(true);
        }

        const {target, adapter} = await createDebugTarget('stm32f0', {board, program, symbols: null});
        const edges = [];
        const setPin = board.setPin.bind(board);
        board.setPin = (pin, mode, high) => {
            const result = setPin(pin, mode, high);
            if (ledTest && pin === 'PA5' && mode === 'pushpull' && (edges.length ? high !== edges.at(-1).high : high)) {
                edges.push({high, time: Number(adapter.timeNs()) / millis(1), brightness: board.ledBrightnessNow('LED_led1')});
            }
            return result;
        };
        const received = [];
        adapter.onSerial(byte => received.push(byte));
        const session = createDebugSession(target, {onChange() {}});
        session.start();

        if (ledTest) {
            adapter.advanceNs(millis(ledTest.duration));
            assert.ok(edges.length > 0, 'PA5 produced no edges');
            for (const edge of edges) {
                if (edge.high) assert.ok(edge.brightness > 0.1, JSON.stringify(edge));
                else assert.equal(edge.brightness, 0);
            }
            if (ledTest.highWidths) {
                const widths = edges.filter(edge => !edge.high).map((edge, index) => edge.time - edges[index * 2].time);
                assertIntervals(widths, ledTest.highWidths);
                if (id === 'pulse-train') assert.equal(edges.at(-1).high, false);
            } else {
                assertIntervals(edges.slice(1).map((edge, index) => edge.time - edges[index].time), ledTest.intervals);
            }
        } else {
            adapter.advanceNs(millis(60));
            if (id === 'serial-echo') {
                assert.deepEqual(received, [], 'the program waits for terminal input');
                for (const key of Buffer.from('hiZ\r')) {
                    adapter.feedSerial(key);
                    adapter.advanceNs(millis(6));
                }
            }
            assert.equal(Buffer.from(received).toString('ascii'), serialTests[id]);
        }
    });
}
