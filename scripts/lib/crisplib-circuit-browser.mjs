// SPDX-License-Identifier: BSD-3-Clause
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {resolvePortableGpioController} from 'bw-board/portable-gpio.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {compileCircuitProgram} from '../../overlay/scratch-gui/src/lib/bw-lang/compile-circuit-program.js';
import {runAckCircuit} from '../../overlay/scratch-gui/src/lib/bw-lang/ack-circuit.js';
import {createCrispBasicRunner} from '../../overlay/scratch-gui/src/lib/crispbasic-runner.js';
import {circuitBudgetSource, emCircuitBenchSource, crispBasicBenchSource, peripheralFixtures}
    from '../../overlay/scratch-gui/src/lib/code-example-crisplib-bench.js';
import {remapCrispLibArguments, reseatCrispLibCircuit}
    from '../../overlay/scratch-gui/src/lib/code-example-crisplib-board.js';

registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

async function fixture(bench, target = 'arduino-uno') {
    const response = await fetch(`static/code-examples/${peripheralFixtures[bench]}`);
    if (!response.ok) throw new Error(`Fixture HTTP ${response.status}`);
    const data = await response.json();
    const model = Circuit.fromJSON(reseatCrispLibCircuit(data, bench, target));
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

export async function runBench(language, bench, verify = true, source, target = 'arduino-uno', expectedController) {
    const {board, runtime} = await fixture(bench, target);
    const mapping = resolvePortableGpioController(board);
    const terminal = pin => mapping.pinMap.find(entry =>
        entry.pin === remapCrispLibArguments(target, 1, [pin])[0])?.terminal;
    const led = [], edges = [], contact = [];
    const isI2cBatch = ['ds3231', 'mcp4725', 'at24c02', 'as5600', 'bmp280'].includes(bench);
    let device, firstOledByte;
    const dacReadings = [], adcCodes = [], rtcTimes = [];
    let adcVoltages;
    let eeprom, matrix, displayTest = false, sampledAdc = false;
    let busActive = false, previousSda = 1, repeatedStarts = 0;
    const netOf = (part, terminal) => board.nets.find(net =>
        net.terminals.some(pin => pin.part === part && pin.terminal === terminal))?.id;
    const dacOutput = netOf('dac', 'out');
    const adcNets = bench === 'mcp3008' ? ['ch0', 'ch1', 'ch2', 'ch3', 'vref'].map(pin => netOf('adc', pin)) : [];
    let maxVelocity = 0, minVelocity = 0, expander, display, expelledLed = 0;
    let enable = false, safeDirection = true, braked = false;
    const motorLevels = {[terminal(4)]: false, [terminal(5)]: false};
    if (bench === 'pcf8574') board.setControl('expButton', 1);
    board.onChange(event => {
        if (event.type === 'pin' && event.detail.mode === 'pushpull') {
            const pin = event.detail.pin.toLowerCase();
            const high = Boolean(event.detail.driveHigh);
            if (pin === terminal(bench === 'servo' ? 9 : 13) && edges.at(-1)?.[1] !== high) edges.push([Number(board.getTime()) / 1e6, high]);
            if (Object.hasOwn(motorLevels, pin) && motorLevels[pin] !== high) {
                safeDirection &&= !enable;
                motorLevels[pin] = high;
            }
            if (pin === terminal(9)) {
                enable = high;
                if (enable && !motorLevels[terminal(4)] && !motorLevels[terminal(5)]) braked = true;
            }
        }
        if (event.type !== 'time') return;
        const time = board.getTime();
        if (bench === 'gpio') {
            if (time === 5000000n) board.setControl('button', 1);
            const level = board.readPin(terminal(2));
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
        if (isI2cBatch) {
            const scl = board.readPin(`uno.${terminal(19)}`), sda = board.readPin(`uno.${terminal(18)}`);
            if (scl && previousSda !== sda) {
                if (!sda) {
                    repeatedStarts += Number(busActive);
                    busActive = true;
                } else busActive = false;
            }
            previousSda = sda;
        }
        if (bench === 'ds3231' && (time < 50000000n || time >= 1000000000n)) {
            const {year, month, date, hour, min, sec, osf} = board.getDeviceState('rtc');
            const fields = [year, month, date, hour, min, sec, osf];
            if (String(fields) !== String(rtcTimes.at(-1))) rtcTimes.push(fields);
        }
        if (bench === 'mcp4725') {
            const code = board.getDeviceState('dac').dacCode;
            if (code !== dacReadings.at(-1)?.[0]) dacReadings.push([code, board.nodeVoltage(dacOutput)]);
        }
        if (bench === 'at24c02') {
            const memory = board.getDeviceState('eeprom').mem;
            eeprom = [memory[7], memory[8], memory[255], board.getDeviceState('protected').mem[8]];
        }
        if (bench === 'max7219') {
            const {digits, intensity, scanLimit, decodeMode, shutdown, displayTest: testing} = board.getDeviceState('matrix');
            displayTest ||= testing;
            matrix = {digits: [...digits], intensity, scanLimit, decodeMode, shutdown, displayTest: testing};
        }
        if (bench === 'mcp3008') {
            const state = board.getDeviceState('adc');
            if (!state._haveCfg) sampledAdc = false;
            if (state._haveCfg && state._pos >= 2 && !sampledAdc) {
                adcVoltages ||= adcNets.map(id => board.nodeVoltage(id));
                adcCodes.push(state._result);
                sampledAdc = true;
            }
        }
        if (bench === 'bh1750') {
            const state = board.getDeviceState('light');
            device = {mode: state._mode, lux: state.lux, addrHigh: state._addrHigh};
        }
        if (bench === 'as5600') {
            const state = board.getDeviceState('angle');
            device = {angle: state.angle, magnitude: state.magnitude};
        }
        if (bench === 'bmp280') {
            const state = board.getDeviceState('bmp');
            device = {mode: state.regs[0xf4], temperature: state.temperature, pressure: state.pressure};
        }
        if (bench === 'ssd1306') {
            const state = board.getDeviceState('oled');
            firstOledByte = state.fb[0];
            device = {on: state.displayOn, mode: state.addrMode, pump: state.chargePump,
                bytes: Array.from(state.fb.slice(380, 384)), final: state.fb[1023]};
        }
        if (bench === 'servo') {
            const state = board.getDeviceState('servo');
            device = {target: state.targetAngle, actual: state.actualAngle, signal: state.signal};
        }
        const lcd = board.getDeviceState('lcd');
        if (lcd) display = {row1: String.fromCharCode(...lcd.ddram.slice(0, 5)),
            row2: String.fromCharCode(...lcd.ddram.slice(42, 44)), on: lcd.displayOn};
    });
    const visibleLed = [];
    // The Designer's LED reader is sampled at the canvas' 100 ms cadence.
    const presentationTimer = !verify && bench === 'pwm' ? setInterval(() => {
        const on = board.ledBrightness('led') > 0.01;
        if (visibleLed.at(-1) !== on) visibleLed.push(on);
    }, 100) : undefined;
    let text, status;
    try {
        if (language === 'crispbasic') {
            const runner = createCrispBasicRunner({circuit: {runtime, expectedController}});
            try {
                const result = await runner.run(source ?? crispBasicBenchSource(bench, verify, false, target));
                status = result.status;
                text = result.error ? JSON.stringify(result.error) : result.text;
            } finally { await runner.dispose(); }
        } else {
            const image = await compileCircuitProgram(language, source ?? emCircuitBenchSource(language, bench, verify, false, target));
            const result = await runAckCircuit('em44', image, {runtime});
            status = result.status;
            text = new TextDecoder().decode(result.bytes);
        }
    } finally {
        clearInterval(presentationTimer);
    }
    return {status, text, led, visibleLed, edges, contact, maxVelocity, minVelocity, expander, display, expelledLed, safeDirection, braked,
        repeatedStarts, rtcTimes, dacReadings, eeprom, matrix, displayTest, adcCodes, adcVoltages, device, firstOledByte,
        elapsedMs: Number(board.getTime()) / 1e6, powered: board.powered,
        released: board.getPinStates().every(pin => pin.mode === 'input')};
}

export async function stopBench(language, bench, target = 'arduino-uno') {
    const {board, runtime} = await fixture(bench, target);
    const signal = new AbortController();
    const reason = new DOMException('Stopped', 'AbortError');
    const deadline = bench === 'pwm' ? 2000000n : bench === 'servo' ? 1000000n : 150000n;
    const stop = event => {
        if (event.type === 'time' && board.getTime() >= deadline) signal.abort(reason);
    };
    board.onChange(stop);
    let status;
    if (language === 'crispbasic') {
        const runner = createCrispBasicRunner({circuit: {runtime}});
        try { ({status} = await runner.run(crispBasicBenchSource(bench, false, true, target), {signal: signal.signal})); }
        finally { await runner.dispose(); }
    } else {
        const image = await compileCircuitProgram(language, emCircuitBenchSource(language, bench, false, true, target));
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
    const image = await compileCircuitProgram('ack-basic', circuitBudgetSource);
    let message;
    try { await runAckCircuit('em44', image, {runtime}); }
    catch (error) { message = error.message; }
    return {message, elapsedMs: Number(board.getTime()) / 1e6, powered: board.powered,
        released: board.getPinStates().every(pin => pin.mode === 'input')};
}
