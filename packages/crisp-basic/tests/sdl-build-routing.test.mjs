// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {copyFile, mkdir, mkdtemp, rm, stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const root = fileURLToPath(new URL('../', import.meta.url));
const buildInputs = [
    'scripts/build-sdl-native.mjs', 'scripts/build-sdl-desktop.mjs',
    'scripts/native-targets.mjs', 'scripts/sdl-native-targets.mjs',
    'scripts/sdl-desktop-tools.mjs', 'src/compiler-native-artifacts.mjs',
    'src/sdl-macos-signing.mjs', 'sdl/patch-upstream.mjs',
    'sdl/upstream.lock.json', 'sdl/desktop-dependencies.lock.json'
];

async function buildFixture(t) {
    const directory = await mkdtemp(join(tmpdir(), 'crisp-sdl-build-route-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    for (const path of buildInputs) {
        const output = join(directory, path);
        await mkdir(dirname(output), {recursive: true});
        await copyFile(join(root, path), output);
    }
    return directory;
}

function runBuild(directory, values = {}) {
    // The real public entry point and builders run unchanged. An empty PATH
    // stops the first external Git invocation before any network/toolchain
    // access, allowing route and preflight checks on a clean installation.
    const env = {...process.env};
    for (const key of Object.keys(env)) {
        if (/^(?:PATH|CC|NODE_OPTIONS)$/i.test(key) || key.startsWith('CRISP_BASIC_')) delete env[key];
    }
    Object.assign(env, {PATH: '', ...values});
    const result = spawnSync(process.execPath, [join(directory, 'scripts/build-sdl-native.mjs')], {
        cwd: directory, env, encoding: 'utf8', timeout: 10000
    });
    assert.ifError(result.error);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    return result;
}

async function assertNoBuild(directory) {
    await assert.rejects(stat(join(directory, '.build')), {code: 'ENOENT'});
}

test('public SDL build entry rejects unknown targets before creating a build tree', async t => {
    const directory = await buildFixture(t);
    const result = runBuild(directory, {CRISP_BASIC_TARGET: 'unknown-architecture'});
    assert.match(result.stderr, /Unsupported native SDL target unknown-architecture/);
    await assertNoBuild(directory);
});

test('public SDL build entry rejects unsupported cross-host builds before cloning', async t => {
    const directory = await buildFixture(t);
    const target = process.platform === 'linux' ? 'macos-arm64' : 'linux-x64';
    const result = runBuild(directory, {CRISP_BASIC_TARGET: target, CC: 'unused-cross-compiler'});
    assert.match(result.stderr, /Desktop SDL builds need the matching host/);
    await assertNoBuild(directory);
});

test('public SDL build entry keeps its native host default', async t => {
    const directory = await buildFixture(t);
    const target = `${process.platform === 'darwin' ? 'macos' : process.platform === 'win32' ? 'windows' : process.platform}-${process.arch === 'arm' ? 'armv7' : process.arch}`;
    const result = runBuild(directory);
    assert.match(result.stderr, /spawnSync git ENOENT/);
    assert.ok((await stat(join(directory, '.build/sdl/native', target))).isDirectory());
});

if (process.platform === 'linux') {
    for (const target of ['windows-x64', 'windows-arm64']) {
        test(`public SDL build entry requires an explicit compiler for Linux to ${target}`, async t => {
            const directory = await buildFixture(t);
            const result = runBuild(directory, {CRISP_BASIC_TARGET: target});
            assert.match(result.stderr, new RegExp(`Set CC explicitly.*${target}.*Linux`));
            await assertNoBuild(directory);
        });

        test(`public SDL build entry reaches the desktop builder for Linux to ${target}`, async t => {
            const directory = await buildFixture(t);
            const compiler = target === 'windows-x64' ? 'x86_64-w64-mingw32-gcc' : 'aarch64-w64-mingw32-clang';
            const result = runBuild(directory, {CRISP_BASIC_TARGET: target, CC: compiler});
            assert.match(result.stderr, /spawnSync git ENOENT/);
            assert.ok((await stat(join(directory, '.build/sdl/native', target, 'dependencies'))).isDirectory());
        });
    }

    test('public SDL build entry preserves the explicit compiler requirement for Linux CPU cross-builds', async t => {
        const directory = await buildFixture(t);
        const target = process.arch === 'arm64' ? 'linux-x64' : 'linux-arm64';
        const result = runBuild(directory, {CRISP_BASIC_TARGET: target});
        assert.match(result.stderr, /Set CC explicitly when cross-compiling the full SDL host/);
        await assertNoBuild(directory);
    });
}

test('public bundle help lists every native SDL architecture and the macOS package lifetime', () => {
    const result = spawnSync(process.execPath, [join(root, 'bin/crispbasic.mjs'), 'bundle', '--help'], {
        encoding: 'utf8', timeout: 10000
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    for (const target of ['linux-x64', 'linux-arm64', 'linux-armv7', 'macos-x64', 'macos-arm64', 'windows-x64', 'windows-arm64', 'web']) {
        assert.match(result.stdout, new RegExp(`\\b${target}\\b`));
    }
    assert.match(result.stdout, /Linux\/Windows executables extract privately/);
    assert.match(result.stdout, /macOS applications stay in their extracted \.app directory/);
});
