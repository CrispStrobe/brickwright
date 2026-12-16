// SPDX-License-Identifier: BSD-3-Clause
// Real generated BASIC with the extracted renderer. Software-display evidence
// does not qualify desktop input/audio, reusable instances or app distribution.
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {copyFile, link, mkdir, mkdtemp, readFile, writeFile} from 'node:fs/promises';
import {dirname, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test, {after} from 'node:test';
import {buildCompiledAppSDL, splitPkgConfigFlags} from '../scripts/compiled-app-sdl-build.mjs';
import {verifyNativeCompiledExecutable} from '../src/compiler-targets.mjs';
import {prepareSource} from '../src/source.mjs';
import {textQueryCases, textQuerySource} from './fixtures/sdl-text-queries.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const required = process.env.CRISPBASIC_REQUIRE_APP_SDL === '1';
const requireReference = process.env.CRISPBASIC_REQUIRE_APP_SDL_REFERENCE === '1';
const execution = {skip: !required && 'Set CRISPBASIC_REQUIRE_APP_SDL=1 with the Linux x64 SDL2 development dependencies', timeout: 240000};
const runtimePack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native/linux-x64/runtime'));
const referenceAvailable = existsSync(join(runtimePack, 'runtime.json')) && existsSync(join(runtimePack, 'bbcsdl'));
const output = join(root, '.build/native-sdl-qualification/compiled-app-sdl');
const displayEnv = {SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'dummy', SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy'};
const digest = value => createHash('sha256').update(value).digest('hex');
const records = [];

function verify(name, body) {
    test(name, execution, async t => {
        assert.equal(process.platform, 'linux'); assert.equal(process.arch, 'x64');
        const record = {name, status: 'running'}; records.push(record);
        try { await body(t, record); record.status = 'passed'; }
        catch (error) { record.status = 'failed'; record.error = error.stack || String(error); throw error; }
    });
}

async function build(source, name, record, options = {}) {
    await mkdir(output, {recursive: true});
    const directory = await mkdtemp(join(output, name + '-'));
    const project = join(directory, 'project files'); await mkdir(project);
    const descriptor = {schemaVersion: 1, id: 'org.crispbasic.sdlprobe.' + name,
        name: 'Compiled SDL ' + name, entry: 'program.bas', profile: 'bbc-aot-v1',
        target: 'linux-x64', numericProfile: 'binary64', encoding: 'latin1',
        capabilities: ['bbc.vdu'], resources: [], build: {optimization: '1'}};
    await writeFile(join(project, descriptor.entry), source);
    const descriptorPath = join(project, 'app.json');
    await writeFile(descriptorPath, JSON.stringify(descriptor, null, 2) + '\n');
    const built = join(directory, 'build files');
    await buildCompiledAppSDL(descriptorPath, built, options);
    const receipt = JSON.parse(await readFile(join(built, 'build-receipt.json'), 'utf8'));
    assert.equal(receipt.format, 'crispbasic-compiled-app-sdl-build');
    assert.equal(receipt.target, 'linux-x64');
    assert.equal(receipt.readiness.nativePackage, false, 'a linked probe must not claim packaged delivery');
    const executableBytes = await readFile(join(built, 'app'));
    verifyNativeCompiledExecutable(executableBytes);
    // Only the ELF moves to the run directory. System SDL libraries remain
    // required, but no BASIC source, scripting runtime or compiler accompanies it.
    const relocated = join(directory, 'relocated app'), emptyPath = join(directory, 'no commands');
    await mkdir(relocated); await mkdir(emptyPath);
    const executable = join(relocated, 'app'); await copyFile(join(built, 'app'), executable);
    Object.assign(record, {directory: relative(root, directory), sourceSha256: digest(source),
        executableSha256: digest(executableBytes), build: receipt, runs: []});
    return {directory, built, executable, emptyPath, source, record, env: options.env || {}};
}

async function run(app, name, flags = [], expectedStatus = 0, snapshot = false) {
    const vduPath = join(app.directory, name + '.vdu'), requestPath = join(app.directory, name + '.requests.jsonl');
    const bitmapPath = join(app.directory, name + '.bmp');
    const args = ['--capture-vdu', vduPath, '--capture-requests', requestPath,
        ...(snapshot ? ['--snapshot', bitmapPath] : []), ...flags];
    const result = spawnSync(app.executable, args, {cwd: dirname(app.executable),
        env: {...process.env, ...app.env, ...displayEnv, PATH: app.emptyPath,
            CRISPBASIC_GFX_REQ_FD: '-1', CRISPBASIC_GFX_RES_FD: '-1'},
        stdio: ['ignore', 'pipe', 'pipe'], timeout: 15000, maxBuffer: 8 << 20});
    await writeFile(join(app.directory, name + '.stderr'), result.stderr || Buffer.alloc(0));
    assert.ifError(result.error); assert.equal(result.signal, null, result.stderr?.toString());
    assert.equal(result.status, expectedStatus, result.stderr?.toString());
    assert.match(result.stderr.toString(), /worker joined before renderer shutdown/);
    const vdu = await readFile(vduPath), requestsText = (await readFile(requestPath, 'utf8')).trim();
    const requests = requestsText ? requestsText.split('\n').map(line => JSON.parse(line)) : [];
    let previousBytes = 0;
    for (const [index, request] of requests.entries()) {
        assert.equal(request.sequence, index + 1, 'requests retain their execution order');
        assert.ok(Number.isSafeInteger(request.vduBytes) && request.vduBytes >= previousBytes && request.vduBytes <= vdu.length,
            'readback follows already acknowledged VDU output');
        previousBytes = request.vduBytes;
    }
    const frame = snapshot ? decodeBitmap(await readFile(bitmapPath)) : undefined;
    app.record.runs.push({name, status: result.status, args: flags, vduBytes: vdu.length,
        vduSha256: digest(vdu), requests, workerJoined: true,
        ...(frame ? {frame: {width: frame.width, height: frame.height, rgbaSha256: digest(frame.rgba)}} : {})});
    return {vdu, text: vdu.toString('latin1'), requests, frame, stderr: result.stderr.toString()};
}

// Normalize SDL's unindexed BMP encodings to top-down RGBA. Padding and BMP
// metadata are not pixels and need not match independently captured images.
function decodeBitmap(bytes) {
    assert.equal(bytes.toString('ascii', 0, 2), 'BM'); assert.ok(bytes.length >= 54);
    const offset = bytes.readUInt32LE(10), dib = bytes.readUInt32LE(14);
    const width = bytes.readInt32LE(18), signedHeight = bytes.readInt32LE(22);
    const height = Math.abs(signedHeight), depth = bytes.readUInt16LE(28), compression = bytes.readUInt32LE(30);
    assert.ok(dib >= 40 && width > 0 && width <= 4096 && height > 0 && height <= 4096);
    assert.ok(depth === 24 || depth === 32, 'SDL snapshot is an unindexed BMP');
    assert.ok(compression === 0 || (compression === 3 && depth === 32), 'SDL snapshot is RGB or bitfield BMP');
    const stride = Math.ceil(width * depth / 32) * 4;
    assert.ok(offset + height * stride <= bytes.length, 'complete bitmap rows are present');
    const rgba = Buffer.alloc(width * height * 4, 255);
    const masks = compression === 3 ? [bytes.readUInt32LE(54), bytes.readUInt32LE(58), bytes.readUInt32LE(62)] :
        [0x00ff0000, 0x0000ff00, 0x000000ff];
    const shifts = masks.map(mask => {
        for (let shift = 0; shift <= 24; shift += 8) if (mask === 0xff * 2 ** shift) return shift;
        assert.fail('Unexpected SDL bitmap channel mask');
    });
    for (let y = 0; y < height; y++) {
        const row = offset + (signedHeight > 0 ? height - 1 - y : y) * stride;
        for (let x = 0; x < width; x++) {
            const at = row + x * (depth / 8), to = (y * width + x) * 4;
            if (depth === 24) { rgba[to] = bytes[at + 2]; rgba[to + 1] = bytes[at + 1]; rgba[to + 2] = bytes[at]; }
            else { const value = bytes.readUInt32LE(at); shifts.forEach((shift, channel) => { rgba[to + channel] = value >>> shift & 255; }); }
        }
    }
    return {width, height, rgba, pixel(x, y) {
        assert.ok(x >= 0 && x < width && y >= 0 && y < height);
        return [...rgba.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)];
    }};
}

async function reference(t, app, actual, {snapshot = false} = {}) {
    const skipped = !referenceAvailable && !requireReference;
    let completed = false;
    app.record.reference = {executed: false, ...(skipped ? {reason: 'Pinned SDL interpreter unavailable'} : {})};
    await t.test('matches the actual pinned BBCSDL interpreter', {
        skip: skipped && 'Pinned SDL interpreter is unavailable; independent anchors only'
    }, async () => {
        assert.ok(referenceAvailable, 'CRISPBASIC_REQUIRE_APP_SDL_REFERENCE requires the pinned full SDL runtime');
        const lock = JSON.parse(await readFile(join(root, 'sdl/upstream.lock.json'), 'utf8')).bbcSDL;
        const metadata = JSON.parse(await readFile(join(runtimePack, 'runtime.json'), 'utf8'));
        assert.equal(metadata.upstreamCommit, lock.commit);
        assert.equal(metadata.localInputs['sdl/patch-upstream.mjs'], digest(await readFile(join(root, 'sdl/patch-upstream.mjs'))),
            'the reference contains the current renderer patches');
        const runtime = join(runtimePack, 'bbcsdl'), runtimeBytes = await readFile(runtime);
        assert.equal(metadata.files.find(file => file.path === 'bbcsdl')?.sha256, digest(runtimeBytes));
        const filename = join(app.directory, 'reference.bas'), bitmap = join(app.directory, 'reference.bmp');
        const source = snapshot ? app.source.replace(/\nEND\s*$/, '\nIF POS REM synchronize before the independent snapshot\n' +
            `OSCLI "SCREENSAVE ${bitmap}"\nEND\n`) : app.source;
        if (snapshot) assert.notEqual(source, app.source, 'the probe has an explicit final END');
        await writeFile(filename, prepareSource(source, {filename}).numberedSource, 'latin1');
        const result = spawnSync(runtime, [filename], {cwd: app.directory, timeout: 20000, maxBuffer: 8 << 20,
            env: {...process.env, ...displayEnv, LD_LIBRARY_PATH: runtimePack,
                CRISP_BASIC_SOURCE: filename, CRISP_BASIC_PROGRAM_PATH: filename,
                CRISP_BASIC_CWD: app.directory, CRISP_BASIC_BATCH: '1', CRISP_BASIC_VDU_STDOUT: '1'}});
        await writeFile(join(app.directory, 'reference.stderr'), result.stderr || Buffer.alloc(0));
        await writeFile(join(app.directory, 'reference.vdu'), result.stdout || Buffer.alloc(0));
        assert.ifError(result.error); assert.equal(result.signal, null, result.stderr?.toString());
        assert.equal(result.status, 0, result.stderr?.toString());
        assert.deepEqual(actual.vdu, result.stdout, 'complete VDU and text bytes match independently executed BASIC');
        const frame = snapshot ? decodeBitmap(await readFile(bitmap)) : undefined;
        if (frame) {
            assert.equal(actual.frame.width, frame.width); assert.equal(actual.frame.height, frame.height);
            assert.deepEqual(actual.frame.rgba, frame.rgba, 'every rendered pixel matches the pinned interpreter');
        }
        app.record.reference = {executed: true, upstreamCommit: lock.commit, executableSha256: digest(runtimeBytes),
            receiptSha256: digest(await readFile(join(runtimePack, 'runtime.json'))), vduSha256: digest(result.stdout),
            ...(frame ? {frame: {width: frame.width, height: frame.height, rgbaSha256: digest(frame.rgba)}} : {})};
        completed = true;
    });
    if (!skipped) assert.ok(completed, 'Independent interpreter comparison failed; see its subtest');
}

const rgb = (red, green, blue) => red | green << 8 | blue << 16;
const graphicsSource = `MODE 8
VDU 23,1,0,0,0,0,0,0,0,0
COLOUR 1,255,0,0
GCOL 0,1 : RECTANGLE FILL 0,0,80,80
pixel%=POINT(20,20):rgb%=TINT(20,20)
VDU 31,7,3
PRINT "AB";
column%=POS:row%=VPOS:character%=GET(7,3)
width%=WIDTH("A"+CHR$0+"B")
PRINT "|READBACK|";pixel%;",";rgb%;",";column%;",";row%;",";character%;",";width%
COLOUR 1,16,32,64
COLOUR 2,128,64,32
COLOUR 3,32,128,16
GCOL 0,1 : RECTANGLE FILL 60,60,180,180
GCOL 0,2 : RECTANGLE FILL 120,120,100,100
VDU 24,100;100;200;200;
GCOL 1,3 : RECTANGLE FILL 80,80,150,150
VDU 26
a%=TINT(110,110):b%=TINT(160,160):c%=TINT(90,90)
GCOL 2,3 : RECTANGLE FILL 100,100,100,100
d%=TINT(110,110):e%=TINT(160,160)
PRINT "|LOGIC|";a%;",";b%;",";c%;",";d%;",";e%
END
`;

verify('compiled SDL app preserves ordered readback, exact pixels and its separate ELF linkage', async (t, record) => {
    const app = await build(graphicsSource, 'graphics', record);
    const aliasFile = join(app.directory, 'existing-capture'), aliasLink = join(app.directory, 'same-inode');
    const original = Buffer.from('keep existing capture\n');
    await writeFile(aliasFile, original); await link(aliasFile, aliasLink);
    for (const snapshotPath of [aliasFile, aliasLink]) {
        const refused = spawnSync(app.executable, ['--capture-vdu', aliasFile, '--snapshot', snapshotPath],
            {encoding: 'utf8', timeout: 5000, env: {...process.env, ...displayEnv}});
        assert.ifError(refused.error); assert.equal(refused.signal, null);
        assert.equal(refused.status, 64, refused.stderr);
        assert.match(refused.stderr, /must name distinct files/);
        assert.doesNotMatch(refused.stderr, /program returned|worker joined/);
        assert.deepEqual(await readFile(aliasFile), original, 'refusal precedes opening/truncation or BASIC execution');
    }
    record.captureAliases = {identicalPath: 'refused', sameInode: 'refused', preservedExistingBytes: true};
    const actual = await run(app, 'first', [], 0, true);
    assert.match(actual.text, /\|READBACK\|1,255,9,3,65,32\r\n/);
    const logic = [rgb(48, 160, 80), rgb(160, 192, 48), rgb(16, 32, 64), rgb(32, 128, 16), rgb(32, 128, 16)];
    assert.ok(actual.text.endsWith('|LOGIC|' + logic.join(',') + '\r\n'), JSON.stringify(actual.text));
    assert.deepEqual(actual.requests.map(({operation, args, results, status}) => ({operation, args, results, status})), [
        {operation: 1, args: [20, 20], results: [1], status: 0},
        {operation: 2, args: [20, 20], results: [255], status: 0},
        {operation: 13, args: [], results: [9], status: 0},
        {operation: 14, args: [], results: [3], status: 0},
        {operation: 15, args: [7, 3], results: [65], status: 0},
        {operation: 16, args: [65, 0, 66], results: [32], status: 0},
        ...[[110, 110], [160, 160], [90, 90], [110, 110], [160, 160]].map((args, index) =>
            ({operation: 2, args, results: [logic[index]], status: 0}))
    ]);
    assert.deepEqual([actual.frame.width, actual.frame.height], [640, 512]);
    assert.deepEqual(actual.frame.pixel(5, 506), [255, 0, 0, 255], 'first red rectangle remains visible');
    assert.deepEqual(actual.frame.pixel(45, 466), [16, 32, 64, 255], 'clipped logical operation leaves outside pixels unchanged');
    assert.deepEqual(actual.frame.pixel(55, 456), [32, 128, 16, 255], 'software logical fill preserves bitwise RGB semantics');
    assert.deepEqual(actual.frame.pixel(630, 500), [0, 0, 0, 255], 'undrawn background is black');
    const repeated = await run(app, 'fresh-process', [], 0, true);
    assert.deepEqual(repeated.vdu, actual.vdu); assert.deepEqual(repeated.requests, actual.requests);
    assert.deepEqual(repeated.frame.rgba, actual.frame.rgba, 'a new process starts with the same renderer state');
    const symbolsText = execFileSync('nm', ['-an', app.executable], {encoding: 'utf8', timeout: 10000});
    const symbols = new Set(symbolsText.split('\n').map(line => line.trim().split(/\s+/).at(-1)));
    assert.ok(symbols.has('crispbasic_app_run_with_input'));
    const programSymbols = await readFile(join(app.built, 'program-symbols.txt'), 'utf8');
    for (const name of ['crispbasic_app_run', 'crispbasic_app_run_controlled', 'crispbasic_app_run_with_input'])
        assert.match(programSymbols, new RegExp('\\bT ' + name + '\\b'), 'separate program object exports ' + name);
    for (const name of ['basic', 'expr', 'lexan', 'xeq', 'error', 'trap', 'loadn', 'loads', 'token'])
        assert.ok(!symbols.has(name), 'no linked BASIC interpreter operation: ' + name);
    const dynamic = execFileSync('readelf', ['-d', app.executable], {encoding: 'utf8', timeout: 10000});
    const needed = [...dynamic.matchAll(/\(NEEDED\).*\[([^\]]+)\]/g)].map(match => match[1]);
    assert.ok(needed.includes('libSDL2-2.0.so.0')); assert.ok(needed.includes('libSDL2_ttf-2.0.so.0'));
    assert.ok(needed.every(name => !/(?:bbcsdl|crispbasic|node|python|quickjs|libstb)/i.test(name)),
        'runtime dependencies contain no scripting or BASIC host');
    const linkMap = await readFile(join(app.built, 'app.map'), 'utf8');
    assert.match(linkMap, /crispbasic_app_run_with_input/);
    assert.doesNotMatch(linkMap, /(?:^|[/\s])(?:bbmain|bbexec|bbeval|bbdata)\.o\b/m);
    record.linkage = {compiledEntry: 'crispbasic_app_run_with_input',
        interpreterSymbolsAbsent: true, needed, linkMapSha256: digest(linkMap), symbolsSha256: digest(symbolsText)};
    await reference(t, app, actual, {snapshot: true});
});

