// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {readFileSync} from 'node:fs';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import * as library from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {ACK_PASCAL_C89_PROVIDER, ackPascalC89Available, ackArtifactFormat, ackAvailableRoutes, ackRouteAvailable, ackRouteFor, ackUsesPackagedCompiler,
    compileAck, isAckEm} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {pascalCrcProviderSource} from '../overlay/scratch-gui/src/lib/pascal-crc-provider-source.js';
import {runAckExternalEm} from '../overlay/scratch-gui/src/lib/bw-lang/ack-em-console.js';
import {CODE_AUTOSAVE_KEY} from '../overlay/scratch-gui/src/lib/hard-reload.js';
import {ackWasmBundle, loadAckCompiler} from './helpers/ack-wasm-package.mjs';
import {createCodeDocument, addCodeProjection, editCodeDocument, serializeCodeDocument, selectLlvmBuild,
    selectCrispLibFirmwareProfile,
    restoreCodeDocumentState, retainPascalExampleDrafts, selectPascalCrcProvider, selectPascalEngine, pascalRouteRefusal} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {llvmPackRecord, llvmPackIdentity} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-pack.js';
import {llvmProfile, llvmCxxAvailable} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-route.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {attachBrickwrightState, extractBrickwrightState, BUNDLE_PATH,
    BUNDLE_FORMAT, BUNDLE_VERSION} from '../overlay/scratch-gui/src/lib/bw-project-bundle.js';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const memoryStorage = initial => {
    const values = new Map(Object.entries(initial));
    return {
        get length () { return values.size; },
        key: index => [...values.keys()][index] ?? null,
        getItem: key => values.has(key) ? values.get(key) : null,
        setItem: (key, value) => values.set(key, String(value)),
        removeItem: key => values.delete(key),
        dump: () => Object.fromEntries(values)
    };
};
const archive = async code => {
    const zip = new JSZip();
    zip.file('project.json', JSON.stringify({targets: [], meta: {semver: '3.0.0'}}));
    if (code) zip.file(BUNDLE_PATH, JSON.stringify({format: BUNDLE_FORMAT, version: BUNDLE_VERSION,
        state: {code}}));
    return zip.generateAsync({type: 'nodebuffer'});
};
const asArrayBuffer = bytes => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
const withBrowser = async action => {
    const previous = Object.fromEntries(['localStorage', 'window', 'CustomEvent'].map(key =>
        [key, {exists: Object.hasOwn(globalThis, key), value: globalThis[key]}]));
    globalThis.window = {dispatchEvent: () => {}};
    globalThis.CustomEvent = class { constructor (type, options = {}) { this.type = type; this.detail = options.detail; } };
    try { await action(); } finally {
        for (const [key, entry] of Object.entries(previous)) {
            if (entry.exists) globalThis[key] = entry.value;
            else delete globalThis[key];
        }
    }
};

test('real project save/open preserves source, selected generated text, target and engine', async () => {
    await withBrowser(async () => {
        const source = 'DEVICE PICO\nWHEN flag clicked:\n  say "original"';
        const document = addCodeProjection(createCodeDocument({code: source}), {
            lang: 'python', code: 'print("visible generated")', sourceRevision: 1,
            options: {driver: 'shim'}, diagnostics: {warnings: []}, runtime: 'skulpt'
        });
        const saved = serializeCodeDocument(document);
        globalThis.localStorage = memoryStorage({'bw-code-autosave': saved});
        const base = await archive();
        const result = await attachBrickwrightState(new Blob([base]));
        const zip = await JSZip.loadAsync(await result.arrayBuffer());
        const sidecar = JSON.parse(await zip.file(BUNDLE_PATH).async('text'));
        assert.equal(sidecar.state.code.lang, 'pseudocode');
        assert.equal(sidecar.state.code.code, source);
        assert.equal(sidecar.state.code.selectedLang, 'python');

        globalThis.localStorage = memoryStorage({'bw-code-autosave': JSON.stringify({lang: 'javascript',
            code: 'old project'}), 'bw-theme': 'dark'});
        const bytes = Buffer.from(await result.arrayBuffer());
        const loaded = await extractBrickwrightState(asArrayBuffer(bytes));
        assert.equal(loaded.outcome, 'loaded');
        assert.equal(globalThis.localStorage.getItem('bw-code-autosave'), saved);
        assert.equal(globalThis.localStorage.getItem('bw-theme'), 'dark');
        const restored = restoreCodeDocumentState(JSON.parse(globalThis.localStorage.getItem('bw-code-autosave')));
        assert.equal(restored.lang, 'python');
        assert.equal(restored.buffers.python, 'print("visible generated")');
        assert.equal(restored.buffers.pseudocode, source);
        assert.equal(restored.buffers.javascript, '', 'replacement does not retain the prior project tab');
        assert.equal(restored.codeTarget, 'pico');
        assert.equal(restored.codeRuntime, 'skulpt');
    });
});

