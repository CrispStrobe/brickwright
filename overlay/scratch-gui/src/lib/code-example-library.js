import stage from './code-example-stage.js';
import stageConsole from './code-example-stage-console.js';
import {stageCExamples} from './code-example-stage-c.js';
import arcadePseudocode from './code-example-arcade-pseudocode.js';
import machinePseudocode from './code-example-machine-pseudocode.js';
import gpioPseudocode from './code-example-pseudocode-pins.js';
import retro from './code-example-retro.js';
import ackFrontends from './code-example-ack-frontends.js';
import ackPdp11 from './code-example-ack-pdp11.js';
import ack8052 from './code-example-ack-8052.js';
import ackEm from './code-example-ack-em.js';
import gPascal from './code-example-gpascal.js';
import pascalP5Checksum from './code-example-pascal-p5.js';
import hardware from './code-example-hardware.js';
import z80C from './code-example-z80-c.js';
import {ackRouteAvailable} from './bw-lang/ack.js';
import spectrumC from './code-example-spectrum-c.js';
import smallercExamples from './code-example-smallerc.js';
import eater6502C from './code-example-eater6502-c.js';
import picoC from './code-example-pico-c.js';
import stcC from './code-example-stc-c.js';
import esp8266C from './code-example-esp8266-c.js';
import {arduinoSketchExamplesFor, riscvCExamplesFor} from './bw-asm/examples.js';
import {ARDUINO_SKETCH_BOARDS} from './bw-debug/arduino-sketch.js';
import unoBasic, {avrBoardBasic} from './code-example-uno-basic.js';
import atmega168pBasic from './code-example-atmega168p-basic.js';
import calliopeBasic from './code-example-calliope-basic.js';
import esp8266Basic from './code-example-esp8266-basic.js';
import pybadgeBasic from './code-example-pybadge-basic.js';
import spectrumBasic from './code-example-spectrum-basic.js';
import kim1Basic from './code-example-kim1-basic.js';
import riscvBasic from './code-example-riscv-basic.js';
import ack from './code-example-ack.js';
import boards from './code-example-board-gaps.js';
import runtimes from './code-example-runtime-gaps.js';
import {CAD_ROBOT_EXAMPLES} from './bw-cad-robot-catalog.js';
import {MODELS} from './bw-sim/model/library-models.js';
import {normalizeDeviceId} from './example-bench.js';
import {pythonCodeProfiles} from './python-code-profiles.js';
import {isCrispBasicConsoleRunProfile} from './crispbasic-compiler.js';

export const codeExampleBasicProfile = example => example.language === 'basic' ?
    (example.profile === 'bbc' && example.engine === 'crispbasic' ? 'crispbasic' : example.profile) : undefined;

export const codeExampleMachines = example => [...new Set([
    ...(example.machines || []), ...(example.devices || []), example.machine, example.device, example.authored
].filter(Boolean).map(normalizeDeviceId))];

/** Prefer the requested machine, then keep the editor machine if the example supports it. */
export const resolveCodeExampleTarget = (example, requested, current) => {
    const targets = codeExampleMachines(example);
    return [requested, current, example.machine, ...targets]
        .filter(Boolean).map(normalizeDeviceId).find(id => targets.includes(id)) || null;
};

export const codeExampleSurfaces = example => [...new Set([
    ...(example.surfaces || []),
    ...(example.kind === 'stage' ? ['stage'] : []),
    ...(example.kind === 'simulator' ? ['simulator'] : []),
    ...(example.kind === 'circuit' || example.files?.circuit ? ['circuit'] : []),
    ...(example.language === 'nqc' ? ['robots'] : [])
])];

export const codeExampleLanguages = example => codeExampleLanguagesForMachine(example);

