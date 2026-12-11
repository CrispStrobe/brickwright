// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {ackActionPrefix, ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {examplesForCode, matchesCodeExampleScope, galleryExamplesForCode} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {runCpmProgram} from '../overlay/scratch-gui/src/lib/bw-debug/cpm-compile.js';
import {runDosProgram} from '../overlay/scratch-gui/src/lib/bw-debug/dos-compile.js';
import {loadAckCompiler} from './helpers/ack-wasm-package.mjs';

const expected = new Map([
    ['greeting', ['Hello, Brickwright!']],
    ['rectangle-area', ['42']],
    ['count-up', ['1', '2', '3', '4', '5']],
    ['count-down', ['5', '4', '3', '2', '1', 'Go!']],
    ['choose-message', ['Level complete']],
    ['sum', ['15']],
    ['squares', ['1', '4', '9', '16', '25']],
    ['coordinates', ['11', '12', '13', '21', '22', '23']],
    ['powers-of-two', ['1', '2', '4', '8', '16', '32']],
    ['swap', ['25', '14']],
    ['minutes-and-seconds', ['12', '34']],
    ['cube-function', ['64']]
]);

for (const language of ['c', 'pascal', 'modula2', 'ack-basic']) {
    for (const [platform, machine, run] of [['cpm', 'z80', runCpmProgram], ['msdos86', 'i8086', runDosProgram]]) {
        test(`ACK ${language} offers twelve equivalent examples in app and on the ${platform} bench`, async t => {
            const route = ackRouteFor(language, machine, platform);
            assert.ok(route);
            const profileFor = device => `${ackActionPrefix(route, device)}-run`;
            const stage = galleryExamplesForCode.filter(example => example.runProfile === profileFor(null) &&
                matchesCodeExampleScope(example, {machine: 'stage', language}));
            const board = galleryExamplesForCode.filter(example => example.runProfile === profileFor(machine) &&
                matchesCodeExampleScope(example, {machine, language}));
            assert.equal(stage.length, 12);
            assert.equal(board.length, 12);
            assert.equal(new Set(stage.map(example => example.title.en)).size, 12);
            assert.deepEqual(board.map(example => example.source), stage.map(example => example.source));
            // The profile-picker tests already execute all twelve CP/M C listings.
            if (language === 'c' && platform === 'cpm') return;
            for (const example of stage) {
                await t.test(example.id, async () => {
                    const prefix = `${language}-ack-in-app-${platform}-`;
                    assert.ok(example.id.startsWith(prefix), example.id);
                    const lines = expected.get(example.id.slice(prefix.length));
                    assert.ok(lines, example.id);
                    const bytes = await compileAck(example.source, route,
                        {loadCompiler: loadAckCompiler, fetcher: () => assert.fail('expected packaged ACK')});
                    const result = await run({bytes, maxSteps: 8_000_000});
                    const visible = result.screen.trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean);
                    assert.deepEqual([result.terminated, result.exitCode, visible], [true, 0, lines]);
                });
            }
        });
    }
}
