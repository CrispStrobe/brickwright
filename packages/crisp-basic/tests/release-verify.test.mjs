// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {resolveNpmCommand, verifyRelease} from '../scripts/verify-release.mjs';

const requiredFiles = ['LICENSE', 'THIRD-PARTY-NOTICES.md', 'README.md', 'COMPILER.md',
    'PLATFORM-SUPPORT.md', 'index.mjs', 'browser.mjs', 'bin/crispbasic.mjs', 'src/capabilities.mjs', 'src/compiler/index.mjs'];

async function fixture(t, changes = {}) {
    const root = await mkdtemp(path.join(tmpdir(), 'crispbasic release-verify-'));
    t.after(() => rm(root, {recursive: true, force: true}));
    const pkg = {name: 'release-fixture', version: '0.2.0', license: 'BSD-3-Clause', type: 'module',
        main: './index.mjs', bin: {crispbasic: './bin/crispbasic.mjs'},
        exports: {'.': './index.mjs', './host': './src/host.mjs'}, ...changes};
    for (const file of [...requiredFiles, 'src/host.mjs']) {
        await mkdir(path.dirname(path.join(root, file)), {recursive: true});
        await writeFile(path.join(root, file), 'fixture\n');
    }
    await writeFile(path.join(root, 'package.json'), JSON.stringify(pkg));
    return {root, pkg};
}

function initializeGit(root) {
    const git = (...args) => execFileSync('git', ['-C', root, ...args], {encoding: 'utf8', stdio: 'pipe'});
    git('init');
    git('add', '.');
    git('-c', 'user.name=Release Verification Tests', '-c', 'user.email=tests@example.invalid',
        '-c', 'commit.gpgsign=false', 'commit', '-m', 'Fixture baseline');
}

function nodeImport(root, specifier = 'release-fixture') {
    const source = `try {
        const module = await import(process.argv[1]);
        console.log(JSON.stringify({value: module.default}));
    } catch (error) {
        console.log(JSON.stringify({code: error.code}));
        process.exitCode = 1;
    }`;
    const child = spawnSync(process.execPath, ['--input-type=module', '--eval', source, specifier],
        {cwd: root, encoding: 'utf8', timeout: 10000});
    assert.ifError(child.error);
    return {status: child.status, ...JSON.parse(child.stdout)};
}

test('verifyRelease validates package metadata, legal docs, and npm pack tarball cleanliness', async () => {
    const report = await verifyRelease();
    assert.equal(report.status, 'passed', JSON.stringify(report.errors));
    assert.equal(report.license, 'BSD-3-Clause');
    assert.ok(report.pack && report.pack.entryCount > 20);
    assert.equal(report.errors.length, 0);
    assert.equal(report.scope, 'source-package-inventory');
    assert.equal(report.lifecycleScripts, 'disabled');
});

test('verifyRelease catches mismatched expectedVersion cleanly', async t => {
    const {root} = await fixture(t);
    const report = await verifyRelease({root, expectedVersion: '99.99.99'});
    assert.equal(report.status, 'failed');
    assert.ok(report.errors.some(e => e.includes('99.99.99')));
});

test('npm exclusions cannot hide advertised exports or required release documents', async t => {
    const {root} = await fixture(t);
    const excluded = ['src/host.mjs', 'src/capabilities.mjs', 'COMPILER.md', 'PLATFORM-SUPPORT.md', 'CHANGELOG.md'];
    await writeFile(path.join(root, 'CHANGELOG.md'), '# Changelog\n');
    await writeFile(path.join(root, '.npmignore'), excluded.join('\n') + '\n');
    const report = await verifyRelease({root});
    assert.equal(report.status, 'failed');
    for (const file of excluded) assert.ok(report.errors.includes(`npm pack tarball missing required entry: ${file}`),
        JSON.stringify(report.errors));
});

test('conditional export arrays and blocked null exports preserve their package file requirements', async t => {
    const {root} = await fixture(t, {exports: {'.': {import: './index.mjs', default: './browser.mjs'},
        './host': [null, './src/host.mjs'], './blocked': null}});
    await writeFile(path.join(root, 'index.mjs'), 'export default "main";\n');
    await writeFile(path.join(root, 'src/host.mjs'), 'export default "host";\n');
    assert.equal((await verifyRelease({root})).status, 'passed');
    assert.deepEqual(nodeImport(root), {status: 0, value: 'main'});
    assert.deepEqual(nodeImport(root, 'release-fixture/host'), {status: 0, value: 'host'});
    assert.deepEqual(nodeImport(root, 'release-fixture/blocked'), {status: 1, code: 'ERR_PACKAGE_PATH_NOT_EXPORTED'});
});

