#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Replay the three release-integrity controls against an actual hosted WASM
// artifact. This checks existing bytes; it does not claim a new WASM build.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';

const {values} = parseArgs({options: {
    repo: {type: 'string'}, from: {type: 'string'}, archive: {type: 'string'},
    expected: {type: 'string', default: 'corrected'}
}});
if (!values.repo || !values.from || !values.archive || !['corrected', 'vulnerable'].includes(values.expected)) {
    throw new Error('Usage: node replay-real-artifact.mjs --repo <checkout> --from <unpacked-artifact> --archive <artifact.zip> [--expected corrected|vulnerable]');
}
const repo = resolve(values.repo);
const from = resolve(values.from);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const archiveSha256 = sha256(readFileSync(values.archive));
assert.equal(archiveSha256, 'dcd37875c6c22bbb8af9271c81cd6929d4549ec80b8baf1cc1590ca822cbe081');
const build = json(join(from, 'build.json'));
const lock = json(join(repo, 'upstream.lock.json')).bbcSDL;
const toolchain = json(join(repo, 'wasm/toolchain.lock.json')).emscripten;
assert.equal(build.upstreamCommit, lock.commit);
assert.deepEqual(build.toolchain, toolchain);
const localSourceInputs = build.localSourceInputs.map(input => {
    const actual = sha256(readFileSync(join(repo, input.path)));
    assert.equal(actual, input.sha256, input.path);
    return {...input, matchesCurrentCheckout: true};
});
for (const input of build.sourceInputs) {
    assert.equal(input.sha256, lock.files.find(file => file.path === input.path)?.sha256, input.path);
}
for (const [name, digest] of [['crispbasic.mjs', build.moduleSha256], ['crispbasic.wasm', build.wasmSha256]]) {
    assert.equal(sha256(readFileSync(join(from, name))), digest, name);
}
assert.equal(sha256(readFileSync(join(from, 'BBCSDL-LICENSE.txt'))), lock.files.find(file => file.path === 'licence.txt').sha256);
for (const notice of toolchain.notices) {
    assert.equal(sha256(readFileSync(join(from, 'licenses', basename(notice.path)))), notice.sha256, notice.path);
}
const script = join(repo, 'scripts/stage-release.mjs');
const {stageRelease, releaseFiles} = await import(pathToFileURL(script));
const temporary = mkdtempSync(join(tmpdir(), 'release-real-artifact-'));
const controls = [];
try {
    for (const mode of ['valid', 'changed-wasm-with-digest', 'changed-wasm-without-digest']) {
        const input = join(temporary, mode, 'input');
        const out = join(temporary, mode, 'assets');
        cpSync(from, input, {recursive: true});
        if (mode !== 'valid') {
            const wasm = readFileSync(join(input, 'crispbasic.wasm'));
            wasm[wasm.length - 1] ^= 1;
            writeFileSync(join(input, 'crispbasic.wasm'), wasm);
            if (mode.endsWith('without-digest')) {
                const metadata = json(join(input, 'build.json'));
                delete metadata.wasmSha256;
                writeFileSync(join(input, 'build.json'), JSON.stringify(metadata, null, 2) + '\n');
            }
        }
        let error = null;
        try { stageRelease({from: input, out, repo}); }
        catch (caught) { error = caught.message; }
        const accepted = error === null;
        const expectedAccepted = mode === 'valid' ||
            (values.expected === 'vulnerable' && mode === 'changed-wasm-without-digest');
        assert.equal(accepted, expectedAccepted, mode + ': ' + error);
        const control = {name: mode, accepted, expectedAccepted, error, outputCreated: existsSync(out)};
        if (accepted) {
            assert.deepEqual(readdirSync(out).sort(), releaseFiles(repo).sort());
            control.checksumVerification = execFileSync('sha256sum', ['--check', '--strict', 'SHA256SUMS'], {cwd: out, encoding: 'utf8'}).trim();
            control.assets = readdirSync(out).sort().map(name => ({name, bytes: readFileSync(join(out, name)).length, sha256: sha256(readFileSync(join(out, name)))}));
        } else assert.equal(existsSync(out), false, 'refusal must not create staged output');
        controls.push(control);
    }
    console.log(JSON.stringify({
        schemaVersion: 1, expectedBehavior: values.expected,
        testedCommit: execFileSync('git', ['rev-parse', 'HEAD'], {cwd: repo, encoding: 'utf8'}).trim(),
        stagingScriptSha256: sha256(readFileSync(script)),
        artifact: {id: 15301110882, run: 46237970344, sourceCommit: '6084d4e10a32ce5f4b3b1b027351b3e61057281d', archiveSha256},
        provenance: {localSourceInputs, upstreamInputDigestsMatchedLock: build.sourceInputs.length, toolchainMatched: true},
        controls,
        limits: ['Existing hosted WASM artifact reused; no new local Emscripten build.', 'Integrity is checked against build and repository records, not a cryptographic signature.', 'No tag was created or dispatched and no release was published.']
    }, null, 2));
} finally {
    rmSync(temporary, {recursive: true, force: true});
}
