// SPDX-License-Identifier: BSD-3-Clause
// Installed-package checks execute the unchanged locked SDLIDE. Archive
// inspection is deliberately independent of the production encoder/decoder.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawn, spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {lstat, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {bundleSDLIDE} from '../src/bundle-ide.mjs';
import {stageIDEResources} from '../src/ide-resources.mjs';
import {prepareSource} from '../src/source.mjs';
import {hostSDLTarget, sdlNativeTarget} from '../scripts/sdl-native-targets.mjs';
import {observeProcess, stopOwnedProcess, waitForProcessClose} from '../scripts/ide-process-lifecycle.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = sdlNativeTarget(process.env.CRISP_BASIC_TEST_NATIVE_TARGET || hostSDLTarget());
const pack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native', target.name, 'runtime'));
const upstream = resolve(process.env.CRISP_BASIC_UPSTREAM || join(root, '.build/BBCSDL'));
const runner = process.env.CRISP_BASIC_TEST_NATIVE_RUNNER ? JSON.parse(process.env.CRISP_BASIC_TEST_NATIVE_RUNNER) : undefined;
const nativeLinux = process.platform === 'linux' && target.platform === 'linux' && !runner;
const exclusion = 'This installed SDLIDE child-execution gate requires native Linux and XDG_DATA_HOME isolation; ' +
    'emulated child launching, macOS and Windows require their separate qualification';
const digest = value => createHash('sha256').update(value).digest('hex');

function archiveEntries(bytes) {
    const footer = bytes.subarray(-32);
    assert.deepEqual(footer.subarray(0, 16), Buffer.from('CRISPSDLBNDL1\0\0\0'));
    const payloadLength = Number(footer.readBigUInt64LE(16));
    const metadataLength = Number(footer.readBigUInt64LE(24));
    assert.ok(payloadLength > 4 && payloadLength < bytes.length - 32);
    assert.ok(metadataLength > 0 && metadataLength < bytes.length - 32 - payloadLength);
    const payload = bytes.subarray(bytes.length - 32 - metadataLength - payloadLength, bytes.length - 32 - metadataLength);
    const files = new Map();
    const count = payload.readUInt32LE(0);
    let offset = 4;
    for (let index = 0; index < count; index++) {
        assert.ok(offset + 16 <= payload.length);
        const nameLength = payload.readUInt32LE(offset);
        const length = Number(payload.readBigUInt64LE(offset + 8));
        offset += 16;
        assert.ok(nameLength > 0 && offset + nameLength + length <= payload.length);
        const name = payload.subarray(offset, offset + nameLength).toString('utf8');
        offset += nameLength;
        assert.equal(files.has(name), false, 'Archive names must be unique: ' + name);
        files.set(name, payload.subarray(offset, offset + length));
        offset += length;
    }
    assert.equal(offset, payload.length, 'Archive must end exactly after its declared files');
    return files;
}

function contained(parent, child) {
    const value = relative(parent, child);
    return value === '' || (value !== '..' && !value.startsWith('..' + sep) && !isAbsolute(value));
}
async function nonexistent(path) { await assert.rejects(lstat(path), {code: 'ENOENT'}); }
function gitIdentity(argument) {
    const result = spawnSync('git', ['-C', root, 'rev-parse', argument], {encoding: 'utf8'});
    assert.ifError(result.error); assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
}

