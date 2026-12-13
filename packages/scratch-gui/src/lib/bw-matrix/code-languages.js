import {C64_DEVICE, cell, CPC6128_DEVICE, deviceById, DEVICES, LANGUAGES, STATUS} from './capabilities.js';
import {basic6502Cpu} from '../basic-6502-profiles.js';
import {makeT} from '../bw-i18n.js';
import {OPENSE_BASIC_PROFILE} from '../bw-machines/opense-code.js';
import {PDP11_DEVICE} from '../bw-lang/ack-pdp11.js';
import {ACK_8052_DEVICE} from '../bw-lang/ack-8052.js';
import {ackAvailableRoutes, ackInAppRoutes, ackProfileLabel, ACK_SOURCE_LANGUAGES, isAckEm} from '../bw-lang/ack.js';
import {cowgolApplicationAvailable, COWGOL_APPLICATION_TARGETS, cowgolCompilerLabel, cowgolCompilerAvailable,
    cowgolInAppAvailable, cowgolEm22BootRoutes, COWGOL_IN_APP_TARGETS, COWGOL_MACHINES}
    from '../bw-lang/cowgol-compile.js';

import {asmRouteFor, asmTargetForDevice, cRouteFor} from '../bw-asm/assemble-route.js';
import {llvmPackRecord} from '../llvm-wasm/llvm-pack.js';
import {LLVM_ROUTE_ID, LLVM_PROFILES, DEFAULT_LLVM_PROFILE, llvmCxxAvailable} from '../llvm-wasm/llvm-route.js';
import {llvmMosAvailable} from '../llvm-wasm/llvm-mos.js';
import {llvmAvrAvailable} from '../llvm-wasm/llvm-avr.js';
import {llvmBasicAvailable, BASIC_LLVM_PROFILE} from '../llvm-wasm/llvm-basic.js';
import {llvmStm32Available, STM32_LLVM_ROUTE} from '../llvm-wasm/llvm-stm32.js';
import {DOS_SOURCE_LANGUAGES, OWNED_CONSOLE_EXECUTION} from '../code-source-document.js';
import {isSpectrumAssemblyTarget, SPECTRUM_C_PROFILE} from '../bw-asm/spectrum-assembly.js';
import {pybadgeBasicRunAvailable, PYBADGE_BASIC_PROFILE, PYBADGE_BASIC_RUN_ACTION, PYBADGE_TFT_RUN_ACTION} from '../bw-debug/pybadge-compile.js';
import {calliopeBasicRunAvailable, CALLIOPE_BASIC_PROFILE, CALLIOPE_BASIC_RUN_ACTION}
    from '../bw-debug/calliope-basic-firmware.js';
import {microbitBasicFirmwareAvailable, microbitBasicRunAvailable, microbitTftRunAvailable, microbitTftWiredRunAvailable, MICROBIT_BASIC_SOURCE_PROFILE,
    MICROBIT_BASIC_FIRMWARE_ACTION, MICROBIT_BASIC_RUN_ACTION, MICROBIT_TFT_RUN_ACTION, MICROBIT_TFT_WIRED_RUN_ACTION}
    from '../bw-debug/microbit-basic-firmware.js';
import {armRunFor} from '../bw-asm/arm-image.js';
import {esp8266BasicRunAvailable, ESP8266_BASIC_PROFILE, ESP8266_BASIC_RUN_ACTION} from '../bw-debug/esp8266-basic-firmware.js';
import {AVR_BASIC_DEVICES, AVR_BASIC_RUN_ACTION, avrBasicRunAvailable} from '../bw-debug/avr-basic-firmware.js';
import {KIM1_BASIC_PROFILE, KIM1_BASIC_RUN_ACTION, kim1BasicRunAvailable} from '../bw-machines/kim1-basic.js';
import {stcRunFor} from '../bw-asm/stc-image.js';
import {sketchBoardFor} from '../bw-debug/arduino-sketch.js';
import {machinePseudocodeProfileFor} from '../machine-pseudocode.js';
import {pythonCodeProfiles, usesMicrobitPythonSimulator} from '../python-code-profiles.js';
import {crispBasicAvrAvailable, crispBasicStcAvailable, crispBasicCpmAvailable, crispBasicConsoleLabel, crispBasicConsoleRoute, crispBasicConsoleTargets,
    crispBasicSourceTargets, CRISPBASIC_CPM_PROFILE, CRISPBASIC_RISCV_PROFILE,
    crispBasicSpectrumProfile, CRISPBASIC_SPECTRUM_TARGET} from '../crispbasic-compiler.js';
import {logoEmAvailable, logoEmLabel, logoEmProfile, logoEmTargets} from '../logo-compact-compiler.js';
import {CRISPBASIC_WASM_RUNS, CRISPBASIC_WASM_EXPORTS, crispBasicWasmBuildAvailable, crispBasicWasmRunAvailable}
    from '../crispbasic-wasm-build.js';

export const ACK_BASIC_PROFILE = 'ack-basic';

export const crispBasicSdlAvailable = () =>
    globalThis.crossOriginIsolated === true && typeof SharedArrayBuffer === 'function';

export const CRISPBASIC_SDL_ARCADE_ROUTE = Object.freeze({
    id: 'bw-basic-run-sdl-arcade',
    editorProfile: 'crispbasic-sdl',
    runAction: 'bw-basic-run-sdl-arcade',
    label: 'Run SDL in app with Arcade controls',
    kind: 'browser',
    requirement: 'Cross-origin isolated preview'
});

export const pybadgeBasicSimulatorProfile = Object.freeze({
    id: 'crispbasic-pybadge-uart',
    editorProfile: PYBADGE_BASIC_PROFILE,
    runAction: PYBADGE_BASIC_RUN_ACTION,
    device: 'pybadge',
    label: 'CrispBASIC · PyBadge simulator',
    kind: 'simulator',
    requirement: 'Configured PyBadge BASIC compiler, bundled LabWired assets and toolchain access'
});

