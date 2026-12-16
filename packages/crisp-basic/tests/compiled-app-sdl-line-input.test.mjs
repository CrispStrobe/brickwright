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
const output = join(root, '.build/native-sdl-qualification/compiled-app-sdl-line-input');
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

async function build(source, name, record, {hook = true, sanitized = false, example, mouse = false} = {}) {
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
    assert.equal(receipt.provider, 'sdl2-renderer-audio-v1');
    assert.equal(receipt.input.lineInput.maximumBytes, 255);
    assert.equal(receipt.readiness.nativePackage, false);
    assert.equal(receipt.readiness.reusableInstances, false);
    const normalExecutable = join(built, 'app');
    let executable = normalExecutable;
    const hookCommands = [];
    if (hook) {
        const driver = join(directory, 'input-driver.c'), hostObject = join(directory, 'hook-host.o'), driverObject = join(directory, 'driver.o');
        await copyFile(join(root, 'tests/fixtures/compiled-app-sdl-line-input-driver.c'), driver);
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
    return {source, directory, executable: relocatedExecutable, normalExecutable, emptyPath, record, hook, env: options.env || {}};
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
    app.record.runs.push({scenario, status: result.status, testHook: app.hook,
        executableSha256: digest(await readFile(app.executable)), vduBytes: vdu.length, vduSha256: digest(vdu),
        requests, workerJoined: true, stderrSha256: digest(result.stderr)});
    return {vdu, text, requests, stderr: result.stderr.toString()};
}

async function reference(t, app, actual, {scenario, input} = {}) {
    app.record.referenceExpected = true;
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
        let prefix, source = app.source;
        if (scenario === 'escape') {
            const flags = (name, query) => process.env[name] ? JSON.parse(process.env[name]) :
                splitPkgConfigFlags(execFileSync(process.env.PKG_CONFIG || 'pkg-config', [query, 'sdl2', 'SDL2_ttf'], {encoding: 'utf8'}));
            const helper = join(app.directory, 'reference-events.so');
            const compiler = app.record.build.commands.find(entry => entry.args.includes('-c')).command;
            const args = ['-std=c99', '-shared', '-fPIC', '-O1', '-DCRISPBASIC_SDL_LINE_REFERENCE=1',
                '-I', join(root, 'sdl/app'), ...flags('CRISPBASIC_APP_SDL_CFLAGS', '--cflags'),
                join(root, 'tests/fixtures/compiled-app-sdl-line-input-driver.c'), '-o', helper,
                ...flags('CRISPBASIC_APP_SDL_LIBS', '--libs')];
            command(compiler, args);
            app.record.referenceHelper = {command: compiler, args, sha256: digest(await readFile(helper))};
            prefix = 'SYS "SDL_LoadObject", "' + helper.replaceAll('"', '""') + '" TO refHandle%%\n' +
                'IF refHandle%%=0 THEN ERROR 1,"reference library load failed"\n' +
                'SYS "SDL_LoadFunction",refHandle%%,"cb_line_reference_arm" TO refArm%%\n' +
                'SYS "SDL_LoadFunction",refHandle%%,"cb_line_reference_fresh" TO refFresh%%\n' +
                'IF refArm%%=0 OR refFresh%%=0 THEN ERROR 1,"reference function lookup failed"\n';
            const lines = source.split('\n');
            lines[0] = lines[0].replace(':INPUT LINE', ':SYS refFresh%%:INPUT LINE');
            lines.splice(1, 0, 'SYS refArm%% TO refStatus%',
                'IF refStatus%<>0 THEN ERROR 1,"reference event injection failed"');
            source = lines.join('\n');
        } else if (input) {
            const filename = join(app.directory, 'reference.keys');
            await writeFile(filename, input);
            prefix = 'OSCLI "EXEC ' + filename.replaceAll('"', '""') + '"\n';
        } else {
            prefix = command(app.executable, ['--reference-events', scenario], {env: {...process.env, ...displayEnv}});
        }
        const filename = join(app.directory, 'reference.bas');
        await writeFile(filename, prepareSource(prefix + source, {filename}).numberedSource, 'latin1');
        const result = spawnSync(runtime, [filename], {cwd: app.directory, timeout: 15000, maxBuffer: 8 << 20,
            env: {...process.env, ...displayEnv, LD_LIBRARY_PATH: runtimePack,
                CRISP_BASIC_SOURCE: filename, CRISP_BASIC_PROGRAM_PATH: filename,
                CRISP_BASIC_CWD: app.directory, CRISP_BASIC_BATCH: '1', CRISP_BASIC_VDU_STDOUT: '1'}});
        await writeFile(join(app.directory, 'reference.vdu'), result.stdout || Buffer.alloc(0));
        await writeFile(join(app.directory, 'reference.stderr'), result.stderr || Buffer.alloc(0));
        assert.ifError(result.error); assert.equal(result.signal, null, result.stderr?.toString());
        assert.equal(result.status, 0, result.stderr?.toString());
        assert.deepEqual(actual.vdu, result.stdout);
        if (scenario === 'escape') assert.match(result.stderr.toString(), /test reference Escape timer fired/);
        app.record.reference = {executed: true, input: scenario === 'escape' ? 'SDL timer and recovery events' : input ? 'binary EXEC script' : 'matching SDL events',
            upstreamCommit: lock.commit, executableSha256: digest(await readFile(runtime)),
            sourceSha256: digest(await readFile(filename)), inputSha256: input ? digest(input) : null,
            vduSha256: digest(result.stdout), runtimeReceiptSha256: digest(await readFile(join(runtimePack, 'runtime.json')))};
    });
    if (!skipped) assert.equal(app.record.reference?.executed, true, 'independent reference comparison completed');
}

