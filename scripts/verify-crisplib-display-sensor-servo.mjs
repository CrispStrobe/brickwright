#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createAvr8jsAdapter} from 'bw-board/avr8js-adapter.js';
import {createStm32F0Adapter, createStm32G0Adapter} from 'bw-board/stm32-adapter.js';
import {createDebugTarget} from 'bw-board/debug-target-factory.js';
import {parseIntelHex} from 'bw-board/intel-hex.js';
import {parseUF2} from 'bw-board/uf2.js';
import {createM6502Adapter} from 'bw-board/m6502-adapter.js';
import {EATER6502, GPASCAL} from 'bw-board/m6502-machine.js';
import {createZ80Adapter} from 'bw-board/z80-adapter.js';
import {CPM64K} from 'bw-board/z80-machine.js';
import {extractZ80Machine} from 'bw-board/z80-extract.js';
import {extractMachine} from 'bw-circuit-ui/model/machine-extract.js';
import {createRp2040jsAdapter} from 'bw-board/rp2040js-adapter.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {labwiredFirmwareImage} from '../overlay/scratch-gui/src/lib/bw-debug/labwired-firmware.js';
import {clockFrames} from './lib/crisplib-i2c-trace.mjs';
import {expectedOledFrame} from './lib/crisplib-oled-frame.mjs';

const [profile, part, path, ...requested] = process.argv.slice(2);
const avr = profile === 'uno' || profile === 'nano';
const microbit = profile === 'microbit-v2';
const g030 = profile === 'stm32g030';
const pico = profile === 'pico';
const pico2 = profile === 'pico2';
const z80 = profile === 'z80';
const via = {eater: EATER6502, gpascal: GPASCAL}[profile];
const retro = z80 || via;
const displayParts = ['lcd20', 'oled-text', 'sh1106-text'];
const supported = ['bmp280', ...displayParts, ...(retro ? [] : ['servo'])];
assert.ok(path && (retro || avr || microbit || pico || pico2 || g030 || profile === 'stm32f030') && supported.includes(part),
    'Usage: node scripts/verify-crisplib-display-sensor-servo.mjs BOARD DEVICE FIRMWARE [CASE ...]');
