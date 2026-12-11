// SPDX-License-Identifier: BSD-3-Clause

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {basicProfileChoices, basicProfileCompatible, basicProfileAvailable, codeLanguageAvailable, codeProfileLanguages, codeRunsInApp, ACK_BASIC_PROFILE} from
    '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {ACK_8052_DEVICE} from '../overlay/scratch-gui/src/lib/bw-lang/ack-8052.js';
import {PDP11_DEVICE} from '../overlay/scratch-gui/src/lib/bw-lang/ack-pdp11.js';
import {isSpectrumAssemblyTarget} from '../overlay/scratch-gui/src/lib/bw-asm/spectrum-assembly.js';
import {codeEditorMethod} from './helpers/code-document-editor.mjs';
import {M68K_SERIAL_MACHINE} from '../overlay/scratch-gui/src/lib/bw-machines/m68k-terminal.js';

const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const methods = ['codeModeSupported (lang, device) {', 'fallbackEditorLanguage (device) {', 'machinePermitsEditorMode (device) {',
    'chooseEditorMachine (device) {', 'activeTrainer () {', 'activeCodeMachine () {', 'async chooseEditorLanguage (lang) {', 'async selectBasicProfile (id) {', 'applyBasicProfile (profile, retargeted = false) {'];
const editorType = new Function('isDosSourceLanguage', 'codeLanguageAvailable', 'remoteMachineImagesAllowed',
    'remoteToolchainsAllowed', 'RISCV_CC_ENDPOINT', 'basicProfileChoices', 'basicProfileCompatible',
    'pickLocale', 'DEVICE_GROUPS', 'recordDiagnostic', 'codeRunsInApp', 'basicProfileAvailable',
    'codeProfileLanguages', 'ACK_BASIC_PROFILE', 'ACK_8052_DEVICE', 'PDP11_DEVICE', 'isSpectrumAssemblyTarget', 'M68K_SERIAL_MACHINE', `return class { ${methods.map(method => codeEditorMethod(importer, method)).join('\n')} }`);

function editorFor (lang, device) {
    const choices = [{devices: [{id: 'pico', label: 'Raspberry Pi Pico'}, {id: 'i8086', label: '8086'}]}];
    const Editor = editorType(() => false, codeLanguageAvailable, () => true, () => true,
        null, basicProfileChoices, basicProfileCompatible, () => 'en', choices, () => {}, codeRunsInApp, basicProfileAvailable,
        codeProfileLanguages, ACK_BASIC_PROFILE, ACK_8052_DEVICE, PDP11_DEVICE, isSpectrumAssemblyTarget, M68K_SERIAL_MACHINE);
    const editor = new Editor();
    const calls = [];
    editor.props = {locale: 'en'};
    editor.L = {noChips: 'Scratch stage'};
    editor.state = {lang, libraryTarget: device};
    editor.setState = (update, done) => {
        Object.assign(editor.state, typeof update === 'function' ? update(editor.state) : update);
        done?.();
    };
    editor.codeDevice = () => editor.state.libraryTarget;
    editor.setDevice = (target, {freshLanguage, basicProfile} = {}) => {
        calls.push(['device', target, freshLanguage]);
        editor.state.libraryTarget = target;
        if (basicProfile) editor.applyBasicProfile(basicProfile, true);
    };
    editor.setGenOpt = options => {
        calls.push(['profile', options.basicProfile]);
        editor.setState(options);
    };
    editor.chooseCodeTarget = (title, machines) => {
        calls.push(['choices', title, machines.map(machine => machine.id)]);
        return 'pico';
    };
    return {editor, calls};
}

test('an incompatible machine is refused until the learner explicitly allows a fresh mode', () => {
    const {editor, calls} = editorFor('python', 'pico');
    assert.equal(editor.machinePermitsEditorMode('pico'), true);
    assert.equal(editor.machinePermitsEditorMode('i8086'), false);
    editor.chooseEditorMachine('i8086');
    assert.deepEqual(calls, []);
    editor.chooseEditorMachine('__all_machines__');
    editor.chooseEditorMachine('i8086');
    assert.deepEqual(calls, [['device', 'i8086', 'pseudocode']]);
    assert.equal(editor.state.machineModeOverride, false);
});

test('switching to an incompatible language offers only suitable fresh machines', async () => {
    const {editor, calls} = editorFor('basic', 'i8086');
    await editor.chooseEditorLanguage('python');
    assert.deepEqual(calls, []);
    editor.state.languageModeOverride = true;
    await editor.chooseEditorLanguage('python');
    assert.deepEqual(calls.map(call => call[0]), ['choices', 'device']);
    assert.deepEqual(calls[0][2], ['', 'pico']);
    assert.deepEqual(calls[1], ['device', 'pico', 'python']);
});

test('Stefan BASIC is incompatible with other machines but explicit override selects its Pico target', async () => {
    const {editor, calls} = editorFor('basic', 'i8086');
    const stefan = basicProfileChoices('i8086').find(profile => profile.id === 'pico-stefan');
    assert.ok(stefan);
    assert.equal(basicProfileCompatible(stefan, 'i8086'), false);
    assert.equal(basicProfileCompatible(stefan, 'pico'), true);
    await editor.selectBasicProfile(stefan.id);
    assert.deepEqual(calls, []);
    await editor.selectBasicProfile('__all_profiles__');
    await editor.selectBasicProfile(stefan.id);
    assert.deepEqual(calls, [['device', 'pico', undefined], ['profile', 'pico-stefan']]);
    assert.equal(editor.codeDevice(), 'pico');
    assert.equal(editor.state.basicProfileOverride, false);
});

test('CARDIAC can open its dedicated editor directly from the machine selector', () => {
    const {editor, calls} = editorFor('c', 'stc89c52rc');
    assert.equal(editor.machinePermitsEditorMode('cardiac'), true);
    editor.chooseEditorMachine('cardiac');
    assert.deepEqual(calls, [['device', 'cardiac', undefined]]);
});

test('CP1 can open its native editor directly without advertising Pseudocode support', () => {
    const {editor, calls} = editorFor('pseudocode', null);
    assert.equal(codeLanguageAvailable('pseudocode', 'kosmos-cp1'), false);
    assert.equal(editor.machinePermitsEditorMode('kosmos-cp1'), true);
    editor.chooseEditorMachine('kosmos-cp1');
    assert.deepEqual(calls, [['device', 'kosmos-cp1', undefined]]);
});

test('selecting a Spectrum from Pseudocode opens the compatible C editor', () => {
    const {editor, calls} = editorFor('pseudocode', null);
    editor.chooseEditorMachine('zx48');
    assert.deepEqual(calls, []);
    editor.chooseEditorMachine('__all_machines__');
    editor.chooseEditorMachine('zx48');
    assert.deepEqual(calls, [['device', 'zx48', 'c']]);
});
