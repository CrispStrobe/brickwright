#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Classify an explicitly selected external Git corpus without importing its
// source into this package or confusing C emission with firmware execution.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash, randomUUID} from 'node:crypto';
import {lstat, mkdir, readFile, realpath, rename, rm, stat, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {SourceError, prepareSource} from '../src/source.mjs';
import {isTokenizedBbc, sourceFromFileBytes} from '../src/file-source.mjs';
import {createNativeSession} from '../src/native-session.mjs';
import {createWasmSession} from '../src/wasm-session.mjs';

const compilerRoot = fileURLToPath(new URL('..', import.meta.url));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const byteRecord = bytes => ({bytes: bytes.length, sha256: hash(bytes), base64: Buffer.from(bytes).toString('base64')});
const textControls = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;
export const externalCompilerProfiles = Object.freeze([
    {id: 'native', target: 'native', numericProfile: 'native-bbcsdl'},
    {id: 'binary64', target: 'native', numericProfile: 'binary64'},
    {id: 'pico', target: 'pico', numericProfile: 'binary64'},
    {id: 'arduino-uno', target: 'arduino-uno', numericProfile: 'binary64'}
].map(Object.freeze));

// Optional target-specific acceptance census. These records deliberately stop
// at C emission: host GCC cannot qualify the WASM graphics ABI or its imports.
export const externalWasmCompilerProfiles = Object.freeze([
    {id: 'wasm32-wasi', target: 'wasm32-wasi', numericProfile: 'binary64'},
    {id: 'wasm32-brickwright', target: 'wasm32-brickwright', numericProfile: 'binary64'}
].map(Object.freeze));

/** Acorn/RISC OS framing only. Tokens are neither interpreted nor translated. */
export function isAcornTokenizedBbc(bytes) {
    if (!(bytes instanceof Uint8Array)) return false;
    let offset = 0, lines = 0;
    while (offset < bytes.length) {
        if (bytes[offset] !== 13) return false;
        if (bytes[offset + 1] === 255) return lines > 0 && offset + 2 === bytes.length;
        if (offset + 4 > bytes.length) return false;
        const length = bytes[offset + 3];
        if (length < 4 || offset + length > bytes.length) return false;
        offset += length;
        lines++;
    }
    return false; // Acorn files require their CR FF terminator.
}

export function classifyCorpusBytes(bytes) {
    const routed = sourceFromFileBytes(bytes);
    let utf8;
    try { utf8 = new TextDecoder('utf-8', {fatal: true, ignoreBOM: true}).decode(bytes); } catch {}
    // The public file route gives valid text precedence even when a CR-only
    // numbered file also happens to satisfy Russell record framing.
    if (typeof routed === 'string' && utf8 !== undefined && !textControls.test(utf8))
        return {format: 'utf8-text', source: routed};
    if (isTokenizedBbc(bytes)) return {format: 'russell-tokenized', exclusion: 'compiler-requires-text'};
    if (isAcornTokenizedBbc(bytes)) return {format: 'acorn-tokenized', exclusion: 'compiler-requires-text'};
    if (utf8 !== undefined) return {format: 'utf8-text', source: routed};
    return {format: 'invalid-utf8', exclusion: 'unsupported-source-encoding'};
}

function checkedPath(value, tracked, label) {
    if (typeof value !== 'string' || !value || value.includes('\\') || value.includes('\0') ||
        path.posix.isAbsolute(value) || value.split('/').some(part => !part || part === '.' || part === '..'))
        throw new TypeError(`${label} must be a repository-relative POSIX file path`);
    if (!tracked.has(value)) throw new TypeError(`${label} is not a tracked file: ${value}`);
    return value;
}

export function validateExternalManifest(manifest, trackedFiles) {
    const tracked = new Set(trackedFiles);
    if (!manifest || Array.isArray(manifest) || typeof manifest !== 'object' || manifest.schemaVersion !== 1)
        throw new TypeError('External corpus manifest requires schemaVersion: 1');
    if (Object.keys(manifest).some(key => !['schemaVersion', 'additionalPaths', 'execution'].includes(key)))
        throw new TypeError('Unknown external corpus manifest field');
    const additionalPaths = manifest.additionalPaths ?? [], execution = manifest.execution ?? [];
    if (!Array.isArray(additionalPaths) || !Array.isArray(execution))
        throw new TypeError('Manifest additionalPaths and execution must be arrays');
    const additional = additionalPaths.map(value => checkedPath(value, tracked, 'additionalPaths entry'));
    if (new Set(additional).size !== additional.length) throw new TypeError('Duplicate additionalPaths entry');
    const candidates = [...new Set([...trackedFiles.filter(name => /\.(?:bas|bbc)$/i.test(name)), ...additional])].sort();
    const seen = new Set();
    const runs = execution.map(entry => {
        if (!entry || typeof entry !== 'object' || Array.isArray(entry) ||
            Object.keys(entry).some(key => !['path', 'input', 'expectedText'].includes(key)))
            throw new TypeError('Execution entries accept path, input and expectedText only');
        const filename = checkedPath(entry.path, tracked, 'execution path');
        if (!candidates.includes(filename)) throw new TypeError(`Execution path is not a selected candidate: ${filename}`);
        if (seen.has(filename)) throw new TypeError(`Duplicate execution path: ${filename}`);
        seen.add(filename);
        for (const key of ['input', 'expectedText']) if (entry[key] !== undefined &&
            (typeof entry[key] !== 'string' || /[^\u0000-\u00ff]/.test(entry[key])))
            throw new TypeError(`Execution ${key} must be a Latin-1 string`);
        if ((entry.input?.length ?? 0) > 1024 * 1024) throw new TypeError('Execution input exceeds 1 MiB');
        return {...entry};
    });
    return {schemaVersion: 1, additionalPaths: additional, execution: runs, candidates};
}

class ProcessFailure extends Error {
    constructor(code, message, details = {}) { super(message); this.name = 'ProcessFailure'; this.code = code; Object.assign(this, details); }
}

// Deadlines and byte limits apply to successful and failing child processes.
// On Unix kill the tool's process group, including compiler subprocesses.
export async function runBounded(executable, args, {cwd, input = '', timeoutMs = 10000, maxOutputBytes = 1 << 20} = {}) {
    return new Promise((resolve, reject) => {
        const command = {executable, args: [...args]};
        let child, timer, failure, used = 0;
        const stdout = [], stderr = [];
        const kill = () => {
            try { process.platform === 'win32' ? child.kill('SIGKILL') : process.kill(-child.pid, 'SIGKILL'); }
            catch { try { child.kill('SIGKILL'); } catch {} }
        };
        try { child = spawn(executable, args, {cwd, shell: false, detached: process.platform !== 'win32', stdio: ['pipe', 'pipe', 'pipe']}); }
        catch (error) { reject(new ProcessFailure('process-start', error.message, {command})); return; }
        timer = setTimeout(() => { failure ??= {code: 'process-timeout', message: `Process exceeded ${timeoutMs} ms`}; kill(); }, timeoutMs);
        const collect = chunks => chunk => {
            const remaining = Math.max(0, maxOutputBytes - used);
            if (remaining) chunks.push(chunk.subarray(0, remaining));
            used += chunk.length;
            if (used > maxOutputBytes) { failure ??= {code: 'process-output-limit', message: `Process output exceeded ${maxOutputBytes} bytes`}; kill(); }
        };
        child.stdout.on('data', collect(stdout)); child.stderr.on('data', collect(stderr));
        child.on('error', error => { failure ??= {code: 'process-start', message: error.message}; });
        child.stdin.on('error', error => { if (error.code !== 'EPIPE') { failure ??= {code: 'process-input', message: error.message}; kill(); } });
        child.once('close', (exitCode, signal) => {
            clearTimeout(timer);
            const result = {command, exitCode, signal, stdout: Buffer.concat(stdout), stderr: Buffer.concat(stderr)};
            if (failure) reject(new ProcessFailure(failure.code, failure.message, result));
            else resolve(result);
        });
        child.stdin.end(Buffer.from(input, 'latin1'));
    });
}

async function git(directory, args) {
    const result = await runBounded('git', ['-C', directory, ...args], {maxOutputBytes: 16 << 20});
    if (result.exitCode !== 0) throw new Error(`git ${args[0]} failed: ${result.stderr.toString('utf8').trim()}`);
    return result.stdout.toString('utf8');
}

async function repositoryIdentity(directory) {
    const actual = await realpath(directory);
    const toplevel = await realpath((await git(actual, ['rev-parse', '--show-toplevel'])).trim());
    if (actual !== toplevel) throw new Error(`A complete repository root is required: ${directory}`);
    return {root: actual, commit: (await git(actual, ['rev-parse', 'HEAD'])).trim(),
        tree: (await git(actual, ['rev-parse', 'HEAD^{tree}'])).trim(),
        trackedChanges: (await git(actual, ['status', '--porcelain=v1', '-z', '--untracked-files=no'])).split('\0').filter(Boolean)};
}

async function readTracked(root, filename) {
    const full = path.join(root, filename), resolved = await realpath(full);
    const relative = path.relative(root, resolved);
    if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative) || !(await lstat(full)).isFile())
        throw new Error(`Tracked source must be a regular file inside the corpus: ${filename}`);
    return readFile(full);
}

