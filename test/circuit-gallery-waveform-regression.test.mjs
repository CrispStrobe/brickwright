// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';
import {checkWaveformLesson} from '../scripts/lib/circuit-waveform-lessons.mjs';
import {loadCircuitModel} from '../scripts/lib/polarity-oracle.mjs';
import {importPackageSource} from './helpers/package-source.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const examples = new URL('../overlay/scratch-gui/examples/', import.meta.url);
const index = JSON.parse(readFileSync(new URL('index.json', examples)));
const {Circuit} = await loadCircuitModel(root);

function loadLesson(id) {
    const file = index.find(item => item.id === id)?.files.circuit;
    assert.ok(file, `${id} is available in the gallery`);
    const circuit = Circuit.fromJSON(JSON.parse(readFileSync(new URL(file, examples))));
    assert.equal(circuit.netlistError, null);
    return circuit;
}

function runLesson(id) {
    const circuit = loadLesson(id);
    circuit.setPower(true);
    const startup = circuit.advanceToLive(circuit.board.getTime() + 1_000_000n, {maxSteps: 128});
    assert.equal(startup.completed, true);
    return checkWaveformLesson({id}, circuit);
}

for (const [id, label, checkCount] of [
    ['lab-am-detector', 'recovers the 500 Hz tone', 1],
    ['lab-dawn-radio', 'starts, stops and retriggers reception with light', 4],
    ['lab-555-morse-touch', 'responds to KEY and touch, then stops and retriggers', 6],
    ['lab-nand-pips', 'silences each pip and supports continuous tone', 3],
    ['lab-meissner-comparator-quench', 'bursts, sustains or quenches as the controls change', 3],
    ['lab-beats', 'flashes both source frequencies and their coincidence', 2],
    ['lab-charge-pump', 'raises the reservoir under load and responds to heavy load', 2],
    ['lab-hartley-oscillator', 'sustains the collector swing', 1],
    ['lab-cb-button', 'responds to the base circuit input and its pushbutton', 2],
    ['lab-hum-counter', 'counts the near field, clears on reset and stops for a distant probe', 3],
    ['lab-meissner-am', 'produces the tank carrier', 1],
    ['lab-lc-oscillator', 'runs at its tank frequency with transistor gain', 2],
    ['lab-rf-remote', 'lights the receiver only while the transmitter is keyed', 1]
]) {
    test(`${id} ${label}`, () => {
        const result = runLesson(id);
        assert.equal(result?.checks?.length, checkCount);
        for (const check of result.checks) assert.equal(check.ok, true, `${check.check}: ${JSON.stringify(check.observed)}`);
        assert.equal(result.status, 'pass', result.reason);
    });
}

test('the original Meissner keeps its steady and reversed modes and reports a large-bypass solver failure', () => {
    const {status, reason, checks} = runLesson('lab-meissner-squegg');
    assert.equal(checks[0].ok, true, JSON.stringify(checks[0].observed));
    assert.equal(checks[1].ok, true, JSON.stringify(checks[1].observed));
    if (status === 'incomplete') {
        assert.match(reason, /RF solver could not complete the large-bypass mode/);
        assert.equal(checks.length, 2);
    } else {
        assert.equal(status, 'pass', JSON.stringify(checks));
        assert.equal(checks.length, 3);
        assert.equal(checks[2].ok, true);
    }
});

test('the Meissner gallery circuit restarts after correcting its bypass switch', async () => {
    const {armBoardForRun, createDesignerLiveClock} = await importPackageSource('bw-circuit-ui/model/simulation.js');
    const circuit = loadLesson('lab-meissner-squegg');
    const {board} = circuit;
    const bypass = 'slide_switch_20';
    const quantum = 40_000n;
    circuit.setControl(bypass, 0);
    circuit.setPower(true);

    // Reproduce the live failure where present. A future solver repair may
    // complete this window, in which case the same switch and reset must work.
    let failed = false;
    for (let time = quantum; time <= 400_000n; time += quantum) {
        try {
            assert.ok(circuit.advanceToLive(time, {maxSteps: 128}).completed);
        } catch (error) {
            assert.equal(error.code, 'SOLVE_FAILED_MEASUREMENT');
            failed = true;
            break;
        }
    }

    let pending = null;
    const errors = [];
    const clock = createDesignerLiveClock({
        getTime: () => board.getTime(),
        advanceToLive: (target, options) => circuit.advanceToLive(target, options),
        limitTarget: (now, target) => {
            const next = ((now / quantum) + 1n) * quantum;
            return next < target ? next : target;
        },
        isPaused: () => false,
        schedule: callback => {
            assert.equal(pending, null, 'the clock has one pending tick');
            pending = callback;
            return 0;
        },
        cancel: () => { pending = null; },
        onError: error => errors.push(error)
    });
    const tick = () => {
        assert.ok(pending, 'the clock has a tick to run');
        const callback = pending;
        pending = null;
        callback();
    };

    try {
        clock.start();
        if (failed) {
            tick();
            assert.equal(errors.length, 1);
            assert.equal(errors[0].code, 'SOLVE_FAILED_MEASUREMENT');
            assert.equal(pending, null);
        }

        circuit.setControl(bypass, 1);
        armBoardForRun({board, parts: circuit.parts, wires: circuit.wires, setPin() {}});
        assert.equal(board.getTime(), 0n);
        if (failed) assert.equal(clock.restartAfterError(), true);
        else clock.wake();
        const end = 2_500_000n;
        for (let i = 0; i < 1000 && board.getTime() < end; i++) tick();
        assert.ok(board.getTime() >= end);
        assert.equal(errors.length, failed ? 1 : 0, 'the new run completes without a clock error');
        assert.equal(board.transientAnalysisStatus().failure, null);
        assert.equal(board.radioFailure(), null);
        const tank = board.nets.find(net => net.terminals.some(pin => pin.part === 'tuning_cap_5' && pin.terminal === 'b'));
        assert.ok(tank, 'the receiver test has a physical transmitter tank');
        const peak = Math.max(0, ...board._radio.bandAmplitudes(tank.id).map(band => band.volts));
        assert.ok(Math.abs(peak - 8.54) < 0.1, `steady tank swing was ${peak} V`);
        assert.equal(board.buzzerTone('earphone_19').on, false);
    } finally {
        clock.stop();
    }
});
