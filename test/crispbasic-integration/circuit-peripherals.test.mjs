// The shipped Code lessons run on real saved circuits and the packaged interpreter.
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {BoardImpl} from 'bw-board/board.js';
import {getDevice} from 'bw-board/devices.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {createCrispBasicRunner} from '../../overlay/scratch-gui/src/lib/crispbasic-runner.js';
import examples from '../../overlay/scratch-gui/src/lib/code-example-stage.js';
import {CRISPBASIC_DESTINATION, packageCrispBasic} from '../../scripts/package-crispbasic.mjs';
import {pathToFileURL} from 'node:url';

registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

const catalogFile = new URL('../../overlay/scratch-gui/examples/index.json', import.meta.url);
const gallery = JSON.parse(readFileSync(catalogFile, 'utf8'));
const ms = 1000000n;

function openLesson (t, id) {
    const lesson = examples.find(item => item.id === id);
    assert.ok(lesson?.connectCircuit);
    const circuitFile = gallery.find(item => item.id === lesson.circuitId)?.files.circuit;
    assert.ok(circuitFile);
    const circuitModel = Circuit.fromJSON(JSON.parse(readFileSync(new URL(circuitFile, catalogFile), 'utf8')));
    assert.equal(circuitModel.netlistError, null);
    const board = circuitModel.board;
    board.setPower(false);
    const runtime = Object.assign(new EventEmitter(), {circuitModel, circuitBoard: board, threads: []});
    const eventTarget = new EventTarget();
    eventTarget.addEventListener('bw-circuit-clock-owner', event => event.detail.ready?.());
    const runner = createCrispBasicRunner({
        assetBaseURL: pathToFileURL(CRISPBASIC_DESTINATION + '/').href,
        circuit: {runtime, eventTarget}
    });
    t.after(() => runner.dispose());

    return {board, runner, source: lesson.source, async run (source = lesson.source, status = 'completed') {
        const result = await runner.run(source);
        assert.equal(result.status, status, () => JSON.stringify(result.error ?? {status: result.status}));
        assert.equal(runtime.bwCrispBasicSimulation, undefined);
        assert.equal(board.powered, false);
        assert.ok(board.getPinStates().every(pin => pin.mode === 'input'));
        return result;
    }};
}

test.before(() => packageCrispBasic({check: true}));

test('the Pico lesson ignores contact bounce and drives the wired LED after three samples', async t => {
    const lesson = openLesson(t, 'basic-pico-crispbasic-debounced-button-led');
    const {board} = lesson;
    const contacts = new Map([[10n, 1], [20n, 0], [30n, 1], [70n, 0]]);
    const transitions = [];
    const ledCurrent = new Map();
    let last = false;
    board.onChange(event => {
        if (event.type === 'time') {
            const value = contacts.get(board.getTime() / ms);
            if (board.getTime() % ms === 0n && value !== undefined) board.setControl('btn1', value);
            if (board.getTime() === 51n * ms || board.getTime() === 91n * ms) {
                ledCurrent.set(board.getTime() / ms, -board.branchCurrent('led1', 'anode'));
            }
        }
        if (event.type === 'pin' && event.detail.pin.toLowerCase() === 'gp15' &&
            event.detail.mode === 'pushpull' && event.detail.driveHigh !== last) {
            last = event.detail.driveHigh;
            transitions.push({time: board.getTime() / ms, high: last});
        }
    });
    await lesson.run();
    assert.deepEqual(transitions, [{time: 50n, high: true}, {time: 90n, high: false}]);
    assert.ok(ledCurrent.get(51n) > 0.001);
    assert.ok(Math.abs(ledCurrent.get(91n)) < 0.00001);
});

test('the Uno lesson drives both motor directions and disables the bridge during direction changes', async t => {
    const lesson = openLesson(t, 'basic-arduino-uno-crispbasic-dc-motor-modes');
    const {board} = lesson;
    const pinWrites = [];
    const snapshots = new Map();
    const sampleTimes = new Set([100n, 350n, 650n, 750n]);
    board.onChange(event => {
        const time = board.getTime() / ms;
        if (event.type === 'pin' && event.detail.mode === 'pushpull') {
            pinWrites.push([time, event.detail.pin, Number(event.detail.driveHigh)]);
        }
        if (event.type !== 'time' || board.getTime() % ms !== 0n || !sampleTimes.has(time)) return;
        const {drives} = board.getDeviceState('U_motorBridge');
        snapshots.set(time, {a: drives.out1?.vTh, b: drives.out2?.vTh,
            velocity: board.getDeviceState('MOTOR_zoetrope').velocity});
    });
    const result = await lesson.run();
    assert.equal(result.text, 'Forward\r\nCoast\r\nReverse\r\nBrake\r\n');
    const [forward, coast, reverse, brake] = [...snapshots.values()];
    assert.equal(snapshots.size, 4);
    assert.ok(forward.a > forward.b && forward.velocity > 0);
    assert.equal(coast.a, undefined);
    assert.equal(coast.b, undefined);
    assert.ok(reverse.a < reverse.b && reverse.velocity < 0, JSON.stringify(reverse));
    assert.equal(brake.a, brake.b);
    assert.ok(Number.isFinite(brake.a));
    assert.ok(Math.abs(brake.velocity) < Math.abs(reverse.velocity));
    assert.deepEqual(pinWrites.filter(([time]) => time === 400n).map(([, pin, value]) => [pin, value]),
        [['d9', 0], ['d4', 0], ['d5', 1], ['d9', 1]]);
    assert.equal(board.getDeviceState('U_motorBridge').drives.out1, null);
});

