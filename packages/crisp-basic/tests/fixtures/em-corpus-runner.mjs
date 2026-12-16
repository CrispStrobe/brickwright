// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {mkdir, mkdtemp, readFile, rename, rm, symlink, writeFile} from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {compileFixture} from '../../scripts/audit-corpus.mjs';
import {stageEm44Package, verifyEm44Package, stageEm22Package, verifyEm22Package} from '../../src/ack-em44-package.mjs';
import {compileSource} from '../../src/compiler/index.mjs';
import {buildCompactC, resolveCompactCompilerTarget} from '../../src/compiler-compact-targets.mjs';
import {emCorpus} from './em-corpus.mjs';
import {discoverEmCorpus} from './em-repository-corpus.mjs';

const required = process.env.CRISPBASIC_REQUIRE_COMPACT_CROSS === '1';
// install-ack-em.sh installs both models. ACK_ROOT may also point to that installation.
const ackRoot = (process.env.ACK_EM_ROOT || process.env.ACK_ROOT) && path.resolve(process.env.ACK_EM_ROOT || process.env.ACK_ROOT);
const ack = ackRoot && path.join(ackRoot, 'bin/ack');
const interpreter = ackRoot && path.join(ackRoot, 'lib/ack/em_int');
const qemu = process.env.QEMU_I386 || 'qemu-i386';

const digest = data => createHash('sha256').update(data).digest('hex');
const hostCc = process.env.CRISP_BASIC_C99_CC || 'gcc';

function runChecked(command, args, cwd, timeout = 30000, env = process.env) {
    const result = spawnSync(command, args, {cwd, timeout, env});
    assert.ifError(result.error);
    assert.equal(result.signal, null, result.stderr.toString());
    return result;
}

function runSuccessfully(command, args, cwd, env) {
    const result = runChecked(command, args, cwd, 60000, env);
    assert.equal(result.status, 0, result.stderr.toString());
    return result.stdout.toString();
}

function execution(result) {
    return {stdoutHex: result.stdout.toString('hex'), stderrHex: result.stderr.toString('hex'), status: result.status};
}

async function qualify(program, filename, work, target, provider, compareLinux386) {
    const profile = {filename, numericProfile: 'portable-integer'};
    const emitted = compileSource(program.source, {...profile, target});
    const host = compileSource(program.source, {...profile, target: 'compact-host'});
    assert.deepEqual(emitted.sourceMap, host.sourceMap);

    const cfile = path.join(work, 'program.c'), image = path.join(work, 'program.em');
    const exported = path.join(work, 'program.e');
    await writeFile(cfile, emitted.c);
    const built = await buildCompactC({sourcePath: cfile, target, output: image,
        ...(provider ? {ackEmPackage: provider.root} : {cc: ack})});
    assert.deepEqual(built.artifacts.map(item => [item.path, item.format]),
        [[image, resolveCompactCompilerTarget(target).format], [exported, 'em-text']]);
    assert.deepEqual(built.commands.map(item => item.args.slice(0, 2)),
        [['-m' + target, '-ansi'], ['-m' + target, '-.c']]);
    const size = target === 'em22' ? 2 : 4;
    const [load, text] = built.artifacts;
    assert.deepEqual([load.emModel, load.wordBytes, load.pointerBytes, text.emModel], [target, size, size, target]);
    const driver = provider ? provider.driver : ack;
    assert.deepEqual(built.commands.map(item => item.executable), [driver, driver]);
    if (provider) assert.equal(built.provider.manifestSha256, provider.manifestSha256);

    // Feed the published companion back to ACK after the build directory has been removed.
    const relinked = path.join(work, 'relinked.em');
    // ACK expands descriptor arguments itself and splits a space-containing ACKDIR.
    if (provider) await symlink(provider.root, path.join(work, 'ack-sdk'), 'dir');
    runSuccessfully(driver, ['-m' + target, '-.c', 'program.e', '-o', 'relinked.em'], work,
        {...process.env, ACKDIR: provider ? './ack-sdk' : ackRoot, ACKFE: 'fe'});
    const relinkedBytes = await readFile(relinked);
    assert.deepEqual(relinkedBytes, await readFile(image), 'published .e must reproduce the .em');
    await writeFile(path.join(work, 'host.c'), host.c);
    const hostBinary = path.join(work, 'host');
    runSuccessfully(hostCc, ['-std=c89', '-pedantic-errors', '-O2', 'host.c', '-o', hostBinary], work);

    const expected = {stdoutHex: Buffer.from(program.stdout, 'latin1').toString('hex'),
        stderrHex: Buffer.from(program.stderr, 'latin1').toString('hex'), status: program.status};
    const runs = {
        hostC: execution(runChecked(hostBinary, [], work)),
        [target]: execution(runChecked(provider ? provider.interpreter : interpreter, [relinked], work))
    };
    if (compareLinux386) {
        const native = path.join(work, 'program.386');
        runSuccessfully(ack, ['-mlinux386', '-.c', 'program.e', '-o', 'program.386'], work,
            {...process.env, ACKDIR: ackRoot, ACKFE: 'fe'});
        runs.linux386 = execution(runChecked(qemu, [native], work));
    }
    for (const [engine, observed] of Object.entries(runs)) assert.deepEqual(observed, expected, engine);
    return {id: program.name, filename, sourcePath: program.sourcePath ?? 'tests/fixtures/em-corpus.mjs', sourceSha256: digest(program.source),
        sourceMap: emitted.sourceMap, cSha256: digest(emitted.c), relinkedSha256: digest(relinkedBytes), artifacts: built.artifacts.map(
            ({format, bytes, sha256}) => ({format, bytes, sha256})), expected, runs};
}

