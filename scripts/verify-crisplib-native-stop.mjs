#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createRequire, registerHooks} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {mkdir, mkdtemp, readFile, rm, symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, sep} from 'node:path';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {extractMachine} from 'bw-circuit-ui/model/machine-extract.js';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {clockFrames} from './lib/crisplib-i2c-trace.mjs';
import {octets, recordSpi} from './lib/crisplib-spi-trace.mjs';

const i2cMarkers = {
    pcf8574: [0x40, 251], ds3231: [0xd0, 0, 0x12], bh1750: [0xb8, 0x10],
    as5600: [0x6c, 0x0c], ssd1306: [0x78, 0x40, 165], bmp280: [0xee, 0xf7]
};
const [platform, part, language, firmwarePath] = process.argv.slice(2);
const i2cMarker = i2cMarkers[part];
const spi = part === 'mcp3008';
const servo = part === 'servo';
const avr = ['uno', 'nano'].includes(platform);
const stm32Kind = {stm32f030: 'stm32f0', stm32g030: 'stm32g0'}[platform];
const microbit = platform === 'microbit';
const stc89 = platform === 'stc89c52rc';
const via = platform === 'eater6502';
const z80 = platform === 'z80';
const prefix = via ? 'via' : avr ? 'avr' : stc89 ? 'stc89' : microbit ? 'microbit-v2' : platform === 'stm32f030' ? 'stm32' : platform;
assert.ok((avr || microbit || stc89 || via || z80 || stm32Kind || ['pico', 'pico2'].includes(platform)) && (i2cMarker || spi || servo) &&
    ['ack-basic', 'ack-pascal', 'crispbasic', 'cowgol', 'logo'].includes(language),
    'Usage: node scripts/verify-crisplib-native-stop.mjs uno|nano|pico|pico2|stm32f030|stm32g030|microbit|stc89c52rc|eater6502|z80 DEVICE LANGUAGE [FIRMWARE]');
const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
const catalog = JSON.parse(await readFile(new URL('index.json', root), 'utf8'));
const suffix = !avr && language === 'ack-pascal' ? 'pascal' : language;
const id = `crisplib-${prefix}-${part}-stop-${suffix}`;
const entry = catalog.find(row => row.id === id);
assert.ok(entry, id);
const device = avr ? `arduino-${platform}` : platform;
const file = avr ? entry.benches[device] : entry.files.circuit;
const data = JSON.parse(await readFile(new URL(file, root), 'utf8'));
const image = await readFile(firmwarePath || new URL(entry.files.rom, root));
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});
const {board, netlistError} = Circuit.fromJSON(data);
assert.equal(netlistError, null);

globalThis.window = new EventTarget();
const assets = new URL('../packages/scratch-gui/', import.meta.url);
globalThis.document = {baseURI: assets.href};
const fetch = globalThis.fetch;
globalThis.fetch = async (input, options) => {
    const wasm = new URL('static/labwired/labwired_wasm_bg.wasm', assets);
    return String(input) === wasm.href
        ? new Response(await readFile(wasm), {headers: {'Content-Type': 'application/wasm'}})
        : fetch(input, options);
};
let frame;
globalThis.requestAnimationFrame = callback => { frame = callback; return 1; };
globalThis.cancelAnimationFrame = () => { frame = undefined; };
const runtime = {stc: {device, pins: []}, circuitBoard: board, targets: [], emit() {}};
if (platform === 'pico') {
    // Match webpack's browser entry selection for xterm's headless terminal.
    const require = createRequire(import.meta.url);
    const xterm = pathToFileURL(require.resolve('@xterm/xterm')).href.replace(/\.js$/, '.mjs');
    registerHooks({resolve: (specifier, context, next) => next(
        specifier === '@xterm/xterm' ? xterm : specifier, context
    )});
}
const restartCircuitOnStart = entry.restartCircuitOnStart;
const targetKind = via || z80 ? platform :
    stm32Kind || (stc89 ? 'emulator' : avr ? 'avr8js' : platform === 'pico' ? 'rp2040js' : 'labwired');
let bootMedia;
if (via || z80) {
    const extractors = via ? await import('bw-board/m6502-extract.js') : await import('bw-board/z80-extract.js');
    const extracted = extractMachine(data, extractors);
    assert.ok(extracted.ok, extracted.reasons?.join(', '));
    bootMedia = {kind: targetKind, slot: via ? 'rom' : 'com', bytes: image, name: entry.files.rom,
        restartCircuitOnStart, machinePreset: entry.machinePreset,
        ...(via ? {
            wired6502Board: board,
            machineConfig6502: {regions: extracted.regions, chips: extracted.chips}
        } : {
            wiredZ80Board: board,
            machineConfigZ80: {regions: extracted.regions, ports: extracted.ports}
        })};
} else if (platform === 'pico') {
    bootMedia = {kind: targetKind, slot: 'flash', bytes: image, wiredRp2040Board: board, restartCircuitOnStart};
}
const runner = createDebugRunner({vm: {runtime}, targetKind, bootMedia});
if (!bootMedia) runner.setFirmware({
    name: entry.files.rom, ...(avr || stc89 ? {text: image.toString('utf8')} : {bytes: image}),
    device: avr ? 'atmega328p' : platform, wiredBoard: board, restartCircuitOnStart,
    ...(stc89 && {fCpu: 22_118_400})
});

