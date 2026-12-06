import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp, mkdir, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {bundleSDL} from '../src/bundle-sdl.mjs';
import {bundleVDU, createVDUReplaySource, VDU_REPLAY_ASSET_PATH} from '../src/vdu-replay.mjs';
import {hostSDLTarget, sdlNativeTarget} from '../scripts/sdl-native-targets.mjs';
import {sdlBundleExecutable} from './helpers/sdl-bundle-executable.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = process.env.CRISP_BASIC_TEST_NATIVE_TARGET || hostSDLTarget();
const configuration = sdlNativeTarget(target);
const runtimePack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native', target, 'runtime'));
assert.ok(existsSync(join(runtimePack, 'runtime.json')), 'Full SDL runtime pack missing: ' + runtimePack);
const runner = process.env.CRISP_BASIC_TEST_NATIVE_RUNNER ? JSON.parse(process.env.CRISP_BASIC_TEST_NATIVE_RUNNER) : undefined;
const env = {...process.env,
    SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || (configuration.platform === 'linux' ? 'offscreen' : 'dummy'),
    SDL_RENDER_DRIVER: process.env.SDL_RENDER_DRIVER || 'software',
    SDL_AUDIODRIVER: process.env.SDL_AUDIODRIVER || 'dummy', CRISP_BASIC_VDU_STDOUT: '1', CRISP_BASIC_BATCH: '1'};
