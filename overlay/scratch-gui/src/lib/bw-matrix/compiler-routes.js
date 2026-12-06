// SPDX-License-Identifier: BSD-3-Clause
import {ackArtifactExportRoutes, ackInAppRoutes, ackRouteAvailable, ackUsesPackagedCompiler, ACK_PLATFORMS,
    ACK_SOURCE_LANGUAGES} from '../bw-lang/ack.js';
import {cowgolCompilerAvailable, cowgolInAppAvailable, isCowgolEmTarget, cowgolEmExportRoute,
    cowgolCompilerLabel, cowgolEm22BootRoutes, COWGOL_IN_APP_TARGETS, COWGOL_MACHINES}
    from '../bw-lang/cowgol-compile.js';

import {basicProfileAvailable, basicProfileName, basicProfilesFor} from './code-languages.js';
import {OPENSE_BASIC_PROFILE} from '../bw-machines/opense-code.js';
import {crispBasicAvrAvailable, crispBasicCpmAvailable, crispBasicSourceTargets} from '../crispbasic-compiler.js';
import {C8051_PARTS, C8051_ROUTES, routeLabel, routeRequirement, routeReadiness} from './c8051-routes.js';

const cowgol = Object.entries(COWGOL_MACHINES).map(([device, {label, targets}]) => ({
    label: 'Cowgol', machine: label, device,
    execution: targets.map(target => ({
        'z80-cpm': 'Z80 CP/M', 'i8080-cpm': '8080 CP/M', dos: 'DOS MZ',
        riscv32: 'RV32 ELF', eater6502: '65C02 ROM', atmega328p: 'AVR HEX',
        'arduino-nano': 'AVR HEX', atmega168p: 'AVR HEX'
    })[target]).join(' / '),
    available: () => targets.some(cowgolCompilerAvailable), requirement: 'Packaged WASM or configured Cowgol compiler'
}));

const ack = Object.entries(ACK_PLATFORMS).flatMap(([platform, machine]) =>
    ['c', ...Object.keys(ACK_SOURCE_LANGUAGES)].flatMap(lang => {
        const meta = ACK_SOURCE_LANGUAGES[lang];
        const language = meta?.language || lang;
        if ((meta?.targets && !meta.targets.includes(platform)) || (meta?.model && platform !== meta.model) ||
            (machine.languages && !machine.languages.includes(language))) return [];
        const info = {
            label: lang === 'c' ? 'ACK C' : lang === 'ack-basic' ? 'ACK BASIC' : `ACK ${ACK_SOURCE_LANGUAGES[lang].label}`,
            available: ({remoteImages} = {}) => (!machine.guest || remoteImages !== false) &&
                ackRouteAvailable(lang, machine.device, platform),
            requirement: ackUsesPackagedCompiler({lang, language, platform}) ?
                (machine.guest ? 'Packaged ACK WASM compiler · FreeDOS and CWSDPMI media' : 'Packaged ACK WASM compiler') :
                `Qualified ACK endpoint · ${platform}:${language}`
        };
        const stage = {...info, machine: 'None / In-app',
            execution: ['cpm', 'msdos86'].includes(platform) ? `${machine.label} console` : machine.label};
        return machine.device ? [
            {...info, machine: machine.label, device: machine.device, execution: machine.execution},
            ...(machine.requiresMachine ? [] : [stage])
        ] : [stage];
    })
);

const ackExports = ['c', ...Object.keys(ACK_SOURCE_LANGUAGES)].flatMap(lang =>
    ackArtifactExportRoutes(lang).map(route => ({
        label: `ACK ${lang === 'c' ? 'C' : ACK_SOURCE_LANGUAGES[lang].label.replace(/^ACK /, '')}`,
        machine: 'None / In-app',
        execution: `${route.label} ${route.format.toUpperCase()} download`,
        available: () => true,
        requirement: 'Packaged ACK WASM compiler'
    })));
const ackBoot = ackInAppRoutes('ack-em22').filter(route => route.bootDevice).map(route => ({
    label: 'ACK EM22', machine: 'None / In-app', execution: route.label,
    available: () => true, requirement: route.platform === 'cpm' ?
        'Packaged ACK WASM compiler and Z80 CP/M bench' : 'Packaged ACK WASM compiler and 8086 emulator'
}));

