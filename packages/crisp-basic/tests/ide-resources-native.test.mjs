// SPDX-License-Identifier: BSD-3-Clause
// Real unchanged SDLIDE startup/clean-quit from a relocated resource stage.
// This Linux gate uses XDG_DATA_HOME for both @usr$ and @tmp$. The pinned
// macOS/Windows SDL providers use OS profile APIs without this override;
// their isolated installed-IDE execution remains a separate qualification.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {lstat, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {stageIDEResources} from '../src/ide-resources.mjs';
import {prepareSource} from '../src/source.mjs';
import {hostSDLTarget, sdlNativeTarget} from '../scripts/sdl-native-targets.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = sdlNativeTarget(process.env.CRISP_BASIC_TEST_NATIVE_TARGET || hostSDLTarget());
const pack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native', target.name, 'runtime'));
const upstream = resolve(process.env.CRISP_BASIC_UPSTREAM || join(root, '.build/BBCSDL'));
const runner = process.env.CRISP_BASIC_TEST_NATIVE_RUNNER ? JSON.parse(process.env.CRISP_BASIC_TEST_NATIVE_RUNNER) : undefined;
if (runner) assert.ok(typeof runner.executable === 'string' && runner.executable &&
    (runner.args === undefined || (Array.isArray(runner.args) && runner.args.every(arg => typeof arg === 'string'))),
    'CRISP_BASIC_TEST_NATIVE_RUNNER must supply executable and optional string args');
const digest = value => createHash('sha256').update(value).digest('hex');
const supported = target.platform === 'linux';
const exclusion = 'Isolated SDLIDE user/temp paths are qualified here only through Linux XDG_DATA_HOME; ' +
    'macOS Foundation and Windows shell profile isolation remain separate work';

function gitIdentity(argument) {
    const result = spawnSync('git', ['-C', root, 'rev-parse', argument], {encoding: 'utf8'});
    assert.ifError(result.error); assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
}
function contained(parent, child) {
    const value = relative(parent, child);
    return value === '' || (value !== '..' && !value.startsWith('..' + sep) && !isAbsolute(value));
}
async function nonexistent(path) { await assert.rejects(lstat(path), {code: 'ENOENT'}); }

