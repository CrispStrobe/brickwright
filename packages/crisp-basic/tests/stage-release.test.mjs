// The release staging authenticates every asset before writing and produces
// a fixed layout with SHA256SUMS. A synthetic build stands in for Emscripten
// output here; CI's release dry run stages the real one.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {releaseFiles, stageRelease} from '../scripts/stage-release.mjs';

const repo = fileURLToPath(new URL('..', import.meta.url));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const pkg = JSON.parse(readFileSync(join(repo, 'package.json'), 'utf8'));
const lock = JSON.parse(readFileSync(join(repo, 'upstream.lock.json'), 'utf8')).bbcSDL;
const toolchain = JSON.parse(readFileSync(join(repo, 'wasm/toolchain.lock.json'), 'utf8')).emscripten;

function fakeBuild(t) {
    const dir = mkdtempSync(join(tmpdir(), 'crispbasic-release-'));
    t.after(() => rmSync(dir, {recursive: true, force: true}));
    const from = join(dir, 'wasm');
    mkdirSync(join(from, 'licenses'), {recursive: true});
    const module = Buffer.from('export default 1;\n');
    const wasm = Buffer.from([0, 97, 115, 109, 1, 0, 0, 0]);
    writeFileSync(join(from, 'crispbasic.mjs'), module);
    writeFileSync(join(from, 'crispbasic.wasm'), wasm);
    writeFileSync(join(from, 'build.json'), JSON.stringify({upstreamCommit: lock.commit,
        moduleSha256: sha256(module), wasmSha256: sha256(wasm)}));
    copyFileSync(join(repo, 'native/BBCSDL-LICENSE.txt'), join(from, 'BBCSDL-LICENSE.txt'));
    for (const n of toolchain.notices) copyFileSync(join(repo, n.path), join(from, 'licenses', basename(n.path)));
    const fixtureRepo = join(dir, 'repo');
    mkdirSync(join(fixtureRepo, 'wasm'), {recursive: true});
    for (const path of ['package.json', 'upstream.lock.json', 'wasm/toolchain.lock.json']) {
        copyFileSync(join(repo, path), join(fixtureRepo, path));
    }
    return {from, out: join(dir, 'assets'), repo: fixtureRepo};
}

function editJSON(path, edit) {
    const value = JSON.parse(readFileSync(path, 'utf8'));
    edit(value);
    writeFileSync(path, JSON.stringify(value));
}

const recordedAssets = [
    ...[['crispbasic.mjs', 'moduleSha256'], ['crispbasic.wasm', 'wasmSha256']].map(([path, field]) => ({
        path, record: fixture => join(fixture.from, 'build.json'),
        entry: value => value, field
    })),
    {path: 'BBCSDL-LICENSE.txt', record: fixture => join(fixture.repo, 'upstream.lock.json'),
        entry: value => value.bbcSDL.files.find(file => file.path === 'licence.txt'), field: 'sha256'},
    ...toolchain.notices.map(notice => ({
        path: join('licenses', basename(notice.path)),
        record: fixture => join(fixture.repo, 'wasm/toolchain.lock.json'),
        entry: value => value.emscripten.notices.find(item => item.path === notice.path), field: 'sha256'
    }))
];

test('a valid build stages the fixed layout with matching SHA256SUMS', t => {
    const {from, out} = fakeBuild(t);
    const {files, sums} = stageRelease({from, out, tag: 'v' + pkg.version});
    assert.deepEqual([...files].sort(), [...releaseFiles()].sort());
    assert.deepEqual(readdirSync(out).sort(), [...releaseFiles()].sort());
    const lines = sums.trim().split('\n');
    assert.equal(lines.length, files.length - 1, 'every asset but SHA256SUMS itself is summed');
    for (const line of lines) {
        const [digest, name] = line.split('  ');
        assert.equal(sha256(readFileSync(join(out, name))), digest, name);
    }
});

test('a tampered binary, a wrong licence or a mismatched tag is refused before writing', t => {
    const {from, out} = fakeBuild(t);
    writeFileSync(join(from, 'crispbasic.wasm'), Buffer.from([0, 97, 115, 109, 1, 0, 0, 1]));
    assert.throws(() => stageRelease({from, out}), /crispbasic\.wasm SHA-256/);
    const second = fakeBuild(t);
    writeFileSync(join(second.from, 'BBCSDL-LICENSE.txt'), 'not the upstream notice\n');
    assert.throws(() => stageRelease(second), /BBCSDL licence/);
    const third = fakeBuild(t);
    assert.throws(() => stageRelease({...third, tag: 'v9.9.9'}), /does not match package.json version/);
    for (const d of [out, second.out, third.out]) assert.throws(() => readdirSync(d), /ENOENT/);
});

