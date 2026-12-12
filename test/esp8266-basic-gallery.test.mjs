// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {packageSourceRoot} from './helpers/package-source.mjs';
import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';

const lessons = examplesForCode.filter(example => example.id.startsWith('basic-esp8266-'));
const profile = {machine: 'esp8266', language: 'basic', basicProfile: 'source:esp8266'};

test('NodeMCU has twelve unique compilable BASIC lessons scoped to its own profile', () => {
    assert.equal(lessons.length, 12);
    assert.equal(new Set(lessons.map(lesson => lesson.source)).size, 12);
    for (const lesson of lessons) {
        assert.ok(matchesCodeExampleScope(lesson, profile), lesson.id);
        assert.ok(!matchesCodeExampleScope(lesson, {...profile, basicProfile: 'crispbasic'}), lesson.id);
        assert.ok(compileSource(lesson.source, {target: 'esp8266'}).c.includes('extern void crispbasic_sdk_init(void);'), lesson.id);
    }
});

const endpoint = process.env.BW_TEST_ESP8266_COMPILER;
const expected = {
    banner: ['NODEMCU READY', 'UART0 115200'],
    voltage: ['Sample voltage', '3.125'],
    temperature: ['0 C = 32 F', '10 C = 50 F', '20 C = 68 F'],
    samples: ['Mean 18.5'],
    field: ['ESP', '042', 'A'],
    echo: ['Type a line?', 'Received', 'end-to-end', '10 bytes'],
    countdown: ['3', '2', '1', 'GO'],
    'text-meter': ['##', '####', '######'],
    pulse: ['Pulse complete'],
    alternating: ['Alternation complete'],
    pullup: ['OPEN', 'OPEN', 'CLOSED'],
    elapsed: ['Elapsed ms: 120']
};

test('all twelve BASIC lessons run on the pinned ESP8266 with the expected UART and pin output',
    {skip: endpoint ? false : 'requires the open-runtime ESP8266 compiler endpoint'}, async () => {
        const {createDebugTarget} = await import(pathToFileURL(join(packageSourceRoot('bw-board'), 'index.js')).href);
        for (const {id, source} of lessons) {
            const suffix = id.slice('basic-esp8266-'.length);
            const response = await fetch(endpoint, {method: 'POST', headers: {
                origin: process.env.BW_TEST_EDITOR_ORIGIN || 'http://127.0.0.1:4198',
                // Simulation below can occupy Node past the server's idle socket timeout.
                connection: 'close', 'content-type': 'application/json'
            }, body: JSON.stringify({source, contract: 1}), signal: AbortSignal.timeout(30_000)});
            const result = await response.json();
            assert.ok(response.ok, `${id}: ${result.error}`);
            assert.equal(result.bootFormat, 'esp8266-open-runtime');
            let switchHigh = true;
            const pins = [];
            const board = {
                setPin(name, mode, high) { if (mode === 'pushpull') pins.push([name, high]); },
                readPin(name) { return Number(name === 'GPIO12' && switchHigh); }
            };
            const {adapter} = await createDebugTarget('esp8266', {board, image: result.image});
            let serial = '';
            adapter.onSerial(byte => { serial += String.fromCharCode(byte); });
            adapter.advanceNs(10_000_000);
            if (suffix === 'echo') adapter.sendSerial(Buffer.from('end-to-end\r'));
            adapter.advanceNs(150_000_000);
            switchHigh = false;
            adapter.advanceNs(550_000_000);
            assert.equal(adapter.fault, null, id);
            assert.deepEqual(serial.trim().split(/\r?\n/).map(line => line.trim()), expected[suffix], id);
            if (suffix === 'pulse' || suffix === 'elapsed') {
                assert.deepEqual(pins.filter(([name]) => name === 'GPIO2').map(([, high]) => high), [false, true, false], id);
            }
            if (suffix === 'alternating') for (const name of ['GPIO4', 'GPIO5']) {
                assert.deepEqual(pins.filter(([pin]) => name === pin).map(([, high]) => high),
                    [false, true, false, true, false, true, false], `${id} ${name}`);
            }
        }
    });
