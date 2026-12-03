// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {after, before, test} from 'node:test';
import {packageCrispBasicCompiler} from '../scripts/package-crispbasic-compiler.mjs';
import {ackArtifactFormat, ackDiskImage, ackMachineConfig, ackAvailableRoutes, ackRouteAvailable, ackRouteFor, ackUsesPackagedCompiler, compileAck, isAckEm}
    from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {assertAckSourceProfile} from '../overlay/scratch-gui/src/lib/bw-lang/ack-source-profile.js';
import {runAckExternalEm} from '../overlay/scratch-gui/src/lib/bw-lang/ack-em-console.js';
import {createI8086DosBench} from '../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {createCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {crispBasicConsoleLabel, crispBasicConsoleRoute, crispBasicEmAvailable, crispBasicEmTargets, prepareCompiledBasic}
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
const makeC = (source, filename = 'example.bas', target = 'em44') =>
    prepareCompiledBasic({source, filename, device: target, baseURL});
const build = (c, route = em44, options = {}) => compileAck(c, route, {...options, loadCompiler: loadAckCompiler,
    fetcher: () => assert.fail('CrispBASIC EM should compile offline')});
const run = (image, options = {}) => runAckExternalEm(image, {...options, loadRunner});

const expected = new Map([
    ['array-total', '42\r\n'], ['signed-division', '-3,-1\r\n'], ['loop-total', '15\r\n'],
    ['subroutine', '42\r\n'], ['word-boundary', '65536,10000\r\n']
]);
test('the locked CrispBASIC compiler and ACK provide both EM models', () => {
    assert.deepEqual(crispBasicEmTargets, ['em44', 'em22']);
    assert.ok(crispBasicEmTargets.every(target => crispBasicEmAvailable(null, target)));
});

