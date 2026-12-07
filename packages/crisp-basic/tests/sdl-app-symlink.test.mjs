// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {lstat, mkdir, mkdtemp, readFile, readlink, rename, rm, symlink, unlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {createMacAppZip, createSignedMacAppDistribution} from '../src/sdl-app-zip.mjs';

const prefix = 'CrispBASIC.app/Contents/';
const link = {path: prefix + 'Resources/bbcsdl', symlink: '../MacOS/bbcsdl'};
const runtime = {path: prefix + 'MacOS/bbcsdl', bytes: Buffer.from('runtime bytes'), executable: true};
const resource = {path: prefix + 'Resources/examples/keywords.txt', bytes: Buffer.from('original keywords\n')};
const directory = async t => {
    const path = await mkdtemp(join(tmpdir(), 'crisp-sdl-link-'));
    t.after(() => rm(path, {recursive: true, force: true}));
    return path;
};
function run(command, args) {
    const result = spawnSync(command, args, {encoding: 'utf8'});
    assert.ifError(result.error); assert.equal(result.signal, null); assert.equal(result.status, 0, result.stderr);
    return result;
}
function entriesIn(zip) {
    // Independent ZIP central-directory inspection checks types and target
    // bytes, not just the writer's returned buffers or filesystem contents.
    const footer = zip.length - 22;
    assert.equal(zip.readUInt32LE(footer), 0x06054b50);
    const entries = [];
    for (let cursor = zip.readUInt32LE(footer + 16), i = 0; i < zip.readUInt16LE(footer + 10); i++) {
        assert.equal(zip.readUInt32LE(cursor), 0x02014b50);
        const pathLength = zip.readUInt16LE(cursor + 28), extra = zip.readUInt16LE(cursor + 30), comment = zip.readUInt16LE(cursor + 32);
        const path = zip.subarray(cursor + 46, cursor + 46 + pathLength).toString();
        const local = zip.readUInt32LE(cursor + 42), dataStart = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
        assert.equal(zip.readUInt32LE(local), 0x04034b50);
        entries.push({path, mode: zip.readUInt32LE(cursor + 38) >>> 16,
            data: zip.subarray(dataStart, dataStart + zip.readUInt32LE(cursor + 24))});
        cursor += 46 + pathLength + extra + comment;
    }
    return entries;
}

test('app ZIP records the internal runtime link as a symlink with exact relative target bytes', () => {
    const records = entriesIn(createMacAppZip([link, resource, runtime]));
    assert.deepEqual(records, [
        {path: link.path, mode: 0o120777, data: Buffer.from('../MacOS/bbcsdl')},
        {path: resource.path, mode: 0o100644, data: resource.bytes},
        {path: runtime.path, mode: 0o100755, data: runtime.bytes}
    ]);
});

test('app ZIP refuses external links, alternate targets, ambiguous records and archive path collisions', () => {
    const failures = [
        [{...link, symlink: '/tmp/bbcsdl'}, runtime],
        [{...link, symlink: '../../../bbcsdl'}, runtime],
        [{...link, symlink: '../MacOS/other'}, runtime],
        [{...link, symlink: '../MacOS/bbcsdl\0'}, runtime],
        [{...link, path: prefix + 'Resources/other'}, runtime],
        [{...link, path: prefix + 'Resources/runtime/bbcsdl'}, runtime],
        [{...link, bytes: Buffer.from('../MacOS/bbcsdl')}, runtime],
        [{...link, executable: false}, runtime],
        [link],
        [link, {...runtime, executable: false}],
        [link, {...runtime, path: prefix + 'MacOS/BBCSDL'}],
        [link, {...runtime, symlink: '../Resources/bbcsdl'}],
        [link, runtime, {...resource, path: link.path}],
        [link, runtime, {...resource, path: prefix + 'resources/BBCSDL'}],
        [link, runtime, {...resource, path: prefix + 'Resources/bbcsdl/child'}],
        [link, runtime, {...resource, path: prefix + 'resources'}],
        [link, runtime, {...resource, path: prefix + 'Resources/../bad'}],
        [link, runtime, {...resource, path: prefix + 'Resources/\0bad'}],
        [link, runtime, {...resource, path: prefix + 'Resources/caf\u00e9'}, {...resource, path: prefix + 'Resources/cafe\u0301'}]
    ];
    for (const entries of failures) assert.throws(() => createMacAppZip(entries), /Invalid|Duplicate|Conflicting/);
});

