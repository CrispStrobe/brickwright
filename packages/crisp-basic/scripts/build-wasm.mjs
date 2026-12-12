#!/usr/bin/env node
// Build the restricted host with the real pinned BBCSDL WASM32 ABI. No SDL,
// native console, assembler, filesystem or dynamic-linker host is linked.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {patchWasmUpstream} from '../wasm/patch-upstream.mjs';
import {WASM_LOCAL_INPUTS, WASM_UPSTREAM_INPUTS} from '../wasm/build-inputs.mjs';
import {crc8BuildInputs, crc8Notices} from '../src/crisplib-json-package.mjs';
import {q8BuildInputs, q8Notices} from '../src/crisplib-json-package.mjs';
import {calendarBuildInputs, calendarNotices, hasDateValidation} from '../src/crisplib-json-package.mjs';
import {ceildivBuildInputs, ceildivNotices} from '../src/crisplib-json-package.mjs';
import {gcdBuildInputs, gcdNotices} from '../src/crisplib-json-package.mjs';
import {popcount16BuildInputs, popcount16Notices} from '../src/crisplib-json-package.mjs';
import {isqrtBuildInputs, isqrtNotices} from '../src/crisplib-json-package.mjs';
import {bcdDecodeBuildInputs, bcdDecodeNotices} from '../src/crisplib-json-package.mjs';
import {base64BuildInputs, base64Notices} from '../src/crisplib-json-package.mjs';
import {base64EncodeBuildInputs, base64EncodeNotices} from '../src/crisplib-json-package.mjs';
import {hexEncodeBuildInputs, hexEncodeNotices} from '../src/crisplib-json-package.mjs';
import {iniBuildInputs, iniNotices, jsonBuildInputs, jsonNotices} from '../src/crisplib-json-package.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const build = join(root, '.build');
const work = join(build, 'wasm');
const checkout = process.env.CRISP_BASIC_UPSTREAM ? resolve(process.env.CRISP_BASIC_UPSTREAM) : join(build, 'BBCSDL');
const lock = JSON.parse(readFileSync(join(root, 'upstream.lock.json'), 'utf8')).bbcSDL;
const toolchain = JSON.parse(readFileSync(join(root, 'wasm/toolchain.lock.json'), 'utf8')).emscripten;
const emcc = process.env.EMCC || 'emcc';
const crc8Root = process.env.CRISPLIB_CRC8_ROOT ? resolve(process.env.CRISPLIB_CRC8_ROOT) : null;
const q8Root = process.env.CRISPLIB_Q8_ROOT ? resolve(process.env.CRISPLIB_Q8_ROOT) : null;
const calendarRoot = process.env.CRISPLIB_CALENDAR_ROOT ? resolve(process.env.CRISPLIB_CALENDAR_ROOT) : null;
const ceildivRoot = process.env.CRISPLIB_CEILDIV_ROOT ? resolve(process.env.CRISPLIB_CEILDIV_ROOT) : null;
const gcdRoot = process.env.CRISPLIB_GCD_ROOT ? resolve(process.env.CRISPLIB_GCD_ROOT) : null;
const popcount16Root = process.env.CRISPLIB_POPCOUNT16_ROOT ? resolve(process.env.CRISPLIB_POPCOUNT16_ROOT) : null;
const isqrtRoot = process.env.CRISPLIB_ISQRT_ROOT ? resolve(process.env.CRISPLIB_ISQRT_ROOT) : null;
const bcdDecodeRoot = process.env.CRISPLIB_BCD_DECODE_ROOT ? resolve(process.env.CRISPLIB_BCD_DECODE_ROOT) : null;
const base64Root = process.env.CRISPLIB_BASE64_ROOT ? resolve(process.env.CRISPLIB_BASE64_ROOT) : null;
const base64EncodeRoot = process.env.CRISPLIB_BASE64_ENCODE_ROOT ? resolve(process.env.CRISPLIB_BASE64_ENCODE_ROOT) : null;
const hexEncodeRoot = process.env.CRISPLIB_HEX_ENCODE_ROOT ? resolve(process.env.CRISPLIB_HEX_ENCODE_ROOT) : null;
const crc8Inputs = crc8Root ? crc8BuildInputs(crc8Root) : [];
const q8Inputs = q8Root ? q8BuildInputs(q8Root) : [];
const calendarInputs = calendarRoot ? calendarBuildInputs(calendarRoot) : [];
const ceildivInputs = ceildivRoot ? ceildivBuildInputs(ceildivRoot) : [];
const gcdInputs = gcdRoot ? gcdBuildInputs(gcdRoot) : [];
const popcount16Inputs = popcount16Root ? popcount16BuildInputs(popcount16Root) : [];
const isqrtInputs = isqrtRoot ? isqrtBuildInputs(isqrtRoot) : [];
const bcdDecodeInputs = bcdDecodeRoot ? bcdDecodeBuildInputs(bcdDecodeRoot) : [];
const base64Inputs = base64Root ? base64BuildInputs(base64Root) : [];
const base64EncodeInputs = base64EncodeRoot ? base64EncodeBuildInputs(base64EncodeRoot) : [];
const hexEncodeInputs = hexEncodeRoot ? hexEncodeBuildInputs(hexEncodeRoot) : [];
const iniRoot = process.env.CRISPLIB_INI_ROOT ? resolve(process.env.CRISPLIB_INI_ROOT) : null;
const iniInputs = iniRoot ? iniBuildInputs(iniRoot) : [];
const jsonRoot = process.env.CRISPLIB_JSON_ROOT ? resolve(process.env.CRISPLIB_JSON_ROOT) : null;
const jsonInputs = jsonRoot ? jsonBuildInputs(jsonRoot) : [];
const selected = new Set(WASM_UPSTREAM_INPUTS);
const localSourceInputs = WASM_LOCAL_INPUTS.map(path => ({path,
    sha256: createHash('sha256').update(readFileSync(join(root, path))).digest('hex')}));