function diagnostic(error) {
    return {code: error.code, message: error.message, line: error.line ?? null,
        column: error.column ?? null, basicLine: error.basicLine ?? null};
}

function failureRecord(error) {
    return {code: error.code ?? 'audit-failure', message: error.message,
        ...(error.command ? {command: error.command} : {}),
        ...(error.stdout ? {stdout: byteRecord(error.stdout)} : {}),
        ...(error.stderr ? {stderr: byteRecord(error.stderr)} : {})};
}

async function atomicWrite(filename, contents) {
    await mkdir(path.dirname(filename), {recursive: true});
    const temporary = `${filename}.${randomUUID()}.tmp`;
    let created = false;
    try {
        await writeFile(temporary, contents, {flag: 'wx'});
        created = true;
        await rename(temporary, filename);
    } finally { if (created) await rm(temporary, {force: true}); }
}

const saveReport = (report, filename) => atomicWrite(filename, JSON.stringify(report, null, 2) + '\n');

// Resolve directory aliases even for destinations that do not exist yet.
async function canonicalPath(filename) {
    try { return await realpath(filename); }
    catch (error) {
        if (error.code !== 'ENOENT') throw error;
        const parent = path.dirname(filename);
        if (parent === filename) return filename;
        return path.join(await canonicalPath(parent), path.basename(filename));
    }
}