verify('compiled SDL text queries preserve binary strings, decoder state and mode changes', async (t, record) => {
    const app = await build(textQuerySource(), 'text', record);
    const actual = await run(app, 'text');
    for (const [group, fixture] of textQueryCases.entries()) {
        const report = actual.text.match(new RegExp(`\\|TEXTQ${group}\\|([^\\r]*)`));
        assert.ok(report, fixture.name + ': the fixture completed');
        const values = report[1].split(',').map(Number);
        assert.equal(values.length, fixture.queries.length);
        fixture.queries.forEach((query, index) => {
            if (query.expected !== undefined) assert.equal(values[index], query.expected, fixture.name + ': ' + query.name);
        });
    }
    assert.ok(actual.requests.some(request => request.operation === 16 && request.args.length === 65536 && request.results[0] === 1048576),
        'the complete bounded WIDTH input reaches the display thread');
    assert.ok(actual.requests.every(request => request.status === 0));
    await reference(t, app, actual);
});

verify('compiled SDL keeps deferred bottom-right wrap ordered across graphics and cursor queries', async (t, record) => {
    const source = `VDU 22,8,12,31,79,31,65
a%=POINT(0,0):b%=TINT(0,0):c%=GET(79,31)
d%=POS:e%=VPOS:f%=GET(79,31)
PRINT "|EDGE|";a%;",";b%;",";c%;",";d%;",";e%;",";f%
END
`;
    const app = await build(source, 'wrap', record), actual = await run(app, 'wrap');
    assert.deepEqual(actual.requests.map(request => request.operation), [1, 2, 15, 13, 14, 15]);
    assert.equal(actual.requests[2].results[0], 65, 'graphics queries do not prematurely wrap the last character');
    assert.ok(actual.requests.every(request => request.status === 0));
    await reference(t, app, actual);
});

