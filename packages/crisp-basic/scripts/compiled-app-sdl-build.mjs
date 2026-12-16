// SPDX-License-Identifier: BSD-3-Clause
// Development linker for the bounded Linux x64 renderer/input/audio provider.
// It deliberately does not implement the distributable `app build` contract.
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {basename, dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {CompiledAppError} from '../src/compiled-app-descriptor.mjs';
import {compiledAppReceipt, prepareCompiledAppProject} from '../src/compiled-app-project.mjs';
import {patchSDLSource} from '../sdl/patch-upstream.mjs';
import {nativeTarget, verifyNativeBinary} from './native-targets.mjs';
import {extractCompiledAppSDLFonts} from './compiled-app-sdl-fonts.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const digest = value => createHash('sha256').update(value).digest('hex');
const failure = (code, message, stage = 'host') => new CompiledAppError(code, message, {stage});
const supportedOperations = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 21]);
const supportedCapabilities = new Set(['bbc.vdu', 'bbc.keyboard', 'bbc.mouse', 'bbc.sound', 'clock']);
const rendererSources = ['bbcvdu', 'bbcvtx', 'flood', 'SDL2_gfxPrimitives', 'SDL2_rotozoom'];
const upstreamPaths = ['licence.txt', 'src/bbdata_x86_64.nas', 'src/bbcmos.c', 'src/bbcsdl.c',
    ...rendererSources.map(name => `src/${name}.c`),
    ...['BBC.h', 'bbcsdl.h', 'version.h', 'SDL2_gfxPrimitives.h', 'SDL2_gfxPrimitives_font.h',
        'SDL2_rotozoom.h', 'SDL_stbimage.h', 'stb_image.h', 'dr_mp3.h'].map(name => `include/${name}`)];
const localPaths = ['sdl/app/main.c', 'sdl/app/host.c', 'sdl/app/host.h',
    'sdl/app/renderer.c', 'sdl/app/renderer.h', 'sdl/app/input.c', 'sdl/app/input.h', 'sdl/app/mouse.h',
    'sdl/app/line-input.c', 'sdl/app/line-input.h',
    'sdl/app/audio.c', 'sdl/app/audio.h',
    'sdl/patch-upstream.mjs', 'sdl/upstream.lock.json',
    'scripts/compiled-app-sdl-build.mjs', 'scripts/compiled-app-sdl-fonts.mjs'];
const forbiddenSymbols = new Set(['basic', 'expr', 'lexan', 'xeq', 'error', 'trap',
    'loadn', 'loads', 'storen', 'stores', 'getvar', 'putvar', 'token', 'bbexec', 'bbmain']);

/** Fail before invoking a native tool or writing output for an unsupported app. */
export function requireCompiledAppSDLProfile(plan) {
    if (plan?.kind !== 'crispbasic-app-plan' || plan.schemaVersion !== 1 ||
            plan.descriptor?.target !== 'linux-x64' || plan.descriptor?.profile !== 'bbc-aot-v1' ||
            plan.requirements?.host?.transport !== 'direct-c' ||
            plan.requirements.host.abi !== 1 || plan.requirements?.cancellation?.abi !== 1)
        throw failure('unsupported-app-sdl-profile', 'The SDL development host requires direct-c-v1, bbc-aot-v1, Linux x64 and control ABI 1');
    const capabilities = new Set([...plan.descriptor.capabilities, ...plan.requirements.capabilities]);
    for (const capability of capabilities) if (!supportedCapabilities.has(capability))
        throw failure('unsupported-app-sdl-capability', `The SDL development provider does not implement ${capability}`);
    for (const operation of plan.requirements.graphics.operations) if (!supportedOperations.has(operation))
        throw failure('unsupported-app-sdl-operation', `The SDL development provider does not implement graphics operation ${operation}`);
    if (plan.descriptor.resources.length)
        throw failure('unsupported-app-sdl-resources', 'Resource delivery remains CBAPP-03; this development build accepts no resources');
    return plan;
}