test('a queued firmware recipe update cannot follow a project replacement', () => {
    const source = readPseudocodeImporterSource();
    const method = codeEditorMethod(source, 'rememberCrispLibFirmwareProfile (id, editorCurrent) {');
    const Editor = new Function('selectCrispLibFirmwareProfile', `return class { ${method} }`)(selectCrispLibFirmwareProfile);
    const editor = new Editor();
    const original = createCodeDocument({lang: 'basic', code: 'PRINT "Original"'});
    const replacement = createCodeDocument({lang: 'basic', code: 'PRINT "New project"'});
    editor.state = {codeDocument: original};
    editor.codeDocumentSnapshot = state => state.codeDocument;
    let pending;
    editor.setState = callback => { pending = callback; };
    editor.rememberCrispLibFirmwareProfile('stm32f030-lcd20', () => true);
    assert.equal(pending(editor.state).codeDocument.crisplibFirmwareProfile, 'stm32f030-lcd20');
    assert.equal(pending({codeDocument: replacement}), null);
    assert.equal(replacement.crisplibFirmwareProfile, undefined);
});

test('the CrispLib recipe survives source edits and project save without changing ownership', async () => {
    await withBrowser(async () => {
        const original = createCodeDocument({lang: 'basic', code: 'PRINT "Initial"', target: 'stm32f030'});
        const selected = selectCrispLibFirmwareProfile(original, 'stm32f030-lcd20');
        assert.equal(selected.revision, original.revision);
        assert.equal(original.crisplibFirmwareProfile, undefined);
        assert.equal(selectCrispLibFirmwareProfile(selected, 'stm32f030-lcd20'), selected);
        assert.throws(() => selectCrispLibFirmwareProfile(selected, '../unknown'), /invalid CrispLib firmware profile/);
        const edited = editCodeDocument(selected, {lang: 'basic', code: 'PRINT "Updated"'});
        globalThis.localStorage = memoryStorage({'bw-code-autosave': serializeCodeDocument(edited)});
        const saved = await attachBrickwrightState(new Blob([await archive()]));
        globalThis.localStorage = memoryStorage({'bw-code-autosave': serializeCodeDocument(original)});
        assert.equal((await extractBrickwrightState(await saved.arrayBuffer())).outcome, 'loaded');
        const restored = restoreCodeDocumentState(JSON.parse(globalThis.localStorage.getItem('bw-code-autosave')));
        assert.equal(restored.codeDocument.crisplibFirmwareProfile, 'stm32f030-lcd20');
        assert.equal(restored.buffers.basic, 'PRINT "Updated"');
        assert.equal(restored.codeTarget, 'stm32f030');
    });
});

test('an edited generated source keeps its target and async conversion contract through the archive', async () => {
    await withBrowser(async () => {
        const generated = addCodeProjection(createCodeDocument({code: 'DEVICE PICO\n'}), {
            lang: 'javascript', code: '// owned-console-v1: owned tasks\ncodeRun.spawn(async task => {});',
            sourceRevision: 1
        });
        const edited = editCodeDocument(generated, {lang: 'javascript',
            code: 'codeRun.spawn(async task => { console.log(await task.input("Still owned?")); });'});
        const bytes = await archive(edited);
        globalThis.localStorage = memoryStorage({});
        assert.equal((await extractBrickwrightState(asArrayBuffer(bytes))).outcome, 'loaded');
        const restored = restoreCodeDocumentState(JSON.parse(globalThis.localStorage.getItem('bw-code-autosave')));
        assert.equal(restored.buffers.javascript, edited.code);
        assert.equal(restored.codeDocument.execution, 'owned-console-v1');
        assert.equal(restored.codeTarget, 'pico');
        assert.equal(restored.codeRuntime, 'javascript');
    });
});

