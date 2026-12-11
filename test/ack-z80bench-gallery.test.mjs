// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {join} from 'node:path';
import test from 'node:test';
import {pathToFileURL} from 'node:url';
import {ackInAppRoutes, ackMachineConfig, ackRouteAvailable, ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {examplesForCode, matchesCodeExampleScope, galleryExamplesForCode} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {ackWasmManifest, loadAckCompiler} from './helpers/ack-wasm-package.mjs';
import {packageSourceRoot} from './helpers/package-source.mjs';

const {createZ80Adapter} = await import(pathToFileURL(join(packageSourceRoot('bw-board'), 'z80-adapter.js')).href);
const expected = new Map([
    ['greeting', 'Hello, Brickwright!'], ['rectangle-area', '42'],
    ['count-up', '1|2|3|4|5'], ['count-down', '5|4|3|2|1|Go!'], ['choose-message', 'Level complete'],
    ['sum', '15'], ['squares', '1|4|9|16|25'], ['coordinates', '11|12|13|21|22|23'],
    ['powers-of-two', '1|2|4|8|16|32'], ['swap', '25|14'], ['minutes-and-seconds', '12|34'], ['cube-function', '64']
]);

test('native Z80 availability agrees with the package for each supported frontend', () => {
    const nativeLanguages = ackWasmManifest.capabilities.targetDetails?.z80native?.languages ?? [];
    for (const language of ['c', 'pascal', 'modula2']) {
        const available = nativeLanguages.includes(language);
        assert.equal(ackRouteAvailable(language, 'z80', 'z80native'), available,
            `${language}: stage the package to qualify Code profiles and gallery routes for new targets`);
        assert.equal(ackInAppRoutes(language).some(route => route.platform === 'z80native'), available, language);
        assert.equal(ackRouteAvailable(language, 'i8086', 'z80native'), false, language);
    }
    for (const language of ['ack-basic', 'fortran', 'occam']) {
        assert.equal(ackRouteAvailable(language, 'z80', 'z80native'), false, language);
        assert.equal(ackInAppRoutes(language).some(route => route.platform === 'z80native'), false, language);
    }
});

for (const [platform, languages] of Object.entries({z80bench: ['c', 'pascal', 'modula2', 'ack-basic'],
    z80native: ['c', 'pascal', 'modula2']})) {
    for (const language of languages) {
        test(`ACK ${language} ${platform} examples match in app and on the Z80 bench`, async t => {
            const route = ackRouteFor(language, 'z80', platform);
            assert.ok(route);
            const scope = machine => galleryExamplesForCode.filter(example => example.routes?.includes(`ack:${platform}`) &&
                matchesCodeExampleScope(example, {machine, language}));
            const stage = scope('stage');
            const board = scope('z80');
            if (!ackRouteAvailable(language, 'z80', platform)) {
                assert.equal(ackInAppRoutes(language).some(candidate => candidate.platform === platform), false);
                assert.deepEqual(board, []);
                assert.deepEqual(stage, []);
                return;
            }
            assert.equal(board.length, 12);
            assert.deepEqual(stage.map(example => example.source), board.map(example => example.source));
            assert.ok(stage.every(example => example.runProfile === `bw-ack-in-app-${platform}-run`));
            assert.ok(board.every(example => example.runProfile === `bw-ack-${platform}-run`));
            if (language === 'c' && platform === 'z80bench') return; // Existing z80-c-examples test executes these same bytes on the latch.

            for (const example of board) {
                await t.test(example.id, async () => {
                    const program = await compileAck(example.source, route, {loadCompiler: loadAckCompiler,
                        fetcher: () => assert.fail('ACK Z80 examples compile offline')});
                    const adapter = createZ80Adapter({config: ackMachineConfig(route).machineConfig, rom: program});
                    const latch = adapter.machine.chips.latch1;
                    const write = latch.write.bind(latch);
                    const output = [];
                    latch.write = (register, byte) => {
                        output.push(byte);
                        write(register, byte);
                    };
                    const {machine} = adapter;
                    while (!machine.cpu.halted && machine.cycles < 10_000_000) machine.step();
                    assert.ok(machine.cpu.halted, `${example.id} did not reach HALT`);
                    const prefix = `${language}-ack-z80-${platform}-`;
                    assert.ok(example.id.startsWith(prefix), example.id);
                    const oracle = expected.get(example.id.slice(prefix.length));
                    assert.ok(oracle, example.id);
                    const actual = Buffer.from(output).toString('latin1').trim().split(/\r?\n/).map(line => line.trim()).join('|');
                    assert.equal(actual, oracle);
                });
            }
        });
    }
}
