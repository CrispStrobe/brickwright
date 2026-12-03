// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {createCompiler} from '../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs';
import {executeEmvm, validateEmvmImage} from '../overlay/scratch-gui/static/ack-emvm/runtime.mjs';

const directory = new URL('../overlay/scratch-gui/static/ack-emvm/', import.meta.url);
const bytes = await readFile(new URL('emvm.wasm', directory));
const module = await WebAssembly.compile(bytes);
const loadCompiler = async () => ({createCompiler: () => createCompiler({timeoutMs: 120000})});
const languages = ['c', 'pascal', 'modula2', 'ack-basic'];
const examples = examplesForCode.filter(example => example.routes?.includes('ack:emvm'));
const run = async image => {
    const output = [];
    const status = await executeEmvm(module, image, chunk => output.push(chunk));
    return {status, stdout: Buffer.concat(output).toString()};
};

test('EMVM runtime matches its source receipt and imports only bytecode reads and console I/O', async () => {
    const receipt = JSON.parse(await readFile(new URL('manifest.json', directory), 'utf8'));
    assert.equal(receipt.source, '462a80f53c55852299be1eb69b6cbf90f46db029');
    for (const [name, expected] of Object.entries(receipt.assets)) {
        const hash = createHash('sha256').update(await readFile(new URL(name, directory))).digest('hex');
        assert.equal(hash, expected, name);
    }
    assert.deepEqual(WebAssembly.Module.imports(module).map(({module, name, kind}) => `${module}.${name}:${kind}`).sort(),
        ['env.em_getc:function', 'env.em_image:function', 'env.em_putc:function']);
});

test('each EMVM frontend has one in-app route and twelve matching runnable examples', () => {
    for (const language of languages) {
        assert.equal(codeLanguageRoutes(language, null).filter(route => route.id === 'ack:emvm').length, 1);
        assert.equal(codeLanguageRoutes(language, 'pdp11-v7').filter(route => route.id === 'ack:emvm').length, 0);
        const stage = examples.filter(example => matchesCodeExampleScope(example, {machine: 'stage', language}));
        assert.equal(stage.length, 12);
        assert.ok(stage.every(example => example.runProfile === 'bw-ack-in-app-emvm-run'));
    }
    for (const language of ['fortran', 'occam', 'algol68']) assert.equal(ackRouteFor(language, null, 'emvm'), null);
});

test('EMVM disallows other word sizes, truncation and oversized bytecode', () => {
    const image = new Uint8Array(32);
    image.set([0xad, 0x0e, 0, 0, 0, 0, 3, 0]);
    image[8] = 4;
    image[10] = 2;
    assert.throws(() => validateEmvmImage(image), /16-bit/);
    image[8] = 2;
    image[16] = 1;
    assert.throws(() => validateEmvmImage(image), /complete/);
    image[16] = 0;
    assert.doesNotThrow(() => validateEmvmImage(image));
    const unresolved = Uint8Array.from(image);
    unresolved[4] = 1;
    assert.throws(() => validateEmvmImage(unresolved), /linked/);
    const wrongVersion = Uint8Array.from(image);
    wrongVersion[6] = 2;
    assert.throws(() => validateEmvmImage(wrongVersion), /version 3/);
    assert.throws(() => validateEmvmImage(new Uint8Array(65537)), /64 KiB/);
});

for (const language of languages) {
    test(`ACK ${language} Code example executes as real EM bytecode at -O0 and -O1`, async t => {
        const {source} = examples.find(example => example.language === language && example.routes.includes('ack:emvm'));
        const native = process.env.BW_EMVM_NATIVE;
        const workspace = native && await mkdtemp(join(tmpdir(), 'brickwright-emvm-oracle-'));
        if (workspace) t.after(() => rm(workspace, {recursive: true, force: true}));
        for (const optimize of [0, 1]) {
            const image = await compileAck(source, ackRouteFor(language, null, 'emvm'), {loadCompiler, optimize});
            const result = await run(image);
            assert.deepEqual(result, {status: 0, stdout: 'EMVM 42\n'});
            if (workspace) {
                const artifact = join(workspace, 'lesson.out');
                await writeFile(artifact, image);
                const reference = spawnSync(native, [artifact], {encoding: 'utf8', timeout: 5000});
                assert.ifError(reference.error);
                assert.equal(reference.stderr, '');
                assert.deepEqual({status: reference.status, stdout: reference.stdout}, result);
            }
        }
    });
}

test('EMVM separates nonzero exits, end of input, and division traps', async () => {
    const route = ackRouteFor('c', null, 'emvm');
    const compile = source => compileAck(source, route, {loadCompiler, optimize: 0});
    const exit = await compile('#include <stdio.h>\nint main(void) { puts("Exiting"); return getchar() == EOF ? 7 : 9; }');
    assert.deepEqual(await run(exit), {status: 7, stdout: 'Exiting\n'});
    const divide = await compile('int main(void) { volatile int zero = 0; return 42 / zero; }');
    await assert.rejects(run(divide), /EMVM trap 6 at PC \d+, opcode \d+/);
});

test('EMVM bounds output even if a program keeps printing', async () => {
    const source = '#include <stdio.h>\nint main(void) { while (1) puts("A line in the console"); }';
    const image = await compileAck(source, ackRouteFor('c', null, 'emvm'), {loadCompiler});
    let size = 0;
    await assert.rejects(executeEmvm(module, image, chunk => { size += chunk.length; }), /output limit/);
    assert.equal(size, 256 * 1024);
});
