// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import test from 'node:test';
import {bundleSDL} from '../src/bundle-sdl.mjs';

const digest = value => createHash('sha256').update(value).digest('hex');
function macho(architecture) {
    const bytes = Buffer.alloc(1024);
    bytes.writeUInt32LE(0xfeedfacf); bytes.writeUInt32LE(architecture === 'x64' ? 0x01000007 : 0x0100000c, 4);
    bytes.writeUInt32LE(2, 12); bytes.writeUInt32LE(2, 16); bytes.writeUInt32LE(96, 20);
    bytes.writeUInt32LE(0x19, 32); bytes.writeUInt32LE(72, 36);
    bytes.writeBigUInt64LE(0x100000000n, 56); bytes.writeBigUInt64LE(4096n, 64);
    bytes.writeBigUInt64LE(1024n, 80); bytes.writeUInt32LE(7, 88); bytes.writeUInt32LE(5, 92);
    bytes.writeUInt32LE(0x80000028, 104); bytes.writeUInt32LE(24, 108); bytes.writeBigUInt64LE(512n, 112);
    return bytes;
}
function zipEntries(bytes) {
    const end = bytes.length - 22, files = new Map();
    assert.equal(bytes.readUInt32LE(end), 0x06054b50);
    let offset = bytes.readUInt32LE(end + 16);
    for (let index = 0; index < bytes.readUInt16LE(end + 10); index++) {
        assert.equal(bytes.readUInt32LE(offset), 0x02014b50);
        const size = bytes.readUInt32LE(offset + 24), nameLength = bytes.readUInt16LE(offset + 28);
        const local = bytes.readUInt32LE(offset + 42), data = local + 30 + bytes.readUInt16LE(local + 26) + bytes.readUInt16LE(local + 28);
        const path = bytes.subarray(offset + 46, offset + 46 + nameLength).toString();
        assert.equal(files.has(path), false);
        files.set(path, bytes.subarray(data, data + size));
        offset += 46 + nameLength + bytes.readUInt16LE(offset + 30) + bytes.readUInt16LE(offset + 32);
    }
    return files;
}
for (const architecture of ['x64', 'arm64']) test('macOS ' + architecture + ' generic runtime resources cannot shadow its entry or application namespace', async t => {
    const directory = await mkdtemp(join(tmpdir(), 'crisp-app-namespace-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    let binary = macho(architecture);
    if (process.platform === 'darwin') {
        const source = join(directory, 'runtime.c'), executable = join(directory, 'runtime');
        await writeFile(source, 'int main(void) { return 0; }\n');
        for (const [command, args] of [
            ['/usr/bin/clang', ['-arch', architecture === 'x64' ? 'x86_64' : 'arm64', source, '-o', executable]],
            ['/usr/bin/codesign', ['--force', '--sign', '-', '--timestamp=none', executable]]
        ]) {
            const result = spawnSync(command, args, {encoding: 'utf8'});
            assert.ifError(result.error); assert.equal(result.status, 0, result.stderr);
        }
        binary = await readFile(executable);
    }
    const pack = join(directory, 'pack'); await mkdir(pack);
    const data = [
        ['bbcsdl', binary, true], ['notices/BBCSDL-LICENSE.txt', Buffer.from('fixture notice'), false],
        ['notices/dependencies.json', Buffer.from('{}'), false],
        ['crispbasic/entrypoint', Buffer.from('ordinary runtime data, not a launch descriptor'), false],
        ['program/main.bas', Buffer.from('ordinary runtime data, not the application'), false],
        ['bundle.json', Buffer.from('ordinary runtime data, not metadata'), false],
        ['lib/fixture.bbc', Buffer.from('library data'), false],
        ['examples/fixture.txt', Buffer.from('example data'), false]
    ];
    for (const [path, bytes] of data) { await mkdir(dirname(join(pack, path)), {recursive: true}); await writeFile(join(pack, path), bytes); }
    await writeFile(join(pack, 'launcher'), binary);
    await writeFile(join(pack, 'runtime.json'), JSON.stringify({schemaVersion: 1, format: 'crispbasic-sdl-runtime',
        profile: 'bbcsdl-full-native', target: 'macos-' + architecture, linkage: 'static',
        launcher: {path: 'launcher', sha256: digest(binary)},
        files: data.map(([path, bytes, executable]) => ({path, bytes: bytes.length, sha256: digest(bytes), executable}))}));
    const asset = join(directory, 'asset'); await writeFile(asset, 'ordinary application asset named entrypoint');
    const result = await bundleSDL('PRINT "original application"\nEND', {filename: join(directory, 'original.bas'),
        runtimePack: pack, target: 'macos-' + architecture, output: join(directory, 'generic.app.zip'), assets: [{source: asset, path: 'entrypoint'}]});
    const files = zipEntries(await readFile(result.path)), prefix = 'CrispBASIC.app/Contents/Resources/';
    assert.equal(result.metadata.programEntry, undefined);
    assert.equal(files.has(prefix + 'crispbasic/entrypoint'), false, 'ordinary runtime bytes must not activate binary entry transport');
    assert.deepEqual(files.get(prefix + 'program/entrypoint'), await readFile(asset));
    for (const [path, bytes] of data.filter(([path]) => path !== 'bbcsdl')) {
        const packaged = path.startsWith('lib/') ? path : 'runtime/' + path;
        assert.deepEqual(files.get(prefix + packaged), bytes, 'runtime resource namespace: ' + path);
    }
    assert.match(files.get(prefix + 'program/main.bas').toString('latin1'), /PRINT "original application"/);
    assert.equal(JSON.parse(files.get(prefix + 'bundle.json')).sourceSha256, result.metadata.sourceSha256);
});
