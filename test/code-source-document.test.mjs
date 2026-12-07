// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    CODE_DOCUMENT_MAX_BYTES,
    createCodeDocument,
    readCodeDocument,
    validateCodeDocumentRecord,
    editCodeDocument,
    selectCodeDocumentLanguage,
    selectPascalEngine, selectPascalRunProfile, pascalRunProfile,
    pascalEditorText, applyPascalEditorText,
    addCodeProjection,
    restoreCodeDocumentState,
    serializeCodeDocument,
    codeDocumentConversionRefusal
} from '../overlay/scratch-gui/src/lib/code-source-document.js';

const source = 'DEVICE PICO\nWHEN flag clicked:\n  say "authored"';
const ownedJs = '// owned-console-v1: registered async flag tasks, awaited input and finite waits.\n' +
    'codeRun.spawn(async codeRun => { console.log(await codeRun.input("Name?")); });';

test('legacy source migrates in the editor while archive validation keeps exact legacy data', () => {
    const legacy = {lang: 'pseudocode', code: source};
    assert.equal(validateCodeDocumentRecord(legacy), legacy);
    assert.equal(JSON.stringify(legacy), JSON.stringify({lang: 'pseudocode', code: source}));
    const migrated = readCodeDocument(legacy);
    assert.equal(migrated.lang, 'pseudocode');
    assert.equal(migrated.code, source);
    assert.equal(migrated.target, 'pico');
    assert.equal(migrated.revision, 1);
    assert.equal(migrated.selectedLang, 'pseudocode');
    assert.deepEqual(migrated.projections, {});
});

test('a selected generated view survives save/reopen without replacing its authored source', () => {
    const options = {driver: 'shim', async: true, events: false, execution: 'owned-console-v1'};
    const initial = createCodeDocument({lang: 'pseudocode', code: source, generationOptions: options});
    const derived = addCodeProjection(initial, {lang: 'javascript', code: ownedJs,
        sourceRevision: initial.revision, options, diagnostics: {warnings: [], exact: true}});
    const restored = restoreCodeDocumentState(JSON.parse(serializeCodeDocument(derived)));
    assert.equal(restored.lang, 'javascript');
    assert.equal(restored.buffers.javascript, ownedJs);
    assert.equal(restored.buffers.pseudocode, source);
    assert.equal(restored.codeDocument.lang, 'pseudocode');
    assert.equal(restored.codeDocument.code, source);
    assert.equal(restored.codeTarget, 'pico');
    assert.equal(restored.codeRuntime, 'javascript');
    assert.deepEqual(restored.codeDocument.generationOptions, options);
    assert.deepEqual(restored.codeDocument.projections.javascript.diagnostics, {warnings: [], exact: true});
    const back = restoreCodeDocumentState(selectCodeDocumentLanguage(restored.codeDocument, 'pseudocode'));
    assert.equal(back.lang, 'pseudocode');
    assert.equal(back.buffers.pseudocode, source, 'returning to authored text does not reverse-read async JS');
    assert.equal(initial.selectedLang, 'pseudocode', 'view creation did not mutate the preceding source');
});

test('editing Python keeps the selected device after the pseudocode projection disappears', () => {
    const initial = createCodeDocument({lang: 'pseudocode', code: source});
    const projected = addCodeProjection(initial, {lang: 'python', code: 'print("authored")', sourceRevision: 1});
    const edited = editCodeDocument(projected, {lang: 'python', code: 'print("visible edit")'});
    const reopened = restoreCodeDocumentState(JSON.parse(serializeCodeDocument(edited)));
    assert.equal(reopened.lang, 'python');
    assert.equal(reopened.buffers.python, 'print("visible edit")');
    assert.equal(reopened.buffers.pseudocode, '');
    assert.equal(reopened.codeTarget, 'pico', 'routing no longer depends on an emptied language buffer');
    assert.equal(reopened.codeRuntime, 'skulpt');
    assert.equal(edited.revision, 2);
    assert.deepEqual(edited.projections, {});
});

