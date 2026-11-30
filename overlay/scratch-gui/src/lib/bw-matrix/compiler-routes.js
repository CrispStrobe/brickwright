// SPDX-License-Identifier: BSD-3-Clause
import {ackRouteAvailable, ACK_PLATFORMS, ACK_SOURCE_LANGUAGES} from '../bw-lang/ack.js';
import {cowgolCompilerAvailable, COWGOL_MACHINES} from '../bw-lang/cowgol-compile.js';

import {crispBasicAvrAvailable, crispBasicCpmAvailable, crispBasicSourceTargets} from '../crispbasic-compiler.js';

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
    ['c', ...Object.keys(ACK_SOURCE_LANGUAGES)].map(lang => ({
        label: lang === 'c' ? 'ACK C' : lang === 'ack-basic' ? 'ACK BASIC' : `ACK ${ACK_SOURCE_LANGUAGES[lang].label}`,
        machine: machine.label, device: machine.device, execution: 'Native .COM',
        available: () => ackRouteAvailable(lang, machine.device),
        requirement: `Qualified ACK endpoint · ${platform}:${lang === 'ack-basic' ? 'basic' : lang}`
    }))
);

export const compilerMatrix = Object.freeze([
    {label: 'Cowgol', machine: 'Scratch stage', execution: 'Checked Blocks subset', available: () => true,
        requirement: 'Built in'},
    ...cowgol, ...ack,
    {label: 'CrispBASIC', machine: 'Browser / Scratch stage', execution: 'WASM interpreter', available: () => true,
        requirement: 'Built in'},
    {label: 'CrispBASIC', machine: 'Raspberry Pi Pico', device: 'pico', execution: 'PicoBB firmware and portable BASIC library',
        available: ({remoteImages}) => remoteImages, requirement: 'PicoBB machine image'},
    ...crispBasicSourceTargets.map(route => ({
        label: route.compact ? 'CrispBASIC → C89' : 'CrispBASIC → C99', machine: route.label,
        device: route.devices[0], execution: 'Generate C for a native build', available: () => true,
        requirement: `Built-in source compiler · crispbasic compile --target ${route.id}`
    })),
    {label: 'CrispBASIC → C89', machine: 'CP/M (8080)', device: 'z80', execution: 'Run native .COM',
        available: () => crispBasicCpmAvailable('z80'), requirement: 'Qualified ACK CP/M C endpoint'},
    {label: 'CrispBASIC → C99', machine: 'Arduino Uno / ATmega328P', device: 'arduino-uno', execution: 'Run AVR firmware',
        available: () => crispBasicAvrAvailable('arduino-uno'), requirement: 'Binary64 AVR compiler (BW_CRISPBASIC_AVR_ENDPOINT)'}
]);
