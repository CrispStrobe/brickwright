#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copy this file to the clean host. All product code is loaded from the archive.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash, randomUUID} from 'node:crypto';
import {accessSync, constants, createReadStream, mkdirSync, mkdtempSync, readFileSync,
    readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {release, tmpdir} from 'node:os';
import {basename, delimiter, dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

const options = {archive: {type: 'string'}, sha256: {type: 'string'}, output: {type: 'string'},
    target: {type: 'string', default: 'linux-x64'}};
const {values} = parseArgs({options});
assert.ok(values.archive && /^[a-f0-9]{64}$/i.test(values.sha256 ?? '') && values.output,
    'Usage: node verify-linux-x64-install.mjs [--target linux-x64|linux-arm64] --archive FILE --sha256 HEX --output RECEIPT.json');
const target = values.target;
assert.ok(['linux-x64', 'linux-arm64'].includes(target), 'SDK target must be linux-x64 or linux-arm64');
assert.equal(process.platform, 'linux');
assert.equal(`linux-${process.arch}`, target, `requires a ${target} verification host`);
const archive = realpathSync(values.archive);
const receipt = resolve(values.output);
assert.notEqual(archive, receipt, 'The receipt must have its own path');

function toolPath(name) {
    const candidates = name.includes('/') ? [resolve(name)] :
        process.env.PATH.split(delimiter).filter(Boolean).map(dir => join(dir, name));
    for (const candidate of candidates) {
        try { accessSync(candidate, constants.X_OK); } catch { continue; }
        if (statSync(candidate).isFile()) return resolve(candidate);
    }
    throw new Error('Missing executable: ' + name);
}

async function digest(path) {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(path)) hash.update(chunk);
    return hash.digest('hex');
}

function run(executable, args, cwd, env, {status = 0, quiet = false} = {}) {
    const result = spawnSync(executable, args, {cwd, env, timeout: 120000, maxBuffer: 16 << 20});
    if (result.error) throw result.error;
    assert.equal(result.status, status,
        `${executable} ${args.join(' ')}: ${result.signal ?? result.status}\n${result.stderr}\n${result.stdout}`);
    if (quiet) assert.equal(result.stderr.length, 0, result.stderr.toString());
    return result.stdout;
}

function filesBelow(dir, parent = '') {
    const files = [];
    for (const entry of readdirSync(join(dir, parent), {withFileTypes: true})) {
        const name = join(parent, entry.name);
        if (entry.isDirectory()) files.push(...filesBelow(dir, name));
        else {
            assert.ok(entry.isFile(), 'Package entry must be a regular file: ' + name);
            files.push(name);
        }
    }
    return files;
}

function verifyContents(install, sha256sum, env) {
    const sums = readFileSync(join(install, 'SHA256SUMS'), 'utf8').trimEnd().split('\n');
    const entries = sums.map(line => {
        const match = line.match(/^[a-f0-9]{64} [ *](.+)$/);
        assert.ok(match, 'Invalid SHA256SUMS entry: ' + line);
        return match[1];
    });
    const files = filesBelow(install).filter(name => name !== 'SHA256SUMS').sort();
    assert.deepEqual(entries.sort(), files, 'SHA256SUMS must cover every payload exactly once');
    run(sha256sum, ['--check', '--strict', '--status', 'SHA256SUMS'], install, env);
    return files.length;
}

const compareVersions = (a, b) => a.localeCompare(b, 'en', {numeric: true});
function inspectELF(path, readelf, cwd, env) {
    const text = run(readelf, ['-W', '-h', '-V', '-n', '-d', path], cwd, env).toString();
    assert.match(text, /Class:\s+ELF64/);
    assert.match(text, target === 'linux-x64' ? /Machine:\s+Advanced Micro Devices X86-64/ : /Machine:\s+AArch64/);
    const needs = text.match(/(?:^|\n)Version needs section [^\n]*\n([\s\S]*?)(?:\n\n|$)/);
    const names = [...(needs?.[1] ?? '').matchAll(/Name: (GLIBC_[A-Za-z0-9_.]+)/g)].map(match => match[1]);
    const requiredGlibcVersions = [...new Set(names)].sort(compareVersions);
    const numeric = requiredGlibcVersions.filter(name => /^GLIBC_\d/.test(name));
    return {requiredGlibcVersions, maxGlibcSymbolVersion: numeric.at(-1)?.slice(6) ?? null,
        linuxAbiNote: text.match(/OS: Linux, ABI: ([\d.]+)/)?.[1] ?? null,
        needed: [...text.matchAll(/\(NEEDED\).*?\[([^\]]+)\]/g)].map(match => match[1])};
}