const inputBytes = requests => requests.filter(request => request.operation === -1 && request.status === 0)
    .flatMap(request => request.results);

verify('INPUT parses shared numeric and quoted fields, preserves prompts and leaves later GET bytes queued', async (t, record) => {
    const source = 'INPUT "Number";n%," Label"tag$\nINPUT LINE "Whole" whole$\n' +
        'k%=GET\nPRINT "|FIELDS|";n%;":";tag$\nPRINT "|LINE|";LEN(whole$);":";whole$\n' +
        'PRINT "|TAIL|";k%;",";INKEY(0)\nEND\n';
    const app = await build(source, 'fields', record);
    const actual = await run(app, 'fields');
    assert.match(actual.text, /^Number\? /);
    assert.match(actual.text, / LabelWhole/);
    assert.match(actual.text, /\|FIELDS\|12:blue, sky\r\n\|LINE\|10:red, green\r\n\|TAIL\|90,-1\r\n$/);
    assert.deepEqual(inputBytes(actual.requests), [...Buffer.from('12,"blue, sky"\rred, green\r')]);
    await reference(t, app, actual, {scenario: 'fields'});
});

verify('editable INPUT LINE matches the pinned insertion, deletion, cursor and Ctrl-U behavior', async (t, record) => {
    const source = 'FOR i%=1 TO 3\nINPUT LINE "" s$\nPRINT "|EDIT|";LEN(s$);":";s$\nNEXT\nEND\n';
    const app = await build(source, 'edits', record);
    const actual = await run(app, 'edits');
    assert.deepEqual(actual.text.match(/\|EDIT\|[^\r]+/g), ['|EDIT|5:a!bXY', '|EDIT|9:!efix-tai', '|EDIT|0:']);
    assert.deepEqual(inputBytes(actual.requests), [...Buffer.from('a!bXY\r!efix-tai\r\r')]);
    await reference(t, app, actual, {scenario: 'edits'});
});

verify('line input ignores LF, commits each Enter once and preserves empty lines and subsequent GET', async (t, record) => {
    const source = 'FOR i%=1 TO 3\nINPUT LINE "" s$\nPRINT "|LINE|";LEN(s$);":";s$\nNEXT\n' +
        'PRINT "|TAIL|";GET;",";INKEY(0)\nEND\n';
    const app = await build(source, 'termination', record);
    const actual = await run(app, 'termination');
    assert.deepEqual(actual.text.match(/\|LINE\|[^\r]+/g), ['|LINE|5:first', '|LINE|6:second', '|LINE|0:']);
    assert.match(actual.text, /\|TAIL\|84,-1\r\n$/);
    assert.deepEqual(inputBytes(actual.requests), [...Buffer.from('first\rsecond\r\r')]);
    await reference(t, app, actual, {scenario: 'termination'});
});

