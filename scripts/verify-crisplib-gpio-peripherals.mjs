#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createAvr8jsAdapter} from 'bw-board/avr8js-adapter.js';
import {parseIntelHex} from 'bw-board/intel-hex.js';
import {createRp2040jsAdapter} from 'bw-board/rp2040js-adapter.js';
import {createZ80Adapter} from 'bw-board/z80-adapter.js';
import {createM6502Adapter} from 'bw-board/m6502-adapter.js';
import {EATER6502, GPASCAL} from 'bw-board/m6502-machine.js';
import {extract6502Machine} from 'bw-board/m6502-extract.js';
import {crispBasicZ80MachineConfig} from '../overlay/scratch-gui/src/lib/crisplib-basic-firmware.js';
import {createEmu8051Adapter} from 'bw-board/emu8051-adapter.js';
import {createDebugTarget} from 'bw-board/debug-target-factory.js';
import {labwiredFirmwareImage} from '../overlay/scratch-gui/src/lib/bw-debug/labwired-firmware.js';
import {createStm32F0Adapter, createStm32G0Adapter} from 'bw-board/stm32-adapter.js';
import {parseUF2, FLASH_BASE} from 'bw-board/uf2.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';

const [profile, path, ...options] = process.argv.slice(2);
const scenario = options.find(option => !option.startsWith('--')) ?? 'gpio-peripherals';
const singleBoot = options.includes('--cold-boot');
const stc89 = profile === 'stc89';
const stcCombo = stc89 && scenario === 'gpio-peripherals';
const z80 = profile === 'z80';
const viaPreset = {eater: EATER6502, gpascal: GPASCAL}[profile];
const via = Boolean(viaPreset);
const retro = stc89 || z80 || via;
const dedicatedShifts = retro && ['74hc595', '74hc165', 'seven-segment'].includes(scenario);
const pico2 = profile === 'pico2';
const microbit = profile === 'microbit-v2';
const stm32 = profile === 'stm32f030' || profile === 'stm32g030';
assert.ok(path && (retro || microbit || pico2 || stm32 || ['uno', 'nano', 'pico'].includes(profile)) &&
    (['gpio-peripherals', 'shift-registers'].includes(scenario) || ((retro || stm32) && scenario === 'keypad') ||
        dedicatedShifts || (retro && scenario === 'tmp36')),
    'Usage: node scripts/verify-crisplib-gpio-peripherals.mjs uno|nano|pico|pico2|stm32f030|stm32g030|microbit-v2|stc89|z80|eater|gpascal FIRMWARE [keypad|shift-registers|74hc595|74hc165|seven-segment|tmp36] [--cold-boot]');
const pico = profile === 'pico';
const raspberry = pico || pico2;
const f030 = profile === 'stm32f030';
const logic = scenario !== 'keypad';
const combinedShift = scenario === 'gpio-peripherals' || scenario === 'shift-registers';
const hasShiftInput = combinedShift || scenario === '74hc165';
const hasShiftOutput = combinedShift || scenario === '74hc595' || scenario === 'seven-segment';
const hasAdc = scenario === 'gpio-peripherals' || scenario === 'tmp36';
const keypad = (hasAdc && !retro && !stm32 && !microbit) || !logic;
const firmware = await readFile(path);
const image = retro || stm32 ? {image: new Uint8Array(firmware)} :
    microbit ? labwiredFirmwareImage({text: firmware.toString('utf8')}, 'microbit_v2') :
    pico2 ? labwiredFirmwareImage({bytes: firmware}, 'pico2') : pico ? parseUF2(firmware) : {image: parseIntelHex(firmware.toString('utf8'))};