async function verify(temp) {
    const archiveSha256 = await digest(archive);
    assert.equal(archiveSha256, values.sha256.toLowerCase(), 'Archive SHA-256 mismatch');
    const tools = {node: process.execPath, cc: toolPath(process.env.CC || 'cc'),
        tar: toolPath('tar'), sha256sum: toolPath('sha256sum'), readelf: toolPath('readelf')};
    const env = {LANG: 'C', LC_ALL: 'C', PATH: [...new Set([dirname(tools.node), dirname(tools.cc), '/usr/bin', '/bin'])].join(delimiter),
        HOME: join(temp, 'home'), TMPDIR: join(temp, 'tmp'), XDG_DATA_HOME: join(temp, 'data'), XDG_RUNTIME_DIR: join(temp, 'session')};
    const unpack = join(temp, 'unpack'), work = join(temp, 'user project'), install = join(temp, 'Relocated SDK München');
    for (const dir of [env.HOME, env.TMPDIR, env.XDG_DATA_HOME, env.XDG_RUNTIME_DIR, unpack, work]) mkdirSync(dir, {mode: 0o700});
    const expectedRoot = `crispbasic-${target}`;
    const listing = run(tools.tar, ['--quoting-style=literal', '-tf', archive], work, env).toString().trimEnd().split('\n');
    for (const name of listing) {
        const parts = name.replace(/\/$/, '').split('/');
        assert.ok(parts[0] === expectedRoot && parts.every(p => p && p !== '..' && p !== '.'), 'Unexpected archive path: ' + name);
    }
    const types = run(tools.tar, ['--quoting-style=literal', '-tvf', archive], work, env).toString().trimEnd().split('\n');
    assert.ok(types.every(line => /^[-d]/.test(line)), 'Archive must contain only directories and regular files');
    run(tools.tar, ['--no-same-owner', '-xf', archive, '-C', unpack], work, env);
    renameSync(join(unpack, expectedRoot), install);
    rmSync(unpack, {recursive: true});
    const verifiedFiles = verifyContents(install, tools.sha256sum, env);
    const sdk = JSON.parse(readFileSync(join(install, 'SDK.json'), 'utf8'));
    assert.equal(sdk.target, target);
    const pack = `.build/sdl/native/${target}/runtime`;
    assert.equal(sdk.runtimePack.directory, pack, 'SDK must declare its default runtime directory');
    const runtimeFile = join(install, pack, 'runtime.json');
    const runtimeSha256 = await digest(runtimeFile);
    assert.equal(runtimeSha256, sdk.runtimePack.receiptSha256, 'SDK runtime receipt digest mismatch');
    const runtime = JSON.parse(readFileSync(runtimeFile, 'utf8'));
    assert.equal(runtime.target, target, 'Runtime target must match the SDK');
    assert.equal(runtime.architecture, process.arch);
    assert.equal(runtime.upstreamCommit, sdk.runtimePack.upstreamCommit);
    const notices = runtime.files.filter(file => file.path.startsWith('notices/'));
    assert.ok(notices.length && notices.every(file => file.bytes > 0), 'Runtime must include nonempty redistribution notices');
    for (const {path, sha256} of notices) {
        assert.ok(path.split('/').every(part => part && part !== '.' && part !== '..'), 'Invalid runtime notice path');
        assert.equal(await digest(join(install, pack, path)), sha256, 'Runtime notice digest: ' + path);
    }
    const ci = Object.fromEntries(['GITHUB_SHA', 'CANDIDATE_HEAD_SHA', 'CANDIDATE_BASE_SHA']
        .filter(key => process.env[key]).map(key => [key, process.env[key]]));
    if (ci.GITHUB_SHA) assert.equal(sdk.sourceCommit, ci.GITHUB_SHA, 'Archive must come from the tested checkout');

    const cli = join(install, 'bin/crispbasic');
    const fresh = join(work, 'edited source.bas'), app = join(work, 'compiled'), bundle = join(work, 'fresh-sdl');
    const source = 'sum%=0\nFOR i%=1 TO 7\nsum%+=i%\nNEXT\nPRINT "edited=";sum%\nEND\n';
    const editedOutput = Buffer.from('edited=28\r\n');
    const helloOutput = Buffer.from('Hello, CrispBASIC!\r\nThe answer is 42\r\n');
    writeFileSync(fresh, source);
    const compile = cc => ['compile', fresh, '--cc', cc, '--json', '-o', app];
    const build = JSON.parse(run(cli, compile(tools.cc), work, env));
    assert.equal(build.status, 'built');
    const compiledHash = await digest(app);
    assert.equal(build.artifacts[0].sha256, compiledHash);
    assert.deepEqual(run(app, [], work, env, {quiet: true}), editedOutput);
    const failure = JSON.parse(run(cli, compile(join(work, 'absent-cc')), work, env, {status: 1}));
    assert.equal(failure.error.code, 'toolchain-unavailable');
    assert.equal(await digest(app), compiledHash, 'A failed rebuild changed the previous executable');
    run(cli, ['bundle', fresh, '--target', target, '-o', bundle], work, env);
    const sdlEnv = {...env, PATH: '', SDL_VIDEODRIVER: 'dummy', SDL_RENDER_DRIVER: 'software',
        SDL_AUDIODRIVER: 'dummy', CRISP_BASIC_VDU_STDOUT: '1', CRISP_BASIC_BATCH: '1'};
    const sample = join(install, 'examples/hello-sdl');
    assert.deepEqual(run(sample, [], work, sdlEnv, {quiet: true}), helloOutput);
    assert.deepEqual(run(bundle, [], work, sdlEnv, {quiet: true}), editedOutput);
    assert.deepEqual(readdirSync(env.TMPDIR), [], 'Temporary compiler/bundle files remained after execution');

    const runtimeElfs = filesBelow(join(install, pack)).filter(name =>
        ['launcher', 'bbcsdl'].includes(name) || /\.so(?:\.|$)/.test(name));
    const binaries = Object.fromEntries(runtimeElfs.map(name => [join(pack, name), join(install, pack, name)]));
    Object.assign(binaries, {'examples/hello-sdl': sample, 'fresh-sdl': bundle, compiled: app});
    const elfs = {};
    for (const [name, path] of Object.entries(binaries))
        elfs[name] = {sha256: await digest(path), ...inspectELF(path, tools.readelf, work, env)};
    const packageFloor = Object.entries(elfs).filter(([name]) => name !== 'compiled' && name !== 'fresh-sdl')
        .map(([, elf]) => elf.maxGlibcSymbolVersion).filter(Boolean).sort(compareVersions).at(-1);
    assert.ok(packageFloor, 'No glibc version requirements found in the package');
    const glibc = process.report.getReport().header.glibcVersionRuntime;
    assert.ok(glibc && compareVersions(glibc, packageFloor) >= 0, 'Host glibc must satisfy the ELF requirements');
    const toolIdentities = {};
    for (const [name, path] of Object.entries(tools)) {
        toolIdentities[name] = {path: realpathSync(path), sha256: await digest(path),
            version: run(path, ['--version'], work, env).toString().split('\n')[0],
            role: name === 'node' ? 'external CLI runtime' : name === 'cc' ? 'external C compiler' : 'qualification tool'};
    }
    return {schemaVersion: 1, status: 'passed', target: sdk.target, ci,
        host: {osRelease: readFileSync('/etc/os-release', 'utf8'), kernel: release(), architecture: process.arch, glibc},
        archive: {name: basename(archive), bytes: statSync(archive).size, sha256: archiveSha256,
            verifiedFiles, sumsSha256: await digest(join(install, 'SHA256SUMS'))},
        sdk: {sourceCommit: sdk.sourceCommit, sourceTree: sdk.sourceTree, version: sdk.version, sha256: await digest(join(install, 'SDK.json'))},
        runtime: {receiptSha256: runtimeSha256, upstreamCommit: runtime.upstreamCommit, systemDependencies: runtime.systemDependencies,
            notices: notices.map(({path, sha256}) => ({path, sha256}))},
        verifierSha256: await digest(fileURLToPath(import.meta.url)), tools: toolIdentities,
        installDirectory: basename(install), packageMaxGlibcSymbolVersion: packageFloor, elfs,
        samples: {packaged: {sourceSha256: await digest(join(install, 'examples/hello.bas')), stdout: helloOutput.toString(), stderr: '', exitCode: 0},
            edited: {source, sourceSha256: await digest(fresh), generatedCSha256: await digest(build.c), stdout: editedOutput.toString(), stderr: '', exitCode: 0}},
        missingCompiler: {code: failure.error.code, preservedExecutableSha256: compiledHash}};
}

const temp = mkdtempSync(join(tmpdir(), 'crisp-install-'));
try {
    const report = await verify(temp);
    mkdirSync(dirname(receipt), {recursive: true});
    const pending = receipt + '.' + randomUUID() + '.tmp';
    try {
        writeFileSync(pending, JSON.stringify(report, null, 2) + '\n', {flag: 'wx'});
        renameSync(pending, receipt);
    } finally { rmSync(pending, {force: true}); }
    console.log(`${target} install verified: ${receipt}`);
} finally { rmSync(temp, {recursive: true, force: true}); }