verify('Insert toggles overtype and insertion using renderer state and matches the pinned editor', async (t, record) => {
    const app = await build('INPUT LINE "" s$\nPRINT "|INSERT|";s$\nEND\n', 'overtype', record);
    const actual = await run(app, 'overtype');
    assert.match(actual.text, /\|INSERT\|abXY!ef\r\n$/);
    assert.deepEqual(inputBytes(actual.requests), [...Buffer.from('abXY!ef\r')]);
    await reference(t, app, actual, {scenario: 'overtype'});
});

verify('UTF-8 cursor and deletion operate on characters while compiled INPUT retains exact bytes', async (t, record) => {
    const source = 'VDU 23,22,128,2,0,2,8,16,16,8\nINPUT LINE "" s$\n' +
        'PRINT "|UTF8|";LEN(s$);",";ASC(MID$(s$,2,1));",";ASC(MID$(s$,3,1));":";s$\nEND\n';
    const app = await build(source, 'utf8', record);
    const actual = await run(app, 'utf8');
    assert.ok(actual.vdu.includes(Buffer.from('|UTF8|4,195,169:A\xc3\xa9!\r\n', 'latin1')));
    assert.deepEqual(inputBytes(actual.requests), [65, 195, 169, 33, 13]);
    await reference(t, app, actual, {scenario: 'utf8'});
});

verify('the 255-byte line bound ignores end overflow and preserves pinned insertion at a full line', async (t, record) => {
    const source = 'INPUT LINE "" s$\nPRINT "|LIMIT|";LEN(s$);",";ASC(s$);",";ASC(RIGHT$(s$,1));",";GET\nEND\n';
    const app = await build(source, 'limit', record, {sanitized: true});
    const actual = await run(app, 'limit');
    assert.match(actual.text, /\|LIMIT\|255,66,65,81\r\n$/);
    assert.deepEqual(inputBytes(actual.requests), [66, ...Array(254).fill(65), 13]);
    const input = Buffer.concat([Buffer.alloc(257, 65), Buffer.from([130, 66, 131, 13, 81])]);
    await reference(t, app, actual, {input});
});

verify('Escape abandons a partially edited line, flushes stale input and permits fresh input in the BASIC handler', async (t, record) => {
    const source = 'ON ERROR a%=INKEY(0):INPUT LINE "" recovered$:PRINT "|ESCAPE|";ERR;",";a%;":";recovered$;":";GET:END\n' +
        'INPUT LINE "" s$\nPRINT "UNREACHABLE"\nEND\n';
    const app = await build(source, 'escape', record, {sanitized: true});
    const actual = await run(app, 'escape');
    assert.match(actual.text, /\|ESCAPE\|17,-1:fresh:71\r\n$/);
    assert.doesNotMatch(actual.text, /UNREACHABLE|stale/);
    assert.equal(actual.requests.find(request => request.operation === -1)?.status, 17);
    assert.deepEqual(inputBytes(actual.requests), [...Buffer.from('fresh\r')]);
    assert.match(actual.stderr, /test Escape at active line input after /);
    await reference(t, app, actual, {scenario: 'escape'});
});

verify('unhandled Escape during INPUT exits with BASIC failure after joining the worker', async (_t, record) => {
    const app = await build('INPUT LINE "" s$\nPRINT "UNREACHABLE"\nEND\n', 'unhandled', record);
    const actual = await run(app, 'escape', 1);
    assert.doesNotMatch(actual.text, /UNREACHABLE/);
    assert.equal(actual.requests.find(request => request.operation === -1)?.status, 17);
    assert.deepEqual(inputBytes(actual.requests), []);
    assert.match(actual.stderr, /program returned 1;/);
});

verify('window close cancels active INPUT without committing a partial line or entering BASIC error recovery', async (_t, record) => {
    const source = 'ON ERROR PRINT "CAUGHT":END\nINPUT LINE "Ready" s$\nPRINT "UNREACHABLE"\nEND\n';
    const app = await build(source, 'close', record, {sanitized: true});
    const actual = await run(app, 'close', 130);
    assert.match(actual.text, /^Ready/);
    assert.doesNotMatch(actual.text, /CAUGHT|UNREACHABLE/);
    assert.equal(actual.requests.at(-1).operation, -1);
    assert.equal(actual.requests.at(-1).status, -3);
    assert.deepEqual(actual.requests.at(-1).results, []);
    assert.deepEqual(inputBytes(actual.requests), []);
    assert.match(actual.stderr, /test close at active line input after /);
});

