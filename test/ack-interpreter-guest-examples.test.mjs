// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {PDP11_DEVICE, readPdp11Disk, stagePdp11Program} from '../overlay/scratch-gui/src/lib/bw-lang/ack-pdp11.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {ACK_EM_MODELS, executeAckEm} from '../overlay/scratch-gui/static/ack-em22/runtime.mjs';
import createEmInterpreter from '../overlay/scratch-gui/static/ack-em22/stage-em-int.mjs';
import {executeEmvm} from '../overlay/scratch-gui/static/ack-emvm/runtime.mjs';
import {runV7} from '../overlay/scratch-gui/static/pdp11/v7.mjs';
import {loadAckCompiler} from './helpers/ack-wasm-package.mjs';

const classic = ['c', 'pascal', 'modula2', 'ack-basic'];
const expected = new Map([
    ['greeting', 'Hello, Brickwright!'], ['count-up', '1|2|3|4|5'],
    ['count-down', '5|4|3|2|1|Go!'], ['choose-message', 'Level complete'], ['sum', '15'],
    ['squares', '1|4|9|16|25'], ['coordinates', '11|12|13|21|22|23'], ['powers-of-two', '1|2|4|8|16|32'],
    ['swap', '25|14'], ['minutes-and-seconds', '12|34'], ['cube-function', '64'],
    ['retro-console-calculation', '14'], ['retro-console-rectangle', '42'],
    ['retro-console-count-up', '1|2|3|4|5'], ['retro-console-count-down', '5|4|3|2|1|Go!'],
    ['retro-console-branch', 'YES'], ['retro-console-sum', '15'], ['retro-console-squares-table', '1|4|9|16|25'],
    ['retro-console-coordinates', '11|12|13|21|22|23'], ['retro-console-powers', '1|2|4|8|16|32'],
    ['retro-console-swap', '25|14'], ['retro-console-minutes', '12|34']
]);

const staticAssets = new URL('../overlay/scratch-gui/static/', import.meta.url);
const emBinary = await readFile(new URL('ack-em22/stage-em-int.wasm', staticAssets));
const emvm = await WebAssembly.compile(await readFile(new URL('ack-emvm/emvm.wasm', staticAssets)));
const diskPath = process.env.BW_PDP11_V7_DISK;
const disk = diskPath ? await readPdp11Disk(new Blob([await readFile(diskPath)])) : null;

const run = async (platform, image) => {
    if (platform === 'pdpv7') {
        const {exitCode, stdout} = await runV7(stagePdp11Program(disk, image), 'bwrun');
        return {status: exitCode, stdout};
    }
    const chunks = [];
    const collect = chunk => chunks.push(chunk);
    const status = platform === 'emvm' ? await executeEmvm(emvm, image, collect) :
        await executeAckEm(createEmInterpreter, emBinary, image, platform, collect);
    return {status, stdout: Buffer.concat(chunks).toString()};
};

for (const platform of [...Object.keys(ACK_EM_MODELS), 'emvm', 'pdpv7']) {
    const machine = platform === 'pdpv7' ? PDP11_DEVICE : 'stage';
    const languages = platform === 'emvm' || platform === 'pdpv7' ? classic :
        [...classic, 'fortran', 'occam', ...(platform === 'em22' ? [] : ['algol68'])];
    for (const language of languages) {
        test(`${platform} ${language} gallery listings run to completion with expected output`, {
            skip: platform === 'pdpv7' && !disk && 'Set BW_PDP11_V7_DISK to the original unix_v7_rl.dsk'
        }, async t => {
            const route = ackRouteFor(language, machine === 'stage' ? null : machine, platform);
            const profile = machine === 'stage' ? `bw-ack-in-app-${platform}-run` : 'bw-ack-run';
            const prefix = machine === 'stage' ? `${language}-ack-in-app-check-${platform}-` : `${language}-ack-`;
            const examples = examplesForCode.filter(example => example.routes?.includes(`ack:${platform}`) &&
                matchesCodeExampleScope(example, {machine, language}));
            assert.equal(examples.length, 12);
            assert.equal(new Set(examples.map(example => example.title.en)).size, 12);
            assert.ok(examples.every(example => example.runProfile === profile && example.id.startsWith(prefix)));
            for (const example of examples) {
                const key = example.id.slice(prefix.length);
                // The backend smoke tests already run the original platform-specific listing at -O0 and -O1.
                if (key === 'console' || key === 'check-v7-console') continue;
                await t.test(key, async () => {
                    const oracle = expected.get(key);
                    assert.ok(oracle, example.id);
                    const bytes = await compileAck(example.source, route, {loadCompiler: loadAckCompiler,
                        fetcher: () => assert.fail('expected packaged ACK')});
                    const result = await run(platform, bytes);
                    const lines = result.stdout.trim().split(/\r?\n/).map(line => line.trim());
                    if (language === 'algol68') {
                        assert.equal(lines.shift(), 'STARTING ...');
                        assert.equal(lines.pop(), '... AND YET ANOTHER ALGOL68 PROGRAM RUNS TO COMPLETION');
                        assert.equal(lines.pop(), '');
                    }
                    const visible = lines.join('|');
                    assert.deepEqual([result.status, visible], [0, oracle]);
                });
            }
        });
    }
}
