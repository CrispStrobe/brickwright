// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import examples from '../overlay/scratch-gui/src/lib/code-example-ack.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {createCompiler} from '../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs';
import {executeEm22, validateEm22Image} from '../overlay/scratch-gui/static/ack-em22/runtime.mjs';

const directory = new URL('../overlay/scratch-gui/static/ack-em22/', import.meta.url);
const {default: createModule} = await import(new URL('stage-em-int.mjs', directory));
const binary = await readFile(new URL('stage-em-int.wasm', directory));
const loadCompiler = async () => ({createCompiler: () => createCompiler({timeoutMs: 120000})});
const compile = (lang, source, optimize = 1) => {
    const route = ackRouteFor(lang, null, 'em22');
    return compileAck(source, route, {loadCompiler, optimize});
};
const run = async image => {
    const chunks = [];
    const status = await executeEm22(createModule, binary, image, chunk => chunks.push(chunk));
    return {status, output: Buffer.concat(chunks).toString()};
};

test('accepts only a linked EM22 image with the qualified word and pointer widths', async () => {
    const image = await compile('c', 'int main(void) { return 0; }');
    assert.doesNotThrow(() => validateEm22Image(image));
    assert.throws(() => validateEm22Image(image.subarray(0, 20)), /size/);
    const wrongModel = Uint8Array.from(image);
    wrongModel[10] = 4;
    assert.throws(() => validateEm22Image(wrongModel), /2\/2/);
    const unresolved = Uint8Array.from(image);
    unresolved[4] = 1;
    assert.throws(() => validateEm22Image(unresolved), /linked/);
});

const floats = `#include <math.h>
#include <stdio.h>
static volatile double value = 1.5;
static volatile double infinity = INFINITY;
static volatile double quiet = NAN;
int main(void) {
    const volatile unsigned char *inf = (const volatile unsigned char *)&infinity;
    const volatile unsigned char *nan = (const volatile unsigned char *)&quiet;
    if (inf[7] != 0x7f || inf[6] != 0xf0 || (nan[6] & 0xf8) != 0xf8) return 7;
    if (value * 2.0 + 0.125 != 3.125) return 8;
    puts("EM22 42");
    return 0;
}`;
for (const language of ['c', 'pascal', 'modula2', 'ack-basic']) {
    test(`runs the ACK ${language} example at both optimization levels`, async () => {
        assert.equal(codeLanguageRoutes(language, null).filter(route => route.id === 'ack:em22').length, 1);
        assert.equal(codeLanguageRoutes(language, 'pdp11-v7').filter(route => route.id === 'ack:em22').length, 0);
        const matching = examples.filter(example => example.language === language && example.routes.includes('ack:em22'));
        assert.equal(matching.length, 1);
        for (const optimize of [0, 1]) {
            assert.deepEqual(await run(await compile(language, matching[0].source, optimize)),
                {status: 0, output: 'EM22 42\n'});
        }
    });
}

test('loads infinity and quiet NaN initializers and executes finite arithmetic', async () => {
    for (const optimize of [0, 1]) {
        assert.deepEqual(await run(await compile('c', floats, optimize)), {status: 0, output: 'EM22 42\n'});
    }
});

test('rejects filesystem calls and unordered comparison with precise diagnostics', async () => {
    const file = await run(await compile('c', `#include <stdio.h>
int main(void) { return fopen("notes.txt", "r") ? 0 : 7; }`));
    assert.equal(file.status, 1);
    assert.match(file.output, /does not support monitor call 5/);
    const unordered = await run(await compile('c', `#include <math.h>
static volatile double value = NAN;
int main(void) { return value == 0.0; }`));
    assert.equal(unordered.status, 1);
    assert.match(unordered.output, /does not support unordered floating-point comparison/);
});

test('bounds console output and initializes fresh interpreter state for the next run', async () => {
    const noisy = await compile('c', `#include <stdio.h>
int main(void) {
    unsigned i;
    for (i = 0; i < 2048; ++i) puts("123456789012345678901234567890123456789012345678901234567890123");
    return 0;
}`, 0);
    let outputBytes = 0;
    await assert.rejects(executeEm22(createModule, binary, noisy, chunk => { outputBytes += chunk.length; }),
        /output limit/);
    assert.equal(outputBytes, 64 * 1024);
    assert.deepEqual(await run(await compile('c', 'int main(void) { return 17; }')), {status: 17, output: ''});
});
