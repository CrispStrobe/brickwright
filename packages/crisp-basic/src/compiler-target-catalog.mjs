// SPDX-License-Identifier: BSD-3-Clause
// Shared application-target metadata for browsers and native toolchain hosts.
// Listing a target does not build its C output or execute its machine image.
import sdkConfiguration from './compiler/sdk-boards.json' with {type: 'json'};
import {COMPACT_COMPILER_TARGETS} from './compiler/compact-platforms.mjs';

const baseTargets = Object.freeze([
    {id: 'native', aliases: ['host', 'cgen-host', 'cgen-console'], toolchain: 'gcc', format: 'executable', extension: '', numericProfile: 'native-bbcsdl'},
    {id: 'pico', aliases: ['rp2040', 'pi_pico', 'raspberry-pi-pico'], toolchain: 'pico-sdk', format: 'uf2', extension: '.uf2', numericProfile: 'binary64'},
    {id: 'arduino-uno', aliases: ['uno', 'arduino_uno', 'atmega328p'], toolchain: 'avr-gcc', format: 'ihex', extension: '.hex', numericProfile: 'binary64'}
].map(target => Object.freeze({...target, aliases: Object.freeze(target.aliases)})));

const extendedTargets = Object.freeze([
    {id: 'arduino-nano', aliases: ['nano', 'arduino_nano'], toolchain: 'avr-gcc', format: 'ihex',
        mcu: 'atmega328p', flashLimitBytes: 30720, staticRamLimitBytes: 1536, reservedStackBytes: 512},
    {id: 'arduino-mega', aliases: ['mega', 'mega2560', 'atmega2560'], toolchain: 'avr-gcc', format: 'ihex',
        mcu: 'atmega2560', flashLimitBytes: 253952, staticRamLimitBytes: 7168, reservedStackBytes: 1024},
    {id: 'atmega168p', aliases: [], toolchain: 'avr-gcc', format: 'ihex',
        mcu: 'atmega168p', flashLimitBytes: 16384, staticRamLimitBytes: 512, reservedStackBytes: 512},
    {id: 'wasm32-wasi', aliases: ['wasi'], toolchain: 'wasi-sdk-or-emscripten', format: 'wasm'},
    {id: 'wasm32-brickwright', aliases: ['wasm-brickwright'], toolchain: 'wasi-sdk-or-emscripten', format: 'wasm'}
].map(entry => Object.freeze({...entry, aliases: Object.freeze(entry.aliases), backend: 'c99', numericProfile: 'binary64'})));

export const SDK_COMPILER_TARGETS = Object.freeze(Object.values(sdkConfiguration.boards).map(board => Object.freeze({
    id: board.id, aliases: Object.freeze([]), backend: 'crispbasic-c99', numericProfile: 'binary64',
    toolchain: 'platformio-arduino', format: 'firmware-zip', extension: '.zip',
    artifactExtensions: Object.freeze(['.elf', '.project.zip', '.board.json']), platform: board.platform, board: board.board
})));

export const FREESTANDING_COMPILER_TARGETS = Object.freeze([
    {id: 'rp2040-sram', aliases: ['rp2040-sram-loader'], toolchain: 'arm-none-eabi-gcc', format: 'elf',
        machine: 40, endian: 1, origin: 0x20000000, memoryEnd: 0x20042000, stackBytes: 16384,
        flags: ['-mcpu=cortex-m0plus', '-mthumb', '-mfloat-abi=soft'], bareMetal: true},
    {id: 'riscv32', aliases: ['rv32', 'rv32imac'], toolchain: 'riscv64-unknown-elf-gcc', format: 'elf',
        machine: 243, endian: 1, origin: 0x1000, memoryEnd: 0x400000, stackBytes: 32768,
        flags: ['-march=rv32imac', '-mabi=ilp32', '-msmall-data-limit=0'], bareMetal: true},
    {id: 'lx386', aliases: ['linux-i386', 'linux-x86'], toolchain: 'i686-linux-gnu-gcc', format: 'elf',
        machine: 3, endian: 1, flags: ['-m32', '-march=i386'], bareMetal: false},
    {id: 'lxthumb2', aliases: ['linux-armv7', 'linux-armhf'], toolchain: 'arm-linux-gnueabihf-gcc', format: 'elf',
        machine: 40, endian: 1, flags: ['-march=armv7-a', '-mthumb', '-mfloat-abi=hard', '-mfpu=vfpv3-d16'], bareMetal: false},
    {id: 'lxppc', aliases: ['linux-ppc', 'linux-powerpc'], toolchain: 'powerpc-linux-gnu-gcc', format: 'elf',
        machine: 20, endian: 2, flags: ['-m32', '-mbig-endian'], bareMetal: false},
    {id: 'lx68k', aliases: ['linux-m68k'], toolchain: 'm68k-linux-gnu-gcc', format: 'elf',
        // Linux m68k libc uses FP0 for floating return values. A soft-float
        // caller silently misreads those returns even when linking succeeds.
        machine: 4, endian: 2, flags: ['-m68020', '-m68881'], bareMetal: false}
].map(target => Object.freeze({...target, numericProfile: 'binary64', extension: '.elf',
    artifactExtensions: Object.freeze(target.bareMetal ? ['.image.json', '.bin'] : ['.image.json']),
    aliases: Object.freeze(target.aliases), flags: Object.freeze(target.flags)})));

export function listExtendedCompilerTargets() { return [...extendedTargets]; }
export function resolveExtendedCompilerTarget(name) {
    if (typeof name !== 'string') return null;
    const key = name.toLowerCase();
    return extendedTargets.find(entry => entry.id === key || entry.aliases.includes(key)) || null;
}

export function resolveFreestandingTarget(name) {
    if (typeof name !== 'string') return null;
    const key = name.toLowerCase();
    return FREESTANDING_COMPILER_TARGETS.find(target => target.id === key || target.aliases.includes(key)) || null;
}

/** Host-neutral discovery. Select platform: 'win32' for Windows native output;
 * the browser never infers a build host from its own operating system. */
export function listCompilerTargets({platform = 'portable'} = {}) {
    if (typeof platform !== 'string') throw new TypeError('Compiler catalog platform must be a string');
    return [...baseTargets, ...extendedTargets, ...SDK_COMPILER_TARGETS,
        ...FREESTANDING_COMPILER_TARGETS, ...COMPACT_COMPILER_TARGETS].map(entry => ({
        numericProfile: 'binary64', ...entry,
        backend: entry.numericProfile === 'portable-integer' ? 'crispbasic-c89' : 'crispbasic-c99',
        extension: entry.id === 'native' && platform === 'win32' ? '.exe' :
            entry.extension ?? ({ihex: '.hex', wasm: '.wasm', elf: '.elf'}[entry.format] || '')
    }));
}

export function resolveCompilerTarget(name = 'native', options) {
    const key = typeof name === 'string' ? name.toLowerCase() : '';
    const target = listCompilerTargets(options).find(entry => entry.id === key || entry.aliases.includes(key));
    if (!target) throw new TypeError(`Unknown compiler target ${JSON.stringify(name)}; use compile --list-targets`);
    return target;
}