test('native Linux SDLIDE package preserves binary identity, relocates and runs twice without its input stage',
    {timeout: 180000, skip: nativeLinux ? false : exclusion}, async t => {
        assert.ok(existsSync(join(pack, 'runtime.json')) && existsSync(join(pack, target.runtime)),
            'Build the current full native SDL runtime or set CRISP_BASIC_SDL_RUNTIME_PACK: ' + pack);
        assert.ok(existsSync(upstream), 'Acquire pinned BBCSDL or set CRISP_BASIC_UPSTREAM: ' + upstream);
        const directory = await realpath(await mkdtemp(join(tmpdir(), 'crisp-ide-package-')));
        t.after(() => rm(directory, {recursive: true, force: true}));
        const receiptDirectory = join(root, '.build/ide-bundle-qualification');
        await mkdir(receiptDirectory, {recursive: true});
        const receiptPath = join(receiptDirectory, target.name + '.json');
        const record = {schemaVersion: 1, suite: 'sdlide-bundle-native', target: target.name,
            startedAt: new Date().toISOString(), status: 'running',
            source: {head: gitIdentity('HEAD'), tree: gitIdentity('HEAD^{tree}')},
            scope: 'Original binary SDLIDE installed-package integrity, relocation, original -a startup/quit and ' +
                'two original -r -a child executions with isolated preferences and removed input stage. ' +
                'No file-menu, keyboard editing, debugger, native desktop-window or release qualification.',
            executions: []};
        try {
            const stage = await stageIDEResources({upstream, runtimePack: pack, output: join(directory, 'input stage')});
            const stageReceipt = JSON.parse(await readFile(join(stage.path, 'runtime.json'), 'utf8'));
            const original = await readFile(stage.entryPoint);
            const lock = JSON.parse(await readFile(join(root, 'ide/upstream.lock.json'), 'utf8'));
            const expected = lock.bbcSDL.files.find(file => file.name === 'SDLIDE');
            assert.equal(original.length, 137727);
            assert.equal(digest(original), '9544c4d7e03d287c3c01914ec1b1404bff39eb5bdafdfc9892cddf92ddcb56dc');
            assert.equal(expected.sha256, digest(original));
            const stagedReceiptBytes = await readFile(join(stage.path, 'runtime.json'));
            const originalCapability = stageReceipt.launcher.programEntry;
            delete stageReceipt.launcher.programEntry;
            await writeFile(join(stage.path, 'runtime.json'), JSON.stringify(stageReceipt));
            const oldLauncherOutput = join(directory, 'must-not-publish');
            await assert.rejects(bundleSDLIDE({runtimePack: stage.path, output: oldLauncherOutput, target: target.name}),
                /entry|launcher|fresh|capab/i, 'A stale launcher must not silently launch the IDE as text');
            await nonexistent(oldLauncherOutput);
            assert.equal(originalCapability, 'crispbasic-sdl-entry-v1', 'Native test requires the freshly built entry-capable launcher');
            await writeFile(join(stage.path, 'runtime.json'), stagedReceiptBytes);
            const application = await bundleSDLIDE({runtimePack: stage.path, output: join(directory, 'original package'), target: target.name});
            const packageBytes = await readFile(application.path);
            const embedded = archiveEntries(packageBytes);
            assert.deepEqual(embedded.get('crispbasic/entrypoint'), Buffer.from('CRISPBASIC-SDL-ENTRY-1\nbinary\nruntime/examples/tools/SDLIDE.bbc\n'));
            assert.deepEqual(embedded.get('runtime/examples/tools/SDLIDE.bbc'), original, 'Embedded editor must remain byte-identical');
            assert.equal(embedded.has('program/main.bas'), false, 'No prepared or renamed replacement editor may be shipped');
            for (const file of stageReceipt.files) {
                const bytes = embedded.get('runtime/' + file.path);
                assert.ok(bytes, 'All staged resources and notices must be shipped: ' + file.path);
                assert.equal(bytes.length, file.bytes, file.path);
                assert.equal(digest(bytes), file.sha256, file.path);
            }
            const relocatedDirectory = join(directory, 'relocated installation with spaces');
            const caller = join(directory, 'caller directory'), documents = join(directory, 'document directory');
            const preferences = join(directory, 'isolated preferences'), extraction = join(directory, 'private extraction');
            for (const path of [relocatedDirectory, caller, documents, preferences, extraction]) await mkdir(path);
            const relocated = join(relocatedDirectory, 'Editor application');
            await rename(application.path, relocated);
            await nonexistent(application.path);
            record.package = {bytes: packageBytes.length, sha256: digest(packageBytes), relocated,
                entryDescriptor: embedded.get('crispbasic/entrypoint').toString('utf8'),
                unchangedEditorSha256: digest(original), embeddedFiles: embedded.size,
                inputRuntimeReceiptSha256: digest(stagedReceiptBytes)};
            const environment = {...process.env, SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'offscreen',
                SDL_RENDER_DRIVER: process.env.SDL_RENDER_DRIVER || 'software', SDL_AUDIODRIVER: 'dummy',
                XDG_DATA_HOME: preferences, TMPDIR: extraction, CRISP_BASIC_VDU_STDOUT: '1'};
            for (const name of Object.keys(environment)) if (name === 'LD_PRELOAD' || name === 'LD_LIBRARY_PATH' ||
                name.startsWith('CRISP_BASIC_SDL_RUNNER') || name.startsWith('CRISP_IDE_TEST_') ||
                ['CRISP_BASIC_SOURCE', 'CRISP_BASIC_PROGRAM_PATH', 'CRISP_BASIC_CWD', 'CRISP_BASIC_BATCH'].includes(name)) delete environment[name];
            const execute = async (label, executable, args, extra = {}) => {
                const child = spawn(executable, args, {cwd: caller, env: {...environment, ...extra}, detached: true});
                const observed = observeProcess(child), stdout = [], stderr = [];
                child.stdout.on('data', bytes => stdout.push(bytes)); child.stderr.on('data', bytes => stderr.push(bytes));
                let result, failure;
                try { result = await waitForProcessClose(observed, 45000, label); }
                catch (error) { failure = error; }
                finally {
                    try { await stopOwnedProcess(observed); }
                    catch (error) { failure ??= error; }
                }
                const output = Buffer.concat(stdout), errors = Buffer.concat(stderr);
                record.executions.push({label, executable, args, ...result,
                    error: failure?.message ?? null,
                    stdout: {encoding: 'base64', data: output.toString('base64')},
                    stderr: {encoding: 'base64', data: errors.toString('base64')}});
                if (failure) throw failure;
                const diagnostic = JSON.stringify({label, ...result, stdout: output.toString('latin1'), stderr: errors.toString('utf8')});
                assert.equal(result.signal, null, diagnostic); assert.equal(result.code, 0, diagnostic);
                assert.equal(errors.length, 0, diagnostic);
                return output;
            };
            // Confirm actual @usr$/@tmp$ isolation before SDLIDE may read prefs.
            const probe = join(directory, 'isolation.bas');
            await writeFile(probe, prepareSource('PRINT "USER=";@usr$\nPRINT "TEMP=";@tmp$\nQUIT 0').numberedSource, 'latin1');
            const isolation = (await execute('mutable-path-isolation', join(pack, target.runtime), [probe],
                {CRISP_BASIC_SOURCE: probe, LD_LIBRARY_PATH: pack})).toString('utf8');
            const userPath = /^USER=(.*)\r?$/m.exec(isolation)?.[1].replace(/\r$/, '');
            const temporaryPath = /^TEMP=(.*)\r?$/m.exec(isolation)?.[1].replace(/\r$/, '');
            assert.ok(userPath && temporaryPath, isolation);
            assert.ok(contained(preferences, await realpath(userPath)), 'Actual @usr$ must be isolated');
            assert.ok(contained(preferences, await realpath(temporaryPath)), 'Actual @tmp$ must be isolated');
            record.configurationIsolation = {mechanism: 'XDG_DATA_HOME', userPath, temporaryPath};
            await rm(stage.path, {recursive: true});
            await nonexistent(stage.path);
            const poison = {PATH: '', CRISP_BASIC_SOURCE: join(directory, 'must-not-be-loaded.bas'),
                CRISP_BASIC_PROGRAM_PATH: join(directory, 'must-not-be-program.bas'), CRISP_BASIC_CWD: join(directory, 'not-a-directory')};
            const startup = await execute('relocated-original-a-startup-quit', relocated, ['-a'], poison);
            assert.ok(startup.length > 0, 'SDLIDE must initialize its display');
            assert.doesNotMatch(startup.toString('latin1'), /(?:Syntax error|Type mismatch|No room|Bad program|Couldn.t (?:open|create)|File or path not found)/i);
            await nonexistent(join(userPath, 'sdlide.ini')); // Original -a deliberately bypasses FNexit.
            assert.deepEqual(await readdir(extraction), [], 'Private extracted runtime must be removed after normal exit');
            const document = join(documents, 'program with spaces.bas');
            const marker = join(documents, 'packaged-ide-marker.bin');
            const program = 'WAIT 20\nf%=OPENIN(@lib$+"../examples/keywords.txt")\n' +
                'IF f%=0 THEN PRINT "PACKAGED_RESOURCE_MISSING":QUIT 81\nCLOSE#f%\n' +
                'f%=OPENOUT("packaged-ide-marker.bin")\nBPUT#f%,81\nBPUT#f%,0\nBPUT#f%,255\nCLOSE#f%\n' +
                'PRINT "PACKAGED_IDE_CHILD_OK"\nQUIT 0\n';
            await writeFile(document, program);
            for (let invocation = 1; invocation <= 2; invocation++) {
                if (invocation === 2) await rm(marker);
                const output = await execute('relocated-original-r-a-child-' + invocation, relocated, ['-r', '-a', document], poison);
                assert.match(output.toString('latin1'), /PACKAGED_IDE_CHILD_OK\r\n/);
                assert.doesNotMatch(output.toString('latin1'), /PACKAGED_RESOURCE_MISSING/);
                assert.deepEqual(await readFile(marker), Buffer.from([81, 0, 255]), 'Child runs in the document directory');
                await nonexistent(join(caller, 'packaged-ide-marker.bin'));
                assert.deepEqual(await readdir(extraction), [], 'Each invocation cleans its own extracted runtime');
                assert.equal(await readFile(document, 'utf8'), program, 'Running a document must not rewrite it');
                assert.deepEqual(await readFile(relocated), packageBytes, 'Application bytes remain unchanged after execution');
            }
            record.inputStageAbsentDuringExecution = true;
            record.status = 'passed';
        } catch (error) {
            record.status = 'failed'; record.failure = {message: error.message, code: error.code ?? null};
            throw error;
        } finally {
            record.finishedAt = new Date().toISOString();
            await writeFile(receiptPath, JSON.stringify(record, null, 2) + '\n');
        }
    });