export const pybadgeTftSimulatorProfile = Object.freeze({
    ...pybadgeBasicSimulatorProfile,
    id: PYBADGE_TFT_RUN_ACTION,
    runAction: PYBADGE_TFT_RUN_ACTION,
    label: 'PyBadge · TFT and serial'
});

export const elksBasicProfile = {id: 'elks-basic', device: 'i8086', dialect: 'elks', standalone: true};
export const mikeosBasicProfile = {id: 'mikeos-basic', device: 'i80386', dialect: 'mikeos', standalone: true,
    guestLibrary: 'mikeos-basic'};

export const gwBasicProfile = {
    id: 'gwbasic-dos', device: 'i8086', dialect: 'ms', standalone: true,
    guestLibrary: 'gwbasic-dos'
};

const sourceTargets = new Map(crispBasicSourceTargets.flatMap(route => route.devices.map(device => [device, route])));
const basicProfiles = [
    {id: 'basic-ii', device: 'acorn-electron', dialect: 'bbc', localRoms: true, standalone: true},
    {id: OPENSE_BASIC_PROFILE, device: 'zx48', dialect: 'sinclair', standalone: true, afterDefault: true, openSe: true},
    {id: 'bbc', device: 'z80', dialect: 'bbc'},
    {id: CRISPBASIC_CPM_PROFILE, device: 'z80', dialect: 'bbc', compiled: true, sourceTarget: 'cpm8080'},
    {id: 'ms', device: 'eater6502', dialect: 'ms'},
    {id: 'i8086', device: 'i8086', dialect: 'ms'},
    {id: 'i8086-dos', device: 'i8086', dialect: 'ms'},
    {id: 'i8086-ubasic', device: 'i8086', dialect: 'ms'},
    gwBasicProfile,
    mikeosBasicProfile,
    {id: 'pico-bbcbasic', device: 'pico', dialect: 'bbc', media: 'picobb-rp2040'},
    {id: 'pico-piccolo', device: 'pico', dialect: 'piccolo', media: 'piccolobasic-rp2040', standalone: true},
    {id: 'pico-stefan', device: 'pico', dialect: 'stefan', media: 'stefan-basic-rp2040', standalone: true},
    // PicoBB runs the portable library as BASIC source on its original firmware.
    {id: 'pico-crispbasic', device: 'pico', dialect: 'bbc', media: 'picobb-rp2040', standalone: true, library: 'crispbasic'},
    {id: 'bbc6502', dialect: 'bbc', standalone: true, inApp: true, inlineCpu: basic6502Cpu('bbc6502'),
        starter: `DIM code% 31
base%=7
FOR n%=base% TO base%+2 STEP 2
FOR pass%=0 TO 2 STEP 2
P%=code%
[OPT pass%
.entry
LDA #0
CPX #0
BEQ done
.again
CLC
ADC #n%
DEX
BNE again
.done
STA code%+31
RTS
]
NEXT
X%=6
PRINT USR(entry) AND 255
X%=10
CALL entry
PRINT code%?31
X%=0
PRINT USR(entry) AND 255
NEXT
END
`},
    {id: 'electron6502', dialect: 'bbc', standalone: true, inApp: true, inlineCpu: basic6502Cpu('electron6502'),
        starter: `10 REM One byte lights eight pixels
20 MODE 0
30 VDU 31,5,2
40 DIM code% 31
50 P%=code%
60 [OPT 2
70 LDA #134
80 JSR &FFF4
90 STX &70
100 STY &71
110 LDA #&FF
120 STA &3000
130 LDA #&81
140 STA &3001
150 STA &3002
160 RTS
170 ]
180 CALL code%
190 PRINT "Cursor ";?&70;" ";?&71
200 PRINT "Byte ";?&3000
210 END
`},
    {id: 'bbcw65c02', dialect: 'bbc', standalone: true, inApp: true, inlineCpu: basic6502Cpu('bbcw65c02'),
        starter: `DIM c% 63
FOR pass%=0 TO 2 STEP 2
P%=c%
[OPT pass%
.entry
STZ &70
SMB3 &70
BBS3 &70,ok
LDA #0
BRA finish
.ok LDA #41
INC A
.finish STA c%+63
RTS
]
NEXT
PRINT USR(entry) AND 255
PRINT c%?63
END
`},
    {id: 'bbcz80asm', dialect: 'bbc', standalone: true, inApp: true, inlineCpu: basic6502Cpu('bbcz80asm'),
        starter: `10 REM Z80. Return the low word in alternate HL.
20 DIM code% 31
30 n%=6
40 FOR pass%=0 TO 2 STEP 2
50 P%=code%
60 [OPT pass%
70 LD B,n%:LD HL,0:LD DE,7
80 .again ADD HL,DE:DJNZ again
90 EXX:LD HL,0:RET
100 ]
110 NEXT
120 PRINT USR(code%)
130 END
`},
    {id: 'crispbasic-sdl', dialect: 'bbc', standalone: true, inApp: true},
    // LLVM-08b: compiled CrispBASIC in the browser (CrispLLVM pack, WASI console).
    ...(llvmBasicAvailable() ? [{id: BASIC_LLVM_PROFILE, dialect: 'bbc', standalone: true, inApp: true, llvm: true, afterDefault: true}] : []),
    ...crispBasicConsoleTargets.map(ackTarget => ({id: `crispbasic-${ackTarget}`, dialect: 'bbc',
        standalone: true, inApp: true, ackTarget})),
    {id: CRISPBASIC_RISCV_PROFILE, device: 'riscv32', dialect: 'bbc', compiled: true, sourceTarget: 'riscv32'},
    {id: PYBADGE_BASIC_PROFILE, device: 'pybadge', dialect: 'bbc', compiled: true, sourceTarget: 'pybadge'},
    {id: MICROBIT_BASIC_SOURCE_PROFILE, device: 'microbit', dialect: 'bbc', compiled: true, sourceTarget: 'microbit-v2'},
    ...['zx48', 'zx128'].map(device => ({id: crispBasicSpectrumProfile(device), device, dialect: 'bbc', compiled: true,
        sourceTarget: CRISPBASIC_SPECTRUM_TARGET})),
    // The simulated home computers. Each profile belongs to its machine (the
    // machine x language logic): with the Scratch stage selected they are
    // "other machines", like OpenSE BASIC on the Spectrum. CPCBasic is a CPC
    // BASIC emulator too; it needs no ROMs, so it is the CPC's default.
    {id: 'cpcbasic', device: CPC6128_DEVICE, dialect: 'locomotive', standalone: true},
    {id: 'crispbasic-cpc', device: CPC6128_DEVICE, dialect: 'bbc', standalone: true},
    {id: 'compact-cpc', device: CPC6128_DEVICE, dialect: 'locomotive', standalone: true},
    {id: 'cpc6128-basic', device: CPC6128_DEVICE, dialect: 'locomotive', standalone: true},
    {id: 'c64-basic', device: C64_DEVICE, dialect: 'cbm', standalone: true},
    {id: 'compact-c64', device: C64_DEVICE, dialect: 'compact', standalone: true},
    {id: 'bbc-c99', device: 'pico', dialect: 'bbc', compiled: true},
    {id: 'bbc-c99', device: 'arduino-uno', dialect: 'bbc', compiled: true},
    {id: 'bbc-c99', device: 'atmega328p', dialect: 'bbc', compiled: true},
    // CrispBASIC's STC89C52RC profile is C89; it runs in the 8051 emulator
    // only with the user's local SDCC (crispBasicStcAvailable).
    {id: 'bbc-c89', device: 'stc89c52rc', dialect: 'bbc', compiled: true, afterDefault: true}
];