verify('the shipped form descriptor completes with edited fields and its production executable relocates and closes at INPUT', async (t, record) => {
    const app = await build(null, 'example', record, {example: join(root, 'examples/compiler/compiled-app-line-input.json')});
    const actual = await run(app, 'form');
    assert.match(actual.text, /Hello, Chris!\r\nNative form\r\n/);
    assert.match(actual.text, /Press any key to finish\.\r\n$/);
    assert.deepEqual(inputBytes(actual.requests), [...Buffer.from('Chris\r3\rNative form\r')]);
    assert.equal(actual.requests.at(-1).operation, 4);
    assert.deepEqual(actual.requests.at(-1).results, [88]);
    assert.match(actual.stderr, /test form pixels: 2,2,2,0/);
    await reference(t, app, actual, {scenario: 'form'});
    const productionPath = join(dirname(app.executable), 'production-app');
    await copyFile(app.normalExecutable, productionPath);
    assert.equal(digest(await readFile(productionPath)), record.productionExecutableSha256);
    assert.notEqual(record.executedExecutableSha256, record.productionExecutableSha256);
    const closed = await run({...app, executable: productionPath, hook: false}, 'close-production', 130,
        ['--close-on-request', '-1']);
    assert.match(closed.text, /Name: $/);
    assert.doesNotMatch(closed.text, /Input ended:|Circles \(1-8\):/);
    assert.equal(closed.requests.at(-1).operation, -1);
    assert.equal(closed.requests.at(-1).status, -3);
    assert.deepEqual(closed.requests.at(-1).results, []);
    assert.equal(record.runs.at(-1).executableSha256, record.productionExecutableSha256);
    assert.equal(record.runs.at(-1).testHook, false);
});

verify('unsupported screen-copy input stops the provider explicitly without BASIC recovery or interpreter fallback', async (_t, record) => {
    const source = 'ON ERROR PRINT "CAUGHT":END\nINPUT LINE "" s$\nPRINT "UNREACHABLE"\nEND\n';
    const app = await build(source, 'unsupported', record);
    const actual = await run(app, 'unsupported', 70);
    assert.doesNotMatch(actual.text, /CAUGHT|UNREACHABLE/);
    assert.match(actual.stderr, /line input does not support history, screen copy or clipboard commands/);
    assert.equal(actual.requests.at(-1).operation, -1);
    assert.equal(actual.requests.at(-1).status, 255);
    assert.deepEqual(actual.requests.at(-1).results, []);
});

after(async () => {
    if (!required) return;
    await mkdir(output, {recursive: true});
    const sources = ['tests/compiled-app-sdl-line-input.test.mjs', 'tests/fixtures/compiled-app-sdl-line-input-driver.c',
        'examples/compiler/compiled-app-line-input.bas', 'examples/compiler/compiled-app-line-input.json',
        'sdl/app/line-input.c', 'sdl/app/line-input.h', 'sdl/app/renderer.c', 'sdl/app/renderer.h',
        'sdl/app/host.c', 'sdl/app/host.h', 'sdl/app/input.c', 'sdl/app/input.h',
        'src/compiler/app-host.mjs', 'scripts/compiled-app-sdl-build.mjs'];
    const sourceInputs = Object.fromEntries(await Promise.all(sources.map(async path => [path, digest(await readFile(join(root, path)))])));
    await writeFile(join(output, 'qualification.json'), JSON.stringify({schemaVersion: 1,
        kind: 'crispbasic-compiled-app-sdl-line-input-execution',
        passed: records.length > 0 && records.every(record => record.status === 'passed'),
        host: {platform: process.platform, architecture: process.arch, node: process.version},
        display: displayEnv, referenceRequired: requireReference, referenceAvailable,
        expectedReferenceCount: 8,
        referenceCount: records.filter(record => record.reference?.executed).length,
        referenceComplete: records.filter(record => record.reference?.executed).length === 8,
        scope: 'Linux x64 SDL2 synthetic events and software display; no physical input/IME, restart or package qualification',
        sourceInputs, tests: records}, null, 2) + '\n');
});
