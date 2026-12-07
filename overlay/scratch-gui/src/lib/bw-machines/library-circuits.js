import {normalizeDeviceId} from '../example-bench.js';

const WIRED_TARGETS = {
    'eater6502-full-build': 'eater6502',
    'i8086-blink': 'i8086',
    'kim1-wired-io': 'kim1',
    'busch-microtronic-wired-io': 'microtronic'
};

export const CIRCUIT_LIBRARY_MACHINES = ['cardiac', 'cp1', 'eater6502', 'i8086', 'kim1', 'microtronic', 'z80'];

function romCircuitMachine (example) {
    const target = normalizeDeviceId(example.authored || example.device);
    if (target) {
        if (/^(eater6502|w65c02|6502)$/.test(target)) return 'eater6502';
        if (/^i?808[68]$/.test(target)) return 'i8086';
        return target === 'z80' ? target : null;
    }
    if (/^(eater6502-|aurora65-)/.test(example.id)) return 'eater6502';
    return /^z80-/.test(example.id) ? 'z80' : null;
}

export function libraryCircuitPrograms (index) {
    return index.flatMap(example => {
        const files = example.files;
        if (files?.cardiac) return [{id: example.id, title: example.title, machine: 'cardiac', codeOnly: !files.circuit}];
        if (!files?.circuit) return [];
        const machine = WIRED_TARGETS[example.id] || (files.cp1 ? 'cp1' :
            files.rom ? romCircuitMachine(example) : null);
        return machine ? [{id: example.id, title: example.title, machine}] : [];
    });
}