function stringArray(value, name) {
    if (!Array.isArray(value) || value.some(item => typeof item !== 'string' || item.includes('\0')))
        throw failure('invalid-app-sdl-options', `${name} must be an array of strings without NUL bytes`, 'options');
    return [...value];
}
function jsonOption(env, name) {
    if (!env[name]) return undefined;
    try { return JSON.parse(env[name]); }
    catch { throw failure('invalid-app-sdl-options', `${name} must contain JSON`, 'options'); }
}

/** Split pkg-config's shell-escaped words without invoking a shell. */
export function splitPkgConfigFlags(source) {
    const words = [];
    let word = '', quote = '', escaped = false, started = false;
    for (const ch of source.trim()) {
        if (escaped) { word += ch; escaped = false; started = true; continue; }
        if (ch === '\\' && quote !== "'") { escaped = true; started = true; continue; }
        if (quote) { if (ch === quote) quote = ''; else word += ch; started = true; continue; }
        if (ch === '"' || ch === "'") { quote = ch; started = true; continue; }
        if (/\s/.test(ch)) { if (started) words.push(word); word = ''; started = false; }
        else { word += ch; started = true; }
    }
    if (quote || escaped) throw failure('invalid-app-sdl-sdk', 'Unterminated quote or escape in pkg-config output', 'toolchain');
    if (started) words.push(word);
    return stringArray(words, 'pkg-config flags');
}

function symbolsFrom(text) {
    return text.split(/\r?\n/).flatMap(line => {
        const match = /^\s*(?:[0-9a-f]+\s+)?([A-Za-z?])\s+(\S+)$/i.exec(line);
        return match ? [{type: match[1], name: match[2].split('@')[0]}] : [];
    });
}

function recordFile(filename, path = basename(filename)) {
    const bytes = readFileSync(filename);
    return {path, bytes: bytes.length, sha256: digest(bytes)};
}

function dependenciesFrom(ldd) {
    if (/=>\s+not found/.test(ldd)) throw failure('app-sdl-dependency-unavailable', 'The linked executable has an unresolved shared library', 'toolchain');
    const libraries = [];
    for (const line of ldd.split(/\r?\n/)) {
        const mapped = /^\s*(\S+)\s+=>\s+(\/.*?)\s+\(0x[0-9a-f]+\)\s*$/i.exec(line);
        const loader = /^\s*(\/.*?)\s+\(0x[0-9a-f]+\)\s*$/i.exec(line);
        if (mapped) libraries.push({soname: mapped[1], ...recordFile(mapped[2], mapped[2])});
        else if (loader) libraries.push({soname: basename(loader[1]), ...recordFile(loader[1], loader[1])});
    }
    if (!libraries.length) throw failure('app-sdl-dependency-unavailable', 'Could not inventory the linked executable shared libraries', 'toolchain');
    return libraries.sort((a, b) => a.soname.localeCompare(b.soname));
}

/** Build one developer executable, with checked source and dependency evidence.
 * SDL libraries are system dependencies, never copied into an alleged package.
 * The output directory must be new; every failed build removes its own output. */