for (const folder of [work, join(work, 'src'), join(work, 'include'), join(build, 'tmp')]) {
    mkdirSync(folder, {recursive: true});
}
const env = {...process.env, TMPDIR: join(build, 'tmp')};
const run = (command, args, options = {}) => execFileSync(command, args, {
    cwd: work, env, stdio: 'inherit', ...options
});
let compiler, compilerCommand;
const runCompiler = (args, options = {}) => run(compilerCommand.executable, [...compilerCommand.args, ...args], options);
try {
    compilerCommand = resolveToolCommand(emcc, [], {env});
    compiler = runCompiler(['--version'], {stdio: 'pipe'}).toString().split('\n')[0];
} catch (error) {
    throw new Error('Install Emscripten 3.1.64 (the validated version), or set EMCC to emcc. ' + error.message);
}
if (!compiler.includes(' ' + toolchain.version + ' ')) {
    throw new Error(`This WASM build is qualified with Emscripten ${toolchain.version}; found ${compiler}. Update the toolchain lock and notices when qualifying a new SDK.`);
}
for (const notice of toolchain.notices) {
    const bytes = readFileSync(join(root, notice.path));
    if (createHash('sha256').update(bytes).digest('hex') !== notice.sha256) {
        throw new Error('Toolchain notice SHA-256 mismatch: ' + notice.path);
    }
}

if (!existsSync(join(checkout, '.git'))) {
    if (process.env.CRISP_BASIC_UPSTREAM) throw new Error('CRISP_BASIC_UPSTREAM must name a BBCSDL git checkout.');
    run('git', ['clone', '--filter=blob:none', '--no-checkout', lock.repository, checkout]);
}
const git = args => execFileSync('git', ['-C', checkout, ...args], {env, maxBuffer: 8 << 20});
try { git(['cat-file', '-e', lock.commit + '^{commit}']); }
catch { run('git', ['-C', checkout, 'fetch', 'origin', lock.commit]); }
if (git(['rev-parse', lock.commit + '^{commit}']).toString().trim() !== lock.commit) {
    throw new Error('BBCSDL commit verification failed.');
}
const verified = [];
for (const file of lock.files) {
    if (!selected.has(file.path)) continue;
    const bytes = git(['show', lock.commit + ':' + file.path]);
    const digest = createHash('sha256').update(bytes).digest('hex');
    if (digest !== file.sha256) throw new Error('BBCSDL SHA-256 mismatch: ' + file.path);
    const destination = join(work, file.path === 'bin/wasm/BBC.h' ? 'include/BBC.h' : file.path);
    mkdirSync(dirname(destination), {recursive: true});
    writeFileSync(destination, patchWasmUpstream(file.path, bytes.toString('utf8')));
    verified.push(file);
    selected.delete(file.path);
}
if (selected.size) throw new Error('WASM source inputs missing from lock: ' + [...selected].join(', '));