export function codeExampleLanguagesForMachine (example, machine) {
    const {language} = example;
    if (!language) return example.files?.program ? ['pseudocode'] : [];
    const alternate = {python: 'micropython', micropython: 'python'}[language];
    if (!alternate) return [language];

    // A board can expose the same interpreter through both editor tabs.
    // Scope the alias to a supported example machine to keep board APIs out of Skulpt.
    const machines = codeExampleMachines(example).filter(target => !machine || machine === target);
    const sharesRuntime = machines.some(target => {
        const authored = pythonCodeProfiles(language, target, false)[0];
        return authored && authored.id === pythonCodeProfiles(alternate, target, false)[0]?.id;
    });
    return sharesRuntime ? [language, alternate] : [language];
}

export function matchesCodeExampleScope (example, {machine, language, tags = [], basicProfile, runProfile,
    riscvCompiler}) {
    const targets = codeExampleMachines(example);
    const surfaces = codeExampleSurfaces(example);
    const stage = !targets.length && (surfaces.includes('stage') || example.source && !surfaces.length);
    const profile = codeExampleBasicProfile(example);
    return (!machine || (machine === 'stage' ? stage : targets.includes(machine))) &&
        (!language || codeExampleLanguagesForMachine(example, machine).includes(language)) &&
        tags.every(tag => surfaces.includes(tag)) &&
        (!basicProfile || !profile || profile === basicProfile) &&
        (!runProfile || example.runProfile === runProfile || (!example.runProfile && !isCrispBasicConsoleRunProfile(runProfile))) &&
        (!riscvCompiler || !example.riscvCompiler || example.riscvCompiler === riscvCompiler);
}

export function groupCodeExamples (examples, getTitle) {
    const groups = new Map();
    for (const example of examples) {
        const title = getTitle(example);
        const key = title.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
        if (!groups.has(key)) groups.set(key, {key, title, variants: []});
        groups.get(key).variants.push(example);
    }
    return [...groups.values()];
}

const asCStarter = ({id, label, labelDe, source}, route, runProfile) => ({
    id, title: {en: label, de: labelDe}, source, language: 'c', kind: 'simulator',
    routes: [route], runProfile, confirmReplace: true
});

const arduinoStarters = new Map();
for (const machine of Object.keys(ARDUINO_SKETCH_BOARDS)) {
    for (const example of arduinoSketchExamplesFor(machine)) {
        if (!arduinoStarters.has(example.id)) {
            arduinoStarters.set(example.id, {
                ...asCStarter(example, 'arduino', 'bw-run-arduino-sketch'), machines: []
            });
        }
        arduinoStarters.get(example.id).machines.push(machine);
    }
}

const riscvStarters = riscvCExamplesFor('riscv32').map(example => ({
    ...asCStarter(example, 'shecc', 'bw-run-c-riscv'), machine: 'riscv32', riscvCompiler: example.route
}));

export const examplesForCode = [
    ...stage, ...stageConsole, ...stageCExamples, ...arcadePseudocode, ...gpioPseudocode, ...retro, ...ackFrontends, ...ackEm, ...gPascal, pascalP5Checksum, ...ack8052, ...ackPdp11,
    ...hardware, ...machinePseudocode, ...unoBasic, ...avrBoardBasic, ...atmega168pBasic, ...esp8266Basic, ...calliopeBasic,
    ...pybadgeBasic, ...riscvBasic, ...spectrumBasic, ...kim1Basic,
    ...z80C.filter(example => !example.routes.includes('ack:z80bench') || ackRouteAvailable('c', 'z80', 'z80bench')),
    ...spectrumC, ...smallercExamples, ...eater6502C,
    ...picoC, ...stcC, ...esp8266C,
    ...arduinoStarters.values(), ...riscvStarters,
    // Profile-coverage examples (one or two small programs per otherwise empty
    // run profile) sit beside the twelve-program galleries, marked so gallery
    // checks can count the galleries alone.
    ...[...ack, ...boards, ...runtimes].map(example => Object.assign(example, {coverage: 'profile'})),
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

// The authored galleries without the profile-coverage examples.
export const galleryExamplesForCode = examplesForCode.filter(example => example.coverage !== 'profile');

