// SPDX-License-Identifier: BSD-3-Clause
// View data for the Code IDE. The existing registries remain the authorities
// for dispatch and availability; this module neither loads a compiler nor
// turns a compiler-package entry into a runnable machine profile.
import {codeLanguageRoutes, codeProfileLanguages, codeProfileMachines, directCProfile}
    from './bw-matrix/code-languages.js';
import {basic6502Cpu} from './basic-6502-profiles.js';
import {cell} from './bw-matrix/capabilities.js';
import {asmRouteFor, asmTargetForDevice} from './bw-asm/assemble-route.js';
import {stcRunFor} from './bw-asm/stc-image.js';
import {crispBasicSourceTargets} from './crispbasic-compiler.js';
import {ACK_PLATFORMS, ACK_SOURCE_LANGUAGES, ackAvailableRoutes, ackUsesPackagedCompiler}
    from './bw-lang/ack.js';
import {ackWasmLanguagesByTarget} from './bw-lang/ack-packaged-profiles.js';
import {COWGOL_COMPILE_TARGETS, COWGOL_MACHINES, cowgolCompilerLocation}
    from './bw-lang/cowgol-compile.js';

const text = (id, en, de) => Object.freeze({id, en, de});
const compiler = Object.freeze({
    js: text('browser-js', 'In app · JavaScript', 'In der App · JavaScript'),
    wasm: text('browser-wasm', 'In app · WASM compiler', 'In der App · WASM-Compiler'),
    hosted: text('hosted', 'Compiler service', 'Compiler-Dienst'),
    mixed: text('browser-js-hosted', 'In-app source generation + compiler service',
        'Quelltexterzeugung in der App + Compiler-Dienst'),
    basicCpm: text('browser-js-wasm', 'In-app source generation + ACK WASM',
        'Quelltexterzeugung in der App + ACK-WASM'),
    none: text('none', 'No separate compiler', 'Kein separater Compiler'),
    selected: text('selected-toolchain', 'Selected target toolchain', 'Gewählte Ziel-Toolchain'),
    unavailable: text('unavailable', 'Compiler unavailable in this build', 'Compiler in diesem Build nicht verfügbar')
});
const execution = Object.freeze({
    browser: text('browser', 'Runs in the app', 'Läuft in der App'),
    simulator: text('simulator', 'Runs in the machine simulator', 'Läuft im Maschinen-Simulator'),
    hardware: text('hardware', 'Runs on the connected board', 'Läuft auf dem verbundenen Board'),
    guest: text('guest', 'Runs in the guest system', 'Läuft im Gastsystem'),
    artifact: text('artifact', 'Runs a loaded Wasm program in Controller', 'Führt ein geladenes Wasm-Programm im Controller aus'),
    conversion: text('conversion', 'Runs after conversion to Blocks', 'Läuft nach Umwandlung in Blöcke'),
    export: text('external-build', 'Build with the target toolchain', 'Mit der Ziel-Toolchain bauen'),
    build: text('build-only', 'Build only; no simulator route', 'Nur Erstellen; kein Simulator-Pfad'),
    catalog: text('catalog-only', 'Compiler package; no integrated Run route',
        'Compiler-Paket; kein integrierter Ausführen-Pfad'),
    basic: text('crispbasic-wasm', 'CrispBASIC WASM interpreter', 'CrispBASIC-WASM-Interpreter')
});
const sourceOutput = (format = 'source') => ({kind: 'source', format,
    ...text(`source:${format}`, format === 'source' ? 'Source program' : `${format} source`,
        format === 'source' ? 'Quellprogramm' : `${format}-Quelltext`)});
const targetOutput = format => ({kind: 'target-artifact', format: format || null,
    ...text(`artifact:${format || 'target'}`, format ? `.${format.toUpperCase()} target program` : 'Target program',
        format ? `.${format.toUpperCase()}-Zielprogramm` : 'Zielprogramm')});
