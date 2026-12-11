// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import {Worker} from 'node:worker_threads';
import {examplesForCode, groupCodeExamples, matchesCodeExampleScope}
    from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {codeLanguageRoutes, codeProfileMachines} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {createPythonWorkerSource, JAVASCRIPT_WORKER_SOURCE}
    from '../overlay/scratch-gui/src/lib/code-execution-workers.js';
import {buildPseudocode8086} from '../overlay/scratch-gui/src/lib/bw-asm/pseudocode-8086.js';
import {runDosProgram} from '../overlay/scratch-gui/src/lib/bw-debug/dos-compile.js';
import SB3Creator from '../overlay/scratch-gui/src/lib/sb3-creator.js';

const expectedNumericOutput = {
    'rectangle-area': '42',
    'count-up': '1 2 3 4 5',
    sum: '15',
    squares: '1 4 9 16 25',
    coordinates: '11 12 13 21 22 23',
    'powers-of-two': '1 2 4 8 16 32',
    swap: '25 14',
    'even-numbers': '2 4 6 8 10',
    'running-total': '1 3 6 10 15'
};
const normalize = output => output.trim().replace(/\s+/g, ' ');
const machineExamples = (machine, language) =>
    examplesForCode.filter(example => matchesCodeExampleScope(example, {machine, language}));

async function runWorker (source, code) {
    const worker = new Worker(`const {parentPort} = require('node:worker_threads');
        globalThis.self = globalThis;
        globalThis.postMessage = value => parentPort.postMessage(value);
        ${source}
        parentPort.on('message', data => self.onmessage({data}));`, {eval: true, execArgv: []});
    try {
        return await new Promise((resolve, reject) => {
            let output = '';
            const timeout = setTimeout(() => reject(new Error('Example execution timed out')), 5000);
            worker.once('error', error => {
                clearTimeout(timeout);
                reject(error);
            });
            worker.on('message', message => {
                if (message.type === 'out') output += message.text;
                else {
                    clearTimeout(timeout);
                    if (message.type === 'done') resolve(output);
                    else reject(new Error(message.text || message.type));
                }
            });
            worker.postMessage({type: 'run', runId: 'console-example', code, maxOutputChars: 65536});
        });
    } finally {
        await worker.terminate();
    }
}