test('malformed export maps fail verification and actual Node package resolution', async t => {
    const cases = [
        {exports: {'.': './index.mjs', default: './browser.mjs'}, code: 'ERR_INVALID_PACKAGE_CONFIG', message: 'mix subpath and condition'},
        {exports: {'.': {'.': './index.mjs'}}, code: 'ERR_PACKAGE_PATH_NOT_EXPORTED', message: 'nested subpath maps'},
        {exports: {0: './browser.mjs', default: './index.mjs'}, code: 'ERR_INVALID_PACKAGE_CONFIG', message: 'numeric condition keys'},
        {exports: {'.': {node: {'1.5': './browser.mjs', default: './index.mjs'}}}, code: 'ERR_INVALID_PACKAGE_CONFIG', message: 'numeric condition keys'}
    ];
    for (const item of cases) {
        const {root} = await fixture(t, {exports: item.exports});
        await writeFile(path.join(root, 'index.mjs'), 'export default "main";\n');
        const imported = nodeImport(root);
        assert.deepEqual(imported, {status: 1, code: item.code});
        const report = await verifyRelease({root});
        assert.equal(report.status, 'failed');
        assert.ok(report.errors.some(error => error.includes(item.message)), JSON.stringify(report.errors));
    }
});

test('literal export filenames cannot use URL decoding or fragment syntax to pass inventory checks', async t => {
    for (const [target, code] of [
        ['./src/%2e%2e/outside.mjs', 'ERR_INVALID_PACKAGE_TARGET'],
        ['./src%2fhost.mjs', 'ERR_INVALID_MODULE_SPECIFIER'],
        ['./src/host.mjs#fragment', 'ERR_MODULE_NOT_FOUND']
    ]) {
        const {root} = await fixture(t, {exports: {'.': target}});
        const literal = path.join(root, target);
        await mkdir(path.dirname(literal), {recursive: true});
        await writeFile(literal, 'export default "literal file";\n');
        if (target.includes('#')) await rm(path.join(root, 'src/host.mjs'));
        assert.deepEqual(nodeImport(root), {status: 1, code});
        const report = await verifyRelease({root});
        assert.equal(report.status, 'failed');
        assert.ok(report.errors.some(error => error.includes('without percent or hash characters')),
            JSON.stringify(report.errors));
    }
});

test('legal root conditions, nested conditions and fallback arrays still resolve in Node', async t => {
    for (const exports of [
        {browser: './browser.mjs', node: {import: './index.mjs', default: './browser.mjs'}},
        [null, {node: [null, './index.mjs']}],
        {'01': './browser.mjs', '4294967295': './browser.mjs', default: './index.mjs'}
    ]) {
        const {root} = await fixture(t, {exports});
        await writeFile(path.join(root, 'index.mjs'), 'export default "main";\n');
        assert.deepEqual(nodeImport(root), {status: 0, value: 'main'});
        const report = await verifyRelease({root});
        assert.equal(report.status, 'passed', JSON.stringify(report.errors));
    }
});

test('invalid package references fail as diagnostics instead of escaping the root or throwing', async t => {
    const {root} = await fixture(t, {main: '../outside.mjs', bin: {bad: 42},
        exports: {'.': './index.mjs', './outside': './src/../../outside.mjs', './invalid': true, './bare': 'browser.mjs'}});
    const report = await verifyRelease({root});
    assert.equal(report.status, 'failed');
    for (const value of ['../outside.mjs', '42', './src/../../outside.mjs', 'true'])
        assert.ok(report.errors.some(error => error.includes('package-relative file') && error.includes(value)),
            JSON.stringify(report.errors));
    assert.ok(report.errors.some(error => error.includes('export target must start with ./') && error.includes('browser.mjs')));
});

test('main and bin files must exist and contain bytes before packaging', async t => {
    const {root} = await fixture(t);
    await rm(path.join(root, 'index.mjs'));
    await writeFile(path.join(root, 'bin/crispbasic.mjs'), '');
    const report = await verifyRelease({root});
    assert.equal(report.status, 'failed');
    assert.ok(report.errors.includes('package.json referenced file missing or empty: ./index.mjs'));
    assert.ok(report.errors.includes('package.json referenced file missing or empty: ./bin/crispbasic.mjs'));
    assert.ok(report.errors.includes('npm pack tarball required entry is empty: bin/crispbasic.mjs'));
});

