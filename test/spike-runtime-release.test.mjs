// Pre-built SPIKE runtime releases: the content key, checksum verification in
// scripts/fetch-spike-runtime.mjs, and the workflow wiring (spike-runtime-pins.json
// as the single source; release.yml downloads first and builds only as fallback).
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {computeKey, validatePins, verifySums, checkManifest, parseSums, localImports, recipeFiles,
    PINS_FILE, PLATFORMS, NUTTX_ASSET, MANIFEST_ASSET, SUMS_ASSET} from '../scripts/lib/spike-runtime-key.mjs';
import {keyOutputs} from '../scripts/spike-runtime-key.mjs';
import {parseArgs, verifyDownload} from '../scripts/fetch-spike-runtime.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const read = path => readFileSync(join(ROOT, path), 'utf8');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const scratch = t => {
    const dir = mkdtempSync(join(tmpdir(), 'spike-runtime-'));
    t.after(() => rmSync(dir, {recursive: true, force: true}));
    return dir;
};

/** A minimal checkout: pins file plus recipe files, one importing a lib. */
function fixtureRepo (dir, overrides = {}) {
    const pins = {schema: 1, firmware: 'a'.repeat(40), runtime: 'b'.repeat(40), renodeResources: 'c'.repeat(40),
        macosRenodeWorkflow: 'd'.repeat(40), recipe: ['wf.yml', 'scripts/prep.mjs'], ...overrides};
    mkdirSync(join(dir, 'scripts/lib'), {recursive: true});
    writeFileSync(join(dir, PINS_FILE), JSON.stringify(pins));
    writeFileSync(join(dir, 'wf.yml'), 'name: x\n');
    writeFileSync(join(dir, 'scripts/prep.mjs'), "import {x} from './lib/a.mjs';\nimport 'node:fs';\n");
    writeFileSync(join(dir, 'scripts/lib/a.mjs'), "export {y} from './b.mjs';\nexport const x = 1;\n");
    writeFileSync(join(dir, 'scripts/lib/b.mjs'), 'export const y = 2;\n');
    return pins;
}

test('the key is stable, short, and moves with every pin and every recipe byte (imports included)', t => {
    const dir = scratch(t);
    fixtureRepo(dir);
    const first = computeKey(dir);
    assert.match(first.key, /^[0-9a-f]{16}$/);
    assert.equal(first.tag, 'spike-runtime-' + first.key);
    assert.equal(computeKey(dir).key, first.key, 'deterministic');
    assert.deepEqual(first.recipe.map(r => r.path), ['scripts/lib/a.mjs', 'scripts/lib/b.mjs', 'scripts/prep.mjs', 'wf.yml']);
    const keys = new Set([first.key]);
    for (const name of ['firmware', 'runtime', 'renodeResources', 'macosRenodeWorkflow']) {
        fixtureRepo(dir, {[name]: 'e'.repeat(40)});
        keys.add(computeKey(dir).key);
    }
    fixtureRepo(dir);
    writeFileSync(join(dir, 'scripts/lib/b.mjs'), 'export const y = 3;\n');
    keys.add(computeKey(dir).key);
    fixtureRepo(dir);
    writeFileSync(join(dir, 'wf.yml'), 'name: y\n');
    keys.add(computeKey(dir).key);
    assert.equal(keys.size, 7, 'four pins, an imported lib and a listed file each give a new key');
    fixtureRepo(dir);
    assert.equal(computeKey(dir).key, first.key, 'and the same inputs give the same key back');
});

test('pins refuse short, moving or injected SHAs and escaping recipe paths', () => {
    const good = {schema: 1, firmware: 'a'.repeat(40), runtime: 'b'.repeat(40), renodeResources: 'c'.repeat(40),
        macosRenodeWorkflow: 'd'.repeat(40), recipe: ['x.yml']};
    assert.equal(validatePins(good), good);
    for (const name of ['firmware', 'runtime', 'renodeResources', 'macosRenodeWorkflow']) {
        for (const bad of [undefined, 'main', 'a'.repeat(7), 'a'.repeat(40) + '\ninjected=yes', 'A'.repeat(40)]) {
            assert.throws(() => validatePins({...good, [name]: bad}), new RegExp(name));
        }
    }
    for (const recipe of [[], ['/etc/passwd'], ['../x'], [3]]) assert.throws(() => validatePins({...good, recipe}), /recipe/);
    assert.throws(() => validatePins({...good, schema: 2}), /schema/);
    assert.equal(keyOutputs({key: 'k', tag: 't', pins: good}).split('\n').filter(Boolean).length, 6);
});