verify('SDL_QUIT cancels a compute-only compiled loop and joins its worker', async (_t, record) => {
    const app = await build('PRINT "COMPUTE_READY"\nON ERROR PRINT "CAUGHT":END\nREPEAT\nUNTIL FALSE\nPRINT "UNREACHABLE"\nEND\n',
        'compute', record);
    const actual = await run(app, 'quit', ['--close-after-ms', '200'], 130);
    assert.equal(actual.text, 'COMPUTE_READY\r\n'); assert.deepEqual(actual.requests, []);
});

verify('SDL_QUIT wakes pending readback before worker join and renderer destruction', async (_t, record) => {
    const app = await build('MODE 8\nPRINT "REQUEST_READY"\nON ERROR PRINT "CAUGHT":END\nn%=POINT(0,0)\nPRINT "UNREACHABLE"\nEND\n',
        'pending', record);
    const actual = await run(app, 'quit', ['--close-on-request', '1'], 130);
    assert.equal(actual.text, '\x16\x08REQUEST_READY\r\n');
    assert.deepEqual(actual.requests.map(({operation, args, results, status}) => ({operation, args, results, status})),
        [{operation: 21, args: [1], results: [], status: 0},
            {operation: 1, args: [0, 0], results: [], status: -3}]);
});

function sanitizedBuildOptions() {
    const sdkFlags = (name, query) => process.env[name] ? JSON.parse(process.env[name]) :
        splitPkgConfigFlags(execFileSync(process.env.PKG_CONFIG || 'pkg-config', [query, 'sdl2', 'SDL2_ttf'], {encoding: 'utf8'}));
    return {
        sdlCflags: [...sdkFlags('CRISPBASIC_APP_SDL_CFLAGS', '--cflags'), '-fsanitize=address', '-fno-omit-frame-pointer', '-fno-pie'],
        sdlLibs: [...sdkFlags('CRISPBASIC_APP_SDL_LIBS', '--libs'), '-fsanitize=address', '-no-pie'],
        // Generated BASIC retains process-owned allocations. This checks
        // invalid accesses during shutdown, not leak-free application instances.
        env: {ASAN_OPTIONS: 'detect_leaks=0:abort_on_error=1:symbolize=0'}
    };
}