const trace = [];
const pulses = [];
const wiring = {
    avr: {i2c: ['A5', 'A4'], spi: {clk: 'D13', din: 'D11', dout: 'D12', csb: 'D9'}, servo: 'D9'},
    rp2040: {i2c: ['GP5', 'GP4'], spi: {clk: 'GP18', din: 'GP19', dout: 'GP16', csb: 'GP20'}, servo: 'GP9'},
    stm32: {i2c: ['PA0', 'PA1'], spi: {clk: 'PA2', din: 'PA3', dout: 'PA4', csb: 'PA6'}, servo: 'PA3'},
    'microbit-v2': {i2c: ['P0', 'P1'], spi: {clk: 'P13', din: 'P15', dout: 'P14', csb: 'P16'}, servo: 'P8'},
    stc89: {i2c: ['P1.6', 'P1.7'], spi: {clk: 'P1.2', din: 'P1.3', dout: 'P1.4', csb: 'P1.6'}, servo: 'P1.0'},
    via: {i2c: ['via1.PB6', 'via1.PB7'],
        spi: {clk: 'via1.PB0', din: 'via1.PB1', dout: 'via1.PB4', csb: 'via1.PB3'}, servo: 'via1.PB0'},
    z80: {i2c: ['buffer.1a1', 'buffer.1a0'],
        spi: {clk: 'latch.Q0', din: 'latch.Q1', dout: 'buffer.1a2', csb: 'latch.Q3'}, servo: 'latch.Q0'}
};
const bench = {pico: 'rp2040', pico2: 'rp2040', stm32g030: 'stm32'}[prefix] || prefix;
const {i2c: i2cPins, spi: spiPins, servo: servoPin} = wiring[bench];
const makeAdcTrace = () => recordSpi(pin => board.readPin(spiPins[pin]), 'csb');
let adc = spi ? makeAdcTrace() : null;
const clockEdges = z80 ? ['latch.Q5', 'latch.Q4'] : i2cPins;
const line = i2cMarker ? clockEdges[0] : spi ? spiPins.csb : servoPin;
const pinName = pin => via || z80 ? pin : pin.toUpperCase().match(stc89 ? /P[0-5]\.[0-7]$/ : /[^.]+$/)?.[0];
const observe = ({type, detail}) => {
    if (type !== 'pin') return;
    const time = Number(board.getTime()) / 1000;
    if (i2cMarker && clockEdges.includes(pinName(detail.pin))) {
        const [scl, sda] = i2cPins.map(pin => board.readPin(pin));
        const last = trace.at(-1);
        if (!last || scl !== last.scl || sda !== last.sda) trace.push({scl, sda, time});
    } else if (spi) {
        adc.sample(time);
    } else if (servo && pinName(detail.pin) === servoPin) {
        const high = board.readPin(servoPin);
        if (pulses.at(-1)?.high !== high) pulses.push({time, high});
    }
};
function pump() {
    assert.ok(frame, JSON.stringify(runner.state().phase));
    const next = frame;
    frame = undefined;
    next();
}
// The retro servo providers have the same limits as the standalone fixture.
const servoToleranceUs = via || z80 ? 225 : 10;
const nearServoWidth = (width, requested) => Math.abs(width - requested) <= servoToleranceUs;
const servoWidths = () => pulses.slice(0, -1).flatMap(({time, high}, index) =>
    high ? [Math.round(pulses[index + 1].time - time)] : []);