for (const language of ['python', 'javascript']) {
    test(`all twelve ${language} lessons execute in the host console used by the selected machine`, async () => {
        const runtime = language === 'javascript' ? JAVASCRIPT_WORKER_SOURCE : (() => {
            const requireGui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
            const readRuntime = path => readFileSync(requireGui.resolve(`skulpt/dist/${path}`), 'utf8');
            return createPythonWorkerSource({core: readRuntime('skulpt.min.js'), stdlib: readRuntime('skulpt-stdlib.js')});
        })();
        const crcExample = language === 'javascript' ?
            'console.log(crispLib.crc16([0, 128, 255]));' :
            'from crisplib import crc16\nprint(crc16([0, 128, 255]))';
        assert.equal(normalize(await runWorker(runtime, crcExample)), '51700');
        const crc8Example = language === 'javascript' ?
            'const update = crispLib.crc8Update; console.log(Array.from("123456789", c => c.charCodeAt(0)).reduce(update, 0), update(256, 0));' :
            'from crisplib import crc8_update\ns = 0\nfor octet in "123456789":\n    s = crc8_update(s, ord(octet))\nprint(s, crc8_update(256, 0))';
        assert.equal(normalize(await runWorker(runtime, crc8Example)), '244 -1');
        const searchExample = language === 'javascript' ?
            'const r = crispLib.lowerBoundI16([-9, -2, -2, 7], -2); console.log(r.position, +r.found);' :
            'from crisplib import lower_bound_i16\np, hit = lower_bound_i16([-9, -2, -2, 7], -2)\nprint(p, int(hit))';
        assert.equal(normalize(await runWorker(runtime, searchExample)), '1 1');
        const sortExample = language === 'javascript' ?
            'const a = [50, 6, -2, 3, -50]; crispLib.sortI16(a, 1, 4); console.log(a.join(" "));' :
            'from crisplib import sort_i16\na = [50, 6, -2, 3, -50]\nsort_i16(a, 1, 4)\nprint(*a)';
        assert.equal(normalize(await runWorker(runtime, sortExample)), '50 -2 3 6 -50');
        const prngExample = language === 'javascript' ?
            'const next = crispLib.prngNext; console.log(next(1), next(next(1)), next(4294967297));' :
            'from crisplib import prng_next\nprint(prng_next(1), prng_next(prng_next(1)), prng_next(4294967297))';
        assert.equal(normalize(await runWorker(runtime, prngExample)), '171 29241 0');
        const hexExample = language === 'javascript' ?
            'const out = new Uint8Array(3); console.log(crispLib.hexDecodeInto("00Ff", out), out.join(" "));' :
            'from crisplib import hex_decode_into\nout = [0, 0, 0]\nprint(hex_decode_into("00Ff", out), *out)';
        assert.equal(normalize(await runWorker(runtime, hexExample)), '2 0 255 0');
        const jsonExample = language === 'javascript' ?
            `console.log(crispLib.jsonTokens('{"a":[1,true]}', 5), crispLib.jsonTokens("[]", 0), crispLib.jsonTokenField('["Ada"]', 1, 1));` :
            `from crisplib import json_tokens, json_token_field\nprint(json_tokens('{"a":[1,true]}', 5), json_tokens("[]", 0), json_token_field('["Ada"]', 1, 1))`;
        assert.equal(normalize(await runWorker(runtime, jsonExample)), '5 -3 2');
        const iniExample = language === 'javascript' ?
            'console.log(crispLib.iniLookup("name=Ada", "", "name", 3), crispLib.iniLookup("name=Ada", "", "name", 2));' :
            'from crisplib import ini_lookup\nprint(ini_lookup("name=Ada", "", "name", 3), ini_lookup("name=Ada", "", "name", 2))';
        assert.equal(normalize(await runWorker(runtime, iniExample)), 'Ada -3');
        const q8Example = language === 'javascript' ?
            'const mul = crispLib.q8MulSat; console.log(mul(384, -128), mul(-1, 128), mul(-32768, -256));' :
            'from crisplib import q8_mul_sat as mul\nprint(mul(384, -128), mul(-1, 128), mul(-32768, -256))';
        assert.equal(normalize(await runWorker(runtime, q8Example)), '-192 -1 32767');
        const base64Example = language === 'javascript' ?
            'const out = new Uint8Array(3); console.log(crispLib.base64DecodeInto("AID/", out), crispLib.crc16(out));' :
            'from crisplib import base64_decode_into, crc16\nout = [0] * 3\nprint(base64_decode_into("AID/", out), crc16(out))';
        assert.equal(normalize(await runWorker(runtime, base64Example)), '3 51700');
        const base64EncodeExample = language === 'javascript' ?
            'const text = crispLib.base64Encode(Uint8Array.of(0, 255)); const out = new Uint8Array(2); console.log(text, crispLib.base64DecodeInto(text, out), out[1]);' :
            'from crisplib import base64_encode, base64_decode_into\ntext = base64_encode([0, 255])\nout = [0, 0]\nprint(text, base64_decode_into(text, out), out[1])';
        assert.equal(normalize(await runWorker(runtime, base64EncodeExample)), 'AP8= 2 255');
        const calendarExample = language === 'javascript' ?
            'console.log(crispLib.daysInMonth(1900, 2), crispLib.daysInMonth(2000, 2), crispLib.daysInMonth(2000, 13));' :
            'from crisplib import days_in_month\nprint(days_in_month(1900, 2), days_in_month(2000, 2), days_in_month(2000, 13))';
        assert.equal(normalize(await runWorker(runtime, calendarExample)), '28 29 0');
        const dateExample = language === 'javascript' ?
            'const valid = crispLib.dateValid; console.log(valid(1900, 2, 29), valid(2000, 2, 29), valid(2000, 2, 30));' :
            'from crisplib import date_valid as valid\nprint(valid(1900, 2, 29), valid(2000, 2, 29), valid(2000, 2, 30))';
        assert.equal(normalize(await runWorker(runtime, dateExample)), '0 1 0');
        const isqrtExample = language === 'javascript' ?
            'const root = crispLib.isqrt; console.log(root(-1), root(0), root(1), root(32760), root(32761), root(32767), root(32768), root(4294967297), root(-4294967296));' :
            'from crisplib import isqrt as root\nprint(root(-1), root(0), root(1), root(32760), root(32761), root(32767), root(32768), root(4294967297), root(-4294967296))';
        assert.equal(normalize(await runWorker(runtime, isqrtExample)), '-1 0 1 180 181 181 -1 -1 -1');
        const gcdExample = language === 'javascript' ?
            'console.log(crispLib.gcd(84, 30), crispLib.gcd(0, 0), crispLib.gcd(4294967297, 1));' :
            'from crisplib import gcd\nprint(gcd(84, 30), gcd(0, 0), gcd(4294967297, 1))';
        assert.equal(normalize(await runWorker(runtime, gcdExample)), '6 0 -1');
        const hexEncodeExample = language === 'javascript' ?
            'console.log(crispLib.hexEncode(Uint8Array.of(0, 128, 255)));' :
            'from crisplib import hex_encode\nprint(hex_encode(bytes([0, 128, 255])))';
        assert.equal(normalize(await runWorker(runtime, hexEncodeExample)), '0080ff');
        const popcountExample = language === 'javascript' ?
            'const crc = crispLib.crc16([49,50,51,52,53,54,55,56,57]);' +
            'console.log(crispLib.popcount16(crc >> 8, crc & 255), crispLib.popcount16(256, 0));' :
            'from crisplib import crc16, popcount16\ncrc = crc16(b"123456789")\n' +
            'print(popcount16(crc >> 8, crc & 255), popcount16(256, 0))';
        assert.equal(normalize(await runWorker(runtime, popcountExample)), '7 -1');
        const ceilDivExample = language === 'javascript' ?
            'const blocks = crispLib.ceilDiv(32767, 128); console.log(blocks, crispLib.ceilDiv(blocks, 16));' :
            'from crisplib import ceil_div\nblocks = ceil_div(32767, 128)\nprint(blocks, ceil_div(blocks, 16))';
        assert.equal(normalize(await runWorker(runtime, ceilDivExample)), '256 16');
        const bcdClock = language === 'javascript' ?
            'console.log(crispLib.bcdDecode(0x23) * 60 + crispLib.bcdDecode(0x59), crispLib.bcdDecode(0x1a));' :
            'from crisplib import bcd_decode\nprint(bcd_decode(0x23) * 60 + bcd_decode(0x59), bcd_decode(0x1a))';
        assert.equal(normalize(await runWorker(runtime, bcdClock)), '1439 -1');
        const stage = machineExamples('stage', language);
        assert.equal(stage.length, 12);
        for (const {id, source} of stage) {
            const name = id.replace(new RegExp(`^${language}-(stage-)?`), '');
            const expected = {...expectedNumericOutput, greeting: 'Hello, Brickwright!',
                'count-down': '5 4 3 2 1 Go!', 'choose-message': 'Level complete'};
            assert.equal(normalize(await runWorker(runtime, source)), expected[name], id);
        }
        for (const {id: machine} of codeProfileMachines) {
            if (!machine || !codeLanguageRoutes(language, machine).some(route => route.kind === 'browser')) continue;
            const host = machineExamples(machine, language).filter(example => example.id.endsWith('-host'));
            assert.equal(groupCodeExamples(host, example => example.title.en).length, 12, machine);
            assert.deepEqual(host.map(example => example.source), stage.map(example => example.source), machine);
        }
    });
}

test('all twelve i8086 pseudocode examples produce their outputs in the DOS 8086 bench', async () => {
    const examples = machineExamples('i8086', 'pseudocode');
    assert.equal(examples.length, 12);
    const expected = {...expectedNumericOutput, greeting: 'Hello, Brickwright!',
        'count-down': '5 4 3 2 1 Go!', 'choose-message': 'Level complete'};
    for (const {id, source} of examples) {
        const creator = new SB3Creator();
        creator.parse(source);
        const artifact = await buildPseudocode8086({project: creator.project, source},
            {hostedFetch: () => assert.fail('Expected the local pseudocode assembler')});
        const result = await runDosProgram({bytes: artifact.bytes, format: artifact.format, maxSteps: 100_000});
        assert.ok(result.terminated, id);
        assert.equal(result.exitCode, 0, id);
        assert.equal(normalize(result.screen), expected[id.replace(/^pseudocode-i8086-/, '')], id);
    }
});
