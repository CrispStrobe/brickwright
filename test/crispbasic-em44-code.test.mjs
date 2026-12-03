// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {after, before, test} from 'node:test';
import {packageCrispBasicCompiler} from '../scripts/package-crispbasic-compiler.mjs';
import {ackArtifactFormat, ackAvailableRoutes, ackRouteAvailable, ackRouteFor, ackUsesPackagedCompiler, compileAck, isAckEm}
    from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {assertAckSourceProfile} from '../overlay/scratch-gui/src/lib/bw-lang/ack-source-profile.js';
import {runAckExternalEm} from '../overlay/scratch-gui/src/lib/bw-lang/ack-em-console.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {createCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {crispBasicEm44Available, prepareCompiledBasic}
    from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {readAckEmImagePlatform} from '../overlay/scratch-gui/static/ack-em22/runtime.mjs';
import {ackWasmBundle, loadAckCompiler} from './helpers/ack-wasm-package.mjs';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';

let temp;
let baseURL;
before(async () => {
    temp = await mkdtemp(join(tmpdir(), 'bwlite-basic-em44-test-'));
    const destination = join(temp, 'compiler');
    await packageCrispBasicCompiler({
        packageRoot: fileURLToPath(new URL('../packages/crisp-basic/', import.meta.url)), destination
    });
    baseURL = pathToFileURL(destination + sep);
});
after(async () => { if (temp) await rm(temp, {recursive: true, force: true}); });

const em44 = ackRouteFor('c', null, 'em44');
const loadRunner = () => import(new URL('em.mjs', ackWasmBundle));
const makeC = (source, filename = 'example.bas') => prepareCompiledBasic({source, filename, device: 'em44', baseURL});
const build = (c, route = em44, options = {}) => compileAck(c, route, {...options, loadCompiler: loadAckCompiler,
    fetcher: () => assert.fail('CrispBASIC EM44 should compile offline')});
const run = (image, options = {}) => runAckExternalEm(image, {...options, loadRunner});

const expected = new Map([
    ['greeting', 'HELLO, EM44\r\n'], ['array-total', '42\r\n'], ['signed-division', '-3,-1\r\n'],
    ['loop-total', '15\r\n'], ['subroutine', '42\r\n']
]);
const examples = examplesForCode.filter(example => example.routes?.includes('crispbasic-em44'));

test('CrispBASIC EM44 has a Stage-only route and five examples using its exact Run action', () => {
    assert.equal(crispBasicEm44Available(null), true);
    assert.ok(codeLanguageRoutes('basic', null).some(route => route.id === 'crispbasic-em44'));
    for (const device of ['z80', 'i8086', 'pico', 'microbit']) {
        assert.equal(crispBasicEm44Available(device), false);
        assert.ok(!codeLanguageRoutes('basic', device).some(route => route.id === 'crispbasic-em44'));
    }
    assert.equal(examples.length, 5);
    assert.ok(examples.every(example => example.runProfile === 'bw-basic-em44-compiled-run' &&
        matchesCodeExampleScope(example, {machine: 'stage', language: 'basic', basicProfile: 'crispbasic'})));
    const compactExamples = examplesForCode.filter(example => matchesCodeExampleScope(example,
        {machine: 'stage', language: 'basic', basicProfile: 'crispbasic', runProfile: 'bw-basic-em44-compiled-run'}));
    assert.deepEqual(compactExamples, examples);
});