// A board with a compiler target but no integrated runtime still has an
// editor and a board-specific source export. It has no in-app interpreter.
// A later-added choice (afterDefault) does not displace that export as the
// machine's default.
const basicSourceProfiles = [...sourceTargets]
    .filter(([device]) => deviceById(device) &&
        !basicProfiles.some(profile => profile.device === device && !profile.afterDefault))
    .map(([device, target]) => ({id: `source:${target.id}`, device, dialect: 'bbc', compiled: true, sourceTarget: target.id}));

const browserBasicProfile = Object.freeze({id: 'crispbasic', dialect: 'bbc', browser: true, inApp: true});

// Boards whose controller bw-board's portable GPIO host can drive. On these the
// CrispBASIC interpreter runs against the simulated board and its Circuit
// through the portable GPIO library. Keep any existing default profile.
export const CRISPBASIC_CIRCUIT_PROFILE = 'crispbasic-circuit';
const circuitBasicControllers = {
    'arduino-uno': ['arduino_uno'],
    'arduino-nano': ['arduino_nano'],
    'arduino-mega': ['arduino_mega'],
    pico: ['pi_pico'],
    esp8266: ['esp8266'],
    microbit: ['microbit', 'microbit_breakout'],
    stm32f030: ['stm32f030'],
    stc89c52rc: ['mcu']
};
export const CIRCUIT_BASIC_DEVICES = Object.freeze(Object.keys(circuitBasicControllers));
const circuitBasicProfiles = new Map(Object.entries(circuitBasicControllers).map(([device, kinds]) => [device, Object.freeze({
    id: CRISPBASIC_CIRCUIT_PROFILE, device, controllerKinds: Object.freeze(kinds),
    dialect: 'bbc', browser: true, circuitHost: true, afterDefault: true})]));
export const isSpectrumDevice = device => device === 'zx48' || device === 'zx128';
/** Simulated home computers that offer BASIC and nothing else (no Blocks, no bench). */
export const RETRO_BASIC_MACHINES = Object.freeze([CPC6128_DEVICE, C64_DEVICE, 'acorn-electron']);

export const basicProfilesFor = device => {
    const matching = [...basicProfiles, ...basicSourceProfiles].filter(profile => device ? profile.device === device :
        profile.inApp);
    // Choices added later never become a machine's default (profiles[0]).
    if (circuitBasicProfiles.has(device)) matching.push(circuitBasicProfiles.get(device));
    const profiles = [...matching.filter(profile => !profile.afterDefault), ...matching.filter(profile => profile.afterDefault)];
    return device ? profiles : [...profiles, browserBasicProfile];
};

export const basicProfileFor = (device, preferred) => {
    const profiles = basicProfilesFor(device);
    return profiles.find(profile => profile.id === preferred) || (!device ? browserBasicProfile : profiles.find(profile => !profile.afterDefault) || profiles[0]);
};

// Native BASIC modes are also accessible from the profile chooser. Selecting
// one of these modes picks its machine, even when the document has no target.
export const basicProfileChoices = device => {
    const candidates = [...basicProfilesFor(device), {id: ACK_BASIC_PROFILE}, browserBasicProfile,
        ...[...basicProfiles, ...basicSourceProfiles].filter(profile => !profile.compiled || profile.sourceTarget)];
    return [...new Map(candidates.map(profile => [profile.id, profile])).values()];
};

export const basicProfileCompatible = (profile, device) =>
    Boolean(profile && (profile.id === ACK_BASIC_PROFILE ? ackBasicAvailable(device) :
        device ? profile.device === device : profile.inApp));

export const picoBasicProfileForDialect = dialect => basicProfiles.find(profile => profile.media && profile.dialect === dialect);