if (z80) assert.ok(firmware.length > 0 && firmware.length <= 0xff00);
if (via) assert.equal(firmware.length, 32768);
if (stc89) parseIntelHex(firmware.toString('utf8'), 8192);
if (pico) assert.equal(image.base, FLASH_BASE);
if (stm32) {
    assert.equal(firmware.readUInt32LE(0), f030 ? 0x20001000 : 0x20002000);
    assert.ok(firmware.length <= (f030 ? 16384 : 32768));
}
const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
const fixtureScenario = scenario === 'shift-registers' || retro || stm32 ? scenario : 'gpio-peripherals';
const fixtureBoard = {uno: 'avr', nano: 'avr', stm32f030: 'stm32', eater: 'via', gpascal: 'via'}[profile] ?? profile;
const fixtureFile = fixtureBoard === 'avr' ? profile + '.json' : 'circuit.json';
const fixtureName = `crisplib-${fixtureBoard}-${fixtureScenario}/${fixtureFile}`;
const fixture = JSON.parse(await readFile(new URL(fixtureName, root), 'utf8'));
const controller = via ? 'via1' : stc89 ? 'mcu' : z80 ? 'latch' : microbit ? 'mcu' : stm32 ? 'stm32' : raspberry ? 'pico' : 'avr';
const pinFor = number => via ? 'pb' + number : stc89 ? 'p1.' + number : z80 ? 'q' + number : stm32 ? 'pa' + number : raspberry ? 'gp' + number :
    number >= 14 ? 'a' + (number - 14) : 'd' + number;
const load = microbit ? 'p8' : pinFor(via ? 6 : retro || stm32 ? 5 : 10);
const serial = z80 ? 'buffer.1a3' : microbit ? 'p2' : pinFor(via || stc89 || stm32 ? 7 : 18);
const clock = microbit ? 'p13' : pinFor(via || z80 ? 0 : stc89 || stm32 ? 2 : 7);
const referenceVolts = raspberry || stm32 || microbit ? 3.3 : 5;
const warmCodes = referenceVolts === 3.3 ? [232, 233] : [153];
const coldCode = referenceVolts === 3.3 ? 124 : 82;
const labwiredRoot = new URL('../packages/scratch-gui/static/labwired/', import.meta.url);
const wasm = microbit || pico2 ? await import(new URL('labwired_wasm.js', labwiredRoot)) : null;
if (wasm) wasm.initSync({module: await readFile(new URL('labwired_wasm_bg.wasm', labwiredRoot))});
const create8051 = stc89 ? (await import('../packages/scratch-gui/static/emu8052/core.mjs')).default : null;
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});
let z80Config;
if (z80) {
    z80Config = await crispBasicZ80MachineConfig({id: `z80-${scenario}`}, fixture);
    assert.ok(z80Config, 'The fixture needs 64 KiB of RAM and the CrispLib port map');
    assert.deepEqual(z80Config.ports, [
        {kind: 'latch', name: 'latch', at: 0x40}, {kind: 'buffer', name: 'buffer', at: 0x41}
    ]);
    assert.deepEqual(z80Config.regions, [
        {kind: 'ram', start: 0, end: 0x7fff}, {kind: 'ram', start: 0x8000, end: 0xffff}
    ]);
}

let viaConfig;
if (via) {
    const {ok, reasons, chips, regions} = extract6502Machine(fixture);
    assert.ok(ok, reasons.join('; '));
    assert.deepEqual(chips.find(chip => chip.kind === 'via'), {kind: 'via', name: 'via1', at: 0x6000, span: 0x2000});
    assert.deepEqual(regions, [{kind: 'ram', start: 0, end: 0x3fff}, {kind: 'rom', start: 0x8000, end: 0xffff}]);
    // Match the gallery's VIA serial preset for ACK, and its extracted map for Eater.
    viaConfig = profile === 'gpascal' ? viaPreset : {...viaPreset, chips, regions};
}

const ground = {part: via ? 'gnd1' : 'GND', terminal: 'gnd'};

