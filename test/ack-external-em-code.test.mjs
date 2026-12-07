// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {ackArtifactExportRoutes, ackArtifactFormat, ackDiskImage, ackExternalEmSourceLanguage, ackInAppRoutes,
    ackAvailableRoutes, ackMachineConfig, ackRouteAvailable, ackRouteFor, ackUsesPackagedCompiler, compileAck, isAckEm,
    validAckDosCom, validAckLinuxExport, validAckPc86Image}
    from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {runAckExternalEm} from '../overlay/scratch-gui/src/lib/bw-lang/ack-em-console.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {codeLanguageRoutes, codeProfileMachineOptions} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {compilerMatrix} from '../overlay/scratch-gui/src/lib/bw-matrix/compiler-routes.js';
import {createCodeDocument, readCodeDocument, serializeCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {ackWasmBundle, loadAckCompiler} from './helpers/ack-wasm-package.mjs';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {scopeAfter} from './helpers/js-scope.mjs';

test('DOS .COM validation enforces its single-segment size and rejects executable headers', () => {
    assert.equal(validAckDosCom(Uint8Array.of(0xc3)), true);
    assert.equal(validAckDosCom(new Uint8Array(0xff00)), true);
    assert.equal(validAckDosCom(new Uint8Array(0xff01)), false);
    assert.equal(validAckDosCom(new Uint8Array()), false);
    for (const header of ['MZ', 'ZM', '\x7fELF']) {
        assert.equal(validAckDosCom(new TextEncoder().encode(header)), false);
    }
});

const language = 'ack-em44';
const examples = examplesForCode.filter(example => example.language === language);
const [runRoute] = ackInAppRoutes(language);
const loadRunner = () => import(new URL('em.mjs', ackWasmBundle));
const options = {loadCompiler: loadAckCompiler, fetcher: () => assert.fail('expected offline ACK')};

test('readable EM44 has one In-app Run profile and a Linux i386 export', () => {
    assert.deepEqual(ackInAppRoutes(language).map(route => route.platform), ['em44']);
    assert.deepEqual(codeLanguageRoutes(language, null).map(route => route.id), ['ack:em44']);
    assert.deepEqual(codeProfileMachineOptions(language).map(device => device.id), [null]);
    for (const device of ['z80', 'i8086', 'mcs51', 'pico', 'cardiac']) {
        assert.deepEqual(ackAvailableRoutes(language, device), []);
    }
    assert.deepEqual(ackArtifactExportRoutes(language).map(route => route.platform), ['linux386']);
    assert.equal(examples.length, 12);
    assert.ok(examples.every(example => example.runProfile === 'bw-ack-in-app-em44-run' &&
        matchesCodeExampleScope(example, {machine: 'stage', language}) &&
        !matchesCodeExampleScope(example, {machine: 'z80', language})));
});

const expected = new Map([
    ['hello', 'Hello, EM44!\n'], ['add', '7\n'], ['multiply', '9\n'], ['procedure', '8\n'], ['countdown', '321\n'],
    ['subtract', '5\n'], ['divide', '4\n'], ['remainder', '2\n'], ['mask', '5\n'],
    ['shift', '8\n'], ['local', '7\n'], ['branch', '6\n']
]);

for (const example of examples) {
    test(`the Code profile links and executes ${example.title.en}`, async () => {
        const document = createCodeDocument({lang: language, code: example.source});
        const restored = readCodeDocument(JSON.parse(serializeCodeDocument(document)));
        assert.equal(restored.lang, language);
        assert.equal(restored.code, example.source);
        const artifact = await compileAck(restored.code, runRoute, options);
        const result = await runAckExternalEm(artifact, {loadRunner});
        assert.equal(result.exitCode, 0);
        const id = example.id.replace('ack-em44-module-', '');
        assert.equal(Buffer.from(result.stdout).toString(), expected.get(id));
        assert.equal(result.stderr.length, 0);
    });
}

test('the EM44 export produces an i386 ELF and rejects EM22 source before linking', async () => {
    const [download] = ackArtifactExportRoutes(language);
    const artifact = await compileAck(examples[0].source, download, options);
    assert.ok(validAckLinuxExport(artifact, 'linux386'));
    await assert.rejects(compileAck(examples[0].source.replace('2,4,4', '2,2,2'), runRoute, options),
        /word\/pointer 2\/2/);
});

test('Stop during the EM runner import prevents worker creation', async () => {
    const controller = new AbortController();
    const loadRunner = async () => {
        controller.abort();
        return {createEmRunner: () => assert.fail('retired run created a worker')};
    };
    await assert.rejects(runAckExternalEm(new Uint8Array(), {signal: controller.signal, loadRunner}), {name: 'AbortError'});
});

const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const readCodeFiles = new Function(`return (${scopeAfter(importer, 'const CODE_FILES =')});`);
const methods = ['langForFile (name) {', 'openCodeFile (e) {', 'async openAckEmSource (file) {',
    'async runAck (download = false, compilerDevice = this.codeDevice(), platform) {',
    'async runAckConsole (route, image, signal, current) {'].map(signature => codeEditorMethod(importer, signature)).join('\n');

function editor (bindings = {}) {
    const Editor = codeDocumentEditorClass(importer, methods, {
        CODE_FILES: readCodeFiles(), ackExternalEmSourceLanguage, isImportableArtefact: () => false, ...bindings
    });
    const pane = new Editor();
    pane.props = {vm: {runtime: {}}};
    const boardSource = 'program Bench; begin end.';
    pane.state = {lang: 'pascal', libraryTarget: 'z80', buffers: {pascal: boardSource},
        codeDocument: createCodeDocument({lang: 'pascal', code: boardSource, target: 'z80'})};
    pane.L = {openDone: (name, lang) => `Opened ${name} in ${lang}`, stError: message => message};
    pane.publishGameControls = () => {};
    pane.setState = (update, done) => {
        pane.state = {...pane.state, ...(typeof update === 'function' ? update(pane.state) : update)};
        done?.();
    };
    return pane;
}

test('opening a readable .E switches Code from a wired target to an editable In-app document', async () => {
    const pane = editor();
    const source = examples[0].source;
    const input = {files: [{name: 'cowgol.E', size: source.length, text: async () => source}], value: 'cowgol.E'};
    await pane.openCodeFile({target: input});
    assert.equal(input.value, '');
    assert.equal(pane.state.lang, language);
    assert.equal(pane.codeDevice(), null);
    assert.equal(pane.state.codeDocument.code, source);
    assert.equal(pane.state.buffers[language], source);
    assert.match(pane.state.status, /Opened cowgol\.E/);
});

test('a late EM44 file read leaves a newer Code edit intact', async () => {
    const pane = editor();
    let finish;
    const text = () => new Promise(resolve => { finish = resolve; });
    const pending = pane.openCodeFile({target: {files: [{name: 'late.e', size: 20, text}]}});
    pane.setState({buffers: {pascal: 'newer edit'}});
    finish(examples[0].source);
    await pending;
    assert.equal(pane.state.lang, 'pascal');
    assert.equal(pane.state.buffers.pascal, 'newer edit');
});

test('opening .e source selects EM22 from its header and rejects unknown models without replacing the draft', async () => {
    const pane = editor();
    const source = '# module\n\n mes 2, 2, 2\n exp $main\n';
    const input = text => ({target: {files: [{name: 'program.e', size: text.length, text: async () => text}]}});
    await pane.openCodeFile(input(source));
    assert.equal(pane.state.lang, 'ack-em22');
    assert.equal(pane.codeDevice(), null);
    assert.equal(pane.state.codeDocument.code, source);
    assert.equal(pane.state.buffers['ack-em22'], source);
    await pane.openCodeFile(input(' mes 2,2,4\n'));
    assert.match(pane.state.status, /readable EM22 or EM44/);
    assert.equal(pane.state.codeDocument.code, source);
});

test('EM22 keeps its interpreter Run and adds a separate PC/XT boot and download', async () => {
    const manifest = JSON.parse(readFileSync(new URL('manifest.json', ackWasmBundle)));
    const enabled = manifest.capabilities.externalEm?.models?.em22?.targets?.includes('em22') === true;
    const [route] = ackInAppRoutes('ack-em22');
    const targets = manifest.capabilities.externalEm?.models?.em22?.targets ?? [];
    const cpm = targets.includes('cpm');
    const boot = targets.includes('pc86');
    const dos = targets.includes('msdos86');
    if (!process.env.BW_ACK_WASM_PACKAGE) assert.ok(dos, 'The bundled compiler must link EM22 for DOS 8086.');
    assert.deepEqual(codeLanguageRoutes('ack-em22', null).map(candidate => candidate.id),
        [...(enabled ? ['ack:em22'] : []), ...(cpm ? ['ack:cpm'] : []), ...(boot ? ['ack:pc86'] : []), ...(dos ? ['ack:msdos86'] : [])]);
    assert.deepEqual(codeProfileMachineOptions('ack-em22').map(candidate => candidate.id), [null]);
    assert.deepEqual(ackArtifactExportRoutes('ack-em22').map(candidate => candidate.platform), [...(boot ? ['pc86'] : []), ...(dos ? ['msdos86'] : [])]);
    assert.deepEqual(ackAvailableRoutes('ack-em22', 'i8086'), []);
    assert.deepEqual(ackAvailableRoutes('ack-em22', 'z80'), []);
    assert.deepEqual(compilerMatrix.filter(row => row.label === 'ACK EM22').map(row => row.execution),
        [...(enabled ? ['EM22 console'] : []), ...(cpm ? ['CP/M (8080)'] : []), ...(boot ? ['PC/XT boot floppy'] : []),
            ...(dos ? ['DOS 8086'] : []), ...(boot ? ['IBM PC 8086 boot image IMG download'] : []),
            ...(dos ? ['DOS 8086 COM download'] : [])]);
    for (const [platform, available, count] of [['cpm', cpm, expected.size + 1], ['pc86', boot, expected.size], ['msdos86', dos, expected.size]]) {
        const bootExamples = examplesForCode.filter(example => matchesCodeExampleScope(example, {
            machine: 'stage', language: 'ack-em22', runProfile: `bw-ack-in-app-${platform}-run`
        }));
        assert.equal(bootExamples.length, available ? count : 0);
        assert.ok(bootExamples.every(example => example.routes.includes(`ack:${platform}`)));
    }
    if (!enabled) return;
    const lessons = examplesForCode.filter(example => matchesCodeExampleScope(example, {
        machine: 'stage', language: 'ack-em22', runProfile: 'bw-ack-in-app-em22-run'
    }));
    assert.equal(lessons.length, expected.size);
    for (const lesson of lessons) {
        assert.equal(lesson.runProfile, 'bw-ack-in-app-em22-run');
        assert.ok(matchesCodeExampleScope(lesson, {machine: 'stage', language: 'ack-em22'}));
        const artifact = await compileAck(lesson.source, route, options);
        const run = await runAckExternalEm(artifact, {loadRunner});
        assert.equal(run.model, 'em22');
        assert.equal(run.exitCode, 0, lesson.id);
        const output = expected.get(lesson.id.replace('ack-em22-module-', ''));
        assert.equal(Buffer.from(run.stdout).toString(), output?.replace('EM44', 'EM22'), lesson.id);
        assert.equal(run.stderr.length, 0, lesson.id);
    }
});

for (const [platform, label] of [['pc86', 'PC/XT'], ['cpm', 'CP/M'], ['msdos86', 'DOS 8086']]) {
    const route = ackRouteFor('ack-em22', null, platform);
    for (const outcome of ['attach', 'cancel', 'fail']) {
        test(`${label} Code Run handles ${outcome} while retaining the authored EM22 document`,
            {timeout: 10000, skip: !route}, async () => {
                const {promise: dispatched, resolve: dispatch} = Promise.withResolvers();
                const lesson = examplesForCode.find(example => example.id === `ack-em22-${platform}-hello`);
                assert.ok(lesson);
                let linked;
                const pane = editor({
                    ackArtifactExportRoutes, ackArtifactFormat, ackDiskImage, ackMachineConfig, ackAvailableRoutes,
                    ackRouteAvailable, ackRouteFor, ackUsesPackagedCompiler, isAckEm,
                    compileAck: async (text, compileRoute, hooks) => {
                        assert.deepEqual(compileRoute, route);
                        linked = await compileAck(text, compileRoute, {...hooks, ...options});
                        return linked;
                    },
                    runMachineConfig: (config, hooks) => {
                        assert.equal(hooks.awaitBoot, true);
                        return runMachineConfig(config, {...hooks, dispatch});
                    }
                });
                pane.L = {...pane.L, ackLoading: 'Preparing ACK', stCompiling: 'Linking ACK'};
                pane.activeCode = () => pane.state.buffers[pane.state.lang];
                await pane.openAckEmSource({name: 'boot.e', size: lesson.source.length, text: async () => lesson.source});
                const document = pane.state.codeDocument;
                const codeRoute = {language: 'ack-em22', device: null};
                pane._codeRunRoute = codeRoute;
                const pending = pane.runAck(false, null, platform);
                const detail = await dispatched;
                if (platform === 'cpm') {
                    assert.equal(detail.slotId, 'cpmsys');
                    assert.equal(detail.cpmLaunch, 'ACK');
                    assert.equal(detail.name, 'ACK.COM');
                    assert.equal(detail.kind, 'z80');
                    assert.equal(detail.machineView, 'controller');
                    assert.deepEqual(detail.bytes, linked);
                } else if (platform === 'msdos86') {
                    assert.equal(detail.slotId, 'com');
                    assert.equal(detail.kind, 'i8086');
                    assert.deepEqual(detail.bytes, linked);
                } else {
                    assert.equal(detail.slotId, 'disk');
                    assert.equal(detail.kind, 'i8086');
                    assert.equal(detail.bytes.length, 360 * 1024);
                    assert.deepEqual([...detail.bytes.subarray(510, 512)], [0x55, 0xaa]);
                }
                assert.equal(detail.codeRoute, codeRoute);
                assert.equal(pane.state.busy, true);
                assert.equal(detail.launchControl.isCurrent(), true);
                if (outcome === 'attach') detail.bootCompletion.resolve();
                else if (outcome === 'fail') detail.bootCompletion.reject(new Error('Program failed to attach.'));
                else pane.cancelLibraryBuild();
                await pending;
                assert.equal(detail.launchControl.released, true);
                assert.equal(detail.launchControl.cancelled, outcome !== 'attach');
                assert.equal(pane.state.status, outcome === 'fail' ? 'Program failed to attach.' : '');
                assert.equal(pane.state.busy, false);
                assert.equal(pane.codeDevice(), null);
                assert.equal(pane.state.codeDocument, document);
            });
    }
}

test('editing EM22 source during a PC/XT build discards the old floppy', {timeout: 10000}, async () => {
    const {promise: linking, resolve: start} = Promise.withResolvers();
    const {promise: image, resolve: finish} = Promise.withResolvers();
    const source = examplesForCode.find(example => example.id === 'ack-em22-pc86-hello').source;
    const pane = editor({
        ackRouteAvailable, ackRouteFor, ackUsesPackagedCompiler,
        compileAck: () => { start(); return image; },
        runMachineConfig: () => assert.fail('superseded source started the machine')
    });
    pane.L = {...pane.L, ackLoading: 'Preparing ACK'};
    pane.activeCode = () => pane.state.buffers[pane.state.lang];
    await pane.openAckEmSource({name: 'boot.e', size: source.length, text: async () => source});
    const pending = pane.runAck(false, null, 'pc86');
    await linking;
    const edited = `${source}\n mes 2,2,2\n`;
    pane.setState(pane.authoredCodeState('ack-em22', edited, null));
    finish(Uint8Array.of(42));
    await pending;
    assert.equal(pane.state.codeDocument.code, edited);
    assert.equal(pane.state.busy, false);
    assert.equal(pane.state.status, '');
});

test('external EM runner output mirrors to Controller and stays in Code on a trap', async () => {
    const transcript = [];
    const error = Object.assign(new Error('EM interpreter trap'), {stdout: Uint8Array.of(65), stderr: Uint8Array.of(66)});
    const pane = editor({
        window: {bwMirrorMachineTerminal: session => session.subscribe(text => transcript.push(text))},
        runAckExternalEm: async () => { throw error; }, ackArtifactFormat
    });
    const {signal} = new AbortController();
    await assert.rejects(pane.runAckConsole(runRoute, Uint8Array.of(1), signal, () => true), /interpreter trap/);
    assert.deepEqual(transcript, ['', 'A', 'AB']);
    assert.equal(pane.state.output, 'AB');
});

async function exerciseEditorEm (source, platform) {
    const transcript = [];
    const downloads = [];
    const pane = editor({
        window: {bwMirrorMachineTerminal: session => session.subscribe(text => transcript.push(text))},
        ackArtifactExportRoutes, ackArtifactFormat, ackDiskImage, ackAvailableRoutes, ackRouteAvailable, ackRouteFor,
        ackUsesPackagedCompiler, isAckEm,
        compileAck: (text, route, hooks) => compileAck(text, route, {...hooks, ...options}),
        runAckExternalEm: (image, hooks) => runAckExternalEm(image, {...hooks, loadRunner}),
        downloadBlob: async (name, blob) => downloads.push([name, new Uint8Array(await blob.arrayBuffer())])
    });
    pane.L = {...pane.L, ackLoading: 'Preparing ACK', stCompiling: 'Linking ACK',
        codeNoOutput: '(no output)', stError: message => `Error: ${message}`};
    pane.activeCode = () => pane.state.buffers[pane.state.lang];
    await pane.openAckEmSource({name: 'external.e', size: source.length, text: async () => source});
    await pane.runAck(false, null, platform);
    assert.equal(pane.state.busy, false);
    assert.equal(transcript.at(-1), pane.state.output);
    await pane.runAck(true, null, platform);
    for (const route of ackArtifactExportRoutes(pane.state.lang)) await pane.runAck(true, null, route.platform);
    if (ackRouteFor(pane.state.lang, null, 'cpm')) await pane.runAck(true, null, 'cpm');
    assert.equal(pane.state.busy, false);
    return {downloads, transcript};
}

test('the EM44 Code Run and Download handlers publish the selected format', async () => {
    const {downloads, transcript} = await exerciseEditorEm(examples[0].source, 'em44');
    assert.equal(transcript.at(-1), 'Hello, EM44!\n');
    assert.deepEqual(downloads.map(([name]) => name), ['ack-em44.out', 'ack-linux386.elf']);
    assert.deepEqual([...downloads[0][1].subarray(0, 2)], [0xad, 0x0e]);
    assert.ok(validAckLinuxExport(downloads[1][1], 'linux386'));
});

test('the EM22 Code Run and Download handlers use the full interpreter', {
    skip: !ackInAppRoutes('ack-em22').length && 'requires the EM22-enabled bundled ACK package'
}, async () => {
    const lesson = examplesForCode.find(example => example.id === 'ack-em22-module-add');
    const {downloads, transcript} = await exerciseEditorEm(lesson.source, 'em22');
    assert.equal(transcript.at(-1), '7\n');
    const boot = ackArtifactExportRoutes('ack-em22').some(route => route.platform === 'pc86');
    const cpm = ackRouteFor('ack-em22', null, 'cpm');
    const dos = ackRouteFor('ack-em22', null, 'msdos86');
    assert.deepEqual(downloads.map(([name]) => name),
        ['ack-em22.out', ...(boot ? ['ack-pc86.img'] : []), ...(dos ? ['ack-msdos86.com'] : []),
            ...(cpm ? ['ack-cpm.com'] : [])]);
    if (dos) {
        const [, image] = downloads.find(([name]) => name === 'ack-msdos86.com');
        assert.deepEqual(image, await compileAck(lesson.source, dos, options));
    }
    if (cpm) assert.deepEqual(downloads.at(-1)[1], await compileAck(lesson.source, cpm, options));
    if (boot) {
        assert.equal(downloads[1][1].length, 360 * 1024);
        assert.deepEqual([...downloads[1][1].subarray(510, 512)], [0x55, 0xaa]);
    }
    const run = await runAckExternalEm(downloads[0][1], {loadRunner});
    assert.equal(run.model, 'em22');
    assert.equal(Buffer.from(run.stdout).toString(), '7\n');
});

test('an external EM PC/XT image requires a boot signature and a program within the load bound', () => {
    const sector = new Uint8Array(513);
    assert.equal(validAckPc86Image(sector), false);
    sector.set([0x55, 0xaa], 510);
    assert.equal(validAckPc86Image(sector), true);
    assert.equal(validAckPc86Image(sector.subarray(0, 512)), false);
    const oversized = new Uint8Array(512 + 0x10001);
    oversized.set(sector);
    assert.equal(validAckPc86Image(oversized), false);
});