export function standaloneBasicDrafts (buffers) {
    return Object.fromEntries([...basicProfiles, elksBasicProfile].filter(profile => profile.standalone && buffers[profile.id] != null)
        .map(profile => [profile.id, buffers[profile.id]]));
}

/**
 * The stage and JavaScript profile names, in both languages (lib/bw-i18n.js).
 * The Code tab shows its own wording for these in the user's language
 * (L.noChips, L.codeInAppTarget, L[labelKey]); `label` is the module's
 * English default for any other reader, and `codeProfileLabel` gives the
 * same names in German.
 */
const CODE_PROFILE_L10N = {
    en: {
        stage: 'Scratch stage',
        stageInApp: 'Scratch stage / In-app',
        jsClassic: 'Classic JavaScript',
        jsConsole: 'JavaScript console'
    },
    de: {
        stage: 'Scratch-Bühne',
        stageInApp: 'Scratch-Bühne / In der App',
        jsClassic: 'Klassisches JavaScript',
        jsConsole: 'JavaScript-Konsole'
    }
};
export const codeProfileLabel = makeT(CODE_PROFILE_L10N);
const englishLabel = key => codeProfileLabel('en', key);

const run = (id, label, kind = 'simulator', available = true) => ({id, label, kind, available});
export function compiledWasmDisplayFor (language, device, basicProfile) {
    if (device) return null;
    if (language === 'cowgol') return 'console';
    return language === 'basic' && basicProfile === 'crispbasic-sdl' ? 'graphics' : null;
}

const basicLabels = {
    'basic-ii': 'Acorn Electron · BASIC II (32 KiB · ROMs / UEF)',
    [OPENSE_BASIC_PROFILE]: 'OpenSE BASIC · Spectrum 48K',
    [ACK_BASIC_PROFILE]: ACK_SOURCE_LANGUAGES[ACK_BASIC_PROFILE].label,
    bbc6502: 'BBC BASIC + NMOS 6502', bbcw65c02: 'BBC BASIC + W65C02',
    electron6502: 'Acorn Electron · BBC BASIC + 6502',
    bbcz80asm: 'BBC BASIC + Z80 (portable)',
    bbc: 'BBC BASIC (Z80)', ms: '6502 BASIC', i8086: '8086 BASIC (native)',
    'i8086-dos': '8086 BASIC (MS-DOS 2.0)', 'i8086-ubasic': 'uBASIC (DOS)',
    'mikeos-basic': 'MikeOS BASIC', 'gwbasic-dos': 'GW-BASIC (FreeDOS XT)', 'pico-bbcbasic': 'PicoBB BBC BASIC',
    'pico-piccolo': 'PiccoloBASIC', 'pico-stefan': 'Stefan’s BASIC', 'pico-crispbasic': 'CrispBASIC (PicoBB)',
    [CRISPBASIC_RISCV_PROFILE]: 'CrispBASIC · RISC-V',
    'source:pybadge': 'CrispBASIC · PyBadge (C99 source)',
    [MICROBIT_BASIC_SOURCE_PROFILE]: 'CrispBASIC · micro:bit V2',
    [crispBasicSpectrumProfile('zx48')]: 'CrispBASIC · Spectrum 48K ROM',
    [crispBasicSpectrumProfile('zx128')]: 'CrispBASIC · Spectrum 128K ROM',
    ...Object.fromEntries(basicSourceProfiles.map(({id, device}) => {
        const {label, compact} = sourceTargets.get(device);
        return [id, `CrispBASIC · ${label} (${compact ? 'C89' : 'C99'} source)`];
    })),
    crispbasic: 'CrispBASIC (in app)', cpcbasic: 'CPCBasic (Locomotive BASIC 1.1)', 'c64-basic': 'Commodore 64 BASIC (open ROMs)', 'crispbasic-cpc': 'CrispBASIC CPC (open ROMs)', 'compact-cpc': 'CrispBASIC Compact CPC (open ROMs)', 'compact-c64': 'CrispBASIC Compact C64 (open ROMs)', 'cpc6128-basic': 'Amstrad CPC 6128 BASIC (your ROMs)', [CRISPBASIC_CIRCUIT_PROFILE]: 'CrispBASIC · simulated board', 'crispbasic-sdl': 'CrispBASIC · SDL (Controller)', [BASIC_LLVM_PROFILE]: 'CrispBASIC · compiled with Clang (in the browser)',
    ...Object.fromEntries(crispBasicConsoleTargets.map(target =>
        [`crispbasic-${target}`, `CrispBASIC · ${crispBasicConsoleLabel(target)} (Controller)`])), 'bbc-c99': 'BBC BASIC (compiled C99)',
    [CRISPBASIC_CPM_PROFILE]: 'CrispBASIC · CP/M (8080)',
    'bbc-c89': 'BBC BASIC (compiled C89)'
};

export const COMPILED_BOARD_BASIC_RUN_ACTION = 'bw-basic-compiled-run';
const compiledBoardBasicProfiles = new Set(['bbc-c99', 'bbc-c89']);

export const compiledBoardBasicCanRun = (profileId, device, {remoteToolchains = true} = {}) =>
    remoteToolchains && (
        (profileId === 'bbc-c99' && crispBasicAvrAvailable(device)) ||
        (profileId === 'bbc-c89' && crispBasicStcAvailable(device)));

