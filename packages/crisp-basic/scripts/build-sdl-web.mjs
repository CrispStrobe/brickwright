#!/usr/bin/env node
// Build BBCSDL's full WebAssembly SDL host from reviewed, hash-pinned inputs.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {basename, dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {patchSDLSource} from '../sdl/patch-upstream.mjs';
import {patchSDLWebSource} from '../sdl/patch-web.mjs';
import {resolveNativeTool, resolveToolCommand} from '../src/toolchain-command.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const build = join(root, '.build');
const work = resolve(process.env.CRISP_BASIC_SDL_WEB_OUTPUT || join(build, 'sdl-web'));
const checkout = resolve(process.env.CRISP_BASIC_UPSTREAM || join(build, 'BBCSDL'));
const lock = JSON.parse(readFileSync(join(root, 'sdl/upstream.lock.json'), 'utf8')).bbcSDL;
const toolchain = JSON.parse(readFileSync(join(root, 'wasm/toolchain.lock.json'), 'utf8')).emscripten;
const emcc = process.env.EMCC || 'emcc';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const localSourceInputs = [
    'scripts/build-sdl-web.mjs', 'sdl/upstream.lock.json', 'sdl/patch-upstream.mjs',
    'sdl/patch-web.mjs', 'sdl/source-loader.h', 'sdl/web-host.c', 'sdl/web-text.h', 'sdl/web-backdrop.h', 'sdl/web-chain.c', 'sdl/vdu-stream.h', 'sdl/web-audio-lifecycle.js',
    'sdl/web-fullscreen.js', 'sdl/web-debug.h', 'sdl/web-debug-variables.h', 'sdl/web-profile.h',
    'src/toolchain-command.mjs', 'wasm/toolchain.lock.json', 'LICENSE',
    ...toolchain.notices.map(notice => notice.path)
].map(path => ({path, sha256: digest(readFileSync(join(root, path)))}));

for (const folder of [work, join(work, 'src'), join(work, 'include'), join(work, 'licenses'), join(build, 'tmp')]) {
    mkdirSync(folder, {recursive: true});
}
const env = {...process.env, TMPDIR: join(build, 'tmp')};
const run = (program, args, options = {}) => execFileSync(program, args, {
    cwd: work, env, stdio: 'inherit', ...options
});
let compiler, compilerCommand, builderCommand, configCommand;
const runTool = (command, args, options = {}) => run(command.executable, [...command.args, ...args], options);
const runCompiler = (args, options = {}) => runTool(compilerCommand, args, options);
try {
    compilerCommand = resolveToolCommand(emcc, [], {env});
    compilerCommand.executable = resolveNativeTool(compilerCommand.executable, {env});
    // On Windows the resolved command is native Python plus emcc.py (and
    // optionally py.exe's -3). Resolve utility siblings from that actual SDK,
    // including when EMCC was discovered through PATH or uses backslashes.
    const entryPoint = compilerCommand.args.at(-1) || compilerCommand.executable;
    builderCommand = resolveToolCommand(join(dirname(entryPoint), 'embuilder'), [], {env});
    configCommand = resolveToolCommand(join(dirname(entryPoint), 'em-config'), [], {env});
    compiler = runCompiler(['--version'], {stdio: 'pipe'}).toString().split('\n')[0];
} catch (error) {
    throw new Error('Install Emscripten 3.1.64, or set EMCC to its emcc executable. ' + error.message);
}
const toolCommands = {emcc: compilerCommand, embuilder: builderCommand, 'em-config': configCommand};
const toolInputs = [...new Set(Object.values(toolCommands).flatMap(command =>
    [command.executable, ...command.args.filter(value => /\.py$/i.test(value))]))]
    .map(path => ({path, sha256: digest(readFileSync(path))}));
if (!compiler.includes(' ' + toolchain.version + ' ')) {
    throw new Error(`SDL web builds are qualified with Emscripten ${toolchain.version}; found ${compiler}.`);
}
for (const notice of toolchain.notices) {
    if (digest(readFileSync(join(root, notice.path))) !== notice.sha256) {
        throw new Error('Toolchain notice SHA-256 mismatch: ' + notice.path);
    }
}

