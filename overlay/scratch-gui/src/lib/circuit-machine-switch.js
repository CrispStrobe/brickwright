// SPDX-License-Identifier: BSD-3-Clause

const controllers = {
    stc12c5a60s2: {kind: 'mcu', volts: 5, pins: ['vcc', 'gnd']},
    stc12c5a16s2: {kind: 'mcu', volts: 5, pins: ['vcc', 'gnd']},
    stc15f2k60s2: {kind: 'stc15_mcu', volts: 5, pins: ['vcc', 'gnd']},
    stc15w408as: {kind: 'stc15w408as', volts: 5, pins: ['vcc', 'gnd']},
    stc89c52rc: {kind: 'mcu', volts: 5, pins: ['vcc', 'gnd']},
    'arduino-uno': {kind: 'arduino_uno', volts: 5, pins: ['5v', 'gnd']},
    'arduino-nano': {kind: 'arduino_nano', volts: 5, pins: ['5v', 'gnd']},
    'arduino-mega': {kind: 'arduino_mega', volts: 5, pins: ['5v', 'gnd']},
    atmega328p: {kind: 'atmega328p', volts: 5, pins: ['vcc', 'gnd']},
    atmega168p: {kind: 'atmega168p', volts: 5, pins: ['vcc', 'gnd']},
    pico: {kind: 'pi_pico', volts: 3.3, pins: ['3v3', 'gnd_1']},
    esp8266: {kind: 'esp8266', volts: 3.3, pins: ['3v3', 'gnd']},
    microbit: {kind: 'microbit_breakout', volts: 3.3, pins: ['3v_l', 'gnd_l']},
    stm32f030: {kind: 'stm32f030', volts: 3.3, pins: ['vcc', 'gnd']},
    'kosmos-cp1': {kind: 'kosmos-cp1'},
    cardiac: {kind: 'cardiac'},
    kim1: {kind: 'kim-1'},
    microtronic: {kind: 'busch-microtronic'}
};
const controllerDevice = new Map(Object.entries(controllers).map(([device, entry]) => [entry.kind, device]));
controllerDevice.set('microbit', 'microbit');
controllerDevice.set('stc15f2k60s2', 'stc15f2k60s2');
const trainerKinds = new Set(['kosmos-cp1', 'cardiac', 'kim-1', 'busch-microtronic']);
const partDevice = (part, from) => {
    if (part.kind === 'mcu') {
        const legacyDevice = controllers[from]?.kind === 'mcu' ? from : 'stc12c5a60s2';
        return String(part.params?.device || legacyDevice).toLowerCase();
    }
    return controllerDevice.get(part.kind);
};
const normalized = pin => String(pin || '').toLowerCase();
const endpoint = (wire, side) => typeof wire[side] === 'string' ?
    {part: wire[side], terminal: wire[`${side}Terminal`]} : wire[side];
const copy = data => structuredClone(data);

function canRewire (circuit, chip, destination, pinMap, nets) {
    const old = controllers[partDevice(chip)];
    const next = controllers[destination];
    if (!old?.pins || !next?.pins || circuit.pcb || old.volts !== next.volts ||
        Number(circuit.vcc) !== next.volts || !pinMap.length) return null;
    const aliases = new Map(pinMap.map(({from, to}) => [normalized(from), normalized(to)]));
    // Only the controller's primary rail can move with it. For example, an
    // Arduino's 3.3 V peripheral supply cannot be moved onto the 5 V rail.
    const power = ['vcc', 'vdd', old.volts === 5 ? '5v' : '3v3', old.pins[0]];
    const ground = ['gnd', 'vss', old.pins[1]];
    if (['arduino_uno', 'arduino_nano', 'arduino_mega'].includes(chip.kind)) ground.push('gnd2', 'gnd3');
    if (chip.kind === 'microbit') power.push('3v');
    if (chip.kind === 'microbit_breakout') {
        power.push('3v_r');
        ground.push('gnd_r');
    }
    for (const terminal of power) aliases.set(terminal, next.pins[0]);
    for (const terminal of ground) aliases.set(terminal, next.pins[1]);
    const usedPins = new Set();
    const visited = new Set();
    for (const net of nets) {
        if (net.terminals.length < 2) continue;
        for (const end of net.terminals.filter(item => item.part === chip.id)) {
            const pin = normalized(end.terminal);
            const mapped = aliases.get(pin);
            if (!mapped || (usedPins.has(mapped) && !visited.has(pin))) return null;
            visited.add(pin);
            usedPins.add(mapped);
        }
    }
    for (const wire of circuit.wires) {
        for (const side of ['from', 'to']) {
            const end = endpoint(wire, side);
            if (end?.part !== chip.id) continue;
            const mapped = aliases.get(normalized(end.terminal));
            if (!mapped) return null;
            usedPins.add(mapped);
        }
    }
    return {aliases, pins: usedPins, connected: visited};
}

// Whole development boards: a program for one runs on the board itself, so an
// example for it needs nothing else in Circuit. Bare chips (STC, ATmega) need a
// supply and a seat and are left to their example benches.
const boardKinds = {'arduino-uno': 'arduino_uno', 'arduino-nano': 'arduino_nano',
    'arduino-mega': 'arduino_mega', pico: 'pi_pico'};

/**
 * The circuit an example without its own circuit should leave in Circuit: just
 * its machine's board. Null when the machine is not a whole board, or the
 * current circuit is already exactly that bare board.
 */
export function bareMachineCircuit (machine, current = null) {
    const kind = boardKinds[machine];
    if (!kind) return null;
    const parts = current?.parts || [];
    if (parts.length === 1 && parts[0].kind === kind && !(current.wires || []).length &&
        !(current.holeWires || []).length) return null;
    return {vcc: 5, parts: [{id: 'board', kind, x: 220, y: 170, params: {}, terminals: []}], wires: []};
}

