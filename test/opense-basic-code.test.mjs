// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile, mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Worker as NodeWorker} from 'node:worker_threads';
import {OPENSE_BASIC_PROFILE, compileOpenSeBasic} from '../overlay/scratch-gui/src/lib/bw-machines/opense-code.js';
import {tokenizeOpenSeSource} from '../overlay/scratch-gui/src/lib/bw-lang/opense-tokenizer.js';
import {basicProfileFor, codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {readOpenSeMedia} from '../overlay/scratch-gui/src/lib/bw-machines/opense-basic.js';
import {libraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {zxScreenText} from 'bw-board/zx-ula.js';
import {openSeBasicExamples} from '../overlay/scratch-gui/src/lib/code-example-retro.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import downloadBlob from '../overlay/scratch-gui/src/lib/download-blob.js';

test('OpenSE BASIC is a standalone Spectrum 48K source profile with two download policy gates', () => {
    assert.equal(basicProfileFor('zx48', OPENSE_BASIC_PROFILE).standalone, true);
    assert.equal(new Set(openSeBasicExamples.map(lesson => lesson.id)).size, 12);
    assert.equal(new Set(openSeBasicExamples.map(lesson => lesson.title.en)).size, 12);
    for (const lesson of openSeBasicExamples) {
        assert.equal(lesson.profile, OPENSE_BASIC_PROFILE);
        assert.deepEqual(lesson.machines, ['zx48']);
        assert.deepEqual(lesson.routes, [OPENSE_BASIC_PROFILE]);
    }
    const galleryFor = (machine, basicProfile) => examplesForCode.filter(lesson =>
        matchesCodeExampleScope(lesson, {machine, language: 'basic', basicProfile}));
    assert.deepEqual(galleryFor('zx48', OPENSE_BASIC_PROFILE).map(lesson => lesson.id).sort(),
        openSeBasicExamples.map(lesson => lesson.id).sort());
    assert.deepEqual(galleryFor('zx128', OPENSE_BASIC_PROFILE), []);
    for (const device of ['zx128', 'z80', null]) {
        assert.ok(!codeLanguageRoutes('basic', device).some(route => route.id === OPENSE_BASIC_PROFILE));
    }
    const route = policy => codeLanguageRoutes('basic', 'zx48', policy).find(row => row.id === OPENSE_BASIC_PROFILE);
    assert.equal(route({}).available, true);
    assert.equal(route({remoteToolchains: false}).available, false);
    assert.equal(route({remoteImages: false}).available, false);
});

test('the Code actions use the OpenSE profile and the existing owned build path', async () => {
    const source = await readFile(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
        import.meta.url), 'utf8');
    assert.match(source, /selection\.openSe\) return this\.runOpenSeBasic\(code\)/);
    assert.match(source, /async runOpenSeBasic[\s\S]*?compileOpenSeBasic\(source, build\.signal\)/);
    assert.match(source, /awaitBoot: true, autoLoadOpenSe: true/);
    assert.match(source, /bw-opense-download-tape/);
});

test('a tokenizer checksum refusal occurs before loading executable JavaScript', async () => {
    const fetchAsset = async url => new Response(new Uint8Array(url.pathname.endsWith('.mjs') ? 57791 : 47725));
    await assert.rejects(tokenizeOpenSeSource('10 PRINT 42', {
        fetchAsset,
        loadGlue: () => assert.fail('Modified executable must not be loaded')
    }), /verification failed/);
});

test('cancelling an OpenSE build terminates its owned worker', async t => {
    const oldWorker = globalThis.Worker;
    const controller = new AbortController();
    let stopped = 0;
    globalThis.Worker = class {
        postMessage({source}) {
            assert.equal(source, '10 PRINT 42');
            controller.abort();
        }
        terminate() {
            stopped++;
        }
    };
    t.after(() => {
        if (oldWorker === undefined) delete globalThis.Worker;
        else globalThis.Worker = oldWorker;
    });
    await assert.rejects(compileOpenSeBasic('10 PRINT 42', controller.signal), {name: 'AbortError'});
    assert.equal(stopped, 1);
});

