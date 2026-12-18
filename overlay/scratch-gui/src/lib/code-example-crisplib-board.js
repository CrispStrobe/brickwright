// SPDX-License-Identifier: BSD-3-Clause
// Each map pairs the authored Uno pin IDs with the logical GPIO IDs in
// bw-board's portable profile. The same map rewrites the calls and the wires.
const identity = [2, 4, 5, 9, 10, 11, 12, 13, 18, 19];
const positions = ids => Object.fromEntries(identity.map((pin, index) => [pin, ids[index]]));
const arduinoPad = pin => pin < 14 ? `d${pin}` : `a${pin - 14}`;

const boards = {
    'arduino-uno': {kind: 'arduino_uno', voltage: 5, pin: positions(identity), pad: arduinoPad, power: '5v', ground: 'gnd2'},
    'arduino-nano': {kind: 'arduino_nano', voltage: 5, pin: positions(identity), pad: arduinoPad, power: '5v', ground: 'gnd2'},
    'arduino-mega': {kind: 'arduino_mega', voltage: 5, pin: positions([2, 4, 5, 9, 53, 51, 50, 52, 20, 21]),
        pad: pin => `d${pin}`, power: '5v', ground: 'gnd2'},
    pico: {kind: 'pi_pico', voltage: 3.3, pin: positions(identity), pad: pin => `gp${pin}`, power: '3v3', ground: 'gnd_1'},
    esp8266: {kind: 'esp8266', voltage: 3.3, pin: positions([0, 1, 3, 2, 15, 13, 12, 14, 4, 5]),
        pad: pin => `gpio${pin}`, power: '3v3', ground: 'gnd'},
    microbit: {kind: 'microbit_breakout', voltage: 3.3, pin: positions([0, 1, 2, 8, 12, 1, 2, 16, 0, 1]),
        pad: pin => `p${pin}`, power: '3v_l', ground: 'gnd_l'},
    stm32f030: {kind: 'stm32f030', voltage: 3.3, pin: positions([2, 4, 5, 17, 0, 7, 6, 9, 3, 10]),
        pad: pin => pin === 17 ? 'pb1' : `pa${pin}`, power: 'vcc', ground: 'gnd'},
    stc89c52rc: {kind: 'mcu', voltage: 5, pin: positions([10, 12, 13, 17, 18, 19, 20, 21, 22, 23]),
        pad: pin => `p${pin >> 3}.${pin & 7}`, power: 'vcc', ground: 'gnd'}
};
const matrixBenches = new Set(['max7219', 'max7219-chain', 'max7219-scroll']);
const fiveVoltI2cBenches = new Set(['pcf8574', 'hd44780', 'lcd20']);

const keypadPins = {
    'arduino-uno': 2, 'arduino-nano': 2, 'arduino-mega': 2, pico: 2, stm32f030: 0, stc89c52rc: 8
};

export function crispLibCircuitAvailability (bench) {
    const transformRefused = {z80: 'Z80 uses a separate native port fixture'};
    const targets = bench === 'keypad-4x4' ? Object.keys(keypadPins) : Object.keys(boards);
    if (bench === 'keypad-4x4') {
        transformRefused.microbit = 'The breakout has no two groups of four consecutive GPIO pins';
        transformRefused.esp8266 = 'The available GPIO pins cannot form two groups of four';
    }
    return {devices: [...targets, ...Object.keys(transformRefused)], targets, transformRefused};
}

const pinCount = {
    1: 1, 2: 1, 3: 1, 6: 1, 7: 3, 8: 2, 9: 2, 10: 2, 14: 2, 16: 2, 17: 2, 18: 2, 19: 2,
    22: 4, 26: 2, 27: 2, 29: 2, 30: 2, 32: 2, 33: 2, 35: 1, 48: 3, 49: 3, 50: 3
};
const packedBus = new Set([20, 21, 31, 36, 37]);

export function crispLibCircuitSupplyMv (device) {
    return Math.round(boards[device].voltage * 1000);
}

export function remapCrispLibArguments (device, service, args) {
    if (service === 51) return args.map(pin => pin - 2 + keypadPins[device]);
    if (service === 52 && args[1] === 5000) return [args[0], crispLibCircuitSupplyMv(device)];
    const map = boards[device].pin;
    const pin = value => map[value] ?? value;
    if (packedBus.has(service))
        return [pin(args[0] >> 7) * 128 + pin(args[0] & 127), ...args.slice(1)];
    return args.map((value, index) => index < (pinCount[service] || 0) ? pin(value) : value);
}

function levelShiftMatrix (data, controller, rail, translated) {
    const part = 'matrixLevel';
    data.parts.push({id: part, kind: '74hct245', x: controller.x + 185, y: controller.y + 110, params: {}});
    const ground = {part: 'GND', terminal: 'gnd'};
    const supply = {part: 'VCC', terminal: 'vcc'};
    const pad = terminal => ({part, terminal});
    const connect = (from, to) => data.wires.push({id: `level-${from.part}-${to.terminal}`, from, to});
    connect(supply, pad('vcc'));
    connect(supply, pad('dir'));
    connect(ground, pad('gnd'));
    connect(ground, pad('oeb'));
    for (let index = 0; index < translated.length; index++) {
        const terminal = translated[index];
        for (const wire of data.wires) {
            for (const side of ['from', 'to']) {
                const end = wire[side];
                if (end.part === controller.id && end.terminal === terminal) wire[side] = pad(`b${index}`);
            }
        }
        connect({part: controller.id, terminal}, pad(`a${index}`));
    }
    for (let index = translated.length; index < 8; index++) connect(ground, pad(`a${index}`));
    // Keep LOAD high on the 3.3 V side too while the host releases the GPIO.
    data.parts.push({id: 'matrixInputPull', kind: 'resistor', x: controller.x + 90, y: controller.y + 60,
        params: {ohms: 10000}});
    connect(rail, {part: 'matrixInputPull', terminal: 'a'});
    connect({part: controller.id, terminal: translated[0]}, {part: 'matrixInputPull', terminal: 'b'});
}

