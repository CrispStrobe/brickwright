// SPDX-License-Identifier: BSD-3-Clause
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {compileCircuitProgram} from '../../overlay/scratch-gui/src/lib/bw-lang/compile-circuit-program.js';
import {runAckCircuit} from '../../overlay/scratch-gui/src/lib/bw-lang/ack-circuit.js';
import {createCrispBasicRunner} from '../../overlay/scratch-gui/src/lib/crispbasic-runner.js';
import {emCircuitBenchSource, crispBasicBenchSource, peripheralFixtures}
    from '../../overlay/scratch-gui/src/lib/code-example-crisplib-bench.js';

registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

async function fixture(bench, {noPullups = false} = {}) {
    const response = await fetch(`static/code-examples/${peripheralFixtures[bench]}`);
    if (!response.ok) throw new Error(`Fixture HTTP ${response.status}`);
    const data = await response.json();
    if (noPullups) {
        const pullup = id => id === 'sclR' || id === 'sdaR';
        data.parts = data.parts.filter(part => !pullup(part.id));
        data.wires = data.wires.filter(wire => !pullup(wire.from.part) && !pullup(wire.to.part));
    }
    const model = Circuit.fromJSON(data);
    if (model.netlistError) throw new Error(String(model.netlistError));
    const board = model.board;
    board.setPower(false);
    const events = new EventTarget();
    return {board, runtime: {
        circuitModel: model, circuitBoard: board, threads: [],
        on: (name, listener) => events.addEventListener(name, listener),
        off: (name, listener) => events.removeEventListener(name, listener)
    }};
}

export async function runBench(language, bench) {
    const {board, runtime} = await fixture(bench, {noPullups: bench === 'bus-held'});
    const led = [], edges = [], contact = [];
    let maxVelocity = 0, minVelocity = 0, expander, display, expelledLed = 0;
    let enable = false, safeDirection = true, braked = false;
    const motorLevels = {d4: false, d5: false};
    if (bench === 'pcf8574') board.setControl('expButton', 1);
    board.onChange(event => {
        if (event.type === 'pin' && event.detail.mode === 'pushpull') {
            const pin = event.detail.pin.toLowerCase();
            const high = Boolean(event.detail.driveHigh);
            if (pin === 'd13' && edges.at(-1)?.[1] !== high) edges.push([Number(board.getTime()) / 1e6, high]);
            if (Object.hasOwn(motorLevels, pin) && motorLevels[pin] !== high) {
                safeDirection &&= !enable;
                motorLevels[pin] = high;
            }
            if (pin === 'd9') {
                enable = high;
                if (enable && !motorLevels.d4 && !motorLevels.d5) braked = true;
            }
        }
        if (event.type !== 'time') return;
        const time = board.getTime();
        if (bench === 'gpio') {
            if (time === 5000000n) board.setControl('button', 1);
            const level = board.readPin('d2');
            if (contact.at(-1) !== level) contact.push(level);
        }
        if (bench === 'gpio' && time === 1000000n || bench === 'pwm' && [3000000n, 7000000n, 70000000n, 90000000n].includes(time)) {
            led.push(-board.branchCurrent('led', 'anode'));
        }
        const velocity = board.getDeviceState('motor')?.velocity ?? 0;
        maxVelocity = Math.max(velocity, maxVelocity);
        minVelocity = Math.min(velocity, minVelocity);
        expander = board.getDeviceState('expander')?.outputReg;
        if (bench === 'pcf8574' && expander === 0xfb) {
            expelledLed = Math.max(expelledLed, -board.branchCurrent('expLed', 'anode'));
        }
        const lcd = board.getDeviceState('lcd');
        if (lcd) display = {row1: String.fromCharCode(...lcd.ddram.slice(0, 5)),
            row2: String.fromCharCode(...lcd.ddram.slice(42, 44)), on: lcd.displayOn};
    });
    let text, status;
    if (language === 'crispbasic') {
        const runner = createCrispBasicRunner({circuit: {runtime}});
        try {
            const result = await runner.run(crispBasicBenchSource(bench, true));
            status = result.status;
            text = result.error?.message || result.text;
        } finally { await runner.dispose(); }
    } else {
        const image = await compileCircuitProgram(language, emCircuitBenchSource(language, bench, true));
        const result = await runAckCircuit('em44', image, {runtime});
        status = result.status;
        text = new TextDecoder().decode(result.bytes);
    }
    return {status, text, led, edges, contact, maxVelocity, minVelocity, expander, display, expelledLed, safeDirection, braked,
        elapsedMs: Number(board.getTime()) / 1e6, powered: board.powered,
        released: board.getPinStates().every(pin => pin.mode === 'input')};
}

export async function stopBench(language, bench) {
    const {board, runtime} = await fixture(bench);
    const signal = new AbortController();
    const reason = new DOMException('Stopped', 'AbortError');
    const deadline = bench === 'pwm' ? 2000000n : 150000n;
    const stop = event => {
        if (event.type === 'time' && board.getTime() >= deadline) signal.abort(reason);
    };
    board.onChange(stop);
    let status;
    if (language === 'crispbasic') {
        const runner = createCrispBasicRunner({circuit: {runtime}});
        try { ({status} = await runner.run(crispBasicBenchSource(bench, true), {signal: signal.signal})); }
        finally { await runner.dispose(); }
    } else {
        const image = await compileCircuitProgram(language, emCircuitBenchSource(language, bench, true));
        try { await runAckCircuit('em44', image, {runtime, signal: signal.signal}); }
        catch (error) {
            if (error !== reason) throw error;
            status = 'cancelled';
        }
    }
    const elapsedMs = Number(board.getTime()) / 1e6;
    await new Promise(resolve => setTimeout(resolve, 20));
    return {status, elapsedMs, stopped: Number(board.getTime()) / 1e6 === elapsedMs, powered: board.powered,
        released: board.getPinStates().every(pin => pin.mode === 'input')};
}

export async function exhaustAckBudget() {
    const {board, runtime} = await fixture('gpio');
    const image = await compileCircuitProgram('ack-basic', '10 GOTO 10\n');
    let message;
    try { await runAckCircuit('em44', image, {runtime}); }
    catch (error) { message = error.message; }
    return {message, elapsedMs: Number(board.getTime()) / 1e6, powered: board.powered,
        released: board.getPinStates().every(pin => pin.mode === 'input')};
}