const riscvOutput = () => ({kind: 'target-artifact', format: 'riscv-image',
    ...text('artifact:riscv-image', 'RISC-V program image', 'RISC-V-Programmabbild')});
const blocksOutput = () => ({kind: 'blocks', format: 'blocks', ...text('blocks', 'Blocks program', 'Blockprogramm')});
const ackLanguage = language => language === 'c' ? 'c' : ACK_SOURCE_LANGUAGES[language]?.language;
const sourceTarget = id => crispBasicSourceTargets.find(target => target.id === id);
const cowgolCompiler = target => {
    const location = cowgolCompilerLocation(target);
    return location === 'browser-wasm' ? compiler.wasm : location === 'hosted' ? compiler.hosted : compiler.unavailable;
};

function routeDetails (language, device, route, options) {
    const details = {compiler: compiler.none, output: sourceOutput(), execution: execution[route.kind],
        // A source map and a live adapter must establish stepping separately.
        // This is intentionally never inferred from a CPU or a WASM compiler.
        sourceDebug: ['export', 'build'].includes(route.kind) ? 'not-applicable' : 'adapter-required'};
    if (route.kind === 'artifact') return {...details, output: targetOutput('wasm')};
    if (route.id.startsWith('source:')) {
        const target = sourceTarget(route.id.slice(7));
        if (target) return {...details, compiler: compiler.js, output: sourceOutput(target.compact ? 'C89' : 'C99')};
    }
    if (route.id.startsWith('ack:')) {
        const platform = route.id.slice(4);
        const native = {platform, lang: language, language: ackLanguage(language)};
        return {...details, compiler: ackUsesPackagedCompiler(native) ? compiler.wasm : compiler.hosted,
            output: targetOutput(ACK_PLATFORMS[platform]?.format)};
    }
    if (language === 'cowgol' && Object.hasOwn(COWGOL_COMPILE_TARGETS, route.id)) {
        const spec = COWGOL_COMPILE_TARGETS[route.id];
        return {...details, compiler: cowgolCompiler(route.id),
            output: spec.format === 'c' ? sourceOutput('C') : targetOutput(spec.filename.split('.').pop())};
    }
    if (language === 'basic') {
        const cpu = basic6502Cpu(route.id);
        if (cpu) return {...details, output: sourceOutput(route.label),
            execution: text(route.id, `BASIC and ${cpu.label} in a local worker`,
                `BASIC und ${cpu.label} in einem lokalen Worker`)};
        if (route.id === 'crispbasic' || route.id === 'crispbasic-circuit') return {...details, output: sourceOutput('BBC BASIC'),
            execution: execution.basic, sourceDebug: 'unavailable'};
        if (route.id === 'crispbasic-cpm') return {...details, compiler: compiler.basicCpm, output: targetOutput('com')};
        if (route.id === 'bbc-c99' || route.id === 'bbc-c89') return {...details, compiler: compiler.mixed, output: targetOutput('hex')};
        return {...details, output: sourceOutput('BASIC')};
    }
    if (language === 'python' || language === 'micropython') {
        return {...details, output: sourceOutput(route.id === 'skulpt' ? 'Python' : 'MicroPython')};
    }
    if (language === 'javascript') return {...details, output: sourceOutput('JavaScript')};
    if (language === 'pseudocode' || (language === 'c' && route.id === 'direct-c' && !device)) {
        return {...details, compiler: compiler.js, output: blocksOutput()};
    }
    if (language === 'asm') {
        const native = (cell('asm', device) || cell('asm', asmTargetForDevice(device)))?.native;
        return {...details, compiler: asmRouteFor(device) === 'local' ? compiler.js : compiler.hosted,
            output: asmTargetForDevice(device) === 'riscv32' ? riscvOutput() : targetOutput(native?.artefact)};
    }
    if (language === 'c') {
        const direct = route.id === 'direct-c' ? directCProfile(device, options.remoteToolchains !== false) : null;
        const native = cell('c', device)?.native;
        // The supported STC request may be intercepted by the opted-in SDCC
        // WASM compiler. Its execution owner resolves that setting at build
        // time; a passive route view must not promise a hosted compiler.
        const host = direct && stcRunFor(direct.target) ? compiler.selected :
            ['smallerc', 'shecc'].includes(route.id) ? compiler.wasm : compiler.hosted;
        return {...details, compiler: host,
            output: route.id === 'shecc' ? riscvOutput() : targetOutput(direct?.format || native?.artefact)};
    }
    if (['fe', 'forth', 'tcl'].includes(language) && route.id === 'riscv32') {
        return {...details, compiler: compiler.hosted, output: riscvOutput()};
    }
    if (['cp1', 'cardiac', 'kim1', 'microtronic', 'nqc'].includes(language)) {
        return {...details, compiler: compiler.selected, output: targetOutput(null)};
    }
    return details;
}

