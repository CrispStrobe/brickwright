// SPDX-License-Identifier: BSD-3-Clause
// SYS through the native SDL provider (graphics ABI revision 5, operation 22):
// the same BASIC programs run in the pinned native BBCSDL interpreter and as
// independently compiled C programs whose SYS calls execute in the pinned
// BBCSDL renderer. Each program prints only values that do not depend on
// host-assigned addresses or timing: differences of addresses, truncations,
// resolution results, error numbers and messages.
//
// Usage: node sys-probe.mjs reference   (pinned bbcsdl, CRISP_BASIC_VDU_STDOUT=1)
//        node sys-probe.mjs compiled    (C99 compiler + native SDL provider)
//        node sys-probe.mjs compare
// Results: reference-<platform>-<arch>.json, compiled-<platform>-<arch>.json,
// comparison-<platform>-<arch>.json next to this script.
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir, platform, arch} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileSource, CompileError} from '../../../src/compiler/index.mjs';
import {SYS_PROVIDERS} from '../../../src/compiler/sys-call.mjs';
import {runCompiledNativeSDL} from '../../../src/run-compiled-native-sdl.mjs';
import {hostSDLTarget} from '../../../scripts/sdl-native-targets.mjs';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '../../..');
const host = `${platform()}-${arch()}`;
const pack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native', hostSDLTarget(), 'runtime'));
const env = {SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy',
    ...(platform() === 'linux' ? {SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'offscreen'} : {})};

export const cases = [];
const add = (id, lines) => cases.push({id, lines});
// Errors are printed, not reported by the host, so both sides are comparable.
const trap = 'ON ERROR PRINT "E";ERR;" ";REPORT$ : END';
// Low 32 bits as a signed value, computed without << (whose width depends
// on *HEX 64 in the reference).
const low = ['DEF FNlow(v%%)', 'LOCAL l%%', 'l%% = v%% - (v%% >> 32) * 4294967296',
    'IF l%% >= 2147483648 THEN l%% -= 4294967296', '=l%%'];
const names = Object.keys(SYS_PROVIDERS).filter(name => SYS_PROVIDERS[name].kind !== 'refused');

// 1. Name resolution of every admitted table entry, through SYS().
add('resolve-table', names.map(name => `PRINT "${name} ";SYS("${name}") <> 0`));
// 2. Every absent-class name: error 51 before the arguments, or (if the
//    host exports it) the case is recorded as present and not compared.
for (const name of names.filter(name => SYS_PROVIDERS[name].kind === 'absent'))
    add(`absent-${name}`, [trap, `IF SYS("${name}") THEN PRINT "present" : END`,
        `SYS "${name}", FNside, "text" TO r%`, 'PRINT "after"', 'END', 'DEF FNside : PRINT "side" : =1']);
// 3. The IDEs' SDL-branch calls, verbatim where they print nothing.
add('sdlide-49-50-60', [trap, 'Title$ = "SDLIDE version 1.44a"',
    'SYS "SDL_SetWindowTitle", @hwnd%, Title$, @memhdc%',
    'SYS "SDL_GetPerformanceCounter" TO N%%', 'PRINT N%% > 0',
    'Session$ = STR$(N%% AND &7FFFFFF)', 'PRINT LEN(Session$) > 0',
    'SYS "SDL_SetHint", "SDL_RENDER_SCALE_QUALITY", "linear"',
    'SYS "SDL_SetHint", "SDL_RENDER_SCALE_QUALITY", "linear" TO h%', 'PRINT h%']);
add('touchide-9', [trap, 'Chromebook% = FALSE',
    'IF SYS("SDL_IsChromebook") SYS "SDL_IsChromebook" TO Chromebook%', 'PRINT Chromebook%']);
add('window-flags', [trap,
    'SYS "SDL_GetWindowFlags", @hwnd%, @memhdc% TO F%', 'PRINT ~(F% AND &1FF)',
    'SYS "SDL_GetWindowFlags", @hwnd% TO maximized%', 'PRINT ~(maximized% AND &1FF)',
    'PRINT (F% AND &1FF) = (maximized% AND &1FF)']);