export const basicProfileName = (id, {device, remoteToolchains = true} = {}) => {
    if (device && id === MICROBIT_BASIC_SOURCE_PROFILE && !microbitBasicRunAvailable(device, remoteToolchains) &&
        !microbitTftRunAvailable(device, remoteToolchains) && !microbitTftWiredRunAvailable(device, remoteToolchains)) {
        return 'CrispBASIC · micro:bit V2 (C99 source)';
    }
    if (device && compiledBoardBasicProfiles.has(id) && !compiledBoardBasicCanRun(id, device, {remoteToolchains})) {
        return id === 'bbc-c99' ? 'BBC BASIC (C99 source)' : 'BBC BASIC (C89 source)';
    }
    const avrDevice = AVR_BASIC_DEVICES.find(device => id === `source:${device}`);
    if (avrDevice && avrBasicRunAvailable(avrDevice)) return `CrispBASIC · ${sourceTargets.get(avrDevice).label}`;
    if (id === CALLIOPE_BASIC_PROFILE && calliopeBasicRunAvailable('calliopemini'))
        return 'CrispBASIC · Calliope mini 1.x';
    if (id === ESP8266_BASIC_PROFILE && esp8266BasicRunAvailable('esp8266')) return 'CrispBASIC · NodeMCU ESP8266';
    if (id === PYBADGE_BASIC_PROFILE && pybadgeBasicRunAvailable('pybadge')) return 'CrispBASIC · PyBadge';
    return basicLabels[id] || id;
};
export const basicProfileAvailable = (profile, {remoteImages = true, remoteToolchains = true} = {}) =>
    Boolean(profile && (!(profile.media || profile.guestLibrary) || remoteImages) &&
        (profile.id !== OPENSE_BASIC_PROFILE || (remoteImages && remoteToolchains)) &&
        (profile.id !== CRISPBASIC_CPM_PROFILE || crispBasicCpmAvailable(profile.device)) &&
        (!profile.ackTarget || crispBasicConsoleRoute(null, profile.ackTarget)));

// A board compiler can reuse the C-source editor profile while presenting a separate Run action.
const basicSimulatorRoute = (action, editorProfile, label, available) => ({
    ...run(action, label, 'simulator', available), editorProfile, runAction: action
});

const compiledBoardBasicRoute = ({id, device}, remoteToolchains) => {
    const label = basicProfileName(id, {device, remoteToolchains});
    return compiledBoardBasicCanRun(id, device, {remoteToolchains}) ?
        {...run(id, label), editorProfile: id, runAction: COMPILED_BOARD_BASIC_RUN_ACTION} :
        {...run(id, label, 'export'), runnable: false};
};

const profileRowsForBasic = ({device, remoteImages, remoteToolchains, riscvHosted, isolatedSdl}) => {
    const rows = basicProfilesFor(device).filter(profile => basicProfileCompatible(profile, device))
        .map(profile => compiledBoardBasicProfiles.has(profile.id) ? compiledBoardBasicRoute(profile, remoteToolchains) :
            profile.localRoms ? {...run(profile.id, basicProfileName(profile.id)), requires: 'local-roms'} :
            profile.id === CRISPBASIC_CPM_PROFILE ?
            run(profile.id, basicProfileName(profile.id), 'simulator', basicProfileAvailable(profile)) :
            profile.id === CRISPBASIC_RISCV_PROFILE ?
            run(profile.id, basicProfileName(profile.id), 'simulator', remoteToolchains && riscvHosted) :
            profile.id === crispBasicSpectrumProfile(device) ?
                run(profile.id, basicProfileName(profile.id), 'simulator', remoteToolchains) :
            profile.sourceTarget ? {...run(profile.id, basicLabels[profile.id], 'export'), runnable: false} : run(profile.id, basicProfileName(profile.id),
            profile.guestLibrary ? 'guest' : profile.ackTarget ? 'simulator' :
                ((profile.browser && !profile.circuitHost) || profile.inApp) ? 'browser' : 'simulator',
            basicProfileAvailable(profile, {remoteImages, remoteToolchains})));
    if (device === pybadgeBasicSimulatorProfile.device) {
        const available = pybadgeBasicRunAvailable(device, remoteToolchains);
        rows.push({...pybadgeBasicSimulatorProfile, available}, {...pybadgeTftSimulatorProfile, available});
    }
    if (device === 'esp8266') {
        rows.push(basicSimulatorRoute(ESP8266_BASIC_RUN_ACTION, ESP8266_BASIC_PROFILE, 'CrispBASIC · NodeMCU ESP8266 simulator',
            esp8266BasicRunAvailable(device, remoteToolchains)));
    }
    if (AVR_BASIC_DEVICES.includes(device)) {
        rows.push(basicSimulatorRoute(AVR_BASIC_RUN_ACTION, `source:${sourceTargets.get(device).id}`, `CrispBASIC · ${sourceTargets.get(device).label} simulator`,
            avrBasicRunAvailable(device, remoteToolchains)));
    }
    if (device === 'calliopemini') {
        rows.push(basicSimulatorRoute(CALLIOPE_BASIC_RUN_ACTION, CALLIOPE_BASIC_PROFILE, 'Run CrispBASIC on Calliope mini 1.x',
            calliopeBasicRunAvailable(device, remoteToolchains)));
    }
    if (device === 'kim1') {
        rows.push(basicSimulatorRoute(KIM1_BASIC_RUN_ACTION, KIM1_BASIC_PROFILE, 'Run CrispBASIC on expanded KIM-1',
            kim1BasicRunAvailable(device, remoteToolchains)));
    }
    if (device === 'microbit') {
        rows.push(basicSimulatorRoute(MICROBIT_BASIC_RUN_ACTION, MICROBIT_BASIC_SOURCE_PROFILE, 'Run CrispBASIC on micro:bit V2',
            microbitBasicRunAvailable(device, remoteToolchains)));
        rows.push(basicSimulatorRoute(MICROBIT_TFT_RUN_ACTION, MICROBIT_BASIC_SOURCE_PROFILE,
            'micro:bit V2 · External TFT and serial', microbitTftRunAvailable(device, remoteToolchains)));
        rows.push(basicSimulatorRoute(MICROBIT_TFT_WIRED_RUN_ACTION, MICROBIT_BASIC_SOURCE_PROFILE,
            'micro:bit V2 · Run wired TFT circuit', microbitTftWiredRunAvailable(device, remoteToolchains)));
        rows.push({...run(MICROBIT_BASIC_FIRMWARE_ACTION, 'Build and download micro:bit V2 HEX', 'build',
            microbitBasicFirmwareAvailable(device, remoteToolchains)), runnable: false});
    }
    const target = device ? sourceTargets.get(device) : crispBasicSourceTargets[0];
    if (target && !rows.some(row => row.id === `source:${target.id}`)) rows.push({
        ...run(`source:${target.id}`, `${target.compact ? 'C89' : 'C99'} source · ${target.label}`, 'export'), runnable: false
    });
    if (!device && crispBasicCpmAvailable(device)) {
        rows.push(run(CRISPBASIC_CPM_PROFILE, basicProfileName(CRISPBASIC_CPM_PROFILE)));
    }
    if (compiledWasmDisplayFor('basic', device, 'crispbasic-sdl')) {
        rows.push({...CRISPBASIC_SDL_ARCADE_ROUTE, available: isolatedSdl});
        rows.push(run('crispbasic-wasm-file', 'CrispBASIC · Wasm graphics', 'artifact'));
        rows.push(...CRISPBASIC_WASM_RUNS.map(route => ({...route, editorProfile: 'crispbasic-sdl',
            runAction: route.id, available: crispBasicWasmRunAvailable(route, {remoteToolchains, isolatedSdl})})),
        ...CRISPBASIC_WASM_EXPORTS.map(route => ({...route, editorProfile: 'crispbasic-sdl',
            available: crispBasicWasmBuildAvailable(remoteToolchains)})));
    }
    return [...rows, ...ackRows({language: ACK_BASIC_PROFILE, device, remoteImages}).map(route => ({
        ...route, label: `ACK BASIC · ${route.label}`
    }))];
};