function cycles() {
    if (i2cMarker) {
        return clockFrames(trace, true).filter(({values, ack}) =>
            values.length === i2cMarker.length && values.every((value, i) => value === i2cMarker[i]) &&
            ack.every(bit => bit === 0)).length;
    }
    if (spi) return adc.frames.filter(frame => octets(frame.bits).join() === '1,128,0').length;
    return servoWidths().filter(width => nearServoWidth(width, 1000) || nearServoWidth(width, 2000)).length;
}
let wasmRoot;
try {
    if (stc89) {
        // The browser build copies the pinned core into its static assets.
        wasmRoot = await mkdtemp(join(tmpdir(), 'crisplib-stc89-stop-'));
        const staticDir = join(wasmRoot, 'static');
        await mkdir(staticDir);
        const wasm = new URL('../overlay/scratch-gui/src/lib/emu8051/emu8051.wasm', import.meta.url);
        await symlink(fileURLToPath(wasm), join(staticDir, 'emu8051.wasm'));
        globalThis.document.baseURI = pathToFileURL(wasmRoot + sep).href;
    }
    await runner.start();
    assert.equal(runner.state().phase, 'running', runner.state().message);
    assert.equal(runtime.bwRunBoard, board);
    board.onChange(observe);
    adc?.sample(0);
    trace.push({scl: 1, sda: 1, time: 0});
    // A single servo exercise sends twelve pulses at each endpoint.
    // Wait for the next train to prove that the exercise loops.
    const minimum = servo ? 25 : 2;
    // Shorten the first slice on the faster, delay-free benches. Waiting
    // for a full 16.7 ms slice runs many extra bus transactions.
    const runSpeed = !avr && ['pcf8574', 'ds3231', 'mcp3008', 'as5600'].includes(part) ? 0.1 : 1;
    runner.setSpeed(runSpeed);
    for (let frameNumber = 0; frameNumber < 500 && cycles() < minimum; frameNumber++) pump();
    assert.ok(cycles() >= minimum, `Continuous ${part} activity not found on ${id}/${platform}`);
    if (spi) {
        const [sample] = adc.frames.filter(frame => octets(frame.bits).join() === '1,128,0');
        const bytes = octets(sample.read);
        assert.equal((bytes[1] & 3) * 256 + bytes[2], 512);
    }
    if (servo) {
        const widths = servoWidths();
        assert.ok(widths.some(us => nearServoWidth(us, 1000)));
        assert.ok(widths.some(us => nearServoWidth(us, 2000)));
    }
    const display = board.getDeviceState('oled');
    if (part === 'ssd1306') assert.equal(display.fb[1023], 165);

    // Advance in short slices to stop while the clock, chip select, or
    // servo output is actively driven. The user stop occurs between pumps.
    const active = () => board.getPinStates().some(({pin, mode, driveHigh}) =>
        pinName(pin) === line && mode !== 'input' &&
        (z80 && i2cMarker ? board.readPin(i2cPins[0]) === 0 : Boolean(driveHigh) === servo));
    runner.setSpeed(0.001);
    // ACK's 65C02 fixed-point BMP280 compensation takes longer than one
    // conversion window between the sample read and the next bus access.
    // The G-Pascal BH1750 loop can leave the bus idle for over 220 ms
    // while the sensor converts. Keep looking for the next driven clock.
    const viaStopWindows = {bmp280: 2_000_000, bh1750: 350_000};
    const stopWindowUs = (via && viaStopWindows[part]) || 220_000;
    const stopDeadline = board.getTime() + BigInt(stopWindowUs) * 1000n;
    while (board.getTime() < stopDeadline && !active()) {
        const before = board.getTime();
        pump();
        assert.ok(board.getTime() > before, 'Circuit clock stalled while looking for an active pin');
    }
    assert.ok(active(), `No active ${line} drive at Stop (${JSON.stringify({
        timeUs: Number(board.getTime()) / 1000, cycles: cycles(), phase: runner.state().phase,
        serial: runner.state().serialOutput, i2c: i2cMarker ? clockFrames(trace, true).slice(-8) : undefined
    })})`);
    const time = board.getTime();
    runner.stop();
    assert.equal(runner.state().phase, 'idle');
    assert.equal(runtime.bwRunBoard, undefined);
    assert.equal(frame, undefined);
    assert.equal(board.getTime(), time);
    assert.ok(board.getPinStates().every(pin => pin.mode === 'input'), JSON.stringify(board.getPinStates()));
    // The standalone debugger hands back the still-powered bench. It
    // releases MCU pads and keeps the last image in OLED memory.
    if (part === 'ssd1306') assert.equal(display.fb[1023], 165);

    board.setPower(false);
    board.offChange(observe);
    runner.setSpeed(runSpeed);
    await runner.start();
    assert.equal(runner.state().phase, 'running', runner.state().message);
    assert.equal(board.powered, true);
    if (i2cMarker) assert.deepEqual(i2cPins.map(pin => board.readPin(pin)), [1, 1]);
    trace.length = 0;
    pulses.length = 0;
    if (i2cMarker) trace.push({scl: 1, sda: 1, time: 0});
    if (spi) {
        adc = makeAdcTrace();
        adc.sample(0);
    }
    board.onChange(observe);
    for (let slice = 0; slice < 200 && cycles() === 0; slice++) pump();
    assert.ok(cycles() > 0, 'The same lesson did not complete its operation again after restart');
    console.log(JSON.stringify({id, platform, stoppedAtUs: Number(time) / 1000, released: true, restarted: true}));
} finally {
    board.offChange(observe);
    try {
        runner.destroy();
    } finally {
        if (wasmRoot) await rm(wasmRoot, {recursive: true, force: true});
    }
}