test('nested environment files cannot enter an otherwise valid npm package', async t => {
    const {root} = await fixture(t);
    await writeFile(path.join(root, 'src/.env.local'), 'DUMMY=fixture\n');
    const report = await verifyRelease({root});
    assert.equal(report.status, 'failed');
    assert.ok(report.errors.includes('npm pack tarball includes forbidden path: src/.env.local'));
});

test('verification does not execute package hooks, mutate metadata, or leave an archive in the checkout', async t => {
    const {root} = await fixture(t, {scripts: {prepack: 'node mutate.cjs', prepare: 'node mutate.cjs', postpack: 'node mutate.cjs'}});
    await writeFile(path.join(root, 'mutate.cjs'),
        "require('node:fs').writeFileSync('HOOK_RAN', 'unexpected mutation');\n");
    const before = await readFile(path.join(root, 'package.json'));
    const report = await verifyRelease({root});
    assert.equal(report.status, 'passed', JSON.stringify(report.errors));
    assert.equal(report.lifecycleScripts, 'disabled');
    assert.deepEqual(await readFile(path.join(root, 'package.json')), before);
    assert.ok(!(await readdir(root)).includes('HOOK_RAN'));
    assert.ok(!(await readdir(root)).some(file => file.endsWith('.tgz')));
});

test('project npm configuration cannot re-enable package hooks or select their execution shell', async t => {
    const {root} = await fixture(t, {scripts: {prepare: 'node mutate.cjs'}});
    await writeFile(path.join(root, 'mutate.cjs'),
        "require('node:fs').writeFileSync('HOOK_RAN', 'unexpected mutation');\n");
    await writeFile(path.join(root, '.npmrc'), [
        'ignore-scripts=false',
        'foreground-scripts=true',
        'script-shell=crispbasic-nonexistent-hook-shell',
        'node-options=--require=./mutate.cjs'
    ].join('\n') + '\n');
    const before = await readFile(path.join(root, '.npmrc'));
    const report = await verifyRelease({root});
    assert.equal(report.status, 'passed', JSON.stringify(report.errors));
    assert.ok(!(await readdir(root)).includes('HOOK_RAN'));
    assert.deepEqual(await readFile(path.join(root, '.npmrc')), before);
});

test('hook suppression works with spaces in the temporary-directory path', async t => {
    const {root} = await fixture(t, {scripts: {prepare: 'node mutate.cjs'}});
    await writeFile(path.join(root, 'mutate.cjs'),
        "require('node:fs').writeFileSync('HOOK_RAN', 'unexpected mutation');\n");
    const scratch = path.join(root, 'temporary cache directory');
    await mkdir(scratch);
    const script = fileURLToPath(new URL('../scripts/verify-release.mjs', import.meta.url));
    const source = `import {verifyRelease} from ${JSON.stringify(new URL('../scripts/verify-release.mjs', import.meta.url).href)};
        console.log(JSON.stringify(await verifyRelease({root: process.argv[1]})));`;
    const child = spawnSync(process.execPath, ['--input-type=module', '--eval', source, root], {
        cwd: path.dirname(script), encoding: 'utf8', timeout: 60000,
        env: {...process.env, TMPDIR: scratch, TMP: scratch, TEMP: scratch}
    });
    assert.ifError(child.error);
    assert.equal(child.status, 0, child.stderr);
    const report = JSON.parse(child.stdout);
    assert.equal(report.status, 'passed', JSON.stringify(report.errors));
    assert.ok(!(await readdir(root)).includes('HOOK_RAN'));
    assert.ok(!(await readdir(scratch)).some(name => name.startsWith('crispbasic-npm-cache-')));
});

test('requested git cleanliness accepts a clean checkout and rejects untracked source changes', async t => {
    const {root} = await fixture(t);
    initializeGit(root);
    const clean = await verifyRelease({root, requireCleanGit: true});
    assert.equal(clean.status, 'passed', JSON.stringify(clean.errors));
    assert.equal(clean.gitClean, true);
    await writeFile(path.join(root, 'untracked.txt'), 'uncommitted source\n');
    const dirty = await verifyRelease({root, requireCleanGit: true});
    assert.equal(dirty.status, 'failed');
    assert.equal(dirty.gitClean, false);
    assert.ok(dirty.errors.some(error => error.includes('git working tree is dirty:') && error.includes('untracked.txt')));
});

