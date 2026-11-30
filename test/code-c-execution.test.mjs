// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {readStdioC} from '../overlay/scratch-gui/src/lib/sb3-creator-c-stdio.js';
import {directCProfile} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {codeEditorMethod} from './helpers/code-document-editor.mjs';
import {armRunFor} from '../overlay/scratch-gui/src/lib/bw-asm/arm-image.js';
import {asmTargetForDevice} from '../overlay/scratch-gui/src/lib/bw-asm/assemble-route.js';
import {stcAssemblyFirmware, stcRunFor} from '../overlay/scratch-gui/src/lib/bw-asm/stc-image.js';

const editorSource = readFileSync(new URL(
    '../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx', import.meta.url), 'utf8');
const methods = ['directCExecutionTarget () {', 'async runDirectC () {']
    .map(signature => codeEditorMethod(editorSource, signature)).join('\n');

const fixture = ({source, device = null, remote = true, compile = () => assert.fail('unexpected stage build'),
    hostedCompileC = () => assert.fail('unexpected native build')}) => {
    const Editor = new Function('asmTargetForDevice', 'armRunFor', 'stcRunFor', 'stcAssemblyFirmware',
        'remoteToolchainsAllowed', 'pickLocale', 'DEVICE_BY_ID', 'directCProfile', `return class {${methods}}`)(
        asmTargetForDevice, armRunFor, stcRunFor, stcAssemblyFirmware, () => remote, locale => locale, {}, directCProfile);
    const editor = new Editor();
    let starts = 0;
    const launched = [];
    Object.assign(editor, {
        props: {locale: 'en', vm: {start () {}, greenFlag: () => { starts++; }}},
        state: {lang: 'c', busy: false, buffers: {c: source}},
        L: {noChips: 'Scratch stage', stError: message => message},
        setState: patch => Object.assign(editor.state, patch),
        activeCode: () => editor.state.buffers.c,
        codeDevice: () => device,
        currentStc: () => ({clock: 11059200}),
        deliverAssembly: detail => launched.push(detail),
        compile, hostedCompileC
    });
    return {editor, starts: () => starts, launched};
};

const stageSource = '/* @bw-program */\nstatic void s0_when_flag_clicked(void)\n{\n scratch_say(bw_str("42"));\n}\n';

test('Brickwright stage C starts the Scratch flag only when the checked conversion was applied and still owns the project', async () => {
    for (const [current, expected] of [[true, 1], [false, 0]]) {
        const f = fixture({source: stageSource, remote: false, compile: async options => {
            assert.deepEqual(options, {strict: true, scratchExample: true});
            return {isCurrent: () => current};
        }});
        await f.editor.runDirectC();
        assert.equal(f.starts(), expected);
    }
    const authored = fixture({source: 'int main(void) { return 42; }',
        compile: async () => { throw new Error('Unsupported C statement'); }});
    await authored.editor.runDirectC();
    assert.match(authored.editor.state.status, /Unsupported C statement/);
    assert.equal(authored.starts(), 0);
});

test('handwritten C stdio converts literal output and rejects partial conversions', () => {
    const source = String.raw`#include <stdio.h>
int main(void) {
    printf("%s\n", "Hello, Brickwright!");
    return 0;
}`;
    assert.equal(readStdioC(source).pseudocode, 'SPRITE Main:\n  WHEN flag clicked:\n    say "Hello, Brickwright!"\n');
    assert.match(readStdioC(source.replace('return 0;', 'puts("another line"); return 0;')).pseudocode,
        /Hello, Brickwright!\\nanother line/);
    assert.equal(readStdioC(source.replace('return 0;', 'unrecognised(); return 0;')), null);
    assert.equal(readStdioC(source.replace('%s', '%f')), null);
    assert.equal(readStdioC(source.replace('%s', '%%s')), null);
});

test('Direct C runs deliver the exact target artifact in the existing simulator event format', async () => {
    const routes = [
        ['stc12c5a60s2', 'stc12c5a60s2', 'ihx', 'emulator'],
        ['pico', 'rp2040', 'bin', 'rp2040js'],
        ['stm32f030', 'stm32f030', 'bin', 'stm32f0'],
        ['eater6502', 'eater6502', 'bin', null],
        ['w65c02', 'eater6502', 'bin', null],
        ['esp8266', 'esp8266', 'bin', 'esp8266']
    ];
    for (const [device, target, format, kind] of routes) {
        const source = 'void main(void) {}';
        const image = format === 'ihx' ? ':0100000000FF\n:00000001FF\n' : '\xe9\x00';
        const f = fixture({device, source, hostedCompileC: async (code, forTarget, asFormat) => {
            assert.deepEqual([code, forTarget, asFormat], [source, target, format]);
            return {base64: btoa(image), filename: 'program.bin'};
        }});
        await f.editor.runDirectC();
        const [detail] = f.launched;
        assert.equal(detail.target, target);
        assert.equal(detail.kind || null, kind);
        if (format === 'ihx') {
            assert.equal(detail.firmware.text, image);
            assert.equal(detail.firmware.device, device);
        } else {
            assert.deepEqual([...(detail.firmware?.bytes || detail.rom)], [0xe9, 0]);
        }
        assert.equal(f.editor.state.busy, false);
    }
});

test('only generated ESP8266 C opts out of treating scheduler fallthrough as an error', async () => {
    for (const generated of [false, true]) {
        const source = (generated ? '/* @bw device esp8266 */\n' : '') + 'void setup(void) {}';
        const f = fixture({device: 'esp8266', source, hostedCompileC: async (code, target, format, lang, options) => {
            assert.deepEqual([code, target, format, lang], [source, 'esp8266', 'bin', 'c']);
            assert.deepEqual(options, generated ? {options: ['-Wno-error=implicit-fallthrough']} : {});
            return {base64: btoa('EX')};
        }});
        await f.editor.runDirectC();
        assert.equal(f.launched.length, 1);
    }
});

test('an unavailable compiler policy or stale source does not launch a hardware program', async () => {
    const disabled = fixture({device: 'pico', remote: false, source: 'int main(void) {}'});
    await disabled.editor.runDirectC();
    assert.deepEqual(disabled.launched, []);
    const superseded = fixture({device: 'pico', source: 'int main(void) {}', hostedCompileC: async () => {
        superseded.editor.state.buffers = {c: 'int main(void) { return 2; }'};
        return {base64: btoa('EX')};
    }});
    await superseded.editor.runDirectC();
    assert.deepEqual(superseded.launched, []);
    assert.equal(superseded.editor.state.busy, false);
});
