// SPDX-License-Identifier: BSD-3-Clause
// The actual SDL event loop must wake a blocked compiled SOUND producer when
// its output device disappears. Synthetic events do not qualify hot-plugged
// physical hardware; the normal executable retains no injection mechanism.
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFile, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {dirname, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {buildCompiledAppSDL, splitPkgConfigFlags} from '../scripts/compiled-app-sdl-build.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const required = process.env.CRISPBASIC_REQUIRE_APP_SDL === '1';
const digest = value => createHash('sha256').update(value).digest('hex');
const source = 'ON ERROR PRINT "|UNEXPECTED HANDLER|":END\nPRINT "|START|"\n' +
    'FOR i%=1 TO 5\nSOUND 1,-15,89,255\nNEXT\nPRINT "|UNREACHABLE|"\nEND\n';
const sourcePaths = ['tests/compiled-app-sdl-audio-removal.test.mjs',
    'tests/fixtures/compiled-app-sdl-audio-removal-driver.c',
    'sdl/app/audio.c', 'sdl/app/audio.h', 'sdl/app/host.c', 'sdl/app/host.h',
    'scripts/compiled-app-sdl-build.mjs'];

function command(tool, args, env) {
    const result = spawnSync(tool, args, {cwd: root, env, encoding: 'utf8',
        timeout: 120000, maxBuffer: 8 << 20});
    assert.ifError(result.error);
    assert.equal(result.signal, null, result.stderr);
    assert.equal(result.status, 0, result.stderr);
}

function sanitizedOptions() {
    const flags = (name, query) => process.env[name] ? JSON.parse(process.env[name]) :
        splitPkgConfigFlags(execFileSync(process.env.PKG_CONFIG || 'pkg-config',
            [query, 'sdl2', 'SDL2_ttf'], {encoding: 'utf8'}));
    return {
        sdlCflags: [...flags('CRISPBASIC_APP_SDL_CFLAGS', '--cflags'),
            '-fsanitize=address', '-fno-omit-frame-pointer', '-fno-pie'],
        sdlLibs: [...flags('CRISPBASIC_APP_SDL_LIBS', '--libs'), '-fsanitize=address', '-no-pie'],
        // Generated BASIC and the extracted renderer retain process-owned
        // allocations. ASan still checks invalid accesses and use after free.
        env: {ASAN_OPTIONS: 'detect_leaks=0:abort_on_error=1:symbolize=0'}
    };
}

test('owned SDL output removal wakes a full SOUND queue and ignores unrelated removal events', {
    skip: !required && 'Set CRISPBASIC_REQUIRE_APP_SDL=1 with the Linux x64 SDL2 development dependencies',
    timeout: 240000
}, async () => {
    assert.equal(process.platform, 'linux');
    assert.equal(process.arch, 'x64');
    const output = join(root, '.build/native-sdl-qualification/compiled-app-sdl-audio-removal');
    await mkdir(output, {recursive: true});
    await rm(join(output, 'qualification.json'), {force: true});
    const directory = await mkdtemp(join(output, 'run-'));
    const record = {schemaVersion: 1, kind: 'crispbasic-compiled-app-sdl-audio-removal',
        passed: false, directory: relative(root, directory), sourceSha256: digest(source),
        host: {platform: process.platform, architecture: process.arch, node: process.version},
        scope: 'Linux x64 SDL2 synthetic output-device removal with real dummy audio callbacks; no physical hot-plug claim',
        sanitizers: {address: true, leakScan: false, reason: 'Existing process-owned BASIC and renderer allocations'}};
    try {
        await writeFile(join(directory, 'program.bas'), source, 'latin1');
        const descriptorPath = join(directory, 'app.json');
        await writeFile(descriptorPath, JSON.stringify({schemaVersion: 1,
            id: 'org.crispbasic.sound.removal', name: 'SDL audio removal', entry: 'program.bas',
            profile: 'bbc-aot-v1', target: 'linux-x64', numericProfile: 'binary64', encoding: 'latin1',
            capabilities: ['bbc.vdu', 'bbc.sound'], resources: [], build: {optimization: '1'}}));
        const options = sanitizedOptions(), env = {...process.env, ...options.env};
        const receipt = await buildCompiledAppSDL(descriptorPath, join(directory, 'build'), options);
        record.build = receipt;
        assert.equal(receipt.provider, 'sdl2-renderer-audio-v1');
        assert.equal(receipt.readiness.nativePackage, false);
        const host = receipt.commands.find(entry => entry.args.includes('-c') &&
            entry.args.some(arg => arg.endsWith('/sdl/app/host.c')));
        const main = receipt.commands.find(entry => entry.args.includes('-c') &&
            entry.args.some(arg => arg.endsWith('/sdl/app/main.c')));
        const link = receipt.commands.find(entry => entry.args.includes('-Wl,--gc-sections'));
        assert.ok(host && main && link, 'receipt retains separate host, launcher and link commands');
        const productionSymbols = await readFile(join(directory, 'build/app-symbols.txt'), 'utf8');
        assert.doesNotMatch(productionSymbols, /__wrap_SDL_(Open|Close)AudioDevice|cb_sdl_audio_device_for_test/,
            'the normal provider and launcher contain no event-injection wrappers');
        const driver = join(directory, 'removal-driver.c');
        await copyFile(join(root, 'tests/fixtures/compiled-app-sdl-audio-removal-driver.c'), driver);
        const hostObject = join(directory, 'hook-host.o'), driverObject = join(directory, 'removal-driver.o');
        const hookCommands = [];
        const compile = (entry, filename, object) => {
            const args = [...entry.args, '-DCRISPBASIC_SDL_APP_TEST_HOOK=1'];
            args[args.indexOf('-c') + 1] = filename;
            args[args.indexOf('-o') + 1] = object;
            hookCommands.push({command: entry.command, args});
            command(entry.command, args, env);
        };
        compile(host, host.args[host.args.indexOf('-c') + 1], hostObject);
        compile(main, driver, driverObject);
        const executable = join(directory, 'removal-app');
        const hostOutput = host.args[host.args.indexOf('-o') + 1];
        const mainOutput = main.args[main.args.indexOf('-o') + 1];
        const args = link.args.map(arg => arg === hostOutput ? hostObject : arg === mainOutput ? driverObject : arg);
        args[args.indexOf('-o') + 1] = executable;
        args[args.findIndex(arg => arg.startsWith('-Wl,-Map,'))] = '-Wl,-Map,' + join(directory, 'removal-app.map');
        args.push('-Wl,--wrap=SDL_OpenAudioDevice', '-Wl,--wrap=SDL_CloseAudioDevice');
        hookCommands.push({command: link.command, args});
        command(link.command, args, env);
        record.hookCommands = hookCommands;
        record.testHook = true;
        record.productionExecutableSha256 = digest(await readFile(join(directory, 'build/app')));
        record.executedExecutableSha256 = digest(await readFile(executable));
        const emptyPath = join(directory, 'no commands'); await mkdir(emptyPath);
        const vduPath = join(directory, 'output.vdu'), requestPath = join(directory, 'requests.jsonl');
        const display = {SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'dummy',
            SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy'};
        record.display = display;
        const result = spawnSync(executable, [vduPath, requestPath], {cwd: directory,
            env: {...env, ...display, PATH: emptyPath}, timeout: 15000,
            maxBuffer: 8 << 20, stdio: ['ignore', 'pipe', 'pipe']});
        await writeFile(join(directory, 'stderr.txt'), result.stderr || Buffer.alloc(0));
        assert.ifError(result.error);
        const stderr = result.stderr?.toString() || '';
        assert.equal(result.signal, null, stderr);
        assert.equal(result.status, 70, stderr);
        assert.doesNotMatch(stderr, /AddressSanitizer|test audio removal failure/);
        assert.match(stderr, /audio removal checks: sounds=5 phase=3 opens=1 closes=1 status=70/);
        assert.match(stderr, /program returned -3; worker joined before renderer shutdown/);
        const markers = ['audio removal: unrelated output event ignored',
            'audio removal: capture event ignored',
            'audio removal: owned output event submitted at SOUND 5',
            'audio removal: owned callback closed',
            'worker joined before renderer shutdown'];
        let previous = -1;
        for (const marker of markers) {
            const at = stderr.indexOf(marker);
            assert.ok(at > previous, `${marker} follows the preceding observed event`);
            previous = at;
        }
        const vdu = await readFile(vduPath);
        assert.equal(vdu.toString('latin1'), '|START|\r\n', 'neither the interrupted statement nor ON ERROR resumes');
        const requests = (await readFile(requestPath, 'utf8')).trim().split('\n').map(line => JSON.parse(line));
        requests.forEach((request, index) => assert.equal(request.sequence, index + 1));
        const sound = requests.filter(request => request.operation === 7);
        assert.equal(sound.length, 5);
        assert.deepEqual(sound.map(request => request.status), [0, 0, 0, 0, -3]);
        for (const request of sound) {
            assert.deepEqual(request.args, [1, -15, 89, 255]);
            assert.deepEqual(request.results, []);
        }
        assert.equal(requests.at(-1), sound.at(-1), 'no host request follows cancellation of the borrowed SOUND arguments');
        record.result = {status: result.status, requests, workerJoined: true,
            ownedCallbackClosed: true, ignoredUnrelatedOutput: true, ignoredCapture: true,
            vduSha256: digest(vdu), stderrSha256: digest(result.stderr)};
        record.passed = true;
    } catch (error) {
        record.error = error.stack || String(error);
        throw error;
    } finally {
        record.sourceInputs = Object.fromEntries(await Promise.all(sourcePaths.map(async path =>
            [path, digest(await readFile(join(root, path)))])));
        await writeFile(join(output, 'qualification.json'), JSON.stringify(record, null, 2) + '\n');
    }
});
