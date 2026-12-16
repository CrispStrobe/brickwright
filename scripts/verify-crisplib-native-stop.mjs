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
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {clockFrames} from './lib/crisplib-i2c-trace.mjs';
import {octets, recordSpi} from './lib/crisplib-spi-trace.mjs';

const i2cMarkers = {
    pcf8574: [0x40, 251], ds3231: [0xd0, 0, 0x12], bh1750: [0xb8, 0x10],
    as5600: [0x6c, 0x0c], ssd1306: [0x78, 0x40, 165], bmp280: [0xee, 0xf7]
};
const [platform, part, language] = process.argv.slice(2);
const i2cMarker = i2cMarkers[part];
const spi = part === 'mcp3008';
const servo = part === 'servo';
const avr = ['uno', 'nano'].includes(platform);
const stm32Kind = {stm32f030: 'stm32f0', stm32g030: 'stm32g0'}[platform];
const microbit = platform === 'microbit';
const stc89 = platform === 'stc89c52rc';
const prefix = avr ? 'avr' : stc89 ? 'stc89' : microbit ? 'microbit-v2' : platform === 'stm32f030' ? 'stm32' : platform;
assert.ok((avr || microbit || stc89 || stm32Kind || ['pico', 'pico2'].includes(platform)) && (i2cMarker || spi || servo) &&
    ['ack-basic', 'ack-pascal', 'crispbasic', 'cowgol', 'logo'].includes(language),
    'Usage: node scripts/verify-crisplib-native-stop.mjs uno|nano|pico|pico2|stm32f030|stm32g030|microbit|stc89c52rc DEVICE LANGUAGE');
const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
const catalog = JSON.parse(await readFile(new URL('index.json', root), 'utf8'));
const suffix = !avr && language === 'ack-pascal' ? 'pascal' : language;
const id = `crisplib-${prefix}-${part}-stop-${suffix}`;
const entry = catalog.find(row => row.id === id);
assert.ok(entry, id);
const device = avr ? `arduino-${platform}` : platform;
const file = avr ? entry.benches[device] : entry.files.circuit;
const data = JSON.parse(await readFile(new URL(file, root), 'utf8'));
const image = await readFile(new URL(entry.files.rom, root));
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
const targetKind = stm32Kind || (stc89 ? 'emulator' : avr ? 'avr8js' : platform === 'pico' ? 'rp2040js' : 'labwired');
const bootMedia = platform === 'pico' ? {
    kind: targetKind, slot: 'flash', bytes: image, wiredRp2040Board: board, restartCircuitOnStart
} : undefined;
const runner = createDebugRunner({vm: {runtime}, targetKind, bootMedia});
if (!bootMedia) runner.setFirmware({
    name: entry.files.rom, ...(avr || stc89 ? {text: image.toString('utf8')} : {bytes: image}),
    device: avr ? 'atmega328p' : platform, wiredBoard: board, restartCircuitOnStart,
    ...(stc89 && {fCpu: 22_118_400})
});

const trace = [];
const pulses = [];
const i2cPins = stc89 ? ['P1.6', 'P1.7'] : avr ? ['A5', 'A4'] : stm32Kind ? ['PA0', 'PA1'] : microbit ? ['P0', 'P1'] : ['GP5', 'GP4'];
const spiPins = avr ? {clk: 'D13', din: 'D11', dout: 'D12', csb: 'D9'} :
    stc89 ? {clk: 'P1.2', din: 'P1.3', dout: 'P1.4', csb: 'P1.6'} :
        stm32Kind ? {clk: 'PA2', din: 'PA3', dout: 'PA4', csb: 'PA6'} :
        microbit ? {clk: 'P13', din: 'P15', dout: 'P14', csb: 'P16'} :
        {clk: 'GP18', din: 'GP19', dout: 'GP16', csb: 'GP20'};
const servoPin = stc89 ? 'P1.0' : avr ? 'D9' : stm32Kind ? 'PA3' : microbit ? 'P8' : 'GP9';
const makeAdcTrace = () => recordSpi(pin => board.readPin(spiPins[pin]), 'csb');
let adc = spi ? makeAdcTrace() : null;
const line = i2cMarker ? i2cPins[0] : spi ? spiPins.csb : servoPin;
const pinName = pin => pin.toUpperCase().match(stc89 ? /P[0-5]\.[0-7]$/ : /[^.]+$/)?.[0];
const observe = ({type, detail}) => {
    if (type !== 'pin') return;
    const time = Number(board.getTime()) / 1000;
    if (i2cMarker && i2cPins.includes(pinName(detail.pin))) {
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
function cycles() {
    if (i2cMarker) {
        return clockFrames(trace, true).filter(({values, ack}) =>
            values.length === i2cMarker.length && values.every((value, i) => value === i2cMarker[i]) &&
            ack.every(bit => bit === 0)).length;
    }
    if (spi) return adc.frames.filter(frame => octets(frame.bits).join() === '1,128,0').length;
    return pulses.filter(pulse => pulse.high).length;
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
        const widths = pulses.slice(0, -1).flatMap(({time, high}, index) =>
            high ? [Math.round(pulses[index + 1].time - time)] : []);
        assert.ok(widths.some(us => us >= 990 && us <= 1010));
        assert.ok(widths.some(us => us >= 1990 && us <= 2010));
    }
    const display = board.getDeviceState('oled');
    if (part === 'ssd1306') assert.equal(display.fb[1023], 165);

    // Advance in short slices to stop while the clock, chip select, or
    // servo output is actively driven. The user stop occurs between pumps.
    const active = () => board.getPinStates().some(({pin, mode, driveHigh}) =>
        pinName(pin) === line && mode !== 'input' && Boolean(driveHigh) === servo);
    runner.setSpeed(0.001);
    for (let slice = 0; slice < 13000 && !active(); slice++) pump();
    assert.ok(active(), `No active ${line} drive at Stop`);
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
