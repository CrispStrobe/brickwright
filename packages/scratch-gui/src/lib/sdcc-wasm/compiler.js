/** SDCC 4.5.0 mcs51 toolchain in four single-threaded WASM stages. */
import {addCLineRecords, buildSymbolTable} from './symtab.js';
import {sdccListingRows} from '../code-debug-info.js';

import {GPL_TOOLCHAIN_ORIGIN, getToolchainMode, cachedResolver, cachedSupplement} from './toolchain-source.js';

/**
 * Where to load the toolchain from.
 *
 * `dev` keeps the old in-build path for a web build that still copies the
 * files. Every other mode reads the GPL origin, because these binaries are not
 * in this app any more — see toolchain-source.js for why.
 */
const documentBase = () =>
    (typeof document === 'undefined' ? null : (document.baseURI || null));

async function toolchainSource () {
    if (getToolchainMode() === 'dev') return [documentBase(), null];

    // THE DEFAULT'S DOMAIN. `online` is the right answer in a BROWSER, where the
    // question is what we are allowed to SHIP to a user. Under Node there is no
    // bundle, no user and no store, and the harness stages the toolchain on disk
    // and points document.baseURI at it (scripts/smoke-debugger.mjs symlinks
    // static/sdcc-wasm -> src/lib/sdcc-wasm/dist). Resolving `online` there sent
    // a disk-backed harness at a network origin; CI caught it on run
    // 34160645833 as a red debugger smoke. One value whose correct answer
    // differs by domain, resolved in one place that only knew about one domain
    // — the same shape as the two competing compiler settings.
    if (IS_NODE) {
        const base = documentBase();
        if (!base) {
            throw new Error(
                'SDCC toolchain: running under Node with no document.baseURI, so there ' +
                'is no staged build to load from. A Node caller must stage the toolchain ' +
                'and set document.baseURI (see scripts/smoke-debugger.mjs); this path ' +
                'deliberately does NOT reach the network.');
        }
        return [base, null];
    }
    return [GPL_TOOLCHAIN_ORIGIN, await cachedResolver(GPL_TOOLCHAIN_ORIGIN)];
}

const LOCAL_TARGETS = Object.freeze({
    stc12c5a60s2: {iram: 0x100, xram: 0x400, code: 0xf000},
    stc12c5a16s2: {iram: 0x100, xram: 0x400, code: 0x4000},
    stc15f2k60s2: {iram: 0x100, xram: 0x700, code: 0xf000},
    // 512 B of SRAM in total (STC15 manual, selection table): 256 B internal + 256 B xdata.
    stc15w408as: {iram: 0x100, xram: 0x100, code: 0x2000},
    stc89c52rc: {iram: 0x100, xram: 0x100, code: 0x2000}
});
let loaded = null;

export function localTargetSupported (target) {
    return Object.prototype.hasOwnProperty.call(LOCAL_TARGETS, String(target || '').toLowerCase());
}

const decodeBase64 = text => {
    const raw = atob(text);
    return Uint8Array.from(raw, c => c.charCodeAt(0));
};

const IS_NODE = typeof process === 'object' && typeof process?.versions?.node === 'string';

/**
 * Load one Emscripten glue module.
 *
 * The browser — the only environment production runs in — takes the `import()`
 * of the webpack-ignored URL, exactly as before.
 *
 * Node cannot: the shipped glue is an ES module whose Emscripten body still
 * expects the CommonJS scope (`require`, `__dirname`) that its Node branch
 * uses to reach `fs`, so `import()` of it throws `require is not defined`
 * before a single stage runs. Execute the SAME source as CommonJS instead —
 * byte-for-byte the program the browser runs, minus only the trailing
 * `export default`. This is the trick test/wasm-compiler-integration.test.mjs
 * already proves against this exact toolchain; hoisting it in here is what
 * lets scripts/smoke-debugger.mjs drive the real `compile()` entry point
 * rather than a hand-built toolchain of its own.
 */
/**
 * The runtime pack, read the way the glue beside it is already read.
 *
 * `importGlue` has had a Node branch since it was written, because `import()` of
 * a file path is not the same thing in Node as in a browser. `fetch` has the
 * same split and did not have the branch: Node's fetch rejects `file://`
 * outright, so every Node caller had to stub a fetch that could read a file —
 * the smoke harness does exactly that. That made the Node path work only for
 * callers who knew the trick, which the command line did not, and the symptom
 * was "fetch failed" with nothing naming a file.
 */