verify('AddressSanitizer checks renderer lifetime after completion and both SDL_QUIT paths', async (_t, record) => {
    const options = sanitizedBuildOptions();
    record.sanitizer = {name: 'AddressSanitizer', options: options.env.ASAN_OPTIONS};
    const app = await build(graphicsSource, 'sanitized', record, options);
    const normal = await run(app, 'normal');
    assert.match(normal.text, /\|READBACK\|1,255,9,3,65,32\r\n/);
    const cancelled = await run(app, 'pending', ['--close-on-request', '1'], 130);
    assert.equal(cancelled.requests.length, 1);
    assert.equal(cancelled.requests[0].operation, 1); assert.equal(cancelled.requests[0].status, -3);
    assert.deepEqual(cancelled.requests[0].results, []);
    record.compute = {name: 'AddressSanitizer compute loop'};
    const compute = await build('PRINT "SANITIZER_READY"\nREPEAT\nUNTIL FALSE\nEND\n', 'sanitizedcompute', record.compute, options);
    const stopped = await run(compute, 'compute', ['--close-after-ms', '200'], 130);
    assert.equal(stopped.text, 'SANITIZER_READY\r\n'); assert.deepEqual(stopped.requests, []);
    record.bounds = {name: 'AddressSanitizer character-map and custom-mode bounds'};
    const bounds = await build('VDU 23,22,0,8,0,8,8,8,16,0\n' +
        'a%=GET(256,256):b%=GET(2147483647,0):c%=GET(-2147483648,0)\n' +
        'PRINT "|BOUNDS|";a%;",";b%;",";c%\n' +
        'VDU 23,22,4,0,4,0,8,8,16,0\nPRINT "UNREACHABLE"\nEND\n',
        'sanitizedbounds', record.bounds, options);
    const rejected = await run(bounds, 'invalid-mode', [], 70);
    // INT_MIN is the pinned renderer's current-cursor sentinel. An actual
    // independent BBCSDL replay of this fresh mode reads space (32) there.
    assert.match(rejected.text, /\|BOUNDS\|-1,-1,32\r\n/);
    assert.doesNotMatch(rejected.text, /UNREACHABLE/);
    assert.match(rejected.stderr, /Custom VDU mode must fit a character cell/);
});