export function sketchBoardCircuit (machine, outputLed, inputButton) {
    const bareChip = machine === 'atmega168p' && outputLed;
    if (!machine?.startsWith('arduino-') && !bareChip) return null;
    const circuit = bareChip ? {vcc: 5, parts: [{id: 'board', kind: machine, x: 220, y: 170}], wires: []} :
        bareMachineCircuit(machine);
    if (!circuit) return null;
    // Omit an explicit terminal list so Circuit uses the board model's pads.
    delete circuit.parts[0].terminals;
    if (bareChip) {
        circuit.parts.push({id: 'power', kind: 'vcc', x: 130, y: 120}, {id: 'ground', kind: 'gnd', x: 130, y: 230});
        for (const pin of ['vcc', 'avcc']) {
            circuit.wires.push({from: 'power', fromTerminal: 'vcc', to: 'board', toTerminal: pin});
        }
        for (const pin of ['gnd', 'gnd2']) {
            circuit.wires.push({from: 'ground', fromTerminal: 'gnd', to: 'board', toTerminal: pin});
        }
    }
    if (inputButton) {
        circuit.parts.push({id: 'input-button', kind: 'button', x: 510, y: 240, params: {}});
        circuit.wires.push(
            {from: 'board', fromTerminal: inputButton, to: 'input-button', toTerminal: 'a'},
            {from: 'input-button', fromTerminal: 'b', to: 'board', toTerminal: 'gnd'}
        );
    }
    if (!outputLed) return circuit;
    circuit.parts.push(
        {id: 'output-resistor', kind: 'resistor', x: 510, y: 145, params: {ohms: 330}},
        {id: 'output-led', kind: 'led', x: 590, y: 145, params: {color: 'red'}}
    );
    circuit.wires.push(
        {from: 'board', fromTerminal: outputLed, to: 'output-resistor', toTerminal: 'a'},
        {from: 'output-resistor', fromTerminal: 'b', to: 'output-led', toTerminal: 'anode'},
        {from: 'output-led', fromTerminal: 'cathode', to: 'board', toTerminal: 'gnd'}
    );
    return circuit;
}

/**
 * What Circuit should hold after loading an example that brings no circuit:
 * a whole board's bare board, and for any other machine (STM32, a bare chip,
 * a CPU without pins) nothing at all — a bench left from an earlier example is
 * not part of this one. Null when Circuit already holds exactly that.
 */
export function exampleCircuitWithoutBench (machine, current = null) {
    if (boardKinds[machine]) return bareMachineCircuit(machine, current);
    const empty = !(current?.parts || []).length && !(current?.wires || []).length &&
        !(current?.holeWires || []).length;
    return empty ? null : {vcc: 5, parts: [], wires: [], holeWires: []};
}

export function planCircuitMachineSwitch (circuit, {from, to, pinMap = [], nets = []} = {}) {
    if (!circuit?.parts?.length) return null;
    const managed = circuit.parts.filter(part => controllerDevice.has(part.kind));
    // A trainer is a whole machine, not a chip on a bench: it cannot stay wired
    // in while Code targets a different machine, whichever machine Code thinks
    // it is leaving (a Cowgol or BASIC profile reports its own target, not the
    // trainer that was loaded into Circuit and Controller).
    const stale = managed.filter(part => {
        const device = partDevice(part, from);
        return device !== to && (device === from || (!from && managed.length === 1) || trainerKinds.has(part.kind));
    });
    if (!stale.length) return null;
    const staleIds = new Set(stale.map(part => part.id));
    const removed = copy(circuit);
    removed.parts = removed.parts.filter(part => !staleIds.has(part.id));
    removed.wires = removed.wires.filter(wire =>
        !['from', 'to'].some(side => staleIds.has(endpoint(wire, side)?.part)));
    if (stale.length !== 1 || managed.some(part => partDevice(part, from) === to)) return {removed};

    const [chip] = stale;
    const mapping = canRewire(circuit, chip, to, pinMap, nets);
    if (!mapping) return {removed};
    const spec = controllers[to];
    const rewired = copy(circuit);
    const replacement = rewired.parts.find(part => part.id === chip.id);
    const oldSeat = replacement.seat;
    const keepSeat = spec.kind === chip.kind && [...mapping.connected].every(pin => mapping.aliases.get(pin) === pin);
    replacement.kind = spec.kind;
    replacement.params = spec.kind === 'mcu' ? {device: to} : {};
    replacement.terminals = [...new Set([...mapping.pins, ...spec.pins])];
    for (const wire of rewired.wires) {
        for (const side of ['from', 'to']) {
            const end = endpoint(wire, side);
            if (end?.part !== chip.id) continue;
            const terminal = mapping.aliases.get(normalized(end.terminal));
            if (terminal) {
                wire[side] = {part: chip.id, terminal};
                delete wire[`${side}Terminal`];
            }
        }
    }
    if (oldSeat && !keepSeat) {
        delete replacement.seat;
        const board = rewired.parts.find(part => part.id === oldSeat.boardId);
        if (board) replacement.y = board.y - 170;
        for (const [terminal, hole] of Object.entries(oldSeat.leadMap)) {
            const pin = normalized(terminal);
            if (!mapping.connected.has(pin)) continue;
            rewired.wires.push({
                from: {part: chip.id, terminal: mapping.aliases.get(pin)},
                to: {board: oldSeat.boardId, hole}
            });
        }
    }
    return {removed, rewired};
}