const motorPwmId = 'basic-arduino-uno-crispbasic-dc-motor-pwm';

function capturePwm (board, finalPeriodStart) {
    const edges = [];
    let high = false;
    const velocities = [];
    board.onChange(event => {
        if (event.type === 'pin' && event.detail.pin === 'd9' && event.detail.mode === 'pushpull' &&
            event.detail.driveHigh !== high) {
            high = event.detail.driveHigh;
            edges.push([board.getTime(), high]);
        }
        if (event.type === 'time' && finalPeriodStart !== undefined) {
            const time = board.getTime();
            if (time % ms === 0n && time >= finalPeriodStart && time < finalPeriodStart + 20n * ms) {
                velocities.push(board.getDeviceState('MOTOR_zoetrope').velocity);
            }
        }
    });
    return {edges, velocities};
}

test('software PWM drives exact enable intervals and changes motor speed', async t => {
    const lesson = openLesson(t, motorPwmId);
    const trace = capturePwm(lesson.board, 300n * ms);
    const lowOnly = openLesson(t, motorPwmId);
    const lowTrace = capturePwm(lowOnly.board, 300n * ms);

    const result = await lesson.run();
    await lowOnly.run(lowOnly.source.replace('PROCclpwm(9, 75, 20, 8)', 'PROCclpwm(9, 25, 20, 8)'));
    assert.equal(result.text, '25% duty\r\n75% duty\r\n');
    const expected = [];
    for (let cycle = 0n; cycle < 16n; cycle++) {
        const rise = cycle * 20n;
        expected.push([rise * ms, true], [(rise + (cycle < 8n ? 5n : 15n)) * ms, false]);
    }
    assert.deepEqual(trace.edges, expected);
    const average = values => {
        assert.equal(values.length, 20);
        return values.reduce((total, value) => total + value, 0) / values.length;
    };
    const lowSpeed = average(lowTrace.velocities);
    const highSpeed = average(trace.velocities);
    assert.ok(lowSpeed > 0 && highSpeed > lowSpeed,
        `Expected a faster motor at 75% than 25%, got ${highSpeed} and ${lowSpeed} rad/s`);
    assert.equal(lesson.board.getDeviceState('U_motorBridge').drives.out1, null);
});

test('zero and full duty hold steady levels for whole periods', async t => {
    const lesson = openLesson(t, motorPwmId);
    const trace = capturePwm(lesson.board);
    await lesson.run(lesson.source
        .replace('PROCclpwm(9, 25, 20, 8)', 'PROCclpwm(9, 0, 20, 2)')
        .replace('PROCclpwm(9, 75, 20, 8)', 'PROCclpwm(9, 100, 20, 2)'));
    assert.equal(lesson.board.getTime(), 80n * ms);
    assert.deepEqual(trace.edges, [[40n * ms, true], [80n * ms, false]]);
});

test('an invalid PWM request stops before raising enable', async t => {
    const lesson = openLesson(t, motorPwmId);
    const trace = capturePwm(lesson.board);
    const result = await lesson.run(lesson.source.replace('PROCclpwm(9, 25, 20, 8)',
        'PROCclpwm(9, 101, 20, 8)'), 'error');
    assert.match(result.error.message, /Invalid PWM period or duty/);
    assert.deepEqual(trace.edges, []);
    assert.equal(lesson.board.getTime(), 0n);
});

test('Stop during a PWM high interval releases the bridge and abandons the train', async t => {
    const lesson = openLesson(t, motorPwmId);
    const trace = capturePwm(lesson.board);
    lesson.board.onChange(event => {
        if (event.type === 'time' && lesson.board.getTime() === ms) lesson.runner.cancel();
    });
    await lesson.run(lesson.source, 'cancelled');
    assert.ok(lesson.board.getTime() >= ms && lesson.board.getTime() <= 5n * ms);
    assert.deepEqual(trace.edges, [[0n, true]]);
    assert.equal(lesson.board.getDeviceState('U_motorBridge').drives.out1, null);
});
