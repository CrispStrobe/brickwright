// SPDX-License-Identifier: BSD-3-Clause
// Run after staging the real Linux x64 SDK and building its SDL runtime.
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
const pack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(repo, '.build/sdl/native/linux-x64/runtime'));
const archive = resolve(process.env.CRISP_BASIC_LINUX_X64_SDK_ARCHIVE || join(repo, '.build/desktop-sdk/crispbasic-linux-x64.tar.gz'));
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
        mustReject('package-linux-x64.mjs', ['--runtime-pack', changed, '--output', output], diagnostic);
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

invalidRuntime('reject a runtime for the wrong CPU even with its matching hash', (dir, runtime) => {
    const path = join(dir, 'bbcsdl'), bytes = readFileSync(path);
    assert.equal(bytes.readUInt16LE(18), 62, 'Input must be an x86-64 ELF');
    bytes.writeUInt16LE(183, 18); // EM_AARCH64
    writeFileSync(path, bytes);
    runtime.files.find(entry => entry.path === 'bbcsdl').sha256 = sha256(bytes);
}, /incompatible ELF|wrong.*(?:architecture|machine)|x86.64.*ELF/i);

test('verify archive identity and reject a corrupt payload even with a matching outer hash', t => {
    const dir = temporary(t), receipt = join(dir, 'receipt.json');
    const verify = (file, hash, diagnostic) => {
        mustReject('verify-linux-x64-install.mjs', ['--archive', file, '--sha256', hash, '--output', receipt], diagnostic);
        assert.equal(existsSync(receipt), false, 'A failed install must not produce a success receipt');
    };
    verify(archive, '0'.repeat(64), /Archive SHA-256 mismatch/);
    execFileSync('tar', ['-xf', archive, '-C', dir]);
    const sdk = 'crispbasic-linux-x64';
    appendFileSync(join(dir, sdk, 'examples/hello.bas'), 'REM changed in test\n');
    const changed = join(dir, 'changed.tar.gz');
    execFileSync('tar', ['-czf', changed, '-C', dir, sdk]);
    verify(changed, sha256(readFileSync(changed)), /sha256sum --check/);
});