async function readRuntimePack (url) {
    if (!IS_NODE || !url.startsWith('file:')) return fetch(url);
    const [{readFile}, {fileURLToPath}] = await Promise.all([
        import(/* webpackIgnore: true */ 'node:fs/promises'),
        import(/* webpackIgnore: true */ 'node:url')
    ]);
    const text = await readFile(fileURLToPath(url), 'utf8');
    return {ok: true, status: 200, json: async () => JSON.parse(text)};
}

async function importGlue (url) {
    if (!IS_NODE) return import(/* webpackIgnore: true */ url);
    const [{readFile}, {createRequire}, {dirname}, {fileURLToPath}] = await Promise.all([
        import(/* webpackIgnore: true */ 'node:fs/promises'),
        import(/* webpackIgnore: true */ 'node:module'),
        import(/* webpackIgnore: true */ 'node:path'),
        import(/* webpackIgnore: true */ 'node:url')
    ]);
    const file = url.startsWith('file:') ? fileURLToPath(url) : url;
    const source = await readFile(file, 'utf8');
    const module = {exports: {}};
    Function('module', 'exports', 'require', '__filename', '__dirname',
        source.replace(/export default createSDCC;\s*$/, ''))(
        module, module.exports, createRequire(file), file, dirname(file));
    return module.exports;
}

async function loadToolchain (base, resolveOverride = null) {
    if (loaded) return loaded;
    loaded = (async () => {
        // The resolver may hand back blob: URLs from Cache Storage, which is the
        // only way the glue survives offline — `import()` does not consult the
        // cache, so a patched fetch would cache the .wasm and still reach for
        // the network for the .js.
        const resolve = resolveOverride || (name => new URL(`static/sdcc-wasm/${name}`, base).href);
        const [cc1, sdcc, sdas, sdld, response] = await Promise.all([
            importGlue(resolve('cc1.js')),
            importGlue(resolve('sdcc.js')),
            importGlue(resolve('sdas8051.js')),
            importGlue(resolve('sdld.js')),
            readRuntimePack(resolve('runtime.json'))
        ]);
        if (!response.ok) throw new Error(`runtime.json returned ${response.status}`);
        const packed = await response.json();
        if (packed.format !== 1 || !packed.files) throw new Error('unsupported SDCC runtime pack');
        const runtime = new Map(Object.entries(packed.files).map(([name, data]) => [name, decodeBase64(data)]));
        for (const name of ['/lib/small/mcs51.lib', '/lib/small/libsdcc.lib', '/include/mcs51/stc12.h']) {
            if (!runtime.has(name)) throw new Error(`SDCC runtime pack is missing ${name}`);
        }
        return {factories: [cc1, sdcc, sdas, sdld].map(m => m.default || m), runtime, resolve};
    })();
    try { return await loaded; } catch (e) { loaded = null; throw e; }
}