export const compilerMatrix = Object.freeze([
    {label: 'Pascal-P5 1.4', machine: 'None / In-app', execution: 'Edited Pascal source to P-code and Controller output',
        available: () => true, requirement: 'Packaged P5 compiler, P-machine and ACK EM44 Wasm host'},
    {label: 'Cowgol', machine: 'Scratch stage', execution: 'Checked Blocks subset', available: () => true,
        requirement: 'Built in'},
    ...COWGOL_IN_APP_TARGETS.map(target => ({
        label: 'Cowgol', machine: 'None / In-app',
        execution: {em22: 'EM22 console', em44: 'EM44 console', 'z80-cpm': 'Z80 CP/M console', 'i8080-cpm': '8080 CP/M console'}[target],
        available: () => cowgolInAppAvailable(target),
        requirement: isCowgolEmTarget(target) ? 'Packaged Cowgol and ACK WASM compilers' : 'Packaged WASM compiler'
    })),
    ...COWGOL_IN_APP_TARGETS.flatMap(target => {
        const route = cowgolEmExportRoute(target);
        return route ? [{
            label: `Cowgol ${target.toUpperCase()}`, machine: 'None / In-app',
            execution: `${route.label} ${route.format.toUpperCase()} download`,
            available: () => cowgolInAppAvailable(target), requirement: 'Packaged Cowgol and ACK WASM compilers'
        }] : [];
    }),
    ...cowgolEm22BootRoutes().map(({profile}) => ({
        label: 'Cowgol EM22', machine: 'None / In-app', execution: cowgolCompilerLabel(profile),
        available: () => cowgolCompilerAvailable('em22'), requirement: 'Packaged Cowgol and ACK WASM compilers and 8086 emulator'
    })),
    ...cowgol, ...ack, ...ackBoot, ...ackExports,
    // The 8051 C compile routes, labelled and gated by their capability records.
    ...C8051_ROUTES.map(route => ({
        label: `C (${routeLabel(route.id)})`, machine: 'STC 8051 parts', device: 'stc12c5a60s2',
        execution: '8051 firmware (Intel HEX)',
        available: ({localSdcc = false} = {}) => Object.keys(C8051_PARTS)
            .some(target => routeReadiness(route.id, {target}, {localSdcc}).ready),
        requirement: routeRequirement(route.id)
    })),
    {label: basicProfileName(OPENSE_BASIC_PROFILE), machine: 'ZX Spectrum 48K', device: 'zx48',
        execution: 'Run in Controller or download TAP',
        available: environment => basicProfileAvailable(basicProfilesFor('zx48')
            .find(profile => profile.id === OPENSE_BASIC_PROFILE), environment),
        requirement: 'On-demand zmakebas WebAssembly and OpenSE BASIC ROM'},
    {label: 'CrispBASIC', machine: 'Browser / Scratch stage', execution: 'WASM interpreter', available: () => true,
        requirement: 'Built in'},
    {label: 'CrispBASIC', machine: 'micro:bit project', device: 'microbit',
        execution: 'Browser WASM interpreter', available: () => true,
        requirement: 'Runs in the app. Connect Circuit can let it drive the circuit model.'},
    {label: 'CrispBASIC', machine: 'Raspberry Pi Pico', device: 'pico', execution: 'PicoBB firmware and portable BASIC library',
        available: ({remoteImages}) => remoteImages, requirement: 'PicoBB machine image'},
    ...basicProfilesFor(null).filter(profile => profile.ackTarget).map(profile => ({
        label: basicProfileName(profile.id), machine: 'None / In-app',
        execution: 'Compile and run from BASIC', available: () => basicProfileAvailable(profile),
        requirement: 'Packaged CrispBASIC and ACK Wasm compilers'
    })),
    ...crispBasicSourceTargets.map(route => ({
        label: route.compact ? 'CrispBASIC → C89' : 'CrispBASIC → C99', machine: route.label,
        device: route.devices[0], execution: 'Generate C for a native build', available: () => true,
        requirement: `Built-in source compiler · crispbasic compile --target ${route.id}`
    })),
    {label: 'CrispBASIC → C89', machine: 'CP/M (8080)', device: 'z80', execution: 'Run native .COM',
        available: () => crispBasicCpmAvailable('z80'), requirement: 'Packaged ACK WASM compiler'},
    {label: 'CrispBASIC → C89', machine: 'None / In-app', execution: '8080 CP/M console',
        available: () => crispBasicCpmAvailable(null), requirement: 'Packaged ACK WASM compiler'},
    {label: 'CrispBASIC → C99', machine: 'Arduino Uno / ATmega328P', device: 'arduino-uno', execution: 'Run AVR firmware',
        available: () => crispBasicAvrAvailable('arduino-uno'), requirement: 'Binary64 AVR compiler (BW_CRISPBASIC_AVR_ENDPOINT)'}
]);