if (!existsSync(join(checkout, '.git'))) {
    if (process.env.CRISP_BASIC_UPSTREAM) throw new Error('CRISP_BASIC_UPSTREAM must name a BBCSDL git checkout.');
    run('git', ['clone', '--filter=blob:none', '--no-checkout', lock.repository, checkout]);
}
const git = args => execFileSync('git', ['-C', checkout, ...args], {env, maxBuffer: 16 << 20});
try { git(['cat-file', '-e', lock.commit + '^{commit}']); }
catch { run('git', ['-C', checkout, 'fetch', 'origin', lock.commit]); }
if (git(['rev-parse', lock.commit + '^{commit}']).toString().trim() !== lock.commit) {
    throw new Error('BBCSDL commit verification failed.');
}
const sourceNames = [
    'bbmain', 'bbexec', 'bbeval', 'bbcmos', 'bbccli', 'bbcvdu', 'bbcvtx', 'flood',
    'sort', 'bbdata_wasm32', 'bbcsdl', 'bbasmb_wasm32', 'SDL2_gfxPrimitives', 'SDL2_rotozoom'
];
const selected = [
    ...sourceNames.map(name => `src/${name}.c`),
    ...['SDL2_gfxPrimitives.h', 'SDL2_gfxPrimitives_font.h', 'SDL2_rotozoom.h',
        'SDL_stbimage.h', 'stb_image.h', 'dr_mp3.h', 'version.h'].map(name => `include/${name}`),
    'bin/wasm/BBC.h', 'bin/wasm/bbcsdl.h', 'licence.txt'
];
const verified = [];
const originalFiles = new Map();
for (const path of selected) {
    const expected = lock.files.find(file => file.path === path);
    if (!expected) throw new Error('SDL web source input missing from lock: ' + path);
    const bytes = git(['show', lock.commit + ':' + path]);
    if (digest(bytes) !== expected.sha256) throw new Error('BBCSDL SHA-256 mismatch: ' + path);
    originalFiles.set(path, bytes);
    const destination = join(work, path.startsWith('bin/wasm/') ? 'include/' + basename(path) : path);
    mkdirSync(dirname(destination), {recursive: true});
    writeFileSync(destination, path.endsWith('.c') || path.endsWith('.h')
        ? patchSDLWebSource(path, patchSDLSource(path, bytes.toString('utf8'))) : bytes);
    verified.push(expected);
}

// Build these ports before linking. SDL_ttf's nested port dependency otherwise
// attempts to reacquire Emscripten 3.1.64's cache lock on a fresh installation.
runTool(builderCommand, ['build', 'sdl2-mt', 'sdl2_net', 'sdl2_ttf']);
const memoryFlags = ['-fno-delete-null-pointer-checks'];
const common = ['-O2', '-Wall', '-Wno-pthreads-mem-growth', ...memoryFlags, '-pthread',
    '-sUSE_SDL=2', '-sUSE_SDL_TTF=2', '-sUSE_SDL_NET=2',
    '-I', join(work, 'include'), '-I', join(root, 'sdl')];
const objects = [];
for (const name of sourceNames) {
    const object = join(work, name + '.o');
    runCompiler([...common, '-c', join(work, 'src', name + '.c'), '-o', object]);
    objects.push(object);
}
for (const name of ['web-host', 'web-chain']) {
    const object = join(work, name + '.o');
    runCompiler([...common, '-c', join(root, 'sdl', name + '.c'), '-o', object]);
    objects.push(object);
}
const settings = [
    '-O2', '-pthread', '-sUSE_SDL=2', '-sUSE_SDL_TTF=2', '-sUSE_SDL_NET=2',
    '-Wno-pthreads-mem-growth', '-sMODULARIZE=1', '-sEXPORT_NAME=createCrispBasicSDL',
    '-sENVIRONMENT=web,worker', '-sPTHREAD_POOL_SIZE=2', '-sALLOW_MEMORY_GROWTH=1',
    '-sINITIAL_MEMORY=134217728', '-sMAXIMUM_MEMORY=1073741824', '-sSTACK_SIZE=5242880',
    '-sASSERTIONS=1', '-sEXPORTED_RUNTIME_METHODS=["FS","ENV","HEAPU8","PThread"]',
    '-sEXPORTED_FUNCTIONS=["_main","_crisp_sdl_output","_crisp_sdl_output_length","_crisp_sdl_output_overflow","_crisp_sdl_finished","_crisp_sdl_exit_code","_crisp_sdl_startup_failed","_crisp_sdl_write_key","_crisp_sdl_stop","_crisp_sdl_dispose","_crisp_sdl_stream_buffer","_crisp_sdl_stream_capacity","_crisp_sdl_stream_is_ready","_crisp_sdl_stream_lifecycle_address","_crisp_sdl_stream_write","_crisp_sdl_stream_write_slice","_crisp_sdl_stream_wait_space","_crisp_sdl_stream_close","_crisp_sdl_request_buffer","_crisp_sdl_request_state","_crisp_sdl_request_state_address","_crisp_sdl_request_submit","_crisp_sdl_request_revision","_crisp_sdl_request_bytes_buffer","_crisp_sdl_request_bytes_capacity","_crisp_sdl_test_push_event"]',
    '-lidbfs.js', '--js-library', join(root, 'sdl', 'web-audio-lifecycle.js'),
    '--js-library', join(root, 'sdl', 'web-fullscreen.js')
];
runCompiler([...objects, ...settings, '-o', join(work, 'crispbasic-sdl.js')]);