async function replay({badInput = false, badMiso = false, shortKey = false, changeInputs = true} = {}) {
    const data = structuredClone(fixture);
    if (badInput) {
        const jumper = data.wires.find(({to}) => to.part === 'inputShift' && to.terminal === 'h');
        jumper.from = ground;
    }
    if (badMiso) {
        const miso = data.wires.find(({from, to}) => [from, to]
            .some(end => end.part === 'adc' && end.terminal === 'dout'));
        const side = miso.from.part === 'adc' ? 'from' : 'to';
        miso[side] = ground;
    }
    if (shortKey) {
        data.parts.push({id: 'shortKey', kind: 'resistor', x: 700, y: 200, terminals: ['a', 'b'],
            params: {ohms: 1}});
        data.wires.push(
            {from: {part: 'keypad', terminal: 'r0'}, to: {part: 'shortKey', terminal: 'a'}},
            {from: {part: 'keypad', terminal: 'c0'}, to: {part: 'shortKey', terminal: 'b'}});
    }
    const model = Circuit.fromJSON(data);
    assert.equal(model.netlistError, null);
    const {board} = model;
    const labwired = microbit || pico2 ? await createDebugTarget('labwired', {
        wasm, board, firmware: image.image, firmwareAddress: image.address, chipKind: pico2 ? 'pico2' : 'microbit_v2'
    }) : null;
    const core8051 = stc89 ? await create8051() : null;
    const adapter = labwired?.adapter ?? (stc89 ? createEmu8051Adapter(core8051, {
        fosc: 22118400, part: 'stc89c52rc', mode: 'poll', ports: [1]
    }) : via ? createM6502Adapter({config: viaConfig, rom: firmware}) : z80 ? createZ80Adapter({config: z80Config, cpm: {com: image.image}}) : stm32 ? (f030 ? createStm32F0Adapter : createStm32G0Adapter)({program: image.image}) :
        pico ? createRp2040jsAdapter() :
        createAvr8jsAdapter({chip: 'atmega328p', clockHz: 16000000, program: image.image}));
    if (pico) adapter.bootFromFlash(image.image);
    const rowPins = via || z80 ? [4, 5, 6, 7] : stm32 || stc89 ? [0, 1, 2, 3] : [2, 3, 4, 5];
    const rows = new Set(keypad ? rowPins.map(pinFor) : []);
    const wired = new Set(data.wires.flatMap(({from, to}) => [from, to])
        .filter(end => end.part?.toLowerCase() === controller).map(end => end.terminal.toLowerCase()));
    const patterns = [], patternTimes = [], sampledRows = [], adcCodes = [], volts = [], inputBits = [];
    const rowDrivers = new Set();
    let lastLatch = 0, lastSample = false, output = '', changed = false, loadHigh = false, clkHigh = false;
    let loadWasLow = false;
    const localPin = pin => pin.toLowerCase().replace(controller + '.', '');
    const qualifiedPin = pin => pico2 || microbit || stc89 || pin.toLowerCase().startsWith('buffer.') ? localPin(pin) :
        controller + '.' + localPin(pin);
    const read = pin => board.readPin(qualifiedPin(pin));
    const adcNet = terminal => board.nets.find(net => net.terminals.some(end => end.part === 'adc' && end.terminal === terminal))?.id;
    const ch0 = adcNet('ch0');
    const reference = adcNet('vref');
    const receive = byte => { output += String.fromCharCode(byte); };
    const usesCallback = adapter.onSerial(receive);
    const uartRing = stc89 && !usesCallback ? core8051._emu_serial_read_buf() : 0;
    let uartCursor = 0;
    function pollUart() {
        if (!uartRing) return;
        const end = core8051._emu_serial_read_idx();
        while (uartCursor !== end) {
            receive(core8051.HEAPU8[uartRing + uartCursor]);
            uartCursor = (uartCursor + 1) % 18;
        }
    }
    board.setPower(true);
    const setBoardPin = board.setPin.bind(board);
    const circuitPins = {
        advanceTo: time => board.advanceTo(time),
        dueDeviceDeadline: time => board.dueDeviceDeadline(time),
        readPin: pin => stc89 && !wired.has(localPin(pin)) ? 1 : read(pin),
        readAnalog: pin => board.readAnalog(pin),
        setPin(name, mode, high) {
            const pin = localPin(name);
            if (!wired.has(pin)) return;
            setBoardPin(qualifiedPin(pin), mode, high);
            if (hasShiftInput && pin === load && !high) loadWasLow = true;
            if (hasShiftInput && pin === load && (mode === 'pushpull' || stc89) && high && !loadHigh && (!stc89 || loadWasLow)) {
                loadHigh = true;
                inputBits.push(read(serial));
            }
            if (hasShiftInput && pin === clock) {
                if (loadHigh && high && !clkHigh && inputBits.length < 8) inputBits.push(read(serial));
                clkHigh = high;
            }
            if (rows.has(pin)) {
                if (!retro && mode === 'pushpull') assert.equal(high, false, 'A selected keypad row must pull low');
                const selected = z80 ? high : stc89 ? !high : mode === 'pushpull';
                if (selected) {
                    if (!rowDrivers.has(pin)) sampledRows.push(pin);
                    rowDrivers.add(pin);
                    assert.equal(rowDrivers.size, 1, 'Only the selected row may drive');
                } else {
                    rowDrivers.delete(pin);
                }
            }
            if (!logic) return;
            const latch = hasShiftOutput && board.getDeviceState('shift').latchReg;
            if (hasShiftOutput && latch !== lastLatch) {
                lastLatch = latch;
                let lit = 0;
                for (let bit = 0; bit < 8; bit++) {
                    const current = via || scenario === 'seven-segment' ? Math.abs(board.branchCurrent('r' + bit, 'a')) :
                        -board.branchCurrent('led' + bit, 'anode');
                    if (current > 0.0005) lit |= 1 << bit;
                }
                patterns.push([latch, lit]);
                patternTimes.push(Number(board.getTime()) / 1e6);
            }
            if (!hasAdc) return;
            const adc = board.getDeviceState('adc');
            if (!adc._haveCfg) lastSample = false;
            if (adc._haveCfg && adc._pos >= 2 && !lastSample) {
                if (stcCombo) assert.equal(lastLatch, 0, 'ADC clocks must leave the display latch unchanged');
                adcCodes.push(adc._result);
                volts.push([board.nodeVoltage(ch0), board.nodeVoltage(reference)]);
                lastSample = true;
            }
        }
    };
    let halted;
    if (labwired) {
        labwired.target.onHalt(event => {halted = event.message ?? event.reason;});
        assert.deepEqual(labwired.refusals, []);
        assert.ok(adapter.maxBatchCycles, 'The fixture needs bounded GPIO feedback');
        board.setPin = circuitPins.setPin;
        labwired.target.run();
    } else {
        adapter.attachBoard(circuitPins);
        if (stc89) {
            const ptr = core8051._malloc(firmware.length + 1);
            assert.ok(ptr);
            try {
                core8051.HEAPU8.set(firmware, ptr);
                core8051.HEAPU8[ptr + firmware.length] = 0;
                assert.equal(core8051._emu_load_hex(ptr, firmware.length), 0);
            } finally {
                core8051._free(ptr);
            }
        }
    }
    const step = microbit ? 2 : 1;
    try {
        for (let ms = 0; ms < (via ? 3500 : raspberry || retro ? 1400 : 450); ms += step) {
            if (labwired) {
                if (labwired.target.runFor(step * 1_000_000) === 'halted' && !output.includes('BUS'))
                    assert.fail(halted);
            }
            else if (stc89) adapter.runNs(step * 1_000_000);
            else adapter.advanceNs(step * 1_000_000);
            if (stc89) pollUart();
            else board.advanceTo(adapter.timeNs());
            // Change stimuli after the first conversion while the guest waits.
            if ((hasAdc ? adcCodes.length === 1 : keypad && sampledRows.length === 4) && !changed && changeInputs) {
                if (keypad) board.setPartParam('keypad', 'pressed', -1);
                if (hasAdc) board.setTemperature(-10);
                changed = true;
            }
            if (/^BUS[ -](?:OK|ERROR(?:[ -].*)?)\r?\n/m.test(output)) break;
        }
    } finally {
        if (labwired) adapter.sim.free();
    }
    const receipt = {output, patterns, patternTimes, inputBits, sampledRows, adcCodes, volts};
    if (keypad && !badInput && !badMiso) {
        const rowStates = board.getPinStates().filter(state => rows.has(localPin(state.pin)));
        assert.equal(rowStates.length, 4);
        assert.equal(rowDrivers.size, 0);
        assert.ok(rowStates.every(state => z80 ? !state.driveHigh :
            stc89 ? state.mode === 'quasi' && state.driveHigh : state.mode === 'input'), JSON.stringify(rowStates));
        if (retro) {
            for (let col = 0; col < 4; col++) {
                const net = board.nets.find(item => item.terminals.some(end =>
                    end.part === 'keypad' && end.terminal === 'c' + col));
                assert.ok(board.nodeVoltage(net.id) > 4, 'Released column needs a pull-up');
            }
        }
    }
    if (shortKey) {
        assert.match(output, /^BUS[ -]ERROR/m, JSON.stringify(receipt));
        assert.deepEqual(sampledRows, [...rows]);
        return receipt;
    }
    if (!logic) {
        assert.match(output, /^BUS[ -]OK\r?\n/m, JSON.stringify(receipt));
        assert.equal(/^LIVE[ -]OK\r?\n/m.test(output), changeInputs, JSON.stringify(receipt));
        assert.deepEqual(sampledRows, [...rows, ...rows]);
        return receipt;
    }
    if (hasShiftInput) assert.deepEqual(inputBits, [badInput ? 0 : 1, 0, 1, 0, 0, 1, 0, 1], JSON.stringify(receipt));
    if (badInput) {
        assert.match(output, /^BUS[ -]ERROR/m, JSON.stringify(receipt));
        assert.deepEqual(adcCodes, []);
        assert.deepEqual(patterns, hasShiftOutput ? [[165, 165]] : []);
        return receipt;
    }
    if (badMiso) {
        assert.match(output, /^BUS[ -]ERROR/m, JSON.stringify(receipt));
        if (hasShiftOutput) assert.deepEqual(patterns, [[165, 165], [119, 119], [0, 0]]);
        assert.equal(adcCodes.length, 1);
        assert.ok(warmCodes.includes(adcCodes[0]));
        return receipt;
    }
    assert.match(output, /^BUS[ -]OK\r?\n/m, JSON.stringify(receipt));
    if (hasShiftOutput) {
        const [expected, timedTransitions] = scenario === '74hc595' ? [[[165, 165]], 0] :
            scenario === 'seven-segment' ? [[[119, 119], [0, 0], [119, 119]], 1] :
                [[[165, 165], [119, 119], [0, 0]], 2];
        assert.deepEqual(patterns, expected);
        const minimumDelay = z80 ? 95 : 99;
        for (let index = 0; index < timedTransitions; index++)
            assert.ok(patternTimes[index + 1] - patternTimes[index] >= minimumDelay, JSON.stringify(receipt));
    }
    assert.equal(/^LIVE[ -]OK\r?\n/m.test(output), changeInputs && hasAdc, JSON.stringify(receipt));
    if (keypad) assert.deepEqual(sampledRows, [...rows, ...rows]);
    if (!hasAdc) return receipt;
    if (stcCombo) assert.equal(read(pinFor(6)), 1, 'MCP3008 must be deselected at the end');
    assert.ok(warmCodes.includes(adcCodes[0]), JSON.stringify(receipt));
    assert.deepEqual(adcCodes, [adcCodes[0], changeInputs ? coldCode : adcCodes[0]]);
    for (const [v, wanted] of volts.map(([input, ref], i) => [[input, ref], [i && changeInputs ? 0.4 : 0.75, referenceVolts]]))
        assert.ok(v.every((value, i) => Math.abs(value - wanted[i]) < (z80 ? 0.03 : 0.001)), JSON.stringify(volts));
    return receipt;
}

const coldBoot = await replay();
if (singleBoot) {
    console.log(JSON.stringify({profile, scenario, coldBoot}));
} else if (scenario === 'shift-registers') {
    // This fixture has no live stimuli. Replaying a steady-input gallery boot
    // would repeat the cold boot. Exercise the wrong-strap circuit instead.
    console.log(JSON.stringify({profile, scenario, coldBoot,
        wrongInput: await replay({badInput: true})}));
} else {
    assert.deepEqual(await replay(), coldBoot);
    const gallery = await replay({changeInputs: false});
    console.log(JSON.stringify({profile, scenario, coldBoot, gallery,
        ...(hasShiftInput ? {wrongInput: await replay({badInput: true})} : {}),
        ...(!logic ? {shortedKey: await replay({shortKey: true, changeInputs: false})} : {}),
        ...(hasAdc && (raspberry || stm32 || microbit || retro) ? {groundedMiso: await replay({badMiso: true, changeInputs: false})} : {})
    }));
}