for (const [name, mutate] of [
    ['future version', document => ({...document, version: 2})],
    ['invalid source identity', document => ({...document, revision: 0})],
    ['malformed CrispLib recipe', document => ({...document, crisplibFirmwareProfile: 'invalid/profile'})],
    ['oversized stored source', document => ({...document, code: '€'.repeat(180000)})],
    ['stale projection', document => ({...document, projections: {javascript: {
        code: 'stale', sourceRevision: 999, options: {}, diagnostics: null, execution: null
    }}})]
]) {
    test(`${name} in a real archive preserves every current project storage key`, async () => {
        await withBrowser(async () => {
            const before = {'bw-code-autosave': JSON.stringify({lang: 'python', code: 'print("keep")'}),
                'bw-circuit-autosave': JSON.stringify({parts: [], wires: []}), 'bw-theme': 'dark'};
            globalThis.localStorage = memoryStorage(before);
            const bytes = await archive(mutate(createCodeDocument({code: 'say "incoming"'})));
            const result = await extractBrickwrightState(asArrayBuffer(bytes));
            assert.equal(result.outcome, 'invalid');
            assert.deepEqual(globalThis.localStorage.dump(), before);
        });
    });
}

test('live Code collection refuses a stale successful archive after a source save failure', async () => {
    await withBrowser(async () => {
        const oldSource = JSON.stringify({lang: 'python', code: 'print("older saved source")'});
        globalThis.localStorage = memoryStorage({'bw-code-autosave': oldSource});
        const visible = editCodeDocument(createCodeDocument({lang: 'python', code: 'print("old")'}), {
            lang: 'python', code: '€'.repeat(180000)
        });
        globalThis.window.dispatchEvent = event => {
            if (event.type !== 'bw-project-bundle-collect') return;
            try { globalThis.localStorage.setItem('bw-code-autosave', serializeCodeDocument(visible)); }
            catch (error) { event.detail.refuseCodeSave(error.message); }
        };
        const base = await archive();
        await assert.rejects(attachBrickwrightState(new Blob([base])), error =>
            error.code === 'BW_CODE_SAVE_REFUSED' && /Code source was not saved:.*exceeds.*bytes/.test(error.message));
        assert.equal(visible.code, '€'.repeat(180000));
        assert.equal(globalThis.localStorage.getItem('bw-code-autosave'), oldSource);

        // A different successful collection is not poisoned by the first one.
        const replacement = createCodeDocument({lang: 'python', code: 'print("new project")', target: null});
        globalThis.window.dispatchEvent = event => {
            if (event.type === 'bw-project-bundle-collect') {
                globalThis.localStorage.setItem('bw-code-autosave', serializeCodeDocument(replacement));
            }
        };
        const saved = await attachBrickwrightState(new Blob([base]));
        const zip = await JSZip.loadAsync(await saved.arrayBuffer());
        const sidecar = JSON.parse(await zip.file(BUNDLE_PATH).async('text'));
        assert.equal(sidecar.state.code.code, 'print("new project")');
    });
});

test('a live storage failure is a named save refusal even though old stored Code is valid', async () => {
    await withBrowser(async () => {
        const previous = JSON.stringify({lang: 'javascript', code: 'console.log("old")'});
        globalThis.localStorage = memoryStorage({'bw-code-autosave': previous});
        globalThis.window.dispatchEvent = event => {
            if (event.type === 'bw-project-bundle-collect') event.detail.refuseCodeSave('Storage quota is full.');
        };
        const base = await archive();
        await assert.rejects(attachBrickwrightState(new Blob([base])), {
            code: 'BW_CODE_SAVE_REFUSED', message: 'Code source was not saved: Storage quota is full.'
        });
        assert.equal(globalThis.localStorage.getItem('bw-code-autosave'), previous);
    });
});

for (const [name, stored] of [
    ['malformed JSON', '{'],
    ['future document', JSON.stringify({...createCodeDocument({code: 'keep incoming source'}), version: 2})],
    ['oversized document', JSON.stringify(createCodeDocument({lang: 'python', code: '€'.repeat(180000)}))]
]) {
    test(`stored ${name} refuses archive creation outside the generic archive fallback`, async () => {
        await withBrowser(async () => {
            globalThis.localStorage = memoryStorage({'bw-code-autosave': stored});
            const base = await archive();
            await assert.rejects(attachBrickwrightState(new Blob([base])), error =>
                error.code === 'BW_CODE_SAVE_REFUSED' && /Code source was not saved:/.test(error.message));
            assert.equal(globalThis.localStorage.getItem('bw-code-autosave'), stored);
        });
    });
}