test('independent authored dialect drafts survive source edits and fresh restore without retaining stale generated views', () => {
    const bbc = createCodeDocument({lang: 'basic', code: 'PRINT "BBC"'});
    const ack = addCodeProjection(bbc, {lang: 'ack-basic', code: '10 PRINT "ACK"', sourceRevision: 1,
        options: {inAppDraft: true}});
    const generated = addCodeProjection(ack, {lang: 'python', code: 'print("BBC")', sourceRevision: 1});
    const mainEdit = editCodeDocument(generated, {lang: 'basic', code: 'PRINT "BBC edit"'});
    assert.equal(mainEdit.projections.python, undefined);
    assert.equal(mainEdit.projections['ack-basic'].code, '10 PRINT "ACK"');
    assert.equal(mainEdit.projections['ack-basic'].sourceRevision, 2);
    const draftEdit = editCodeDocument(mainEdit, {lang: 'ack-basic', code: '10 PRINT "ACK edit"'});
    assert.equal(draftEdit.lang, 'basic');
    assert.equal(draftEdit.code, 'PRINT "BBC edit"');
    assert.equal(draftEdit.revision, 3);
    assert.equal(draftEdit.selectedLang, 'ack-basic');
    assert.equal(addCodeProjection(draftEdit, {lang: 'python', code: 'obsolete', sourceRevision: 2}), draftEdit);
    const restored = restoreCodeDocumentState(readCodeDocument(JSON.parse(serializeCodeDocument(draftEdit))));
    assert.equal(restored.lang, 'ack-basic');
    assert.equal(restored.buffers.basic, 'PRINT "BBC edit"');
    assert.equal(restored.buffers['ack-basic'], '10 PRINT "ACK edit"');
    assert.equal(restored.buffers.python, '');
});

test('explicit no-device state is durable even if older source still contains a DEVICE line', () => {
    const document = createCodeDocument({lang: 'pseudocode', code: source, target: null});
    assert.equal(readCodeDocument(JSON.parse(serializeCodeDocument(document))).target, null);
    const edited = editCodeDocument(document, {lang: 'python', code: 'print(42)', target: null});
    assert.equal(edited.target, null);
    const changed = editCodeDocument(document, {lang: 'pseudocode', code: 'DEVICE NANO\n'});
    assert.equal(changed.target, 'arduino-nano');
    assert.equal(editCodeDocument(changed, {lang: 'pseudocode', code: 'say "no device"'}).target, null);
});

for (const lang of ['basic', 'ack-basic', 'python']) {
    test(`retargeting an independent ${lang} draft retains authored bytes and expires generated views`, () => {
        const primary = 'say "primary source"\r\n';
        const drafts = {basic: 'PRINT "BBC"\r\n', 'ack-basic': '10 PRINT "ACK"\n', python: 'print("Python")\n'};
        let document = createCodeDocument({lang: 'pseudocode', code: primary, target: null});
        for (const [id, code] of Object.entries(drafts)) {
            document = addCodeProjection(document, {lang: id, code, sourceRevision: document.revision,
                options: {inAppDraft: true}});
        }
        document = addCodeProjection(document, {lang: 'c', code: 'old target C', sourceRevision: document.revision});
        const targeted = editCodeDocument(document, {lang, code: drafts[lang], target: 'PICO', runtime: 'selected-runtime'});
        assert.equal(targeted.target, 'pico');
        assert.equal(targeted.lang, 'pseudocode');
        assert.equal(targeted.code, primary);
        assert.equal(targeted.selectedLang, lang);
        assert.equal(targeted.runtime, 'selected-runtime');
        assert.deepEqual(Object.keys(targeted.projections).sort(), Object.keys(drafts).sort());
        const restored = restoreCodeDocumentState(readCodeDocument(JSON.parse(serializeCodeDocument(targeted))));
        assert.equal(restored.codeTarget, 'pico');
        assert.equal(restored.buffers.pseudocode, primary);
        for (const [id, code] of Object.entries(drafts)) {
            assert.equal(restored.buffers[id], code);
            assert.equal(targeted.projections[id].sourceRevision, targeted.revision);
        }
        assert.equal(restored.buffers.c, '');
        assert.equal(document.projections.c.code, 'old target C', 'retargeting must not mutate the prior undo snapshot');
        const inApp = editCodeDocument(targeted, {lang, code: drafts[lang], target: null, runtime: null});
        assert.equal(inApp.target, null);
        assert.equal(inApp.code, primary);
        assert.equal(inApp.projections[lang].code, drafts[lang]);
        assert.equal(readCodeDocument(JSON.parse(serializeCodeDocument(inApp))).target, null);
    });
}

