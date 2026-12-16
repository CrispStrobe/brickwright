// SPDX-License-Identifier: BSD-3-Clause
// Actual generated machine code and SDL events. Synthetic input/software
// rendering qualifies this bounded provider slice, not physical devices.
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

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const required = process.env.CRISPBASIC_REQUIRE_APP_SDL === '1';
const requireReference = process.env.CRISPBASIC_REQUIRE_APP_SDL_REFERENCE === '1';
const execution = {skip: !required && 'Set CRISPBASIC_REQUIRE_APP_SDL=1 with the Linux x64 SDL2 development dependencies', timeout: 240000};
const output = join(root, '.build/native-sdl-qualification/compiled-app-sdl-input');
const runtimePack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native/linux-x64/runtime'));
const referenceAvailable = existsSync(join(runtimePack, 'runtime.json')) && existsSync(join(runtimePack, 'bbcsdl'));
const displayEnv = {SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'dummy', SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy'};
const digest = value => createHash('sha256').update(value).digest('hex');
const records = [];

function verify(name, body) {
    test(name, execution, async t => {
        const record = {name, status: 'running'}; records.push(record);
        try { await body(t, record); record.status = 'passed'; }
        catch (error) { record.status = 'failed'; record.error = error.stack || String(error); throw error; }
    });
}

function command(command, args, options = {}) {
    const result = spawnSync(command, args, {encoding: 'utf8', timeout: 120000, maxBuffer: 8 << 20, ...options});
    assert.ifError(result.error); assert.equal(result.signal, null, result.stderr);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
}

function sanitizedOptions() {
    const flags = (name, query) => process.env[name] ? JSON.parse(process.env[name]) :
        splitPkgConfigFlags(execFileSync(process.env.PKG_CONFIG || 'pkg-config', [query, 'sdl2', 'SDL2_ttf'], {encoding: 'utf8'}));
    return {sdlCflags: [...flags('CRISPBASIC_APP_SDL_CFLAGS', '--cflags'), '-fsanitize=address', '-fno-omit-frame-pointer', '-fno-pie'],
        sdlLibs: [...flags('CRISPBASIC_APP_SDL_LIBS', '--libs'), '-fsanitize=address', '-no-pie'],
        env: {ASAN_OPTIONS: 'detect_leaks=0:abort_on_error=1:symbolize=0'}};
}

async function build(source, name, record, {hook = false, sanitized = false, example, mouse = false} = {}) {
    await mkdir(output, {recursive: true});
    const directory = await mkdtemp(join(output, name + '-'));
    const descriptorPath = example ?? join(directory, 'app.json');
    if (example) {
        const descriptor = JSON.parse(await readFile(example, 'utf8'));
        source = await readFile(join(dirname(example), descriptor.entry), 'latin1');
    } else {
        await writeFile(join(directory, 'program.bas'), source, 'latin1');
        await writeFile(descriptorPath, JSON.stringify({schemaVersion: 1, id: 'org.crispbasic.input.' + name,
            name: 'SDL input ' + name, entry: 'program.bas', profile: 'bbc-aot-v1', target: 'linux-x64',
            numericProfile: 'binary64', encoding: 'latin1', capabilities: ['bbc.vdu', 'bbc.keyboard', 'clock', ...(mouse ? ['bbc.mouse'] : [])],
            resources: [], build: {optimization: '1'}}));
    }
    const built = join(directory, 'build'), options = sanitized ? sanitizedOptions() : {};
    const receipt = await buildCompiledAppSDL(descriptorPath, built, options);
    assert.equal(receipt.readiness.nativePackage, false);
    assert.equal(receipt.readiness.reusableInstances, false);
    const normalExecutable = join(built, 'app');
    let executable = normalExecutable;
    const hookCommands = [];
    if (hook) {
        const driver = join(directory, 'input-driver.c'), hostObject = join(directory, 'hook-host.o'), driverObject = join(directory, 'driver.o');
        await copyFile(join(root, 'tests/fixtures/compiled-app-sdl-input-driver.c'), driver);
        const hostCompile = receipt.commands.find(entry => entry.args.includes('-c') && entry.args.some(arg => arg.endsWith('/sdl/app/host.c')));
        const mainCompile = receipt.commands.find(entry => entry.args.includes('-c') && entry.args.some(arg => arg.endsWith('/sdl/app/main.c')));
        const link = receipt.commands.find(entry => entry.args.includes('-Wl,--gc-sections'));
        assert.ok(hostCompile && mainCompile && link, 'build receipt contains separate host, main and link commands');
        const compile = (entry, source, object) => {
            const args = [...entry.args, '-DCRISPBASIC_SDL_APP_TEST_HOOK=1'];
            args[args.indexOf('-c') + 1] = source;
            args[args.indexOf('-o') + 1] = object;
            hookCommands.push({command: entry.command, args});
            command(entry.command, args, {env: {...process.env, ...options.env}});
        };
        compile(hostCompile, hostCompile.args[hostCompile.args.indexOf('-c') + 1], hostObject);
        compile(mainCompile, driver, driverObject);
        executable = join(directory, 'hook-app');
        const normalHostObject = hostCompile.args[hostCompile.args.indexOf('-o') + 1];
        const normalMainObject = mainCompile.args[mainCompile.args.indexOf('-o') + 1];
        const args = link.args.map(arg => arg === normalHostObject ? hostObject :
            arg === normalMainObject ? driverObject : arg);
        args[args.indexOf('-o') + 1] = executable;
        const map = args.findIndex(arg => arg.startsWith('-Wl,-Map,'));
        args[map] = '-Wl,-Map,' + join(directory, 'hook-app.map');
        hookCommands.push({command: link.command, args});
        command(link.command, args, {env: {...process.env, ...options.env}});
    }
    const relocated = join(directory, 'relocated'); await mkdir(relocated);
    const emptyPath = join(directory, 'no commands'); await mkdir(emptyPath);
    const relocatedExecutable = join(relocated, 'app'); await copyFile(executable, relocatedExecutable);
    Object.assign(record, {directory: relative(root, directory), sourceSha256: digest(source),
        build: receipt, productionExecutableSha256: digest(await readFile(normalExecutable)),
        executedExecutableSha256: digest(await readFile(relocatedExecutable)), hookCommands,
        testHook: hook, sanitized, runs: []});
    return {source, directory, executable: relocatedExecutable, emptyPath, record, hook, env: options.env || {}};
}

async function run(app, scenario, expectedStatus = 0, flags = []) {
    const vduPath = join(app.directory, scenario + '.vdu'), requestsPath = join(app.directory, scenario + '.requests.jsonl');
    const args = app.hook ? [scenario, vduPath, requestsPath] :
        ['--capture-vdu', vduPath, '--capture-requests', requestsPath, ...flags];
    const result = spawnSync(app.executable, args, {cwd: dirname(app.executable),
        env: {...process.env, ...app.env, ...displayEnv, PATH: app.emptyPath},
        stdio: ['ignore', 'pipe', 'pipe'], timeout: 15000, maxBuffer: 8 << 20});
    await writeFile(join(app.directory, scenario + '.stderr'), result.stderr || Buffer.alloc(0));
    assert.ifError(result.error); assert.equal(result.signal, null, result.stderr?.toString());
    assert.equal(result.status, expectedStatus, result.stderr?.toString());
    assert.match(result.stderr.toString(), /worker joined before renderer shutdown/);
    assert.doesNotMatch(result.stderr.toString(), /AddressSanitizer|test injection failed/);
    const vdu = await readFile(vduPath), text = vdu.toString('latin1');
    const requestsText = (await readFile(requestsPath, 'utf8')).trim();
    const requests = requestsText ? requestsText.split('\n').map(line => JSON.parse(line)) : [];
    for (const [index, request] of requests.entries()) {
        assert.equal(request.sequence, index + 1);
        assert.ok(request.vduBytes >= (requests[index - 1]?.vduBytes || 0) && request.vduBytes <= vdu.length);
    }
    app.record.runs.push({scenario, status: result.status, vduBytes: vdu.length, vduSha256: digest(vdu),
        requests, workerJoined: true, stderrSha256: digest(result.stderr)});
    return {vdu, text, requests, stderr: result.stderr.toString()};
}

async function reference(t, app, actual, source) {
    const skipped = !referenceAvailable && !requireReference;
    await t.test('matches the independent pinned BBCSDL interpreter', {
        skip: skipped && 'Pinned SDL reference unavailable'
    }, async () => {
        assert.ok(referenceAvailable, 'CRISPBASIC_REQUIRE_APP_SDL_REFERENCE requires the pinned runtime');
        const lock = JSON.parse(await readFile(join(root, 'sdl/upstream.lock.json'), 'utf8')).bbcSDL;
        const metadata = JSON.parse(await readFile(join(runtimePack, 'runtime.json'), 'utf8'));
        const runtime = join(runtimePack, 'bbcsdl');
        assert.equal(metadata.upstreamCommit, lock.commit);
        assert.equal(metadata.localInputs['sdl/patch-upstream.mjs'], digest(await readFile(join(root, 'sdl/patch-upstream.mjs'))));
        assert.equal(metadata.files.find(file => file.path === 'bbcsdl')?.sha256, digest(await readFile(runtime)));
        const filename = join(app.directory, 'reference.bas');
        await writeFile(filename, prepareSource(source, {filename}).numberedSource, 'latin1');
        const result = spawnSync(runtime, [filename], {cwd: app.directory, timeout: 15000, maxBuffer: 8 << 20,
            env: {...process.env, ...displayEnv, LD_LIBRARY_PATH: runtimePack,
                CRISP_BASIC_SOURCE: filename, CRISP_BASIC_PROGRAM_PATH: filename,
                CRISP_BASIC_CWD: app.directory, CRISP_BASIC_BATCH: '1', CRISP_BASIC_VDU_STDOUT: '1'}});
        await writeFile(join(app.directory, 'reference.vdu'), result.stdout || Buffer.alloc(0));
        await writeFile(join(app.directory, 'reference.stderr'), result.stderr || Buffer.alloc(0));
        assert.ifError(result.error); assert.equal(result.signal, null, result.stderr?.toString());
        assert.equal(result.status, 0, result.stderr?.toString());
        assert.deepEqual(actual.vdu, result.stdout);
        app.record.reference = {executed: true, upstreamCommit: lock.commit,
            executableSha256: digest(await readFile(runtime)), sourceSha256: digest(await readFile(filename)),
            vduSha256: digest(result.stdout), runtimeReceiptSha256: digest(await readFile(join(runtimePack, 'runtime.json')))};
    });
    if (!skipped) assert.equal(app.record.reference?.executed, true, 'independent reference comparison completed');
}

verify('the shipped keyboard example runs as a relocated unmodified ELF and closes during WAIT', async (_t, record) => {
    const app = await build(null, 'example', record, {example: join(root, 'examples/compiler/compiled-app-input.json')});
    const actual = await run(app, 'close-wait', 130, ['--close-on-request', '6']);
    assert.equal(record.productionExecutableSha256, record.executedExecutableSha256);
    assert.equal(record.testHook, false);
    assert.match(actual.text, /Move with the arrow keys/);
    assert.deepEqual(actual.requests.map(({operation, args}) => [operation, ...args]),
        [[3, -26], [3, -122], [3, -58], [3, -42], [3, 0], [6, 2]]);
    assert.equal(actual.requests.at(-1).status, -3);
    assert.deepEqual(actual.requests.at(-1).results, []);
});

verify('the shipped paint example relocates, samples the mouse and closes with its cursor active', async (_t, record) => {
    const app = await build(null, 'paint', record, {example: join(root, 'examples/compiler/compiled-app-mouse.json')});
    const actual = await run(app, 'close-paint', 130, ['--close-on-request', '6']);
    assert.equal(record.productionExecutableSha256, record.executedExecutableSha256);
    assert.equal(record.testHook, false);
    assert.equal(record.build.provider, 'sdl2-renderer-audio-v1');
    assert.ok(record.build.localInputs.some(file => file.path === 'sdl/app/mouse.h'));
    assert.match(actual.text, /Left draws\. Right erases/);
    assert.deepEqual(actual.requests.map(({operation, args}) => [operation, ...args]),
        [[10, 3], [12, 640, 512], [5], [3, 0], [6, 1]]);
    assert.equal(actual.requests[2].results.length, 3);
    assert.equal(actual.requests.at(-1).status, -3);
    const cancelled = await run(app, 'close-mouse', 130, ['--close-on-request', '5']);
    assert.equal(cancelled.requests.at(-1).operation, 5);
    assert.equal(cancelled.requests.at(-1).status, -3);
    assert.deepEqual(cancelled.requests.at(-1).results, []);
});

verify('the compiled paint example draws, erases, paints elsewhere and exits on Q', async (_t, record) => {
    const app = await build(null, 'strokes', record, {hook: true,
        example: join(root, 'examples/compiler/compiled-app-mouse.json')});
    const actual = await run(app, 'paint');
    assert.deepEqual(actual.requests.filter(r => r.operation === 5).slice(1).map(r => r.results),
        [[400, 420, 4], [400, 420, 1], [720, 420, 4]]);
    assert.deepEqual(actual.stderr.match(/test paint [^\n]+/g),
        ['test paint 1: 3,0', 'test paint 2: 0,0', 'test paint 3: 0,3']);
    assert.equal(actual.requests.filter(r => r.operation === 3).at(-1).results[0], 81);
    assert.equal(actual.requests.at(-1).operation, 10);
    assert.deepEqual(actual.requests.at(-1).args, [0]);
    assert.ok(actual.requests.every(request => request.status === 0));
});

verify('MOUSE TO, graphics origin and POINT agree with the pinned SDL interpreter', async (t, record) => {
    const source = 'MODE 8\nOFF\nMOUSE OFF\nWAIT 3\nMOUSE TO 201,301\nWAIT 3\n' +
        'MOUSE x%,y%,b%\nGCOL 0,2\nRECTANGLE FILL 190,290,20,20\n' +
        'PRINT "|MOUSE|";x%;",";y%;",";b%;",";POINT(x%,y%)\n' +
        'ORIGIN 101,-11\nMOUSE x%,y%,b%\nPRINT "|ORIGIN|";x%;",";y%;",";POINT(x%,y%)\n' +
        'MOUSE TO -41,101\nWAIT 3\nMOUSE x%,y%,b%\nPRINT "|WARP|";x%;",";y%;",";b%\nEND\n';
    const app = await build(source, 'warp', record, {mouse: true});
    const actual = await run(app, 'warp');
    assert.match(actual.text, /\|MOUSE\|200,300,0,2\r\n/);
    assert.match(actual.text, /\|ORIGIN\|99,311,2\r\n\|WARP\|-41,101,0\r\n/);
    assert.deepEqual(actual.requests.filter(r => r.operation === 5).map(r => r.results),
        [[200, 300, 0], [99, 311, 0], [-41, 101, 0]]);
    await reference(t, app, actual, source);
});

verify('MOUSE and held keys share window-scoped events across cursor changes, focus loss and resize', async (_t, record) => {
    // The test driver queues motion/button/focus events followed by 'M'.
    // GET consumes that byte only after all preceding SDL events were read.
    const source = 'MODE 8\nORIGIN 10,20\nMOUSE OFF\nWAIT 3\n' +
        'FOR i%=1 TO 5\nIF i%=2 THEN MOUSE ON 130\nIF i%=3 THEN MOUSE ON 135\n' +
        'IF i%=4 THEN MOUSE ON\nk%=GET\nMOUSE x%,y%,b%\n' +
        'PRINT "|EVENT|";k%;",";b%;",";INKEY(-10);",";INKEY(-11);",";INKEY(-12)\nNEXT\nEND\n';
    const app = await build(source, 'mouse', record, {mouse: true, hook: true, sanitized: true});
    const actual = await run(app, 'mouse');
    assert.deepEqual(actual.requests.filter(r => r.operation === 5).map(r => r.results),
        [[24, 958, 12], [70, 900, 13], [70, 900, 9], [70, 900, 0], [190, 802, 2]]);
    assert.deepEqual(actual.requests.filter(r => r.operation === 10).map(r => r.args), [[130], [135], [0]]);
    assert.deepEqual(actual.text.match(/\|EVENT\|[^\r]+/g), [
        '|EVENT|77,12,-1,0,0', '|EVENT|77,13,-1,0,-1', '|EVENT|77,9,0,0,-1',
        '|EVENT|77,0,0,0,0', '|EVENT|77,2,0,-1,0']);
    assert.ok(actual.requests.every(request => request.status === 0));
});

verify('SDL text and control keys reach compiled GET in order and match the pinned interpreter', async (t, record) => {
    const source = 'PRINT "|KEYS|";\nFOR i%=1 TO 9\nk%=GET:PRINT;k%;",";\nNEXT\n' +
        'PRINT\nPRINT "|EMPTY|";INKEY(0);",";LEN(INKEY$(0));",";INKEY(-66);",";INKEY(-255)\nEND\n';
    const app = await build(source, 'bytes', record, {hook: true});
    const actual = await run(app, 'batch');
    assert.equal(actual.text, '|KEYS|65,195,169,136,161,3,155,13,8,\r\n|EMPTY|-1,0,0,115\r\n');
    assert.deepEqual(actual.requests.filter(request => request.operation === 4).map(request => request.results[0]),
        [65, 195, 169, 136, 161, 3, 155, 13, 8]);
    assert.ok(actual.requests.every(request => request.status === 0));
    const prefix = command(app.executable, ['--reference-events'], {env: {...process.env, ...displayEnv}});
    await reference(t, app, actual, prefix + source);
});

verify('compiled held-key queries track key-up, modifiers, focus loss and window ownership', async (_t, record) => {
    // Queueing an SDL event does not imply it has already been delivered.
    // Each positive WAIT admits a full event pump before the held-state query.
    const source = 'WAIT 1:a%=INKEY(-66)\nWAIT 1:b%=INKEY(-66)\n' +
        'WAIT 1:c%=INKEY(-1)\nWAIT 1:d%=INKEY(-1)\n' +
        'WAIT 1:e%=INKEY(-10)\nWAIT 1:f%=INKEY(-10)\ng%=GET:h%=INKEY(0)\n' +
        'PRINT "|HELD|";a%;",";b%;",";c%;",";d%;",";e%;",";f%;",";g%;",";h%\nEND\n';
    const app = await build(source, 'held', record, {hook: true});
    const actual = await run(app, 'held');
    assert.equal(actual.text, '|HELD|-1,0,-1,0,-1,0,78,-1\r\n');
    assert.ok(actual.requests.every(request => request.status === 0));
});

verify('GET and timed INKEY keep pumping SDL events while awaiting delayed input', async (_t, record) => {
    const source = 'a%=GET:b$=INKEY$(20):c%=INKEY(1)\nPRINT "|DELAYED|";a%;",";ASC(b$);",";c%\nEND\n';
    const app = await build(source, 'delayed', record, {hook: true});
    const actual = await run(app, 'delayed');
    assert.equal(actual.text, '|DELAYED|71,73,-1\r\n');
    assert.match(actual.stderr, /test delayed input at request 1 after [4-9][0-9] ms|test delayed input at request 1 after [1-9][0-9]{2,} ms/);
    assert.match(actual.stderr, /test delayed input at request 2 after /);
});

verify('WAIT and timed INKEY retain zero, negative and wrapped SDL delay semantics', async (t, record) => {
    const source = 'start%=TIME\nWAIT 3\nIF TIME-start%<3 THEN PRINT "EARLY":END\n' +
        'WAIT 0\nWAIT\nWAIT -2\nWAIT -2147483648\nWAIT 429496730\n' +
        'PRINT "|WAITS|";INKEY(2);",";LEN(INKEY$(0));",";INKEY(429496730)\nEND\n';
    const app = await build(source, 'waits', record);
    const actual = await run(app, 'normal');
    assert.equal(actual.text, '|WAITS|-1,0,-1\r\n');
    assert.deepEqual(actual.requests.filter(request => request.operation === 6).map(request => request.args[0]),
        [3, 0, -1, -2, -2147483648, 429496730]);
    await reference(t, app, actual, source);
});

verify('keyboard queue preserves its 255-byte bound, wraps and bounds malformed text events', async (_t, record) => {
    const source = 'sum%=0\nFOR i%=1 TO 255\nsum%+=GET\nNEXT\nempty%=INKEY(0)\n' +
        'tail%=0\nFOR i%=1 TO 32\ntail%+=GET\nNEXT\n' +
        'PRINT "|QUEUE|";sum%;",";empty%;",";tail%;",";INKEY(0)\nEND\n';
    const app = await build(source, 'queue', record, {hook: true, sanitized: true});
    const actual = await run(app, 'queue');
    assert.equal(actual.text, '|QUEUE|16575,-1,2112,-1\r\n');
    assert.equal(actual.requests.filter(request => request.operation === 4).length, 287);
});

verify('SDL_QUIT cancels active GET, long INKEY and WAIT before worker join under AddressSanitizer', async (_t, record) => {
    const source = 'mode%=GET\nON ERROR PRINT "CAUGHT":END\nPRINT "READY"\n' +
        'IF mode%=71 THEN a%=GET\nIF mode%=73 THEN a%=INKEY(2147483647)\n' +
        'IF mode%=87 THEN WAIT 2147483647\nPRINT "UNREACHABLE"\nEND\n';
    const app = await build(source, 'cancel', record, {hook: true, sanitized: true});
    for (const [scenario, operation] of [['cancel-get', 4], ['cancel-inkey', 3], ['cancel-wait', 6]]) {
        const actual = await run(app, scenario, 130);
        assert.equal(actual.text, 'READY\r\n');
        assert.equal(actual.requests.at(-1).operation, operation);
        assert.equal(actual.requests.at(-1).status, -3);
        assert.deepEqual(actual.requests.at(-1).results, []);
        assert.match(actual.stderr, new RegExp('test close at active operation ' + operation + ' after '));
        assert.doesNotMatch(actual.text, /CAUGHT|UNREACHABLE/);
    }
});

verify('Escape from SDL input is BASIC error 17 and reaches the installed handler', async (_t, record) => {
    const source = 'ON ERROR PRINT "|ESCAPE|";ERR;",";INKEY(0);",";GET:END\na%=GET\nPRINT "UNREACHABLE"\nEND\n';
    const app = await build(source, 'escape', record, {hook: true});
    const actual = await run(app, 'escape');
    assert.equal(actual.text, '|ESCAPE|17,-1,78\r\n');
    assert.equal(actual.requests.find(request => request.operation === 4)?.status, 17);
    assert.equal(actual.requests.filter(request => request.operation === 4).at(-1)?.results[0], 78,
        'the handler receives fresh input after the Escape flush');
});

verify('unhandled Escape exits with BASIC failure without misreporting provider failure or cancellation', async (_t, record) => {
    const app = await build('a%=GET\nPRINT "UNREACHABLE"\nEND\n', 'escapeunhandled', record, {hook: true});
    const actual = await run(app, 'escape', 1);
    assert.equal(actual.requests.at(-1).status, 17);
    assert.doesNotMatch(actual.text, /UNREACHABLE/);
    assert.match(actual.stderr, /program returned 1;/);
});

after(async () => {
    if (!required) return;
    await mkdir(output, {recursive: true});
    const sources = ['tests/compiled-app-sdl-input.test.mjs', 'tests/fixtures/compiled-app-sdl-input-driver.c',
        'examples/compiler/compiled-app-input.bas', 'examples/compiler/compiled-app-input.json',
        'examples/compiler/compiled-app-mouse.bas', 'examples/compiler/compiled-app-mouse.json',
        'sdl/app/mouse.h', 'sdl/app/renderer.c', 'sdl/app/renderer.h',
        'sdl/app/host.c', 'sdl/app/host.h', 'sdl/app/input.c', 'sdl/app/input.h', 'scripts/compiled-app-sdl-build.mjs'];
    const sourceInputs = Object.fromEntries(await Promise.all(sources.map(async path => [path, digest(await readFile(join(root, path)))])));
    await writeFile(join(output, 'qualification.json'), JSON.stringify({schemaVersion: 1,
        kind: 'crispbasic-compiled-app-sdl-input-execution',
        passed: records.length > 0 && records.every(record => record.status === 'passed'),
        host: {platform: process.platform, architecture: process.arch, node: process.version},
        display: displayEnv, referenceRequired: requireReference, referenceAvailable,
        referenceComplete: records.filter(record => record.reference?.executed).length === 3,
        scope: 'Linux x64 SDL2 synthetic events and software display; no physical input/audio, restart or package qualification',
        sourceInputs, tests: records}, null, 2) + '\n');
});