const ackRows = ({language, device, remoteImages}) => (device ? ackAvailableRoutes(language, device) : ackInAppRoutes(language))
    .filter(route => !route.guest || remoteImages)
    .map(route => run(`ack:${route.platform}`, ackProfileLabel(route),
        route.guest || route.platform === 'pdpv7' ? 'guest' : isAckEm(route.platform) ? 'browser' : 'simulator'));

const pascalRows = context => {
    const routes = ackRows(context);
    if (!context.device) routes.push(run('pascal-p5', 'Pascal-P5 1.4', 'browser'));
    if (context.device === 'eater6502') routes.push(run('gpascal', 'G-Pascal v4.07 · VIA', 'guest'));
    return routes;
};

export const ackBasicAvailable = (device, {remoteImages = true} = {}) =>
    ackRows({language: ACK_BASIC_PROFILE, device, remoteImages}).length > 0;

export function basicEditorLanguage (device, preferred, options) {
    return (preferred === ACK_BASIC_PROFILE || !basicProfileFor(device)) && ackBasicAvailable(device, options) ?
        ACK_BASIC_PROFILE : 'basic';
}

const cowgolRows = ({device}) => {
    const ids = device ? COWGOL_MACHINES[device]?.targets || [] : COWGOL_IN_APP_TARGETS;
    const rows = ids.filter(device ? cowgolCompilerAvailable : cowgolInAppAvailable).map(id => run(id,
        `Cowgol · ${cowgolCompilerLabel(id)}`));
    if (!device && cowgolCompilerAvailable('em22')) {
        rows.push(...cowgolEm22BootRoutes().map(({profile}) => run(profile, `Cowgol · ${cowgolCompilerLabel(profile)}`)));
    }
    if (compiledWasmDisplayFor('cowgol', device)) {
        rows.push(...COWGOL_APPLICATION_TARGETS.filter(cowgolApplicationAvailable).map(target =>
            run(target, `Cowgol · ${cowgolCompilerLabel(target)}`, 'browser')));
        rows.push(run('cowgol-wasi-file', 'Cowgol · WASI console', 'artifact'));
        rows.push(run('cowgol-canvas-file', 'Cowgol · Wasm canvas and turtle', 'artifact'));
    }
    return rows;
};

const retroRows = ({language, device, riscvHosted, remoteImages}) => {
    if (language === 'forth' && device === 'z80') {
        return [run('forth-cpm', 'Forth · CP/M', 'guest', remoteImages)];
    }
    const target = retroCodeTarget(device, riscvHosted);
    return target ? [run(target, `${language} · ${target === 'dos' ? 'DOS' : 'RISC-V'}`)] : [];
};

export const directCProfile = (device, remoteToolchains) => {
    if (!device) return {kind: 'stage', label: englishLabel('stage')};
    if (!remoteToolchains) return null;
    const target = asmTargetForDevice(device);
    const label = deviceById(device)?.label || device;
    if (stcRunFor(target)) return {kind: 'emulator', target, format: 'ihx', label};
    const arm = armRunFor(target);
    if (arm && ['rp2040', 'stm32f030'].includes(target)) {
        return {kind: arm.kind, target, format: 'bin', label};
    }
    if (target === 'eater6502' || device === 'w65c02') {
        return {kind: 'rom', target: 'eater6502', format: 'bin', label: 'Ben Eater 6502'};
    }
    if (device === 'esp8266') return {kind: 'esp8266', target: device, format: 'bin', label};
    return null;
};

export const asmBenchLabel = target => ({
    eater6502: '6502', z80: 'Z80', i8086: '8086', riscv32: 'RISC-V'
})[target];

