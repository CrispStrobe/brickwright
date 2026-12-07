// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync, spawn, spawnSync} from 'node:child_process';
import {chmod, mkdir, mkdtemp, open, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {observeProcess, stopOwnedProcess, waitForProcessClose} from '../scripts/ide-process-lifecycle.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const supported = process.platform === 'linux' || process.platform === 'darwin';
const missing = supported && spawnSync('cc', ['--version'], {timeout: 5000}).error?.code === 'ENOENT';
const skip = !supported ? 'POSIX native launcher checks require Linux or macOS' :
    missing && process.env.CRISPBASIC_REQUIRE_SDL_LAUNCHER_CC !== '1' ? 'C compiler unavailable' : false;
const header = 'CRISPBASIC-SDL-ENTRY-1\nbinary\n';
const entry = 'runtime/examples/tools/SDLIDE.bbc';
async function temporary(t) {
    assert.ok(!missing, 'Selected native launcher checks require cc');
    const directory = await mkdtemp(join(tmpdir(), 'crisp-entry-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    return directory;
}
function compile(source, output, args = []) {
    execFileSync('cc', ['-std=c99', '-Wall', '-Wextra', '-Werror', '-O2', ...args, source, '-o', output]);
}
function payload(files) {
    const count = Buffer.alloc(4); count.writeUInt32LE(files.length);
    const bytes = Buffer.concat([count, ...files.flatMap(([path, executable, data]) => {
        const name = Buffer.from(path), body = Buffer.from(data), record = Buffer.alloc(16);
        record.writeUInt32LE(name.length); record.writeUInt32LE(executable ? 0o700 : 0o600, 4);
        record.writeBigUInt64LE(BigInt(body.length), 8);
        return [record, name, body];
    })]);
    const footer = Buffer.alloc(32); footer.write('CRISPSDLBNDL1'); footer.writeBigUInt64LE(BigInt(bytes.length), 16);
    return Buffer.concat([bytes, footer]);
}

test('native entry descriptor rejects truncation, path escapes, controls and trailing data', {skip}, async t => {
    const directory = await temporary(t), source = join(directory, 'entry.c'), binary = join(directory, 'entry');
    await writeFile(source, '#include "launch-entry.h"\nint main(void) { char path[CRISP_SDL_ENTRY_CAPACITY]; ' +
        'if (!crisp_sdl_read_entry(stdin,path,sizeof(path))) return 125; puts(path); return 0; }\n');
    compile(source, binary, ['-I', join(root, 'sdl')]);
    const descriptor = join(directory, 'entry.bin');
    const run = async input => {
        await writeFile(descriptor, input);
        const file = await open(descriptor, 'r');
        try {
            return spawnSync(binary, [], {stdio: [file.fd, 'pipe', 'pipe'], encoding: 'utf8',
                timeout: 5000, killSignal: 'SIGKILL'});
        } finally { await file.close(); }
    };
    const valid = Buffer.from(header + entry + '\n');
    const accepted = await run(valid);
    assert.ifError(accepted.error);
    assert.equal(accepted.status, 0, accepted.stderr); assert.equal(accepted.stdout, entry + '\n');
    const invalid = [Buffer.alloc(0), ...Array.from({length: valid.length - 1}, (_, index) => valid.subarray(0, index + 1)),
        Buffer.from(header.replace('binary', 'text') + entry + '\n'), Buffer.from(header + entry + '\nextra'),
        ...['/runtime/editor', 'runtime/../editor', 'runtime/./editor', 'runtime//editor', 'runtime/', 'runtime',
            'program/editor', 'runtime/editor\0bbc', 'runtime/editor\rbcc', 'runtime/C:editor', 'runtime/a\\b',
            'runtime/' + 'a'.repeat(993)].map(path => Buffer.from(header + path + '\n'))];
    for (const input of invalid) {
        const result = await run(input);
        assert.ifError(result.error); assert.equal(result.status, 125, input.toString('hex')); assert.equal(result.stdout, '');
    }
});

async function lifetimeFixture(t) {
    const directory = await temporary(t), launcher = join(directory, 'launcher'), source = join(directory, 'runtime.c');
    compile(join(root, 'sdl/launcher.c'), launcher);
    const runtime = join(directory, 'runtime');
    await writeFile(source, `#define _DEFAULT_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <sys/types.h>
int main(int argc, char **argv) {
    if (argc != 3 || getenv("CRISP_BASIC_SOURCE") || !getenv("CRISP_BASIC_PROGRAM_PATH") ||
        strcmp(getenv("CRISP_BASIC_PROGRAM_PATH"),argv[1])) return 61;
    pid_t child=fork(); if (child<0) return 62;
    if (child) return 23;
    usleep(150000);
    FILE *resource=fopen(argv[1],"rb"); if (!resource) { puts("resource-deleted-too-early"); return 63; }
    int byte=fgetc(resource); fclose(resource); if (byte!=81) return 64;
    puts("descendant-resource-ok"); fflush(stdout);
    if (!strcmp(argv[2],"wait-for-signal")) for (;;) pause();
    return 7;
}
`);
    compile(source, runtime);
    const executable = join(directory, 'application'), extraction = join(directory, 'extract');
    await mkdir(extraction);
    await writeFile(executable, Buffer.concat([await readFile(launcher), payload([
        ['runtime/bbcsdl', true, await readFile(runtime)], [entry, false, Buffer.from([81, 0, 255])],
        ['crispbasic/entrypoint', false, header + entry + '\n']
    ])]));
    await chmod(executable, 0o700);
    return {directory, executable, extraction};
}

test('Linux binary package retains resources after editor exit and preserves the editor status', {
    skip: process.platform !== 'linux' ? 'Linux subreaper topology' : skip
}, async t => {
    const fixture = await lifetimeFixture(t);
    const result = spawnSync(fixture.executable, ['finish'], {encoding: 'utf8', timeout: 5000,
        env: {...process.env, TMPDIR: fixture.extraction, CRISP_BASIC_SOURCE: '/must-not-load'}});
    assert.ifError(result.error); assert.equal(result.signal, null); assert.equal(result.status, 23, result.stderr);
    assert.equal(result.stdout, 'descendant-resource-ok\n'); assert.equal(result.stderr, '');
    assert.deepEqual(await readdir(fixture.extraction), []);
});

test('Linux binary package forwards termination to descendants after the editor has exited', {
    skip: process.platform !== 'linux' ? 'Linux subreaper topology' : skip
}, async t => {
    const fixture = await lifetimeFixture(t);
    const child = spawn(fixture.executable, ['wait-for-signal'], {detached: true,
        env: {...process.env, TMPDIR: fixture.extraction, CRISP_BASIC_SOURCE: '/must-not-load'}});
    const observed = observeProcess(child); let output = '', errors = '';
    child.stderr.on('data', bytes => { errors += bytes; });
    try {
        await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('Descendant did not reach its post-editor resource read')), 5000);
            child.stdout.on('data', bytes => {
                output += bytes;
                if (output === 'descendant-resource-ok\n') { clearTimeout(timer); resolve(); }
            });
            child.once('error', error => { clearTimeout(timer); reject(error); });
        });
        assert.equal(child.exitCode, null, 'Launcher must still own its extracted directory');
        assert.ok(child.kill('SIGTERM'));
        assert.deepEqual(await waitForProcessClose(observed, 5000, 'owned descendant termination'), {code: 23, signal: null});
        assert.equal(errors, ''); assert.deepEqual(await readdir(fixture.extraction), []);
    } finally { await stopOwnedProcess(observed); }
});