test('the gallery Pascal checksum runs in Controller before and after editing and reopening its .sb3', async () => {
    const lesson = library.examplesForCode.find(example => example.id === 'pascal-crisplib-crc16-em44');
    assert.ok(lesson);
    assert.deepEqual(lesson.routes, ['ack:em44']);
    assert.equal(lesson.runProfile, 'bw-ack-in-app-em44-run');
    const scoped = (machine, language, runProfile) =>
        library.matchesCodeExampleScope(lesson, {machine, language, runProfile});
    assert.ok(scoped('stage', 'pascal', lesson.runProfile));
    assert.equal(scoped('stage', 'pascal', 'bw-ack-in-app-em22-run'), false);
    assert.equal(scoped('z80', 'pascal', lesson.runProfile), false);
    assert.equal(scoped('stage', 'ack-em44', lesson.runProfile), false);

    const importer = readPseudocodeImporterSource();
    const methods = [
        'async chooseCodeExample (example, selectedMachine, circuitRequest, fromPicker = false) {', 'revealCodeExampleOutput (language, source, hasBench = false, hasController = false, idle = null) {', 'replaceCatalogExample (example = null) {', 'async retireStaleTrainers (machine, isCurrent = () => true) {',
        'activeCode () {', 'setActiveCode (text, onChange) {', 'invalidateArcadeReport () {',
        'async runAck (download = false, compilerDevice = this.codeDevice(), platform) {',
        'async runAckConsole (route, image, signal, current) {', 'writeAutosave () {', 'readAutosave () {',
        "async changePascalCrcProvider (provider, loadSources = loadPascalCrcSources) {"
    ].map(signature => codeEditorMethod(importer, signature)).join('\n');
    let loadCompiler = loadAckCompiler;
    const Editor = codeDocumentEditorClass(importer, methods, {
        ACK_PASCAL_C89_PROVIDER,
        pickLocale: locale => locale, setProjectTitle: title => ({title}), BW_AUTOSAVE_KEY: CODE_AUTOSAVE_KEY,
        ackArtifactFormat, ackAvailableRoutes, ackRouteAvailable, ackRouteFor, ackUsesPackagedCompiler, isAckEm,
        compileAck: (source, route, hooks) => compileAck(source, route, {...hooks, loadCompiler}),
        runAckExternalEm: (image, hooks) => runAckExternalEm(image, {
            ...hooks, loadRunner: () => import(new URL('em.mjs', ackWasmBundle))
        })
    });
    const makeEditor = () => {
        const pane = new Editor();
        pane.props = {locale: 'en', vm: {runtime: {}}, dispatch () {}};
        pane.state = {lang: 'pseudocode', buffers: {}, codeExampleLibrary: library};
        pane.L = {stError: String, ackLoading: 'Preparing ACK', stCompiling: 'Compiling ACK'};
        pane.publishGameControls = () => {};
        pane.setState = (patch, done) => {
            pane.state = {...pane.state, ...(typeof patch === 'function' ? patch(pane.state) : patch)};
            done?.();
        };
        return pane;
    };

    await withBrowser(async () => {
        globalThis.localStorage = memoryStorage({});
        const transcript = [];
        window.bwMirrorMachineTerminal = session => session.subscribe(text => transcript.push(text));
        const run = async (pane, expected) => {
            transcript.length = 0;
            await pane.runAck();
            assert.equal(pane.state.status, '');
            assert.equal(pane.state.busy, false);
            assert.equal(pane.state.output, expected);
            assert.equal(transcript.at(-1), expected);
        };
        const pane = makeEditor();
        await pane.chooseCodeExample(lesson, 'stage');
        assert.equal(pane.activeCode(), lesson.source, pane.state.status);
        assert.equal(pane.state.codeDocument.pascal.engine, 'ack');
        assert.equal(pane.state.codeDocument.pascal.provider, 'standalone-pascal');
        await run(pane, '10673\n');

        const edited = lesson.source.replace('123456789', '123456788');
        pane.setActiveCode(edited);
        await run(pane, '14736\n');
        assert.equal(pane.writeAutosave(), true);
        const packed = await attachBrickwrightState(new Blob([await archive()]));

        globalThis.localStorage = memoryStorage({});
        const opened = await extractBrickwrightState(await packed.arrayBuffer());
        assert.equal(opened.outcome, 'loaded');
        const fresh = makeEditor();
        fresh.setState(fresh.codeDocumentState(fresh.readAutosave()));
        assert.equal(fresh.activeCode(), edited);
        assert.equal(fresh.codeDevice(), null);
        assert.deepEqual(fresh.state.codeDocument.pascal, pane.state.codeDocument.pascal);
        assert.equal(fresh.state.codeDocument.pascal.profiles['scratch-stage'], lesson.runProfile);
        await run(fresh, '14736\n');
        transcript.length = 0;
        await fresh.runAck(false, null, 'em22');
        assert.match(fresh.state.status, /requires the Stage ACK EM44 profile/);
        const mixed = ACK_PASCAL_C89_PROVIDER;
        const capable = await ackPascalC89Available(loadAckCompiler);
        fresh.state.pascalC89Available = capable;
        if (capable) {
            let resume;
            const pending = fresh.changePascalCrcProvider(mixed, () => new Promise(done => { resume = done; }));
            fresh.setActiveCode(edited + '{ intervening edit }');
            resume({pascalCrcProviderSource});
            await pending;
            assert.equal(fresh.state.codeDocument.pascal.provider, 'standalone-pascal');
            assert.match(fresh.activeCode(), /intervening edit/);
            fresh.setActiveCode(edited);
        }
        const loadSources = async () => ({pascalCrcProviderSource});
        await fresh.changePascalCrcProvider(mixed, loadSources);
        if (capable) {
            assert.equal(fresh.state.codeDocument.pascal.provider, mixed);
            assert.match(fresh.activeCode(), /extern;/);
            await run(fresh, '14736\n');
            const last = fresh._ackConsoleUnmirror;
            // Inject two invalid provider requests at the installed compiler boundary.
            // The real ACK package validates both before producing an image.
            for (const [fault, diagnostic] of [['missing', /supplied .c files/], ['model', /EM44/]]) {
                const api = await loadAckCompiler();
                loadCompiler = async () => ({...api, createCompiler: options => {
                    const compiler = api.createCompiler(options);
                    return {...compiler, compile: (request, hooks) => {
                        if (fault === 'model') return compiler.compile({...request,
                            pascalProvider: {...request.pascalProvider, model: 'em22'}}, hooks);
                        const files = {...request.files};
                        delete files[request.pascalProvider.sources[0]];
                        return compiler.compile({...request, files}, hooks);
                    }};
                }});
                transcript.length = 0;
                await fresh.runAck();
                assert.match(fresh.state.status, diagnostic);
                assert.equal(fresh._ackConsoleUnmirror, last, 'refusal must keep the last successful Controller session');
                assert.equal(fresh.state.output, '14736\n');
                assert.deepEqual(transcript, []);
            }
            loadCompiler = loadAckCompiler;
            await fresh.changePascalCrcProvider('standalone-pascal', loadSources);
            assert.equal(fresh.activeCode(), edited);
            await run(fresh, '14736\n');
        } else {
            assert.equal(fresh.state.codeDocument.pascal.provider, 'standalone-pascal');
            // A portable project from a capable installation remains editable on the older pin.
            const foreign = selectPascalCrcProvider(fresh.codeDocumentSnapshot(), mixed, pascalCrcProviderSource(edited, mixed).code);
            fresh.setState(fresh.codeDocumentState(foreign));
            for (const download of [false, true]) {
                await fresh.runAck(download);
                assert.match(fresh.state.status, /requires the installed ACK/);
                assert.deepEqual(transcript, []);
            }
            await fresh.changePascalCrcProvider('standalone-pascal', loadSources);
            assert.equal(fresh.activeCode(), edited);
        }
        transcript.length = 0;
        const unknown = selectPascalEngine(fresh.codeDocumentSnapshot(), 'other-dialect');
        fresh.setState(fresh.codeDocumentState(unknown));
        fresh.setActiveCode(edited);
        await fresh.runAck();
        assert.match(fresh.state.status, /other-dialect.*unavailable/);
        assert.deepEqual(transcript, []);
    });
});