const asmRows = ({device, remoteToolchains}) => {
    if (!device) return [];
    const target = asmTargetForDevice(device);
    if (target === CPC6128_DEVICE) return [run(target, 'Cowasm · CPC 6128', 'simulator')];
    const native = (cell('asm', device) || cell('asm', target))?.native;
    if (native?.status !== STATUS.SHIPPED) return [];
    const simulator = asmBenchLabel(target) || stcRunFor(target) || target === 'atmega328p' || armRunFor(target);
    return [run(target, native.toolchain, simulator ? 'simulator' : 'build',
        remoteToolchains || asmRouteFor(device) === 'local')];
};

export const javascriptProfiles = Object.freeze([
    {id: 'classic', labelKey: 'jsClassic', label: englishLabel('jsClassic'), kind: 'browser'},
    {id: OWNED_CONSOLE_EXECUTION, labelKey: 'jsConsole', label: englishLabel('jsConsole'), kind: 'browser'}
]);

export const retroCodeTarget = (device, riscvHosted) => !device || device === 'i8086' ? 'dos' :
    device === 'riscv32' && riscvHosted ? 'riscv32' : null;

const cRows = context => {
    const {device, remoteToolchains} = context;
    const rows = ackRows(context);
    const direct = directCProfile(device, remoteToolchains);
    if (direct) rows.unshift(run('direct-c', device ? `C · ${direct.label}` : 'C via Blocks · Scratch stage',
        device ? 'simulator' : 'browser'));
    if (device && cRouteFor(device) === 'local') rows.push(run('smallerc', 'SmallerC · 8086'));
    if (device && asmTargetForDevice(device) === 'riscv32') rows.push(run('shecc', 'shecc · RISC-V'));
    if (isSpectrumAssemblyTarget(device)) {
        rows.push(run(SPECTRUM_C_PROFILE, 'SDCC · Spectrum ROM', 'simulator', remoteToolchains));
    } else if (device && asmTargetForDevice(device) === 'z80') {
        rows.push(run('sdcc-z80', 'SDCC · Z80', 'simulator', remoteToolchains));
    }
    if (device && sketchBoardFor(device)) rows.push(run('arduino', 'Arduino sketch', 'simulator', remoteToolchains));
    // LLVM-04: only where this build pins a CrispLLVM pack. Installation state is
    // checked when the route runs; listing the route downloads nothing.
    if (!device && llvmPackRecord()) rows.push(run(LLVM_ROUTE_ID, LLVM_PROFILES[DEFAULT_LLVM_PROFILE].label, 'browser'));
    // LLVM-12: hosted C on the WASI console, where the pinned pack declares it.
    if (!device && llvmPackRecord()?.targets?.includes('wasm32-wasi-console')) {
        rows.push(run(LLVM_PROFILES['wasm32-wasi-console'].route, LLVM_PROFILES['wasm32-wasi-console'].label, 'browser'));
    }
    if (!device) {
        for (const profile of Object.values(LLVM_PROFILES)) {
            if (llvmCxxAvailable(llvmPackRecord(), profile)) rows.push(run(profile.route, profile.label, 'browser'));
        }
    }
    // LLVM-06: C for the STM32F103 (a LabWired chip, not a project device) on the Debug panel.
    if (!device && llvmStm32Available()) rows.push(run(STM32_LLVM_ROUTE, 'Clang · STM32F103 Blue Pill (LabWired)', 'browser'));
    if (llvmMosAvailable(device)) rows.push(run('llvm-mos', 'LLVM-MOS · Eater W65C02', 'simulator'));
    // LLVM-07: integer C on ATmega328P boards with the pack's own runtime.
    if (device && llvmAvrAvailable(device)) rows.push(run('llvm-avr', 'Clang · ATmega328P console (CrispLLVM)', 'simulator'));
    return rows;
};

const hasNative = (language, device) => {
    const native = cell(language, device)?.native;
    return Boolean(native?.sim || native?.silicon);
};

const pythonRows = ({language, device, usbAvailable}) => pythonCodeProfiles(language, device, usbAvailable)
    .map(profile => run(profile.id, profile.en,
        profile.id === 'skulpt' ? 'browser' : profile.id === 'pico-usb' ? 'hardware' : 'simulator'));

const trainerLanguages = {'kosmos-cp1': 'cp1', cardiac: 'cardiac', kim1: 'kim1', microtronic: 'microtronic'};