verify('missing tools leave no runnable output and existing output stays intact', async (_t, record) => {
    await mkdir(output, {recursive: true});
    const directory = await mkdtemp(join(output, 'failures-')), descriptorPath = join(directory, 'app.json');
    await writeFile(join(directory, 'program.bas'), 'PRINT "TOOLS"\nEND\n');
    await writeFile(descriptorPath, JSON.stringify({schemaVersion: 1, id: 'org.crispbasic.sdl.failures', name: 'Failure controls',
        entry: 'program.bas', profile: 'bbc-aot-v1', target: 'linux-x64', numericProfile: 'binary64', encoding: 'latin1',
        capabilities: ['bbc.vdu']}));
    for (const [name, options] of [
        ['missing-cc', {cc: join(directory, 'absent-compiler'), sdlCflags: [], sdlLibs: []}],
        ['missing-sdk', {pkgConfig: join(directory, 'absent-pkg-config'),
            env: {CRISPBASIC_APP_SDL_CFLAGS: '', CRISPBASIC_APP_SDL_LIBS: ''}}]
    ]) {
        const destination = join(directory, name);
        await assert.rejects(buildCompiledAppSDL(descriptorPath, destination, options), error => error.code === 'app-sdl-tool-failed');
        assert.ok(!existsSync(destination), name + ' did not create an output directory');
    }
    const existing = join(directory, 'existing'); await mkdir(existing);
    const sentinel = Buffer.from('previous output\n'); await writeFile(join(existing, 'app'), sentinel);
    await assert.rejects(buildCompiledAppSDL(descriptorPath, existing), error => error.code === 'app-output-unavailable');
    assert.deepEqual(await readFile(join(existing, 'app')), sentinel);
    record.refusals = ['missing compiler', 'missing SDK', 'existing output'];
});

after(async () => {
    if (!required) return;
    await mkdir(output, {recursive: true});
    const sources = ['tests/compiled-app-sdl.test.mjs', 'tests/fixtures/sdl-text-queries.mjs',
        'scripts/compiled-app-sdl-build.mjs', 'sdl/patch-upstream.mjs', 'sdl/upstream.lock.json'];
    const sourceInputs = Object.fromEntries(await Promise.all(sources.map(async path => [path, digest(await readFile(join(root, path)))])));
    await writeFile(join(output, 'qualification.json'), JSON.stringify({schemaVersion: 1,
        kind: 'crispbasic-compiled-app-sdl-execution',
        passed: records.length > 0 && records.every(record => record.status === 'passed'),
        host: {platform: process.platform, architecture: process.arch, node: process.version},
        display: displayEnv, referenceRequired: requireReference, referenceAvailable,
        referenceComplete: records.filter(record => record.reference).length === 3 &&
            records.filter(record => record.reference).every(record => record.reference.executed),
        scope: 'Linux x64 SDL2 software display; no physical desktop, input/audio, restart or package qualification',
        sourceInputs, tests: records}, null, 2) + '\n');
});