async function providerIdentity(work, target, provider, compareLinux386) {
    const files = ['bin/ack', 'share/ack/descr/fe', 'share/ack/descr/' + target, 'lib/ack/cpp.ansi', 'lib/ack/em_cemcom.ansi', 'lib/ack/em_opt',
        'lib/ack/em_decode', 'lib/ack/em_encode', 'lib/ack/em_ass', 'lib/ack/em_int',
        ...['c-ansi.m', 'libc.a', 'libsys.a', 'libend.a'].map(name => 'share/ack/' + target + '/' + name)];
    if (compareLinux386) files.push('share/ack/descr/linux386', 'lib/ack/linux386/ncg', 'lib/ack/linux386/as',
        'lib/ack/em_led', 'bin/aelflod', ...['boot.o', 'c-ansi.o', 'libc.a', 'libem.a', 'libsys.a', 'libend.a']
            .map(name => 'share/ack/linux386/' + name));
    const hashes = {};
    for (const file of files) hashes[file] = digest(await readFile(path.join(ackRoot, file)));
    const provenance = path.join(ackRoot, 'toolchain-provenance.json');
    return {
        sourceInstallation: {provenance: existsSync(provenance) ? JSON.parse(await readFile(provenance, 'utf8')) : null,
            sha256: hashes},
        em44Package: target === 'em44' && provider ? {relocated: true, manifestSha256: provider.manifestSha256, manifest: provider.manifest} : null,
        ...(target === 'em22' ? {em22Package: provider ? {relocated: true, manifestSha256: provider.manifestSha256, manifest: provider.manifest} : null} : {}),
        hostCompiler: runSuccessfully(hostCc, ['--version'], work).split('\n')[0],
        linux386Runner: compareLinux386 ? runSuccessfully(qemu, ['--version'], work).split('\n')[0] : null};
}