const definitions = {
    pseudocode: {
        inApp: true, editor: device => device !== 'i80386' && device !== 'rcx' && !isSpectrumAssemblyTarget(device),
        routes: ({device, remoteToolchains, riscvHosted}) => {
            if (device === 'arduboy') return [{...run('blocks', 'Scratch Blocks', 'conversion'), runnable: false}];
            const profile = machinePseudocodeProfileFor(device);
            if (profile) return [run(profile.id, profile.label, 'simulator',
                remoteToolchains && (device !== 'riscv32' || riscvHosted))];
            if (usesMicrobitPythonSimulator(device)) return [run('microbit-pseudocode', 'MicroPython simulator')];
            return [device ? run('blocks-circuit', 'Blocks / circuit simulation', 'conversion') :
                run('stage', 'Scratch stage', 'browser')];
        }
    },
    python: {inApp: true, editor: device => device === 'spike' || hasNative('python', device), routes: pythonRows},
    micropython: {editor: device => device === 'pico' || hasNative('micropython', device), routes: pythonRows},
    javascript: {inApp: true, routes: () => javascriptProfiles},
    c: {inApp: true, editor: (device, context) => cRows(context).length > 0 || hasNative('c', device), routes: cRows},
    asm: {routes: asmRows},
    basic: {inApp: true, editor: (_device, context) => profileRowsForBasic(context).length > 0, routes: profileRowsForBasic},
    cowgol: {inApp: true, editor: (_device, context) => cowgolRows(context).length > 0, routes: cowgolRows},
    ...Object.fromEntries(Object.entries(ACK_SOURCE_LANGUAGES).map(([language, {label}]) => [language, {
        label, inApp: true, editor: (_device, context) => ackRows(context).length > 0, routes: ackRows
    }])),
    pascal: {label: 'Pascal', inApp: true, editor: (_device, context) => pascalRows(context).length > 0, routes: pascalRows},
    ...Object.fromEntries(['fe', 'forth', 'tcl'].map(language => [language, {
        label: {fe: 'fe (Lisp)', forth: 'Forth', tcl: 'Tcl'}[language],
        editor: (_device, context) => retroRows(context).length > 0, routes: retroRows
    }])),
    sql: {label: 'SQL', inApp: true, editor: device => device === DOS_SOURCE_LANGUAGES.sql,
        routes: ({device, remoteImages}) => !device ? [run('sqlite-in-app', 'SQLite in app', 'browser')] :
            device === DOS_SOURCE_LANGUAGES.sql ? [run('sqlite-dos', 'SQLite on FreeDOS', 'guest', remoteImages)] : []},
    logo: {label: 'Logo', editor: device => device === DOS_SOURCE_LANGUAGES.logo,
        routes: ({device}) => device === DOS_SOURCE_LANGUAGES.logo ?
            [run('guest-program', 'Machine library program', 'guest')] :
            !device ? logoEmTargets.filter(target => logoEmAvailable(device, target))
                .map(target => run(logoEmProfile(target), logoEmLabel(target))) : []},
    nqc: {label: 'NQC', inApp: true, editor: device => device === 'rcx',
        routes: ({device}) => !device || device === 'rcx' ? [run('robot-lab-rcx', 'Robot Lab · RCX')] : []},
    cp1: {label: 'CP1', editor: device => device === 'kosmos-cp1',
        routes: ({device}) => device === 'kosmos-cp1' ? [run('cp1', 'CP1 trainer')] : []},
    cardiac: {label: 'CARDIAC', editor: device => device === 'cardiac',
        routes: ({device}) => device === 'cardiac' ? [run('cardiac', 'CARDIAC trainer')] : []},
    kim1: {label: 'KIM-1', editor: device => device === 'kim1',
        routes: ({device}) => device === 'kim1' ? [run('kim1', 'KIM-1 trainer')] : []},
    microtronic: {label: 'Microtronic', editor: device => device === 'microtronic',
        routes: ({device}) => device === 'microtronic' ? [run('microtronic', 'Microtronic trainer')] : []}
};

export const codeProfileLanguages = Object.freeze(Object.entries(definitions).map(([id, profile]) => ({
    id, label: profile.label || LANGUAGES.find(language => language.id === id)?.label || 'Cowgol'
})));

export const codeProfileMachines = Object.freeze([
    {id: null, label: englishLabel('stageInApp')},
    ...DEVICES,
    ...Object.entries({
        ...Object.fromEntries(Object.entries(COWGOL_MACHINES).map(([id, profile]) => [id, profile.label])),
        'acorn-electron': 'Acorn Electron', 'kosmos-cp1': 'Kosmos CP1', cardiac: 'CARDIAC', kim1: 'KIM-1', microtronic: 'Microtronic',
        rcx: 'LEGO RCX', spike: 'LEGO SPIKE', w65c02: 'W65C02', zx48: 'ZX Spectrum 48K', zx128: 'ZX Spectrum 128K'
    }).filter(([id]) => !deviceById(id)).map(([id, label]) => ({id, label}))
]);

export const codeRunsInApp = lang => Boolean(definitions[lang]?.inApp);

const profileContext = (language, device, {
    remoteImages = true, riscvHosted = true, remoteToolchains = true, usbAvailable = false,
    isolatedSdl = crispBasicSdlAvailable()
} = {}) => ({language, device, remoteImages, riscvHosted, remoteToolchains, usbAvailable, isolatedSdl});

export function codeLanguageAvailable (lang, device, options) {
    if (device === ACK_8052_DEVICE || device === PDP11_DEVICE) {
        return lang === 'basic' ? ackBasicAvailable(device, options) : ackAvailableRoutes(lang, device).length > 0;
    }
    if (RETRO_BASIC_MACHINES.includes(device)) return lang === 'basic' ||
        (device === CPC6128_DEVICE && lang === 'asm');
    if (Object.hasOwn(trainerLanguages, device)) {
        return lang === trainerLanguages[device] ||
            (lang === 'basic' && basicProfilesFor(device).length > 0);
    }
    const profile = definitions[lang];
    if (!device) return true;
    if (device === 'spike' && !['pseudocode', 'basic', 'cowgol', 'python'].includes(lang)) return false;
    if (profile?.editor) return profile.editor(device, profileContext(lang, device, options));
    // Extensions with their own DEVICE headers can predate the capability table.
    return (!deviceById(device) && device !== 'i80386') || hasNative(lang, device);
}

export function codeLanguageRoutes (lang, device, options) {
    if (!codeLanguageAvailable(lang, device, options)) return [];
    return definitions[lang]?.routes(profileContext(lang, device, options)) || [];
}

export function codeProfileMatrixMachines (options) {
    return codeProfileMachines.filter(machine => machine.programmable !== false ||
        codeProfileLanguages.some(({id}) => codeLanguageRoutes(id, machine.id, options).length > 0));
}

export function codeProfileMachineOptions (language, options) {
    return codeProfileMachines.filter(({id}) => codeLanguageRoutes(language, id, options)
        .some(route => route.available !== false && ['browser', 'simulator', 'hardware', 'guest'].includes(route.kind)));
}

// Authored text can coexist with generated views of a project. Keep the
// former when a machine hides its editor or regenerates other languages.
export function hiddenCodeDrafts (authored, buffers, device, active) {
    if (!device || !authored) return {};
    return Object.fromEntries(Object.entries(authored).filter(([lang, source]) =>
        lang !== active && source === buffers[lang] && !codeLanguageAvailable(lang, device)));
}
