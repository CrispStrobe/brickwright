// SPDX-License-Identifier: BSD-3-Clause
// Logo in Code on the in-app EM44/EM22 consoles: the locked CrispLogo logoc
// (WebAssembly) emits compact C89, the packaged ACK compiles it offline and
// the full em_int runner executes it. Expected results are CrispLogo's own
// qualified compact cases (scripts/qualify_compact_em22.py, docs/COMPACT-C89.md).
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {test} from 'node:test';
import {ackArtifactFormat, ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {runAckExternalEm} from '../overlay/scratch-gui/src/lib/bw-lang/ack-em-console.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {createCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {compactLogoExamples} from '../overlay/scratch-gui/src/lib/code-example-retro.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {LOGO_BERKELEY_PROFILE, logoDiagnostic, logoEmAvailable, logoEmLabel, logoEmProfile, logoEmRoute, logoEmTargets,
    prepareCompactLogo} from '../overlay/scratch-gui/src/lib/logo-compact-compiler.js';
import {readAckEmImagePlatform} from '../overlay/scratch-gui/static/ack-em22/runtime.mjs';
import {CRISPLOGO_COMPILER_DESTINATION, readCrispLogoCompilerLock, stageCrispLogoCompilerPackage,
    verifyCrispLogoCompilerPackage} from '../scripts/package-crisplogo-compiler.mjs';
import {ackWasmBundle, loadAckCompiler} from './helpers/ack-wasm-package.mjs';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';

const baseURL = new URL('../overlay/scratch-gui/static/crisplogo-compiler/', import.meta.url);
const fixture = name => readFileSync(new URL(`fixtures/crisplogo-compact/${name}`, import.meta.url), 'utf8');
const makeC = (source, filename = 'editor.lgo', options = {}) => prepareCompactLogo({source, filename, baseURL, ...options});
const build = (c, route, options = {}) => compileAck(c, route, {...options, loadCompiler: loadAckCompiler,
    fetcher: () => assert.fail('Compact Logo should compile offline')});
const loadRunner = () => import(new URL('em.mjs', ackWasmBundle));
const run = (image, options = {}) => runAckExternalEm(image, {...options, loadRunner});
const text = bytes => bytes ? Buffer.from(bytes).toString() : '';

async function execute (source, filename, target) {
    const {c, standard} = await makeC(source, filename);
    assert.equal(standard, 'C89');
    const image = await build(c, ackRouteFor('c', null, target));
    assert.equal(readAckEmImagePlatform(image), target);
    try {
        const result = await run(image);
        return [result.exitCode, text(result.stdout), text(result.stderr)];
    } catch (error) {
        // A nonzero guest status rejects with the captured streams attached.
        if (!(error.stdout instanceof Uint8Array)) throw error;
        return [error.exitCode ?? error.status, text(error.stdout), text(error.stderr)];
    }
}

const recursive = 'to descend :n\n  if :n = 0 [output 7]\n  output 0 + descend (:n - 1)\nend\n';
const qualified = [
    ['compact-console.lgo', fixture('compact-console.lgo'), [0, '5\n40\n007\n9\ndone\n', '']],
    ['compact-range-failure.lgo', fixture('compact-range-failure.lgo'),
        [1, 'before\n', 'compact-range-failure.lgo:4:7: numeric word outside compact range -32767..32767\n']],
    ['bounds.lgo', recursive + 'print product 151 217\nprint difference 0 32767\nprint sum "32767 "-32767\nprint descend 15\n',
        [0, '32767\n-32767\n0\n7\n', '']],
    ['depth.lgo', recursive + 'print "before\nprint descend 16\nprint "after\n',
        [1, 'before\n', 'depth.lgo:3:14: compact procedure depth limit exceeded\n']],
    ['underflow.lgo', 'make "n -32767\nprint "before\nprint difference :n 1\n',
        [1, 'before\n', 'underflow.lgo:3:7: integer outside compact range -32767..32767\n']],
    ['wide-product.lgo', 'make "n 32767\nprint product :n :n\n',
        [1, '', 'wide-product.lgo:2:7: integer outside compact range -32767..32767\n']]
];

test('the staged logoc package matches its lock and refuses altered bytes', async t => {
    const lock = await readCrispLogoCompilerLock();
    const manifest = await verifyCrispLogoCompilerPackage();
    assert.equal(manifest.product, 'logoc-browser');
    assert.equal(path.resolve(CRISPLOGO_COMPILER_DESTINATION), path.resolve(new URL(baseURL).pathname));
    const work = await fs.mkdtemp(path.join(tmpdir(), 'bw-logoc-package-'));
    t.after(() => fs.rm(work, {recursive: true, force: true}));
    const copy = path.join(work, 'crisplogo-compiler');
    await stageCrispLogoCompilerPackage({destination: copy});
    await verifyCrispLogoCompilerPackage(copy);
    const wasm = path.join(copy, 'compiler/logoc.wasm');
    const bytes = await fs.readFile(wasm);
    bytes[bytes.length - 1] ^= 1;
    await fs.writeFile(wasm, bytes);
    await assert.rejects(verifyCrispLogoCompilerPackage(copy), /SHA-256 mismatch: compiler\/logoc\.wasm/);
    await assert.rejects(stageCrispLogoCompilerPackage({destination: copy}), /refuses to replace/);
    assert.equal(lock.files['compiler/logoc.wasm'].sha256.length, 64);
});

test('Logo offers Compact Logo EM44 and EM22 on the Stage only', () => {
    const routes = codeLanguageRoutes('logo', null).map(route => route.id);
    assert.deepEqual(routes, ['logo-em44', 'logo-em22']);
    for (const target of logoEmTargets) {
        assert.equal(logoEmAvailable(null, target), true);
        assert.equal(logoEmRoute('i8086', target), null);
        assert.equal(logoEmRoute(null, target).platform, target);
    }
    assert.deepEqual(codeLanguageRoutes('logo', 'i8086').map(route => route.id), ['guest-program']);
});

for (const target of logoEmTargets) {
    for (const [filename, source, expected] of qualified) {
        test(`${target.toUpperCase()} runs CrispLogo's qualified ${filename} with exact output`, async () => {
            assert.deepEqual(await execute(source, filename, target), expected);
        });
    }
}

test('the in-app Logo gallery has twelve unique lessons scoped to both compact consoles', () => {
    const lessons = examplesForCode.filter(lesson =>
        matchesCodeExampleScope(lesson, {language: 'logo', machine: 'stage'}));
    assert.deepEqual(lessons.map(lesson => lesson.id), compactLogoExamples.map(lesson => lesson.id));
    assert.equal(new Set(lessons.map(lesson => lesson.title.en)).size, 12);
    for (const lesson of lessons) {
        assert.deepEqual(lesson.routes, logoEmTargets.map(logoEmProfile));
        assert.equal(matchesCodeExampleScope(lesson, {language: 'logo', machine: 'i8086'}), false);
    }
});

const galleryOutput = {
    greeting: 'Hello',
    rectangle: '24',
    countdown: '4\n3\n2\n1\nGo',
    threshold: 'warm',
    double: '42',
    'sum-squares': '55',
    ticket: '007\n8',
    'early-return': '8',
    guard: '18',
    factorial: '120',
    local: '45\n40',
    table: '7\n14\n21\n28'
};

for (const target of logoEmTargets) {
    test(`all twelve Compact Logo lessons produce their expected output on ${target.toUpperCase()}`, async () => {
        for (const {id, source} of compactLogoExamples) {
            const expected = galleryOutput[id.replace('logo-compact-', '')];
            assert.equal(typeof expected, 'string', id);
            assert.deepEqual(await execute(source, `${id}.lgo`, target), [0, `${expected}\n`, ''], id);
        }
    });
}

test('Logo outside the compact subset is refused with logoc\'s own diagnostic', async () => {
    for (const [source, line] of [['forward 10\n', 1], ['print 1\nprint [a b]\n', 2], ['print 1.5\n', 1],
        ['make "x readword\n', 1]]) {
        await assert.rejects(makeC(source), error => {
            assert.match(error.message, new RegExp(`^editor\\.lgo:${line}:\\d+: `));
            assert.equal(error.line, line);
            assert.equal(error.kind, 'logoc');
            return true;
        }, source);
    }
    assert.deepEqual(logoDiagnostic('before\nlesson.lgo:4:7: integer outside compact range\n'),
        {filename: 'lesson.lgo', line: 4, column: 7, message: 'lesson.lgo:4:7: integer outside compact range'});
    assert.equal(logoDiagnostic('Compact Logo · ACK EM44 exited with status 1.'), null);
});

const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const methods = ['async runCompactLogo (target, download = false) {', 'async runAckConsole (route, image, signal, current) {',
    'stopCodeRun () {', 'syncCodeRunRoute () {'].map(signature => codeEditorMethod(importer, signature)).join('\n');

function editor (source, target = 'em44', inject = {}) {
    const transcript = [];
    const downloads = [];
    const highlighted = [];
    const window = {bwMirrorMachineTerminal: session => session.subscribe(value => transcript.push(value))};
    const Editor = codeDocumentEditorClass(importer, methods, {
        logoEmRoute, logoEmLabel, logoDiagnostic, window, ackArtifactFormat,
        prepareCompactLogo: options => prepareCompactLogo({...options, baseURL}),
        compileAck: build, runAckExternalEm: run,
        downloadBlob: async (name, blob) => downloads.push([name, new Uint8Array(await blob.arrayBuffer())]),
        ...inject
    });
    const pane = new Editor();
    pane.props = {vm: {runtime: {}}, isVisible: false};
    pane.state = {lang: 'logo', logoProfile: logoEmProfile(target), buffers: {logo: source},
        codeDocument: createCodeDocument({lang: 'logo', code: source})};
    pane.activeCode = () => pane.state.buffers[pane.state.lang];
    pane.setHighlightedLine = line => highlighted.push(line);
    pane.L = {logoEmCompiling: model => `Compiling Logo for ${model}…`, codeNoOutput: '(no output)'};
    pane.setState = (update, done) => {
        Object.assign(pane.state, typeof update === 'function' ? update(pane.state) : update);
        pane.syncCodeRunRoute();
        done?.();
    };
    pane.syncCodeRunRoute();
    return {pane, transcript, downloads, highlighted};
}

for (const target of logoEmTargets) {
    test(`Run and Download on ${target} keep the Logo document and use the selected console`, async () => {
        const {pane, transcript, downloads} = editor(fixture('compact-console.lgo'), target);
        assert.equal(pane.selectedLogoProfile(), logoEmProfile(target));
        assert.equal(pane.codeDevice(), null);
        const document = pane.state.codeDocument;
        await pane.runCompactLogo(target);
        assert.equal(pane.state.output, '5\n40\n007\n9\ndone\n', pane.state.status);
        assert.equal(transcript.at(-1), pane.state.output);
        assert.equal(pane.state.status, '');
        await pane.runCompactLogo(target, true);
        assert.equal(downloads[0][0], `logo-${target}.em`);
        assert.equal(readAckEmImagePlatform(downloads[0][1]), target);
        assert.equal(pane.state.codeDocument, document);
        assert.equal(pane.state.busy, false);
        // The other model's Run does nothing while this profile is selected.
        await pane.runCompactLogo(target === 'em44' ? 'em22' : 'em44');
        assert.equal(downloads.length, 1);
    });
}

test('a runtime range error keeps earlier output and highlights its Logo line', async () => {
    const {pane, transcript, highlighted} = editor(fixture('compact-range-failure.lgo'));
    await pane.runCompactLogo('em44');
    assert.equal(pane.state.output, 'before\neditor.lgo:4:7: numeric word outside compact range -32767..32767\n');
    assert.equal(transcript.at(-1), pane.state.output);
    assert.match(pane.state.status, /^editor\.lgo:4:7: numeric word outside compact range[^\n]*\n.*exited with status 1/);
    assert.deepEqual(highlighted, [4]);
    assert.equal(pane.state.busy, false);
});

test('a logoc refusal is shown with its line before ACK is reached', async () => {
    const {pane, highlighted} = editor('print 1\nforward 10\n', 'em44',
        {compileAck: () => assert.fail('refused Logo must not reach ACK')});
    await pane.runCompactLogo('em44');
    assert.match(pane.state.status, /^editor\.lgo:2:1: /);
    assert.deepEqual(highlighted, [2]);
    assert.equal(pane.state.busy, false);
});

test('the Berkeley profile keeps Logo on the DOS guest', () => {
    const {pane} = editor('print 1\n');
    pane.state.logoProfile = LOGO_BERKELEY_PROFILE;
    assert.equal(pane.selectedLogoProfile(), LOGO_BERKELEY_PROFILE);
    assert.equal(pane.codeDevice(), 'i8086');
    pane.state.logoProfile = logoEmProfile('em22');
    pane.state.libraryProgram = {language: 'logo'};
    assert.equal(pane.selectedLogoProfile(), LOGO_BERKELEY_PROFILE);
});

test('Stop cancels the build and a superseded image never opens Controller', async () => {
    let entered;
    let finish;
    const ready = new Promise(resolve => { entered = resolve; });
    const {pane, transcript} = editor('print 42\n', 'em44', {
        compileAck: (_c, _route, {signal}) => new Promise(resolve => { finish = resolve; entered(signal); })
    });
    const pending = pane.runCompactLogo('em44');
    const signal = await ready;
    assert.equal(pane.state.busy, true);
    pane.stopCodeRun();
    assert.equal(signal.aborted, true);
    finish(Uint8Array.of(1));
    await pending;
    assert.deepEqual(transcript, []);
    assert.equal(pane.state.busy, false);
});

test('the Logo .em download loses ownership when Code switches the selected EM model', async () => {
    const started = Promise.withResolvers();
    const finish = Promise.withResolvers();
    const {pane} = editor(fixture('compact-console.lgo'), 'em44', {
        downloadBlob: async (name, blob, {isCurrent}) => {
            started.resolve({name, blob, isCurrent});
            await finish.promise;
        }
    });
    const save = pane.runCompactLogo('em44', true);
    const {name, blob, isCurrent} = await started.promise;
    try {
        assert.equal(name, 'logo-em44.em');
        assert.equal(readAckEmImagePlatform(new Uint8Array(await blob.arrayBuffer())), 'em44');
        assert.equal(isCurrent(), true);
        pane.setState({logoProfile: logoEmProfile('em22')});
        assert.equal(isCurrent(), false);
    } finally {
        finish.resolve();
        await save;
    }
    assert.equal(pane.state.busy, false);
});
