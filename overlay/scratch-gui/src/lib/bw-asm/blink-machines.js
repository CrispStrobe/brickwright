// SPDX-License-Identifier: BSD-3-Clause
import {makeT} from '../bw-i18n.js';
import {asmExamplesFor} from './examples.js';

const machineLabel = makeT({
    en: {'6502-wired': '6502 · breadboard PB0', '6502-virtual': '6502 · virtual PB0',
        'z80-wired': 'Z80 · breadboard LED 0'},
    de: {'6502-wired': '6502 · Steckbrett PB0', '6502-virtual': '6502 · virtuell PB0',
        'z80-wired': 'Z80 · Steckbrett LED 0'}
});

export function blinkMachineLabel (machine, locale) {
    const localized = machineLabel(locale, machine.id);
    return localized === machine.id ? machine.label : localized;
}

export const blinkStarter = '; Blink 0\n; Choose a machine when you run this example.';

// A target identifies an instruction set. A machine also needs the peripheral
// at the address the starter writes, and some way to see its output.
export const blinkMachines = [
    {id: 'stc60', family: '8051', device: 'stc12c5a60s2', label: 'STC12C5A60S2 · P1.0',
        circuit: 'examples/01-blink/circuit.stc12c5a60s2.json', led: 'LED_led1'},
    {id: 'stc16', family: '8051', device: 'stc12c5a16s2', label: 'STC12C5A16S2 · P1.0',
        circuit: 'examples/01-blink/circuit.stc12c5a60s2.json', led: 'LED_led1'},
    {id: 'stc15f2k60s2', family: '8051', device: 'stc15f2k60s2', label: 'STC15F2K60S2 · P1.0',
        circuit: 'examples/01-blink/circuit.stc15f2k60s2.json', led: 'LED_led1'},
    {id: 'stc15w408as', family: '8051', device: 'stc15w408as', label: 'STC15W408AS · P1.0',
        circuit: 'static/code-examples/asm-blink/stc15w408as.json', led: 'LED_led1'},
    {id: 'stc89c52rc', family: '8051', device: 'stc89c52rc', label: 'STC89C52RC · P1.0',
        circuit: 'examples/01-blink/circuit.stc89c52rc.json', led: 'LED_led1'},
    {id: 'stc89c52', family: '8051', device: 'stc89c52', label: 'STC89C52 · P1.0',
        circuit: 'examples/01-blink/circuit.stc89c52rc.json', led: 'LED_led1'},
    {id: '6502-wired', family: '6502', device: 'eater6502', label: machineLabel('en', '6502-wired'),
        circuit: 'examples/eater6502-blink/circuit.json', led: 'led0'},
    {id: '6502-virtual', family: '6502', device: 'eater6502', label: machineLabel('en', '6502-virtual')},
    {id: 'z80-wired', family: 'z80', device: 'z80', label: machineLabel('en', 'z80-wired'),
        circuit: 'examples/z80-pd-bench/circuit.json', led: 'led0'}
];

const families = {
    '8051': 'stc12c5a60s2',
    '6502': 'eater6502',
    z80: 'z80'
};

export function blinkSource (family, device) {
    const example = asmExamplesFor(families[family]).find(item => item.id === 'blink');
    if (!example) return '';
    // The STC89 uses 12 clocks per machine cycle. Keep the visible delay close
    // to the STC12 and STC15 examples, which use single-clock cores.
    const source = /^stc89/.test(device || '') ?
        example.source.replace('on the fast STC12 core', 'on the STC89 core').replace('mov  r5, #48', 'mov  r5, #4') :
        example.source;
    return `; BW-BLINK0: ${family}\n${source}`;
}

function legacyStcBlink (source, sample = blinkSource('8051')) {
    const formerDelay = `; ~100 ms at 12 MHz: two nested loops, because one 8-bit counter cannot
; hold enough. The exact figure does not matter; being visible does.
delay:
    mov  r7, #200
outer:
    mov  r6, #250
inner:
    djnz r6, inner
    djnz r7, outer
    ret`;
    const untag = text => text.replace(/^; BW-BLINK0: 8051\r?\n/, '').replaceAll('\r\n', '\n').trim();
    const original = sample.replace(/; Hold each state for a visible interval[\s\S]*$/, formerDelay);
    return untag(source) === untag(original);
}

export function blinkProgramSource (source, family) {
    // Upgrade the unmodified shipped example and retain edited programs.
    if (family === '8051' && legacyStcBlink(source)) return blinkSource('8051');
    // Starter source from older projects was saved without its reset vector.
    if (family === '6502' && !/\.segment\s+"VECTORS"/i.test(source) && /^\s*reset\s*:/im.test(source)) {
        return source.trimEnd() + '\n\n    .segment "VECTORS"\n    .word reset, reset, reset\n';
    }
    if (family === 'z80' && /^; Toggle (?:bit 0|every bit) of output port 0x01 with a delay between\.$/m.test(source)) {
        // Older Blink 0 drafts drove a virtual latch at port 01h.
        return source.replace('output port 0x01', 'output port 0x00').replace(/(\bout\s*\()0x01(\),\s*a\b)/gi, (_match, prefix, suffix) => `${prefix}0x00${suffix}`);
    }
    return source;
}

export function blinkFamily (source) {
    if (source.trim() === blinkStarter) return 'any';
    const tagged = source.match(/^; BW-BLINK0: (8051|6502|z80)\s*$/m);
    if (tagged) return tagged[1];
    return Object.keys(families).find(family => {
        const sample = asmExamplesFor(families[family]).find(item => item.id === 'blink').source;
        const legacy = family === '6502' ? sample.split('; Point the reset vector')[0] :
            family === 'z80' ? sample.replaceAll('port 0x00', 'port 0x01').replaceAll('(0x00)', '(0x01)')
                .replace('    ld   sp, #0xfffe\n\n', '') : sample;
        const originalZ80 = family === 'z80' && legacy.replace('Toggle bit 0', 'Toggle every bit')
            .replace('ld   a, #0x01', 'ld   a, #0xff').trim() === source.trim();
        return sample.trim() === source.trim() || legacy.trim() === source.trim() || originalZ80 ||
            (family === '8051' && legacyStcBlink(source, sample));
    });
}

export function blinkChoices (family) {
    return blinkMachines.filter(machine => family === 'any' || machine.family === family);
}

/**
 * The assembly starters the Code picker offers for a device: the device's
 * examples with its `blink` replaced by a Blink 0 that chooses a machine.
 * Shared by the picker and scripts/audit-code-example-coverage.mjs so the
 * inventory lists exactly what a learner can pick.
 * @param {string|null} device
 * @param {(device: string) => string|null} targetForDevice asmTargetForDevice
 * @param {(device: string) => boolean} isSpectrum isSpectrumDevice
 */
export function asmPickerExamples (device, targetForDevice, isSpectrum) {
    const examples = asmExamplesFor(device);
    if (isSpectrum(device)) return examples;
    const target = device && targetForDevice(device);
    const machine = blinkMachines.find(item => item.device === device || item.device === target);
    const blink = examples.find(item => item.id === 'blink');
    const source = machine ? blinkSource(machine.family, machine.device) : blink?.source;
    const starter = {id: 'blink0', label: 'Blink 0', labelDe: 'LED 0 blinken', source: source || blinkStarter};
    return !device || source ? [starter, ...examples.filter(item => item !== blink)] : examples;
}
