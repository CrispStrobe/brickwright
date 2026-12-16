// SPDX-License-Identifier: BSD-3-Clause
// Actual generated machine code and SDL dummy/disk audio; no physical-device claim.
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {copyFile, mkdir, mkdtemp, readFile, writeFile} from 'node:fs/promises';
import {dirname, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test, {after} from 'node:test';
import {buildCompiledAppSDL, splitPkgConfigFlags} from '../scripts/compiled-app-sdl-build.mjs';
import {prepareSource} from '../src/source.mjs';
import {audioCommand, buildPinnedAudioReference} from './helpers/compiled-app-sdl-audio-reference.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const required = process.env.CRISPBASIC_REQUIRE_APP_SDL === '1';
const requireReference = process.env.CRISPBASIC_REQUIRE_APP_SDL_REFERENCE === '1';
const execution = {skip: !required && 'Set CRISPBASIC_REQUIRE_APP_SDL=1 with the Linux x64 SDL2 dependencies', timeout: 240000};
const output = join(root, '.build/native-sdl-qualification/compiled-app-sdl-audio');
const runtimePack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native/linux-x64/runtime'));
const referenceAvailable = existsSync(join(runtimePack, 'runtime.json')) && existsSync(join(runtimePack, 'bbcsdl'));
const displayEnv = {SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'dummy', SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy'};
const digest = value => createHash('sha256').update(value).digest('hex');
const records = [];
// Freeze qualification inputs before any build. The Escape driver is compiled
// from this snapshot, so concurrent checkout edits cannot change the probe.
const driverPath = 'tests/fixtures/compiled-app-sdl-audio-driver.c';
const testSources = new Map(await Promise.all([
    'tests/compiled-app-sdl-audio.test.mjs',
    'tests/helpers/compiled-app-sdl-audio-reference.mjs', driverPath
].map(async path => [path, await readFile(join(root, path))])));
const testInputs = [...testSources].map(([path, bytes]) => ({path, bytes: bytes.length, sha256: digest(bytes)}));
let testSnapshotRoot;
if (required) {
    await mkdir(output, {recursive: true});
    testSnapshotRoot = await mkdtemp(join(output, 'test-inputs-'));
    for (const input of testInputs) {
        const snapshot = join(testSnapshotRoot, input.path);
        await mkdir(dirname(snapshot), {recursive: true});
        await writeFile(snapshot, testSources.get(input.path));
        input.snapshot = relative(root, snapshot);
    }
}
function publicEnvironment(overrides) {
    assert.ok(Object.entries(overrides).every(([name, value]) => typeof value === 'string' &&
        (name === 'PATH' || name === 'ASAN_OPTIONS' || name.startsWith('SDL_'))),
    'Only explicit SDL/ASan/PATH qualification overrides are recorded');
    return {...overrides};
}
function verify(name, body) {
    test(name, execution, async t => {
        const record = {name, status: 'running'}; records.push(record);
        try { await body(t, record); record.status = 'passed'; }
        catch (error) { record.status = 'failed'; record.error = error.stack || String(error); throw error; }
    });
}
function sanitizedOptions() {
    const flags = (name, query) => process.env[name] ? JSON.parse(process.env[name]) :
        splitPkgConfigFlags(execFileSync(process.env.PKG_CONFIG || 'pkg-config', [query, 'sdl2', 'SDL2_ttf'], {encoding: 'utf8'}));
    return {sdlCflags: [...flags('CRISPBASIC_APP_SDL_CFLAGS', '--cflags'), '-fsanitize=address', '-fno-omit-frame-pointer', '-fno-pie'],
        sdlLibs: [...flags('CRISPBASIC_APP_SDL_LIBS', '--libs'), '-fsanitize=address', '-no-pie'],
        env: {ASAN_OPTIONS: 'detect_leaks=0:abort_on_error=1:symbolize=0'}};
}
async function build(source, name, record, {sanitized = false, hook = false, example} = {}) {
    await mkdir(output, {recursive: true});
    const directory = await mkdtemp(join(output, name + '-'));
    let descriptorPath = example;
    if (example) {
        const descriptor = JSON.parse(await readFile(example, 'utf8'));
        source = await readFile(join(dirname(example), descriptor.entry), 'latin1');
    } else {
        descriptorPath = join(directory, 'app.json');
        await writeFile(join(directory, 'program.bas'), source, 'latin1');
        await writeFile(descriptorPath, JSON.stringify({schemaVersion: 1, id: 'org.crispbasic.audio.' + name.replaceAll('-', ''),
            name: 'SDL audio ' + name, entry: 'program.bas', profile: 'bbc-aot-v1', target: 'linux-x64',
            numericProfile: 'binary64', encoding: 'latin1', capabilities: ['bbc.vdu', 'bbc.sound', 'bbc.keyboard', 'clock'],
            resources: [], build: {optimization: '1'}}));
    }
    const built = join(directory, 'build'), options = sanitized ? sanitizedOptions() : {};
    const receipt = await buildCompiledAppSDL(descriptorPath, built, options);
    assert.equal(receipt.provider, 'sdl2-renderer-audio-v1');
    assert.equal(receipt.readiness.nativePackage, false);
    assert.equal(receipt.readiness.reusableInstances, false);
    assert.equal(receipt.audio.sampleRate, 44100);
    const normalExecutable = join(built, 'app'), hookCommands = [];
    let candidate = normalExecutable;
    if (hook) {
        const host = receipt.commands.find(entry => entry.args.includes('-c') && entry.args.some(arg => arg.endsWith('/sdl/app/host.c')));
        const main = receipt.commands.find(entry => entry.args.includes('-c') && entry.args.some(arg => arg.endsWith('/sdl/app/main.c')));
        const link = receipt.commands.find(entry => entry.args.includes('-Wl,--gc-sections'));
        assert.ok(host && main && link);
        const compile = (entry, source, object) => {
            const args = [...entry.args, '-DCRISPBASIC_SDL_APP_TEST_HOOK=1'];
            args[args.indexOf('-c') + 1] = source;
            args[args.indexOf('-o') + 1] = object;
            hookCommands.push({command: entry.command, args});
            audioCommand(entry.command, args, {env: {...process.env, ...options.env}});
        };
        const hostObject = join(directory, 'hook-host.o'), driverObject = join(directory, 'hook-driver.o');
        compile(host, host.args[host.args.indexOf('-c') + 1], hostObject);
        const driverSnapshot = join(testSnapshotRoot, driverPath);
        const driverIdentity = testInputs.find(input => input.path === driverPath);
        assert.equal(digest(await readFile(driverSnapshot)), driverIdentity.sha256);
        compile(main, driverSnapshot, driverObject);
        record.hookDriver = {...driverIdentity};
        candidate = join(directory, 'hook-app');
        const args = link.args.map(arg => arg === host.args[host.args.indexOf('-o') + 1] ? hostObject :
            arg === main.args[main.args.indexOf('-o') + 1] ? driverObject : arg);
        args[args.indexOf('-o') + 1] = candidate;
        args[args.findIndex(arg => arg.startsWith('-Wl,-Map,'))] = '-Wl,-Map,' + join(directory, 'hook-app.map');
        hookCommands.push({command: link.command, args});
        audioCommand(link.command, args, {env: {...process.env, ...options.env}});
    }
    const relocated = join(directory, 'relocated app'), emptyPath = join(directory, 'no commands');
    await mkdir(relocated); await mkdir(emptyPath);
    const executable = join(relocated, 'app'); await copyFile(candidate, executable);
    Object.assign(record, {directory: relative(root, directory), sourceSha256: digest(source),
        build: receipt, productionExecutableSha256: digest(await readFile(normalExecutable)),
        executedExecutableSha256: digest(await readFile(executable)), testHook: hook, hookCommands,
        sanitized, runs: []});
    return {source, directory, executable, emptyPath, record, hook, env: options.env || {}};
}
async function run(app, name, {flags = [], expectedStatus = 0, env = {}, pcm = false} = {}) {
    const vduPath = join(app.directory, name + '.vdu'), requestsPath = join(app.directory, name + '.requests.jsonl');
    const audioPath = join(app.directory, name + '.pcm');
    const args = app.hook ? [name, vduPath, requestsPath] :
        ['--capture-vdu', vduPath, '--capture-requests', requestsPath, ...flags];
    const cwd = dirname(app.executable);
    const environment = publicEnvironment({...app.env, ...displayEnv, PATH: app.emptyPath,
        ...(pcm ? {SDL_AUDIODRIVER: 'disk', SDL_DISKAUDIOFILE: audioPath, SDL_DISKAUDIODELAY: '10'} : {}), ...env});
    const result = spawnSync(app.executable, args, {cwd,
        env: {...process.env, ...environment},
        stdio: ['ignore', 'pipe', 'pipe'], timeout: 15000, maxBuffer: 8 << 20});
    await writeFile(join(app.directory, name + '.stderr'), result.stderr || Buffer.alloc(0));
    assert.ifError(result.error); assert.equal(result.signal, null, result.stderr?.toString());
    assert.equal(result.status, expectedStatus, result.stderr?.toString());
    assert.match(result.stderr.toString(), /worker joined before renderer shutdown/);
    assert.doesNotMatch(result.stderr.toString(), /AddressSanitizer|test audio Escape injection failed/);
    const vdu = await readFile(vduPath), text = vdu.toString('latin1');
    const requestsText = (await readFile(requestsPath, 'utf8')).trim();
    const requests = requestsText ? requestsText.split('\n').map(line => JSON.parse(line)) : [];
    for (const [index, request] of requests.entries()) {
        assert.equal(request.sequence, index + 1);
        assert.ok(request.vduBytes >= (requests[index - 1]?.vduBytes || 0) && request.vduBytes <= vdu.length);
    }
    const audio = pcm ? await readFile(audioPath) : null;
    app.record.runs.push({name, status: result.status, testHook: app.hook, workerJoined: true,
        argv: [app.executable, ...args], cwd, environment,
        executableSha256: digest(await readFile(app.executable)), vduBytes: vdu.length, vduSha256: digest(vdu),
        requests, stderrSha256: digest(result.stderr), ...(audio ? {pcmBytes: audio.length, pcmSha256: digest(audio)} : {})});
    return {vdu, text, requests, audio, stderr: result.stderr.toString()};
}
async function comparePCM(app, audio, oracle, name, {referenceStartup = false} = {}) {
    assert.ok(audio.length >= 16384, 'actual callback emitted enough PCM to compare multiple buffers');
    assert.equal(audio.length % 4, 0, 'interleaved S16 stereo frames are complete');
    const expectedPath = join(app.directory, name + '-oracle.pcm');
    const oracleArgs = [String(audio.length / 4), '1', '-15', '89', '255', expectedPath];
    audioCommand(oracle.executable, oracleArgs);
    const expected = await readFile(expectedPath);
    const onset = bytes => {
        for (let frame = 0; frame < bytes.length / 4; ++frame)
            if (bytes.readInt16LE(frame * 4) || bytes.readInt16LE(frame * 4 + 2)) return frame;
        assert.fail('an all-silent callback is not sound evidence');
    };
    const offset = onset(audio) - onset(expected);
    assert.ok(offset >= 0);
    // The disk driver can write paused-device silence before the first
    // callback. The reference additionally unpauses before enqueueing its
    // note, so its mixer can generate complete silent 50ms blocks. Neither
    // contributes authored sound; account for these exact quanta only.
    let startupQuanta = null;
    const startupLimits = {pausedDeviceBuffers: 4, preEnqueueMixerBlocks: referenceStartup ? 2 : 0};
    for (let paused = 0; paused <= Math.min(offset, startupLimits.pausedDeviceBuffers * 1024); paused += 1024) {
        const mixer = offset - paused;
        if (mixer % 2205 === 0 && mixer <= startupLimits.preEnqueueMixerBlocks * 2205) {
            startupQuanta = {pausedDeviceFrames: paused, preEnqueueMixerFrames: mixer}; break;
        }
    }
    assert.ok(startupQuanta, 'startup silence uses only whole SDL buffers and reference mixer ticks');
    assert.ok(audio.length - offset * 4 >= 16384, 'enough complete sound after startup silence');
    assert.ok(audio.subarray(0, offset * 4).every(byte => byte === 0));
    const actualSound = audio.subarray(offset * 4), expectedSound = expected.subarray(0, actualSound.length);
    assert.ok(new Set(actualSound).size > 8, 'substantive varying PCM reaches the device');
    if (!actualSound.equals(expectedSound)) {
        let index = 0; while (index < actualSound.length && actualSound[index] === expectedSound[index]) ++index;
        assert.fail(`PCM differs at sound byte ${index}: actual=${actualSound[index]}, pinned=${expectedSound[index]}; captures retained`);
    }
    return {pcmBytes: audio.length, comparedBytes: audio.length - offset * 4, leadingSilentFrames: offset,
        startupQuanta, startupLimits,
        oracleCommand: {argv: [oracle.executable, ...oracleArgs], cwd: root},
        pcmSha256: digest(audio), expectedPrefixSha256: digest(expected.subarray(0, audio.length - offset * 4))};
}

verify('the unchanged relocated executable produces exact pinned PCM through the SDL audio device', async (t, record) => {
    const source = 'SOUND 1,-15,89,255\nWAIT 30\nPRINT "|TONE|"\nEND\n';
    const app = await build(source, 'tone', record);
    const actual = await run(app, 'disk', {pcm: true});
    assert.equal(actual.text, '|TONE|\r\n');
    assert.deepEqual(actual.requests.map(({operation, args, status}) => ({operation, args, status})), [
        {operation: 7, args: [1, -15, 89, 255], status: 0}, {operation: 6, args: [30], status: 0}]);
    const oracle = buildPinnedAudioReference(app.directory);
    record.referenceMixer = oracle;
    record.actualPCM = await comparePCM(app, actual.audio, oracle, 'actual');
    const skipped = !referenceAvailable && !requireReference;
    await t.test('independently executed pinned BBCSDL agrees in VDU bytes and captured PCM', {
        skip: skipped && 'Pinned SDL reference unavailable'
    }, async () => {
        assert.ok(referenceAvailable, 'CRISPBASIC_REQUIRE_APP_SDL_REFERENCE requires the pinned runtime');
        const lock = JSON.parse(await readFile(join(root, 'sdl/upstream.lock.json'), 'utf8')).bbcSDL;
        const metadata = JSON.parse(await readFile(join(runtimePack, 'runtime.json'), 'utf8'));
        const runtime = join(runtimePack, 'bbcsdl');
        assert.equal(metadata.upstreamCommit, lock.commit);
        assert.equal(metadata.localInputs['sdl/patch-upstream.mjs'], digest(await readFile(join(root, 'sdl/patch-upstream.mjs'))));
        assert.equal(metadata.files.find(file => file.path === 'bbcsdl')?.sha256, digest(await readFile(runtime)));
        const filename = join(app.directory, 'reference.bas'), pcmPath = join(app.directory, 'reference.pcm');
        await writeFile(filename, prepareSource(source, {filename}).numberedSource, 'latin1');
        const environment = publicEnvironment({...displayEnv,
            SDL_AUDIODRIVER: 'disk', SDL_DISKAUDIOFILE: pcmPath, SDL_DISKAUDIODELAY: '10'});
        const result = spawnSync(runtime, [filename], {cwd: app.directory, timeout: 15000, maxBuffer: 8 << 20,
            env: {...process.env, ...environment, LD_LIBRARY_PATH: runtimePack,
                CRISP_BASIC_SOURCE: filename, CRISP_BASIC_PROGRAM_PATH: filename,
                CRISP_BASIC_CWD: app.directory, CRISP_BASIC_BATCH: '1', CRISP_BASIC_VDU_STDOUT: '1'}});
        await writeFile(join(app.directory, 'reference.vdu'), result.stdout || Buffer.alloc(0));
        await writeFile(join(app.directory, 'reference.stderr'), result.stderr || Buffer.alloc(0));
        assert.ifError(result.error); assert.equal(result.signal, null, result.stderr?.toString());
        assert.equal(result.status, 0, result.stderr?.toString()); assert.deepEqual(result.stdout, actual.vdu);
        record.reference = {executed: true, upstreamCommit: lock.commit,
            argv: [runtime, filename], cwd: app.directory, environment,
            launchInputs: {runtimePack, source: filename, programPath: filename,
                workingDirectory: app.directory, batch: true, vduStdout: true},
            runtimeSha256: digest(await readFile(runtime)), sourceSha256: digest(await readFile(filename)),
            runtimeReceiptSha256: digest(await readFile(join(runtimePack, 'runtime.json'))),
            ...await comparePCM(app, await readFile(pcmPath), oracle, 'reference', {referenceStartup: true})};
    });
    if (!skipped) assert.equal(record.reference?.executed, true);
});

verify('finite SOUND queues wake blocked producers and SOUND OFF permits clean reopening', async (t, record) => {
    const app = await build('FOR i%=1 TO 12\nSOUND 1,-12,50+i%,1\nNEXT\nSOUND OFF\n' +
        'SOUND 2,-8,120,255\nWAIT 10\nSOUND OFF\nPRINT "|DONE|"\nEND\n', 'progress', record);
    const actual = await run(app, 'dummy');
    assert.equal(actual.text, '|DONE|\r\n');
    assert.equal(actual.requests.filter(request => request.operation === 7).length, 13);
    assert.equal(actual.requests.filter(request => request.operation === 9).length, 2);
    assert.ok(actual.requests.every(request => request.status === 0));
});
verify('window close wakes a saturated infinite SOUND producer under ASan', async (t, record) => {
    const app = await build('PRINT "|BEFORE|"\nFOR i%=1 TO 5\nSOUND 1,-15,89,255\nNEXT\nPRINT "|AFTER|"\nEND\n',
        'full', record, {sanitized: true});
    const actual = await run(app, 'close', {flags: ['--close-after-ms', '400'], expectedStatus: 130});
    assert.equal(actual.text, '|BEFORE|\r\n');
    assert.deepEqual(actual.requests.filter(request => request.operation === 7).map(request => request.status), [0, 0, 0, 0, -3]);
});
verify('active SDL callbacks stop safely when close cancels a compute-only worker', async (t, record) => {
    const app = await build('SOUND 1,-15,89,255\nPRINT "|ACTIVE|"\nREPEAT\nUNTIL FALSE\n',
        'active', record, {sanitized: true});
    const actual = await run(app, 'close', {flags: ['--close-after-ms', '250'], expectedStatus: 130});
    assert.equal(actual.text, '|ACTIVE|\r\n');
    assert.equal(actual.requests.find(request => request.operation === 7)?.status, 0);
});
verify('audio continues while WAIT is pending and close cancels the borrowed request', async (t, record) => {
    const app = await build('SOUND 1,-15,89,255\nWAIT 1000000\nPRINT "|AFTER|"\nEND\n', 'wait', record);
    const actual = await run(app, 'close', {flags: ['--close-after-ms', '250'], expectedStatus: 130, pcm: true});
    assert.equal(actual.text, '');
    assert.deepEqual(actual.requests.map(request => request.status), [0, -3]);
    assert.ok(new Set(actual.audio).size > 8, 'actual callback ran while the BASIC worker was waiting');
});
for (const scenario of ['escape-full', 'escape-line']) {
    verify(`Escape silences old audio and allows ON ERROR recovery during ${scenario === 'escape-full' ? 'a full queue' : 'INPUT LINE'}`, async (t, record) => {
        const source = 'ON ERROR PRINT "|ESC|";ERR:SOUND 1,-10,120,1:WAIT 10:PRINT "|RECOVERED|":END\n' +
            `FOR i%=1 TO ${scenario === 'escape-full' ? 5 : 4}\nSOUND 1,-15,89,255\nNEXT\n` +
            (scenario === 'escape-line' ? 'INPUT LINE "" s$\n' : '') + 'PRINT "|UNEXPECTED|"\nEND\n';
        const app = await build(source, scenario, record, {hook: true});
        const actual = await run(app, scenario);
        assert.equal(actual.text, '|ESC|17\r\n|RECOVERED|\r\n');
        assert.equal(actual.requests.find(request => request.status === 17)?.operation, scenario === 'escape-full' ? 7 : -1);
        const sounds = actual.requests.filter(request => request.operation === 7);
        assert.deepEqual(sounds.at(-1).args, [1, -10, 120, 1]); assert.equal(sounds.at(-1).status, 0);
    });
}
verify('unavailable audio fails explicitly before later BASIC output', async (t, record) => {
    const app = await build('SOUND 1,-15,53,1\nPRINT "|UNEXPECTED|"\nEND\n', 'unavailable', record);
    const actual = await run(app, 'missing-driver', {expectedStatus: 70, env: {SDL_AUDIODRIVER: 'crispbasic-missing-audio-driver'}});
    assert.equal(actual.text, '');
    assert.equal(actual.requests.find(request => request.operation === 7)?.status, 255);
    assert.match(actual.stderr, /audio|Audio/);
});
verify('ENVELOPE and ignored SOUND do not acquire an unavailable audio device', async (t, record) => {
    const app = await build('ENVELOPE 1,1,0,0,0,0,0,0,126,0,-126,-126,126,126\n' +
        'SOUND &2001,-128,53,1\nSOUND OFF\nPRINT "|LAZY|"\nEND\n', 'lazy', record);
    const actual = await run(app, 'missing-driver', {env: {SDL_AUDIODRIVER: 'crispbasic-missing-audio-driver'}});
    assert.equal(actual.text, '|LAZY|\r\n'); assert.ok(actual.requests.every(request => request.status === 0));
});
verify('unsafe narrowed amplitude refuses instead of reading outside the pinned table', async (t, record) => {
    const app = await build('SOUND 1,-16,53,1\nPRINT "|UNEXPECTED|"\nEND\n', 'refusal', record, {sanitized: true});
    const actual = await run(app, 'invalid', {expectedStatus: 70});
    assert.equal(actual.text, '');
    assert.equal(actual.requests.find(request => request.operation === 7)?.status, 255);
    assert.match(actual.stderr, /amplitude|level/);
});
verify('the shipped soundboard draws its startup pixel and plays after relocation without tools', async (t, record) => {
    const app = await build('', 'example', record, {example: join(root, 'examples/compiler/compiled-app-sound.json')});
    const actual = await run(app, 'close', {flags: ['--close-after-ms', '800'], expectedStatus: 130, pcm: true});
    assert.match(actual.text, /Startup pixel: 2\r\n/);
    assert.ok(actual.requests.some(request => request.operation === 8 && request.status === 0));
    assert.ok(actual.requests.some(request => request.operation === 7 && request.status === 0));
    assert.ok(actual.requests.some(request => request.operation === 5 && request.status === 0));
    assert.ok(new Set(actual.audio).size > 8, 'the real startup envelope reached the audio callback');
});
after(async () => {
    if (!required) return;
    await mkdir(output, {recursive: true});
    await writeFile(join(output, 'qualification.json'), JSON.stringify({schemaVersion: 1,
        kind: 'crispbasic-compiled-app-sdl-audio', host: `${process.platform}-${process.arch}`,
        passed: records.length > 0 && records.every(record => record.status === 'passed'),
        testInputs,
        scope: 'Generated native program, SDL dummy/disk callbacks and synthetic Escape. PCM establishes captured-content fidelity after bounded zero startup; onset latency, overall playback duration and physical audio devices remain unqualified.',
        records}, null, 2) + '\n');
});