const platform = z80 ? 'z80' : via ? 'via' :
    avr ? 'avr' : microbit || pico || pico2 ? profile : g030 ? 'stm32g030' : 'stm32';
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-${platform}-${part}/${avr ? profile : 'circuit'}.json`, import.meta.url), 'utf8'));
const program = await readFile(path);
if (via) assert.equal(program.length, 32768);
const image = avr ? parseIntelHex(program.toString('utf8')) :
    microbit ? labwiredFirmwareImage({bytes: program}, 'microbit_v2').image : pico ? parseUF2(program).image : program;
const [sclPin, sdaPin, servoPin] = z80 ? ['buffer.1a1', 'buffer.1a0'] :
    via ? ['via1.PB6', 'via1.PB7'] :
        avr ? ['a5', 'a4', 'd9'] : microbit ? ['p0', 'p1', 'p8'] :
            pico || pico2 ? ['gp5', 'gp4', 'gp9'] : ['pa0', 'pa1', 'pa3'];
const outputPins = z80 ? ['latch.Q4', 'latch.Q5'] : [sclPin, sdaPin];
let z80Config;
if (z80) {
    const extracted = extractMachine(fixture, {extractZ80Machine});
    assert.ok(extracted.ok, extracted.reasons.join('; '));
    assert.deepEqual(extracted.ports, [{kind: 'latch', name: 'latch', at: 0x40},
        {kind: 'buffer', name: 'buffer', at: 0x41}]);
    z80Config = {...CPM64K, regions: extracted.regions, ports: extracted.ports};
}
const servo = part === 'servo', bmp = part === 'bmp280', lcd = part === 'lcd20';
const sh1106 = part === 'sh1106-text';
const cases = ['cold-boot-1', 'cold-boot-2', ...(servo ?
    avr ? ['timer-stall'] : ['missing-signal'] : ['missing', ...(bmp ? ['bad-id'] : lcd ? [] : ['page-nack'])]),
    ...((retro || pico2) && !servo ? ['held-scl', 'held-sda'] : [])];
assert.ok(requested.every(name => cases.includes(name) || (retro && bmp && name === 'alternate-address')),
    'Unknown replay case');
const labwiredRoot = new URL('../packages/scratch-gui/static/labwired/', import.meta.url);
const wasm = (microbit || pico2) ? await import(new URL('labwired_wasm.js', labwiredRoot)) : null;
if (wasm) wasm.initSync({module: await readFile(new URL('labwired_wasm_bg.wasm', labwiredRoot))});
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

async function replay(scenario) {
    const data = structuredClone(fixture);
    const alternateAddress = scenario === 'alternate-address';
    if (alternateAddress)
        data.wires.find(wire => wire.to?.part === 'bmp' && wire.to.terminal === 'sdo').from =
            {part: z80 ? 'GND' : 'gnd1', terminal: 'gnd'};
    const writeAddress = alternateAddress ? 236 : 238;
    if (scenario === 'missing-signal')
        data.wires = data.wires.filter(w => w.to.part !== 'servo' || w.to.terminal !== 'signal');
    const held = scenario === 'held-scl' || scenario === 'held-sda';
    if (held) {
        const pin = scenario === 'held-scl' ? sclPin : sdaPin;
        const [part, terminal] = pico2 ? ['pico', pin] : pin.split('.');
        data.parts.push({id: 'hold', kind: 'switch', x: 360, y: 120, params: {}});
        data.wires.push(
            {id: 'hold-ground', from: {part: z80 || pico2 ? 'GND' : 'gnd1', terminal: 'gnd'}, to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-line', from: {part, terminal: terminal.toLowerCase()}, to: {part: 'hold', terminal: 'b'}}
        );
    }
    const {board, netlistError} = Circuit.fromJSON(data);
    assert.equal(netlistError, null);
    board.setPower(true);
    if (held) board.setControl('hold', 1);
    function voltage(id, pad) {
        const net = board.nets.find(net => net.terminals.some(pin => pin.part === id && pin.terminal === pad));
        assert.ok(net, `${id}.${pad} needs a net`);
        return board.nodeVoltage(net.id);
    }
    const id = bmp ? 'bmp' : lcd ? 'backpack' : 'oled';
    const state = board.getDeviceState(servo ? 'servo' : id);
    const handlers = state?._i2c?.handlers || state?.i2cHandlers;
    if (scenario === 'missing') handlers.onAddress = () => false;
    if (scenario === 'bad-id') {
        const read = handlers.onReadByte;
        handlers.onReadByte = () => state.ptr === 0xd0 ? 0 : read();
    }
    let injected = false;
    if (scenario === 'page-nack') {
        const write = handlers.onWriteByte;
        handlers.onWriteByte = value => {
            if (!injected && state._dataStream) {
                injected = true;
                return false;
            }
            return write(value);
        };
    }

    const lab = (microbit || pico2) ? await createDebugTarget('labwired', {
        wasm, board, firmware: image, ...(microbit && {firmwareAddress: 0}),
        chipKind: pico2 ? 'pico2' : 'microbit_v2'
    }) : null;
    if (lab) assert.deepEqual(lab.refusals, []);
    const adapter = lab?.adapter ??
        (z80 ? createZ80Adapter({config: z80Config, cpm: {com: image}}) :
            via ? createM6502Adapter({config: via, rom: image}) :
                avr ? createAvr8jsAdapter({chip: 'atmega328p', clockHz: 16000000, program: image}) :
                    pico ? createRp2040jsAdapter() : (g030 ? createStm32G0Adapter : createStm32F0Adapter)({program: image}));
    if (pico) adapter.bootFromFlash(image);
    const trace = [], pulses = [];
    let output = '', rise, previousLevel, timerStalled = false, minAngle = 90, maxAngle = 90;
    let simulatorHalt;
    lab?.target.onHalt(event => {simulatorHalt = event.message ?? event.summary ?? event.reason;});
    const complete = /^(?:BUS|SENSOR|SERVO|LCD|OLED)(?:[ -](?:OK|ERROR)| FAULT -\d+)\r?\n/m;
    if (scenario === 'timer-stall') {
        for (const address of [0x84, 0x85]) {
            const read = adapter.cpu.readHooks[address];
            let latched = 0;
            adapter.cpu.readHooks[address] = register => {
                if (!timerStalled) latched = read ? read(register) : adapter.cpu.data[register];
                return latched;
            };
        }
    }
    const normalize = name => retro ? name : name.toLowerCase().replace(/^mcu\./, '');
    const wire = name => servo ? normalize(name) === servoPin : outputPins.includes(normalize(name));
    function sample() {
        const time = Number(board.getTime()) / 1000;
        if (servo) {
            const level = board.readPin(servoPin);
            if (previousLevel !== level) {
                if (level) {
                    rise = time;
                    if (scenario === 'timer-stall') timerStalled = true;
                } else if (rise !== undefined) {
                    pulses.push({start: rise, width: time - rise});
                    rise = undefined;
                }
                previousLevel = level;
            }
        } else {
            const scl = board.readPin(sclPin), sda = board.readPin(sdaPin);
            if (trace.at(-1)?.scl !== scl || trace.at(-1)?.sda !== sda) trace.push({scl, sda, time});
        }
    }
    function drive(original, name, mode, high) {
        if (wire(name) && !servo && !z80) assert.ok(mode !== 'pushpull' || !high, `Drove I²C ${name} high`);
        original(name, mode, high);
        if (wire(name)) sample();
    }
    if (lab) {
        const original = board.setPin.bind(board);
        board.setPin = (name, mode, high) => drive(original, name, mode, high);
    } else {
        const original = board.setPin.bind(board);
        adapter.attachBoard({
            advanceTo: time => board.advanceTo(time), dueDeviceDeadline: time => board.dueDeviceDeadline(time),
            readPin: name => (wire(name) || z80 && [sclPin, sdaPin].includes(name)) ? board.readPin(normalize(name)) : 0,
            setPin: (name, mode, high) => {
                if (wire(name)) drive(original, normalize(name), mode, high);
            }
        });
    }
    adapter.onSerial(byte => {output += String.fromCharCode(byte);});
    sample();
    // G-Pascal's 1 MHz ACK firmware takes several seconds to draw and send all eight OLED pages.
    const deadlineMs = profile === 'gpascal' && !lcd ? 10000 : 3000;
    try {
        lab?.target.run();
        for (let ms = 0; ms < deadlineMs; ms += 5) {
            if (lab) {
                if (lab.target.runFor(5_000_000) === 'halted' && !complete.test(output)) {
                    assert.fail(`LabWired stopped during ${scenario}: ${simulatorHalt}`);
                }
            } else adapter.advanceNs(5_000_000);
            if (servo) {
                minAngle = Math.min(minAngle, state.actualAngle);
                maxAngle = Math.max(maxAngle, state.actualAngle);
            }
            if (complete.test(output)) break;
        }
    } finally {
        lab?.adapter.sim.free();
    }

    const fault = held || ['timer-stall', 'missing', 'bad-id', 'page-nack'].includes(scenario);
    const frames = clockFrames(trace, true);
    const details = JSON.stringify({output, frameCount: frames.length, pulses,
        last: frames.at(-1)?.values.slice(0, 10), state: servo ? state.actualAngle : board.readPin(sclPin)});
    assert.match(output, fault ? /(?:[ -]ERROR| FAULT -\d+)\r?\n/m : /[ -]OK\r?\n/m, details);
    if (servo) {
        assert.equal(board.readPin(servoPin), 0);
        assert.equal(rise, undefined);
        if (fault) {
            assert.equal(pulses.length, 1, details);
            assert.ok(pulses[0].width < 30000, details);
            return {fault: scenario, released: true};
        }
        assert.equal(pulses.length, 24, details);
        for (const [i, pulse] of pulses.entries()) {
            assert.ok(Math.abs(pulse.width - (i < 12 ? 1000 : 2000)) < 14, details);
            if (i !== 0 && i !== 12) assert.ok(Math.abs(pulse.start - pulses[i - 1].start - 20000) < 14, details);
        }
        if (scenario === 'missing-signal') assert.equal(state.targetAngle, 90);
        else {
            assert.ok(Math.abs(state.targetAngle - 180) <= 2, details);
            assert.ok(minAngle < 60 && state.actualAngle - minAngle > 25, details);
        }
        return {output: output.trim(), pulses, minAngle, maxAngle};
    }
    if (held) {
        if (!bmp) {
            const display = board.getDeviceState(lcd ? 'lcd' : id);
            assert.equal(display.displayOn, false);
            if (lcd) assert.ok(display.text.every(row => !row.trim()));
            else assert.ok(display.fb.every(pixel => !pixel));
        }
        board.setControl('hold', 0);
        assert.deepEqual([board.readPin(sclPin), board.readPin(sdaPin)], [1, 1], details);
        return {fault: scenario, released: true};
    }
    assert.ok(board.readPin(sclPin) === 1 && board.readPin(sdaPin) === 1, details);
    for (const [i, frame] of frames.entries())
        assert.ok(frame.stop !== undefined || frames[i + 1]?.repeated, details);
    if (scenario === 'missing') {
        assert.deepEqual(frames.map(frame => frame.ack), [[1]], details);
        return {fault: 'address NACK'};
    }
    if (scenario === 'bad-id') {
        assert.deepEqual(frames.map(frame => frame.values), [[238, 208], [239, 0]], details);
        return {fault: 'wrong chip ID'};
    }
    if (scenario === 'page-nack') {
        assert.ok(injected);
        const data = frames.filter(frame => frame.values[1] === 64);
        assert.equal(data.length, 1, details);
        assert.equal(data[0].ack.at(-1), 1);
        assert.ok(state.fb.every(pixel => !pixel));
        return {fault: 'page data NACK'};
    }
    if (bmp) {
        assert.ok(Math.abs(voltage(id, 'vcc') - 3.3) < 0.05);
        assert.deepEqual(frames.filter(frame => frame.values[0] === writeAddress).map(frame => frame.values.slice(1)),
            [[208], [244, 39], [136], [144], [152], [247]], details);
        const reads = frames.filter(frame => frame.repeated);
        assert.deepEqual(reads.map(frame => frame.values.length - 1), [1, 8, 8, 8, 6], details);
        assert.equal(reads[0].values[1], 0x58);
        assert.equal(frames.at(-1).values[0], alternateAddress ? 238 : 236);
        assert.deepEqual(frames.at(-1).ack, [1]);
        assert.ok(frames[3].start - frames[2].stop >= 10000, details);
        return {output: output.trim(), temperature: -12.5, pressure: 98760, transactions: frames.length,
            ...(retro ? {i2cAddress: writeAddress / 2, measurementWaitUs: frames[3].start - frames[2].stop} : {})};
    }
    if (lcd) {
        const rows = board.getDeviceState('lcd').text.map(row => row.trimEnd());
        assert.deepEqual(rows, ['CRISPLIB', '  READY', 'ROW-THREE', '               EDGE!'], details);
        assert.ok(board.getDeviceState('lcd').displayOn, details);
        return {output: output.trim(), rows};
    }
    const pages = frames.filter(frame => frame.values[1] === 64);
    const expected = expectedOledFrame(sh1106);
    if (retro) assert.ok(Math.abs(voltage(id, 'vcc') - 3.3) < 0.05, details);
    assert.ok(state.displayOn && !state.inverted, details);
    assert.deepEqual(Array.from(state.fb), expected, details);
    assert.equal(pages.length, 8);
    assert.ok(frames.every(frame => frame.ack.every(bit => bit === 0)));
    for (const [page, frame] of pages.entries()) {
        const index = frames.indexOf(frame);
        assert.deepEqual(frames.slice(index - 3, index).map(({values}) => values[2]), [0xb0 + page, sh1106 ? 2 : 0, 0x10]);
        assert.deepEqual(frame.values.slice(2), expected.slice(page * 128, (page + 1) * 128));
    }
    return {output: output.trim(), pages: pages.length};
}

const results = {};
for (const scenario of requested.length ? requested : cases) results[scenario] = await replay(scenario);
if (results['cold-boot-1'] && results['cold-boot-2']) assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, part, results}));
