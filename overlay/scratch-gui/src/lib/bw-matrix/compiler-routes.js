// SPDX-License-Identifier: BSD-3-Clause
import {ackArtifactExportRoutes, ackInAppRoutes, ackRouteAvailable, ackUsesPackagedCompiler, ACK_PLATFORMS,
    ACK_SOURCE_LANGUAGES} from '../bw-lang/ack.js';
import {cowgolCompilerAvailable, cowgolInAppAvailable, isCowgolEmTarget, cowgolEmExportRoute,
    cowgolCompilerLabel, cowgolEm22BootRoutes, COWGOL_IN_APP_TARGETS, COWGOL_MACHINES}
    from '../bw-lang/cowgol-compile.js';

import {basicProfileAvailable, basicProfileName, basicProfilesFor, codeLanguageRoutes,
    compiledBoardBasicCanRun, CRISPBASIC_SDL_ARCADE_ROUTE, pybadgeBasicSimulatorProfile, pybadgeTftSimulatorProfile} from './code-languages.js';
import {crispBasicCpmAvailable, crispBasicSourceTargets, CRISPBASIC_RISCV_PROFILE, crispBasicSpectrumProfile} from '../crispbasic-compiler.js';
import {CRISPBASIC_WASM_RUNS, CRISPBASIC_WASM_EXPORTS} from '../crispbasic-wasm-build.js';
import {ESP8266_BASIC_RUN_ACTION} from '../bw-debug/esp8266-basic-firmware.js';
import {AVR_BASIC_DEVICES, AVR_BASIC_RUN_ACTION} from '../bw-debug/avr-basic-firmware.js';
import {CALLIOPE_BASIC_RUN_ACTION} from '../bw-debug/calliope-basic-firmware.js';
import {MICROBIT_BASIC_FIRMWARE_ACTION, MICROBIT_BASIC_RUN_ACTION, MICROBIT_TFT_RUN_ACTION, MICROBIT_TFT_WIRED_RUN_ACTION} from '../bw-debug/microbit-basic-firmware.js';
import {OPENSE_BASIC_PROFILE} from '../bw-machines/opense-code.js';
import {C8051_PARTS, C8051_ROUTES, routeLabel, routeRequirement, routeReadiness} from './c8051-routes.js';
import {pascualTranslatorPath} from '../bw-lang/pascual-export.js';
import {llvmMosAvailable} from '../llvm-wasm/llvm-mos.js';
import {llvmPackRecord} from '../llvm-wasm/llvm-pack.js';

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
            requirement: (!machine.abi || ackUsesPackagedCompiler({lang, language, platform})) ?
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
    ...(llvmMosAvailable('eater6502') ? [{label: 'LLVM-MOS', machine: 'Ben Eater W65C02',
        device: 'eater6502', execution: 'Freestanding C to a 32 KiB ROM with W65C51 output',
        available: () => llvmMosAvailable('eater6502'),
        requirement: 'Separate optional LLVM-MOS pack, installed in Settings → Toolchains'}] : []),
    ...(llvmPackRecord() ? [{label: 'Clang (CrispLLVM)', machine: 'None / In-app',
        execution: 'Freestanding C and WASI console programs in C or C++20 in a browser Worker',
        available: () => Boolean(llvmPackRecord()),
        requirement: 'Optional CrispLLVM pack download (Clang/LLD WebAssembly, pinned release manifest)'}] : []),
    {label: 'Pascal-P5 1.4', machine: 'None / In-app', execution: 'Edited Pascal source to P-code and Controller output',
        available: () => true, requirement: 'Packaged P5 compiler, P-machine and ACK EM44 Wasm host'},
    {label: 'Pascual → C', machine: 'None / In-app',
        execution: 'Edited Pascal source to a desktop C project ZIP (make CC=clang, ./app)',
        available: () => Boolean(pascualTranslatorPath()),
        requirement: 'Packaged offline Pascual translator (Wasm worker, pinned by pascual-translator.lock.json)'},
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
    ...cowgolEm22BootRoutes().map(({profile, platform}) => ({
        label: 'Cowgol EM22', machine: 'None / In-app', execution: cowgolCompilerLabel(profile),
        available: () => cowgolCompilerAvailable('em22'),
        requirement: `Packaged Cowgol and ACK WASM compilers and ${platform === 'cpm' ? 'CP/M machine' : '8086 emulator'}`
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
    // The simulated home computers: their BASIC profiles run in the code pane's retro screen.
    ...[['cpc6128', 'Amstrad CPC 6128'], ['c64', 'Commodore 64']].flatMap(([device, machine]) =>
        basicProfilesFor(device).map(profile => ({label: basicProfileName(profile.id), machine, device,
            execution: profile.id === 'cpcbasic' ? 'CPCBasic interpreter with CPC screen' : 'chips emulator in the code pane',
            available: () => true,
            requirement: profile.id === 'cpc6128-basic' ? 'Amstrad ROMs you load once in this browser' :
                profile.id === 'cpcbasic' ? 'Built in' : 'Bundled open ROMs and chips WebAssembly core'}))),
    {label: 'CrispBASIC', machine: 'Scratch stage / In-app', execution: 'WASM interpreter', available: () => true,
        requirement: 'Built in'},
    {...CRISPBASIC_SDL_ARCADE_ROUTE, machine: 'Scratch stage / In-app',
        execution: 'Run on a 160 × 120 Controller display with D-pad and A/B input',
        available: environment => codeLanguageRoutes('basic', null, environment)
            .some(route => route.id === CRISPBASIC_SDL_ARCADE_ROUTE.id && route.available)},
    ...[...CRISPBASIC_WASM_RUNS, ...CRISPBASIC_WASM_EXPORTS].map(route => ({
        ...route, machine: 'Scratch stage / In-app',
        available: environment => codeLanguageRoutes('basic', null, environment)
            .some(row => row.id === route.id && row.available)
    })),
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
    ...crispBasicSourceTargets.filter(route => AVR_BASIC_DEVICES.includes(route.id)).map(({id: device, label: machine}) => ({
        id: AVR_BASIC_RUN_ACTION, label: 'CrispBASIC', machine, device,
        execution: 'Compile HEX and run on the AVR simulator with serial in Controller',
        available: environment => codeLanguageRoutes('basic', device, environment)
            .some(route => route.id === AVR_BASIC_RUN_ACTION && route.available),
        requirement: 'Configured binary64 AVR GCC compiler service and toolchain access'
    })),
    {id: ESP8266_BASIC_RUN_ACTION, label: 'CrispBASIC', machine: 'NodeMCU ESP8266', device: 'esp8266',
        execution: 'Compile open-runtime firmware and run with Controller serial and circuit GPIO',
        available: environment => codeLanguageRoutes('basic', 'esp8266', environment)
            .some(route => route.id === ESP8266_BASIC_RUN_ACTION && route.available),
        requirement: 'Configured open-runtime Xtensa compiler service and toolchain access'},
    ...[
        [pybadgeBasicSimulatorProfile, 'Compile and run on the SAMD51 simulator with serial and GPIO in Controller'],
        [pybadgeTftSimulatorProfile, 'Compile and run on the SAMD51 simulator with its SPI TFT and serial in Controller']
    ].map(([profile, execution]) => ({...profile, machine: 'Adafruit PyBadge', execution,
        available: environment => codeLanguageRoutes('basic', profile.device, environment)
            .some(route => route.id === profile.id && route.available)})),
    {id: CALLIOPE_BASIC_RUN_ACTION, label: 'CrispBASIC · Calliope mini 1.x', machine: 'Calliope mini 1.x', device: 'calliopemini',
        execution: 'Run nRF51 firmware in LabWired with serial and ring-pad GPIO in Controller',
        available: environment => codeLanguageRoutes('basic', 'calliopemini', environment)
            .some(route => route.id === CALLIOPE_BASIC_RUN_ACTION && route.available),
        requirement: 'Configured Calliope compiler, toolchain access and bundled LabWired'},
    {id: MICROBIT_BASIC_FIRMWARE_ACTION, label: 'CrispBASIC → Intel HEX', machine: 'micro:bit V2', device: 'microbit',
        execution: 'Compile and download flashable firmware',
        available: environment => codeLanguageRoutes('basic', 'microbit', environment)
            .some(route => route.id === MICROBIT_BASIC_FIRMWARE_ACTION && route.available),
        requirement: 'Configured PlatformIO SDK compiler and toolchain access'},
    {id: MICROBIT_BASIC_RUN_ACTION, label: 'CrispBASIC · micro:bit V2', machine: 'micro:bit V2', device: 'microbit',
        execution: 'Run nRF52833 firmware in LabWired with serial in Controller',
        available: environment => codeLanguageRoutes('basic', 'microbit', environment)
            .some(route => route.id === MICROBIT_BASIC_RUN_ACTION && route.available),
        requirement: 'Configured PlatformIO SDK compiler, toolchain access and bundled LabWired'},
    {id: MICROBIT_TFT_RUN_ACTION, label: 'micro:bit V2 · External TFT and serial', machine: 'micro:bit V2', device: 'microbit',
        execution: 'Run nRF52833 firmware driving a simulated SPI TFT in Controller',
        available: environment => codeLanguageRoutes('basic', 'microbit', environment)
            .some(route => route.id === MICROBIT_TFT_RUN_ACTION && route.available),
        requirement: 'Configured micro:bit TFT SDK compiler and a LabWired engine with scheduled SPI chip select'},
    {id: MICROBIT_TFT_WIRED_RUN_ACTION, label: 'micro:bit V2 · Run wired TFT circuit', machine: 'micro:bit V2', device: 'microbit',
        execution: 'Run nRF52833 firmware that drives the ST7735R through the Circuit Editor wires',
        available: environment => codeLanguageRoutes('basic', 'microbit', environment)
            .some(route => route.id === MICROBIT_TFT_WIRED_RUN_ACTION && route.available),
        requirement: 'Configured wired TFT SDK compiler, bundled LabWired and a circuit with one ST7735R'},
    ...[['zx48', 'ZX Spectrum 48K'], ['zx128', 'ZX Spectrum 128K']].map(([device, machine]) => ({
        label: basicProfileName(crispBasicSpectrumProfile(device)), machine, device,
        execution: 'Compile, run in Controller or download a 16 KiB ROM',
        available: environment => codeLanguageRoutes('basic', device, environment)
            .some(route => route.id === crispBasicSpectrumProfile(device) && route.available),
        requirement: 'Bundled CrispBASIC compiler and hosted SDCC Z80'
    })),
    {label: basicProfileName(CRISPBASIC_RISCV_PROFILE), machine: 'RISC-V console', device: 'riscv32',
        execution: 'Compile and run on the RV32 emulator',
        available: environment => codeLanguageRoutes('basic', 'riscv32', environment)
            .some(route => route.id === CRISPBASIC_RISCV_PROFILE && route.available),
        requirement: 'Hosted RISC-V GCC · serial output in Debugger'},
    {label: 'CrispBASIC → C89', machine: 'CP/M (8080)', device: 'z80', execution: 'Run native .COM',
        available: () => crispBasicCpmAvailable('z80'), requirement: 'Packaged ACK WASM compiler'},
    {label: 'CrispBASIC → C89', machine: 'None / In-app', execution: '8080 CP/M console',
        available: () => crispBasicCpmAvailable(null), requirement: 'Packaged ACK WASM compiler'},
    {label: 'CrispBASIC → C99', machine: 'Arduino Uno / ATmega328P', device: 'arduino-uno', execution: 'Run AVR firmware',
        available: options => compiledBoardBasicCanRun('bbc-c99', 'arduino-uno', options), requirement: 'Binary64 AVR compiler (BW_CRISPBASIC_AVR_ENDPOINT)'}
]);
