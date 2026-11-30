import stage from './code-example-stage.js';
import retro from './code-example-retro.js';
import hardware from './code-example-hardware.js';
import {CAD_ROBOT_EXAMPLES} from './bw-cad-robot-catalog.js';
import {MODELS} from './bw-sim/model/library-models.js';
import {normalizeDeviceId} from './example-bench.js';

export const codeExampleBasicProfile = example => example.language === 'basic' ?
    (example.profile === 'bbc' && example.engine === 'crispbasic' ? 'crispbasic' : example.profile) : undefined;

export const codeExampleMachines = example => [...new Set([
    ...(example.machines || []), ...(example.devices || []), example.machine, example.device, example.authored
].filter(Boolean).map(normalizeDeviceId))];

export const codeExampleSurfaces = example => [...new Set([
    ...(example.surfaces || []),
    ...(example.kind === 'stage' ? ['stage'] : []),
    ...(example.kind === 'simulator' ? ['simulator'] : []),
    ...(example.kind === 'circuit' || example.files?.circuit ? ['circuit'] : []),
    ...(example.language === 'nqc' ? ['robots'] : [])
])];

export const examplesForCode = [
    ...stage, ...retro, ...hardware,
    ...(process.env.BW_ENABLE_CAD ? CAD_ROBOT_EXAMPLES.map(example => ({
        id: example.id, key: `cad:${example.id}`, title: example.name, language: 'pseudocode',
        surfaces: ['cad', 'circuit', 'robots'], origin: 'cad'
    })) : []),
    ...MODELS.filter(example => example.example && !example.blocked).map(example => ({
        id: example.id || example.file, key: `robot:${example.id || example.file}`, title: example.title,
        machine: example.example.endsWith('.nqc') ? 'rcx' :
            /^ev3/i.test(example.example) ? 'ev3' : /^nxt/i.test(example.example) ? 'nxt' : 'spike',
        language: example.example.endsWith('.nqc') ? 'nqc' :
            example.example.endsWith('.blocks.json') ? 'blocks' : 'pseudocode',
        surfaces: ['robots'], origin: 'robots'
    }))
];