function run(path, directory) {
    const runnerEnv = runner ? {CRISP_BASIC_SDL_RUNNER_EXE: runner.executable,
        CRISP_BASIC_SDL_RUNNER_ARGC: String((runner.args || []).length),
        ...Object.fromEntries((runner.args || []).map((arg, i) => ['CRISP_BASIC_SDL_RUNNER_ARG_' + i, arg]))} : {};
    const result = spawnSync(runner?.executable || path, runner ? [...(runner.args || []), path] : [], {
        cwd: directory, env: {...env, ...runnerEnv, TMPDIR: join(directory, 'extract')},
        timeout: 30000, maxBuffer: 2 << 20
    });
    assert.equal(result.error, undefined, result.error?.message);
    assert.equal(result.signal, null, result.stderr?.toString());
    assert.equal(result.status, 0, result.stderr?.toString());
    return result.stdout;
}
async function setup(t) {
    const directory = await mkdtemp(join(tmpdir(), 'crisp-vdu-sdl-test-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    await mkdir(join(directory, 'extract'));
    return directory;
}

const glyphs = [22, 8];
for (let group = 0; group < 32; ++group) glyphs.push(23, 128 + group, ...Array.from({length: 8}, (_, i) => group * 8 + i));
for (const [name, input] of [
    ['empty', Buffer.alloc(0)],
    ['all octets in valid user-glyph commands', Buffer.from(glyphs)],
    ['NUL, high bytes and CR/LF', Buffer.from([22, 8, 65, 0, 255, 13, 10, 128, 129])],
    ['unfinished plot command', Buffer.from([22, 8, 25, 69, 255])]
]) test('native SDL replay preserves ' + name, async t => {
    const directory = await setup(t), filename = join(directory, 'capture.vdu');
    await writeFile(filename, input);
    const result = await bundleVDU(input, {filename, output: join(directory, 'viewer'), target, runtimePack, hold: false});
    await rm(filename);
    assert.deepEqual(run(sdlBundleExecutable(result), directory), input);
    assert.deepEqual(await readdir(join(directory, 'extract')), [], 'extracted files are cleaned after finite replay');
});

test('native SDL binary reader matches independent drawing POINT and TINT observations', async t => {
    const directory = await setup(t);
    const drawing = 'MODE 8\nGCOL 0,1\nRECTANGLE FILL 0,0,80,80\nGCOL 0,2\nRECTANGLE FILL 120,0,80,80\n';
    // Probe the rendered state without changing it or writing console output.
    const probes = 'q%=OPENOUT("observations.bin")\n' +
        'BPUT#q%,POINT(20,20)\nBPUT#q%,POINT(140,20)\nBPUT#q%,POINT(220,20)\n' +
        'FOR i%=0 TO 1\nr%=TINT(20+120*i%,20)\n' +
        'BPUT#q%,r%\nBPUT#q%,r%>>8\nBPUT#q%,r%>>16\nNEXT\nCLOSE#q%\nEND\n';
    const direct = await bundleSDL(drawing + probes, {filename: join(directory, 'reference.bas'),
        output: join(directory, 'reference'), target, runtimePack});
    const bytes = run(sdlBundleExecutable(direct), directory), expected = await readFile(join(directory, 'observations.bin'));
    assert.deepEqual([...expected.subarray(0, 3)], [1, 2, 0], 'fixed independent POINT anchors');
    assert.equal(expected.length, 9);
    const asset = join(directory, 'replay.bin'); await writeFile(asset, bytes);
    // The production reader is used unchanged; only its terminal END is replaced
    // by the independently authored observation epilogue in this test harness.
    const source = createVDUReplaySource().replace(/END\n$/, probes);
    const replay = await bundleSDL(source, {filename: join(directory, 'reader.bas'),
        output: join(directory, 'reader'), target, runtimePack, assets: [{source: asset, path: VDU_REPLAY_ASSET_PATH}]});
    assert.deepEqual(run(sdlBundleExecutable(replay), directory), bytes);
    assert.deepEqual(await readFile(join(directory, 'observations.bin')), expected);
    assert.deepEqual(await readdir(join(directory, 'extract')), []);
});

test('native default hold forwards cancellation and removes its extracted runtime', {timeout: 25000}, async t => {
    const directory = await setup(t);
    // The macOS libc sizes the stdout buffer to Node's 64 KiB socket block.
    // Send one extra VDU no-op to force a flush before the reader blocks in GET.
    const input = Buffer.alloc((configuration.platform === 'darwin' ? 65536 : 8192) + 1);
    const result = await bundleVDU(input, {filename: join(directory, 'hold.vdu'),
        output: join(directory, 'hold-viewer'), target, runtimePack});
    assert.equal(result.replay.hold, 'key');
    const runnerEnv = runner ? {CRISP_BASIC_SDL_RUNNER_EXE: runner.executable,
        CRISP_BASIC_SDL_RUNNER_ARGC: String((runner.args || []).length),
        ...Object.fromEntries((runner.args || []).map((arg, i) => ['CRISP_BASIC_SDL_RUNNER_ARG_' + i, arg]))} : {};
    const executable = sdlBundleExecutable(result);
    const child = spawn(runner?.executable || executable, runner ? [...(runner.args || []), executable] : [], {
        cwd: directory, env: {...env, ...runnerEnv, TMPDIR: join(directory, 'extract')},
        detached: true, stdio: ['ignore', 'pipe', 'pipe']
    });
    let closed = false, output = Buffer.alloc(0), errors = '';
    const completion = new Promise((resolve, reject) => {
        child.once('error', reject);
        child.once('close', (code, signal) => { closed = true; resolve({code, signal}); });
    });
    const bounded = (promise, milliseconds, message) => new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(message)), milliseconds);
        promise.then(value => { clearTimeout(timer); resolve(value); }, error => { clearTimeout(timer); reject(error); });
    });
    t.after(async () => {
        if (!closed) {
            try { process.kill(-child.pid, 'SIGKILL'); } catch (error) { if (error.code !== 'ESRCH') throw error; }
            await bounded(completion, 3000, 'Could not stop the hold test process');
        }
    });
    child.stderr.on('data', bytes => { errors += bytes.toString(); });
    const started = new Promise((resolve, reject) => {
        child.stdout.on('data', bytes => {
            output = Buffer.concat([output, bytes]);
            if (output.length >= 4096) resolve();
        });
        completion.then(() => reject(new Error('Native hold exited before cancellation: ' + errors)), reject);
    });
    await bounded(started, 15000, 'Native replay did not emit its initial bytes');
    await new Promise(resolve => setTimeout(resolve, 50));
    if (closed) {
        const {code, signal} = await completion;
        assert.fail(`The native default exited at EOF (${code ?? signal}): ${errors}`);
    }
    child.kill('SIGTERM');
    const stopped = await bounded(completion, 5000, 'Launcher did not forward SIGTERM while the reader held');
    assert.equal(stopped.signal, null, 'launcher should reap its child and perform normal cleanup');
    assert.ok(stopped.code === 0 || stopped.code === 143, `Unexpected cancellation exit ${stopped.code}: ${errors}`);
    assert.ok(output.length >= 4096);
    assert.ok(output.every(byte => byte === 0), 'holding and cancellation must not append display text');
    assert.deepEqual(await readdir(join(directory, 'extract')), []);
});
