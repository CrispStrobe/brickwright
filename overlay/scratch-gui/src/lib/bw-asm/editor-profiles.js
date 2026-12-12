// SPDX-License-Identifier: BSD-3-Clause
import {parseIntelHex} from 'bw-board/intel-hex.js';
import {asmRouteFor, asmTargetForDevice} from './assemble-route.js';
import {isSpectrumAssemblyTarget} from './spectrum-assembly.js';

export const asmEditorProfiles = Object.freeze([
    {id: 'i8086', device: 'i8086', label: '8086 · MASM / NASM'},
    {id: 'riscv32', device: 'riscv32', label: 'RISC-V · RV32IM'},
    {id: 'eater6502', device: 'eater6502', label: 'Ben Eater 6502 · ca65'},
    {id: 'cpc6128', device: 'cpc6128', label: 'Amstrad CPC 6128 · Z80'},
    {id: 'z80', device: 'z80', label: 'Z80 · sdasz80'},
    {id: 'zx48', device: 'zx48', label: 'ZX Spectrum 48K · sdasz80'},
    {id: 'zx128', device: 'zx128', label: 'ZX Spectrum 128K · sdasz80'},
    {id: 'atmega328p', device: 'atmega328p', label: 'ATmega328P · AVR8js'},
    {id: 'stc12c5a60s2', device: 'stc12c5a60s2', label: 'STC12C5A60S2 · sdas8051'}
]);

function matchesAsmMachine (profile, device) {
    if (isSpectrumAssemblyTarget(device) || isSpectrumAssemblyTarget(profile.device)) {
        return profile.device === device;
    }
    return asmTargetForDevice(profile.device) === asmTargetForDevice(device);
}

export const selectedAsmEditorProfile = device => device ?
    asmEditorProfiles.find(profile => matchesAsmMachine(profile, device)) : null;

export const asmProfileEnabled = (profile, device, {override = false, remote = true} = {}) =>
    (remote || asmRouteFor(profile.device) === 'local') &&
    (override || !device || matchesAsmMachine(profile, device));

export function asmAvrFirmware (result) {
    if (result.target !== 'atmega328p' || !result.bytes?.length) {
        throw new Error('The assembler did not return an ATmega328P image.');
    }
    const text = new TextDecoder('utf-8', {fatal: true}).decode(result.bytes);
    if (!text.trim().startsWith(':') || !/:00000001FF\s*$/i.test(text)) {
        throw new Error('The assembler did not return an AVR Intel HEX image.');
    }
    parseIntelHex(text, 0x8000);
    return {format: 'avr-sketch', kind: 'avr8js', target: result.target, rom: null, image: null,
        listing: result.listing, firmware: {name: 'program.hex', bytes: null, text,
            fCpu: 16_000_000, device: result.target}};
}
