// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions, executable, target, runner} from './native-test-target.mjs';
import {registerParserSyntax, crunchedProgram} from './parser-syntax-cases.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {bundle} from '../src/bundle.mjs';
registerParserSyntax({name: 'native parser', createSession: () => createNativeSession(nativeOptions())});

test('binary source reaches the native bundle through both API and CLI', async t => {
    const directory = await mkdtemp(join(tmpdir(), 'crisp-parser-bundle-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const filename = join(directory, 'source.bbc');
    const apiPath = join(directory, 'api-program');
    const cliPath = join(directory, 'cli-program');
    await writeFile(filename, crunchedProgram);
    await bundle(crunchedProgram, {filename, output: apiPath, profile: 'headless',
        target: target.name, runtime: executable});
    const cli = spawnSync(process.execPath, [
        fileURLToPath(new URL('../bin/crispbasic.mjs', import.meta.url)), 'bundle', filename,
        '--output', cliPath, '--profile', 'headless', '--target', target.name, '--runtime', executable
    ], {encoding: 'utf8', timeout: 10000});
    assert.ifError(cli.error);
    assert.equal(cli.status, 0, cli.stderr || cli.stdout);
    for (const path of [apiPath, cliPath]) {
        const result = spawnSync(runner?.executable ?? path,
            runner ? [...(runner.args ?? []), path] : [], {timeout: 10000});
        assert.ifError(result.error);
        assert.equal(result.status, 0, result.stderr.toString());
        assert.deepEqual(result.stdout, Buffer.from('1\r\n1\r\n'));
    }
});

test('decoded crunched program matches BBCSDL CHAIN of the original binary bytes', async t => {
    const directory = await mkdtemp(join(tmpdir(), 'crisp-parser-chain-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const filename = join(directory, 'crunched.bbc');
    await writeFile(filename, crunchedProgram);
    const session = createNativeSession(nativeOptions());
    t.after(() => session.dispose());
    // CHAIN uses the original interpreter's binary loader, bypassing the JS
    // detokenizer and the source wrapper under test.
    const raw = await session.run('CHAIN "' + filename + '"\n');
    const decoded = await session.run(crunchedProgram);
    assert.equal(raw.status, 'completed', JSON.stringify(raw.error));
    assert.equal(decoded.status, 'completed', JSON.stringify(decoded.error));
    assert.deepEqual(Buffer.from(raw.output), Buffer.from('1\r\n1\r\n'));
    assert.deepEqual(decoded.output, raw.output);
});