test('the Code worker and published ROM run edited source through the shipping Spectrum runner', {
    skip: !process.env.BW_TEST_OPENSE_TOKENIZER && 'set BW_TEST_OPENSE_TOKENIZER=1 for the published tokenizer and ROM'
}, async () => {
    const directory = await mkdtemp(join(tmpdir(), 'opense-code-test-'));
    const previousWindow = globalThis.window;
    const previousWorker = globalThis.Worker;
    const workers = [];
    globalThis.window = new EventTarget();
    globalThis.Worker = class {
        constructor (entry, options) {
            assert.equal(options.type, 'module');
            this.worker = new NodeWorker(`
                const {parentPort, workerData} = require('node:worker_threads');
                const {writeFileSync} = require('node:fs');
                const {pathToFileURL} = require('node:url');
                const scriptBytes = new WeakMap();
                globalThis.Blob = class extends Blob {
                    constructor (parts, options) {
                        super(parts, options);
                        scriptBytes.set(this, parts[0]);
                    }
                };
                // Node cannot import blob: modules. Import the verified glue
                // bytes from a private file URL inside the same worker.
                URL.createObjectURL = blob => {
                    writeFileSync(workerData.glue, new Uint8Array(scriptBytes.get(blob)));
                    return pathToFileURL(workerData.glue).href;
                };
                URL.revokeObjectURL = () => {};
                globalThis.self = {
                    postMessage: (data, transfer) => parentPort.postMessage(data, transfer)
                };
                import(workerData.entry).then(() => {
                    parentPort.on('message', data => self.onmessage({data}));
                });
            `, {eval: true, workerData: {entry: entry.href, glue: join(directory, 'zmakebas.mjs')}});
            workers.push(this.worker);
            this.worker.on('message', data => this.onmessage({data}));
            this.worker.on('error', error => this.onerror(error));
        }
        postMessage (data) { this.worker.postMessage(data); }
        terminate () { this.worker.terminate(); }
    };
    try {
        const item = libraryMedia.find(entry => entry.id === 'opense-basic');
        await assert.rejects(compileOpenSeBasic('99999 PRINT 42\n'), {
            line: 1, message: /line no\. out of range/i
        });
        const expectedByLesson = {
            'sum-squares': ['SUMSQ=55', 'HALF=27.5'],
            countdown: ['3', '2', '1', 'LIFTOFF'],
            'even-odd': ['EVEN'],
            temperatures: ['FAHRENHEIT=77'],
            slice: ['SPEC', 'TRUM'],
            mean: ['MEAN=14'],
            swap: ['A=9 B=4'],
            subroutine: ['DOUBLE=6', 'DOUBLE=14'],
            fibonacci: ['NEXT=21'],
            grid: ['+  +  +  +', 'GRID COMPLETE'],
            plot: ['PIXEL=1'],
            max: ['MAX=11']
        };
        const lessons = openSeBasicExamples.map(({id, source}) => [
            source, expectedByLesson[id.replace('basic-opense-', '')]
        ]);
        const [sumOfSquares] = openSeBasicExamples;
        for (const [source, expected] of [
            ...lessons,
            [sumOfSquares.source.replace('TO 5', 'TO 6'), ['SUMSQ=91']],
            ['20 PRINT 42\n', ['42']]
        ]) {
            const tape = await compileOpenSeBasic(source);
            const {config, fetcher} = await readOpenSeMedia(item, [undefined, new File([tape], 'editor.tap')]);
            const launched = await runMachineConfig(config, {fetcher, autoLoadOpenSe: true, dispatch () {}});
            const runner = createDebugRunner({targetKind: launched.detail.kind,
                bootMedia: {...launched.activated.bootMedia, spectrum: launched.detail.spectrum}});
            try {
                await runner.start({paused: true});
                const target = window.__benchTarget;
                assert.ok(target, 'the shipping runner attached the Spectrum');
                // Auto-load waits for the tape reads, then the BASIC program
                // can still be running when the debugger pauses.
                target.run();
                target.runFor(1_000_000_000);
                target.halt();
                const rows = zxScreenText(target.readMem('mem', 0, 0x10000));
                for (const line of expected) {
                    assert.ok(rows.includes(line), `Expected "${line}" in Spectrum screen:\n${rows.join('\n')}`);
                }
                const frame = runner.video();
                assert.deepEqual([frame.width, frame.height], [288, 224]);
            } finally {
                runner.destroy();
                delete window.__benchTarget;
            }
        }
    } finally {
        if (previousWindow === undefined) delete globalThis.window;
        else globalThis.window = previousWindow;
        if (previousWorker === undefined) delete globalThis.Worker;
        else globalThis.Worker = previousWorker;
        await Promise.all(workers.map(worker => worker.terminate()));
        await rm(directory, {recursive: true});
    }
});

test('the Code TAP export stops before native sharing when the editing session changes', async t => {
    const source = await readFile(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
        import.meta.url), 'utf8');
    const getMethod = name => {
        const match = new RegExp(`^    (?:async )?${name} \\([^\\n]*\\) \\{[\\s\\S]*?^    \\}`, 'm').exec(source);
        assert.ok(match, `the production ${name} method exists`);
        return match[0];
    };
    const listing = '10 PRINT 42';
    let editorText = listing;
    const tape = Uint8Array.of(3, 0, 0xff, 0, 0xff);
    const methods = new Function('OPENSE_BASIC_PROFILE', 'basicProfileAvailable', 'remoteMachineImagesAllowed',
        'remoteToolchainsAllowed', 'compileOpenSeBasic', 'downloadBlob',
        `return {${getMethod('runOpenSeBasic')}, ${getMethod('beginCodeBuild')}};`)(OPENSE_BASIC_PROFILE,
        () => true, () => true, () => true, async input => {
            assert.equal(input, listing);
            return tape;
        }, downloadBlob);
    const commands = [];
    const previousWindow = globalThis.window;
    globalThis.window = {__TAURI__: {core: {invoke: async (method, args) => {
        commands.push(method);
        if (method === 'write_temp_project') {
            assert.deepEqual(args, {filename: 'open-se-basic.tap', bytes: [...tape]});
            editorText = '10 PRINT 87';
            return '/local/staged.tap';
        }
        return false;
    }}}};
    t.after(() => {
        if (previousWindow === undefined) delete globalThis.window;
        else globalThis.window = previousWindow;
    });
    const statuses = [];
    const host = {
        ...methods,
        activeCode: () => editorText,
        selectedBasicProfile: () => ({id: OPENSE_BASIC_PROFILE}),
        L: {basicC99Compiling: 'Compiling BASIC to C99…', basicEmCompiling: model => `Compiling BASIC for ${model}…`},
        setState: next => statuses.push(next.status)
    };
    await host.runOpenSeBasic(listing, {download: true});
    assert.deepEqual(commands, ['is_mobile', 'write_temp_project']);
    assert.deepEqual(statuses, ['Compiling BASIC for OpenSE BASIC…', '']);
});
