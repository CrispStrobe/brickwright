// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {join} from 'node:path';
import test from 'node:test';
import {pathToFileURL} from 'node:url';
import {ackMachineConfig, ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {loadAckCompiler} from './helpers/ack-wasm-package.mjs';
import {packageSourceRoot} from './helpers/package-source.mjs';

const {createZ80Adapter} = await import(pathToFileURL(join(packageSourceRoot('bw-board'), 'z80-adapter.js')).href);
const expected = new Map([
    ['greeting', 'Hello, Brickwright!'], ['rectangle-area', '42'],
    ['count-up', '1|2|3|4|5'], ['count-down', '5|4|3|2|1|Go!'], ['choose-message', 'Level complete'],
    ['sum', '15'], ['squares', '1|4|9|16|25'], ['coordinates', '11|12|13|21|22|23'],
    ['powers-of-two', '1|2|4|8|16|32'], ['swap', '25|14'], ['minutes-and-seconds', '12|34'], ['cube-function', '64']
]);

for (const language of ['c', 'pascal', 'modula2', 'ack-basic']) {
    test(`ACK ${language} Z80 ROM examples match in app and on the Z80 bench`, async t => {
        const route = ackRouteFor(language, 'z80', 'z80bench');
        assert.ok(route);
        const scope = machine => examplesForCode.filter(example => example.routes?.includes('ack:z80bench') &&
            matchesCodeExampleScope(example, {machine, language}));
        const stage = scope('stage');
        const board = scope('z80');
        assert.equal(board.length, 12);
        assert.deepEqual(stage.map(example => example.source), board.map(example => example.source));
        assert.ok(stage.every(example => example.runProfile === 'bw-ack-in-app-z80bench-run'));
        assert.ok(board.every(example => example.runProfile === 'bw-ack-z80bench-run'));
        if (language === 'c') return; // Existing z80-c-examples test executes these same bytes on the latch.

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
                for (let step = 0; step < 100; step++) adapter.advanceNs(10_000_000);
                const prefix = `${language}-ack-z80-z80bench-`;
                assert.ok(example.id.startsWith(prefix), example.id);
                const oracle = expected.get(example.id.slice(prefix.length));
                assert.ok(oracle, example.id);
                const actual = Buffer.from(output).toString('latin1').trim().split(/\r?\n/).map(line => line.trim()).join('|');
                assert.equal(actual, oracle);
            });
        }
    });
}