for (const asset of recordedAssets) {
    test(`missing digest cannot authorize changed ${asset.path}`, t => {
        const fixture = fakeBuild(t);
        writeFileSync(join(fixture.from, asset.path), 'changed bytes with no integrity record\n');
        editJSON(asset.record(fixture), value => { delete asset.entry(value)[asset.field]; });
        assert.throws(() => stageRelease(fixture), /requires a recorded .* SHA-256/);
        assert.throws(() => readdirSync(fixture.out), /ENOENT/, 'no output is created');
    });

    test(`mismatched digest rejects changed ${asset.path}`, t => {
        const fixture = fakeBuild(t);
        writeFileSync(join(fixture.from, asset.path), 'changed bytes with the original integrity record\n');
        assert.throws(() => stageRelease(fixture), /SHA-256 does not match its record/);
        assert.throws(() => readdirSync(fixture.out), /ENOENT/, 'no output is created');
    });
}

test('malformed digest records are refused before output is created', t => {
    const invalidDigests = [null, '', 7, [], 'a'.repeat(63), 'g'.repeat(64), 'A'.repeat(64)];
    for (const digest of invalidDigests) {
        const fixture = fakeBuild(t);
        editJSON(join(fixture.from, 'build.json'), value => { value.moduleSha256 = digest; });
        assert.throws(() => stageRelease(fixture), /crispbasic\.mjs requires a recorded .* SHA-256/,
            JSON.stringify(digest));
        assert.throws(() => readdirSync(fixture.out), /ENOENT/);
    }
});

test('an absent licence record cannot authorize a changed licence', t => {
    const fixture = fakeBuild(t);
    writeFileSync(join(fixture.from, 'BBCSDL-LICENSE.txt'), 'changed licence\n');
    editJSON(join(fixture.repo, 'upstream.lock.json'), value => {
        value.bbcSDL.files = value.bbcSDL.files.filter(file => file.path !== 'licence.txt');
    });
    assert.throws(() => stageRelease(fixture), /BBCSDL licence requires a recorded .* SHA-256/);
    assert.throws(() => readdirSync(fixture.out), /ENOENT/);
});

test('a failed restaging preserves every previously staged byte', t => {
    const fixture = fakeBuild(t);
    stageRelease(fixture);
    const before = readdirSync(fixture.out).map(name => [name, readFileSync(join(fixture.out, name))]);
    // A late failing notice must not partially replace an otherwise valid
    // changed module or metadata in the existing output directory.
    const module = Buffer.from('export default 2;\n');
    writeFileSync(join(fixture.from, 'crispbasic.mjs'), module);
    editJSON(join(fixture.from, 'build.json'), value => { value.moduleSha256 = sha256(module); });
    editJSON(join(fixture.repo, 'wasm/toolchain.lock.json'), value => {
        delete value.emscripten.notices.at(-1).sha256;
    });
    assert.throws(() => stageRelease(fixture), /requires a recorded .* SHA-256/);
    assert.deepEqual(readdirSync(fixture.out), before.map(([name]) => name));
    for (const [name, bytes] of before) assert.deepEqual(readFileSync(join(fixture.out, name)), bytes, name);
});

for (const variant of ['json', 'ini', 'q8']) {
    test(variant + '-enabled Wasm requires its supplier receipt and notices', async t => {
        const {from, out} = fakeBuild(t);
        const {bundle} = await import('../src/bundle.mjs');
        const module = await import('../src/crisplib-json-package.mjs');
        const symbol = Buffer.from('crisp_' + variant + '_abi');
        const wasm = Buffer.from([0, 97, 115, 109, 1, 0, 0, 0,
            1, 4, 1, 96, 0, 0, 3, 2, 1, 0,
            7, symbol.length + 4, 1, symbol.length, ...symbol, 0, 0,
            10, 4, 1, 2, 0, 11]);
        const build = join(from, 'build.json');
        writeFileSync(join(from, 'crispbasic.wasm'), wasm);
        editJSON(build, receipt => { receipt.wasmSha256 = sha256(wasm); });
        const offline = () => bundle('END', {target: 'web', profile: 'headless',
            modulePath: join(from, 'crispbasic.mjs'), output: join(from, 'app.html')});
        assert.throws(() => stageRelease({from, out}), /CrispLib input receipt/);
        await assert.rejects(offline, /CrispLib input receipt/);
        editJSON(build, receipt => {
            receipt['crisplib' + variant[0].toUpperCase() + variant.slice(1) + 'Inputs'] = Object.entries(module[variant + 'Inputs']).map(([path, sha256]) => ({path, sha256}));
        });
        writeFileSync(join(from, 'licenses', {json: 'JSMN-LICENSE.txt', ini: 'INIH-LICENSE.txt', q8: 'CRISPLIB-LICENSE.txt'}[variant]), 'truncated');
        assert.throws(() => stageRelease({from, out}), /Incorrect CrispLib notice/);
        await assert.rejects(offline, /Incorrect CrispLib notice/);
        assert.throws(() => readdirSync(out), /ENOENT/);
    });
}