function mkdirp (FS, name) {
    let current = '';
    for (const part of name.split('/').filter(Boolean)) {
        current += `/${part}`;
        try { FS.mkdir(current); } catch { /* exists */ }
    }
}
function populateRuntime (FS, runtime) {
    for (const [name, bytes] of runtime) {
        mkdirp(FS, name.slice(0, name.lastIndexOf('/')));
        FS.writeFile(name, bytes);
    }
}
async function runTool (factory, name, args, resolve, setup, stdinBytes = null) {
    if (typeof factory !== 'function') throw new Error(`${name}.js did not export a module factory`);
    const errors = [];
    const note = line => { if (!errors.includes(line)) errors.push(line); };
    const module = await factory({
        noExitRuntime: true,
        thisProgram: name,
        arguments: args,
        locateFile: file => resolve(file),
        preRun: [M => {
            setup?.(M.FS);
            if (stdinBytes) {
                // SDCC's c1mode rewinds stdin. A MEMFS regular file works in both
                // Chromium and Node; Emscripten's callback device reports EOF in
                // Chromium and cannot provide seek semantics.
                mkdirp(M.FS, '/work');
                M.FS.writeFile('/work/main.i', stdinBytes);
                if (!M.FS.init.initialized) M.FS.init();
                const stdin = M.FS.getStream ? M.FS.getStream(0) : M.FS.streams[0];
                if (stdin) M.FS.close(stdin);
                // c1mode can reopen the standard-input pathname rather than
                // retaining fd 0. Point that pathname at the same regular file;
                // otherwise Chromium reopens Emscripten's prompt-backed TTY.
                M.FS.unlink('/dev/stdin');
                M.FS.symlink('/work/main.i', '/dev/stdin');
                const input = M.FS.open('/work/main.i', 'r');
                if (input.fd !== 0) throw new Error(`expected compiler input on fd 0, got ${input.fd}`);
                M.FS.chdir('/work');
            }
        }],
        // THE COMPILER'S OWN DIAGNOSIS, WHICH THIS HARNESS WAS THROWING AWAY.
        //
        // Emscripten's default exit path throws ExitStatus, and it unwinds
        // before the buffered stderr is flushed. So a stage that DID diagnose
        // the program and then exit(1) — the ordinary way a compiler reports a
        // bad program — arrived here with `errors` empty, and the only thing
        // the app could say was "compiler produced no /work/main.asm". Measured
        // on the app's own generated C: with these two handlers the same run
        // reports `error 20: Undefined identifier 'bw_calm'` and
        // `error 9: FATAL Compiler Internal Error in file 'SDCCast.c' line
        // number '3528'`, which is the whole answer; without them, nothing.
        //
        // Taking the exit rather than letting it throw is also what keeps the
        // module object readable afterwards, so `readRequired` can still list
        // the working directory and say what the stage did produce.
        onAbort: why => note(`aborted: ${why}`),
        quit: (status, e) => {
            // Called more than once when the exit is followed by a trap, so
            // each distinct line is kept once: a message that repeats itself
            // reads like two failures.
            if (status) note(`${name} exited with status ${status}`);
            if (e && e.message && !/^Program terminated/.test(e.message)) {
                note(`${name}: ${e.message}`);
            }
        },
        print: () => {}, printErr: text => errors.push(String(text))
    });
    return {module, errors};
}
function readRequired (FS, name, stage, errors = []) {
    try { return FS.readFile(name); } catch {
        const detail = errors.filter(Boolean).slice(-6).join(' | ');
        const list = dir => {
            try { return FS.readdir(dir).filter(entry => entry !== '.' && entry !== '..').join(','); }
            catch { return '-'; }
        };
        throw new Error(`${stage} produced no ${name}${detail ? `: ${detail}` : ''} ` +
            `(root=${list('/')}; work=${list('/work')})`);
    }
}

// A stage can report a fatal error and still leave its output file behind:
// a preprocessor that cannot find a header writes a truncated .i, and SDCC
// then compiles an empty translation unit into a 12-byte image that "works".
// Diagnostics, not file presence, decide whether a stage succeeded.
const STAGE_ERROR = /(?:^|\s)(?:fatal )?error(?: \d+)?:/i;
function requireNoErrors (stage, errors) {
    const failures = errors.filter(line => STAGE_ERROR.test(line));
    if (failures.length) throw new Error(`${stage} reported: ${failures.slice(0, 4).join(' | ')}`);
}

export function linkerScript (limits = LOCAL_TARGETS.stc12c5a60s2, {model = 'small', xramLoc = 1} = {}) {
    const xseg = `0x${xramLoc.toString(16)}`;
    return [
        '-muwx', '-i /work/main.ihx', '-M',
        `-I 0x${limits.iram.toString(16)}`, `-X 0x${limits.xram.toString(16)}`,
        `-C 0x${limits.code.toString(16)}`, '-y',
        '-b HOME = 0x0000', `-b XSEG = ${xseg}`, `-b PSEG = ${xseg}`,
        '-b ISEG = 0x0000', '-b BSEG = 0x0000',
        `-k /lib/${model}`, '-l mcs51', '-l libsdcc', '-l libint', '-l liblong', '-l libfloat',
        '/work/main.rel', '', '-e', ''
    ].join('\n');
}
function bytesToBase64 (bytes) {
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
}

/**
 * Convert SDCC's relocated, source-interleaved .rst text into the listing
 * contract consumed by the Code tab. Unlike main.asm, .rst addresses have
 * passed through the linker and therefore describe the image the user runs.
 */
export function listingFromRst (text) {
    const asm = String(text || '');
    // Only byte-carrying rows are code. Equates and labels also print an
    // address; reading those as code attributed vectors and label-only lines
    // to whichever C comment came last.
    const lineMap = sdccListingRows(asm).map(({addr, file, path, line}) => ({addr, file, path, line}));
    if (!asm.trim()) throw new Error('linker produced an empty relocated listing');
    if (!lineMap.length) throw new Error('relocated listing contains no source/address mappings');
    return {asm, lineMap, format: 'sdcc', v: 1};
}

