// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile, mkdtemp, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {OPENSE_BASIC_PROFILE, compileOpenSeBasic} from '../overlay/scratch-gui/src/lib/bw-machines/opense-code.js';
import {tokenizeOpenSeSource} from '../overlay/scratch-gui/src/lib/bw-lang/opense-tokenizer.js';
import {basicProfileFor, codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {readOpenSeMedia} from '../overlay/scratch-gui/src/lib/bw-machines/opense-basic.js';
import {libraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {zxScreenText} from 'bw-board/zx-ula.js';
import {openSeBasicExample} from '../overlay/scratch-gui/src/lib/code-example-retro.js';

test('OpenSE BASIC is a standalone Spectrum 48K source profile with two download policy gates', () => {
    assert.equal(basicProfileFor('zx48', OPENSE_BASIC_PROFILE).standalone, true);
    assert.equal(openSeBasicExample.profile, OPENSE_BASIC_PROFILE);
    assert.deepEqual(openSeBasicExample.machines, ['zx48']);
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

test('the published tokenizer and ROM run edited source through the shipping Spectrum runner', {
    skip: !process.env.BW_TEST_OPENSE_TOKENIZER && 'set BW_TEST_OPENSE_TOKENIZER=1 for the published tokenizer and ROM'
}, async () => {
    const directory = await mkdtemp(join(tmpdir(), 'opense-code-test-'));
    const oldWindow = globalThis.window;
    globalThis.window = new EventTarget();
    try {
        const glueFile = join(directory, 'zmakebas.mjs');
        const loadGlue = async bytes => {
            await writeFile(glueFile, new Uint8Array(bytes));
            return import(pathToFileURL(glueFile).href);
        };
        const item = libraryMedia.find(entry => entry.id === 'opense-basic');
        const exitCode = process.exitCode;
        try {
            await assert.rejects(tokenizeOpenSeSource('99999 PRINT 42\n', {loadGlue}), {
                line: 1, message: /line no\. out of range/i
            });
        } finally {
            // Emscripten's Node dispatcher records the guest exit code.
            process.exitCode = exitCode;
        }
        for (const [source, expected] of [
            [openSeBasicExample.source, 'SUMSQ=55'],
            [openSeBasicExample.source.replace('TO 5', 'TO 6'), 'SUMSQ=91'],
            ['20 PRINT 42\n', '42']
        ]) {
            const tape = await tokenizeOpenSeSource(source, {loadGlue});
            const {config, fetcher} = await readOpenSeMedia(item, [undefined, new File([tape], 'editor.tap')]);
            const launched = await runMachineConfig(config, {fetcher, autoLoadOpenSe: true, dispatch () {}});
            const runner = createDebugRunner({targetKind: launched.detail.kind,
                bootMedia: {...launched.activated.bootMedia, spectrum: launched.detail.spectrum}});
            try {
                await runner.start({paused: true});
                const target = window.__benchTarget;
                assert.ok(target, 'the shipping runner attached the Spectrum');
                const rows = zxScreenText(target.readMem('mem', 0, 0x10000));
                assert.ok(rows.includes(expected), rows.join('\n'));
                const frame = runner.video();
                assert.deepEqual([frame.width, frame.height], [288, 224]);
            } finally {
                runner.destroy();
                delete window.__benchTarget;
            }
        }
    } finally {
        if (oldWindow === undefined) delete globalThis.window;
        else globalThis.window = oldWindow;
        await rm(directory, {recursive: true});
    }
});