function shiftI2c (data, controller, rail, pins) {
    const id = 'i2cLevel';
    const terminal = name => ({part: id, terminal: name});
    const connect = (from, to) => data.wires.push({id: `${id}-${to.terminal}`, from, to});
    data.parts.push({id, kind: 'level_shifter4', x: controller.x + 185, y: controller.y - 85, params: {}});
    connect(rail, terminal('lv'));
    connect({part: 'VCC', terminal: 'vcc'}, terminal('hv'));
    connect({part: 'GND', terminal: 'gnd'}, terminal('gnd'));
    for (const [index, pin] of pins.entries()) {
        const channel = index + 1;
        for (const wire of data.wires) {
            for (const side of ['from', 'to']) {
                const end = wire[side];
                if (end.part === controller.id && end.terminal === pin) wire[side] = terminal(`hv${channel}`);
            }
        }
        connect({part: controller.id, terminal: pin}, terminal(`lv${channel}`));
    }
}

// These fixtures are direct part-to-part circuits. Use only pins actually
// wired by the example, since a breakout can reuse pads between examples.
export function reseatCrispLibCircuit (data, bench, device) {
    if (device === 'arduino-uno') return data;
    const availability = crispLibCircuitAvailability(bench);
    const refusal = availability.transformRefused[device];
    if (!availability.targets.includes(device)) throw new Error(refusal || 'No qualified wiring for this device');
    if (refusal || !Object.hasOwn(boards, device)) throw new Error(refusal || `Unsupported Circuit board: ${device}`);
    const board = boards[device];
    const controller = data.parts.find(part =>
        part.id === (bench === 'max7219-chain' ? 'avr' : 'uno') && part.kind === 'arduino_uno');
    if (!controller) throw new Error('The CrispLib circuit has no authored Uno');
    const translated = new Map([
        ['gnd', board.ground], ['gnd2', board.ground], ['5v', board.power],
        ...identity.map(pin => [arduinoPad(pin), board.pad(board.pin[pin])])
    ]);
    if (bench === 'keypad-4x4') {
        for (let i = 0; i < 8; i++) translated.set(`d${i + 2}`, board.pad(keypadPins[device] + i));
    }
    const used = new Set();
    const lowVoltage = board.voltage === 3.3;
    const keepFive = lowVoltage && (['motor', 'servo'].includes(bench) || matrixBenches.has(bench) || fiveVoltI2cBenches.has(bench));
    if (lowVoltage && !keepFive) data.vcc = 3.3;
    const rail = keepFive ? {part: 'controllerSupply', terminal: 'pos'} : {part: 'VCC', terminal: 'vcc'};
    if (keepFive) {
        data.parts.push({id: rail.part, kind: 'battery', x: controller.x - 110, y: controller.y - 100, params: {volts: 3.3}});
        data.wires.push({id: 'controller-supply-return', from: {part: rail.part, terminal: 'neg'},
            to: {part: 'GND', terminal: 'gnd'}});
    }
    for (const wire of data.wires) {
        for (const [side, other] of [['from', 'to'], ['to', 'from']]) {
            const pin = wire[side];
            if (pin.part !== controller.id) continue;
            const authored = pin.terminal;
            pin.terminal = translated.get(authored);
            if (!pin.terminal) throw new Error(`No ${device} pad for ${authored}`);
            used.add(pin.terminal);
            if (lowVoltage && authored === '5v') wire[other] = {...rail};
        }
    }
    if (lowVoltage) {
        // Sensor snapshots provide a separate 5 V feed for their authored Uno.
        data.parts = data.parts.filter(part => part.id !== 'unoSupply');
        data.wires = data.wires.filter(wire => wire.from.part !== 'unoSupply' && wire.to.part !== 'unoSupply');
    } else if (board.kind === 'mcu') {
        // The generic 8051 model derives its GPIO rails from bench VCC.
        // Keep 3.3 V sensor rails local on the two mixed-voltage fixtures.
        if (data.vcc === 3.3) {
            data.vcc = 5;
            data.parts.find(part => part.id === 'VCC').params.volts = 3.3;
        }
    }
    Object.assign(controller, {kind: board.kind, terminals: [...used]});
    if (board.kind === 'mcu') controller.params = {...controller.params, device};
    if (device === 'stm32f030') {
        controller.terminals.push('vcc2');
        data.wires.push({id: 'controller-vdda', from: {...rail}, to: {part: controller.id, terminal: 'vcc2'}});
    }
    if (keepFive && matrixBenches.has(bench)) {
        levelShiftMatrix(data, controller, rail, [10, 11, 13].map(pin => board.pad(board.pin[pin])));
    }
    if (keepFive && fiveVoltI2cBenches.has(bench)) shiftI2c(data, controller, rail, [19, 18].map(pin => board.pad(board.pin[pin])));
    return data;
}