for (const example of examples) {
    test(`CrispBASIC EM44 runs ${example.title.en} through the locked compiler and ACK`, async () => {
        const {target, standard, c} = await makeC(example.source);
        assert.equal(target, 'em44');
        assert.equal(standard, 'C89');
        assert.match(c, /^\/\* CrispBASIC C89 target: em44 \*\//);
        const image = await build(c);
        assert.equal(readAckEmImagePlatform(image), 'em44');
        const result = await run(image);
        assert.equal(result.exitCode, 0);
        const id = example.id.replace('basic-crispbasic-em44-', '');
        assert.equal(Buffer.from(result.stdout).toString(), expected.get(id));
    });
}

test('the generated EM44 C cannot enter other ACK routes and rejects out-of-profile BASIC', async () => {
    const {c} = await makeC('10 PRINT 42\n20 END\n');
    assert.doesNotThrow(() => assertAckSourceProfile(c, em44));
    for (const route of [ackRouteFor('c', null, 'em22'), ackRouteFor('c', 'z80', 'cpm')]) {
        assert.throws(() => assertAckSourceProfile(c, route), {code: 'ack-crispbasic-profile'});
    }
    assert.throws(() => assertAckSourceProfile(c.replace('C89', 'C99'), em44), {code: 'ack-crispbasic-profile'});
    await assert.rejects(makeC('10 X=1.5\n20 PRINT X\n'), /portable.integer|integer variable/i);
});

const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const methods = ['async runCrispBasicEm44 (download = false) {',
    'async runAck (download = false, compilerDevice = this.codeDevice(), platform) {',
    'async runAckConsole (route, image, signal, current) {', 'crispBasicDiagnostic (error, filename) {',
    'stopCodeRun () {', 'syncCodeRunRoute () {'].map(signature => codeEditorMethod(importer, signature)).join('\n');

function editor (source, inject = {}) {
    const transcript = [];
    const downloads = [];
    const window = {bwMirrorMachineTerminal: session => session.subscribe(text => transcript.push(text))};
    const Editor = codeDocumentEditorClass(importer, methods, {
        ackArtifactFormat, ackAvailableRoutes, ackRouteAvailable, ackRouteFor, ackUsesPackagedCompiler, isAckEm,
        crispBasicEm44Available, window,
        prepareCompiledBasic: options => prepareCompiledBasic({...options, baseURL}),
        compileAck: build, runAckExternalEm: run,
        downloadBlob: async (name, blob) => downloads.push([name, new Uint8Array(await blob.arrayBuffer())]),
        ...inject
    });
    const pane = new Editor();
    pane.props = {vm: {runtime: {}}, isVisible: false};
    pane.state = {lang: 'basic', basicProfile: 'crispbasic', basicFilename: 'source.bas', buffers: {basic: source},
        codeDocument: createCodeDocument({lang: 'basic', code: source})};
    pane.activeCode = () => pane.state.buffers[pane.state.lang];
    pane.setHighlightedLine = () => {};
    pane.L = {basicEm44Compiling: 'Compiling BASIC for EM44…', codeNoOutput: '(no output)'};
    pane.setState = update => {
        Object.assign(pane.state, typeof update === 'function' ? update(pane.state) : update);
        pane.syncCodeRunRoute();
    };
    pane.syncCodeRunRoute();
    return {pane, transcript, downloads};
}

test('Run and Download preserve the authored BASIC and produce a linked image', async () => {
    const {pane, transcript, downloads} = editor('10 PRINT "CrispBASIC"\n20 END\n');
    const before = pane.state.codeDocument;
    await pane.runCrispBasicEm44();
    assert.equal(pane.state.output, 'CrispBASIC\r\n', pane.state.status);
    assert.equal(transcript.at(-1), pane.state.output);
    await pane.runCrispBasicEm44(true);
    assert.equal(pane.state.codeDocument, before);
    assert.equal(pane.state.lang, 'basic');
    assert.equal(downloads[0][0], 'crispbasic-em44.em');
    assert.equal(readAckEmImagePlatform(downloads[0][1]), 'em44');
    assert.equal(pane.state.busy, false);
});

test('the compact program reports checked integer overflow through Controller', async () => {
    const {pane, transcript} = editor('10 A%=50000\n20 PRINT ;A%*A%\n30 END\n');
    await pane.runCrispBasicEm44();
    assert.match(transcript.at(-1), /BASIC line 2: portable-integer overflow/);
    assert.match(pane.state.status, /exited with status 1/);
    assert.equal(pane.state.output, transcript.at(-1));
    assert.equal(pane.state.busy, false);
});

test('Stop cancels the link and a superseded binary never opens Controller', async () => {
    let entered;
    let finish;
    const ready = new Promise(resolve => { entered = resolve; });
    const {pane, transcript} = editor('10 PRINT 42\n20 END\n', {
        compileAck: (_c, _route, {signal}) => new Promise(resolve => { finish = resolve; entered(signal); })
    });
    const pending = pane.runCrispBasicEm44();
    const signal = await ready;
    assert.equal(pane.state.busy, true);
    pane.stopCodeRun();
    assert.equal(signal.aborted, true);
    finish(Uint8Array.of(1));
    await pending;
    assert.deepEqual(transcript, []);
    assert.equal(pane.state.busy, false);
});

test('running exported EM44 C from Code uses the full EM44 interpreter', async () => {
    const {c} = await makeC('10 PRINT 42\n20 END\n');
    const chosen = [];
    const {pane} = editor('', {
        compileAck: async (_source, route) => {
            assert.equal(route.platform, 'em44');
            return Uint8Array.of(42);
        }
    });
    pane.L = {...pane.L, ackLoading: 'Loading ACK', stCompiling: 'Compiling ACK', stError: message => message};
    pane.runAckConsole = async (route, image) => { chosen.push({route, image}); };
    pane.setState({lang: 'c', buffers: {c}, codeDocument: createCodeDocument({lang: 'c', code: c})});
    await pane.runAck(false, null, 'em44');
    assert.equal(chosen.length, 1, pane.state.status);
    assert.equal(chosen[0].route.fullEm, true);
    assert.deepEqual(chosen[0].image, Uint8Array.of(42));
});
