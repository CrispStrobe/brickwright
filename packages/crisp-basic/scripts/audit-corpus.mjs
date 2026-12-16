#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Census every committed BASIC file, plus the reusable language corpora. This
// is an execution audit, not a claim that preparation alone parses BBC BASIC.
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {access, mkdir, readFile, rename, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {promisify} from 'node:util';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {prepareSource} from '../src/source.mjs';
import {createNativeSession} from '../src/native-session.mjs';
import {createWasmSession} from '../src/wasm-session.mjs';
import {createSimulationHost} from '../src/simulation-host.mjs';
import {compilerCorpus} from '../tests/compiler-corpus.mjs';
import {corpus as interpreterCorpus} from '../tests/wasm-corpus.mjs';
import {compilerFormatFixtures} from '../tests/compiler-format-fixtures.mjs';

const exec = promisify(execFile);
const root = fileURLToPath(new URL('..', import.meta.url));
const digest = value => createHash('sha256').update(value).digest('hex');
const byteRecord = value => ({bytes: value.length, sha256: digest(value), base64: Buffer.from(value).toString('base64')});

export const compilerProfiles = [
    {id: 'native', target: 'native', numericProfile: 'native-bbcsdl'},
    {id: 'binary64', target: 'native', numericProfile: 'binary64'},
    {id: 'pico', target: 'pico', numericProfile: 'binary64'},
    {id: 'arduino-uno', target: 'arduino-uno', numericProfile: 'binary64'}
];

// These are reviewed language boundaries, not a catch-all for compiler errors.
// A newly rejected fixture, or a newly accepted boundary, requires review.
const graphicsFiles = new Map([
    ['readback', 11], ['keyboard', 3], ['mouse', 4], ['timing', 3], ['sound', 1],
    ['cancel-get', 2], ['cancel-wait', 2], ['cancel-point', 7], ['cancel-tint', 7], ['cancel-sound', 2],
    ['escape-inkey', 2], ['escape-disabled', 1], ['system-flags', 2], ['escape-trapped', 2],
    ['event-time', 2], ['event-mouse', 4], ['event-close', 2], ['event-move', 2], ['event-sys', 1]
].map(([name, line]) => [`examples/compiler/interactive-${name}.bas`, line]));
// Original starter activities are deliberately full SDL applications. These
// are the individually reviewed first diagnostics in every census profile;
// the census does not opt native C99 into the graphics pipe. Keep every file
// explicit so additions, removals and changed source boundaries require review.
const starterGraphicsFiles = new Map([
    ['biorhythms', 36, 12], ['bugzap', 20, 8], ['bye', 21, 8], ['clock', 41, 20],
    ['dodgems', 21, 8], ['gomoku', 18, 8], ['greeter', 321, 24],
    ['island', 15, 23], ['keyboard', 22, 12], ['marslander', 20, 8],
    ['message', 19, 40], ['patterns', 19, 24], ['piano', 21, 8],
    ['planets', 29, 24], ['rivergame', 17, 10], ['sketch', 24, 23],
    ['solver', 17, 12], ['turtle', 603, 8]
].map(([name, line, column]) => [`examples/electron-starter/${name}.bas`, {line, column}]));
const starterSDLFiles = new Set([...starterGraphicsFiles.keys(), 'examples/electron-starter/intro.bas']);
// This example deliberately cannot complete without a provider cancellation.
// Keep it in all four emission profiles; its owning native suite executes the
// actual source and C provider instead of the audit's uncontrolled main().
const controlledAppFiles = new Set(['examples/compiler/compiled-app-cancel.bas']);
// This graphical example needs SDL keyboard state and deliberately waits
// for Q or window close. The four ordinary census targets have no such host.
const keyboardApp = 'examples/compiler/compiled-app-input.bas';
const mouseApp = 'examples/compiler/compiled-app-mouse.bas';
const lineInputApp = 'examples/compiler/compiled-app-line-input.bas';
const soundApp = 'examples/compiler/compiled-app-sound.bas';
const controlledAppRequirement = () => ({status: 'unavailable-host-feature',
    reason: 'Requires the controlled direct C application entry. ' +
        'tests/compiled-app-cancellation-native.test.mjs executes this deliberate endless loop ' +
        'with its deadline/SIGINT provider and verifies cancellation, return and exact output.'});
// These source fixtures exercise an explicitly linked SDK. Without the
// provider, the compiler and both reference interpreters stop at the first call.
const sortProviderFixtures = new Set([
    'file:validation/crisplib-sort-20261205/scalar.bas',
    'file:validation/crisplib-sort-20261205/rich-errors.bas'
]);
const memoryProbes = 'validation/electron-starter-followup-20261210/memory/';
// These listings deliberately target separate instruction sets. The normal
// compiler profiles stop at the block or the first raw DIM. The native
// binary64 profile also refuses raw DIM, despite its native target name.
const assemblyFiles = new Map([
    ['native/linux-x64', 6, 11, 2, 5],
    ['native/linux-arm64', 7, 11, 2, 5],
    ['native/linux-armv7', 7, 11, 2, 5],
    ['z80/multiply', 6, 12, 2, 6],
    ['z80/table', 6, 12, 2, 6],
    ['pico/thumb', 6, 11, 2, 5],
    ['nmos6502/multiply', 6, 11, 1, 5],
    ['nmos6502/parameters', 8, 7, 1, 5],
    ['nmos6502/mos', 5, 12, 2, 6],
    ['nmos6502/line', 6, 8, 2, 6],
    ['nmos6502/real', 5, 8, 2, 6],
    ['electron/colour', 6, 12, 3, 6],
    ['electron/irq', 6, 12, 3, 6],
    ['electron/keys', 5, 8, 3, 6],
    ['electron/pixels', 6, 8, 4, 6],
    ['electron/strings', 17, 12, 14, 6],
    ['electron/tone', 6, 8, 4, 6],
    ['z80/real', 5, 8, 2, 6],
    ['w65c02/flag', 4, 11, 1, 5]
].map(([name, line, column, dimLine, dimColumn]) => [`examples/assembler/${name}.bas`, {
    hosted: {code: 'unsupported-assembler', line, column, token: 'assembler operands'},
    other: {code: 'unsupported-memory-profile', line: dimLine, column: dimColumn, token: 'DIM of a memory block'}
}]));
for (const [name, line] of [['probe', 11], ['alias', 7], ['lifetime', 4], ['reals', 3], ['power', 3]]) {
    assemblyFiles.set('qualification/assembler-6502/' + name + '.bas', {
        hosted: {code: 'unsupported-assembler', line, column: 7, token: 'assembler operands'},
        other: {code: 'unsupported-memory-profile', line: 1, column: 5, token: 'DIM of a memory block'}
    });
}
for (const name of ['buffer', 'clocks', 'display', 'escape', 'keyboard', 'limits', 'line', 'memory', 'mode']) {
    assemblyFiles.set('qualification/assembler-mos/' + name + '.bas', {
        hosted: {code: 'unsupported-assembler', line: name === 'buffer' ? 4 : 3, column: 7, token: 'assembler operands'},
        other: {code: 'unsupported-memory-profile', line: 1, column: 5, token: 'DIM of a memory block'}
    });
}
export const isAssemblyFixture = sourcePath => assemblyFiles.has(sourcePath);
const compilerRefusals = new Map([
    ...[...assemblyFiles].map(([file, diagnostic]) => [`file:${file}`, diagnostic]),
    // BASIC II reports TOP in both probes. Only the native BBCSDL
    // numeric profile gets past SOLVER's raw queue allocation to TOP.
    ['file:' + memoryProbes + 'keyboard-probe.bas',
        {code: 'forbidden-feature', line: 19, column: 8, token: 'direct interpreter memory access'}],
    ['file:' + memoryProbes + 'solver-probe.bas', {
        native: {code: 'forbidden-feature', line: 27, column: 8, token: 'direct interpreter memory access'},
        binary64: {code: 'unsupported-memory-profile', line: 3, column: 6, token: 'DIM of a memory block'},
        other: {code: 'unsupported-memory-profile', line: 3, column: 6, token: 'DIM of a memory block'}}],
    ...[...sortProviderFixtures].map(id => [id, {code: 'undefined-procedure', line: 1, token: 'undefined FNclsortafter'}]),
    ['interpreter:fixed line input and byte input', {code: 'unsupported-graphics-target', line: 3, token: 'graphics host'}],
    ...[...graphicsFiles].map(([filename, line]) => [`file:${filename}`,
        {code: 'unsupported-graphics-target', line, token: 'graphics host'}]),
    [`file:${mouseApp}`, {code: 'unsupported-graphics-target', line: 4, column: 1, token: 'MOUSE'}],
    [`file:${keyboardApp}`, {code: 'unsupported-graphics-target', line: 8, column: 6, token: 'INKEY'}],
    [`file:${lineInputApp}`, {code: 'unsupported-graphics-target', line: 17, column: 6, token: 'GET'}],
    [`file:${soundApp}`, {code: 'unsupported-graphics-target', line: 3, column: 1, token: 'ENVELOPE'}],
    // The function-key fixture now inspects the renderer's pending expansion
    // byte. The VDU read is rejected before the ordinary graphics-host gate
    // on all census profiles; both explicit WASM graphics targets admit it.
    ['file:examples/compiler/interactive-function-key.bas',
        {code: 'unsupported-system-variable', line: 3, column: 11, token: 'native SDL'}],
    ...[...starterGraphicsFiles].map(([filename, location]) => [`file:${filename}`,
        {code: 'unsupported-graphics-target', ...location, token: 'graphics host'}]),
    ['file:examples/electron-starter/intro.bas',
        {code: 'unsupported-chain', line: 335, column: 1, token: 'native SDL renderer'}],
    // Revision-5 OS commands: native programs read host values locally, so
    // the first native refusal is the filesystem command without file I/O;
    // board targets stop at the first host value, which needs the graphics host.
    ['file:examples/compiler/interactive-os-commands.bas', {
        native: {code: 'unsupported-os-command', line: 24, token: 'needs hosted file I/O'},
        other: {code: 'unsupported-graphics-target', line: 2, token: 'graphics host'}}]
]);
// These SDL fixtures have explicit refusals above rather than the common
// graphics-host refusal, but still need the full SDL reference host.
graphicsFiles.set('examples/compiler/interactive-function-key.bas', 3);
graphicsFiles.set('examples/compiler/interactive-os-commands.bas', 2);
const pinFiles = new Set([
    ...['8051', 'esp8266', 'microbit-breakout', 'microbit', 'nano', 'pico', 'stc15', 'stm32']
        .map(name => `examples/board-targets/${name}.bas`),
    'examples/cad-robot/source.bas', 'examples/circuit-blink.bas', 'examples/compiler/pins.bas',
    'examples/procedure-pulses.bas', 'examples/robot-motor/source.bas', 'examples/simulation.bas',
    'pico/examples/errors.bas', 'pico/examples/latch.bas'
]);
const fileInputs = new Map([
    [memoryProbes + 'keyboard-probe.bas', '1XFJDK'],
    [memoryProbes + 'solver-probe.bas', '2 '],
    ['examples/compiler/input.bas', 'Ada\r\n7,1.25\r\none,two,three\r\n'],
    ['examples/compiler/targets/numeric.bas', '2\r\n']
]);

export async function trackedFiles(directory = root) {
    const result = await exec('git', ['ls-files', '-z'], {cwd: directory, maxBuffer: 8 << 20});
    return result.stdout.split('\0').filter(Boolean).sort();
}

export async function discoverCorpus(directory = root) {
    const files = (await trackedFiles(directory)).filter(name => /\.(?:bas|bbc)$/i.test(name));
    assert.ok(files.length, 'The tracked BASIC file census must not be empty');
    const fixtures = [];
    for (const filename of files) {
        const bytes = await readFile(path.join(directory, filename));
        fixtures.push({id: `file:${filename}`, filename, sourcePath: filename,
            source: /\.bbc$/i.test(filename) ? bytes : bytes.toString('utf8'),
            fileSha256: digest(bytes), logicalPins: pinFiles.has(filename),
            ...(fileInputs.has(filename) ? {input: fileInputs.get(filename)} : {})});
    }
    for (const [group, sourcePath, entries] of [
        ['compiler', 'tests/compiler-corpus.mjs', compilerCorpus],
        ['interpreter', 'tests/wasm-corpus.mjs', interpreterCorpus],
        ['formatting', 'tests/compiler-format-fixtures.mjs', compilerFormatFixtures]
    ]) {
        for (const fixture of entries) fixtures.push({...fixture, id: `${group}:${fixture.name}`,
            filename: `${group}-${fixtures.length}.bas`, sourcePath, logicalPins: false});
    }
    assert.equal(new Set(fixtures.map(fixture => fixture.id)).size, fixtures.length, 'Duplicate corpus identities');
    for (const id of compilerRefusals.keys()) assert.ok(fixtures.some(fixture => fixture.id === id), `Stale refusal: ${id}`);
    for (const filename of pinFiles) assert.ok(files.includes(filename), `Stale logical-host entry: ${filename}`);
    for (const filename of controlledAppFiles) assert.ok(files.includes(filename), `Stale controlled-app entry: ${filename}`);
    return fixtures;
}

export function compileFixture(fixture, profile) {
    const reviewed = compilerRefusals.get(fixture.id);
    const expected = reviewed?.hosted ? (profile.numericProfile === 'native-bbcsdl' ? reviewed.hosted : reviewed.other) :
        reviewed?.native ? (reviewed[profile.id] ?? (profile.target === 'native' ? reviewed.native : reviewed.other)) : reviewed;
    let generated;
    try {
        generated = compileSource(fixture.source, {...profile, filename: fixture.filename});
    } catch (error) {
        if (!(error instanceof CompileError) || !expected) throw error;
        assert.equal(error.code, expected.code, `${fixture.id}: changed refusal code`);
        assert.equal(error.line, expected.line, `${fixture.id}: changed refusal line`);
        if (expected.column !== undefined) assert.equal(error.column, expected.column, `${fixture.id}: changed refusal column`);
        assert.ok(error.message.includes(expected.token), `${fixture.id}: changed refused construct`);
        const prepared = prepareSource(fixture.source, {filename: fixture.filename});
        assert.equal(prepared.sourceMap[error.basicLine], error.line, `${fixture.id}: unmapped diagnostic`);
        assert.ok(Number.isInteger(error.column) && error.column > 0, `${fixture.id}: missing source column`);
        return {status: 'expected-refusal', diagnostics: error.diagnostics};
    }
    assert.ok(!expected, `${fixture.id}: reviewed compiler refusal unexpectedly became accepted`);
    return {status: 'emitted', c: generated.c, sourceMap: generated.sourceMap, metadata: generated.metadata};
}

function expectedOutcome(fixture, backend) {
    if (fixture.sourcePath === memoryProbes + 'solver-probe.bas' && backend === 'binary64')
        return {status: 'error', code: 255, line: 9}; // M%?I needs byte indirection.
    if (sortProviderFixtures.has(fixture.id)) return {status: 'error', code: 29, line: 1};
    if (fixture.id === 'file:examples/runtime-error.bas') return {status: 'error', code: 18, line: 4};
    // Both the native BBCSDL interpreter and the native C99 profile use binary64 on ARM.
    const usesBinary64 = backend === 'binary64' || (backend === 'native' &&
        (process.arch === 'arm' || process.arch === 'arm64'));
    if (fixture.id === 'file:examples/compiler/overflow.bas' && usesBinary64)
        return {status: 'error', code: 20, line: 3};
    if (fixture.id === 'file:examples/cad-robot/source.bas')
        return {status: 'error', simulationCode: 'floating-input', line: 21};
    // The generic audit leaves inputs undriven. The PicoBB reference suite separately
    // supplies the timed button input and verifies the complete latch program.
    if (fixture.id === 'file:pico/examples/latch.bas')
        return {status: 'error', simulationCode: 'floating-input', line: 16};
    return {status: 'completed', exitCode: fixture.exitCode ?? 0};
}

export async function referenceRun(fixture, backend, options) {
    if (controlledAppFiles.has(fixture.sourcePath)) return controlledAppRequirement();
    if (fixture.sourcePath === mouseApp) return {status: 'unavailable-host-feature',
        reason: 'Requires the direct SDL mouse provider. tests/compiled-app-sdl-input.test.mjs ' +
            'builds the paint example and verifies controlled window close.'};
    if (fixture.sourcePath === keyboardApp) return {status: 'unavailable-host-feature',
        reason: 'Requires the direct SDL keyboard and wait provider. tests/compiled-app-sdl-input.test.mjs ' +
            'builds the descriptor and executes the original program with controlled window close.'};
    if (fixture.sourcePath === lineInputApp) return {status: 'unavailable-host-feature',
        reason: 'Requires the direct SDL line editor. tests/compiled-app-sdl-line-input.test.mjs ' +
            'builds the form descriptor and verifies edited input and controlled window close.'};
    if (fixture.sourcePath === soundApp) return {status: 'unavailable-host-feature',
        reason: 'Requires the direct SDL audio and input provider. tests/compiled-app-sdl-audio.test.mjs ' +
            'builds the soundboard descriptor and verifies PCM output and controlled window close.'};
    if (isAssemblyFixture(fixture.sourcePath) && fixture.sourcePath.startsWith('examples/assembler/electron/')) {
        return {status: 'unavailable-host-feature',
            reason: 'Requires the NMOS 6502 guest and Electron memory map. See examples/assembler/ELECTRON.md ' +
                'and tests/assembler-electron-wasm.test.mjs for the two compiled execution targets.'};
    }
    if (isAssemblyFixture(fixture.sourcePath)) return {status: 'unavailable-host-feature',
        reason: 'Requires the matching assembler and CPU. Run the profile-specific checks in examples/assembler/EXISTING.md ' +
            'or the explicitly selected NMOS 6502 guest. The generic audit must never execute a listing on a different CPU.'};
    if (starterSDLFiles.has(fixture.sourcePath)) return {status: 'unavailable-host-feature',
        reason: 'Requires the full SDL host; tests/electron-starter-sdl.test.mjs owns activity input, rendering and audio, ' +
            'and tests/electron-starter-launch.test.mjs owns packaged INTRO CHAIN. Compiler acceptance alone is not full runtime qualification.'};
    if (graphicsFiles.has(fixture.sourcePath)) return {status: 'unavailable-host-feature',
        reason: 'Requires the full SDL host; actual compiled and source execution belongs to test-sdl-interaction-browser.mjs.'};
    if (backend === 'native' && fixture.logicalPins) return {status: 'unavailable-host-feature',
        reason: 'The native interpreter has no portable pin bridge; binary64 uses the real WASM interpreter with a logical host.'};
    let host;
    const session = backend === 'native'
        ? createNativeSession({executable: options.nativeExecutable, timeoutMs: 10000})
        : createWasmSession({moduleURL: pathToFileURL(options.wasmModule), timeoutMs: 10000,
            ...(fixture.logicalPins ? {simulation: {createHost() {
                host = createSimulationHost({pins: Array.from({length: 256}, (_, i) => i)});
                return host;
            }}} : {})});
    try {
        const result = await session.run(fixture.source, {filename: fixture.filename, input: fixture.input ?? ''});
        const expected = expectedOutcome(fixture, backend);
        assert.equal(result.status, expected.status, `${fixture.id} ${backend}: ${JSON.stringify(result.error)}`);
        if (expected.status === 'error') {
            if (expected.code !== undefined) assert.equal(result.error?.code, expected.code);
            if (expected.simulationCode) assert.equal(result.error?.simulationCode, expected.simulationCode);
            assert.equal(result.error?.line, expected.line, `${fixture.id}: expected error moved`);
        } else assert.equal(result.exitCode, expected.exitCode);
        const output = Buffer.from(result.output);
        if (fixture.text !== undefined) assert.deepEqual(output, Buffer.from(fixture.text, 'latin1'));
        if (fixture.bytes !== undefined) assert.deepEqual(output, Buffer.from(fixture.bytes));
        return {status: result.status, exitCode: result.exitCode, output: byteRecord(output),
            ...(result.error ? {error: result.error} : {}), ...(host ? {trace: host.trace} : {})};
    } finally { await session.dispose(); }
}

function execute(binary, input, tracePath) {
    return new Promise((resolve, reject) => {
        const child = execFile(binary, [], {encoding: 'buffer', timeout: 10000, maxBuffer: 2 << 20,
            env: {...process.env, CRISPBASIC_TRACE: tracePath}}, (error, stdout, stderr) => {
            if (error && !Number.isInteger(error.code)) reject(error);
            else resolve({status: error ? error.code : 0, stdout, stderr});
        });
        child.stdin.on('error', error => { if (error.code !== 'EPIPE') reject(error); });
        child.stdin.end(Buffer.from(input ?? '', 'latin1'));
    });
}

async function compiledRun(fixture, profile, generated, reference, options, stem) {
    if (controlledAppFiles.has(fixture.sourcePath)) return controlledAppRequirement();
    const cPath = path.join(options.workDir, `${stem}-${profile.id}.c`);
    const binary = path.join(options.workDir, `${stem}-${profile.id}`);
    const tracePath = `${binary}.trace.jsonl`;
    await writeFile(cPath, generated.c);
    const built = await exec(options.cc, ['-std=c99', '-O2', cPath, '-lm', '-o', binary],
        {timeout: 30000, maxBuffer: 8 << 20});
    assert.equal(built.stderr, '', `${fixture.id}: C compiler emitted a diagnostic`);
    const result = await execute(binary, fixture.input, tracePath);
    const traceText = await readFile(tracePath, 'utf8');
    const trace = traceText.trim() ? traceText.trimEnd().split('\n').map(line => JSON.parse(line)) : [];
    const record = {status: 'executed', exitCode: result.status, executableSha256: digest(await readFile(binary)),
        output: byteRecord(result.stdout), stderr: result.stderr.toString('utf8'), ...(fixture.logicalPins ? {trace} : {})};
    if (reference.status === 'unavailable-host-feature') {
        const expected = expectedOutcome(fixture, profile.id);
        assert.equal(result.status, expected.status === 'error' ? 1 : expected.exitCode);
        record.comparison = 'no-native-interpreter-pin-bridge';
        return record;
    }
    if (reference.status === 'error') {
        assert.equal(result.status, 1, `${fixture.id}: compiled program must fail`);
        assert.match(record.stderr, new RegExp(`^BASIC line ${reference.error.line}: [^\r\n]+\r?\n$`),
            `${fixture.id}: compiled error must map to the interpreter's physical source line`);
    } else {
        assert.equal(result.status, reference.exitCode);
        assert.equal(record.stderr, '');
    }
    assert.equal(record.output.base64, reference.output.base64, `${fixture.id} ${profile.id}: stdout bytes differ`);
    if (fixture.logicalPins) assert.deepEqual(trace, reference.trace, `${fixture.id}: logical traces differ`);
    record.comparison = reference.status === 'error' ? 'exact-output-and-error-line' : 'exact-output-and-exit';
    return record;
}

async function saveReport(report, output) {
    await mkdir(path.dirname(output), {recursive: true});
    const temporary = `${output}.tmp`;
    await writeFile(temporary, JSON.stringify(report, null, 2) + '\n');
    await rename(temporary, output);
}

export async function auditCorpus(options = {}) {
    options = {staticOnly: false, output: path.join(root, '.build/repository-corpus-audit.json'),
        workDir: path.join(root, '.build/repository-corpus'),
        nativeExecutable: process.env.CRISP_BASIC_TEST_NATIVE_EXECUTABLE || path.join(root, '.build/crispbasic-native'),
        wasmModule: path.join(root, '.build/wasm/crispbasic.mjs'), cc: process.env.CRISP_BASIC_C99_CC || 'gcc', ...options};
    const fixtures = await discoverCorpus();
    const files = await trackedFiles();
    const sourceFiles = files.filter(name => name.startsWith('src/') || name.startsWith('native/') ||
        name.startsWith('wasm/') || name.startsWith('tests/') || name === 'scripts/audit-corpus.mjs' ||
        name === 'upstream.lock.json' || /\.(?:bas|bbc)$/i.test(name));
    const report = {schemaVersion: 1, status: 'running', mode: options.staticOnly ? 'preparation-and-C-generation' : 'execution',
        startedAt: new Date().toISOString(), sourceCommit: (await exec('git', ['rev-parse', 'HEAD'], {cwd: root})).stdout.trim(),
        trackedChanges: (await exec('git', ['status', '--porcelain', '--untracked-files=no'], {cwd: root})).stdout.trim(),
        sources: Object.fromEntries(await Promise.all(sourceFiles.map(async file => [file, digest(await readFile(path.join(root, file)))]))),
        tools: {node: process.version, platform: process.platform, architecture: process.arch},
        census: {trackedBasicFiles: fixtures.filter(f => f.id.startsWith('file:')).length,
            reusableFixtures: fixtures.filter(f => !f.id.startsWith('file:')).length,
            programs: fixtures.length, profiles: compilerProfiles.map(profile => profile.id)},
        limits: [
            'Source preparation validates loading and mapping; actual interpreter execution and independent compiler parsing are recorded separately.',
            'Only named reusable corpora are included here. Other embedded test programs remain covered by their owning test suites.',
            'Pico and Uno C generation is not a firmware build or MCU execution.',
            'Portable pin comparisons use matching static logical hosts; they do not simulate electrical circuits, CAD physics or scheduled external inputs.',
            'The CAD robot requires external encoder input; its floating-input failure is recorded, not a completed robot simulation.',
            'Electron starter activities remain in the census with reviewed SDL boundaries; their dedicated SDL tests own runtime qualification.',
            'The deliberate cancellation example remains in the emission census; its native control-host tests own execution and return qualification.',
            'The compiled keyboard example has an explicit console/board refusal; its direct SDL host test builds and runs the original descriptor.',
            'No physical hardware or full SDL graphics/audio host is executed by this audit.'
        ], fixtures: [], failures: []};
    await mkdir(options.workDir, {recursive: true});
    await saveReport(report, options.output);
    if (!options.staticOnly) {
        try {
            for (const [name, filename] of [['nativeInterpreter', options.nativeExecutable], ['wasmModule', options.wasmModule],
                ['wasmInterpreter', path.join(path.dirname(options.wasmModule), 'crispbasic.wasm')]]) {
                await access(filename);
                report.tools[name] = {path: filename, sha256: digest(await readFile(filename))};
            }
            report.tools.cCompiler = {command: options.cc, version: (await exec(options.cc, ['--version'])).stdout.trim()};
        } catch (error) {
            report.status = 'failed';
            report.failures.push({stage: 'prerequisites', message: error.message});
            await saveReport(report, options.output);
            return report;
        }
    }
    for (const [index, fixture] of fixtures.entries()) {
        const entry = {id: fixture.id, sourcePath: fixture.sourcePath, filename: fixture.filename,
            sourceSha256: digest(fixture.source), ...(fixture.fileSha256 ? {fileSha256: fixture.fileSha256} : {}),
            ...(fixture.logicalPins ? {host: 'static-logical-pins'} : {}),
            ...(starterSDLFiles.has(fixture.sourcePath) ? {host: 'full-sdl'} : {}),
            ...(controlledAppFiles.has(fixture.sourcePath) ? {host: 'controlled-direct-c'} : {}),
            ...(fixture.sourcePath === mouseApp ? {host: 'direct-sdl-mouse'} : {}),
            ...(fixture.sourcePath === keyboardApp ? {host: 'direct-sdl-keyboard'} : {}),
            ...(fixture.sourcePath === lineInputApp ? {host: 'direct-sdl-line-input'} : {}),
            ...(fixture.sourcePath === soundApp ? {host: 'direct-sdl-audio'} : {}),
            preparation: {}, references: {}, compiler: {}};
        report.fixtures.push(entry);
        try {
            const prepared = prepareSource(fixture.source, {filename: fixture.filename});
            entry.preparation = {status: 'prepared', preparedRecords: prepared.lines.length,
                numberedSourceSha256: digest(prepared.numberedSource), sourceMap: prepared.sourceMap};
            if (!options.staticOnly) {
                for (const backend of ['native', 'binary64']) {
                    try { entry.references[backend] = await referenceRun(fixture, backend, options); }
                    catch (error) {
                        entry.references[backend] = {status: 'failed', message: error.message};
                        report.failures.push({id: fixture.id, stage: `${backend}-reference`, message: error.message});
                    }
                }
            }
            for (const profile of compilerProfiles) {
                try {
                    const generated = compileFixture(fixture, profile);
                    const record = {status: generated.status, target: profile.target, numericProfile: profile.numericProfile};
                    entry.compiler[profile.id] = record;
                    if (generated.status === 'expected-refusal') record.diagnostics = generated.diagnostics;
                    else {
                        record.generatedC = {bytes: Buffer.byteLength(generated.c), sha256: digest(generated.c)};
                        assert.deepEqual(generated.sourceMap, prepared.sourceMap, `${fixture.id}: compiler source map differs`);
                        if (!options.staticOnly && profile.target === 'native') {
                            if (entry.references[profile.id].status === 'failed') record.execution = {status: 'blocked-by-reference-failure'};
                            else record.execution = await compiledRun(fixture, profile, generated, entry.references[profile.id], options, String(index).padStart(3, '0'));
                        }
                    }
                } catch (error) {
                    entry.compiler[profile.id] = {status: 'failed', message: error.message};
                    report.failures.push({id: fixture.id, stage: `${profile.id}-compiler`, message: error.message});
                }
            }
        } catch (error) {
            entry.preparation = {status: 'failed', message: error.message};
            report.failures.push({id: fixture.id, stage: 'preparation', message: error.message});
        }
        await saveReport(report, options.output);
        options.onProgress?.({completed: index + 1, total: fixtures.length, id: fixture.id, failures: report.failures.length});
    }
    const records = report.fixtures.flatMap(fixture => Object.values(fixture.compiler));
    const references = report.fixtures.flatMap(fixture => Object.values(fixture.references));
    report.totals = {
        prepared: report.fixtures.filter(fixture => fixture.preparation.status === 'prepared').length,
        emitted: records.filter(record => record.status === 'emitted').length,
        expectedRefusals: records.filter(record => record.status === 'expected-refusal').length,
        interpreterExecutions: references.filter(reference => ['completed', 'error'].includes(reference.status)).length,
        unavailableNativePinReferences: references.filter(reference => reference.status === 'unavailable-host-feature').length,
        compiledExecutions: records.filter(record => record.execution?.status === 'executed').length,
        exactComparisons: records.filter(record => record.execution?.comparison?.startsWith('exact-')).length,
        failures: report.failures.length
    };
    report.status = report.failures.length ? 'failed' : 'passed';
    report.finishedAt = new Date().toISOString();
    await saveReport(report, options.output);
    return report;
}

async function main() {
    const options = {};
    for (let i = 2; i < process.argv.length; i++) {
        const argument = process.argv[i];
        if (argument === '--static') options.staticOnly = true;
        else {
            const key = {'--output': 'output', '--work-dir': 'workDir', '--native-executable': 'nativeExecutable',
                '--wasm-module': 'wasmModule', '--cc': 'cc'}[argument];
            if (!key || !process.argv[i + 1]) throw new Error(`Unknown or incomplete argument: ${argument}`);
            options[key] = key === 'cc' ? process.argv[++i] : path.resolve(process.argv[++i]);
        }
    }
    options.onProgress = value => {
        if (value.failures || value.completed % 10 === 0 || value.completed === value.total)
            console.log(`${value.completed}/${value.total} programs; ${value.failures} failures; ${value.id}`);
    };
    const report = await auditCorpus(options);
    console.log(JSON.stringify({status: report.status, census: report.census, totals: report.totals, failures: report.failures}, null, 2));
    if (report.status !== 'passed') process.exitCode = 1;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main().catch(error => { console.error(error); process.exitCode = 1; });
}