test('real SB3 preserves both ACK provider drafts while G-Pascal is selected', async () => {
    const {crispLibPascalCrcSource} = await import('../overlay/scratch-gui/src/lib/code-example-pascal-crc.js');
    const {c89Files, c89Request} = await import('../overlay/scratch-gui/src/lib/bw-lang/crisplib-pascal-c89.js');
    const standalone = crispLibPascalCrcSource.replace('123456789', '123456788').replaceAll('\n', '\r\n');
    const linked = c89Files['checksum.p'].replace('123456789', '123456780');
    const guest = 'begin\r\n  writeln(6 * 9)\r\nend.';
    const initial = createCodeDocument({lang: 'pascal', code: standalone,
        pascal: {engine: 'ack', provider: 'standalone-pascal', profiles: {'scratch-stage': 'bw-ack-in-app-em44-run'}}});
    const withC89 = selectPascalCrcProvider(initial, c89Request.pascalProvider.id, c89Files['checksum.p']);
    const edited = editCodeDocument(withC89, {lang: 'pascal', code: linked});
    const onBoard = editCodeDocument(selectPascalEngine(edited, 'gpascal'), {lang: 'pascal', target: 'eater6502', code: guest});
    await withBrowser(async () => {
        globalThis.localStorage = memoryStorage({[CODE_AUTOSAVE_KEY]: serializeCodeDocument(onBoard)});
        const packed = await attachBrickwrightState(new Blob([await archive()]));
        globalThis.localStorage = memoryStorage({});
        assert.equal((await extractBrickwrightState(await packed.arrayBuffer())).outcome, 'loaded');
        const saved = JSON.parse(globalThis.localStorage.getItem(CODE_AUTOSAVE_KEY));
        const restored = restoreCodeDocumentState(saved).codeDocument;
        assert.equal(restored.code, guest);
        assert.equal(restored.pascal.engine, 'gpascal');
        assert.equal(pascalRouteRefusal(restored, restored.target), null);
        const ack = selectPascalEngine(restored, 'ack');
        assert.equal(ack.code, linked);
        assert.equal(ack.pascal.provider, c89Request.pascalProvider.id);
        assert.match(pascalRouteRefusal(ack, ack.target, undefined, true), /Stage/);
        const stage = editCodeDocument(ack, {lang: 'pascal', target: null, code: ack.code});
        assert.match(pascalRouteRefusal(stage, null, 'em44', false), /provider v1/);
        assert.equal(pascalRouteRefusal(stage, null, 'em44', true), null);
        const original = selectPascalCrcProvider(stage, 'standalone-pascal', crispLibPascalCrcSource);
        assert.equal(original.code, standalone);
        assert.equal(selectPascalEngine(original, 'gpascal').code, guest);
    });
});