test('independent draft edits preserve an unchanged normalized target and its generated views', () => {
    let document = createCodeDocument({lang: 'basic', code: 'PRINT "primary"', target: 'pico'});
    document = addCodeProjection(document, {lang: 'python', code: 'print("draft")', sourceRevision: 1,
        options: {inAppDraft: true}});
    document = addCodeProjection(document, {lang: 'c', code: 'current target C', sourceRevision: 1});
    document = selectCodeDocumentLanguage(document, 'python', {runtime: 'pico-micropython'});
    for (const target of [undefined, 'PICO']) {
        const edited = editCodeDocument(document, {lang: 'python', code: 'print("edited")', target});
        assert.equal(edited.target, 'pico');
        assert.equal(edited.projections.c.code, 'current target C');
        assert.equal(edited.projections.c.sourceRevision, edited.revision);
        assert.equal(edited.projections.python.code, 'print("edited")');
        assert.equal(edited.code, document.code);
        assert.equal(edited.runtime, 'pico-micropython');
    }
    for (const runtime of [null, 'explicit-runtime']) {
        assert.equal(editCodeDocument(document, {lang: 'python', code: 'print("draft")', runtime}).runtime, runtime);
    }
    assert.throws(() => editCodeDocument(document, {lang: 'python', code: 'print("draft")', target: 'bad target'}),
        /target must be a device identifier or null/);
});

test('edit/revert rejects a delayed projection from the earlier identical source', () => {
    const original = createCodeDocument({lang: 'pseudocode', code: source});
    const changed = editCodeDocument(original, {lang: 'pseudocode', code: `${source}\n  say "new"`});
    const reverted = editCodeDocument(changed, {lang: 'pseudocode', code: source});
    assert.equal(reverted.code, original.code);
    assert.equal(reverted.revision, 3);
    assert.equal(addCodeProjection(reverted, {lang: 'python', code: 'stale', sourceRevision: 1}), reverted);
    assert.deepEqual(reverted.projections, {});
});

test('opening an empty target language preserves the source and selected target on reopen', () => {
    const original = createCodeDocument({lang: 'pseudocode', code: source});
    const selected = selectCodeDocumentLanguage(original, 'python');
    const reopened = restoreCodeDocumentState(JSON.parse(serializeCodeDocument(selected)));
    assert.equal(reopened.lang, 'python');
    assert.equal(reopened.buffers.python, '');
    assert.equal(reopened.buffers.pseudocode, source);
    assert.equal(reopened.codeDocument.code, source);
    assert.equal(reopened.codeTarget, 'pico');
});

test('replacement buffers contain only the new document, including a valid empty source', () => {
    const empty = createCodeDocument({lang: 'python', code: '', target: 'pico', runtime: 'skulpt'});
    const reopened = restoreCodeDocumentState(JSON.parse(serializeCodeDocument(empty)));
    assert.equal(reopened.lang, 'python');
    assert.equal(reopened.codeTarget, 'pico');
    assert.equal(reopened.codeRuntime, 'skulpt');
    assert.ok(Object.values(reopened.buffers).every(code => code === ''));
    assert.equal(reopened.buffers.asm, '');
    assert.equal(reopened.buffers.javascript, '');
});

test('owned-JS provenance survives editing away its generated marker and saving again', () => {
    const original = createCodeDocument({lang: 'pseudocode', code: 'WHEN flag clicked:\n  say "hi"'});
    const generated = addCodeProjection(original, {lang: 'javascript', code: ownedJs, sourceRevision: 1});
    assert.match(codeDocumentConversionRefusal(generated, 'javascript', ownedJs), /cannot be converted/);
    assert.equal(codeDocumentConversionRefusal(generated, 'pseudocode', original.code), null);
    const withoutMarker = 'codeRun.spawn(async task => console.log(await task.input("Changed?")));';
    const edited = editCodeDocument(generated, {lang: 'javascript', code: withoutMarker, execution: null});
    const reopened = readCodeDocument(JSON.parse(serializeCodeDocument(edited)));
    assert.equal(reopened.lang, 'javascript');
    assert.equal(reopened.execution, 'owned-console-v1');
    assert.equal(reopened.code, withoutMarker);
    assert.match(codeDocumentConversionRefusal(reopened, 'javascript', reopened.code), /cannot be converted/);
    assert.equal(codeDocumentConversionRefusal(createCodeDocument({lang: 'javascript', code: 'console.log(1)'}),
        'javascript', 'console.log(1)'), null);
});

