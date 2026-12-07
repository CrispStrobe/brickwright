// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync, spawn, spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {chmod, lstat, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';

const macos = process.platform === 'darwin';
const supported = macos || process.platform === 'linux';
// Keep the portable source suite usable without native build tools. An installed
// compiler that fails must still fail the test, including compilation errors.
const compilerMissing = supported && spawnSync('cc', ['--version'], {timeout: 5000}).error?.code === 'ENOENT';
const compilerRequired = process.env.CRISPBASIC_REQUIRE_SDL_LAUNCHER_CC === '1';
const launcher = fileURLToPath(new URL(macos ? '../sdl/launcher-macos.c' : '../sdl/launcher.c', import.meta.url));

// Deliver SIGTERM to the launcher before fork returns in either process. The
// child releases its copy only after the parent has forwarded the signal.
const forkControl = `
#include <errno.h>
#include <signal.h>
#include <sys/types.h>
#include <unistd.h>
static int forwarded[2];
static void byte_from(int fd) {
    char value;
    ssize_t length;
    do { length = read(fd, &value, 1); } while (length < 0 && errno == EINTR);
    if (length != 1) _exit(90);
}
pid_t fixture_fork(void) {
    int ready[2];
    if (pipe(ready) || pipe(forwarded)) _exit(91);
    pid_t child = fork();
    if (child < 0) _exit(92);
    if (child == 0) {
        close(ready[0]);
        close(forwarded[1]);
        if (kill(getppid(), SIGTERM) || write(ready[1], "r", 1) != 1) _exit(93);
        close(ready[1]);
        byte_from(forwarded[0]);
        close(forwarded[0]);
        sigset_t pending;
        if (sigpending(&pending) || sigismember(&pending, SIGTERM) != 1) _exit(94);
    } else {
        close(ready[1]);
        close(forwarded[0]);
        byte_from(ready[0]);
        close(ready[0]);
    }
    return child;
}
int fixture_kill(pid_t child, int signo) {
    int result = kill(child, signo);
    if (result == 0 && write(forwarded[1], "f", 1) != 1) _exit(95);
    close(forwarded[1]);
    return result;
}
`;

function linuxTrailer (files) {
    const count = Buffer.alloc(4);
    count.writeUInt32LE(files.length);
    const payload = Buffer.concat([count, ...files.flatMap(([path, mode, text]) => {
        const name = Buffer.from(path);
        const data = Buffer.from(text);
        const header = Buffer.alloc(16);
        header.writeUInt32LE(name.length);
        header.writeUInt32LE(mode, 4);
        header.writeBigUInt64LE(BigInt(data.length), 8);
        return [header, name, data];
    })]);
    const footer = Buffer.alloc(32);
    footer.write('CRISPSDLBNDL1');
    footer.writeBigUInt64LE(BigInt(payload.length), 16);
    return Buffer.concat([payload, footer]);
}

