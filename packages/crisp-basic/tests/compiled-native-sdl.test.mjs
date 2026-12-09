// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {runCompiledNativeSDL} from '../src/run-compiled-native-sdl.mjs';
import {hostSDLTarget} from '../scripts/sdl-native-targets.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const supported = ['linux', 'darwin', 'win32'].includes(process.platform);
const pack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native', hostSDLTarget(), 'runtime'));
const available = supported && existsSync(join(pack, 'runtime.json'));
const required = process.env.CRISPBASIC_REQUIRE_NATIVE_SDL === '1';
const execution = {skip: !available && !required && 'matching full native SDL runtime unavailable', timeout: 30000};
const env = {SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy',
    ...(process.platform === 'linux' ? {SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'offscreen'} : {}),
    ...(process.platform === 'win32' ? {SDL_VIDEODRIVER: 'dummy'} : {})};
const digest = value => createHash('sha256').update(value).digest('hex');

test('native SDL wrapper rejects conflicting lifetime ownership before starting a renderer', async () => {
    await assert.rejects(runCompiledNativeSDL('unused', {sdl: []}), /sdl must be an options object/);
    await assert.rejects(runCompiledNativeSDL('unused', {provider: {}}), /owns its graphics provider/);
    await assert.rejects(runCompiledNativeSDL('unused', {sdl: {signal: new AbortController().signal}}), /Pass one signal/);
});

test('native SDL wrapper runs a real compiled application twice with fresh renderer state', execution, async t => {
    assert.ok(available, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-native-sdl-wrapper-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const source = 'MODE 8\nGCOL 0,1\nRECTANGLE FILL 0,0,80,80\nPRINT ;POINT(20,20);":";WIDTH("A")\nEND\n';
    const c = compileSource(source, {allowNativeGraphics: true, filename: 'wrapper.bas'}).c;
    const cPath = join(directory, 'program.c'), executable = join(directory, process.platform === 'win32' ? 'program.exe' : 'program');
    await writeFile(cPath, c);
    const build = spawnSync(process.env.CRISP_BASIC_C99_CC || process.env.CC || 'gcc', ['-std=c99', '-O1', cPath, '-lm', '-o', executable],
        {encoding: 'utf8', timeout: 30000});
    assert.ifError(build.error); assert.equal(build.status, 0, build.stderr);
    const runs = [];
    for (let boot = 0; boot < 2; boot++) {
        const result = await runCompiledNativeSDL(executable, {timeoutMs: 10000, sdl: {runtimePack: pack, env}});
        assert.equal(result.exitCode, 0, result.stderr.toString());
        assert.equal(result.signal, null);
        assert.equal(result.stderr.length, 0);
        assert.ok(result.stdout.toString('latin1').endsWith('1:16\r\n'), result.stdout.toString('latin1'));
        assert.deepEqual(result.requests.map(record => record.operation), [1, 16]);
        assert.equal(result.graphics.graphicsRevision, 6);
        runs.push({boot: boot + 1, exitCode: result.exitCode, stdoutSha256: digest(result.stdout),
            requests: result.requests, renderer: result.graphics});
    }
    assert.equal(runs[0].stdoutSha256, runs[1].stdoutSha256);
    const output = join(root, '.build/native-sdl-qualification'); await mkdir(output, {recursive: true});
    const sourcePaths = ['src/compiled-native-graphics-host.mjs', 'src/native-sdl-graphics.mjs',
        'src/run-compiled-native-sdl.mjs', 'src/compiler/index.mjs', 'src/compiler/platform.mjs',
        'src/compiler/runtime.mjs', 'tests/compiled-native-sdl.test.mjs'];
    const sourceInputs = Object.fromEntries(await Promise.all(sourcePaths.map(async path => [path, digest(await readFile(join(root, path)))])));
    await writeFile(join(output, 'wrapper.json'), JSON.stringify({schemaVersion: 1, passed: true,
        host: {platform: process.platform, architecture: process.arch, node: process.version},
        sourceSha256: digest(source), cSha256: digest(c), executableSha256: digest(await readFile(executable)),
        sourceInputs, runs}, null, 2) + '\n');
});

test('a slow renderer-backed timer leaves the main loop responsive', execution, async t => {
    assert.ok(available, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-native-sdl-timer-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const source = `ticks%=0
ON TIME ticks%+=1 : WAIT 35 : p%=POINT(0,0) : RETURN
REPEAT
WAIT 5
UNTIL ticks%>0 OR TIME>=300
FOR i%=1 TO 3
PRINT ;i%
NEXT
ON TIME OFF
IF ticks%=0 THEN QUIT 1
END
`;
    const cPath = join(directory, 'timer.c'), executable = join(directory, process.platform === 'win32' ? 'timer.exe' : 'timer');
    await writeFile(cPath, compileSource(source, {allowNativeGraphics: true, filename: 'timer.bas'}).c);
    const build = spawnSync(process.env.CRISP_BASIC_C99_CC || process.env.CC || 'gcc',
        ['-std=c99', '-O1', cPath, '-lm', '-o', executable], {encoding: 'utf8', timeout: 30000});
    assert.ifError(build.error); assert.equal(build.status, 0, build.stderr);
    const result = await runCompiledNativeSDL(executable, {timeoutMs: 10000, maxGraphicsRequests: 80,
        sdl: {runtimePack: pack, env}});
    assert.equal(result.exitCode, 0, result.stderr.toString());
    assert.match(result.stdout.toString('latin1'), /1\r\n2\r\n3\r\n/);
    const eventPolls = result.requests.filter(({operation}) => operation === 24);
    assert.ok(eventPolls.length >= 2, 'the real timer fired again during the slow handler');
    assert.ok(eventPolls.every(({results}) => results[0] !== 0), 'the renderer was never polled with no event pending');
    assert.ok(eventPolls.length <= 30, `received ${eventPolls.length} polls for three main-loop iterations`);
    t.diagnostic(`Timer stress completed with ${eventPolls.length} event polls and ${result.requests.length} requests`);
});
