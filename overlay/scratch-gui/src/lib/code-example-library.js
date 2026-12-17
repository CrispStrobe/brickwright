import {modernExamples, tapeExamples} from './code-example-electron.js';
import {basicIIEditions} from './bw-basic/electron-basic-ii.js';
import stage from './code-example-stage.js';
import {codeExampleLlvm, codeExampleMikeos} from './code-example-llvm.js';
import retroBasic from './code-example-retro-basic.js';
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
import pascalP5Console from './code-example-pascal-p5-console.js';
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
import microbitMatrixBasic, {microbitTftLessons, microbitTftWiredLessons} from './code-example-microbit-matrix-basic.js';
import spectrumBasic from './code-example-spectrum-basic.js';
import kim1Basic from './code-example-kim1-basic.js';
import riscvBasic from './code-example-riscv-basic.js';
import ack from './code-example-ack.js';
import boards from './code-example-board-gaps.js';
import runtimes from './code-example-runtime-gaps.js';
import {CAD_ROBOT_EXAMPLES} from './bw-cad-robot-catalog.js';
import {MODELS} from './bw-sim/model/library-models.js';
import {circuitGalleryExample, isDrawingOnlyExample, normalizeDeviceId, resolveExampleBench} from './example-bench.js';
import {resolveCodeTarget} from './code-source-document-record.js';
import {pythonCodeProfiles} from './python-code-profiles.js';
import {crispLibFirmwareEdition} from './crisplib-example-gallery.js';
import {isCrispBasicConsoleRunProfile} from './crispbasic-compiler.js';

export function describeCircuitFirmware (example) {
    if (!example.files?.circuit || example.files.program) return example;
    const edition = crispLibFirmwareEdition(example);
    if (!edition) return example;
    return {...example, groupId: `crisplib-${edition.family}`, groupTitle: edition.title,
        firmwareLanguage: edition.language, firmwareLabel: edition.label};
}

/** The boards come from admitted example targets, including the authored bench. */
export function codeExampleBoardChoices (variants) {
    if (!variants.every(example => !example.sourceLocale && codeExampleSurfaces(example).includes('circuit'))) return [];
    return [...new Set(variants.flatMap(example => example.files?.rom && !example.files?.program ?
        circuitGalleryExample(example)?.targets || [] : codeExampleMachines(example)))];
}

const stringList = value => Array.isArray(value) ? value.filter(item => typeof item === 'string') : [];

const galleryTarget = id => {
    const target = normalizeDeviceId(typeof id === 'string' ? id : '');
    return ['scratch-stage', 'in-app'].includes(target) ? 'stage' : resolveCodeTarget(target);
};

const declaredTargets = example => [
    ...stringList(example.machines), ...stringList(example.devices), example.machine, example.device, example.authored
].map(galleryTarget).filter(Boolean);

export const codeExampleBasicProfile = example => example.language === 'basic' ?
    (example.profile === 'bbc' && example.engine === 'crispbasic' ? 'crispbasic' : example.profile) : undefined;

export const codeExampleMachines = example => {
    const targets = [...new Set(declaredTargets(example))].filter(target => target !== 'stage');
    const authored = galleryTarget(example.authored || example.device || example.machine);
    const refused = Object.keys(example.transformRefused || {}).map(galleryTarget);
    return targets.filter(target => !refused.includes(target) &&
        (!authored || authored === 'stage' || !(example.files?.circuit || example.files?.program) || target === authored ||
            !resolveExampleBench(example, target, authored).error));
};

const declaresStage = example => declaredTargets(example).includes('stage');

const refusedTarget = (example, target) =>
    Object.keys(example.transformRefused || {}).some(id => galleryTarget(id) === target);

export const codeExampleSupportsStage = example => {
    if (refusedTarget(example, 'stage')) return false;
    if (declaresStage(example)) return true;
    if (declaredTargets(example).length) return false;
    const surfaces = codeExampleSurfaces(example);
    return surfaces.includes('stage') || Boolean(example.source && !surfaces.length) ||
        Boolean(example.deviceOnly && example.files?.program && example.files?.controller && !example.files.circuit);
};