for (const target of crispBasicEmTargets) {
    const model = target.toUpperCase();
    const route = `crispbasic-${target}`;
    const examples = examplesForCode.filter(example => example.routes?.includes(route));
    test(`CrispBASIC ${model} offers a Stage-only Run action and its own gallery examples`, () => {
        assert.equal(crispBasicEmAvailable(null, target), true);
        assert.ok(codeLanguageRoutes('basic', null).some(candidate => candidate.id === route));
        for (const device of ['z80', 'i8086', 'pico', 'microbit']) {
            assert.equal(crispBasicEmAvailable(device, target), false);
            assert.ok(!codeLanguageRoutes('basic', device).some(candidate => candidate.id === route));
        }
        assert.equal(examples.length, target === 'em22' ? 6 : 5);
        const scope = {machine: 'stage', language: 'basic', basicProfile: route};
        assert.ok(examples.every(example => matchesCodeExampleScope(example, scope)));
        assert.ok(examples.every(example =>
            !matchesCodeExampleScope(example, {...scope, basicProfile: 'crispbasic'})));
    });
    for (const example of examples) {
        test(`CrispBASIC ${model} runs ${example.title.en} through the locked compiler and ACK`, async () => {
            const built = await makeC(example.source, 'example.bas', target);
            assert.equal(built.target, target);
            assert.equal(built.standard, 'C89');
            assert.ok(built.c.startsWith(`/* CrispBASIC C89 target: ${target} */\n`));
            const image = await build(built.c, ackRouteFor('c', null, target));
            assert.equal(readAckEmImagePlatform(image), target);
            const result = await run(image);
            assert.equal(result.exitCode, 0);
            assert.equal(result.model, target);
            const id = example.id.replace(`basic-crispbasic-${target}-`, '');
            assert.equal(Buffer.from(result.stdout).toString(), id === 'compact-greeting' ? `HELLO, ${model}\r\n` : expected.get(id));
        });
    }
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
const methods = ['async runCrispBasicConsole (target, download = false) {',
    'async runAck (download = false, compilerDevice = this.codeDevice(), platform) {',
    'async runAckConsole (route, image, signal, current) {', 'crispBasicDiagnostic (error, filename) {',
    'stopCodeRun () {', 'syncCodeRunRoute () {'].map(signature => codeEditorMethod(importer, signature)).join('\n');

function editor (source, inject = {}, target = 'em44') {
    const transcript = [];
    const downloads = [];
    const window = {bwMirrorMachineTerminal: session => session.subscribe(text => transcript.push(text))};
    const Editor = codeDocumentEditorClass(importer, methods, {
        ackArtifactFormat, ackAvailableRoutes, ackRouteAvailable, ackRouteFor, ackUsesPackagedCompiler, isAckEm,
        crispBasicEmTargets, crispBasicConsoleLabel, crispBasicConsoleRoute, ackDiskImage, ackMachineConfig, runMachineConfig, window,
        prepareCompiledBasic: options => prepareCompiledBasic({...options, baseURL}),
        compileAck: build, runAckExternalEm: run,
        downloadBlob: async (name, blob) => downloads.push([name, new Uint8Array(await blob.arrayBuffer())]),
        ...inject
    });
    const pane = new Editor();
    pane.props = {vm: {runtime: {}}, isVisible: false};
    pane.state = {lang: 'basic', basicProfile: `crispbasic-${target}`, basicFilename: 'source.bas', buffers: {basic: source},
        codeDocument: createCodeDocument({lang: 'basic', code: source})};
    pane.selectedBasicProfile = () => ({ackTarget: target});
    pane.basicProfileLabel = id => id;
    pane.activeCode = () => pane.state.buffers[pane.state.lang];
    pane.setHighlightedLine = () => {};
    pane.L = {basicEmCompiling: model => `Compiling BASIC for ${model}…`, codeNoOutput: '(no output)'};
    pane.setState = update => {
        Object.assign(pane.state, typeof update === 'function' ? update(pane.state) : update);
        pane.syncCodeRunRoute();
    };
    pane.syncCodeRunRoute();
    return {pane, transcript, downloads};
}

for (const target of crispBasicEmTargets) {
    test(`Run and Download on ${target} preserve the authored BASIC and produce a linked image`, async () => {
        const {pane, transcript, downloads} = editor('10 PRINT "CrispBASIC"\n20 END\n', {}, target);
        const before = pane.state.codeDocument;
        await pane.runCrispBasicConsole(target);
        assert.equal(pane.state.output, 'CrispBASIC\r\n', pane.state.status);
        assert.equal(transcript.at(-1), pane.state.output);
        await pane.runCrispBasicConsole(target, true);
        assert.equal(pane.state.codeDocument, before);
        assert.equal(pane.state.lang, 'basic');
        assert.equal(downloads[0][0], `crispbasic-${target}.em`);
        assert.equal(readAckEmImagePlatform(downloads[0][1]), target);
        assert.equal(pane.state.busy, false);
    });
}

for (const target of crispBasicEmTargets) {
    test(`the ${target} program reports checked 32-bit overflow through Controller`, async () => {
        const {pane, transcript} = editor('10 A%=50000\n20 PRINT ;A%*A%\n30 END\n', {}, target);
        await pane.runCrispBasicConsole(target);
        assert.match(transcript.at(-1), /BASIC line 2: portable-integer overflow/);
        assert.match(pane.state.status, /exited with status 1/);
        assert.equal(pane.state.output, transcript.at(-1));
        assert.equal(pane.state.busy, false);
    });
}

test('Stop cancels the link and a superseded binary never opens Controller', async () => {
    let entered;
    let finish;
    const ready = new Promise(resolve => { entered = resolve; });
    const {pane, transcript} = editor('10 PRINT 42\n20 END\n', {
        compileAck: (_c, _route, {signal}) => new Promise(resolve => { finish = resolve; entered(signal); })
    });
    const pending = pane.runCrispBasicConsole('em44');
    const signal = await ready;
    assert.equal(pane.state.busy, true);
    pane.stopCodeRun();
    assert.equal(signal.aborted, true);
    finish(Uint8Array.of(1));
    await pending;
    assert.deepEqual(transcript, []);
    assert.equal(pane.state.busy, false);
});

for (const target of crispBasicEmTargets) {
    test(`running exported ${target} C from Code selects the full interpreter for that model`, async () => {
        const {c} = await makeC('10 PRINT 42\n20 END\n', 'example.bas', target);
        assert.throws(() => assertAckSourceProfile(c, ackRouteFor('c', 'z80', 'cpm')),
            {code: 'ack-crispbasic-profile'});
        const chosen = [];
        const {pane} = editor('', {
            compileAck: async (_source, route) => {
                assert.equal(route.platform, target);
                return Uint8Array.of(42);
            }
        });
        pane.L = {...pane.L, ackLoading: 'Loading ACK', stCompiling: 'Compiling ACK', stError: message => message};
        pane.runAckConsole = async (route, image) => { chosen.push({route, image}); };
        pane.setState({lang: 'c', buffers: {c}, codeDocument: createCodeDocument({lang: 'c', code: c})});
        await pane.runAck(false, null, target);
        assert.equal(chosen.length, 1, pane.state.status);
        assert.equal(chosen[0].route.fullEm, true);
        assert.deepEqual(chosen[0].image, Uint8Array.of(42));
    });
}


const pcRoute = crispBasicConsoleRoute(null, 'pc86');
const pcExamples = examplesForCode.filter(example => example.profile === 'crispbasic-pc86');
const pcExpected = {
    greeting: 'HELLO, BRICKWRIGHT!', 'rectangle-area': '42', 'count-up': '1|2|3|4|5',
    'count-down': '5|4|3|2|1|GO!', 'choose-message': 'LEVEL COMPLETE', sum: '15',
    squares: '1|4|9|16|25', coordinates: '11|12|13|21|22|23',
    'powers-of-two': '1|2|4|8|16|32', swap: '2514', 'reading-average': '24',
    'account-balance': '39|37|34|30', 'compact-greeting': 'HELLO, PC/XT',
    ...Object.fromEntries(Array.from(expected, ([id, text]) => [id, text.trim()]))
};
test('CrispBASIC exposes a PC/XT Run profile and eighteen scoped lessons in Code', () => {
    assert.equal(pcRoute?.device, 'i8086');
    assert.ok(codeLanguageRoutes('basic', null).some(candidate => candidate.id === 'crispbasic-pc86'));
    for (const device of ['z80', 'i8086', 'pico', 'microbit']) {
        assert.equal(crispBasicConsoleRoute(device, 'pc86'), null);
        assert.ok(!codeLanguageRoutes('basic', device).some(candidate => candidate.id === 'crispbasic-pc86'));
    }
    assert.equal(pcExamples.length, Object.keys(pcExpected).length);
    assert.deepEqual(examplesForCode.filter(example => matchesCodeExampleScope(example, {
        machine: 'stage', language: 'basic', basicProfile: 'crispbasic-pc86'
    })), pcExamples);
});

for (const example of pcExamples) {
    test(`CrispBASIC PC/XT boots and runs ${example.id}`, async () => {
        const {c} = await makeC(example.source, 'example.bas', 'em22');
        const image = ackDiskImage(await build(c, pcRoute));
        const guest = await createI8086DosBench({bytes: image, variant: '8086', format: 'disk'});
        const id = example.id.replace('basic-crispbasic-pc86-', '');
        assert.ok(Object.hasOwn(pcExpected, id), example.id);
        const expectedLines = pcExpected[id].split('|');
        const printed = () => {
            const lines = guest.screenText().map(line => line.trim());
            return lines.some((line, start) => line === expectedLines[0] &&
                expectedLines.every((text, offset) => lines[start + offset] === text));
        };
        for (let step = 0; step < 300000; step++) {
            guest.step();
            if (step % 1024 === 0 && printed()) break;
        }
        assert.ok(printed(), guest.screenText().join('\n'));
    });
}

for (const outcome of ['attach', 'cancel', 'fail']) {
    test(`CrispBASIC PC/XT Run handles ${outcome} and keeps the BASIC document`, {timeout: 10000}, async () => {
        const {promise: dispatched, resolve: dispatch} = Promise.withResolvers();
        const {pane, downloads} = editor('10 PRINT 42\n20 END\n', {
            runMachineConfig: (config, hooks) => runMachineConfig(config, {...hooks, dispatch})
        }, 'pc86');
        const document = pane.state.codeDocument;
        const pending = pane.runCrispBasicConsole('pc86');
        const detail = await dispatched;
        assert.equal(detail.kind, 'i8086');
        assert.equal(detail.slotId, 'disk');
        assert.equal(detail.bytes.length, 360 * 1024);
        assert.deepEqual([...detail.bytes.subarray(510, 512)], [0x55, 0xaa]);
        assert.equal(detail.codeRoute, pane._codeRunRoute);
        assert.equal(pane.state.busy, true);
        if (outcome === 'attach') detail.bootCompletion.resolve();
        else if (outcome === 'fail') detail.bootCompletion.reject(new Error('Floppy failed to attach.'));
        else pane.stopCodeRun();
        await pending;
        assert.equal(detail.launchControl.cancelled, outcome !== 'attach');
        assert.equal(pane.state.status, outcome === 'fail' ? 'source.bas: Floppy failed to attach.' : '');
        assert.equal(pane.state.basicDiagnostic?.message, outcome === 'fail' ? pane.state.status : undefined);
        assert.equal(pane.state.busy, false);
        assert.equal(pane.codeDevice(), null);
        assert.equal(pane.state.codeDocument, document);
        if (outcome === 'attach') {
            await pane.runCrispBasicConsole('pc86', true);
            assert.deepEqual(downloads, [['crispbasic-pc86.img', detail.bytes]]);
        }
    });
}