export async function compileWithToolchain (code, {target = 'stc12c5a60s2', symbols = false,
    disassemble = false, fosc = 11059200, model = 'small', xramLoc = 1, sources = {}} = {}, toolchain) {
    const normalized = String(target).toLowerCase();
    if (!localTargetSupported(normalized)) return {success: false, unsupported: true,
        error: `the local compiler supports 8051 targets only; '${target}' needs the hosted toolchain`};
    try {
        const {factories, runtime, resolve} = toolchain;
        if (!['small', 'large'].includes(model)) throw new Error(`unsupported memory model '${model}'`);
        if (!runtime.has(`/lib/${model}/mcs51.lib`)) {
            throw new Error(`this SDCC package has no ${model}-model libraries; update the toolchain`);
        }
        if (!Number.isSafeInteger(xramLoc) || xramLoc < 0 || xramLoc >= LOCAL_TARGETS[normalized].xram) {
            throw new Error(`xram location 0x${Number(xramLoc).toString(16)} is outside this part's xram`);
        }
        const modelFlag = `--model-${model}`;
        const source = new TextEncoder().encode(code);
        const cppArgs = [
            '-E', '-quiet', '-nostdinc', '-Wall', '-std=c11', '-D__SDCC_CHAR_UNSIGNED',
            `-D__SDCC_MODEL_${model.toUpperCase()}`, '-D__SDCC_FLOAT_REENT', '-D__SDCCCALL=0', '-D__SDCC=4_5_0',
            '-D__SDCC_VERSION_MAJOR=4', '-D__SDCC_VERSION_MINOR=5', '-D__SDCC_VERSION_PATCH=0',
            '-DSDCC=450', '-D__SDCC_REVISION=15242', '-D__SDCC_mcs51', '-D__STDC_NO_COMPLEX__=1',
            '-D__STDC_NO_THREADS__=1', '-D__STDC_NO_ATOMICS__=1', '-D__STDC_NO_VLA__=1',
            '-D__STDC_ISO_10646__=201409L', '-D__STDC_UTF_16__=1', '-D__STDC_UTF_32__=1',
            '-D__SIZEOF_FLOAT__=4', '-D__SIZEOF_DOUBLE__=4', '-D__SDCC_BITINT_MAXWIDTH=64',
            `-DFOSC_HZ=${Math.round(fosc)}UL`, '-isystem', '/include/mcs51', '-isystem', '/include',
            '-o', '/work/main.i', '/work/main.c'
        ];
        const cpp = await runTool(factories[0], 'cc1', cppArgs, resolve, FS => {
            populateRuntime(FS, runtime); mkdirp(FS, '/work'); FS.writeFile('/work/main.c', source);
        });
        const preprocessed = readRequired(cpp.module.FS, '/work/main.i', 'preprocessor', cpp.errors);
        requireNoErrors('preprocessor', cpp.errors);

        const cc = await runTool(factories[1], 'sdcc', [
            '--c1mode', '-mmcs51', modelFlag, ...(symbols ? ['--debug'] : []), '-o', 'main.asm'
        ], resolve, FS => {
            populateRuntime(FS, runtime); mkdirp(FS, '/work');
            // Debug codegen follows the preprocessor's #line markers back to the
            // original file. Keep it in this stage's isolated MEMFS so SDCC can
            // emit C-line records instead of "No such file" assembly comments.
            FS.writeFile('/work/main.c', source);
            // Files a lowering's #line directives name (e.g. the authored
            // BASIC), so codegen can attribute and quote those lines too.
            for (const [path, text] of Object.entries(sources || {})) {
                if (!/^\/work\/[A-Za-z0-9._-]+$/.test(path)) throw new Error(`unsupported source path ${path}`);
                FS.writeFile(path, new TextEncoder().encode(String(text)));
            }
        }, preprocessed);
        let asm = new TextDecoder().decode(readRequired(cc.module.FS, '/work/main.asm', 'compiler', cc.errors));
        requireNoErrors('compiler', cc.errors);
        if (!asm.includes('.optsdcc')) asm = asm.replace(/^(\s*\.module\s+\S+)/m,
            `$1\n\t.optsdcc -mmcs51 ${modelFlag}${symbols ? ' --debug' : ''}`);
        const adbPath = ['/main.adb', '/work/main.adb'].find(name => cc.module.FS.analyzePath(name).exists);
        const adb = symbols && adbPath ? cc.module.FS.readFile(adbPath) : null;

        const assembler = await runTool(factories[2], 'sdas8051', [
            symbols ? '-plosgffwy' : '-plosgffw', '/work/main.rel', '/work/main.asm'
        ], resolve, FS => {
            mkdirp(FS, '/work'); FS.writeFile('/work/main.asm', asm);
            if (adb) FS.writeFile('/work/main.adb', adb);
        });
        const rel = readRequired(assembler.module.FS, '/work/main.rel', 'assembler', assembler.errors);
        const optional = {};
        for (const ext of ['lst', 'sym', 'adb']) {
            const name = `/work/main.${ext}`;
            if (assembler.module.FS.analyzePath(name).exists) optional[ext] = assembler.module.FS.readFile(name);
        }

        const linker = await runTool(factories[3], 'sdld', ['-nf', '/work/main.lk'], resolve, FS => {
            populateRuntime(FS, runtime); mkdirp(FS, '/work'); FS.writeFile('/work/main.rel', rel);
            FS.writeFile('/work/main.lk', linkerScript(LOCAL_TARGETS[normalized], {model, xramLoc}));
            for (const [ext, bytes] of Object.entries(optional)) FS.writeFile(`/work/main.${ext}`, bytes);
        });
        const ihx = readRequired(linker.module.FS, '/work/main.ihx', 'linker', linker.errors);
        const result = {success: true, hex: new TextDecoder().decode(ihx), base64: bytesToBase64(ihx),
            bytes: ihx.length, filename: 'firmware.ihx', format: 'ihx', f_cpu: fosc};
        if (disassemble) {
            const rst = new TextDecoder().decode(
                readRequired(linker.module.FS, '/work/main.rst', 'linker listing'));
            result.listing = listingFromRst(rst);
            // Kept for the v0 consumer while every call site moves to listing.
            result.disassembly = result.listing.asm;
        }
        if (symbols) {
            let cdb = '';
            try {
                cdb = new TextDecoder().decode(readRequired(linker.module.FS, '/work/main.cdb', 'debug linker'));
                cdb = addCLineRecords(cdb, asm);
                result.symbols = buildSymbolTable(cdb, code, {fosc, device: normalized});
                result.symbols_error = null;
            } catch (e) {
                result.symbols = null;
                result.symbols_error = `local symbol extraction failed: ${e.message}`;
            }
        }
        return result;
    } catch (e) {
        return {success: false, error: `local WASM compilation failed: ${e.message}`};
    }
}