test('P5 checksum reopens from SB3 beside the edited ACK and resident-board sources', async () => {
    const {default: example} = await import('../overlay/scratch-gui/src/lib/code-example-pascal-p5.js');
    const ack = createCodeDocument({lang: 'pascal', code: 'program old;\r\n{Ä}\r\nbegin end.',
        pascal: {engine: 'ack', provider: null, profiles: {'scratch-stage': 'bw-ack-in-app-em44-run'}}});
    const guest = editCodeDocument(selectPascalEngine(ack, 'gpascal'), {lang: 'pascal', code: 'begin writeln(77) end.'});
    const p5 = selectPascalEngine(guest, 'pascal-p5');
    const lesson = createCodeDocument({lang: 'pascal', code: example.source, pascal: {
        engine: example.pascalEngine, provider: example.pascalProvider, profiles: {'scratch-stage': example.runProfile}
    }});
    const edited = editCodeDocument(retainPascalExampleDrafts(lesson, p5), {
        lang: 'pascal', code: example.source.replace('123456789', '123456788')
    });
    await withBrowser(async () => {
        globalThis.localStorage = memoryStorage({[CODE_AUTOSAVE_KEY]: serializeCodeDocument(edited)});
        const packed = await attachBrickwrightState(new Blob([await archive()]));
        globalThis.localStorage = memoryStorage({});
        assert.equal((await extractBrickwrightState(await packed.arrayBuffer())).outcome, 'loaded');
        const restored = restoreCodeDocumentState(JSON.parse(localStorage.getItem(CODE_AUTOSAVE_KEY))).codeDocument;
        assert.equal(restored.code, edited.code);
        assert.equal(restored.pascal.engine, 'pascal-p5');
        assert.equal(restored.pascal.provider, 'standalone-pascal');
        assert.equal(restored.pascal.profiles['scratch-stage'], example.runProfile);
        assert.equal(selectPascalEngine(restored, 'ack').code, ack.code);
        assert.equal(selectPascalEngine(restored, 'gpascal').code, guest.code);
    });
});