const cache = runTool(configCommand, ['CACHE'], {stdio: 'pipe'}).toString().trim();
const noticeSources = [
    {name: 'CrispBASIC', bytes: readFileSync(join(root, 'LICENSE'))},
    {name: 'BBCSDL', bytes: originalFiles.get('licence.txt')},
    ...toolchain.notices.map(notice => ({name: basename(notice.path), bytes: readFileSync(join(root, notice.path))})),
    ...[
        ['SDL2', 'ports/sdl2/SDL-release-2.28.4/LICENSE.txt'],
        ['SDL2_ttf', 'ports/sdl2_ttf/SDL_ttf-release-2.20.2/LICENSE.txt'],
        ['SDL2_net', 'ports/sdl2_net/SDL2_net-version_2/COPYING.txt'],
        ['FreeType', 'ports/freetype/FreeType-version_1/docs/FTL.TXT'],
        ['HarfBuzz', 'ports/harfbuzz/harfbuzz-3.2.0/COPYING'],
        ['zlib', 'ports/zlib/zlib-1.2.13/LICENSE']
    ].map(([name, path]) => ({name, bytes: readFileSync(join(cache, path))})),
    ...['include/stb_image.h', 'include/dr_mp3.h', 'src/SDL2_gfxPrimitives.c', 'src/SDL2_rotozoom.c']
        .map(path => ({name: basename(path) + ' source notices', bytes: originalFiles.get(path)}))
];
const notices = noticeSources.map(({name, bytes}, index) => {
    const path = `licenses/${index}-${name.replace(/[^A-Za-z0-9._-]/g, '_')}.txt`;
    writeFileSync(join(work, path), bytes);
    return {name, path};
});
const files = ['crispbasic-sdl.js', 'crispbasic-sdl.wasm', ...notices.map(notice => notice.path)].map(path => {
    const bytes = readFileSync(join(work, path));
    return {path, bytes: bytes.length, sha256: digest(bytes)};
});
for (const input of localSourceInputs) {
    if (digest(readFileSync(join(root, input.path))) !== input.sha256) {
        throw new Error('Local SDL web input changed during compilation: ' + input.path);
    }
}
for (const input of toolInputs) {
    if (digest(readFileSync(input.path)) !== input.sha256) {
        throw new Error('SDL web tool entry point changed during compilation: ' + input.path);
    }
}
writeFileSync(join(work, 'build.json'), JSON.stringify({
    schemaVersion: 1, hostABI: 1, format: 'crispbasic-sdl-web-runtime', backend: 'bbcsdl-sdl-wasm',
    upstreamCommit: lock.commit, compiler, compilerCommand, toolCommands, toolInputs,
    toolchain, settings, memoryFlags,
    sourceInputs: verified, localSourceInputs, module: 'crispbasic-sdl.js', wasm: 'crispbasic-sdl.wasm',
    files, notices, assets: [],
    capabilities: {
        graphics: true, sound: true, filesystem: 'browser-virtual', sys: 'upstream-wasm-wrapper-table',
        assembler: false, box2d: false, sharedMemory: true, requiresCrossOriginIsolation: true,
        interpreterDebug: {version: 4, enableEnvironment: 'CRISP_BASIC_DEBUG'},
        interpreterProfile: {version: 1, enableEnvironment: 'CRISP_BASIC_PROFILE'},
        vduStream: {version: 1, queueBytes: 65536, bytePreserving: true, readback: true},
        compiledGraphics: {version: 1, revision: 27, operations: 24, hostOSOperations: [40, 41, 42],
            displayOriginOperations: [55, 56], audioDeviceOperations: [57, 58, 59],
            displayTransformOperations: [60, 61], windowOperations: [62, 63],
            vduFieldOperations: [64, 65], programTransferOperation: 66, startupOperations: [67, 68, 69],
            paletteOperations: [70, 71], vduStatusOperation: 72, mouseCaptureOperation: 73, windowMatchOperation: 74, vduLocalOperation: 77, requestWakeup: true, maxArguments: 14,
            keyQueueOperations: [78, 79], vduMetricScopeOperation: 81, vduSnapshotOperation: 82,
            vduRegionOperations: [83, 84, 85], vduOriginOffsets: [0, 4],
            textPreparationOperations: [86, 87], textTextureOperations: [88, 89], keyExpansionOperation: 90,
            widthBatchOperation: 91, vduBackdropOperation: 92, maxTextBytes: 65536, maxResults: 4, ordered: true}
    },
    limitations: [
        'Upstream BBCSDL WebAssembly does not provide machine-code inline assembly, CALL or USR.',
        'Box2D231.o is not in the pinned upstream source tree; its SYS export is unavailable and fails explicitly.',
        'Operating system APIs and files are browser-local; native shared objects cannot be loaded.',
        'Fonts, BASIC libraries and application data are explicit bundle assets.'
    ]
}, null, 2) + '\n');
console.log('Built full SDL web runtime in ' + work);
