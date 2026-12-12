// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {asmRouteFor} from '../overlay/scratch-gui/src/lib/bw-asm/assemble-route.js';
import {asmEditorProfiles, asmProfileEnabled, selectedAsmEditorProfile, asmAvrFirmware}
    from '../overlay/scratch-gui/src/lib/bw-asm/editor-profiles.js';
import {codeEditorMethod} from './helpers/code-document-editor.mjs';

const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const get = id => asmEditorProfiles.find(profile => profile.id === id);

test('ASM profiles resolve to concrete machines and preserve local assembler choices', () => {
    assert.equal(get('i8086').device, 'i8086');
    assert.equal(get('riscv32').device, 'riscv32');
    for (const id of ['i8086', 'riscv32', 'cpc6128']) assert.equal(asmRouteFor(get(id).device), 'local');
    for (const id of ['eater6502', 'z80', 'atmega328p']) assert.equal(asmRouteFor(get(id).device), 'hosted');
    assert.equal(selectedAsmEditorProfile('arduino-nano').id, 'atmega328p');
    assert.equal(selectedAsmEditorProfile('cpc6128').id, 'cpc6128');
    assert.equal(asmProfileEnabled(get('z80'), 'i8086'), false);
    assert.equal(asmProfileEnabled(get('z80'), 'i8086', {override: true}), true);
    assert.equal(asmProfileEnabled(get('z80'), 'i8086', {override: true, remote: false}), false);
});

test('ASM profile routes require the override before requesting a different machine', () => {
    const method = codeEditorMethod(importer, 'selectAsmRunProfile (id) {');
    const Editor = new Function('asmEditorProfiles', 'asmProfileEnabled', 'remoteToolchainsAllowed',
        `return class {${method}}`)(asmEditorProfiles, asmProfileEnabled, () => true);
    const editor = new Editor();
    const buffers = {asm: 'mov ax, 42', python: 'print(42)'};
    editor.state = {buffers, asmRunDevice: 'i8086', asmDialect: 'nasm'};
    editor._asmDevice = editor.codeDevice = () => editor.state.asmRunDevice;
    const requested = [];
    editor.setDevice = device => requested.push(device);
    editor.setState = update => Object.assign(editor.state, typeof update === 'function' ? update(editor.state) : update);
    editor.selectAsmRunProfile('riscv32');
    assert.deepEqual(requested, []);
    editor.selectAsmRunProfile('__all_profiles__');
    editor.selectAsmRunProfile('riscv32');
    assert.deepEqual(requested, ['riscv32']);
    assert.equal(editor.state.asmRunDevice, 'i8086');
    assert.equal(editor.state.buffers, buffers);
});

test('hosted ATmega328P assembly is validated and handed to the AVR8js firmware route', () => {
    const text = ':02000000FFCF30\n:00000001FF\n'; // rjmp .
    const result = {target: 'atmega328p', bytes: new TextEncoder().encode(text), listing: null};
    const detail = asmAvrFirmware(result);
    assert.equal(detail.kind, 'avr8js');
    assert.equal(detail.format, 'avr-sketch');
    assert.deepEqual(detail.firmware, {name: 'program.hex', bytes: null, text, fCpu: 16_000_000, device: 'atmega328p'});
    assert.throws(() => asmAvrFirmware({...result, bytes: new TextEncoder().encode(text.replace('30', '31'))}),
        /checksum/);
});