test('the native SDL launcher forwards SIGTERM received during fork', {
    skip: !supported ? 'native SDL launchers require Linux or macOS' :
        compilerMissing && !compilerRequired && 'C compiler (cc) unavailable'
}, async t => {
    assert.ok(!compilerMissing, 'CRISPBASIC_REQUIRE_SDL_LAUNCHER_CC requires an available C compiler (cc)');
    const directory = await mkdtemp(join(tmpdir(), 'crisp-sig-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const hook = join(directory, 'fork-control.c');
    const object = join(directory, 'launcher.o');
    const binary = join(directory, 'launcher');
    const runtime = '#!/bin/sh\nexit 42\n';
    await writeFile(hook, forkControl);
    execFileSync('cc', ['-Dfork=fixture_fork', '-Dkill=fixture_kill', '-c', launcher, '-o', object]);
    execFileSync('cc', [object, hook, '-o', binary]);
    if (macos) {
        await mkdir(join(directory, 'Resources', 'program'), {recursive: true});
        await mkdir(join(directory, 'MacOS'));
        await writeFile(join(directory, 'Resources', 'program', 'main.bas'), 'END\n');
        await writeFile(join(directory, 'MacOS', 'bbcsdl'), runtime, {mode: 0o700});
        await writeFile(join(directory, 'MacOS', 'launcher'), await readFile(binary), {mode: 0o700});
    } else {
        await writeFile(binary, Buffer.concat([await readFile(binary), linuxTrailer([
            ['runtime/bbcsdl', 0o700, runtime], ['program/main.bas', 0o600, 'END\n']
        ])]));
        await chmod(binary, 0o700);
    }
    const result = spawnSync(macos ? join(directory, 'MacOS', 'launcher') : binary, [], {
        encoding: 'utf8', env: {...process.env, TMPDIR: directory}, timeout: 5000
    });
    assert.ifError(result.error);
    assert.equal(result.signal, null);
    assert.equal(result.status, 143, result.stderr);
});

test('the macOS IDE launcher preserves a saved fixture and stops a TERM-resistant renderer group', {
    skip: !macos ? 'native IDE preview launcher requires macOS' :
        compilerMissing && !compilerRequired && 'C compiler (cc) unavailable'
}, async t => {
    assert.ok(!compilerMissing, 'CRISPBASIC_REQUIRE_SDL_LAUNCHER_CC requires an available C compiler (cc)');
    const directory = await mkdtemp(join(tmpdir(), 'crisp-ide-launcher-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const contents = join(directory, 'Preview fixture.app', 'Contents');
    const resources = join(contents, 'Resources');
    const entry = join(contents, 'MacOS', 'launch');
    const state = join(directory, 'Preview State');
    const workspace = join(state, 'SDLIDE In Process', 'Workspace');
    await Promise.all([join(contents, 'MacOS'), join(resources, 'program'), join(resources, 'runtime', 'lib'),
        workspace].map(path => mkdir(path, {recursive: true})));
    const source = fileURLToPath(new URL('../validation/ide-e2e-20261204/launch-in-process.m', import.meta.url));
    const args = ['-Wall', '-Wextra', '-Werror', '-fobjc-arc', '-framework', 'Foundation', source, '-o', entry];
    const cache = process.env.CMAKE_C_COMPILER_LAUNCHER;
    execFileSync(cache || 'cc', cache ? ['cc', ...args] : args);
    await writeFile(join(contents, 'Info.plist'), '<?xml version="1.0"?><plist version="1.0"><dict>' +
        '<key>CFBundleExecutable</key><string>launch</string>' +
        '<key>CFBundleIdentifier</key><string>org.crispbasic.ide-launcher-test</string>' +
        '<key>CFBundlePackageType</key><string>APPL</string></dict></plist>');
    await writeFile(join(resources, 'program.json'), JSON.stringify({name: 'SDLIDE', inProcess: true}));
    await writeFile(join(resources, 'hello.bbc'), 'Bundled fixture');
    const saved = join(workspace, 'hello.bbc');
    await writeFile(saved, 'Saved program');
    await writeFile(join(resources, 'runtime', 'bbcsdl'), `#!/bin/sh
trap '' HUP INT TERM
if [ "$CRISPBASIC_IDE_PREVIEW_HEADLESS_COCOA" = 1 ]; then
    [ "$SDL_VIDEODRIVER" = cocoa ] && [ "$#" = 1 ] && [ "$1" = -hidden ] || exit 90
    [ "$SDL_MAC_BACKGROUND_APP" = 1 ] && [ "$SDL_AUDIODRIVER" = dummy ] || exit 93
else
    [ "$SDL_VIDEODRIVER" = dummy ] && [ "$#" = 0 ] || exit 90
fi
[ "$CRISPBASIC_IN_PROCESS_DOCUMENT" -ef hello.bbc ] || exit 91
[ -L "$TMPDIR/lib" ] || exit 92
/bin/sleep 120 &
printf '%s %s %s\n' "$$" "$!" "$TMPDIR"
if [ -n "$CRISPBASIC_TEST_RENDERER_EXIT" ]; then exit "$CRISPBASIC_TEST_RENDERER_EXIT"; fi
wait
`, {mode: 0o700});

    for (const [label, rendererExit, status, hiddenCocoa] of [
        ['cancellation', '', 0, '0'],
        ['normal quit', '0', 0, '0'],
        ['renderer error', '7', 1, '0'],
        ['hidden Cocoa quit', '0', 0, '1'],
    ]) {
        await t.test(label, async () => {
            const preview = spawn(entry, [], {cwd: directory, stdio: ['ignore', 'pipe', 'pipe'],
                env: {...process.env, CRISPBASIC_IDE_PREVIEW_HOME: state, CRISPBASIC_IDE_PREVIEW_HEADLESS: '1',
                    CRISPBASIC_IDE_PREVIEW_HEADLESS_COCOA: hiddenCocoa, CRISPBASIC_TEST_RENDERER_EXIT: rendererExit}});
            const closed = once(preview, 'close');
            let ready, stderr = '', stdout = '', group;
            preview.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
            const data = new Promise(resolve => {
                preview.stdout.setEncoding('utf8').on('data', chunk => {
                    stdout += chunk;
                    if (stdout.includes('\n')) resolve(stdout.trim());
                });
            });
            try {
                ready = await Promise.race([data, closed.then(([code]) => { throw new Error(`Exited ${code}: ${stderr}`); }),
                    delay(10000, null, {ref: false})]);
                assert.match(ready ?? '', /^\d+ \d+ \/(?:private\/)?tmp\/crispbasic-ide-[^/]+$/);
                const [renderer, grandchild, temporary] = ready.split(' ');
                group = Number(renderer);
                assert.equal(await readFile(saved, 'utf8'), 'Saved program');
                if (!rendererExit) preview.kill('SIGTERM');
                assert.deepEqual(await Promise.race([closed, delay(5000, null, {ref: false})]), [status, null], stderr);
                if (status) assert.match(stderr, /In-process IDE exited with status 7/);
                await assert.rejects(lstat(temporary), {code: 'ENOENT'});
                for (const pid of [renderer, grandchild]) {
                    const deadline = Date.now() + 2000;
                    while (spawnSync('/bin/ps', ['-p', pid, '-o', 'pid=']).status === 0) {
                        assert.ok(Date.now() < deadline, `Renderer descendant ${pid} is still alive`);
                        await delay(20);
                    }
                }
                group = undefined;
            } finally {
                if (group) {
                    try { process.kill(-group, 'SIGKILL'); }
                    catch (error) { if (error.code !== 'ESRCH') throw error; }
                }
                if (preview.exitCode === null && preview.signalCode === null) preview.kill('SIGKILL');
                await closed;
            }
        });
    }
});