test('Linux SDLIDE resources survive relocation and unchanged editor startup/automatic clean quit',
    {timeout: 120000, skip: supported ? false : exclusion}, async t => {
        assert.ok(existsSync(join(pack, 'runtime.json')) && existsSync(join(pack, target.runtime)),
            'Build the full native SDL runtime or set CRISP_BASIC_SDL_RUNTIME_PACK: ' + pack);
        assert.ok(existsSync(upstream), 'Acquire pinned BBCSDL or set CRISP_BASIC_UPSTREAM: ' + upstream);
        const directory = await realpath(await mkdtemp(join(tmpdir(), 'crisp-ide-native-')));
        t.after(() => rm(directory, {recursive: true, force: true}));
        const outputDirectory = join(root, '.build/ide-stage-qualification');
        await mkdir(outputDirectory, {recursive: true});
        const receiptPath = join(outputDirectory, target.name + '.json');
        const record = {schemaVersion: 1, suite: 'sdlide-resource-stage-native', target: target.name,
            startedAt: new Date().toISOString(), status: 'running', source: {
                head: gitIdentity('HEAD'), tree: gitIdentity('HEAD^{tree}'),
                inputs: await Promise.all(['tests/ide-resources-native.test.mjs', 'src/ide-resources.mjs',
                    'ide/resources.lock.json'].map(async path => {
                    const bytes = await readFile(join(root, path));
                    return {path, bytes: bytes.length, sha256: digest(bytes)};
                }))
            }, runner: runner ?? null,
            scope: 'Pinned unmodified SDLIDE startup then original -a clean quit after resource relocation; ' +
                'no editing, file-menu, run/return, debugger, add-in or installed-release claim',
            executions: []};
        try {
            const originalReceipt = await readFile(join(pack, 'runtime.json'));
            record.runtimeProvider = {path: pack, receiptSha256: digest(originalReceipt),
                receipt: JSON.parse(originalReceipt)};
            const staged = await stageIDEResources({upstream, runtimePack: pack, output: join(directory, 'stage')});
            const relocated = join(directory, 'relocated IDE stage');
            await rename(staged.path, relocated);
            await nonexistent(staged.path);
            const stagedReceiptBytes = await readFile(join(relocated, 'runtime.json'));
            const stagedReceipt = JSON.parse(stagedReceiptBytes);
            assert.equal(stagedReceipt.target, target.name);
            assert.equal(staged.receiptSha256, digest(stagedReceiptBytes));
            const verifyFiles = async () => {
                for (const file of stagedReceipt.files) {
                    const bytes = await readFile(join(relocated, file.path));
                    assert.equal(bytes.length, file.bytes, file.path + ' byte length');
                    assert.equal(digest(bytes), file.sha256, file.path + ' SHA-256');
                }
                const launcher = await readFile(join(relocated, stagedReceipt.launcher.path));
                assert.equal(digest(launcher), stagedReceipt.launcher.sha256);
                assert.deepEqual(await readFile(join(relocated, 'runtime.json')), stagedReceiptBytes);
            };
            await verifyFiles();
            record.stage = {target: staged.target, manifestSha256: staged.manifestSha256,
                receiptSha256: staged.receiptSha256, relocatedPath: relocated,
                resourceFiles: staged.resourceFiles, verifiedRuntimeFiles: stagedReceipt.files.length,
                launcherSha256: stagedReceipt.launcher.sha256,
                entryPoint: stagedReceipt.ideResources.entryPoint};
            const caller = join(directory, 'caller with spaces'), preferences = join(directory, 'isolated preferences');
            await mkdir(caller); await mkdir(preferences);
            const environment = {...process.env,
                SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'offscreen',
                SDL_RENDER_DRIVER: process.env.SDL_RENDER_DRIVER || 'software',
                SDL_AUDIODRIVER: process.env.SDL_AUDIODRIVER || 'dummy',
                XDG_DATA_HOME: preferences, LD_LIBRARY_PATH: relocated,
                CRISP_BASIC_VDU_STDOUT: '1', CRISP_BASIC_BATCH: '1', CRISP_BASIC_CWD: caller};
            // Preserve the actual binary loader for SDLIDE.bbc; inherited
            // source overrides and preload instrumentation must not supply it.
            for (const name of ['CRISP_BASIC_SOURCE', 'CRISP_BASIC_PROGRAM_PATH', 'LD_PRELOAD']) delete environment[name];
            const executable = join(relocated, target.runtime);
            const execute = (name, filename, args = [], extra = {}) => {
                const argv = runner ? [...(runner.args || []), executable, filename, ...args] : [filename, ...args];
                const result = spawnSync(runner?.executable || executable, argv,
                    {cwd: caller, env: {...environment, ...extra}, timeout: 45000, maxBuffer: 4 << 20});
                const stdout = result.stdout ?? Buffer.alloc(0), stderr = result.stderr ?? Buffer.alloc(0);
                record.executions.push({name, filename, arguments: args, status: result.status, signal: result.signal,
                    error: result.error?.message ?? null,
                    stdout: {encoding: 'base64', data: stdout.toString('base64'), bytes: stdout.length, sha256: digest(stdout)},
                    stderr: {encoding: 'base64', data: stderr.toString('base64'), bytes: stderr.length, sha256: digest(stderr)}});
                const diagnostic = JSON.stringify({status: result.status, signal: result.signal,
                    stdout: stdout.toString('latin1'), stderr: stderr.toString('utf8')});
                assert.ifError(result.error); assert.equal(result.signal, null, diagnostic);
                assert.equal(result.status, 0, diagnostic); assert.equal(stderr.length, 0, diagnostic);
                return stdout;
            };
            // Confirm the real runtime resolves BOTH mutable locations inside
            // our fixture before it is allowed to read any editor preferences.
            const probe = join(directory, 'isolated-path-probe.bas');
            await writeFile(probe, prepareSource('PRINT "USER=";@usr$\nPRINT "TEMP=";@tmp$\nQUIT 0').numberedSource, 'latin1');
            const probeText = execute('verify-user-temp-isolation', probe, [], {CRISP_BASIC_SOURCE: probe}).toString('utf8');
            const userPath = /^USER=(.*)\r?$/m.exec(probeText)?.[1].replace(/\r$/, '');
            const tempPath = /^TEMP=(.*)\r?$/m.exec(probeText)?.[1].replace(/\r$/, '');
            assert.ok(userPath && tempPath, 'The path probe must report both real runtime locations');
            assert.ok(contained(preferences, await realpath(userPath)), 'Editor @usr$ must be isolated');
            assert.ok(contained(preferences, await realpath(tempPath)), 'Editor @tmp$ must be isolated');
            record.configurationIsolation = {mechanism: 'XDG_DATA_HOME', requested: preferences,
                observedUserPath: userPath, observedTempPath: tempPath, checkedBeforeIDEExecution: true};
            await nonexistent(join(userPath, 'sdlide.ini'));
            const filename = join(relocated, stagedReceipt.ideResources.entryPoint);
            record.editor = {sha256: digest(await readFile(filename)), sourcePath: stagedReceipt.ideResources.entryPoint};
            const bytes = execute('unchanged-sdlide-startup-and-original-a-quit', filename, ['-a']);
            assert.ok(bytes.length > 0, 'SDLIDE must have initialized its graphical display');
            assert.doesNotMatch(bytes.toString('latin1'), /(?:Syntax error|Type mismatch|No room|Bad program|Couldn't (?:open|create)|File or path not found)/i);
            await nonexistent(join(userPath, 'sdlide.ini')); // -a does not execute FNexit or save preferences.
            await verifyFiles();
            assert.deepEqual(await readFile(join(pack, 'runtime.json')), originalReceipt, 'Input runtime receipt is unchanged');
            record.stage.verifiedAfterExecution = true;
            record.configurationIsolation.editorINIAbsentAfterQuit = true;
            record.status = 'passed';
        } catch (error) {
            record.status = 'failed'; record.failure = {message: error.message, code: error.code ?? null};
            throw error;
        } finally {
            record.finishedAt = new Date().toISOString();
            await writeFile(receiptPath, JSON.stringify(record, null, 2) + '\n');
        }
    });
