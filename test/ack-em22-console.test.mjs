// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {ackRouteAvailable, ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {createCodeDocument, readCodeDocument, serializeCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {createCompiler} from '../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs';
import {ACK_EM_MODELS, executeAckEm, executeEm22, validateAckEmImage, validateEm22Image} from '../overlay/scratch-gui/static/ack-em22/runtime.mjs';

const directory = new URL('../overlay/scratch-gui/static/ack-em22/', import.meta.url);
const {default: createModule} = await import(new URL('stage-em-int.mjs', directory));
const binary = await readFile(new URL('stage-em-int.wasm', directory));
const loadCompiler = async () => ({createCompiler: () => createCompiler({timeoutMs: 120000})});
const compile = (lang, source, optimize = 1, platform = 'em22') => {
    const route = ackRouteFor(lang, null, platform);
    return compileAck(source, route, {loadCompiler, optimize});
};
const run = async (image, platform = 'em22') => {
    const chunks = [];
    const status = await executeAckEm(createModule, binary, image, platform, chunk => chunks.push(chunk));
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

test('validates each EM model separately', () => {
    for (const [platform, {word, pointer}] of Object.entries(ACK_EM_MODELS)) {
        const image = new Uint8Array(16 + 8 * pointer);
        image.set([0xad, 0x0e, 0, 0, 0, 0, 3, 0, word, 0, pointer, 0]);
        assert.doesNotThrow(() => validateAckEmImage(image, platform));
        for (const other of Object.keys(ACK_EM_MODELS).filter(key => key !== platform)) {
            assert.throws(() => validateAckEmImage(image, other), /data model|size/);
        }
    }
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
for (const platform of Object.keys(ACK_EM_MODELS)) {
    for (const language of ['c', 'pascal', 'modula2', 'ack-basic', 'fortran', 'occam',
        ...(platform === 'em22' ? [] : ['algol68'])]) {
        test(`runs the ACK ${language} example on ${platform} at both optimization levels`, async () => {
            assert.ok(ackRouteAvailable(language, null, platform));
            assert.equal(codeLanguageRoutes(language, null).filter(route => route.id === `ack:${platform}`).length, 1);
            assert.equal(codeLanguageRoutes(language, 'pdp11-v7').filter(route => route.id === `ack:${platform}`).length, 0);
            const matching = examplesForCode.filter(example => matchesCodeExampleScope(example, {machine: 'stage', language}) &&
                example.routes?.includes(`ack:${platform}`) && !example.pascalProvider);
            // The twelve generated lessons; provider lessons (the CrispLib CRC-16) are counted elsewhere.
            assert.equal(matching.length, 12);
            assert.ok(matching.every(example => example.runProfile === `bw-ack-in-app-${platform}-run`));
            const document = createCodeDocument({lang: language, code: matching[0].source});
            const saved = readCodeDocument(JSON.parse(serializeCodeDocument(document)));
            assert.equal(saved.lang, language);
            assert.equal(saved.code, matching[0].source);
            for (const optimize of [0, 1]) {
                const artifact = await compile(saved.lang, saved.code, optimize, platform);
                const output = `${platform.toUpperCase()} 42\n`;
                assert.deepEqual(await run(artifact, platform), {status: 0, output: language === 'algol68' ?
                    `STARTING ...\n${output}\n ... AND YET ANOTHER ALGOL68 PROGRAM RUNS TO COMPLETION\n` : output});
            }
        });
    }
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
    assert.match(file.output, /does not support monitor call 63/);
    const unordered = await run(await compile('c', `#include <math.h>
static volatile double value = NAN;
int main(void) { return value == 0.0; }`));
    assert.equal(unordered.status, 1);
    assert.match(unordered.output, /does not support unordered floating-point comparison/);
});

test('standard console streams report seek errors without exposing other descriptors', async () => {
    const source = `#include <errno.h>
#include <stdio.h>
#include <unistd.h>
int main(void) {
    if (lseek(1, 0, SEEK_CUR) != -1 || errno != ESPIPE) return 7;
    if (lseek(3, 0, SEEK_CUR) != -1 || errno != EBADF) return 8;
    puts("console is a stream");
    return 0;
}`;
    assert.deepEqual(await run(await compile('c', source)), {status: 0, output: 'console is a stream\n'});
});

test('new ACK frontends are restricted to the qualified console profiles', () => {
    for (const language of ['fortran', 'occam', 'algol68']) {
        const wanted = language === 'algol68' ? ['ack:em24', 'ack:em44', 'ack:linux68k'] :
            // Fortran and Occam are also qualified on the FreeDOS 386 bench (0d1160006, 5c9396578;
            // docs/ACK-EXECUTION-QUALIFICATION.md), offered after the others.
            ['ack:cpm', 'ack:msdos86', 'ack:em22', 'ack:em24', 'ack:em44', 'ack:linux68k', 'ack:msdos386'];
        assert.deepEqual(codeLanguageRoutes(language, null).map(route => route.id), wanted);
        for (const device of ['pdp11-v7', 'pico']) {
            assert.deepEqual(codeLanguageRoutes(language, device), []);
        }
        assert.deepEqual(codeLanguageRoutes(language, 'z80').map(route => route.id),
            language === 'algol68' ? [] : ['ack:cpm']);
        assert.deepEqual(codeLanguageRoutes(language, 'i8086').map(route => route.id),
            language === 'algol68' ? [] : ['ack:msdos86']);
    }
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