const LARGE_MODEL_SUPPLEMENT = 'runtime-large.json';

/** Merge a verified supplement pack into the runtime; never replace a member. */
export function mergeRuntimeSupplement (runtime, packed) {
    if (packed?.format !== 1 || !packed.files || packed.supplements !== 'runtime.json') {
        throw new Error('unsupported SDCC runtime supplement');
    }
    for (const [name, data] of Object.entries(packed.files)) {
        if (!runtime.has(name)) runtime.set(name, decodeBase64(data));
    }
    return runtime;
}

async function ensureLargeModel (toolchain, base, cached) {
    if (toolchain.runtime.has('/lib/large/mcs51.lib')) return;
    let packed;
    if (cached) {
        packed = JSON.parse(new TextDecoder().decode(await cachedSupplement(LARGE_MODEL_SUPPLEMENT)));
    } else {
        const response = await readRuntimePack(new URL(`static/sdcc-wasm/${LARGE_MODEL_SUPPLEMENT}`, base).href);
        if (!response.ok) throw new Error(`${LARGE_MODEL_SUPPLEMENT} returned ${response.status}`);
        packed = await response.json();
    }
    mergeRuntimeSupplement(toolchain.runtime, packed);
}

export async function compile (code, options = {}) {
    try {
        const [base, resolver] = await toolchainSource();
        const toolchain = await loadToolchain(base, resolver);
        if (options.model === 'large') await ensureLargeModel(toolchain, base, Boolean(resolver));
        return await compileWithToolchain(code, options, toolchain);
    } catch (e) {
        return {success: false, error: `local WASM compilation failed: ${e.message}`};
    }
}
