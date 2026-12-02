// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {compileCowgol, cowgolApplicationAvailable, COWGOL_APPLICATION_TARGETS} from
    '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';

test('Cowgol Wasm lessons belong to their exact in-app profile', () => {
    for (const target of COWGOL_APPLICATION_TARGETS) {
        const scope = {machine: 'stage', language: 'cowgol', runProfile: `bw-cowgol-in-app-${target}`};
        const lessons = examplesForCode.filter(example => matchesCodeExampleScope(example, scope));
        assert.ok(lessons.length >= 12, `examples for ${target}`);
        assert.equal(new Set(lessons.map(lesson => lesson.source)).size, lessons.length);
        for (const lesson of lessons) {
            assert.equal(lesson.compilerTarget, target);
            assert.equal(matchesCodeExampleScope(lesson, {...scope, machine: 'z80'}), false);
        }
    }
    assert.equal(cowgolApplicationAvailable('z80-cpm'), false);
});

test('direct Wasm validates the profile and command exports before returning bytes', async () => {
    const readFixture = path => readFile(new URL(path, import.meta.url));
    const wasi = await readFixture('./fixtures/cowgol-wasi/program.wasm');
    const canvas = await readFixture('./fixtures/cowgol-brickwright/canvas-turtle.wasm');
    const compile = (target, bytes) => compileCowgol('include "cowgol.coh";', target, {
        local: null, endpoint: 'https://test.invalid/compile',
        fetcher: async (_url, request) => {
            assert.deepEqual(JSON.parse(request.body), {
                language: 'cowgol', code: 'include "cowgol.coh";', target, format: 'wasm'
            });
            return {ok: true, json: async () => ({
                success: true, target, toolchain: `cowgol-${target}`, language: 'cowgol',
                format: 'wasm', artifact_kind: 'executable', base64: bytes.toString('base64'), bytes: bytes.length
            })};
        }
    });
    assert.deepEqual((await compile('wasm32-wasi', wasi)).bytes, Uint8Array.from(wasi));
    assert.deepEqual((await compile('wasm32-brickwright', canvas)).bytes, Uint8Array.from(canvas));
    await assert.rejects(compile('wasm32-wasi', canvas), /incompatible with the selected application profile/);
    await assert.rejects(compile('wasm32-wasi', wasi.subarray(0, 8)), /incompatible with the selected application profile/);
    await assert.rejects(compile('wasm32-wasi', Buffer.from([1, 2, 3])), /invalid WebAssembly module/);
});

test('the language matrix exposes application compile routes only for connected builds', () => {
    const matrix = new URL('../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js', import.meta.url).href;
    const script = `import {codeLanguageRoutes} from '${matrix}';
        console.log(JSON.stringify(codeLanguageRoutes('cowgol', null)
            .filter(route => route.id.startsWith('wasm32-')).map(route => route.id)))`;
    const targets = (endpoint, policy) => JSON.parse(execFileSync(process.execPath, [
        '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', '--input-type=module', '-e', script
    ], {encoding: 'utf8', env: {...process.env, BW_COWGOL_COMPILE_ENDPOINT: '',
        BW_COWGOL_HOSTED_TARGETS: '', BW_COWGOL_APPLICATION_ENDPOINT: endpoint, BW_REMOTE_TOOLCHAINS_POLICY: policy
    }}));
    assert.deepEqual(targets('', 'allow'), []);
    assert.deepEqual(targets('https://test.invalid/compile', 'deny'), []);
    assert.deepEqual(targets('https://test.invalid/compile', 'allow'), COWGOL_APPLICATION_TARGETS);
});
