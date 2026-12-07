#!/usr/bin/env node
// Reproducible source inputs; output depends on the selected host toolchain.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {patchUpstream} from '../native/patch-upstream.mjs';
import {hostNativeTarget, nativeTarget, verifyNativeBinary} from './native-targets.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const build = join(root, '.build');
const target = nativeTarget(process.env.CRISP_BASIC_TARGET || hostNativeTarget());
const cross = target.name !== hostNativeTarget();
const work = join(build, 'native', target.name);
const output = cross ? join(build, 'targets', target.name) : build;
const checkout = process.env.CRISP_BASIC_UPSTREAM ? resolve(process.env.CRISP_BASIC_UPSTREAM) : join(build, 'BBCSDL');
const lock = JSON.parse(readFileSync(join(root, 'upstream.lock.json'), 'utf8')).bbcSDL;
const executable = value => value.includes('/') ? resolve(value) : value;
const cc = executable(process.env.CC || (target.platform === 'darwin' ? 'cc' : 'gcc'));
const nasm = executable(process.env.NASM || 'nasm');
const {architecture} = target;
// Linux targets need a Linux host (GNU toolchain, optional cross compiler).
// macos-arm64 is built natively with Apple clang; it is not cross-compiled.
if (target.platform === 'linux' && process.platform !== 'linux') {
    throw new Error('Linux native targets require a Linux build host; on macOS arm64 build macos-arm64.');
}
if (target.platform === 'darwin' && process.platform !== 'darwin') {
    throw new Error('The macos-arm64 native target requires a macOS build host.');
}
if (cross && !process.env.CC) throw new Error('Cross-building requires an explicit CC for CRISP_BASIC_TARGET=' + target.name);
for (const folder of [build, output, work, join(work, 'src'), join(work, 'include'), join(build, 'tmp')]) {
    mkdirSync(folder, {recursive: true});
}
const env = {...process.env, TMPDIR: join(build, 'tmp')};
const run = (command, args, options = {}) => execFileSync(command, args, {
    cwd: work, env, stdio: 'inherit', ...options
});
try {
    run(cc, ['--version'], {stdio: 'pipe'});
    if (target.nasm) run(nasm, ['--version'], {stdio: 'pipe'});
} catch {
    throw new Error(target.nasm ?
        'Install GCC and NASM, or set CC and NASM to their executable paths.' :
        'Install GCC and GNU binutils, or set CC to the compiler executable for ' + target.name + '.');
}
if (!existsSync(join(checkout, '.git'))) {
    if (process.env.CRISP_BASIC_UPSTREAM) throw new Error('CRISP_BASIC_UPSTREAM must name a BBCSDL git checkout.');
    run('git', ['clone', '--filter=blob:none', '--no-checkout', lock.repository, checkout]);
}
const git = args => execFileSync('git', ['-C', checkout, ...args], {env, maxBuffer: 8 << 20});
try { git(['cat-file', '-e', lock.commit + '^{commit}']); }
catch { run('git', ['-C', checkout, 'fetch', 'origin', lock.commit]); }
const revision = git(['rev-parse', lock.commit + '^{commit}']).toString().trim();
if (revision !== lock.commit) throw new Error('BBCSDL commit verification failed.');
for (const file of lock.files) {
    const bytes = git(['show', lock.commit + ':' + file.path]);
    const actual = createHash('sha256').update(bytes).digest('hex');
    if (actual !== file.sha256) throw new Error('BBCSDL SHA-256 mismatch: ' + file.path);
    const output = join(work, file.path);
    mkdirSync(dirname(output), {recursive: true});
    writeFileSync(output, patchUpstream(file.path, bytes.toString('utf8'), {platform: target.platform}));
}
const librariesLock = JSON.parse(readFileSync(join(root, 'native', 'libraries.lock.json'), 'utf8')).bbcSDL;
if (librariesLock.commit !== lock.commit) throw new Error('BBCSDL library lock commit mismatch.');
const libFiles = git(['ls-tree', '-r', '--name-only', lock.commit, 'lib']).toString('utf8').trim().split('\n').filter(Boolean);
const lockedLibraries = new Map(librariesLock.files.map(file => [file.path, file.sha256]));
const basicLibraries = libFiles.filter(path => path.endsWith('.bbc'));
if (lockedLibraries.size !== librariesLock.files.length ||
    JSON.stringify([...lockedLibraries.keys()].sort()) !== JSON.stringify(basicLibraries.slice().sort())) {
    throw new Error('BBCSDL library lock must cover every standard BASIC library exactly once.');
}
const libraryOutput = join(output, 'lib');
rmSync(libraryOutput, {recursive: true, force: true});
mkdirSync(libraryOutput, {recursive: true});
for (const libPath of libFiles) {
    const bytes = git(['show', lock.commit + ':' + libPath]);
    if (lockedLibraries.has(libPath)) {
        const actual = createHash('sha256').update(bytes).digest('hex');
        if (actual !== lockedLibraries.get(libPath)) throw new Error('BBCSDL SHA-256 mismatch: ' + libPath);
    }
    // Preserve the pinned fonts, databases and documentation alongside the
    // BASIC libraries; adding the library lock must not remove existing assets.
    const outLib = join(output, libPath);
    mkdirSync(dirname(outLib), {recursive: true});
    writeFileSync(outLib, bytes);
}
writeFileSync(join(libraryOutput, 'BBCSDL-LICENSE.txt'), readFileSync(join(work, 'licence.txt')));
const includes = ['-I', join(work, 'include')];
const core = ['bbmain', 'bbexec', 'bbeval'];
const {assemblerSource, dataSource} = target;
const host = [assemblerSource, 'bbccos', 'bbccon'];
const objects = [];
for (const name of [...core, ...host]) {
    const object = join(work, name + '.o');
    const flags = core.includes(name) ? ['-O2', '-ffast-math', '-fno-finite-math-only'] : ['-Os'];
    if (name === 'bbeval') flags.push('-fmath-errno');
    // Upstream's ARMHF switch belongs to the SYS argument packer only.
    // Defining it for bbccon would enable its obsolete soft-float fallback,
    // corrupting subsequent floating arguments when the first is zero.
    if (target.name === 'linux-armv7' && name === 'bbexec') flags.push('-DARMHF');
    const darwinFlags = target.platform === 'darwin' ?
        // Apple clang warns on upstream idioms GCC accepts; keep output readable.
        ['-Wno-unknown-warning-option', '-Wno-deprecated-declarations'] : [];
    run(cc, ['-Wall', '-Wno-array-bounds', '-Wno-unused-result', ...darwinFlags, ...target.flags, ...includes, ...flags,
        '-c', join(work, 'src', name + '.c'), '-o', object]);
    objects.push(object);
}
const data = join(work, 'bbdata.o');
if (!target.nasm) {
    // The upstream rpi64 console makefile converts Mach-O symbol spelling to
    // ELF before assembling. The exact transformation is in patchUpstream.
    run(cc, [...target.flags, '-c', join(work, 'src', dataSource), '-o', data]);
} else {
    run(nasm, ['-f', 'elf64', join(work, 'src', dataSource), '-o', data]);
}
objects.push(data);
const hostObject = join(work, 'crispbasic.o');
run(cc, ['-Wall', '-Wextra', '-O2', ...target.flags, ...includes, '-c', join(root, 'native', 'crispbasic.c'), '-o', hostObject]);
objects.push(hostObject);
const binary = join(output, 'crispbasic-native');
// The darwin receipt names the SDK and OS it was linked against. Apple clang
// embeds LC_BUILD_VERSION and an ad-hoc code signature, so the hash is a
// record of this build, not a cross-machine reproducibility claim.
function darwinToolchain() {
    const text = (command, args) => {
        try { return execFileSync(command, args, {env, encoding: 'utf8'}).trim(); } catch { return null; }
    };
    return {
        sdkVersion: text('xcrun', ['--show-sdk-version']),
        sdkPath: text('xcrun', ['--show-sdk-path']),
        osVersion: text('sw_vers', ['-productVersion']),
        deploymentTarget: process.env.MACOSX_DEPLOYMENT_TARGET || null,
        codeSignature: 'ad-hoc (linker)',
        reproducible: false
    };
}
// macOS: libdl/libm/pthread live in libSystem and there is no librt; the
// linker ad-hoc signs arm64 output, as Apple Silicon requires.
run(cc, [...target.flags, ...objects, ...(target.platform === 'darwin' ?
    ['-lm'] : ['-ldl', '-lm', '-lrt', '-pthread', '-Wl,-z,noexecstack']), '-o', binary]);
verifyNativeBinary(readFileSync(binary), target);
writeFileSync(join(output, 'BBCSDL-LICENSE.txt'), readFileSync(join(work, 'licence.txt')));
writeFileSync(join(output, 'native-build.json'), JSON.stringify({
    version: 1, backend: 'bbcsdl-native', upstreamCommit: revision,
    platform: target.platform, architecture, target: target.name,
    buildHost: `${process.platform}-${process.arch}`, crossCompiled: cross,
    compilerFlags: target.flags,
    assemblerSource: `src/${assemblerSource}.c`, dataSource: `src/${dataSource}`,
    compiler: run(cc, ['--version'], {stdio: 'pipe'}).toString().split('\n')[0],
    assembler: target.nasm ? run(nasm, ['--version'], {stdio: 'pipe'}).toString().trim() :
        target.platform === 'darwin' ? 'Apple assembler via the selected C compiler' :
        'GNU assembly via the selected C compiler',
    ...(target.platform === 'darwin' ? darwinToolchain() : {}),
    binarySha256: createHash('sha256').update(readFileSync(binary)).digest('hex')
}, null, 2) + '\n');
console.log('Built ' + binary);