test('requested git cleanliness fails closed outside a repository', async t => {
    const {root} = await fixture(t);
    const report = await verifyRelease({root, requireCleanGit: true});
    assert.equal(report.status, 'failed');
    assert.equal(report.gitClean, false);
    assert.ok(report.errors.some(error => error.includes('cannot verify clean git working tree')));
});

test('version validation rejects empty identifiers and prerelease numeric leading zeros', async t => {
    for (const version of ['0.2.0-01', '0.2.0-rc.01', '0.2.0-a..b', '0.2.0+build..3']) {
        const {root} = await fixture(t, {version});
        const report = await verifyRelease({root});
        assert.equal(report.status, 'failed', version);
        assert.ok(report.errors.includes(`package.json invalid semver version: ${version}`));
    }
    const {root} = await fixture(t, {version: '0.2.0-rc.1+build.001'});
    const report = await verifyRelease({root, expectedVersion: '0.2.0-rc.1+build.001'});
    assert.equal(report.status, 'passed', JSON.stringify(report.errors));
});

test('release mode requires the exact requested changelog heading instead of an Unreleased placeholder', async t => {
    const {root} = await fixture(t);
    const options = {root, expectedVersion: '0.2.0', requireChangelog: true};
    const missing = await verifyRelease(options);
    assert.equal(missing.status, 'failed');
    assert.ok(missing.errors.includes('CHANGELOG.md is required for release cuts'));
    for (const content of ['# Changelog\n## [Unreleased]\nTBD\n',
        '# Changelog\nRelease notes mention ## [0.2.0] in prose\n## [0.1.0]\nOld release\n']) {
        await writeFile(path.join(root, 'CHANGELOG.md'), content);
        const report = await verifyRelease(options);
        assert.equal(report.status, 'failed');
        assert.ok(report.errors.includes('CHANGELOG.md missing release section for [0.2.0]'));
    }
    await writeFile(path.join(root, 'CHANGELOG.md'), '# Changelog\r\n## [0.2.0] - 2026-12-02\r\nRelease notes\r\n');
    const report = await verifyRelease(options);
    assert.equal(report.status, 'passed', JSON.stringify(report.errors));
});

test('requireChangelog without an expected version still requires the package version heading', async t => {
    const {root} = await fixture(t);
    await writeFile(path.join(root, 'CHANGELOG.md'), '# Changelog\n## [Unreleased]\nTBD\n');
    const report = await verifyRelease({root, requireChangelog: true});
    assert.equal(report.status, 'failed');
    assert.ok(report.errors.includes('CHANGELOG.md missing release section for [0.2.0]'));
});

test('CLI refuses missing version values, unknown options, invalid versions and positional arguments', () => {
    const script = fileURLToPath(new URL('../scripts/verify-release.mjs', import.meta.url));
    for (const args of [['--version'], ['--require-clena-git'], ['--version', '0.2.0-01'], ['surprise']]) {
        const child = spawnSync(process.execPath, [script, '--json', ...args], {encoding: 'utf8', timeout: 10000});
        assert.equal(child.status, 1, JSON.stringify(child));
        const report = JSON.parse(child.stdout);
        assert.equal(report.status, 'failed');
        assert.equal(report.scope, 'source-package-inventory');
        assert.equal(report.errors.length, 1);
    }
});

test('Windows npm invocation runs the JavaScript CLI without interpreting spaces or shell characters', async () => {
    const npm = 'C:\\Node Tools & Tools\\node_modules\\npm\\bin\\npm-cli.js';
    const executable = 'C:\\Node Tools & Tools\\node.exe';
    const args = ['pack', '--cache', 'C:\\Temporary Files & Data\\npm'];
    const command = await resolveNpmCommand(args, {platform: 'win32', execPath: executable,
        env: {npm_execpath: npm}, isFile: candidate => candidate === npm});
    assert.equal(command.executable, executable);
    assert.deepEqual(command.args, [npm, ...args]);
    const fallback = await resolveNpmCommand(args, {platform: 'win32', execPath: executable,
        env: {npm_execpath: 'C:\\Bad\\npm.cmd', Path: 'C:\\Node Tools & Tools'}, isFile: candidate => candidate === npm});
    assert.deepEqual(fallback, command);
    await assert.rejects(resolveNpmCommand(args, {platform: 'win32', execPath: executable,
        env: {}, isFile: () => false}), /npm-cli\.js is unavailable/);
});