test('local imports are followed, packages and node: builtins are not', () => {
    assert.deepEqual(localImports('scripts/x.mjs', "import a from './lib/a.mjs';\nimport {b} from '../c.mjs';\nimport 'node:fs';\nimport z from 'acorn';\nexport * from './d.mjs';\n"),
        ['scripts/lib/a.mjs', 'c.mjs', 'scripts/d.mjs']);
});

test('the real recipe covers the NuttX package producer and is watched by the release trigger', () => {
    const pins = JSON.parse(read(PINS_FILE));
    const files = recipeFiles(ROOT, validatePins(pins));
    assert.ok(files.includes('scripts/prepare-spike-nuttx-package.mjs'));
    assert.ok(files.includes('.github/workflows/spike-runtime-build.yml'));
    const release = read('.github/workflows/spike-runtime-release.yml');
    const pushPaths = release.split('  pull_request:')[0];
    const globs = [...pushPaths.matchAll(/^      - '([^']+)'$/gm)].map(m => m[1]);
    const match = (glob, path) => new RegExp('^' + glob.replace(/[.]/g, '\\.').replace(/\*/g, '[^/]*') + '$').test(path);
    for (const file of [...files, PINS_FILE]) assert.ok(globs.some(g => match(g, file)), `push paths miss ${file}`);
});

function fakeRelease (dir, expected, {platform = 'macos-arm64', tamper} = {}) {
    const src = join(dir, 'src');
    mkdirSync(join(src, 'renode/renode'), {recursive: true});
    writeFileSync(join(src, 'renode/renode/renode'), 'host');
    writeFileSync(join(src, 'renode/provenance.json'), '{"rid":"x"}\n');
    mkdirSync(join(src, 'nuttx'), {recursive: true});
    writeFileSync(join(src, 'nuttx/nuttx.resc'), 'scenario');
    const rel = join(dir, 'release');
    mkdirSync(rel);
    const tar = process.platform === 'win32' ? join(process.env.SystemRoot, 'System32', 'tar.exe') : '/usr/bin/tar';
    execFileSync(tar, ['-C', join(src, 'renode'), '-czf', join(rel, PLATFORMS[platform]), 'renode', 'provenance.json']);
    execFileSync(tar, ['-C', join(src, 'nuttx'), '-czf', join(rel, NUTTX_ASSET), '.']);
    const assets = {};
    for (const name of [NUTTX_ASSET, PLATFORMS[platform]]) assets[name] = sha(readFileSync(join(rel, name)));
    writeFileSync(join(rel, MANIFEST_ASSET), JSON.stringify({schema: 1, key: expected.key, tag: expected.tag, pins: expected.pins, assets}));
    const names = [MANIFEST_ASSET, NUTTX_ASSET, PLATFORMS[platform]];
    writeFileSync(join(rel, SUMS_ASSET), names.map(n => `${sha(readFileSync(join(rel, n)))}  ${n}\n`).join(''));
    if (tamper) tamper(rel);
    return rel;
}

