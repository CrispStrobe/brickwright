// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {PDP11_DEVICE, PDP11_IMAGE_SHA256, downloadPdp11Disk, readPdp11Disk, runAckPdp11}
    from '../overlay/scratch-gui/src/lib/bw-lang/ack-pdp11.js';
import {sha256Hex} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import examples from '../overlay/scratch-gui/src/lib/code-example-ack-pdp11.js';
import {createCompiler} from '../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs';
import {Pdp11NodeWorker} from './lib/pdp11-node-worker.mjs';

const expected = new Map([
    ['check-v7-console', ['UNIX V7 42']],
    ['greeting', ['Hello, Brickwright!']],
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
const languages = new Set(['c', 'pascal', 'modula2', 'ack-basic']);
const [source, ...filters] = process.argv.slice(2);
assert.ok(source && filters.every(filter => languages.has(filter) || examples.some(example => example.id === filter)),
    'Usage: node scripts/verify-pdp11-gallery.mjs --hosted|unix_v7_rl.dsk [c|pascal|modula2|ack-basic|example-id] …');
const selected = examples.filter(example => !filters.length || filters.includes(example.id) || filters.includes(example.language));
const expectedIds = new Set([...languages].flatMap(language =>
    [...expected.keys()].map(lesson => `${language}-ack-${lesson}`)));
assert.deepEqual(new Set(examples.map(({id}) => id)), expectedIds, 'The gallery must cover every expected lesson.');
assert.equal(examples.length, expectedIds.size, 'Gallery IDs must be unique.');
const disk = source === '--hosted' ? await downloadPdp11Disk(AbortSignal.timeout(60000)) :
    await readPdp11Disk(new Blob([await readFile(source)]));

async function runGuest (binary) {
    // The compiler must keep using its own Node worker transport.
    globalThis.document = {baseURI: new URL('../overlay/scratch-gui/', import.meta.url).href};
    globalThis.Worker = Pdp11NodeWorker;
    try {
        return await runAckPdp11(disk, binary, {timeoutMs: 45000});
    } finally {
        delete globalThis.Worker;
        delete globalThis.document;
    }
}

const loadCompiler = async () => ({createCompiler: () => createCompiler({timeoutMs: 120000})});
let passed = 0;
for (const example of selected) {
    try {
        const lesson = example.id.slice(`${example.language}-ack-`.length);
        const lines = expected.get(lesson);
        assert.ok(lines, `Missing expected output for ${example.id}.`);
        const route = ackRouteFor(example.language, PDP11_DEVICE, 'pdpv7');
        const binary = await compileAck(example.source, route, {loadCompiler});
        const result = await runGuest(binary);
        assert.equal(result.exitCode, 0, result.stdout);
        assert.deepEqual(result.stdout.trim().split('\n').map(line => line.trim()), lines);
        console.log(`PASS ${example.id}`);
        passed++;
    } catch (error) {
        console.error(`FAIL ${example.id}: ${error.stack || error.message}`);
        process.exitCode = 1;
    }
}
assert.equal(await sha256Hex(disk), PDP11_IMAGE_SHA256, 'The source RL02 disk must remain byte-identical.');
console.log(`${passed}/${selected.length} UNIX V7 gallery examples passed.`);