add('handles', [trap, 'PRINT @hwnd% <> 0, @memhdc% <> 0, @hwnd% = @hwnd%, @hwnd% <> @memhdc%',
    'PRINT @hpal% <> 0, @hpal% <> @hwnd%, @hwo%']);
add('clipboard-query', [trap, 'SYS "SDL_HasClipboardText" TO F%', 'PRINT F% = 0 OR F% = 1']);
add('capture-mouse', [trap, 'Dragging% = 0', 'SYS "SDL_CaptureMouse", Dragging% <> 0, @memhdc% TO r%', 'PRINT r% = 0 OR r% = -1']);
// 4. Renderer memory: allocation, copy, results by 32- and 64-bit TO.
add('malloc-memcpy-free', [trap,
    'SYS "SDL_malloc", 16 TO m%%', 'PRINT m%% <> 0',
    'SYS "SDL_memcpy", m%%, "abc", 4 TO r%%', 'PRINT r%% - m%%',
    'SYS "SDL_memcpy", m%%, "abc", 4 TO r%', 'PRINT r% = FNlow(m%%)',
    'ClipBoard%% = m%% : a$ = "xyz"', 'SYS "SDL_memcpy", ClipBoard%%, a$, LEN(a$) + 1',
    'SYS "SDL_free", m%%', 'PRINT "freed"', 'END', ...low]);
add('to-truncation', [trap,
    ...[0, 1, -1, 2147483647, 2147483648, 4294967295, 4294967296, 6442450945, -2147483649]
        .flatMap(v => [`SYS "SDL_memcpy", ${v}, "x", 0 TO r%`, `SYS "SDL_memcpy", ${v}, "x", 0 TO r%%`,
            `PRINT r%;" ";r%% = ${v}`])]);
// The largest decimal literal as an argument. (A real argument would be
// refused by the provider; tests/native-sdl-sys.test.mjs covers that.)
add('real-argument', [trap, 'SYS "SDL_memcpy", 9223372036854775807, "x", 0 TO r%%', 'PRINT r%% = 9223372036854775807']);
// TouchIDE line 61's assignment, and the audio handle read back.
add('hwo', [trap, 'h% = @hwo%', '@hwo% = 0', 'PRINT @hwo%', '@hwo% = h%', 'PRINT @hwo% = h%']);
add('by-address', [trap, 'f%% = SYS("SDL_malloc")', 'SYS f%%, 8 TO p%%', 'PRINT p%% <> 0',
    'g%% = SYS("SDL_free")', 'SYS g%%, p%%', 'PRINT "done"']);
// 5. Errors raised before the call.
add('error-8-zero', [trap, 'SYS 0']);
add('error-8-ffff', [trap, 'SYS &FFFF']);
add('error-8-missing-by-address', [trap, 'SYS SYS("GlobalAlloc"), 0']);
add('error-31-integers', [trap, 'f%% = SYS("SDL_free")', 'SYS f%%,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,FNx,FNx',
    'END', 'DEF FNx : PRINT "x" : =0']);
add('error-31-reals', [trap, 'f%% = SYS("SDL_free")', 'SYS f%%,0.5,1.5,2.5,3.5,4.5,5.5,6.5,7.5,8.5,FNx',
    'END', 'DEF FNx : PRINT "x" : =0']);
add('error-51-local', ['PROCa : PROCa : PRINT "end"', 'END', 'DEF PROCa',
    'ON ERROR LOCAL PRINT ERR;" ";REPORT$ : ENDPROC', 'SYS "QueryPerformanceCounter", ^N%%', 'PRINT "not reached"', 'ENDPROC']);

const source = lines => lines.join('\n') + '\n';

function runReference(item, directory) {
    const file = join(directory, item.id + '.bas');
    writeFileSync(file, source(item.lines), 'latin1');
    const run = spawnSync(process.execPath, [join(root, 'scripts/run-sdl-native.mjs'), file], {cwd: directory,
        env: {...process.env, ...env, CRISP_BASIC_SDL_RUNTIME_PACK: pack, CRISP_BASIC_VDU_STDOUT: '1'},
        encoding: 'latin1', timeout: 60000, detached: false});
    return {id: item.id, status: run.status, stdout: run.stdout, stderr: run.stderr.slice(0, 2000)};
}