test('the compatibility link survives real ZIP extraction and moving the whole app', {
    skip: process.platform === 'win32' ? 'macOS ZIP symlink extraction is qualified on POSIX hosts' : false
}, async t => {
    const path = await directory(t), archive = join(path, 'app.zip'), restored = join(path, 'restored');
    await mkdir(restored);
    await writeFile(archive, createMacAppZip([link, resource, runtime]));
    if (process.platform === 'darwin') run('/usr/bin/ditto', ['-x', '-k', archive, restored]);
    else {
        const unzip = spawnSync('unzip', ['-v'], {encoding: 'utf8'});
        if (unzip.error?.code === 'ENOENT') { t.skip('unzip is unavailable; native macOS ditto verification remains required'); return; }
        run('unzip', ['-q', archive, '-d', restored]);
    }
    const relocated = join(path, 'relocated app');
    await rename(join(restored, 'CrispBASIC.app'), relocated);
    const restoredLink = join(relocated, 'Contents/Resources/bbcsdl');
    assert.equal((await lstat(restoredLink)).isSymbolicLink(), true);
    assert.equal(await readlink(restoredLink), '../MacOS/bbcsdl');
    assert.deepEqual(await readFile(restoredLink), runtime.bytes);
    assert.deepEqual(await readFile(join(relocated, 'Contents/Resources/examples/keywords.txt')), resource.bytes);
});

test('native macOS seals the compatibility link and verifies it after archiving and relocation', {
    skip: process.platform !== 'darwin' ? 'native codesign and ditto require macOS' : false
}, async t => {
    const path = await directory(t), source = join(path, 'runtime.c'), executable = join(path, 'runtime');
    await writeFile(source, '#include <stdio.h>\nint main(void) { puts("runtime-link-ok"); return 0; }\n');
    run('/usr/bin/clang', [source, '-o', executable]);
    run('/usr/bin/codesign', ['--force', '--sign', '-', '--timestamp=none', executable]);
    const binary = await readFile(executable);
    const plist = '<?xml version="1.0"?><plist version="1.0"><dict>' +
        '<key>CFBundleExecutable</key><string>launcher</string><key>CFBundleIdentifier</key><string>org.crispbasic.link-test</string>' +
        '<key>CFBundlePackageType</key><string>APPL</string><key>CFBundleVersion</key><string>1</string></dict></plist>';
    const result = await createSignedMacAppDistribution([
        {path: prefix + 'Info.plist', bytes: Buffer.from(plist)},
        {path: prefix + 'MacOS/launcher', bytes: binary, executable: true},
        {...runtime, bytes: binary}, resource, link
    ], {configuration: {mode: 'ad-hoc', identity: '-'}});
    assert.equal(result.archiveVerification.signatureVerified, true);
    assert.equal(result.archiveVerification.payloadBytesVerified, true);
    const archive = join(path, 'signed.zip'), restored = join(path, 'extracted');
    await writeFile(archive, result.bytes); await mkdir(restored);
    run('/usr/bin/ditto', ['-x', '-k', archive, restored]);
    const relocated = join(path, 'relocated signed.app');
    await rename(join(restored, 'CrispBASIC.app'), relocated);
    run('/usr/bin/codesign', ['--verify', '--strict', '--deep', relocated]);
    const restoredLink = join(relocated, 'Contents/Resources/bbcsdl');
    assert.equal((await lstat(restoredLink)).isSymbolicLink(), true);
    assert.equal(await readlink(restoredLink), '../MacOS/bbcsdl');
    assert.deepEqual(await readFile(restoredLink), binary);
    assert.equal(run(restoredLink, []).stdout, 'runtime-link-ok\n');
    await unlink(restoredLink); await symlink('../MacOS/launcher', restoredLink);
    const tampered = spawnSync('/usr/bin/codesign', ['--verify', '--strict', '--deep', relocated], {encoding: 'utf8'});
    assert.ifError(tampered.error); assert.notEqual(tampered.status, 0, 'changing the link must invalidate the resource seal');
});