test('checksum verification: a matching download passes; a changed byte, an omission or a foreign manifest fails', t => {
    const dir = scratch(t);
    const expected = computeKey(ROOT);
    const rel = fakeRelease(dir, expected);
    assert.equal(verifyDownload(rel, 'macos-arm64', expected).manifest.key, expected.key);
    // Linux asset is not in this release.
    assert.throws(() => verifyDownload(rel, 'linux-x64', expected), /SHA256SUMS lacks renode-spike-linux-x64/);
    const changed = join(dir, 'changed');
    cpSync(rel, changed, {recursive: true});
    writeFileSync(join(changed, NUTTX_ASSET), 'tampered');
    assert.throws(() => verifyDownload(changed, 'macos-arm64', expected), /checksum mismatch for spike-nuttx-package/);
    assert.throws(() => verifyDownload(rel, 'macos-arm64', {...expected, key: '0'.repeat(16)}), /manifest key/);
    assert.throws(() => verifyDownload(rel, 'macos-arm64', {...expected, pins: {...expected.pins, runtime: 'f'.repeat(40)}}), /manifest pin runtime/);
    assert.throws(() => parseSums('nothex  file\n'), /malformed/);
    assert.throws(() => parseSums(`${'a'.repeat(64)}  x\n${'b'.repeat(64)}  x\n`), /duplicate/);
    assert.throws(() => verifySums(join(dir, 'src'), ['x']), /ENOENT/);
    assert.throws(() => checkManifest({schema: 2}, expected), /schema/);
});

test('fetch CLI: downloads through gh, verifies, lays out renode/ and nuttx/; a missing release is a CI miss', t => {
    const dir = scratch(t);
    const expected = computeKey(ROOT);
    const rel = fakeRelease(dir, expected);
    // A stand-in gh that serves the fake release (and "release not found" for others).
    const bin = join(dir, 'bin');
    mkdirSync(bin);
    writeFileSync(join(bin, 'gh'), `#!/bin/sh
[ "$1" = "--version" ] && exit 0
tag="$3"; shift 3; dest=""; pats=""
while [ $# -gt 0 ]; do case "$1" in -D) dest="$2"; shift 2;; -p) pats="$pats $2"; shift 2;; *) shift;; esac; done
[ "$tag" = "${expected.tag}" ] || { echo "release not found" >&2; exit 1; }
for p in $pats; do cp "${rel}/$p" "$dest/$p" || exit 1; done
`);
    chmodSync(join(bin, 'gh'), 0o755);
    const env = {...process.env, PATH: `${bin}:${process.env.PATH}`};
    const run = args => spawnSync(process.execPath, [join(ROOT, 'scripts/fetch-spike-runtime.mjs'), ...args], {env, encoding: 'utf8'});
    const out = join(dir, 'out');
    const gho = join(dir, 'gh-output');
    const ok = run(['--platform', 'macos-arm64', '--out', out, '--github-output', gho]);
    assert.equal(ok.status, 0, ok.stderr);
    assert.equal(readFileSync(join(out, 'renode/renode'), 'utf8'), 'host');
    assert.ok(existsSync(join(out, 'provenance.json')));
    assert.equal(readFileSync(join(out, 'nuttx/nuttx.resc'), 'utf8'), 'scenario');
    assert.ok(existsSync(join(out, 'download', PLATFORMS['macos-arm64'])));
    assert.match(readFileSync(gho, 'utf8'), /^hit=true$/m);
    assert.notEqual(run(['--out', out]).status, 0, 'refuses a non-empty output directory');
    const miss = run(['--out', join(dir, 'miss'), '--tag', 'spike-runtime-0000000000000000', '--allow-missing', '--github-output', gho]);
    assert.equal(miss.status, 0, miss.stderr);
    assert.match(readFileSync(gho, 'utf8'), /^hit=false$/m);
    assert.notEqual(run(['--out', join(dir, 'miss2'), '--tag', 'spike-runtime-0000000000000000']).status, 0, 'a miss without --allow-missing fails');
    const bad = fakeRelease(join(dir, 'bad'), expected, {tamper: r => writeFileSync(join(r, PLATFORMS['macos-arm64']), 'x')});
    cpSync(bad, rel, {recursive: true});
    const tampered = run(['--platform', 'macos-arm64', '--out', join(dir, 'tampered')]);
    assert.notEqual(tampered.status, 0);
    assert.match(tampered.stderr, /checksum mismatch/);
    assert.throws(() => parseArgs(['--out', 'x', '--platform', 'win']), /Unknown platform/);
    assert.throws(() => parseArgs(['--platform', 'linux-x64']), /Usage/);
});