/** Prefer the requested machine, then keep the editor machine if the example supports it. */
export const resolveCodeExampleTarget = (example, requested, current) => {
    const requestedTarget = galleryTarget(requested);
    const targets = codeExampleMachines(example);
    if (requestedTarget) return targets.includes(requestedTarget) ? requestedTarget : null;
    const currentTarget = galleryTarget(current);
    if ((!currentTarget || currentTarget === 'stage') && codeExampleSupportsStage(example)) return null;
    return [currentTarget, example.authored, example.machine, example.device, ...targets]
        .map(galleryTarget).find(id => targets.includes(id)) || null;
};

/** Drawings without a machine can open unfiltered. A machine filter is explicit. */
export function codeExampleAcceptsTarget (example, target) {
    const id = galleryTarget(target);
    if (!id) return !declaredTargets(example).length || codeExampleSupportsStage(example) ||
        codeExampleMachines(example).length > 0;
    return id === 'stage' ? codeExampleSupportsStage(example) : codeExampleMachines(example).includes(id);
}

/** Resolve the interpreter and destination together when a language filter is explicit. */
export function codeExampleForSelection (example, requested, current, language, filterLanguage = false) {
    if (!codeExampleAcceptsTarget(example, requested) || typeof example.source !== 'string' ||
        language === example.language) return {example, machine: requested};

    const canUseLanguage = machine => codeExampleLanguagesForMachine(example, machine || 'stage').includes(language);
    const target = resolveCodeExampleTarget(example, requested, current);
    if (canUseLanguage(target)) return {example: {...example, language}, machine: requested};

    if (!requested && filterLanguage) {
        const compatible = codeExampleMachines(example).find(canUseLanguage);
        if (compatible) return {example: {...example, language}, machine: compatible};
    }
    return {example, machine: requested};
}

/** Keep other machine variants when only part of a library entry duplicates a starter. */
export function codeExampleDuplicatesAsmStarter (example, target, hasStarter) {
    if (example.language !== 'asm' || example.asmStarter) return false;
    const targets = codeExampleMachines(example);
    const requested = galleryTarget(target);
    const relevant = requested ? targets.filter(id => id === requested) : targets;
    return relevant.length > 0 && relevant.every(id => hasStarter(example, id));
}

export const codeExampleSurfaces = example => [...new Set([
    ...stringList(example.surfaces),
    ...(example.kind === 'stage' || declaredTargets(example).includes('stage') ? ['stage'] : []),
    ...(example.kind === 'simulator' || (example.files?.controller && !example.files.circuit) ? ['simulator'] : []),
    ...(example.kind === 'circuit' || example.files?.circuit ? ['circuit'] : []),
    ...(example.language === 'nqc' ? ['robots'] : [])
])];

export const codeExampleLanguages = example => codeExampleLanguagesForMachine(example);

export function codeExampleLanguagesForMachine (example, machine) {
    const {language} = example;
    if (example.firmwareLanguage) return [example.firmwareLanguage];
    if (!language) return example.files?.program && !isDrawingOnlyExample(example) ? ['pseudocode'] : [];
    const alternate = {python: 'micropython', micropython: 'python'}[language];
    if (!alternate) return [language];

    // A board can expose the same interpreter through both editor tabs.
    // Scope the alias to a supported example machine to keep board APIs out of Skulpt.
    const requestedTarget = galleryTarget(machine);
    const machines = typeof example.source === 'string' ?
        codeExampleMachines(example).filter(target => !requestedTarget || requestedTarget === target) : [];
    const sharesRuntime = machines.some(target => {
        const authored = pythonCodeProfiles(language, target, false)[0];
        return authored && authored.id === pythonCodeProfiles(alternate, target, false)[0]?.id;
    });
    return sharesRuntime ? [language, alternate] : [language];
}

