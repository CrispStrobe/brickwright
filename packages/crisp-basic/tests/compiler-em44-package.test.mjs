// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {appendFile, chmod, copyFile, mkdir, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {em44PackageAssets, stageEm44Package, em22PackageAssets, stageEm22Package} from '../src/ack-em44-package.mjs';
import {workspace} from './compiler-regression-helpers.mjs';

const cli = fileURLToPath(new URL('../bin/crispbasic.mjs', import.meta.url));
const linuxX64 = process.platform === 'linux' && process.arch === 'x64';
const originalImage = Buffer.from([0xad, 0x0e, 0x00, 0xff]);
const originalText = Buffer.from('previous companion\r\n');

// Every executable writes to the same log before exiting. This makes even an
// attempted export observable when an assembler or runtime file has changed.
async function makePackage(directory, target) {
    const assets = target === 'em22' ? em22PackageAssets : em44PackageAssets;
    const stage = target === 'em22' ? stageEm22Package : stageEm44Package;
    const source = join(directory, 'installed prefix'), staged = join(directory, 'staging');
    const driver = join(directory, 'recorder'), log = join(directory, 'provider-calls');
    await writeFile(join(directory, 'recorder.c'), `#include <stdio.h>
int main(void) {
    FILE *file = fopen(${JSON.stringify(log)}, "a");
    if (!file) return 2;
    fputs("called\\n", file);
    fclose(file);
    fputs("test provider ran\\n", stderr);
    return 61;
}
`);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
        ['-std=c89', join(directory, 'recorder.c'), '-o', driver], {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const provenance = {repository: 'CrispStrobe/ack', commit: '13eee468bcae3f8374efb3413ed8f4cd4b340a1b',
        platforms: [target], interpreter: 'lib/ack/em_int'};
    await mkdir(source);
    for (const [index, asset] of assets.entries()) {
        if (asset.role === 'license') continue;
        const file = join(source, asset.path);
        await mkdir(dirname(file), {recursive: true});
        if (asset.role === 'tool') {
            await copyFile(driver, file);
            // Equally sized, distinguishable ELF helpers. Swapping them must fail the digest check.
            await appendFile(file, Buffer.from([index]));
            await chmod(file, 0o755);
        } else {
            await writeFile(file, asset.path);
        }
    }
    await writeFile(join(source, 'toolchain-provenance.json'), JSON.stringify(provenance));
    await stage(source, staged);
    const root = join(directory, 'relocated ACK package');
    await rename(staged, root);
    await rm(source, {recursive: true});
    return {root, log};
}

function compile(directory, root, target, options = []) {
    const run = spawnSync(process.execPath, [cli, 'compile', 'sample.bas', '--target', target,
        '--ack-em-package', root, '--output', 'sample.em', '--json', ...options],
    {cwd: directory, encoding: 'utf8', timeout: 30000, env: {...process.env,
        ACK: join(directory, 'wrong-ack'), ACK_EM: join(directory, 'wrong-ack-em'),
        ACKFE: join(directory, 'wrong-descriptor'), ACKDIR: join(directory, 'wrong-prefix')}});
    assert.ifError(run.error);
    assert.equal(run.status, 1, run.stderr || run.stdout);
    const result = JSON.parse(run.stdout);
    assert.equal(result.status, 'error');
    return result.error;
}

test('packaged EM rejects conflicting CLI options before opening a provider', async t => {
    const directory = await workspace(t), missing = join(directory, 'absent package');
    await writeFile(join(directory, 'sample.bas'), 'PRINT 42\nEND\n');
    for (const [target, options, flag] of [
        ['em44', ['--cc', 'other-ack'], /--cc/], ['em44', ['--emit-c'], /--emit-c/],
        ['em22', ['--cc', 'other-ack'], /--cc/], ['em22', ['--emit-c'], /--emit-c/], ['native', [], /em44/i]
    ]) assert.match(compile(directory, missing, target, options).message, flag);
});

for (const target of ['em44', 'em22']) {
    test('relocated ' + target.toUpperCase() + ' checks its complete package before invoking any tool', {
        skip: !linuxX64 && 'the packaged provider targets Linux x86-64'
    }, async t => {
        const directory = await workspace(t), {root, log} = await makePackage(directory, target);
        const image = join(directory, 'sample.em'), companion = join(directory, 'sample.e');
        await writeFile(join(directory, 'sample.bas'), 'PRINT 42\nEND\n');
        await writeFile(image, originalImage);
        await writeFile(companion, originalText);

        // A complete package reaches exactly one driver call. The fixture exits on
        // purpose; the live corpus exercises successful builds with real ACK.
        assert.match(compile(directory, root, target).message, /test provider ran/);
        assert.equal(await readFile(log, 'utf8'), 'called\n');
        await rm(log);

        async function refused(message) {
            assert.match(compile(directory, root, target).message, message);
            await assert.rejects(readFile(log), {code: 'ENOENT'});
            assert.deepEqual(await readFile(image), originalImage);
            assert.deepEqual(await readFile(companion), originalText);
        }
        const manifestPath = join(root, target + '-package.json'), manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
        const assembler = join(root, 'lib/ack/em_ass'), original = await readFile(assembler);
        await t.test('the other EM model cannot use this package', async () => {
            const other = target === 'em22' ? 'em44' : 'em22';
            assert.match(compile(directory, root, other).message, /unexpected|manifest|package/i);
            await assert.rejects(readFile(log), {code: 'ENOENT'});
            assert.deepEqual(await readFile(image), originalImage);
            assert.deepEqual(await readFile(companion), originalText);
        });
        await t.test('the manifest claims a different model', async () => {
            await writeFile(manifestPath, JSON.stringify({...manifest, target: target === 'em22' ? 'em44' : 'em22'}));
            await refused(/package target/i);
            await writeFile(manifestPath, JSON.stringify(manifest));
        });
        await t.test('a different same-sized executable replaces the assembler', async () => {
            const wrong = await readFile(join(root, 'lib/ack/em_decode'));
            assert.equal(wrong.length, original.length);
            assert.notDeepEqual(wrong, original);
            await writeFile(assembler, wrong);
            await refused(/SHA-256.*em_ass/i);
            await writeFile(assembler, original);
        });
        await t.test('a helper has the wrong ELF machine', async () => {
            const wrong = Buffer.from(original);
            wrong.writeUInt16LE(183, 18); // ELF e_machine = AArch64
            await writeFile(assembler, wrong);
            const changed = structuredClone(manifest);
            changed.files.find(file => file.path === 'lib/ack/em_ass').sha256 = createHash('sha256').update(wrong).digest('hex');
            await writeFile(manifestPath, JSON.stringify(changed));
            await refused(/x86-64.*em_ass/);
            await writeFile(assembler, original);
            await writeFile(manifestPath, JSON.stringify(manifest));
        });
        await t.test('an unlisted platform header could shadow a packaged ANSI header', async () => {
            const shadow = join(root, 'share/ack/em/include/limits.h');
            await writeFile(shadow, '#error unexpected limits header\n');
            await refused(/share\/ack\/em\/include\/limits\.h/);
            await rm(shadow);
        });
        await t.test('the C runtime archive is missing', async () => {
            const runtime = join(root, 'share/ack', target, 'libc.a'), bytes = await readFile(runtime);
            await rm(runtime);
            await refused(/libc\.a/);
            await writeFile(runtime, bytes);
        });
        await t.test('the manifest omits the assembler', async () => {
            const files = manifest.files.filter(file => file.path !== 'lib/ack/em_ass');
            assert.equal(files.length, manifest.files.length - 1);
            await writeFile(manifestPath, JSON.stringify({...manifest, files}));
            await refused(/manifest|inventory|em_ass/i);
        });
        await t.test('there is no package manifest', async () => {
            await rm(manifestPath);
            await refused(/package\.json|manifest/i);
        });
    });
}