const objects = [];
const includes = ['-I', join(work, 'include'), '-I', join(root, 'wasm')];
// BBCSDL's wasm32 ABI represents heap addresses as offsets from zero. Tell
// LLVM that these pointers may alias ordinary linear-memory pointers: without
// this flag it changes overlapping memmove calls into memcpy (string corruption).
const memoryFlags = ['-fno-delete-null-pointer-checks'];
if (crc8Root) includes.push('-DCRISPLIB_CRC8=1', '-I', crc8Root, '-I', join(crc8Root, 'include'));
if (q8Root) includes.push('-DCRISPLIB_Q8=1', '-I', q8Root, '-I', join(q8Root, 'include'));
if (calendarRoot) includes.push('-DCRISPLIB_CALENDAR=1', '-I', calendarRoot, '-I', join(calendarRoot, 'include'));
if (ceildivRoot) includes.push('-DCRISPLIB_CEILDIV=1', '-I', ceildivRoot, '-I', join(ceildivRoot, 'include'));
if (gcdRoot) includes.push('-DCRISPLIB_GCD=1', '-I', gcdRoot, '-I', join(gcdRoot, 'include'));
if (popcount16Root) includes.push('-DCRISPLIB_POPCOUNT16=1', '-I', popcount16Root, '-I', join(popcount16Root, 'include'));
if (isqrtRoot) includes.push('-DCRISPLIB_ISQRT=1', '-I', isqrtRoot, '-I', join(isqrtRoot, 'include'));
if (bcdDecodeRoot) includes.push('-DCRISPLIB_BCD_DECODE=1', '-I', bcdDecodeRoot, '-I', join(bcdDecodeRoot, 'include'));
if (base64Root) includes.push('-DCRISPLIB_BASE64=1', '-I', base64Root, '-I', join(base64Root, 'include'));
if (base64EncodeRoot) includes.push('-DCRISPLIB_BASE64_ENCODE=1', '-I', base64EncodeRoot, '-I', join(base64EncodeRoot, 'include'));
if (hexEncodeRoot) includes.push('-DCRISPLIB_HEX_ENCODE=1', '-I', hexEncodeRoot, '-I', join(hexEncodeRoot, 'include'));
if (iniRoot) includes.push('-DCRISPLIB_INI=1', '-I', iniRoot, '-I', join(iniRoot, 'include'));
if (jsonRoot) includes.push('-DCRISPLIB_JSON=1', '-I', jsonRoot, '-I', join(jsonRoot, 'include'));
for (const name of ['bbmain', 'bbexec', 'bbeval', 'bbdata_wasm32']) {
    const object = join(work, name + '.o');
    // Keep default math semantics: WASM uses binary64 while native x86-64 uses
    // extended precision. Differential fixtures use explicit expected anchors.
    runCompiler(['-O2', '-Wall', ...memoryFlags, ...includes, '-c', join(work, 'src', name + '.c'), '-o', object]);
    objects.push(object);
}
for (const name of ['crispbasic', 'emscripten-host']) {
    const object = join(work, name + '.o');
    runCompiler(['-O2', '-Wall', '-Wextra', ...memoryFlags, ...includes, '-c', join(root, 'wasm', name + '.c'), '-o', object]);
    objects.push(object);
}
if (crc8Root) {
    const object = join(work, 'crisplib-crc8.o');
    runCompiler(['-O2', ...includes, '-c', join(crc8Root, 'c/core/crc8.c'), '-o', object]);
    objects.push(object);
}
if (q8Root) {
    const object = join(work, 'crisplib-q8.o');
    runCompiler(['-O2', ...includes, '-c', join(q8Root, 'c/core/q8.c'), '-o', object]);
    objects.push(object);
}
if (calendarRoot) {
    const object = join(work, 'crisplib-calendar.o');
    runCompiler(['-O2', ...includes, '-c', join(calendarRoot, 'c/core/calendar.c'), '-o', object]);
    objects.push(object);
}
if (ceildivRoot) {
    const object = join(work, 'crisplib-ceildiv.o');
    runCompiler(['-O2', ...includes, '-c', join(ceildivRoot, 'c/core/ceildiv.c'), '-o', object]);
    objects.push(object);
}
if (gcdRoot) {
    const object = join(work, 'crisplib-gcd.o');
    runCompiler(['-O2', ...includes, '-c', join(gcdRoot, 'c/core/gcd.c'), '-o', object]);
    objects.push(object);
}
if (popcount16Root) {
    const object = join(work, 'crisplib-popcount16.o');
    runCompiler(['-O2', ...includes, '-c', join(popcount16Root, 'c/core/popcount16.c'), '-o', object]);
    objects.push(object);
}
if (isqrtRoot) {
    const object = join(work, 'crisplib-isqrt.o');
    runCompiler(['-O2', ...includes, '-c', join(isqrtRoot, 'c/core/isqrt.c'), '-o', object]);
    objects.push(object);
}
if (bcdDecodeRoot) {
    const object = join(work, 'crisplib-bcd_decode.o');
    runCompiler(['-O2', ...includes, '-c', join(bcdDecodeRoot, 'c/core/bcd_decode.c'), '-o', object]);
    objects.push(object);
}
if (base64Root) {
    const object = join(work, 'crisplib-base64.o');
    runCompiler(['-O2', ...includes, '-c', join(base64Root, 'c/core/base64.c'), '-o', object]);
    objects.push(object);
}
if (base64EncodeRoot) {
    const object = join(work, 'crisplib-base64-encode.o');
    runCompiler(['-O2', ...includes, '-c', join(base64EncodeRoot, 'c/core/base64_encode.c'), '-o', object]);
    objects.push(object);
}
if (hexEncodeRoot) {
    const object = join(work, 'crisplib-hex-encode.o');
    runCompiler(['-O2', ...includes, '-c', join(hexEncodeRoot, 'c/core/hex_encode.c'), '-o', object]);
    objects.push(object);
}
if (iniRoot) {
    const object = join(work, 'crisplib-ini.o');
    runCompiler(['-O2', ...includes, '-c', join(iniRoot, 'c/core/ini.c'), '-o', object]);
    objects.push(object);
}
if (jsonRoot) {
    const object = join(work, 'crisplib-json.o');
    runCompiler(['-O2', ...includes, '-c', join(jsonRoot, 'c/core/json.c'), '-o', object]);
    objects.push(object);
}
const output = join(work, 'crispbasic.mjs');
const settings = [
    '-O2', '--no-entry',
    '-sMODULARIZE=1', '-sEXPORT_ES6=1', '-sENVIRONMENT=web,worker,node',
    '-sASYNCIFY=1', '-sASYNCIFY_STACK_SIZE=1048576',
    '-sSTACK_SIZE=2097152', '-sINITIAL_MEMORY=67108864', '-sALLOW_MEMORY_GROWTH=0',
    '-sFILESYSTEM=0', '-sDYNAMIC_EXECUTION=0', '-sALLOW_TABLE_GROWTH=0',
    '-sASSERTIONS=1', '-sSTACK_OVERFLOW_CHECK=2', '-sABORTING_MALLOC=0',
    '-sEXPORTED_FUNCTIONS=' + JSON.stringify(['_crisp_run', '_crisp_simulation_abi', '_malloc', '_free',
        ...(crc8Root ? ['_crisp_crc8_abi'] : []),
        ...(q8Root ? ['_crisp_q8_abi'] : []),
        ...(calendarRoot ? ['_crisp_calendar_abi'] : []),
        ...(hasDateValidation(calendarInputs) ? ['_crisp_date_valid_abi'] : []),
        ...(ceildivRoot ? ['_crisp_ceildiv_abi'] : []),
        ...(gcdRoot ? ['_crisp_gcd_abi'] : []),
        ...(popcount16Root ? ['_crisp_popcount16_abi'] : []),
        ...(isqrtRoot ? ['_crisp_isqrt_abi'] : []),
        ...(bcdDecodeRoot ? ['_crisp_bcd_decode_abi'] : []),
        ...(base64Root ? ['_crisp_base64_abi'] : []),
        ...(base64EncodeRoot ? ['_crisp_base64_encode_abi'] : []),
        ...(hexEncodeRoot ? ['_crisp_hex_encode_abi'] : []),
        ...(iniRoot ? ['_crisp_ini_abi'] : []),
        ...(jsonRoot ? ['_crisp_json_abi'] : [])]),
    '-sEXPORTED_RUNTIME_METHODS=["ccall"]'
];
runCompiler([...objects, ...settings, '-o', output]);

