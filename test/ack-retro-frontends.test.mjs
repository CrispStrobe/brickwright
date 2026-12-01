// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {ackActionPrefix, ackInAppRoutes, ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {createCodeDocument, readCodeDocument, serializeCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {runCpmProgram} from '../overlay/scratch-gui/src/lib/bw-debug/cpm-compile.js';
import {runDosProgram} from '../overlay/scratch-gui/src/lib/bw-debug/dos-compile.js';
import {loadAckCompiler} from './helpers/ack-wasm-package.mjs';

const runners = [['cpm', 'z80', runCpmProgram], ['msdos86', 'i8086', runDosProgram]];

for (const language of ['fortran', 'occam']) {
    test(`${language} offers only the qualified offline Code routes`, async () => {
        assert.deepEqual(ackInAppRoutes(language).map(route => route.platform), ['cpm', 'msdos86', 'em22', 'em24', 'em44', 'linux68k']);
        assert.deepEqual(codeLanguageRoutes(language, 'pico'), []);
        assert.equal(ackRouteFor(language, 'z80', 'z80bench'), null);
        const route = ackRouteFor(language, 'z80', 'cpm');
        await assert.rejects(compileAck('source', route, {url: 'https://compiler.example',
            fetcher: () => assert.fail('the app must not send this frontend to a hosted compiler')}), /unavailable/);
    });

    for (const [platform, machine, execute] of runners) {
        test(`${language} gallery examples execute in ${platform} at both optimization levels`, async t => {
            const route = ackRouteFor(language, machine, platform);
            const examples = examplesForCode.filter(example => example.routes?.includes(`ack:${platform}`));
            const stage = examples.filter(example => matchesCodeExampleScope(example, {machine: 'stage', language}));
            const board = examples.filter(example => matchesCodeExampleScope(example, {machine, language}));
            assert.equal(stage.length, 2);
            assert.deepEqual(stage.map(example => example.source), board.map(example => example.source));
            for (const [index, example] of stage.entries()) {
                assert.equal(example.runProfile, `${ackActionPrefix(route, null)}-run`);
                assert.equal(board[index].runProfile, `${ackActionPrefix(route, machine)}-run`);
                for (const optimize of [0, 1]) {
                    await t.test(`${example.id} O${optimize}`, async () => {
                        const source = example.source.trimEnd();
                        const document = createCodeDocument({lang: language, code: source, target: machine});
                        const saved = readCodeDocument(JSON.parse(serializeCodeDocument(document)));
                        assert.equal(saved.code, source);
                        assert.equal(saved.lang, language);
                        const bytes = await compileAck(saved.code, route, {loadCompiler: loadAckCompiler,
                            optimize, fetcher: () => assert.fail('the packaged compiler must run offline')});
                        const result = await execute({bytes, maxSteps: 8_000_000});
                        const expected = example.id.endsWith('-greeting') ? 'HELLO' : '14';
                        assert.deepEqual([result.terminated, result.exitCode, result.screen.trim()], [true, 0, expected]);
                    });
                }
            }
        });
    }
}