async function fileIdentity(filename) {
    const canonical = await canonicalPath(filename);
    try { const info = await stat(filename); return {canonical, inode: `${info.dev}:${info.ino}`}; }
    catch (error) { if (error.code !== 'ENOENT') throw error; return {canonical}; }
}

function within(directory, filename) {
    const relative = path.relative(directory, filename);
    return !relative || (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}

async function protectAuditInputs(options, filenames) {
    options.workDir = await canonicalPath(options.workDir);
    options.output = path.join(await canonicalPath(path.dirname(options.output)), path.basename(options.output));
    const inputs = await Promise.all([...new Set(filenames)].map(fileIdentity));
    const protectedPaths = new Set(inputs.map(input => input.canonical));
    const protectedInodes = new Set(inputs.map(input => input.inode).filter(Boolean));
    if (inputs.some(input => within(options.workDir, input.canonical)))
        throw new TypeError('Audit work directory overlaps protected repository or manifest inputs');
    return async destinations => {
        const seenPaths = new Set(), seenInodes = new Set();
        for (const destination of destinations) {
            const identity = await fileIdentity(destination);
            if (protectedPaths.has(identity.canonical) || (identity.inode && protectedInodes.has(identity.inode)))
                throw new TypeError(`Audit output must not replace or alias a protected input: ${destination}`);
            if (seenPaths.has(identity.canonical) || (identity.inode && seenInodes.has(identity.inode)))
                throw new TypeError(`Audit output paths overlap or alias each other: ${destination}`);
            seenPaths.add(identity.canonical);
            if (identity.inode) seenInodes.add(identity.inode);
        }
    };
}

/** Exact raw bytes and process exits, with an optional independently anchored result. */
export function compareExternalExecution(reference, compiled, expectedText) {
    assert.equal(reference.status, 'completed', `Reference did not complete: ${JSON.stringify(reference.error ?? reference.status)}`);
    assert.ok(Number.isInteger(reference.exitCode), 'Reference must report an integer exit code');
    assert.equal(compiled.signal, null, 'Compiled executable was terminated by a signal');
    assert.equal(compiled.exitCode, reference.exitCode, 'Compiled exit code differs');
    assert.deepEqual(compiled.stderr, Buffer.alloc(0), 'Compiled program wrote an unexpected runtime diagnostic');
    const expected = Buffer.from(reference.output);
    assert.deepEqual(compiled.stdout, expected, 'Compiled stdout bytes differ from the reference');
    if (expectedText !== undefined) assert.deepEqual(expected, Buffer.from(expectedText, 'latin1'), 'Reference differs from expectedText');
    return {status: 'passed', comparison: 'exact-output-and-exit', exitCode: compiled.exitCode, output: byteRecord(compiled.stdout)};
}

async function referenceRun(source, filename, profile, entry, options) {
    const common = {timeoutMs: options.timeoutMs, maxOutputBytes: options.maxOutputBytes};
    const session = profile.id === 'native'
        ? createNativeSession({...common, executable: options.nativeExecutable})
        : createWasmSession({...common, moduleURL: pathToFileURL(options.wasmModule)});
    try { return await session.run(source, {filename, input: entry.input ?? ''}); }
    finally { await session.dispose(); }
}

export async function auditExternalCorpus(options = {}) {
    if (typeof options.root !== 'string' || !options.root) throw new TypeError('--root must identify an external Git checkout');
    options = {buildNative: false, includeWasm: false, cc: process.env.CRISP_BASIC_C99_CC || 'gcc', timeoutMs: 5000,
        buildTimeoutMs: 30000, maxOutputBytes: 1 << 20, ...options};
    options.root = path.resolve(options.root);
    options.output = path.resolve(options.output ?? path.join(options.root, '.build/crispbasic-external-audit.json'));
    options.workDir = path.resolve(options.workDir ?? path.join(options.root, '.build/crispbasic-external-audit'));
    const report = {schemaVersion: 1, status: 'running', startedAt: new Date().toISOString(),
        mode: options.buildNative ? 'classification-and-native-builds' : 'classification-and-C-emission',
        tools: {node: process.version, platform: process.platform, architecture: process.arch},
        limits: [
            'Preparation validates source loading and mapping, not BASIC parsing.',
            'Source refusals and binary exclusions are classifications, not successful compilation.',
            'Non-native profiles cover C emission only; no target artifact build, simulator, graphics host or physical execution is performed.',
            'Only manifest execution entries are run. All other accepted native programs are build-only when builds are enabled.',
            'Execution is for curated trusted inputs; process limits do not provide a security sandbox.',
            'Reports and generated C can contain private corpus data. Retain them with that corpus.'
        ], census: {}, fixtures: [], failures: []};
    let reportPathVerified = false;
    const fail = (filename, stage, error) => report.failures.push({...(filename ? {path: filename} : {}), stage, ...failureRecord(error)});
    try {
        if (typeof options.includeWasm !== 'boolean') throw new TypeError('includeWasm must be a boolean');
        const profiles = options.includeWasm ? [...externalCompilerProfiles, ...externalWasmCompilerProfiles] : externalCompilerProfiles;
        for (const key of ['timeoutMs', 'buildTimeoutMs', 'maxOutputBytes'])
            if (!Number.isSafeInteger(options[key]) || options[key] < 1 || options[key] > 0x7fffffff) throw new TypeError(`${key} must be a positive bounded integer`);
        report.corpus = await repositoryIdentity(options.root);
        options.root = report.corpus.root;
        report.compiler = await repositoryIdentity(compilerRoot);
        const tracked = [...new Set((await git(options.root, ['ls-files', '-z'])).split('\0').filter(Boolean))].sort();
        const allCompilerFiles = (await git(compilerRoot, ['ls-files', '-z'])).split('\0').filter(Boolean);
        const protectedInputs = [...tracked.map(name => path.join(options.root, name)),
            ...allCompilerFiles.map(name => path.join(compilerRoot, name)), fileURLToPath(import.meta.url),
            ...(options.manifest ? [path.resolve(options.manifest)] : []),
            ...(options.nativeExecutable ? [path.resolve(options.nativeExecutable)] : []),
            ...(options.wasmModule ? [path.resolve(options.wasmModule), path.join(path.dirname(path.resolve(options.wasmModule)), 'crispbasic.wasm')] : [])];
        const checkWrites = await protectAuditInputs(options, protectedInputs);
        await checkWrites([options.output]);
        reportPathVerified = true;
        const compilerFiles = allCompilerFiles.filter(name => name.startsWith('src/'));
        report.compiler.sources = Object.fromEntries(await Promise.all(compilerFiles.map(async name => [name, hash(await readTracked(compilerRoot, name))])));
        report.compiler.auditScriptSha256 = hash(await readFile(fileURLToPath(import.meta.url)));
        let manifest = {schemaVersion: 1};
        if (options.manifest) {
            const bytes = await readFile(path.resolve(options.manifest));
            manifest = JSON.parse(bytes.toString('utf8'));
            report.manifest = {path: path.resolve(options.manifest), sha256: hash(bytes), bytes: bytes.length};
        }
        const selected = validateExternalManifest(manifest, tracked);
        // Check every possible generated-C/executable path before the first
        // write. Existing symlinks and hardlinks must not alias any input.
        const writes = [options.output];
        if (options.buildNative) for (const [index] of selected.candidates.entries()) {
            for (const profile of profiles.filter(profile => profile.target === 'native')) {
                const stem = path.join(options.workDir, `${String(index).padStart(5, '0')}-${profile.id}`);
                writes.push(`${stem}.c`, stem + (process.platform === 'win32' ? '.exe' : ''));
            }
        }
        reportPathVerified = false;
        await checkWrites(writes);
        reportPathVerified = true;
        const execution = new Map(selected.execution.map(entry => [entry.path, entry]));
        report.census = {trackedFiles: tracked.length, defaultCandidates: tracked.filter(name => /\.(?:bas|bbc)$/i.test(name)).length,
            additionalPaths: selected.additionalPaths.length, candidates: selected.candidates.length,
            requiredExecutions: execution.size, profiles: profiles.map(profile => profile.id)};
        if (!selected.candidates.length) throw new Error('The external corpus candidate census must not be empty');
        if (execution.size) {
            report.mode = 'classification-native-builds-and-curated-execution';
            if (!options.buildNative || !options.nativeExecutable || !options.wasmModule)
                throw new Error('Manifest execution requires --build-native, --native-executable and --wasm-module');
            options.nativeExecutable = path.resolve(options.nativeExecutable); options.wasmModule = path.resolve(options.wasmModule);
            for (const [name, filename] of [['nativeInterpreter', options.nativeExecutable], ['wasmModule', options.wasmModule],
                ['wasmInterpreter', path.join(path.dirname(options.wasmModule), 'crispbasic.wasm')]]) {
                const bytes = await readFile(filename);
                report.tools[name] = {path: filename, sha256: hash(bytes), bytes: bytes.length};
            }
        }
        if (options.buildNative) {
            options.cc = /[\\/]/.test(options.cc) ? path.resolve(options.cc) : options.cc;
            const version = await runBounded(options.cc, ['--version'], {timeoutMs: options.buildTimeoutMs});
            if (version.exitCode !== 0) throw new Error('C compiler --version failed');
            report.tools.cCompiler = {command: options.cc, version: version.stdout.toString('utf8').trim()};
        }
        await mkdir(options.workDir, {recursive: true});
        await saveReport(report, options.output);
        for (const [index, filename] of selected.candidates.entries()) {
            const record = {path: filename, preparation: {}, compiler: {}};
            report.fixtures.push(record);
            try {
                const bytes = await readTracked(options.root, filename);
                record.source = {sha256: hash(bytes), bytes: bytes.length};
                const classification = classifyCorpusBytes(bytes);
                record.format = classification.format;
                if (classification.exclusion) {
                    record.preparation = {status: 'excluded', reason: classification.exclusion};
                    for (const profile of profiles) record.compiler[profile.id] = {target: profile.target,
                        numericProfile: profile.numericProfile, status: 'excluded', reason: classification.exclusion};
                    if (execution.has(filename)) throw new Error('Required execution candidate is not plain-text source');
                } else {
                    try {
                        const prepared = prepareSource(classification.source, {filename});
                        record.preparation = {status: 'prepared', records: prepared.lines.length, numberedSourceSha256: hash(prepared.numberedSource)};
                    } catch (error) {
                        if (!(error instanceof SourceError)) throw error;
                        record.preparation = {status: 'refused', diagnostic: diagnostic(error)};
                    }
                    for (const profile of profiles) {
                        const result = {target: profile.target, numericProfile: profile.numericProfile};
                        record.compiler[profile.id] = result;
                        let generated;
                        try { generated = compileSource(classification.source, {...profile, filename}); }
                        catch (error) {
                            if (error instanceof CompileError || error instanceof SourceError) {
                                Object.assign(result, {status: 'refused', diagnostic: diagnostic(error)});
                                if (execution.has(filename) && profile.target === 'native') fail(filename, `${profile.id}-required-compilation`, error);
                            } else { Object.assign(result, {status: 'failed', error: failureRecord(error)}); fail(filename, `${profile.id}-compiler`, error); }
                            continue;
                        }
                        Object.assign(result, {status: 'emitted', generatedC: {bytes: Buffer.byteLength(generated.c), sha256: hash(generated.c)},
                            validation: {status: 'emit-only', firmware: 'not-built', execution: 'not-run'}});
                        if (!options.buildNative || profile.target !== 'native') continue;
                        try {
                            const stem = path.join(options.workDir, `${String(index).padStart(5, '0')}-${profile.id}`);
                            const cFile = `${stem}.c`, binary = stem + (process.platform === 'win32' ? '.exe' : '');
                            await atomicWrite(cFile, generated.c);
                            // Remove an earlier executable before compiling; stale output can never qualify a new input.
                            await rm(binary, {force: true});
                            const built = await runBounded(options.cc, ['-std=c99', '-O2', cFile, '-lm', '-o', binary],
                                {timeoutMs: options.buildTimeoutMs, maxOutputBytes: options.maxOutputBytes});
                            result.build = {status: built.exitCode === 0 && built.signal === null ? 'tool-exited' : 'failed',
                                command: built.command, exitCode: built.exitCode, signal: built.signal,
                                stdout: byteRecord(built.stdout), stderr: byteRecord(built.stderr)};
                            assert.equal(built.exitCode, 0, 'Generated C failed to compile'); assert.equal(built.signal, null);
                            const executable = await readFile(binary);
                            result.build.executable = {path: binary, bytes: executable.length, sha256: hash(executable)};
                            result.build.status = 'built';
                            result.validation = {status: 'build-only', execution: 'not-run'};
                            if (execution.has(filename)) {
                                const entry = execution.get(filename);
                                const reference = await referenceRun(classification.source, filename, profile, entry, options);
                                result.reference = {status: reference.status, exitCode: reference.exitCode, output: byteRecord(Buffer.from(reference.output)),
                                    ...(reference.error ? {error: reference.error} : {})};
                                assert.equal(reference.status, 'completed', `Required reference failed: ${JSON.stringify(reference.error ?? reference.status)}`);
                                const compiled = await runBounded(binary, [], {cwd: options.workDir, input: entry.input ?? '',
                                    timeoutMs: options.timeoutMs, maxOutputBytes: options.maxOutputBytes});
                                result.execution = {status: 'observed', exitCode: compiled.exitCode, signal: compiled.signal,
                                    output: byteRecord(compiled.stdout), stderr: byteRecord(compiled.stderr)};
                                result.validation = compareExternalExecution(reference, compiled, entry.expectedText);
                                result.execution.status = 'passed';
                            }
                        } catch (error) { result.validation = {status: 'failed', error: failureRecord(error)}; fail(filename, `${profile.id}-build-or-execution`, error); }
                    }
                }
            } catch (error) { record.error = failureRecord(error); fail(filename, 'source', error); }
            await saveReport(report, options.output);
            options.onProgress?.({completed: index + 1, total: selected.candidates.length, failures: report.failures.length, path: filename});
        }
    } catch (error) { fail(null, 'prerequisites', error); }
    const results = report.fixtures.flatMap(fixture => Object.values(fixture.compiler));
    report.totals = {programs: report.fixtures.length,
        formats: Object.fromEntries([...new Set(report.fixtures.map(fixture => fixture.format).filter(Boolean))].sort()
            .map(format => [format, report.fixtures.filter(fixture => fixture.format === format).length])),
        prepared: report.fixtures.filter(fixture => fixture.preparation.status === 'prepared').length,
        emitted: results.filter(result => result.status === 'emitted').length,
        refused: results.filter(result => result.status === 'refused').length,
        excluded: results.filter(result => result.status === 'excluded').length,
        nativeBuilds: results.filter(result => result.build?.status === 'built').length,
        exactComparisons: results.filter(result => result.validation?.status === 'passed').length,
        failures: report.failures.length};
    report.status = report.failures.length ? 'failed' : 'passed';
    report.finishedAt = new Date().toISOString();
    if (reportPathVerified) await saveReport(report, options.output);
    else report.receipt = {status: 'not-written', reason: 'Repository/output path validation failed; no source file was replaced'};
    return report;
}

export async function main(argv = process.argv.slice(2)) {
    const options = {};
    for (let i = 0; i < argv.length; i++) {
        const argument = argv[i];
        if (argument === '--help') {
            console.log('Usage: node scripts/audit-external-corpus.mjs --root CHECKOUT [--manifest FILE] [--build-native] [--cc GCC]\n' +
                '  [--native-executable FILE --wasm-module FILE] [--include-wasm] [--output FILE] [--work-dir DIR]\n' +
                '  [--timeout-ms N] [--build-timeout-ms N] [--max-output-bytes N]');
            return;
        }
        if (argument === '--build-native') { options.buildNative = true; continue; }
        if (argument === '--include-wasm') { options.includeWasm = true; continue; }
        const key = {'--root': 'root', '--manifest': 'manifest', '--cc': 'cc', '--native-executable': 'nativeExecutable',
            '--wasm-module': 'wasmModule', '--output': 'output', '--work-dir': 'workDir', '--timeout-ms': 'timeoutMs',
            '--build-timeout-ms': 'buildTimeoutMs', '--max-output-bytes': 'maxOutputBytes'}[argument];
        if (!key || argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw new TypeError(`Unknown or incomplete argument: ${argument}`);
        options[key] = ['timeoutMs', 'buildTimeoutMs', 'maxOutputBytes'].includes(key) ? Number(argv[++i]) : argv[++i];
    }
    options.onProgress = value => {
        if (value.completed % 25 === 0 || value.completed === value.total)
            console.log(`${value.completed}/${value.total} external candidates; ${value.failures} failures`);
    };
    const report = await auditExternalCorpus(options);
    console.log(JSON.stringify({status: report.status, mode: report.mode, census: report.census, totals: report.totals,
        ...(report.receipt ? {receipt: report.receipt} : {}), ...(report.failures.length ? {failures: report.failures} : {})}, null, 2));
    if (report.status !== 'passed') process.exitCode = 1;
    return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
    main().catch(error => { console.error(error.message); process.exitCode = 1; });
