// SPDX-License-Identifier: BSD-3-Clause
// Run after staging the matching Linux SDK and building its SDL runtime.
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {appendFileSync, copyFileSync, cpSync, existsSync, mkdtempSync, readFileSync,
    rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));
const target = `linux-${process.arch}`, root = `crispbasic-${target}`;
const pack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(repo, `.build/sdl/native/${target}/runtime`));
const archive = resolve(process.env.CRISP_BASIC_LINUX_SDK_ARCHIVE || process.env.CRISP_BASIC_LINUX_X64_SDK_ARCHIVE ||
    join(repo, `.build/desktop-sdk/${root}.tar.gz`));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function temporary(t) {
    const dir = mkdtempSync(join(tmpdir(), 'crispbasic-integrity-'));
    t.after(() => rmSync(dir, {recursive: true, force: true}));
    return dir;
}

function mustReject(script, args, diagnostic) {
    const result = spawnSync(process.execPath, [join(repo, 'scripts', script), ...args],
        {encoding: 'utf8', timeout: 30000});
    assert.ifError(result.error);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stderr, diagnostic);
}

function invalidRuntime(name, mutate, diagnostic) {
    test(name, t => {
        const dir = temporary(t), changed = join(dir, 'runtime'), output = join(dir, 'sdk.tar.gz');
        cpSync(pack, changed, {recursive: true});
        copyFileSync(archive, output);
        const original = sha256(readFileSync(output));
        const manifest = join(changed, 'runtime.json');
        const runtime = JSON.parse(readFileSync(manifest));
        mutate(changed, runtime);
        writeFileSync(manifest, JSON.stringify(runtime));
        mustReject('package-linux-x64.mjs', ['--target', target, '--runtime-pack', changed, '--output', output], diagnostic);
        assert.equal(sha256(readFileSync(output)), original, 'Failed restaging must preserve the working archive');
    });
}

invalidRuntime('reject an old runtime receipt without local build inputs', (_dir, runtime) => {
    assert.ok(runtime.localInputs, 'Use a runtime built from the current scripts');
    delete runtime.localInputs;
}, /runtime build inputs differ/);

invalidRuntime('reject a modified local build input digest', (_dir, runtime) => {
    const paths = Object.keys(runtime.localInputs);
    assert.ok(paths.length > 0);
    runtime.localInputs[paths[0]] = '0'.repeat(64);
}, /runtime build inputs differ/);

invalidRuntime('reject a changed upstream notice', (dir) => {
    appendFileSync(join(dir, 'notices/BBCSDL-LICENSE.txt'), '\nchanged in test\n');
}, /runtime digest: notices\/BBCSDL-LICENSE\.txt/);

for (const name of ['bbcsdl', 'launcher', 'libSDL2-2.0.so.0']) {
    invalidRuntime(`reject wrong-CPU ${name} even with a matching hash`, (dir, runtime) => {
        const path = join(dir, name), bytes = readFileSync(path);
        const machine = target === 'linux-x64' ? 62 : 183;
        assert.equal(bytes.readUInt16LE(18), machine);
        bytes.writeUInt16LE(machine === 62 ? 183 : 62, 18);
        writeFileSync(path, bytes);
        (name === 'launcher' ? runtime.launcher : runtime.files.find(entry => entry.path === name)).sha256 = sha256(bytes);
    }, /incompatible ELF binary/);
}

test('a different host target is rejected before staging or extraction', t => {
    const dir = temporary(t), otherTarget = target === 'linux-x64' ? 'linux-arm64' : 'linux-x64';
    const output = join(dir, 'archive.tar.gz'), receipt = join(dir, 'receipt.json');
    mustReject('package-linux-x64.mjs', ['--target', otherTarget, '--runtime-pack', pack, '--output', output],
        /packaging host/);
    mustReject('verify-linux-x64-install.mjs', ['--target', otherTarget, '--archive', archive, '--sha256',
        sha256(readFileSync(archive)), '--output', receipt], /verification host/);
    assert.ok(!existsSync(output) && !existsSync(receipt));
});

test('verify archive identity and reject a corrupt payload even with a matching outer hash', t => {
    const dir = temporary(t), receipt = join(dir, 'receipt.json');
    const verify = (file, hash, diagnostic) => {
        mustReject('verify-linux-x64-install.mjs', ['--target', target, '--archive', file, '--sha256', hash, '--output', receipt], diagnostic);
        assert.equal(existsSync(receipt), false, 'A failed install must not produce a success receipt');
    };
    verify(archive, '0'.repeat(64), /Archive SHA-256 mismatch/);
    execFileSync('tar', ['-xf', archive, '-C', dir]);
    const sdk = join(dir, root);
    const source = join(sdk, 'examples/hello.bas'), sourceBytes = readFileSync(source);
    appendFileSync(source, 'REM changed in test\n');
    const changed = join(dir, 'changed.tar.gz');
    execFileSync('tar', ['-czf', changed, '-C', dir, root]);
    verify(changed, sha256(readFileSync(changed)), /sha256sum --check/);

    writeFileSync(source, sourceBytes);
    const runtime = `.build/sdl/native/${target}/runtime/runtime.json`;
    const runtimeFile = join(sdk, runtime);
    appendFileSync(runtimeFile, '\n');
    const sumsFile = join(sdk, 'SHA256SUMS');
    const sums = readFileSync(sumsFile, 'utf8').split('\n').map(line =>
        line.endsWith('  ' + runtime) ? sha256(readFileSync(runtimeFile)) + '  ' + runtime : line);
    writeFileSync(sumsFile, sums.join('\n'));
    execFileSync('tar', ['-czf', changed, '-C', dir, root]);
    verify(changed, sha256(readFileSync(changed)), /SDK runtime receipt digest mismatch/);
});