test('opening owned generated JS directly recognizes its declared contract', () => {
    const legacy = {lang: 'javascript', code: ownedJs};
    assert.equal(readCodeDocument(legacy).execution, 'owned-console-v1');
    assert.match(codeDocumentConversionRefusal(null, 'javascript', ownedJs), /cannot be converted/);
    assert.equal(codeDocumentConversionRefusal(null, 'javascript', 'console.log("owned-console-v1")'), null);
});

test('saved view metadata is copied, not held by reference to conversion options or diagnostics', () => {
    const options = {driver: 'shim', nested: {mode: 'original'}};
    const report = {warnings: [{message: 'original'}]};
    const initial = createCodeDocument({code: 'say "a"', generationOptions: options});
    const projected = addCodeProjection(initial, {lang: 'python', code: 'print("a")',
        sourceRevision: 1, options, diagnostics: report});
    options.nested.mode = 'changed';
    report.warnings[0].message = 'changed';
    assert.equal(initial.generationOptions.nested.mode, 'original');
    assert.equal(projected.projections.python.options.nested.mode, 'original');
    assert.equal(projected.projections.python.diagnostics.warnings[0].message, 'original');
});

test('future versions and invalid projection identities refuse instead of becoming empty editors', () => {
    const original = createCodeDocument({code: source});
    assert.throws(() => readCodeDocument({...original, version: 2}), /unsupported version/);
    assert.throws(() => readCodeDocument({...original, revision: 0}), /source revision/);
    assert.throws(() => readCodeDocument({...original, selectedLang: 'unknown'}), /unsupported language/);
    assert.throws(() => readCodeDocument({...original, projections: {python: {
        code: 'print(1)', sourceRevision: 99, options: {}, diagnostics: null, execution: null
    }}}), /source revision/);
    assert.throws(() => readCodeDocument({...original, projections: {pseudocode: {
        code: 'replacement', sourceRevision: 1, options: {}, diagnostics: null, execution: null
    }}}), /cannot replace authored/);
    assert.equal(original.code, source);
});

test('projection growth keeps author and generated view visible while persistence refuses the whole envelope', () => {
    const sourceText = '€'.repeat(90000);
    const original = createCodeDocument({lang: 'pseudocode', code: sourceText});
    assert.ok(new TextEncoder().encode(serializeCodeDocument(original)).byteLength < CODE_DOCUMENT_MAX_BYTES);
    const generatedText = '£'.repeat(150000);
    const generated = addCodeProjection(original, {lang: 'python', code: generatedText, sourceRevision: 1});
    const visible = restoreCodeDocumentState(generated);
    assert.equal(visible.buffers.pseudocode, sourceText);
    assert.equal(visible.buffers.python, generatedText);
    assert.equal(visible.lang, 'python');
    assert.throws(() => serializeCodeDocument(generated), /exceeds.*bytes.*source was not saved/);
    assert.throws(() => validateCodeDocumentRecord(generated), /exceeds.*bytes/);
    assert.throws(() => readCodeDocument(generated), /exceeds.*bytes/);
    assert.equal(original.code, sourceText);
    assert.deepEqual(original.projections, {});
});

test('typing past the storage quota retains every source character and later edits remain usable', () => {
    const original = createCodeDocument({lang: 'python', code: 'print(1)', target: 'pico'});
    const oversizedText = `print("${'€'.repeat(180000)}")`;
    const edited = editCodeDocument(original, {lang: 'python', code: oversizedText});
    assert.equal(edited.code, oversizedText);
    assert.equal(edited.target, 'pico');
    assert.equal(restoreCodeDocumentState(edited).buffers.python, oversizedText);
    assert.throws(() => serializeCodeDocument(edited), /exceeds.*bytes.*source was not saved/);
    const selected = selectCodeDocumentLanguage(edited, 'javascript');
    assert.equal(restoreCodeDocumentState(selected).buffers.python, oversizedText);
    const larger = editCodeDocument(edited, {lang: 'python', code: `${oversizedText}\nprint(2)`});
    assert.equal(larger.code, `${oversizedText}\nprint(2)`);
    const repaired = editCodeDocument(larger, {lang: 'python', code: 'print("small again")'});
    assert.equal(readCodeDocument(JSON.parse(serializeCodeDocument(repaired))).code, 'print("small again")');
    assert.equal(createCodeDocument({lang: 'python', code: oversizedText}).code, oversizedText,
        'opening a large authored text file also keeps its content in memory');
});