export async function buildCompiledAppSDL(descriptorPath, outputDirectory, options = {}) {
    const plan = requireCompiledAppSDLProfile(await prepareCompiledAppProject(descriptorPath, {host: 'direct-c-v1'}));
    if (process.platform !== 'linux' || process.arch !== 'x64')
        throw failure('unsupported-app-sdl-host', 'The development SDL provider is qualified only for native Linux x64 builds');
    if (typeof outputDirectory !== 'string' || !outputDirectory || outputDirectory.includes('\0'))
        throw failure('invalid-app-output', 'Expected a new output directory', 'output');
    const output = resolve(outputDirectory);
    if (existsSync(output)) throw failure('app-output-unavailable', 'Output directory already exists', 'output');
    const env = {...process.env, ...options.env};
    const cc = options.cc ?? env.CC ?? 'cc';
    const commands = [];
    const toolOutput = [];
    const run = (command, args, {cwd = root, input, binary = false} = {}) => {
        commands.push({command, args: [...args]});
        const result = spawnSync(command, args, {cwd, env, input, encoding: binary ? null : 'utf8',
            maxBuffer: 32 << 20, timeout: 120000, stdio: 'pipe'});
        const stderr = result.stderr?.toString();
        if (stderr) toolOutput.push({commandIndex: commands.length - 1, stderr});
        if (result.error || result.signal || result.status !== 0)
            throw failure('app-sdl-tool-failed', `${command} failed: ${stderr?.trim() || result.error?.message || result.signal || result.status}`, 'toolchain');
        return result.stdout;
    };
    const pkgConfig = options.pkgConfig ?? env.PKG_CONFIG ?? 'pkg-config';
    const cflagsOption = options.sdlCflags ?? jsonOption(env, 'CRISPBASIC_APP_SDL_CFLAGS');
    const libsOption = options.sdlLibs ?? jsonOption(env, 'CRISPBASIC_APP_SDL_LIBS');
    if ((cflagsOption === undefined) !== (libsOption === undefined))
        throw failure('invalid-app-sdl-options', 'Override both SDL compiler and linker flags together', 'options');
    const sdk = cflagsOption === undefined ? {
        cflags: splitPkgConfigFlags(run(pkgConfig, ['--cflags', 'sdl2', 'SDL2_ttf'])),
        libs: splitPkgConfigFlags(run(pkgConfig, ['--libs', 'sdl2', 'SDL2_ttf'])),
        versions: run(pkgConfig, ['--modversion', 'sdl2', 'SDL2_ttf']).trim().split(/\r?\n/)
    } : {cflags: stringArray(cflagsOption, 'sdlCflags'), libs: stringArray(libsOption, 'sdlLibs'), versions: null};
    const compiler = run(cc, ['--version']).split(/\r?\n/)[0];
    run(options.nm ?? 'nm', ['--version']);
    run(options.readelf ?? 'readelf', ['--version']);
    const lock = JSON.parse(readFileSync(join(root, 'sdl/upstream.lock.json'), 'utf8')).bbcSDL;
    const upstream = resolve(options.upstream ?? env.CRISP_BASIC_UPSTREAM ?? join(root, '.build/BBCSDL'));
    if (!existsSync(upstream)) {
        mkdirSync(dirname(upstream), {recursive: true});
        run('git', ['clone', '--filter=blob:none', '--no-checkout', lock.repository, upstream]);
    }
    const isGit = existsSync(join(upstream, '.git'));
    if (isGit) {
        try { run('git', ['-C', upstream, 'cat-file', '-e', `${lock.commit}^{commit}`]); }
        catch { run('git', ['-C', upstream, 'fetch', 'origin', lock.commit]); }
    }
    const originals = new Map();
    for (const path of upstreamPaths) {
        const entry = lock.files.find(file => file.path === path);
        if (!entry) throw failure('app-sdl-source-integrity', `Missing upstream identity for ${path}`, 'inputs');
        let bytes;
        try { bytes = isGit ? run('git', ['-C', upstream, 'show', `${lock.commit}:${path}`], {binary: true}) : readFileSync(join(upstream, path)); }
        catch (error) { throw failure('app-sdl-source-unavailable', `Cannot read pinned ${path}: ${error.message}`, 'inputs'); }
        if (digest(bytes) !== entry.sha256) throw failure('app-sdl-source-integrity', `Pinned SDL source SHA-256 mismatch: ${path}`, 'inputs');
        originals.set(path, bytes);
    }
    const fonts = extractCompiledAppSDLFonts(originals.get('src/bbdata_x86_64.nas').toString('utf8'), originals.get('licence.txt').toString('utf8'));
    // Snapshot the provider before compilation so concurrent source edits
    // cannot make the receipt describe bytes different from the linked ones.
    const localSources = new Map(localPaths.map(path => [path, readFileSync(join(root, path))]));
    const localInputs = [...localSources].map(([path, bytes]) => ({path, bytes: bytes.length, sha256: digest(bytes)}));
    const noticesOption = options.sdlNotices ?? jsonOption(env, 'CRISPBASIC_APP_SDL_NOTICES') ?? {};
    const sdkNotices = {};
    for (const [component, defaultPath] of Object.entries({SDL2: '/usr/share/doc/libsdl2-2.0-0/copyright',
        SDL2_ttf: '/usr/share/doc/libsdl2-ttf-2.0-0/copyright'})) {
        const path = noticesOption[component] ?? defaultPath;
        try { sdkNotices[component] = {path, bytes: readFileSync(path)}; }
        catch { throw failure('app-sdl-notice-unavailable', `Missing ${component} source/license notice: ${path}`, 'inputs'); }
    }
    try { mkdirSync(output); }
    catch (error) { throw failure('app-output-unavailable', `Cannot create new output directory: ${error.code || error.message}`, 'output'); }
    try {
        const work = join(output, 'build');
        mkdirSync(work);
        const write = (path, bytes) => { const dest = join(output, path); mkdirSync(dirname(dest), {recursive: true}); writeFileSync(dest, bytes); };
        write('program.c', plan.c);
        write('crispbasic-app-host.h', plan.hostHeader);
        write('app-plan.json', JSON.stringify(compiledAppReceipt(plan), null, 2) + '\n');
        for (const [path, bytes] of localSources) write(`build/local/${path}`, bytes);
        const sourceInputs = [];
        for (const [path, original] of originals) {
            const patched = patchSDLSource(path, original.toString('utf8'), {platform: 'linux'});
            write(`build/upstream/${path}`, patched);
            write(`notices/upstream/${path}`, original);
            sourceInputs.push({path, sha256: digest(original), patchedSha256: digest(patched)});
        }
        write('build/fonts.c', fonts.c);
        write('notices/CrispBASIC-LICENSE.txt', readFileSync(join(root, 'LICENSE')));
        write('notices/BBCSDL-LICENSE.txt', originals.get('licence.txt'));
        for (const [name, notice] of Object.entries(sdkNotices)) write(`notices/${name}.txt`, notice.bytes);
        const includes = ['-I', output, '-I', join(work, 'local/sdl/app'), '-I', join(work, 'upstream/include'), ...sdk.cflags];
        const common = ['-std=c99', '-O' + plan.descriptor.build.optimization, '-Wall', '-pthread',
            '-ffunction-sections', '-fdata-sections', ...includes];
        const preflight = '#include <stdio.h>\n#include <SDL.h>\n#include <SDL_ttf.h>\n' +
            'int main(void) { const SDL_version *v = TTF_Linked_Version(); SDL_version s; SDL_GetVersion(&s); ' +
            'printf("{\\"SDL2\\":\\"%u.%u.%u\\",\\"SDL2_ttf\\":\\"%u.%u.%u\\"}\\n", ' +
            's.major, s.minor, s.patch, v->major, v->minor, v->patch); return v->major != 2 || s.major != 2; }\n';
        write('build/sdk-check.c', preflight);
        run(cc, [...common, join(work, 'sdk-check.c'), ...sdk.libs, '-o', join(work, 'sdk-check')]);
        const versions = JSON.parse(run(join(work, 'sdk-check'), []));
        const compile = (source, name, flags = []) => {
            const object = join(work, name + '.o');
            run(cc, [...common, ...flags, '-c', source, '-o', object]);
            return object;
        };
        const programObject = compile(join(output, 'program.c'), 'program');
        const programSymbols = run(options.nm ?? 'nm', ['-g', programObject]);
        const programNames = symbolsFrom(programSymbols);
        if (!programNames.some(symbol => symbol.name === 'crispbasic_app_run_with_input' && symbol.type === 'T') ||
                programNames.some(symbol => ['main', 'exit', '_Exit'].includes(symbol.name)))
            throw failure('app-sdl-link-contract', 'Generated program must export the status-input entry without main or process exit', 'link');
        const objects = [programObject,
            ...['main', 'host', 'renderer', 'input', 'line-input', 'audio'].map(name => compile(join(work, `local/sdl/app/${name}.c`), `app-${name}`, ['-Wextra', '-Werror'])),
            compile(join(work, 'fonts.c'), 'fonts'),
            ...rendererSources.map(name => compile(join(work, `upstream/src/${name}.c`), name,
                ['-Wno-unused-result', '-Wno-array-bounds']))];
        const candidate = join(output, '.app-linking');
        run(cc, ['-pthread', ...objects, ...sdk.libs, '-lm', '-Wl,--gc-sections', '-Wl,-z,noexecstack',
            '-Wl,-Map,' + join(output, 'app.map'), '-o', candidate]);
        const artifact = verifyNativeBinary(readFileSync(candidate), nativeTarget('linux-x64'));
        const symbols = run(options.nm ?? 'nm', ['-a', candidate]);
        const names = symbolsFrom(symbols);
        const forbidden = names.filter(symbol => forbiddenSymbols.has(symbol.name));
        if (forbidden.length) throw failure('app-sdl-link-contract', `Interpreter symbols retained: ${forbidden.map(symbol => symbol.name).join(', ')}`, 'link');
        if (!names.some(symbol => symbol.name === 'crispbasic_app_run_with_input' && symbol.type === 'T'))
            throw failure('app-sdl-link-contract', 'Final executable is missing the compiled entry', 'link');
        const dynamic = run(options.readelf ?? 'readelf', ['-d', candidate]);
        const needed = [...dynamic.matchAll(/\(NEEDED\).*\[([^\]]+)\]/g)].map(match => match[1]);
        const dependencies = run('ldd', [candidate]);
        const resolved = dependenciesFrom(dependencies);
        write('program-symbols.txt', programSymbols);
        write('app-symbols.txt', symbols);
        write('app-dynamic.txt', dynamic);
        write('app-dependencies.txt', dependencies);
        write('build-output.json', JSON.stringify(toolOutput, null, 2) + '\n');
        const retainedDecoders = [...new Set(names.map(symbol => symbol.name).filter(name => /^(stbi_|drmp3_)/.test(name)))];
        const receipt = {
            schemaVersion: 1, format: 'crispbasic-compiled-app-sdl-build', target: 'linux-x64',
            profile: 'bbc-aot-v1', provider: 'sdl2-renderer-audio-v1',
            upstreamCommit: lock.commit, sourceInputs, localInputs, fonts: fonts.tables,
            compiledSources: ['program.c', 'build/fonts.c',
                ...['main', 'host', 'renderer', 'input', 'line-input', 'audio'].map(name => `build/local/sdl/app/${name}.c`),
                ...rendererSources.map(name => `build/upstream/src/${name}.c`)],
            referenceOnlySources: ['src/bbcmos.c', 'src/bbcsdl.c', 'src/bbdata_x86_64.nas'],
            inputs: plan.inputs, compiler, sdk: {flags: sdk, runtimeVersions: versions, runtimeProbe: 'SDL2 and SDL2_ttf linked and loaded'},
            compiledEntry: 'crispbasic_app_run_with_input', hostABI: 1, controlABI: 1, inputABI: 1,
            providerLicenses: {host: 'BSD-3-Clause', renderer: 'BSD-3-Clause AND Zlib',
                input: 'BSD-3-Clause AND Zlib', lineInput: 'BSD-3-Clause AND Zlib', audio: 'BSD-3-Clause AND Zlib'},
            graphics: {abi: 1, operations: [...supportedOperations]},
            input: {queueCapacity: 255, overflow: 'drop-newest', text: 'SDL UTF-8 bytes',
                heldKeys: 'pinned BBCSDL negative INKEY map; mouse buttons included',
                escape: 'BASIC error 17 at a typed request or byte read; default entry fails without a handler',
                mouse: {position: 'window points to drawable pixels to BBC graphics units',
                    buttons: 'left=4, middle=2, right=1, X1=8, X2=16',
                    warp: 'SDL_WarpMouseInWindow, subject to display driver constraints',
                    cursor: 'SDL system cursors and BBC aliases, visibility only on cursorless drivers'},
                lineInput: {maximumBytes: 255, encoding: 'SDL UTF-8 bytes',
                    editing: ['Backspace', 'Delete', 'Left', 'Right', 'Home', 'End', 'Insert', 'Ctrl-U'],
                    termination: 'Enter commits CR; compiled program emits CR/LF',
                    unsupported: ['history', 'screen copy', 'clipboard commands']}},
            waits: {unit: 'centiseconds', milliseconds: 'uint32 multiplication by 10',
                negative: 'yield', zero: 'at least one millisecond',
                cancellation: 'SDL close wakes the active callback before worker join'},
            audio: {operations: ['SOUND', 'ENVELOPE', 'SOUND OFF'],
                sampleRate: 44100, channels: 2, sampleFormat: 's16le', requestedDeviceBufferFrames: 1024,
                bbcChannels: 4, queueCapacityPerChannel: 4, tempo: 69,
                device: 'opened lazily on the first nonignored SOUND; exact format required',
                failure: 'explicit provider error; no silent fallback',
                cancellation: 'full queues remain pending on the display thread; close wakes the producer',
                shutdown: 'join BASIC worker, close SDL audio device and callback, free owned state',
                completion: 'program return closes audio without draining queued notes',
                unsupported: ['custom voices, tempo and stereo OS commands',
                    'narrowed fixed amplitudes below -15 and envelope target bytes above 127']},
            lifecycle: 'process-once', interpreterSymbols: [],
            retainedDecoders, thirdPartyCode: {BBCSDL: 'Zlib; originals under notices/upstream',
                SDL2_gfx: 'Original zlib notice preserved in source',
                bitmapFonts: 'Extracted from pinned BBCSDL data with original notice',
                stb_image: retainedDecoders.some(name => name.startsWith('stbi_')) ? 'Retained; original notice preserved' : 'Discarded by section garbage collection',
                dr_mp3: retainedDecoders.some(name => name.startsWith('drmp3_')) ? 'Retained; original notice preserved' : 'Discarded by section garbage collection'},
            libraryDependencies: {directNeeded: needed, resolved, inspection: 'readelf -d and ldd',
                librariesRedistributed: false, systemDriverModules: 'SDL may load additional display/input drivers at execution time'},
            artifacts: [recordFile(candidate, 'app'), recordFile(join(output, 'app.map')),
                recordFile(join(output, 'program.c')), recordFile(join(output, 'crispbasic-app-host.h')),
                recordFile(join(output, 'app-plan.json')), recordFile(join(work, 'fonts.c'), 'build/fonts.c'),
                recordFile(join(output, 'program-symbols.txt')), recordFile(join(output, 'app-symbols.txt')),
                recordFile(join(output, 'app-dynamic.txt')), recordFile(join(output, 'app-dependencies.txt')),
                recordFile(join(output, 'build-output.json'))],
            ...(artifact === undefined ? {} : {binary: artifact}),
            commands, readiness: {nativeExecutable: true, nativePackage: false,
                desktopWindowQualified: false, physicalAudioQualified: false, resourceDelivery: false, reusableInstances: false},
            limitations: ['Development executable with system SDL dependencies; no distribution package',
                'INPUT history, screen copy, clipboard commands and resource delivery are unavailable',
                'Physical audio devices, latency and desktop sound remain unqualified',
                'Physical keyboard layouts, IME composition and desktop input remain unqualified',
                'Single invocation per process; BASIC allocations are reclaimed only by process exit',
                'A successful build does not establish display, pixel, cancellation or desktop execution evidence']
        };
        write('build-receipt.json', JSON.stringify(receipt, null, 2) + '\n');
        renameSync(candidate, join(output, 'app'));
        return {...receipt, outputDirectory: output, executable: join(output, 'app')};
    } catch (error) {
        rmSync(output, {recursive: true, force: true});
        throw error;
    }
}