async function runCompiled(item, directory) {
    let c;
    try { c = compileSource(source(item.lines), {filename: item.id + '.bas', allowNativeGraphics: true}).c; }
    catch (error) {
        if (!(error instanceof CompileError)) throw error;
        return {id: item.id, refused: {code: error.code, message: error.message}};
    }
    const cPath = join(directory, item.id + '.c'), exe = join(directory, item.id);
    writeFileSync(cPath, c);
    const cc = process.env.CC || (platform() === 'darwin' ? 'cc' : 'gcc');
    const build = spawnSync(cc, ['-std=c99', '-pedantic-errors', '-O1', cPath, '-lm', '-o', exe], {encoding: 'utf8'});
    if (build.status !== 0) throw new Error(`${item.id}: ${build.stderr}`);
    try {
        const result = await runCompiledNativeSDL(exe, {timeoutMs: 30000, sdl: {runtimePack: pack, env}});
        return {id: item.id, status: result.exitCode, stdout: result.stdout.toString('latin1'),
            stderr: result.stderr.toString('latin1').slice(0, 2000),
            requests: result.requests.map(r => r.operation === 22 ? `22:${Buffer.from(r.args).subarray(0, 1).toString('hex')}` : String(r.operation))};
    } catch (error) {
        return {id: item.id, hostError: error.message.slice(0, 2000)};
    }
}

const mode = process.argv[2];
const out = name => join(here, `${name}-${host}.json`);
if (mode === 'reference' || mode === 'compiled') {
    const directory = mkdtempSync(join(tmpdir(), 'crispbasic-sys-probe-'));
    try {
        const results = [];
        for (const item of cases) {
            results.push(mode === 'reference' ? runReference(item, directory) : await runCompiled(item, directory));
            process.stderr.write(`${item.id} `);
        }
        writeFileSync(out(mode), JSON.stringify({schemaVersion: 1, mode, host, node: process.version,
            pack: JSON.parse(readFileSync(join(pack, 'runtime.json'), 'utf8')).upstreamCommit,
            cases: cases.map(item => ({id: item.id, source: source(item.lines)})), results}, null, 1) + '\n');
        process.stderr.write('\n');
    } finally { rmSync(directory, {recursive: true, force: true}); }
} else if (mode === 'compare') {
    const reference = JSON.parse(readFileSync(out('reference'), 'utf8')), compiled = JSON.parse(readFileSync(out('compiled'), 'utf8'));
    const rows = reference.results.map(ref => {
        const com = compiled.results.find(result => result.id === ref.id);
        // A host-exported absent name: the reference would call it; the
        // compiled program is refused before its arguments. Not comparable.
        if (ref.stdout === 'present\r\n' || ref.stdout === 'present\n')
            return {id: ref.id, outcome: 'declared-present-on-host', reference: ref.stdout, compiled: com.stdout ?? com.hostError};
        const same = com.stdout === ref.stdout && com.status === ref.status;
        return {id: ref.id, outcome: same ? 'match' : 'mismatch', reference: {status: ref.status, stdout: ref.stdout},
            compiled: {status: com.status, stdout: com.stdout, refused: com.refused, hostError: com.hostError}};
    });
    const summary = Object.fromEntries(['match', 'mismatch', 'declared-present-on-host'].map(k => [k, rows.filter(r => r.outcome === k).length]));
    writeFileSync(out('comparison'), JSON.stringify({schemaVersion: 1, host, summary, rows}, null, 1) + '\n');
    console.log(JSON.stringify(summary));
    for (const row of rows.filter(r => r.outcome === 'mismatch')) console.log(JSON.stringify(row));
} else {
    console.log('Usage: node sys-probe.mjs reference|compiled|compare');
    process.exitCode = 2;
}
