// Independent executed-format probe; qualification support, not production code.
import {mkdir, writeFile, readFile} from 'node:fs/promises';
import {arch, platform} from 'node:os';
import {join, dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {verifyNativeCompiledExecutable} from '../../src/compiler-targets.mjs';

const directory = dirname(fileURLToPath(import.meta.url));
const root = resolve(directory, '../..');
const work = join(directory, 'artifacts');
await mkdir(work, {recursive: true});
const source = join(work, 'source.c');
await writeFile(source, 'int main(void) { return 0; }\n');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const tool = spawnSync('gcc', ['--version'], {encoding: 'utf8'});
assert.equal(tool.status, 0, tool.stderr);
const commit = spawnSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'});
assert.equal(commit.status, 0, commit.stderr);
const records = [];
for (const [name, flags, accepted] of [
    ['pie', [], true], ['exec', ['-no-pie'], true],
    ['static', ['-static'], true], ['static-pie', ['-static-pie'], true],
    ['shared-library', ['-shared', '-fPIC'], false], ['relocatable', ['-c'], false]
]) {
    const output = join(work, name);
    const args = ['-std=c99', ...flags, source, '-o', output];
    const build = spawnSync('gcc', args, {encoding: 'utf8'});
    await writeFile(join(work, name + '.build.stdout'), build.stdout || '');
    await writeFile(join(work, name + '.build.stderr'), build.stderr || '');
    assert.ifError(build.error); assert.equal(build.status, 0, build.stderr);
    const bytes = await readFile(output);
    let abi, error, execution;
    try { abi = verifyNativeCompiledExecutable(bytes); } catch (caught) { error = caught; }
    if (accepted) {
        assert.ifError(error);
        const run = spawnSync(output, [], {timeout: 5000});
        assert.ifError(run.error); assert.equal(run.status, 0);
        await writeFile(join(work, name + '.stdout'), run.stdout);
        await writeFile(join(work, name + '.stderr'), run.stderr);
        execution = {exitCode: run.status, stdoutSha256: digest(run.stdout), stderrSha256: digest(run.stderr)};
    } else assert.equal(error?.code, 'invalid-artifact');
    const record = {name, accepted, compiler: 'gcc', args, bytes: bytes.length,
        sha256: digest(bytes), abi, error: error?.code, execution};
    records.push(record);
    console.log(JSON.stringify(record));
}
const inputs = {};
for (const path of ['src/compiler-native-artifacts.mjs', 'src/compiler-targets.mjs', 'tests/compiler-native-artifacts.test.mjs'])
    inputs[path] = digest(await readFile(join(root, path)));
await writeFile(join(directory, 'qualification.json'), JSON.stringify({
    schemaVersion: 1, status: 'passed', commit: commit.stdout.trim(), platform: platform(),
    architecture: arch(), node: process.version, compiler: tool.stdout,
    sourceSha256: digest(await readFile(source)), inputs,
    cases: records.length, acceptedAndExecuted: 4, correctlyRefused: 2, records
}, null, 2) + '\n');