/** Catalog views are discovery, never executable actions. `integrated` says
 * whether this language/target has an app route; `available` also applies its
 * current compiler/policy gates. Neither supplies runtime or hardware evidence.
 * Source exports are integrated generation routes and still need a later build.
 */
function buildTargets (language, options) {
    if (language === 'basic') return crispBasicSourceTargets.map(target => ({
        id: target.id, label: target.label, devices: [...target.devices], integrated: true, available: true,
        compiler: compiler.js, output: sourceOutput(target.compact ? 'C89' : 'C99'),
        execution: execution.export, sourceDebug: 'not-applicable'
    }));
    const ack = ackLanguage(language);
    if (ack) {
        const available = new Set(ackAvailableRoutes(language).map(route => route.platform));
        return Object.entries(ackWasmLanguagesByTarget).filter(([, languages]) => languages.includes(ack))
            .map(([id]) => {
                const profile = ACK_PLATFORMS[id];
                const integrated = Boolean(profile && (!profile.languages || profile.languages.includes(ack)));
                return {id, label: profile?.label || id, devices: profile ? [profile.device] : [],
                    integrated, available: integrated && available.has(id) && (!profile.guest || options.remoteImages !== false),
                    compiler: compiler.wasm,
                    output: targetOutput(profile?.format), execution: integrated ? execution.simulator : execution.catalog,
                    sourceDebug: 'not-applicable'};
            });
    }
    if (language === 'cowgol') return Object.entries(COWGOL_COMPILE_TARGETS).map(([id, spec]) => {
        const devices = Object.entries(COWGOL_MACHINES).filter(([, machine]) => machine.targets.includes(id))
            .map(([device]) => device);
        const host = cowgolCompiler(id);
        const integrated = devices.length > 0;
        return {id, label: spec.toolchain, devices, integrated,
            available: integrated && host.id !== 'unavailable', compiler: host,
            output: spec.format === 'c' ? sourceOutput('C') : targetOutput(spec.filename.split('.').pop()),
            execution: spec.format === 'c' ? execution.export : integrated ? execution.simulator : execution.catalog,
            sourceDebug: 'not-applicable'};
    });
    return [];
}

/** Fresh, JSON-friendly view data for every editor language. Keep `routes`
 * identical to the existing profile registry: a catalog-only target must not
 * create a Run button. The attached IDE session is the debug authority.
 */
export function codeIdeRouteSummary (language, device = null, options = {}) {
    const machine = codeProfileMachines.find(candidate => candidate.id === device);
    return {language, device,
        languageLabel: codeProfileLanguages.find(candidate => candidate.id === language)?.label || language,
        deviceLabel: device ? text(device, machine?.label || device, machine?.label || device) :
            text('in-app', 'Scratch stage / In app', 'Scratch-Bühne / In der App'),
        routes: codeLanguageRoutes(language, device, options).map(route => ({
            ...route, available: route.available !== false, ...routeDetails(language, device, route, options)
        })),
        buildTargets: buildTargets(language, options)};
}