test('workflows: one source of pins, pinned actions, least privilege, pre-release only', () => {
    const pins = JSON.parse(read(PINS_FILE));
    const build = read('.github/workflows/spike-runtime-build.yml');
    const release = read('.github/workflows/spike-runtime-release.yml');
    const app = read('.github/workflows/release.yml');
    // The one pin that cannot be read at run time (a `uses:` ref) must equal the pins file.
    assert.match(build, new RegExp(`uses: CrispStrobe/renode-spike-prime/\\.github/workflows/macos-spike-renode\\.yml@${pins.macosRenodeWorkflow}\\n`));
    // No source SHA literal is repeated in the consumers or the build.
    for (const text of [build, release, app]) {
        for (const name of ['firmware', 'runtime', 'renodeResources']) assert.ok(!text.includes(pins[name]), `${name} literal repeated`);
    }
    for (const text of [build, release]) {
        for (const m of text.matchAll(/^\s*(?:- )?uses: ([^\s#]+)/gm)) {
            assert.ok(m[1].startsWith('./') || /@[0-9a-f]{40}$/.test(m[1]), `unpinned action ${m[1]}`);
        }
        assert.match(text, /^permissions:\n  contents: read\n/m);
    }
    const writes = [...release.matchAll(/contents: write/g)];
    assert.equal(writes.length, 1, 'contents: write only once');
    assert.ok(release.indexOf('contents: write') > release.indexOf('\n  publish:\n'), 'and only on the publish job');
    assert.match(release, /--prerelease --latest=false/);
    assert.match(release, /if: \$\{\{ github\.event_name != 'pull_request' && needs\.key\.outputs\.complete != 'true' \}\}/);
    assert.match(release, /github\.event\.pull_request\.draft != true/);
    for (const asset of [SUMS_ASSET, MANIFEST_ASSET, NUTTX_ASSET, ...Object.values(PLATFORMS)]) assert.ok(release.includes(asset), asset);
    assert.match(build, /tools\/check_ti_free_image\.py/, 'the TI-free image gate stays in the build');
    const monoNotice = 'scripts/data/renode-notices/mono-unix-pinned-license';
    assert.ok(pins.recipe.includes(monoNotice));
    assert.ok(release.includes(`'${monoNotice}'`));
    assert.ok(build.includes(monoNotice));
    assert.match(build, /requireRuntimeNotices\(readdirSync\(notices\)\)/);
    // release.yml: download first, build only on a miss, tauri waits for whichever ran.
    assert.ok(app.indexOf('\n  spike-runtime:\n') < app.indexOf('\n  spike-build:\n'));
    assert.match(app, /node scripts\/fetch-spike-runtime\.mjs --platform macos-arm64/);
    assert.match(app, /spike-build:\n    needs: spike-runtime\n    if: \$\{\{ needs\.spike-runtime\.outputs\.hit != 'true' \}\}\n    uses: \.\/\.github\/workflows\/spike-runtime-build\.yml/);
    assert.match(app, /tauri:\n    needs: \[build-web, spike-runtime, spike-build\]\n(?:    #.*\n)*    if: \$\{\{ !cancelled\(\) && !failure\(\) \}\}/);
    for (const name of ['spike-nuttx-package', 'renode-spike-macos-osx-arm64']) {
        assert.ok(app.split('\n  spike-build:')[0].includes(`name: ${name}`), `the hit path re-exposes ${name}`);
    }
});

test('the macOS app freezes and verifies the signed Renode bytes', () => {
    const app = read('.github/workflows/release.yml');
    assert.match(app, /Import Apple certificates[\s\S]*?sign-spike-renode\.sh[\s\S]*?stage-spike-macos-resources\.mjs[\s\S]*?Build the Tauri app/);
    const reseal = app.split('- name: Embed provisioning profile + re-sign')[1]
        .split('- name: Build signed .pkg')[0];
    assert.match(reseal, /ditto .*\/resources\/renode.*\n.*BW_RENODE_SHA256.*shasum -a 256 -c -/);
    assert.doesNotMatch(reseal, /codesign --force[^\n]*--deep/);
});
