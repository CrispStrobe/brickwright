// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {CRISPBASIC_CPM_PROFILE, prepareCompiledBasic} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {basicProfileChoices, basicProfileFor, codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {runCpmProgram} from '../overlay/scratch-gui/src/lib/bw-debug/cpm-compile.js';
import {loadAckCompiler} from './helpers/ack-wasm-package.mjs';

const device = 'z80';
const profile = CRISPBASIC_CPM_PROFILE;
const gallery = examplesForCode.filter(lesson =>
    matchesCodeExampleScope(lesson, {language: 'basic', machine: device, basicProfile: profile}));
const baseURL = new URL('../packages/crisp-basic/', import.meta.url);

test('the Z80 profile picker, language matrix and gallery agree on the CrispBASIC CP/M route', () => {
    assert.equal(basicProfileFor(device).id, 'bbc');
    assert.equal(basicProfileFor(device, profile).sourceTarget, 'cpm8080');
    assert.equal(basicProfileChoices(device).filter(option => option.id === profile).length, 1);
    const routes = codeLanguageRoutes('basic', device, {remoteToolchains: false, remoteImages: false})
        .filter(route => route.id === profile);
    assert.equal(routes.length, 1);
    assert.equal(routes[0].kind, 'simulator');
    assert.equal(routes[0].available, true);
    assert.equal(gallery.length, 12);
    for (const locale of ['en', 'de']) assert.equal(new Set(gallery.map(lesson => lesson.title[locale])).size, 12);
    for (const lesson of gallery) {
        assert.equal(lesson.profile, profile);
        assert.equal(matchesCodeExampleScope(lesson, {language: 'basic', machine: device, basicProfile: 'bbc'}), false);
    }
});

const expected = {
    'compact-greeting': ['HELLO, CP/M'],
    'array-total': ['42'],
    'signed-division': ['-3,-1'],
    'loop-total': ['15'],
    subroutine: ['42'],
    threshold: ['WARM'],
    'counter-step': ['8', '6', '4', '2'],
    'double-to-limit': ['48'],
    'repeat-until': ['35'],
    'flag-mask': ['4', '0'],
    fibonacci: ['0', '1', '1', '2', '3', '5'],
    'large-integer': ['80000']
};

test('all twelve CrispBASIC lessons compile offline and execute on the Z80 CP/M bench', async t => {
    const route = ackRouteFor('c', device, 'cpm');
    for (const {id, source} of gallery) {
        const name = id.replace(`basic-${device}-${profile}-`, '');
        await t.test(name, async () => {
            assert.ok(expected[name], id);
            const {c, target, standard} = await prepareCompiledBasic({source, device, baseURL});
            assert.deepEqual([target, standard], ['cpm8080', 'C89']);
            const bytes = await compileAck(c, route, {
                loadCompiler: loadAckCompiler, fetcher: () => assert.fail('CrispBASIC CP/M uses the packaged ACK')
            });
            const result = await runCpmProgram({bytes, maxSteps: 8_000_000});
            const output = result.screen.trim().split(/\r?\n/).map(line => line.trim());
            assert.deepEqual([result.terminated, result.exitCode, output], [true, 0, expected[name]]);
        });
    }
});