export function matchesCodeExampleScope (example, {machine, language, tags = [], basicProfile, runProfile,
    riscvCompiler, includeBasicDialects = false}) {
    const profile = codeExampleBasicProfile(example);
    if ((basicProfile && profile && profile !== basicProfile) ||
        (riscvCompiler && example.riscvCompiler && example.riscvCompiler !== riscvCompiler) ||
        (runProfile && example.runProfile !== runProfile &&
            (example.runProfile || isCrispBasicConsoleRunProfile(runProfile)))) return false;
    const requestedLanguage = includeBasicDialects && language === 'basic' && (example.language || example.firmwareLanguage) === 'ack-basic' ?
        'ack-basic' : language;
    if (requestedLanguage && !codeExampleLanguagesForMachine(example, machine).includes(requestedLanguage)) return false;

    if (!codeExampleAcceptsTarget(example, machine)) return false;
    if (!tags.length) return true;
    const surfaces = codeExampleSurfaces(example);
    return tags.some(tag => surfaces.includes(tag));
}

const searchable = text => String(text ?? '').normalize('NFKD').replace(/\p{M}/gu, '')
    .toLowerCase().replace(/ß/g, 'ss').replace(/[-_:/]+/g, ' ');

export function matchesCodeExampleSearch (query, fields) {
    const terms = searchable(query).trim().split(/\s+/).filter(Boolean);
    const haystack = fields.filter(field => typeof field === 'string').map(searchable).join(' ');
    return terms.every(term => haystack.includes(term));
}

export function codeExampleVariantKey (example) {
    return JSON.stringify([example.key || example.id, example.language, codeExampleMachines(example).sort(),
        codeExampleBasicProfile(example), example.runProfile, example.compilerTarget, example.riscvCompiler,
        example.origin, example.authored, example.device, example.connectCircuit, declaresStage(example),
        example.sourceLocale, example.resource?.edition, example.resource?.asset,
        stringList(example.routes).sort(), codeExampleSurfaces(example).sort(), example.files?.program, example.files?.circuit, example.files?.controller]);
}

export function groupCodeExamples (examples, getTitle, getGroupTitle = getTitle) {
    const groups = new Map();
    const seen = new Map();
    for (const example of examples) {
        const title = getTitle(example);
        const key = example.groupId || title.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
        if (!groups.has(key)) {
            groups.set(key, {key, title: getGroupTitle(example), variants: []});
            seen.set(key, new Map());
        }
        const identity = example.key || example.id ? codeExampleVariantKey(example) : example;
        const variants = seen.get(key);
        if (!variants.has(identity)) variants.set(identity, new Set());
        const sources = variants.get(identity);
        if (!sources.has(example.source)) {
            sources.add(example.source);
            groups.get(key).variants.push(example);
        }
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
                ...asCStarter(example, 'arduino', 'bw-run-arduino-sketch'), machines: [],
                sketchBoardOutput: example.serial === false, outputLed: example.outputLed, inputButton: example.inputButton
            });
        }
        arduinoStarters.get(example.id).machines.push(machine);
    }
}

const riscvStarters = riscvCExamplesFor('riscv32').map(example => ({
    ...asCStarter(example, 'shecc', 'bw-run-c-riscv'), machine: 'riscv32', riscvCompiler: example.route
}));

export const examplesForCode = [
    ...stage, ...codeExampleLlvm, ...codeExampleMikeos, ...retroBasic, ...modernExamples, ...tapeExamples(basicIIEditions), ...stageConsole, ...stageCExamples, ...arcadePseudocode, ...gpioPseudocode, ...retro, ...ackFrontends, ...ackEm, ...gPascal, pascalP5Checksum, ...pascalP5Console, ...ack8052, ...ackPdp11,
    ...hardware, ...machinePseudocode, ...unoBasic, ...avrBoardBasic, ...atmega168pBasic, ...esp8266Basic, ...calliopeBasic,
    ...pybadgeBasic, ...microbitMatrixBasic, ...microbitTftLessons, ...microbitTftWiredLessons, ...riscvBasic, ...spectrumBasic, ...kim1Basic,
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