// Reviewable import manifest: adding host powers must be an explicit change.
const binary = readFileSync(join(work, 'crispbasic.wasm'));
const module = await WebAssembly.compile(binary);
const imports = WebAssembly.Module.imports(module);
const allowed = new Set([
    'crisp_host_output', 'crisp_host_input_event', '__asyncjs__crisp_host_read_byte',
    '__asyncjs__crisp_host_sleep_ms', '__asyncjs__crisp_host_simulation_request',
    'crisp_host_now_ms', 'crisp_host_error', 'crisp_host_exit',
    '__asyncjs__crisp_host_sound', 'crisp_host_envelope', 'crisp_host_sound_free', 'crisp_host_sound_off',
    '_emscripten_throw_longjmp', '_emscripten_memcpy_js', 'emscripten_resize_heap',
    '__handle_stack_overflow',
    'invoke_v', 'invoke_vi', 'invoke_vii', 'invoke_viii', 'invoke_viiii',
    'invoke_i', 'invoke_ii', 'invoke_iii', 'invoke_iiii', 'invoke_iiiiiii',
    'invoke_j', 'invoke_ji'
]);
const unexpected = imports.filter(entry => entry.kind !== 'function' ||
    entry.module !== 'env' || !allowed.has(entry.name));
if (unexpected.length) throw new Error('Unexpected WASM host import(s): ' + JSON.stringify(unexpected));
writeFileSync(join(work, 'BBCSDL-LICENSE.txt'), readFileSync(join(work, 'licence.txt')));
mkdirSync(join(work, 'licenses'), {recursive: true});
for (const notice of toolchain.notices) {
    writeFileSync(join(work, 'licenses', notice.path.split('/').at(-1)), readFileSync(join(root, notice.path)));
}
if (crc8Root) {
    crc8BuildInputs(crc8Root);
    for (const [name, path] of Object.entries(crc8Notices))
        writeFileSync(join(work, 'licenses', name), readFileSync(join(crc8Root, path)));
}
if (q8Root) {
    q8BuildInputs(q8Root);
    for (const [name, path] of Object.entries(q8Notices))
        writeFileSync(join(work, 'licenses', name), readFileSync(join(q8Root, path)));
}
if (calendarRoot) {
    calendarBuildInputs(calendarRoot);
    for (const [name, path] of Object.entries(calendarNotices))
        writeFileSync(join(work, 'licenses', name), readFileSync(join(calendarRoot, path)));
}
if (ceildivRoot) {
    ceildivBuildInputs(ceildivRoot);
    for (const [name, path] of Object.entries(ceildivNotices))
        writeFileSync(join(work, 'licenses', name), readFileSync(join(ceildivRoot, path)));
}
if (gcdRoot) {
    gcdBuildInputs(gcdRoot);
    for (const [name, path] of Object.entries(gcdNotices))
        writeFileSync(join(work, 'licenses', name), readFileSync(join(gcdRoot, path)));
}
if (popcount16Root) {
    popcount16BuildInputs(popcount16Root);
    for (const [name, path] of Object.entries(popcount16Notices))
        writeFileSync(join(work, 'licenses', name), readFileSync(join(popcount16Root, path)));
}
if (isqrtRoot) {
    isqrtBuildInputs(isqrtRoot);
    for (const [name, path] of Object.entries(isqrtNotices))
        writeFileSync(join(work, 'licenses', name), readFileSync(join(isqrtRoot, path)));
}
if (bcdDecodeRoot) {
    bcdDecodeBuildInputs(bcdDecodeRoot);
    for (const [name, path] of Object.entries(bcdDecodeNotices))
        writeFileSync(join(work, 'licenses', name), readFileSync(join(bcdDecodeRoot, path)));
}
if (base64Root) {
    base64BuildInputs(base64Root);
    for (const [name, path] of Object.entries(base64Notices))
        writeFileSync(join(work, 'licenses', name), readFileSync(join(base64Root, path)));
}
if (base64EncodeRoot) {
    base64EncodeBuildInputs(base64EncodeRoot);
    for (const [name, path] of Object.entries(base64EncodeNotices))
        writeFileSync(join(work, 'licenses', name), readFileSync(join(base64EncodeRoot, path)));
}
if (hexEncodeRoot) {
    hexEncodeBuildInputs(hexEncodeRoot);
    for (const [name, path] of Object.entries(hexEncodeNotices))
        writeFileSync(join(work, 'licenses', name), readFileSync(join(hexEncodeRoot, path)));
}
if (iniRoot) {
    iniBuildInputs(iniRoot);
    for (const [name, path] of Object.entries(iniNotices))
        writeFileSync(join(work, 'licenses', name), readFileSync(join(iniRoot, path)));
}
if (jsonRoot) {
    jsonBuildInputs(jsonRoot);
    for (const [name, path] of Object.entries(jsonNotices))
        writeFileSync(join(work, 'licenses', name), readFileSync(join(jsonRoot, path)));
}
for (const input of localSourceInputs) {
    if (createHash('sha256').update(readFileSync(join(root, input.path))).digest('hex') !== input.sha256) {
        throw new Error('Local WASM build input changed during compilation: ' + input.path);
    }
}
writeFileSync(join(work, 'build.json'), JSON.stringify({
    schemaVersion: 1, backend: 'bbcsdl-wasm', upstreamCommit: lock.commit,
    compiler, compilerCommand, settings, memoryFlags, sourceInputs: verified, toolchain, imports,
    localSourceInputs, ...(iniRoot ? {crisplibIniInputs: iniInputs} : {}),
    ...(crc8Root ? {crisplibCRC8Inputs: crc8Inputs} : {}),
    ...(q8Root ? {crisplibQ8Inputs: q8Inputs} : {}),
    ...(calendarRoot ? {crisplibCalendarInputs: calendarInputs} : {}),
    ...(ceildivRoot ? {crisplibCeildivInputs: ceildivInputs} : {}),
    ...(gcdRoot ? {crisplibGcdInputs: gcdInputs} : {}),
    ...(popcount16Root ? {crisplibPopcount16Inputs: popcount16Inputs} : {}),
    ...(isqrtRoot ? {crisplibIsqrtInputs: isqrtInputs} : {}),
    ...(bcdDecodeRoot ? {crisplibBcdDecodeInputs: bcdDecodeInputs} : {}),
    ...(base64Root ? {crisplibBase64Inputs: base64Inputs} : {}),
    ...(base64EncodeRoot ? {crisplibBase64EncodeInputs: base64EncodeInputs} : {}),
    ...(hexEncodeRoot ? {crisplibHexEncodeInputs: hexEncodeInputs} : {}),
    ...(jsonRoot ? {crisplibJsonInputs: jsonInputs} : {}),
    moduleSha256: createHash('sha256').update(readFileSync(output)).digest('hex'),
    wasmSha256: createHash('sha256').update(binary).digest('hex')
}, null, 2) + '\n');
console.log('Built ' + output + ' and crispbasic.wasm');
