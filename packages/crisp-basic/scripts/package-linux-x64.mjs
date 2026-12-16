// SPDX-License-Identifier: BSD-3-Clause
// Stage a native C99 frontend and its full Linux SDL companion from committed inputs.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chmodSync, copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
    realpathSync, renameSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {basename, dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {linuxSDLBuildInputs, linuxSDLDependencies, linuxSDLSourceNotices,
    sdlNativeTarget, verifySDLNativeBinary} from './sdl-native-targets.mjs';

const repo = fileURLToPath(new URL('..', import.meta.url));
const git = (...args) => execFileSync('git', args, {cwd: repo, maxBuffer: 32 << 20});
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const sourceFiles = ['bin', 'src', 'index.mjs', 'browser.mjs', 'package.json', 'LICENSE',
    'THIRD-PARTY-NOTICES.md', 'scripts/native-targets.mjs', 'scripts/sdl-native-targets.mjs',
    'sdl/upstream.lock.json', 'ide/libraries.lock.json', 'ide/upstream.lock.json',
    'examples/hello.bas', 'docs/linux-x64-install.md'];

function stageRuntime(from, sdk, sourceCommit, target) {
    const packPath = `.build/sdl/native/${target.name}/runtime`;
    const pack = realpathSync(from);
    const read = name => {
        const path = join(pack, name);
        assert.equal(realpathSync(path), path, 'expected an ordinary runtime input: ' + name);
        assert.ok(statSync(path).isFile(), 'expected a runtime file: ' + name);
        return readFileSync(path);
    };
    const receiptBytes = read('runtime.json');
    const receipt = JSON.parse(receiptBytes);
    const lock = JSON.parse(readFileSync(join(sdk, 'sdl/upstream.lock.json'))).bbcSDL;
    assert.equal(receipt.target, target.name);
    assert.equal(receipt.architecture, target.architecture);
    assert.equal(receipt.upstreamCommit, lock.commit, 'runtime must use the SDK’s pinned BBCSDL source');
    const expectedInputs = Object.fromEntries(linuxSDLBuildInputs.map(path =>
        [path, hash(git('show', sourceCommit + ':' + path))]));
    assert.deepEqual(receipt.localInputs, expectedInputs, 'runtime build inputs differ; rebuild the base Linux SDL pack');
    assert.equal(receipt.launcher?.path, 'launcher');
    const required = ['bbcsdl', 'libstb.so', 'notices/BBCSDL-LICENSE.txt', 'notices/CrispBASIC-LICENSE.txt',
        ...linuxSDLDependencies.flatMap(dep => [dep.library, 'notices/' + dep.package + '.txt']),
        ...linuxSDLSourceNotices.map(name => 'notices/upstream/' + name)];
    assert.deepEqual(receipt.files.map(f => f.path).sort(), required.sort(), 'expected the base Linux SDL pack');
    const destination = join(sdk, packPath);
    mkdirSync(destination, {recursive: true});
    for (const entry of [...receipt.files, receipt.launcher]) {
        const bytes = read(entry.path);
        assert.equal(hash(bytes), entry.sha256, 'runtime digest: ' + entry.path);
        if (!entry.path.startsWith('notices/')) verifySDLNativeBinary(bytes, target);
        if (entry.path.startsWith('notices/')) assert.ok(bytes.length, 'empty notice: ' + entry.path);
        let original;
        if (entry.path.startsWith('notices/upstream/')) original = entry.path.slice('notices/upstream/'.length);
        if (entry.path === 'notices/BBCSDL-LICENSE.txt') original = 'licence.txt';
        if (original) assert.equal(entry.sha256, lock.files.find(f => f.path === original)?.sha256, original);
        if (entry.path === 'notices/CrispBASIC-LICENSE.txt')
            assert.deepEqual(bytes, readFileSync(join(sdk, 'LICENSE')));
        const out = join(destination, entry.path);
        mkdirSync(dirname(out), {recursive: true});
        writeFileSync(out, bytes, {mode: ['bbcsdl', 'launcher'].includes(entry.path) ? 0o755 : 0o644});
    }
    writeFileSync(join(destination, 'runtime.json'), receiptBytes);
    return {directory: packPath, receiptSha256: hash(receiptBytes), upstreamCommit: lock.commit,
        systemDependencies: receipt.systemDependencies};
}

function sums(directory, relative = '') {
    const lines = [];
    for (const namePart of readdirSync(join(directory, relative)).sort()) {
        const name = join(relative, namePart);
        const entry = lstatSync(join(directory, name));
        if (entry.isDirectory()) lines.push(...sums(directory, name));
        else {
            assert.ok(entry.isFile(), 'expected a regular SDK file: ' + name);
            lines.push(hash(readFileSync(join(directory, name))) + '  ' + name + '\n');
        }
    }
    return lines;
}

function packageSDK(runtimePack, output, target) {
    assert.ok(process.platform === 'linux' && process.arch === target.architecture,
        `requires a ${target.name} packaging host`);
    const sourceCommit = git('rev-parse', 'HEAD').toString().trim();
    const sourceTree = git('rev-parse', sourceCommit + '^{tree}').toString().trim();
    if (!output.endsWith('.tar.gz')) throw new Error('SDK output must be a .tar.gz archive');
    mkdirSync(dirname(output), {recursive: true});
    const stage = mkdtempSync(join(dirname(output), '.sdk-'));
    try {
        const sdk = join(stage, `crispbasic-${target.name}`);
        mkdirSync(sdk);
        const source = git('archive', sourceCommit, '--', ...sourceFiles);
        execFileSync('tar', ['-xf', '-', '-C', sdk], {input: source});
        const cli = join(sdk, 'bin/crispbasic');
        copyFileSync(join(sdk, 'bin/crispbasic.mjs'), cli);
        chmodSync(cli, 0o755);
        const pkg = JSON.parse(readFileSync(join(sdk, 'package.json')));
        const runtimePackInfo = stageRuntime(runtimePack, sdk, sourceCommit, target);
        // Exercise the staged CLI and its default pack discovery before sealing the SDK.
        execFileSync(process.execPath, [cli, 'bundle', 'examples/hello.bas', '--target', target.name,
            '-o', 'examples/hello-sdl'], {cwd: sdk});
        const manifest = {schemaVersion: 1, target: target.name, version: pkg.version, sourceCommit, sourceTree,
            runtimePack: runtimePackInfo, sample: 'examples/hello-sdl',
            dependencies: {frontend: 'Bundled CrispBASIC native C99 frontend (BSD-3-Clause)',
                node: 'External, ' + pkg.engines.node + ', required by the frontend',
                cToolchain: 'External hosted C99 compiler, assembler, linker, libc development files and libm',
                sdl: 'Bundled BBCSDL (Zlib), libstb and SDL2/SDL_ttf/SDL_net with redistribution notices',
                notices: runtimePackInfo.directory + '/notices'}};
        writeFileSync(join(sdk, 'SDK.json'), JSON.stringify(manifest, null, 2) + '\n');
        writeFileSync(join(sdk, 'SHA256SUMS'), sums(sdk).join(''));
        const archive = join(stage, 'sdk.tar.gz');
        execFileSync('tar', ['--sort=name', '--mtime=@0', '--owner=0', '--group=0', '--numeric-owner',
            '--mode=u+rwX,go+rX,go-w', '-czf', archive, '-C', stage, basename(sdk)]);
        const digest = hash(readFileSync(archive));
        renameSync(archive, output);
        console.log(digest + '  ' + basename(output));
    } finally {
        rmSync(stage, {recursive: true, force: true});
    }
}

try {
    const {values} = parseArgs({options: {'runtime-pack': {type: 'string'}, output: {type: 'string'},
        target: {type: 'string', default: 'linux-x64'}}});
    if (!values['runtime-pack'] || !values.output) throw new Error(
        'Usage: node scripts/package-linux-x64.mjs [--target linux-x64|linux-arm64] --runtime-pack DIR --output SDK.tar.gz');
    if (!['linux-x64', 'linux-arm64'].includes(values.target))
        throw new Error('SDK target must be linux-x64 or linux-arm64');
    packageSDK(resolve(values['runtime-pack']), resolve(values.output), sdlNativeTarget(values.target));
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
