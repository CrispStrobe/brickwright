// SPDX-License-Identifier: BSD-3-Clause
// Experimental authored Arcade provider. The program and package are built by
// the existing isolated Linux builder; this adapter binds them to app contracts.
import {spawn} from 'node:child_process';
import {chmod, lstat, mkdir, mkdtemp, readFile, realpath, rm, writeFile} from 'node:fs/promises';
import {basename, dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {applicationSha256, canonicalApplicationJson, validateApplicationSnapshot}
    from '../overlay/scratch-gui/src/lib/bw-app/source.js';
import {ApplicationContractError, createBuildReceipt, validateApplicationDescriptor, validateBuildReceipt}
    from '../overlay/scratch-gui/src/lib/bw-app/contract.js';
import {verifyArcadePackageDirectory} from './probes/arcade-linux-aot/package.mjs';
import {legacyRuntimeFiles, packagePaths} from './probes/arcade-linux-aot/package-layout.mjs';

export const LINUX_ARCADE_PROVIDER = Object.freeze({id: 'arcade-linux-x86_64-experimental', version: '1'});
export const LINUX_ARCADE_HOST_ABI = 'brickwright-arcade-probe-sdl2-v1';

const operations = ['arcade.probe-v1'];
// Ordinary Code documents retain preferences for their generated language
// views. These preferences leave the exact authored Arcade listing authoritative.
// Admit only this reviewed configuration; another driver or execution mode
// requires its own semantic qualification. Keep every preference in the
// snapshot and its digest, including explicitly recorded default values.
const authoredOptions = Object.freeze({driver: 'shim', async: false, events: false,
    basicProfile: 'crispbasic', basicLineNumbers: true});
const packageScript = fileURLToPath(new URL('./probes/arcade-linux-aot/package.mjs', import.meta.url));
const payload = [...packagePaths(), 'manifest.json'];
const legacyPayload = [...packagePaths(legacyRuntimeFiles), 'manifest.json'];
const archiveEntries = ['arcade-app/', 'arcade-app/generated/', 'arcade-app/runtime/', 'arcade-app/source/',
    ...payload.map(name => `arcade-app/${name}`)].sort();
const json = value => JSON.stringify(value, null, 2) + '\n';
const same = (left, right) => canonicalApplicationJson(left) === canonicalApplicationJson(right);
const diagnostic = (code, message, path, extra = {}) => ({code, message, ...(path ? {path} : {}), ...extra});
const fail = (code, message, path) => new ApplicationContractError([diagnostic(code, message, path)]);
const capture = value => {
    const text = canonicalApplicationJson(value);
    if (Buffer.byteLength(text) > 8 * 1024 * 1024) throw fail('app-input-limit', 'Application input exceeds 8 MiB.');
    return JSON.parse(text);
};
const cancelled = signal => {
    if (signal?.aborted) throw fail('app-build-cancelled', 'Application build was cancelled before publication.');
};

/** Admission has no compiler side effects and never changes the caller's input. */
export async function validateLinuxArcadeRequest (snapshot, descriptor) {
    let source, request;
    try { source = capture(snapshot); request = capture(descriptor); }
    catch (error) { return error.diagnostics || [diagnostic('app-input-invalid', error.message)]; }
    const issues = await validateApplicationSnapshot(source);
    issues.push(...await validateApplicationDescriptor(request, {snapshot: source}));
    // Structural failures already describe missing fields. Do not dereference
    // malformed records or turn them into misleading provider errors.
    if (issues.length) return issues;
    const add = (code, message, path) => issues.push(diagnostic(code, message, path));
    if (source.kind !== 'authored') add('app-provider-source', 'This provider requires an authored Arcade JavaScript document.', 'kind');
    else {
        const document = source.source;
        if (document.lang !== 'javascript' || document.runtime !== 'javascript' || document.target !== 'arcade' ||
            document.execution !== null) {
            add('app-provider-source', 'Select authored JavaScript with runtime javascript, target arcade and no execution override.', 'source');
        }
        for (const [key, value] of Object.entries(document.generationOptions)) {
            const admitted = key === 'basicLineNumbers' ? typeof value === 'boolean' :
                Object.hasOwn(authoredOptions, key) && value === authoredOptions[key];
            if (!admitted) {
                add('app-provider-options', key === 'basicLineNumbers' ?
                    'The BASIC line-number preference must be a boolean.' : Object.hasOwn(authoredOptions, key) ?
                    `The authored Arcade provider requires ${key} to be ${JSON.stringify(authoredOptions[key])}.` :
                    `The authored Arcade provider does not implement generation option ${key}.`,
                `source.generationOptions.${key}`);
            }
        }
        for (const key of ['pascal', 'llvm', 'crisplibFirmwareProfile']) {
            if (Object.hasOwn(document, key)) {
                add('app-provider-options', 'The authored Arcade provider does not accept another compiler selector.', `source.${key}`);
            }
        }
        if (Buffer.from(document.code, 'utf8').toString('utf8') !== document.code) {
            add('app-source-encoding', 'Authored text contains an unpaired UTF-16 surrogate and cannot be preserved as UTF-8.', 'source.code');
        }
    }
    for (const asset of source.entries) add('app-provider-asset', 'This provider admits inline image literals only; external assets require a source adapter.', asset.path);
    if (!same(request.sourceProfile, {id: 'arcade', version: 1}) || request.execution !== 'native-aot') {
        add('app-provider-profile', 'This provider requires Arcade profile version 1 and native-aot execution.', 'sourceProfile');
    }
    const target = request.target;
    if (target.os !== 'linux' || target.arch !== 'x86_64' || target.format !== 'elf' || target.packageFormat !== 'directory' ||
        (Object.hasOwn(target, 'environment') && target.environment !== 'native')) {
        add('app-provider-target', 'This provider returns a Linux x86-64 ELF application directory.', 'target');
    }
    if (!same(request.entryPoints, ['start'])) add('app-provider-entry', 'The admitted entry point is start.', 'entryPoints');
    if (!same(request.settings, {})) add('app-provider-settings', 'No additional build settings are implemented by this provider.', 'settings');
    for (const operation of request.requiredOperations) if (!operations.includes(operation)) {
        add('app-provider-operation', `Required operation ${operation} is outside arcade.probe-v1.`, 'requiredOperations');
    }
    for (const library of request.requiredLibraries) if (library !== 'SDL2') {
        add('app-provider-library', `Required library ${library} is not supplied by this provider.`, 'requiredLibraries');
    }
    if (request.build && (!same(request.build.provider, LINUX_ARCADE_PROVIDER) || request.build.hostAbi !== LINUX_ARCADE_HOST_ABI)) {
        add('app-provider-identity', 'Requested provider or host ABI does not match the experimental Linux Arcade provider.', 'build');
    }
    return issues;
}

/** Format an external launcher only after the CLI has verified all listed files. */
export async function linuxArcadeDesktopEntry (root, {snapshot, descriptor, receipt, files}) {
    if (process.platform !== 'linux' || process.arch !== 'x64') {
        throw fail('app-desktop-host', 'Generate this launcher on the destination Linux x86-64 host.');
    }
    const issues = await validateLinuxArcadeRequest(snapshot, descriptor);
    if (issues.length) throw new ApplicationContractError(issues);
    const programs = receipt.outputs.filter(item => item.role === 'program');
    const executable = 'arcade-app/arcade-probe';
    if (!same(receipt.provider, LINUX_ARCADE_PROVIDER) || receipt.hostAbi !== LINUX_ARCADE_HOST_ABI ||
        !receipt.stages.packaged || programs.length !== 1 || programs[0].path !== executable ||
        !receipt.outputs.some(item => item.role === 'package' && item.path === 'application.tar.gz') ||
        !legacyPayload.every(name => Object.hasOwn(files, `arcade-app/${name}`)) ||
        !Buffer.from(snapshot.source.code).equals(files['arcade-app/source/game.ts'])) {
        throw fail('app-desktop-provider', 'Use a complete application directory built by the Linux Arcade provider.');
    }
    const {id, name} = descriptor.app;
    const filename = `${id}.desktop`;
    if (!/^[A-Za-z][A-Za-z0-9-]*(?:\.[A-Za-z][A-Za-z0-9-]*)+$/.test(id) || filename.length > 255 ||
        !name.trim() || name !== name.trim() || /[\x00-\x1f\x7f-\x9f\u2028\u2029]/.test(name) ||
        Buffer.from(name).toString() !== name) {
        throw fail('app-desktop-identity', 'Use a dotted application ID and a nonempty, single-line display name without outer whitespace.', 'app');
    }
    const program = join(root, executable);
    // The freedesktop Exec key is ASCII; executable paths cannot contain "=".
    // Refuse percent field codes inside quoted arguments (undefined expansion).
    if (/[^\x20-\x7e]|[=%]/.test(program) || await realpath(program) !== program) {
        throw fail('app-desktop-path', 'Choose a real executable path using printable ASCII without % or =.', program);
    }
    // The desktop reader first decodes key-value escapes, then parses the
    // quoted Exec argument. No shell, environment expansion or PATH lookup.
    const escapeValue = value => value.replaceAll('\\', '\\\\');
    const quoted = escapeValue(program.replace(/["\x60$\\]/g, character => '\\' + character));
    const contents = ['[Desktop Entry]', 'Type=Application', `Name=${escapeValue(name)}`,
        `Exec="${quoted}"`, 'Terminal=false', 'Categories=Game;', ''].join('\n');
    return {filename, program, contents};
}

// Every build runs in a new process group. Abort/timeout also terminates the
// builder's compiler and package worker, then waits for close before cleanup.
function command (executable, args, {signal, timeout = 180000} = {}) {
    cancelled(signal);
    return new Promise((accept, reject) => {
        const env = Object.fromEntries(Object.entries({...process.env, NODE_OPTIONS: '', LC_ALL: 'C', LANG: 'C'})
            .filter(([name]) => !/^(?:LD_|DYLD_)/.test(name) && !['TAR_OPTIONS', 'POSIXLY_CORRECT'].includes(name)));
        const child = spawn(executable, args, {env, detached: true, stdio: ['ignore', 'pipe', 'pipe']});
        let stdout = '', stderr = '', failure;
        const stop = error => {
            failure ||= error;
            if (child.pid) {
                try { process.kill(-child.pid, 'SIGKILL'); }
                catch (killError) { if (killError.code !== 'ESRCH') failure = killError; }
            }
        };
        const abort = () => stop(fail('app-build-cancelled', 'Application build was cancelled before publication.'));
        const timer = setTimeout(() => stop(fail('app-build-timeout', 'Native build tool exceeded its time limit.')), timeout);
        signal?.addEventListener('abort', abort, {once: true});
        if (signal?.aborted) abort();
        const append = (key, bytes) => {
            if (key === 'stdout') stdout += bytes; else stderr += bytes;
            if (Buffer.byteLength(stdout) + Buffer.byteLength(stderr) > 8 * 1024 * 1024) {
                stop(fail('app-build-output-limit', 'Native build tool exceeded its diagnostic output limit.'));
            }
        };
        child.stdout.setEncoding('utf8').on('data', data => append('stdout', data));
        child.stderr.setEncoding('utf8').on('data', data => append('stderr', data));
        child.on('error', error => { failure ||= fail('app-build-tool-unavailable', error.message); });
        child.on('close', code => {
            clearTimeout(timer);
            signal?.removeEventListener('abort', abort);
            if (failure) reject(failure);
            else if (code !== 0) {
                const message = stderr.trim() || stdout.trim() || `${basename(executable)} exited with status ${code}.`;
                const located = [...message.matchAll(/source\/game\.ts:(\d+):(\d+)\s+([^\r\n]+)/g)].map(match =>
                    diagnostic('app-source-unsupported', match[3], 'source.code', {line: Number(match[1]), column: Number(match[2])}));
                reject(located.length ? new ApplicationContractError(located) : fail(
                    /unavailable|ENOENT|not found|No such file|Package .* was not found/.test(message) ?
                        'app-build-tool-unavailable' : 'app-build-failed', message));
            } else accept(stdout);
        });
    });
}

async function statementMap (snapshot, source, generated) {
    const sourceLineCount = source.toString('utf8').split(/\r\n|[\r\n\u2028\u2029]/).length;
    const mappings = [];
    generated.toString('utf8').split('\n').forEach((line, index) => {
        const directive = /^\s*#line (\d+) "source\/game\.ts"\s*$/.exec(line);
        if (!directive) return;
        const sourceLine = Number(directive[1]);
        if (sourceLine < 1 || sourceLine > sourceLineCount) throw fail('app-source-map', 'Generated source location is outside the authored document.');
        mappings.push({generatedLine: index + 2, sourceLine});
    });
    return {schema: 'brickwright-app-statement-map-v1', scope: 'statement-anchors',
        sourcePath: 'arcade-app/source/game.ts', generatedPath: 'arcade-app/generated/game.c',
        sourceSha256: snapshot.sourceSha256, snapshotSha256: snapshot.snapshotSha256,
        sourceRevision: snapshot.source.revision, sourceUtf8Sha256: await applicationSha256(source),
        generatedSha256: await applicationSha256(generated), mappings};
}

async function buildIdentity (manifest) {
    const hash = value => applicationSha256(canonicalApplicationJson(value));
    return {provider: LINUX_ARCADE_PROVIDER, hostAbi: LINUX_ARCADE_HOST_ABI, locks: {
        compiler: {id: 'arcade-aot-source-and-c-driver', version: manifest.compiler.version,
            sha256: await hash({compiler: manifest.compiler, inputs: manifest.compilerInputs})},
        runtime: {id: 'brickwright-arcade-probe-sdl2', version: '1',
            sha256: await hash(manifest.compilerInputs.files.filter(item => ['host.c', 'host.h', 'values.h'].includes(item.path)))},
        sdk: {id: 'linux-observed-headers-tools-and-libraries', version: `SDL2-${manifest.buildInputs.sdlHeaders.version}`,
            sha256: await hash({buildInputs: manifest.buildInputs, runtime: manifest.runtime})}
    }};
}

const readme = `# Experimental authored Arcade application

Run ./arcade-app/arcade-probe on Linux x86-64 with the system SDL2 runtime.
application.tar.gz is the same verified relocatable application payload. It can
be extracted separately; retain this directory's JSON records when sharing the
source revision and build evidence. Brickwright and development tools are not
needed to run the ELF. After relocating this directory, you can generate a
desktop entry with brickwright app desktop APP-DIRECTORY --out DIRECTORY.
It points directly to this installed location; regenerate it after moving.
Window branding and an OS-wide installation are not implemented.

source.json preserves the authored JavaScript document, whose target is Arcade.
It also retains reviewed editor preferences: the shim driver, synchronous
generation without event wrappers, the CrispBASIC projection profile and
either BASIC line-number setting. Preferences remain part of the source hash;
they do not rewrite the authored program. Other options refuse before building.
The provider feeds its exact UTF-8 text to the bounded Arcade TypeScript parser;
the generated source/game.ts filename does not change source ownership.
source-map.json contains C statement anchors, not expression or block maps.
The receipt reports build/link/package success, with execution and signing false.

The SDK lock hashes the observed headers, tool drivers and system libraries.
It is not a hermetic sysroot: compiler internals, startup objects, static
libraries and optional SDL device plugins retain the exclusions in manifest.json.
Unknown system-library licenses/versions use NOASSERTION and content identity;
consult the supplying Linux distribution. No system libraries are redistributed.
Physical graphics/audio, saved state and a distribution-wide OS floor are not
qualified by this experimental provider. Blocks, pseudocode, BASIC, external
assets, other editor modes and complete saved projects need separate adapters.
`;

/** Return a complete directory; failed/cancelled builds never publish a result. */
export async function buildLinuxArcadeApplication ({snapshot, descriptor, output, signal, onProgress} = {}) {
    // Capture before the first await: a UI edit cannot change the active job.
    let source, request;
    try { source = capture(snapshot); request = capture(descriptor); }
    catch (error) { throw error.diagnostics ? error : fail('app-input-invalid', error.message); }
    const progress = phase => {
        cancelled(signal);
        onProgress?.({phase, snapshotSha256: source.snapshotSha256, descriptorSha256: request.descriptorSha256});
        cancelled(signal);
    };
    progress('validating');
    const issues = await validateLinuxArcadeRequest(source, request);
    if (issues.length) throw new ApplicationContractError(issues);
    if (process.platform !== 'linux' || process.arch !== 'x64') throw fail('app-build-host', 'This provider requires a Linux x86-64 build host.');
    if (typeof output !== 'string' || !output || ['.', '..'].includes(basename(output))) {
        throw fail('app-output-path', 'Choose a new application output directory.');
    }
    const destination = join(await realpath(dirname(resolve(output))), basename(resolve(output)));
    try { await lstat(destination); throw fail('app-output-exists', 'Output already exists; choose a new directory.', output); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    cancelled(signal);
    const stage = await mkdtemp(join(dirname(destination), '.bw-app-linux-'));
    try {
        const result = join(stage, 'result');
        await mkdir(result, {mode: 0o755});
        await chmod(result, 0o755);
        const input = join(stage, 'game.ts');
        const authored = Buffer.from(source.source.code, 'utf8');
        await writeFile(input, authored);
        progress('compiling');
        const archive = join(result, 'application.tar.gz');
        const built = JSON.parse(await command(process.execPath, [packageScript, input, archive], {signal}));
        const archiveBytes = await readFile(archive);
        if (built.sha256 !== await applicationSha256(archiveBytes)) throw fail('app-package-digest', 'Returned package hash does not match the archive.');
        progress('verifying');
        const names = (await command('tar', ['-tzf', archive], {signal})).trim().split('\n').sort();
        if (!same(names, archiveEntries)) throw fail('app-package-inventory', 'Native package has an unexpected archive inventory.');
        await command('tar', ['-xzf', archive, '-C', result, '--no-same-owner'], {signal});
        const manifest = await verifyArcadePackageDirectory(join(result, 'arcade-app'));
        const packagedSource = await readFile(join(result, 'arcade-app/source/game.ts'));
        if (!packagedSource.equals(authored)) throw fail('app-source-mismatch', 'Package does not contain the exact authored UTF-8 source.');
        const generated = await readFile(join(result, 'arcade-app/generated/game.c'));
        const map = await statementMap(source, packagedSource, generated);
        const identity = await buildIdentity(manifest);
        if (request.build && !same(request.build, identity)) throw fail('build-identity-mismatch', 'Actual build identities differ from the requested provider/toolchain/SDK locks.', 'build');
        const files = {'application.tar.gz': archiveBytes, 'source.json': json(source), 'descriptor.json': json(request),
            'source-map.json': json(map), 'README.md': readme};
        for (const name of payload) files[`arcade-app/${name}`] = await readFile(join(result, 'arcade-app', name));
        const dependencies = manifest.runtime.systemLibraries.map(library => ({
            id: library.soname === 'libSDL2-2.0.so.0' ? 'SDL2' : library.soname,
            version: `sha256:${library.sha256}`, license: library.soname === 'libSDL2-2.0.so.0' ? 'Zlib' : 'NOASSERTION',
            linkMode: 'dynamic', system: true, sha256: library.sha256, execution: 'native-aot'
        }));
        dependencies.push({id: 'typescript', version: manifest.compilerInputs.typescript.version,
            license: 'Apache-2.0', linkMode: 'build-only', sha256: manifest.compilerInputs.typescript.sha256});
        const records = [];
        for (const [path, bytes] of Object.entries(files)) records.push({path, bytes: Buffer.byteLength(bytes), sha256: await applicationSha256(bytes)});
        files['package-evidence.json'] = json({schema: 'brickwright-app-linux-package-evidence-v1',
            provider: LINUX_ARCADE_PROVIDER, descriptorSha256: request.descriptorSha256,
            snapshotSha256: source.snapshotSha256, sourceRevision: source.source.revision,
            packageFormat: 'directory', archive: {path: 'application.tar.gz', sha256: built.sha256},
            inventory: records, sdkScope: manifest.buildInputs.scope, notInventoried: manifest.buildInputs.notInventoried,
            execution: 'not-run', signing: 'not-run'});
        const outputs = Object.keys(files).filter(name => !['source-map.json', 'package-evidence.json'].includes(name)).map(path => ({
            path, role: path === 'arcade-app/arcade-probe' ? 'program' : path === 'application.tar.gz' ? 'package' : 'resource',
            ...(path === 'arcade-app/arcade-probe' ? {execution: 'native-aot'} : {})
        }));
        const receipt = await createBuildReceipt({descriptor: request, ...identity, operations, outputs, dependencies,
            sourceMaps: [{path: 'source-map.json'}], stages: {built: true, linked: true, packaged: true, executed: false, signed: false},
            evidence: {packaged: {path: 'package-evidence.json'}}}, {files});
        for (const [name, contents] of Object.entries(files)) {
            if (!name.startsWith('arcade-app/') && name !== 'application.tar.gz') {
                await writeFile(join(result, name), contents, {mode: 0o644});
                await chmod(join(result, name), 0o644);
            }
        }
        await writeFile(join(result, 'receipt.json'), json(receipt), {mode: 0o644});
        await chmod(join(result, 'receipt.json'), 0o644);
        // Validate the actual staged files, independently of the in-memory
        // producer objects. The receipt is self-digested by the shared contract.
        const staged = {};
        for (const name of Object.keys(files)) staged[name] = await readFile(join(result, name));
        const diagnostics = await validateBuildReceipt(JSON.parse(await readFile(join(result, 'receipt.json'), 'utf8')),
            {descriptor: request, snapshot: source, files: staged});
        if (diagnostics.length) throw new ApplicationContractError(diagnostics);
        progress('publishing');
        // GNU mv uses renameat2(RENAME_NOREPLACE) for this same-filesystem move.
        // Plain fs.rename can overwrite an empty directory created by a racer.
        // -n reports success when it refuses a destination; detect that case by
        // requiring our private source directory to have disappeared.
        await command('mv', ['-T', '--no-clobber', '--', result, destination]);
        try { await lstat(result); throw fail('app-output-exists', 'Another publisher created the output directory.', output); }
        catch (error) { if (error.code !== 'ENOENT') throw error; }
        return {ok: true, output: destination, provider: LINUX_ARCADE_PROVIDER,
            receiptSha256: receipt.receiptSha256, archiveSha256: built.sha256, stages: receipt.stages};
    } finally { await rm(stage, {recursive: true, force: true}); }
}
