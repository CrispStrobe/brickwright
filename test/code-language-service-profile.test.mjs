// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {basic6502Cpu} from '../overlay/scratch-gui/src/lib/basic-6502-profiles.js';
import {scopeAfter} from './helpers/js-scope.mjs';
import {CodeLanguageServiceSession, codeLanguageCapabilities}
    from '../overlay/scratch-gui/src/lib/code-language-service.js';
import {pythonCodeProfiles, selectedPythonCodeProfile}
    from '../overlay/scratch-gui/src/lib/python-code-profiles.js';

// Exercise the importer's actual profile and identity adapters. The machine
// picker is an external input; no replacement profile-selection model is used.
const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const Adapter = new Function('basic6502Cpu', 'pythonCodeProfiles', 'selectedPythonCodeProfile', `return class {
    codeLanguageServiceContext () ${scopeAfter(importer, 'codeLanguageServiceContext () {')}
    ideEditorIdentity () ${scopeAfter(importer, 'ideEditorIdentity () {')}
    pythonProfiles (target) ${scopeAfter(importer, 'pythonProfiles (target = this.currentDevice()) {')}
}`)(basic6502Cpu, pythonCodeProfiles, selectedPythonCodeProfile);
const fixture = patch => {
    const adapter = new Adapter();
    adapter.props = {vm: {runtime: {}}};
    adapter.state = {lang: 'javascript', jsExecution: 'classic', driverMode: 'shim',
        buffers: {javascript: 'console.log(42);', python: 'print(42)'},
        codeDocument: {runtime: 'javascript'}, ...patch};
    adapter.codeDevice = () => adapter.device || null;
    return adapter;
};
const contextFor = adapter => ({...adapter.codeLanguageServiceContext(),
    sourceIdentity: adapter.ideEditorIdentity(), revision: 1, source: adapter.state.buffers[adapter.state.lang], active: true});

test('the actual importer exposes only the selected in-app JavaScript console profile', () => {
    const editor = fixture();
    assert.equal(editor.codeLanguageServiceContext().runtime, 'javascript-console');
    assert.equal(editor.codeLanguageServiceContext().profile, 'classic');
    editor.state = {...editor.state, jsExecution: 'owned-console-v1'};
    assert.equal(editor.codeLanguageServiceContext().profile, 'owned-console-v1');
    assert.ok(codeLanguageCapabilities(contextFor(editor)).includes('completion'));
});

test('a JavaScript label does not advertise console APIs on a board, guest or simulator route', () => {
    const editors = [fixture({lang: 'python'}), fixture({libraryProgram: {interpreter: 'dojs'}}),
        fixture({driverMode: 'simulator'}), fixture({codeDocument: {runtime: 'future-runtime'}}),
        fixture({jsExecution: 'future-profile'})];
    const machine = fixture();
    machine.device = 'microbit';
    editors.push(machine);
    for (const editor of editors) assert.deepEqual(codeLanguageCapabilities(contextFor(editor)), []);
});

test('the Python service follows the actual selected in-app Skulpt profile, including saved preference fallback', () => {
    for (const pythonRunProfile of [undefined, 'skulpt', 'pico-usb', 'future-profile']) {
        const editor = fixture({lang: 'python', codeDocument: {runtime: 'skulpt'}, pythonRunProfile});
        assert.equal(editor.codeLanguageServiceContext().runtime, 'skulpt');
        assert.equal(editor.codeLanguageServiceContext().profile, 'skulpt');
        assert.equal(codeLanguageCapabilities(contextFor(editor)).length, 5);
    }
    const editor = fixture({lang: 'python', codeDocument: {}, driverMode: 'simulator'});
    assert.equal(editor.codeLanguageServiceContext().runtime, 'skulpt',
        'the simulator prompt-replay route belongs only to JavaScript; in-app Python still runs Skulpt');
});

test('Python board, guest and mismatched saved runtimes do not inherit in-app APIs', () => {
    const editors = [
        fixture({lang: 'python', codeDocument: {runtime: 'pico-micropython'}}),
        fixture({lang: 'python', codeDocument: {runtime: 'future-runtime'}}),
        fixture({lang: 'python', codeDocument: {runtime: 'skulpt'}, libraryProgram: {interpreter: 'guest-python'}}),
        fixture({lang: 'micropython', codeDocument: {runtime: 'skulpt'}})
    ];
    for (const device of ['pico', 'microbit', 'calliopemini', 'spike', 'i8086']) {
        const editor = fixture({lang: 'python', codeDocument: {runtime: 'skulpt'}});
        editor.device = device;
        editors.push(editor);
    }
    for (const editor of editors) assert.deepEqual(codeLanguageCapabilities(contextFor(editor)), []);
});

test('Python target and preference changes retire replies before runtime synchronization', async () => {
    for (const change of [editor => { editor.device = 'pico'; },
        editor => { editor.state = {...editor.state, pythonRunProfile: 'pico-usb'}; }]) {
        const editor = fixture({lang: 'python', codeDocument: {runtime: 'skulpt'}});
        const session = new CodeLanguageServiceSession({loadProvider: async () => ({
            id: 'fixture', capabilities: ['outline'], outline: () => []
        })});
        const original = contextFor(editor);
        session.update(original);
        const reply = await session.request('outline');
        change(editor);
        const next = contextFor(editor);
        assert.equal(next.sourceIdentity, original.sourceIdentity);
        assert.equal(session.update(next), true);
        assert.equal(session.isCurrent(reply), false);
    }
});