test('Pascal migration remembers the historical ACK action for each machine after edit/save/reopen', () => {
    const source = 'program Check(output);\r\n{ Prüfsumme π }\r\nbegin writeln(42) end.\r\n';
    const legacy = {lang: 'pascal', code: source};
    assert.deepEqual(validateCodeDocumentRecord(legacy), legacy);
    const initial = readCodeDocument(legacy);
    const stage = selectPascalRunProfile(initial, null, 'bw-ack-in-app-em44-run');
    const changed = editCodeDocument(stage, {lang: 'pascal', code: source.replace('42', '48')});
    const machine = selectPascalRunProfile(editCodeDocument(changed, {lang: 'pascal', code: changed.code, target: 'z80'}),
        'z80', 'bw-ack-z80bench-run');
    const reopened = readCodeDocument(JSON.parse(serializeCodeDocument(machine)));
    assert.equal(reopened.code, source.replace('42', '48'));
    assert.equal(reopened.pascal.engine, 'ack');
    assert.equal(reopened.target, 'z80');
    assert.equal(pascalRunProfile(reopened, reopened.target), 'bw-ack-z80bench-run');
    assert.equal(pascalRunProfile(reopened, null), 'bw-ack-in-app-em44-run');
    assert.equal(pascalRunProfile(initial, null), null);
});

test('independent Pascal engines retain literal drafts, providers and unsupported actions', () => {
    const ackText = '{ ä }\r\nprogram First; begin end.\r\n';
    const futureText = '{ λ }\nprogram Second; begin end.\n';
    const ack = createCodeDocument({lang: 'pascal', code: ackText,
        pascal: {engine: 'ack', provider: 'standalone-pascal', profiles: {'scratch-stage': 'bw-ack-in-app-em44-run'}}});
    const switched = selectPascalEngine(ack, 'future-engine');
    assert.equal(switched.code, '');
    const future = selectPascalRunProfile(editCodeDocument(switched, {lang: 'pascal', code: futureText, target: 'z80'}),
        'z80', 'future-profile');
    const back = selectPascalEngine(future, 'ack');
    assert.equal(back.code, ackText);
    assert.deepEqual(back.pascal.profiles, ack.pascal.profiles);
    assert.equal(back.pascal.provider, 'standalone-pascal');
    const revised = editCodeDocument(back, {lang: 'pascal', code: ackText.replace('First', 'Changed'), target: null});
    const otherLanguage = editCodeDocument(revised, {lang: 'javascript', code: 'console.log(42)'});
    const fresh = restoreCodeDocumentState(JSON.parse(serializeCodeDocument(otherLanguage)));
    assert.equal(fresh.buffers.pascal, revised.code);
    const selected = selectCodeDocumentLanguage(fresh.codeDocument, 'pascal');
    const restored = selectPascalEngine(selected, 'future-engine');
    assert.equal(restoreCodeDocumentState(restored).buffers.pascal, futureText);
    assert.equal(pascalRunProfile(restored, 'z80'), 'future-profile');
    assert.equal(restored.code, otherLanguage.code);
    assert.equal(selectPascalEngine(restored, 'ack').projections.pascal.code, revised.code);
    assert.throws(() => readCodeDocument({...ack, pascal: {...ack.pascal, drafts: {ack: {}}}}), /inactive Pascal draft/);
});

test('a visual Pascal edit retains the source file line endings across edit, insert and delete', () => {
    const mixed = '{ Grüße }\r\nprogram A;\nbegin\rend.\r\n';
    const display = pascalEditorText(mixed);
    assert.equal(display, '{ Grüße }\nprogram A;\nbegin\nend.\n');
    assert.equal(applyPascalEditorText(mixed, display), mixed);
    assert.equal(applyPascalEditorText(mixed, display.replace('A;', 'B;')), mixed.replace('A;', 'B;'));
    assert.equal(applyPascalEditorText(mixed, display.replace('begin\n', 'begin\n  writeln(42);\n')),
        '{ Grüße }\r\nprogram A;\nbegin\r  writeln(42);\rend.\r\n');
    assert.equal(applyPascalEditorText(mixed, display.replace('program A;\n', '')),
        '{ Grüße }\r\nbegin\rend.\r\n');
    for (const separator of ['\r\n', '\r', '\n']) {
        const value = 'program P;\nbegin\nend.\n'.replaceAll('\n', separator);
        const edited = applyPascalEditorText(value, 'program P;\nbegin\n  writeln(48)\nend.\n');
        assert.equal(edited, 'program P;\nbegin\n  writeln(48)\nend.\n'.replaceAll('\n', separator));
    }
});
