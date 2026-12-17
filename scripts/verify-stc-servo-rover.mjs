import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {loadCircuitModel} from './lib/polarity-oracle.mjs';

const root = new URL('../', import.meta.url);
const [ackDirectory, exampleDirectory] = process.argv.slice(2);
assert.ok(ackDirectory && exampleDirectory,
    'Usage: node scripts/verify-stc-servo-rover.mjs ACK_PACKAGE CRISPLIB_ROVER_EXAMPLES');
const ack = pathToFileURL(path.resolve(ackDirectory) + path.sep);
const examples = pathToFileURL(path.resolve(exampleDirectory) + path.sep);
const {runCompilation} = await import(new URL('runtime.mjs', ack));
const require = createRequire(import.meta.url);
const {createEmu8051Adapter} = await import(pathToFileURL(
    path.resolve(fileURLToPath(root), 'node_modules/bw-board/src/emu8051-adapter.js')));
const {Circuit} = await loadCircuitModel(fileURLToPath(root));
const emulator = new URL('overlay/scratch-gui/src/lib/emu8051/', root);
const createEmu8051 = require(fileURLToPath(new URL('emu8051.js', emulator)));
const wasmBinary = await readFile(new URL('emu8051.wasm', emulator));

const driver = 'rover-ack.c';
const programs = {c: driver, pascal: 'rover-i51.p', basic: 'rover-i51.bas'};
const sources = Object.fromEntries(await Promise.all(Object.values(programs).map(async file =>
    [file, await readFile(new URL(file, examples))])));

async function build(target, language) {
    const source = programs[language];
    const mixed = language !== 'c';
    const defines = mixed ? {ACK_ROVER_BINDINGS: '1'} : {};
    if (language === 'basic') defines.ACK_ROVER_BASIC = '1';
    // The pinned package's runtime accepts the same mixed inputs as the native
    // ACK driver. Its public browser API restricts providers to hosted EM.
    return runCompilation(ack, {
        target, language, optimize: 1, output: 'rover.ihx', defines,
        files: mixed ? {[source]: sources[source], [driver]: sources[driver]} : {[driver]: sources[driver]},
        entrypoints: mixed ? [source, driver] : [driver],
        ...(mixed && {circuitProvider: {}})
    });
}

const phases = [[200, 0, 0]];
for (let cycle = 0; cycle < 4; cycle++) {
    const start = 530 + cycle * 1910;
    phases.push([start + 500, 40, -40], [start + 1100, 0, 0],
        [start + 1450, 30, 30], [start + 1820, 0, 0]);
}
phases.push([9400, 0, 0]);

function trackPulses(board) {
    const pins = new Map([['P1.0', {pulses: []}], ['P1.1', {pulses: []}]]);
    const publish = board.setPin.bind(board);
    board.setPin = (name, mode, high) => {
        const pin = pins.get(name.toUpperCase());
        if (pin && (mode === 'pushpull' || mode === 'quasi')) {
            const now = Number(board.timeNs) / 1000;
            if (high) {
                pin.rise ??= now;
            } else if (pin.rise !== undefined) {
                pin.pulses.push({start: pin.rise, width: now - pin.rise});
                pin.rise = undefined;
            }
        }
        publish(name, mode, high);
    };
    return pins;
}

async function verify(part, fosc, artifact) {
    const wasm = await createEmu8051({wasmBinary});
    assert.equal(typeof wasm._emu_set_part, 'function');
    const adapter = createEmu8051Adapter(wasm, {part, fosc, ports: [1]});
    const circuit = Circuit.fromJSON(JSON.parse(await readFile(new URL(
        `overlay/scratch-gui/examples/servo-rover/circuit.${part}.json`, root), 'utf8')));
    assert.equal(circuit.netlistError || '', '');
    circuit.setPower(true);
    const pins = trackPulses(circuit.board);
    adapter.attachBoard(circuit.board);
    adapter.loadHex(new TextDecoder().decode(artifact));

    let elapsed = 0;
    for (const [ms, left, right] of phases) {
        adapter.runNs((ms - elapsed) * 1_000_000);
        elapsed = ms;
        for (const [id, expected] of [['left-wheel', left], ['right-wheel', right]]) {
            const {speed, signal} = circuit.board.getDeviceState(id);
            const label = `${id} at ${ms} ms`;
            assert.equal(signal, 'pulse', label);
            if (expected === 0) assert.equal(speed, 0, label);
            else assert.ok(Math.abs(speed - expected) < 4, `${label}: expected ${expected}, got ${speed}`);
        }
    }

    assert.equal(adapter.getStats().mode, 'push');
    for (const [name, {pulses}] of pins) {
        const held = pulses.filter(({start}) => start > 8_710_000);
        assert.ok(held.length >= 20, `${name}: too few pulses during the final hold`);
        for (const [index, {start, width}] of held.entries()) {
            assert.ok(Math.abs(width - 1500) <= 20, `${name}: neutral pulse ${width} µs`);
            if (index > 0) {
                const period = start - held[index - 1].start;
                assert.ok(Math.abs(period - 20000) < 280, `${name}: frame period ${period} µs`);
            }
        }
    }
}

for (const [target, part, fosc] of [
    ['stc89', 'stc89c52rc', 22118400],
    ['stc12', 'stc12c5a60s2', 11059200]
]) {
    for (const language of Object.keys(programs)) {
        const label = `${target} ACK ${language}`;
        console.log(`Checking ${label}`);
        try {
            const {artifact} = await build(target, language);
            await verify(part, fosc, artifact);
        } catch (error) {
            throw new Error(`${label} failed`, {cause: error});
        }
        console.log(`${label}: four cycles and both neutral signals verified`);
    }
}