test('a same-text runtime selection invalidates old service locations before the run route updates', async () => {
    const editor = fixture();
    const session = new CodeLanguageServiceSession({loadProvider: async () => ({
        id: 'fixture', capabilities: ['outline'], outline: () => [{name: 'console', kind: 'object', from: 0, to: 7}]
    })});
    const initial = contextFor(editor);
    session.update(initial);
    const reply = await session.request('outline');
    editor.state = {...editor.state, jsExecution: 'owned-console-v1'};
    const next = contextFor(editor);
    assert.equal(next.sourceIdentity, initial.sourceIdentity, 'profile identity is separate from unchanged source');
    assert.equal(session.update(next), true);
    assert.equal(session.isCurrent(reply), false);

    editor.state = {...editor.state, driverMode: 'simulator'};
    assert.equal(session.update(contextFor(editor)), true);
    assert.deepEqual(codeLanguageCapabilities(contextFor(editor)), []);
});

test('VM and buffer replacement invalidate locations even when document bytes are unchanged', async () => {
    for (const replace of [editor => { editor.props = {...editor.props, vm: {runtime: {}}}; },
        editor => { editor.state = {...editor.state, buffers: {...editor.state.buffers}}; }]) {
        const editor = fixture();
        const session = new CodeLanguageServiceSession({loadProvider: async () => ({
            id: 'fixture', capabilities: ['outline'], outline: () => []
        })});
        const initial = contextFor(editor);
        session.update(initial);
        const reply = await session.request('outline');
        replace(editor);
        const next = contextFor(editor);
        assert.equal(initial.source, next.source);
        assert.notEqual(initial.sourceIdentity, next.sourceIdentity);
        session.update(next);
        assert.equal(session.isCurrent(reply), false);
    }
});

test('the importer exposes 6502 editing only for its explicit in-app BBC BASIC route', async () => {
    const source = '[.entry LDA #42:RTS]\nCALL entry';
    const editor = fixture({lang: 'basic', basicProfile: 'bbc6502', buffers: {bbc6502: source},
        codeDocument: {lang: 'basic'}});
    const context = () => ({...contextFor(editor), source});
    const session = new CodeLanguageServiceSession();
    const initial = context();
    assert.equal(initial.runtime, 'bbc6502');
    assert.equal(initial.profile, 'bbc6502');
    session.update(initial);
    const reply = await session.request('definition', {position: source.length});
    assert.equal(source.slice(reply.value.from, reply.value.to), '.entry');
    editor.device = 'kim1';
    assert.deepEqual(codeLanguageCapabilities(context()), []);
    editor.device = null;
    editor.state.libraryProgram = {interpreter: 'bbc'};
    assert.deepEqual(codeLanguageCapabilities(context()), []);
    editor.state.libraryProgram = null;
    for (const profile of ['bbc', 'crispbasic', 'ms', 'crispbasic-sdl', 'c64-basic']) {
        editor.state.basicProfile = profile;
        const target = context();
        assert.notEqual(target.sourceIdentity, initial.sourceIdentity);
        assert.deepEqual(codeLanguageCapabilities(target), []);
        session.update(target);
        assert.equal(session.isCurrent(reply), false);
    }
});

test('the importer retires W65C02 help on an identical-source NMOS profile change', async () => {
    const source = '[STZ &70:RTS]';
    const editor = fixture({lang: 'basic', basicProfile: 'bbcw65c02', buffers: {bbcw65c02: source, bbc6502: source}});
    const session = new CodeLanguageServiceSession();
    const initial = {...contextFor(editor), source};
    assert.equal(initial.runtime, 'bbcw65c02');
    assert.equal(initial.profile, 'bbcw65c02');
    session.update(initial);
    const reply = await session.request('hover', {position: 2});
    assert.equal(reply.value.signature, 'W65C02 · STZ');
    editor.state.basicProfile = 'bbc6502';
    session.update({...contextFor(editor), source});
    assert.equal(session.isCurrent(reply), false);
    assert.equal(await session.request('hover', {position: 2}), null);
    session.dispose();
});

test('portable Z80 help is invalidated when the editor changes to a Z80 machine', async () => {
    const source = '[EXX:RET]';
    const editor = fixture({lang: 'basic', basicProfile: 'bbcz80asm', buffers: {bbcz80asm: source}});
    const session = new CodeLanguageServiceSession();
    const initial = {...contextFor(editor), source};
    assert.equal(initial.runtime, 'bbcz80asm');
    assert.equal(initial.profile, 'bbcz80asm');
    session.update(initial);
    const reply = await session.request('hover', {position: 2});
    assert.equal(reply.value.signature, 'Z80 · EXX');
    editor.device = 'z80';
    const machine = {...contextFor(editor), source};
    assert.deepEqual(codeLanguageCapabilities(machine), []);
    session.update(machine);
    assert.equal(session.isCurrent(reply), false);
    session.dispose();
});