export function registerEmCorpus(target) {
    const label = target.toUpperCase();
    const reportFile = process.env['CRISPBASIC_' + label + '_REPORT'] || (process.env.CRISPBASIC_COMPACT_REPORT &&
        path.join(path.dirname(process.env.CRISPBASIC_COMPACT_REPORT), target + '.json'));
    const hasModel = Boolean(ackRoot && existsSync(path.join(ackRoot, 'share/ack', target, 'libsys.a')) && existsSync(interpreter));
    // ACK linux386 accepts 4-byte words and pointers.
    const compareLinux386 = target === 'em44' && ackRoot && existsSync(path.join(ackRoot, 'share/ack/linux386/libsys.a')) &&
        spawnSync(qemu, ['--version'], {timeout: 10000}).status === 0;
    const skip = !required && !hasModel && 'set ACK_EM_ROOT to an ACK build with ' + target + ' and em_int';

    test(label + ' repository admissions have fixed anchors and refusals have source positions', async () => {
        const {refusals} = await discoverEmCorpus(target);
        const filename = 'examples/compiler/interactive-function-key.bas';
        const fixture = refusals.find(entry => entry.filename === filename);
        assert.ok(fixture, 'compact EM cannot read the SDL renderer VDU status');
        const {code, line, column, basicLine} = fixture.diagnostic;
        assert.deepEqual({code, line, column, basicLine},
            {code: 'unsupported-system-variable', line: 3, column: 11, basicLine: 3});
        const source = await readFile(new URL('../../' + filename, import.meta.url), 'utf8');
        assert.throws(() => compileFixture({...fixture, source: '\n' + source}, {target}), /changed refusal line/);
        assert.throws(() => compileFixture({...fixture, source: source.replace('k%=@vdu%', 'k%= @vdu%')}, {target}),
            /changed refusal column/);
        assert.throws(() => compileFixture({...fixture, source: 'END\n'}, {target}), /refusal unexpectedly became accepted/);
    });

    test('live: ' + label + ' repository and boundary programs match fixed bytes and status', {skip}, async t => {
        assert.ok(hasModel, 'ACK_EM_ROOT must provide ' + target + ' libraries and lib/ack/em_int');
        if (required && target === 'em44') assert.ok(compareLinux386, 'ACK linux386 and qemu-i386 are required for the native comparison');
        // Raw ACK builds use their installation. Packaged builds must override conflicting defaults.
        const {ACKDIR, ACKFE} = process.env;
        t.after(() => {
            if (ACKDIR === undefined) delete process.env.ACKDIR; else process.env.ACKDIR = ACKDIR;
            if (ACKFE === undefined) delete process.env.ACKFE; else process.env.ACKFE = ACKFE;
        });
        process.env.ACKDIR = ackRoot;
        delete process.env.ACKFE;
        const {programs, refusals} = await discoverEmCorpus(target);
        const selected = [...programs, ...emCorpus];
        const parent = path.resolve('.build', target + '-tests');
        await mkdir(parent, {recursive: true});
        const work = await mkdtemp(path.join(parent, 'run-'));
        t.after(() => rm(work, {recursive: true, force: true}));
        let provider;
        if (process.platform === 'linux' && process.arch === 'x64') {
            const stage = target === 'em22' ? stageEm22Package : stageEm44Package;
            const verify = target === 'em22' ? verifyEm22Package : verifyEm44Package;
            const staging = path.join(work, 'staged');
            const relocated = path.join(work, 'relocated ' + label + ' provider');
            await stage(ackRoot, staging);
            await rename(staging, relocated);
            provider = await verify(relocated);
            process.env.ACKDIR = staging; // This path disappeared in the move.
            process.env.ACKFE = 'missing-inherited-frontend';
        }
        const results = [];
        for (const [index, program] of selected.entries()) {
            await t.test(program.name, async () => {
                const subdir = path.join(work, String(index));
                await mkdir(subdir);
                results.push(await qualify(program, program.filename ?? 'boundary-' + index + '.bas', subdir, target, provider, compareLinux386));
            });
        }
        if (provider) await t.test('the CLI reproduces both ' + label + ' outputs in a second build directory', async () => {
            const sample = 'examples/compiler/targets/compact.bas';
            const original = selected.findIndex(program => program.filename === sample);
            assert.notEqual(original, -1, 'expected the compact target sample in the qualified corpus');
            const repeat = path.join(work, 'CLI repeat build');
            await mkdir(repeat);
            const cli = fileURLToPath(new URL('../../bin/crispbasic.mjs', import.meta.url));
            const run = runChecked(process.execPath, [cli, 'compile', path.resolve(sample), '--target', target,
                '--ack-em-package', provider.root, '--output', 'program.em', '--json'], repeat);
            assert.equal(run.status, 0, run.stderr.toString() || run.stdout.toString());
            const built = JSON.parse(run.stdout);
            assert.equal(built.provider.manifestSha256, provider.manifestSha256);
            for (const name of ['program.e', 'program.em']) {
                assert.deepEqual(await readFile(path.join(repeat, name)), await readFile(path.join(work, String(original), name)), name);
            }
        });
        assert.equal(results.length, selected.length);
        if (reportFile) {
            const revision = runSuccessfully('git', ['rev-parse', 'HEAD'], parent).trim();
            const changes = runSuccessfully('git', ['status', '--porcelain', '--untracked-files=no'], parent).trim();
            const report = {schemaVersion: 2, sourceCommit: revision, trackedChanges: Boolean(changes), target,
                numericProfile: 'portable-integer', provider: await providerIdentity(work, target, provider, compareLinux386),
                repositoryAdmitted: programs.length, repositoryRefused: refusals.length,
                selected: selected.length, passed: results.length, results, refusals};
            await mkdir(path.dirname(reportFile), {recursive: true});
            await writeFile(reportFile, JSON.stringify(report, null, 2) + '\n');
        }
    });
}
