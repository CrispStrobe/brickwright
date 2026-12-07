// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {balancedFrom, scopeAfter} from './helpers/js-scope.mjs';

const media = new URL('../overlay/scratch-gui/src/lib/bw-machines/cpm65-media/', import.meta.url);

test('the Code source-disk implementation matches the pinned Media Lab files', () => {
    const provenance = JSON.parse(readFileSync(new URL('provenance.json', media), 'utf8'));
    assert.match(provenance.revision, /^[0-9a-f]{40}$/);
    assert.deepEqual(Object.keys(provenance.files), ['profiles.mjs', 'stage-source.mjs']);
    for (const [file, hash] of Object.entries(provenance.files)) {
        assert.equal(createHash('sha256').update(readFileSync(new URL(file, media))).digest('hex'), hash, file);
    }
});

const sourceFile = path => readFileSync(new URL('../overlay/scratch-gui/src/components/' + path,
    import.meta.url), 'utf8');

test('CP/M-65 assembles current Code text and cancels outdated or stopped runs', async () => {
    const editorSource = sourceFile('tw-pseudocode/pseudocode-importer.jsx');
    const guiSource = sourceFile('gui/gui.jsx');
    const vm = {runtime: {}};
    const media = {};
    const started = [];
    const prepared = [];
    let openedCode = 0;
    let updateDuringPreparation;
    const createKim1CpmAsmTerminal = async (input, text, locale) => {
        assert.equal(input, media);
        assert.equal(locale, 'en');
        const session = {text, disposed: false, dispose () { this.disposed = true; }};
        prepared.push(session);
        updateDuringPreparation?.();
        return session;
    };
    const marker = 'onOpenKim1Code={loadMedia =>';
    const offset = guiSource.indexOf(marker);
    assert.ok(offset >= 0);
    const body = balancedFrom(guiSource, offset + marker.length, '{', '}')
        .replace("await import('../../lib/bw-machines/kim1-cpm65-asm.js')", '({createKim1CpmAsmTerminal: prepare})');
    const open = new Function('vm', 'props', 'window', 'activateCodeTab', 'kim1T', 'startStandaloneTerminal', 'prepare',
        'setStandaloneMachine', `return loadMedia => ${body};`)(vm,
        {intl: {locale: 'en'}, onActivateTab () {}}, new EventTarget(),
        () => { openedCode++; }, (_locale, key) => key, session => started.push(session), createKim1CpmAsmTerminal,
        standalone => assert.equal(standalone, false));
    open(async signal => {
        assert.equal(signal.aborted, false);
        return media;
    });
    assert.equal(openedCode, 1);
    const program = vm.runtime.bwLibraryCode;
    const editor = {
        props: {vm},
        state: {busy: false, libraryProgram: program, asm: program.text},
        activeCode () { return this.state.asm; },
        setState (values) { Object.assign(this.state, values); }
    };
    const method = (signature, prefix = '') => new Function(
        `return ${prefix}function () ${scopeAfter(editorSource, signature)};`)().bind(editor);
    const run = method('runLibraryProgram = async () =>', 'async ');
    editor.cancelLibraryProgramRun = method('cancelLibraryProgramRun ()');
    await run();
    editor.state.asm = 'start:\\n    rts';
    await run();
    assert.deepEqual(started.map(session => session.text), [program.text, 'start:\\n    rts']);
    updateDuringPreparation = () => { editor.state.asm = 'new draft'; };
    await run();
    assert.equal(prepared.at(-1).disposed, true);
    assert.equal(started.length, 2);
    assert.equal(editor.state.busy, false);

    const loading = Promise.withResolvers();
    const disk = Promise.withResolvers();
    open(signal => {
        loading.resolve(signal);
        return disk.promise;
    });
    editor.state.libraryProgram = vm.runtime.bwLibraryCode;
    const cancelledRun = run();
    const signal = await loading.promise;
    method('stopCodeRun ()')();
    assert.equal(signal.aborted, true);
    disk.resolve(media);
    await cancelledRun;
    assert.equal(prepared.length, 3);
    assert.equal(started.length, 2);
    assert.equal(editor.state.busy, false);
});