test('SB3 keeps the exact gallery edition and editable source without learner records or executable data', async () => {
    await withBrowser(async () => {
        for (const [profile, edition, target, activity = 'piano'] of [
            ['crispbasic-cpc', 'cpc', null], ['crispbasic-cpc', 'cpc', null, 'intro'],
            ['basic-ii', 'project6502', 'acorn-electron', 'dodgems'],
            ['basic-ii', 'tour6502', 'acorn-electron', 'intro'],
            ['basic-ii', 'visit6502', 'acorn-electron', 'biorhythms'],
            ['basic-ii', 'standalone6502', 'acorn-electron', 'marslander'],
            ['crispbasic-sdl', 'wasm', null], ['basic-ii', 'project', 'acorn-electron'],
            ['bbc', 'z80', 'z80'], ['pico-crispbasic', 'pico', 'pico']]) {
            const exampleId = 'electron-' + activity + '-' + profile + '-' + edition + '-de';
            const item = library.examplesForCode.find(row => row.id === exampleId);
            assert.equal(item.profile, profile);
            const code = '10 REM My edited version\r\n20 END\r\n';
            const saved = serializeCodeDocument(createCodeDocument({lang: 'basic', target, code,
                generationOptions: {basicProfile: profile, exampleId}}));
            globalThis.localStorage = memoryStorage({[CODE_AUTOSAVE_KEY]: saved, 'bw-electron-z80-v1-1-piano': 'private'});
            const result = await attachBrickwrightState(new Blob([await archive()]));
            const zip = await JSZip.loadAsync(await result.arrayBuffer());
            const sidecar = await zip.file(BUNDLE_PATH).async('text');
            assert.doesNotMatch(sidecar, /private|wasm\.bin|learner/i);
            globalThis.localStorage = memoryStorage({});
            assert.equal((await extractBrickwrightState(await result.arrayBuffer())).outcome, 'loaded');
            assert.equal(globalThis.localStorage.getItem(CODE_AUTOSAVE_KEY), saved);
        }
    });
});
for (const profile of ['wasm32-wasi-cxx', 'wasm32-wasi-libcxx']) {
    test(`a real .sb3 round trip keeps ${profile} source and pack identity without compiler bytes`, async () => {
        const record = llvmPackRecord();
        const selected = llvmProfile(profile);
        assert.ok(llvmCxxAvailable(record, selected));
        assert.ok(codeLanguageRoutes('c', null).some(route => route.id === selected.route));
        assert.equal(codeLanguageRoutes('c', 'arduino-uno').some(route => route.id === selected.route), false);
        await withBrowser(async () => {
            const code = '// é 😀\r\nint main() { return []{ return 42; }(); }\r\n';
            const identity = llvmPackIdentity(record);
            const saved = selectLlvmBuild(createCodeDocument({lang: 'c', code}), identity, profile);
            globalThis.localStorage = memoryStorage({[CODE_AUTOSAVE_KEY]: serializeCodeDocument(saved)});
            const bundle = await attachBrickwrightState(new Blob([await archive()]));
            const zip = await JSZip.loadAsync(await bundle.arrayBuffer());
            assert.deepEqual(Object.keys(zip.files).filter(path => !zip.files[path].dir).sort(), [BUNDLE_PATH, 'project.json'].sort());
            globalThis.localStorage = memoryStorage({});
            assert.equal((await extractBrickwrightState(await bundle.arrayBuffer())).outcome, 'loaded');
            const restored = restoreCodeDocumentState(JSON.parse(globalThis.localStorage.getItem(CODE_AUTOSAVE_KEY)));
            assert.equal(restored.buffers.c, code);
            assert.deepEqual(restored.codeDocument.llvm, {...identity, profile});
        });
    });
}
