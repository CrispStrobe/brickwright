// SPDX-License-Identifier: BSD-3-Clause
// SYS through the native SDL provider (graphics ABI revision 5, operation 22).
// Compile-time admission and refusals on every route, and the exact request
// sequence of real compiled C programs against an independent fake renderer
// that decodes operation 22 itself. The real renderer is exercised by
// tests/native-sdl-sys.test.mjs and validation/ide-sys-20261204.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-target-catalog.mjs';
import {runCompiledNativeGraphics} from '../src/compiled-native-graphics-host.mjs';
import {graphicsOperation, graphicsOperationRevision, GRAPHICS_OPERATIONS} from '../src/graphics-protocol.mjs';
import {decodeSysRequest, sysCallRefusal, sysProvider, SYS_PROVIDERS} from '../src/compiler/sys-call.mjs';

const native = {target: 'native', allowNativeGraphics: true};
const refusal = (source, options, code, line, column, message) =>
    assert.throws(() => compileSource(source, {filename: 'sys.bas', ...options}), error => {
        assert.ok(error instanceof CompileError, String(error));
        assert.equal(error.code, code, error.message);
        assert.equal(`${error.line}:${error.column}`, `${line}:${column}`, error.message);
        if (message) assert.match(error.message, message);
        return true;
    });

test('operation 22 is revision 5 with a byte payload and two result words', () => {
    assert.equal(GRAPHICS_OPERATIONS.SYS, 22);
    assert.deepEqual(graphicsOperation(22), {argumentsCount: null, resultsCount: 2, argumentType: 'bytes', maxArguments: 65536});
    assert.equal(graphicsOperationRevision(22), 5);
    assert.equal(graphicsOperationRevision(21), 4);
});

test('SYS, SYS() and the renderer handles refuse on every route without the native SDL provider', () => {
    const routes = [...listCompilerTargets().map(target => ({target: target.id})),
        {target: 'native', numericProfile: 'binary64', allowNativeGraphics: true}, {target: 'native'}];
    for (const options of routes) {
        const reason = options.numericProfile === 'binary64' ? /binary64 numbers cannot hold 64-bit native addresses/
            : options.target === 'native' ? /needs the native graphics pipe/
            : /SYS needs the native SDL provider; (compact targets have no native calls|\S+ has no SYS provider)/;
        refusal('x%=1\nSYS "SDL_memmove", 0\n', options, 'unsupported-sys-call', 2, 1, reason);
        refusal('PRINT SYS("SDL_memmove")\n', options, 'unsupported-sys-call', 1, 7, reason);
        refusal('PRINT @hwnd%\n', options, 'unsupported-system-variable', 1, 7, reason);
        if (!['wasm32-wasi', 'wasm32-brickwright'].includes(options.target))
            refusal('PRINT @hwo%\n', options, 'unsupported-system-variable', 1, 7, reason);
    }
});

test('WASM SYS by address accepts one numeric argument and an optional integer result', () => {
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const options = {target};
        const compiled = compileSource('f%%=SYS("SDL_malloc") : SYS f%%,16 TO p%%\n', options);
        assert.match(compiled.c, /cb_wasm_text_heap_is_allocate\(cb_/);
        assert.equal(compiled.metadata.graphicsHostABI, undefined);
        assert.equal(compiled.metadata.sysProvider, undefined);
        refusal('SYS 0\n', options, 'unsupported-sys-call', 1, 1, /needs one argument/);
        refusal('SYS f%%,16,0\n', options, 'unsupported-sys-call', 1, 11, /unexpected argument/);
        refusal('SYS f%%,"16"\n', options, 'unsupported-sys-call', 1, 9, /needs a number/);
        refusal('SYS f%%,16 TO p\n', options, 'unsupported-sys-call', 1, 15, /needs a scalar integer/);
        refusal('SYS f$,16\n', options, 'unsupported-sys-call', 1, 5, /numeric SDL heap handle/);
    }
});

test('the provider table is closed and names each refused function', () => {
    refusal('SYS "SDL_Delay", 10\n', native, 'unsupported-sys-call', 1, 5, /SYS "SDL_Delay" is not in the native SDL provider table/);
    // SYS "system" (P20-C5) runs in the renderer, in the program's directory:
    // the program carries the operation-42 directory hand-over.
    assert.match(compileSource('SYS "system", "ls" TO r%\n', native).c, /#define CB_OS_NATIVE 1/);
    refusal('PRINT SYS("constructor")\n', native, 'unsupported-sys-call', 1, 11, /not in the native SDL provider table/);
    refusal('SYS "SDL_"+"free", 0\n', native, 'unsupported-sys-call', 1, 5, /computed function name/);
    refusal('n$="SDL_free"\nSYS n$, 0\n', native, 'unsupported-sys-call', 2, 5, /computed function name/);
    refusal('n$="SDL_free"\nPRINT SYS(n$)\n', native, 'unsupported-sys-call', 2, 11, /computed function name/);
    assert.equal(sysProvider('toString'), null);
    for (const [name, entry] of Object.entries(SYS_PROVIDERS))
        assert.ok(['call', 'absent', 'refused'].includes(entry.kind), name);
});

test('known missing SYS symbols return zero on WASM', () => {
    const guarded = 'IF SYS("SDL_IsChromebook") SYS "SDL_IsChromebook" TO c% ELSE c%=1\nPRINT c%\n';
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const options = {target};
        const {c, metadata} = compileSource(guarded, options);
        assert.match(c, /cb_integer_value\(INT64_C\(51\)\)/);
        assert.doesNotMatch(c, /^#define CB_(GRAPHICS_HOST|HAS_SYS) 1$/m);
        assert.equal(metadata.sysProvider, undefined);
        refusal('PRINT SYS("SDL_IsChromebook" + "")\n', options, 'unsupported-sys-call', 1, 7);
        refusal('SYS "SDL_AndroidGetActivity"+""\n', options, 'unsupported-sys-call', 1, 1);
        const push = 'DIM ev{type%, stamp%, winid%, event%, data1%, data2%}\nev.type% = &2000\n' +
            'PRINT SYS("SDL_PushEvent")\nSYS "SDL_PushEvent", ev{}\n';
        const compiled = compileSource(push, options);
        assert.match(compiled.c, /cb_integer_value\(INT64_C\(51\)\)/);
        assert.doesNotMatch(compiled.c, /^#define CB_(GRAPHICS_HOST|HAS_SYS) 1$/m);
        for (const name of ['SDL_MaximizeWindow', 'TTF_SizeUTF8', 'ShowWindow', 'system'])
            assert.equal(compileSource(`PRINT SYS("${name}")\n`, options).metadata.sysProvider, undefined);
        for (const name of ['SDL_CloseAudioDevice', 'SDL_GetWindowFlags', 'emscripten_run_script_string'])
            refusal(`PRINT SYS("${name}")\n`, options, 'unsupported-sys-call', 1, 7);
        refusal('PRINT SYS("SDL_GetPlatform")\n', options, 'unsupported-sys-call', 1, 7);
    }
    refusal(guarded, {target: 'native'}, 'unsupported-sys-call', 1, 4);
    assert.equal(compileSource(guarded, native).metadata.sysProvider, 'native-sdl');
    assert.equal(compileSource('PRINT SYS("SDL_PushEvent")\n', native).metadata.sysProvider, 'native-sdl');
});

test('browser Help admits SDLIDE’s link form and refuses arbitrary script text', () => {
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const options = {target};
        const opened = compileSource('SYS "emscripten_run_script_string", "window.open(""" + url$ + """, ""_blank"")", @memhdc%\n', options);
        assert.equal(opened.metadata.graphicsRevision, 16);
        assert.match(opened.c.slice(opened.c.indexOf('static void cb_program(')), /cb_web_open_url\(/);
        refusal('SYS "emscripten_run_script_string", script$, @memhdc%\n', options, 'unsupported-sys-call', 1, 5);
    }
});

test('arguments that point into the compiled program, wrong kinds and other destinations are refused by name', () => {
    refusal('SYS "SDL_memcpy", ^x%, 0, 4\n', native, 'unsupported-sys-call', 1, 19, /SYS "SDL_memcpy" argument 1 passes an address in the compiled program's memory/);
    refusal('a$="x"\nSYS "SDL_memcpy", 0, PTR(a$), 4\n', native, 'unsupported-sys-call', 2, 22, /argument 2 passes PTR\(\)/);
    refusal('DIM s{a%}\nSYS "SDL_memcpy", s{}+4, 0, 4\n', native, 'unsupported-sys-call', 2, 19, /argument 1 passes the structure s\{\} inside an expression/);
    refusal('SYS "SDL_free", "text"\n', native, 'unsupported-sys-call', 1, 17, /argument 1 is a string where the function takes an integer/);
    refusal('SYS "SDL_memcpy", 1, 2\n', native, 'unsupported-sys-call', 1, 23, /SYS "SDL_memcpy" needs 3 arguments/);
    for (const destination of ['a', 'a#', 'a$', 'a&', 'a%(1)'])
        refusal(`DIM a%(2)\nSYS "SDL_GetPerformanceCounter" TO ${destination}\n`, native, 'unsupported-sys-call', 2, 36,
            /TO needs a scalar integer variable/);
    refusal('f%%=1\nSYS f%%, ^x%\n', native, 'unsupported-sys-call', 2, 10, /SYS by address argument 1 passes an address/);
});

test('native SYS declares graphics revision 5', () => {
    const compiled = compileSource('SYS "SDL_SetWindowTitle", @hwnd%, "T", @memhdc%\n', native);
    assert.equal(compiled.metadata.graphicsTransport, 'native-pipe');
    assert.equal(compiled.metadata.sysProvider, 'native-sdl');
    assert.equal(compiled.metadata.graphicsRevision, 5);
    assert.match(compiled.c, /#define CB_HAS_SYS 1/);
    // An absent-class call never compiles its argument text.
    const absent = compileSource('IF x% SYS "GetPaletteEntries", @hpal%, 0, 1, ^savpal% ELSE x%=1\n', native).c;
    assert.doesNotMatch(absent, /= cb_sys_call\(/);
    assert.match(absent, /= cb_sys_resolve\("[^"]+", 17u\);/);
});

test('both WASM targets compile the SDLIDE startup calls without exposing renderer addresses', () => {
    const source = `title$="Test"
SYS "SDL_SetWindowTitle", @hwnd%, title$, @memhdc% TO result%
SYS "SDL_GetPerformanceCounter" TO ticks%%
SYS "SDL_GetPerformanceCounter" TO low%
SYS "SDL_SetHint", "SDL_RENDER_SCALE_QUALITY", "linear" TO hint%
`;
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const options = {target};
        const {metadata, c} = compileSource(source, options);
        assert.equal(metadata.graphicsRevision, 12);
        assert.doesNotMatch(c, /#define CB_HAS_SYS 1/);
        assert.match(c, /cb_platform_graphics_request\(67, .* 1\);/);
        assert.match(c, /cb_platform_graphics_request\(68, NULL, 0, .* 2\);/);
        assert.match(c, /\[1\] \* INT64_C\(4294967296\) \+ \(uint32_t\).*\[0\]/);
        assert.match(c, /cb_platform_graphics_request\(69, .* 1\);/);
        refusal('SYS "SDL_SetWindowTitle", 0, "x", @memhdc%\n', options, 'unsupported-sys-call', 1, 27,
            /requires @hwnd%/);
        refusal('SYS "SDL_SetHint", "other", "x"\n', options, 'unsupported-sys-call', 1, 20,
            /only supports the literal SDL_RENDER_SCALE_QUALITY/);
    }
});

test('both WASM targets use bounded palette words and read-only VDU status bytes', () => {
    const source = `savpal%=!@hpal%
@hpal%!4=savpal%
!@hpal%=@hpal%!(4*index%)
PRINT @vdu%?65, @vdu%?70, @vdu%?71, @vdu%?207
`;
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const options = {target};
        const {metadata, c} = compileSource(source, options);
        assert.equal(metadata.graphicsRevision, 13);
        assert.doesNotMatch(c, /#define CB_HAS_SYS 1|#define CB_HAS_RAW_MEMORY 1/);
        assert.match(c, /cb_platform_graphics_request\(70, &offset, 1, result, 1\)/);
        assert.match(c, /cb_platform_graphics_request\(71, args, 2, NULL, 0\)/);
        assert.match(c, /cb_platform_graphics_request\(72, .* 1\);/);
        refusal('PRINT @hpal%\n', options, 'unsupported-system-variable', 1, 7);
        refusal('@vdu%?207=1\n', options, 'unsupported-system-variable', 1, 1, /read-only/);
    }
});

test('WASM mouse capture preserves both SYS return conventions and clipboard status is local', () => {
    const capture = 'SYS "SDL_CaptureMouse", -1, @memhdc% TO gui%%\nSYS "SDL_CaptureMouse", 0 TO direct%%\n';
    const clipboard = 'SYS "SDL_SetClipboardText", "copied" TO copied%\nSYS "SDL_HasClipboardText" TO has%\n';
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const options = {target};
        const compiled = compileSource(capture, options);
        assert.equal(compiled.metadata.graphicsRevision, 14);
        assert.match(compiled.c, /cb_platform_graphics_request\(73, .* 1, .* 1\);/);
        assert.match(compiled.c, /cb_integer_value\(\(uint32_t\)cb_graphics_results_\d+\[0\]\)/);
        assert.match(compiled.c, /cb_integer_value\(cb_graphics_results_\d+\[0\]\)/);
        const local = compileSource(clipboard, options);
        assert.equal(local.metadata.graphicsHostABI, undefined);
        assert.match(local.c, /cb_set\(.*cb_integer_value\(-1\)\)/);
        assert.match(local.c, /cb_set\(.*cb_integer_value\(0\)\)/);
        refusal('SYS "SDL_CaptureMouse", 1, 0\n', options, 'unsupported-sys-call', 1, 28, /requires @memhdc%/);
    }
});

test('WASM window equality compares values without emitting the window address', () => {
    const source = 'IF K% <> @hwnd% THEN PRINT "different"\nPRINT @hwnd%=K%, @hwnd%=@hwnd%\n';
    const continued = ['10 ON ERROR PRINT ERL : END', '20 IF @hwnd%=' + '\\',
        '70 \\"bad" THEN PRINT "unexpected"', '80 END'].join('\n');
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const options = {target};
        const {metadata, c} = compileSource(source, options);
        assert.equal(metadata.graphicsRevision, 15);
        assert.equal((c.match(/cb_platform_graphics_request\(74, &word, 1, .* 1\)/g) || []).length, 2);
        assert.doesNotMatch(c, /#define CB_HAS_SYS 1|#define CB_HAS_RAW_MEMORY 1/);
        refusal('PRINT @hwnd%+4 = 0\n', options, 'unsupported-system-variable', 1, 7);
        refusal('PRINT 0 < @hwnd%\n', options, 'unsupported-system-variable', 1, 11);
        assert.match(compileSource(continued, options).c,
            /cb_basic_line = 70;\s+if \(cb_t_\d+\.string\).*type mismatch in comparison/);
    }
});

// ---------------------------------------------------------------------------
// Execution against an independent fake renderer.

const posix = {skip: process.platform === 'win32' && 'Native graphics pipes require POSIX'};
const cc = process.env.CC || (process.platform === 'darwin' ? 'cc' : 'gcc');
async function build(t, source) {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-sys-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const cPath = path.join(dir, 'program.c'), exe = path.join(dir, 'program');
    await writeFile(cPath, compileSource(source, {filename: 'sys.bas', ...native}).c);
    execFileSync(cc, ['-std=c99', '-pedantic-errors', '-O1', cPath, '-lm', '-o', exe], {stdio: 'pipe'});
    return exe;
}
// Decoding written separately from src/compiler/sys-call.mjs.
function decode(bytes) {
    const b = Buffer.from(bytes);
    if (b[0] === 1) return {resolve: b.subarray(1).toString('latin1')};
    if (b[0] === 3) return {variable: b[1]};
    if (b[0] === 4) {
        assert.equal(b.length, 6);
        return b[1] === 4 ? {set: b.readInt32LE(2)} : {set: b.readInt32LE(2), variable: b[1]};
    }
    assert.equal(b[0], 2);
    const call = {address: b.readBigUInt64LE(1), args: []};
    let at = 10;
    for (let i = 0; i < b[9]; i++) {
        const tag = b[at++];
        if (tag === 1) { call.args.push(b.readBigInt64LE(at)); at += 8; }
        else if (tag === 2) { call.args.push({real: b.readDoubleLE(at)}); at += 8; }
        else { assert.equal(tag, 3); const n = b.readUInt32LE(at); call.args.push(b.subarray(at + 4, at + 4 + n).toString('latin1')); at += 4 + n; }
    }
    assert.equal(at, b.length, 'no trailing bytes');
    return call;
}
const words = value => { const v = BigInt.asUintN(64, BigInt(value)); return [Number(BigInt.asIntN(32, v)), Number(BigInt.asIntN(32, v >> 32n))]; };
function renderer(symbols, functions = {}, variables = {1: 0x123456789n, 2: 0xABCDEF012n, 3: 0x100000000n, 4: -2n}) {
    const trace = [];
    return {trace, provider: {request(operation, args) {
        if (operation !== 22) return operation === 21 ? [] : [0];
        const request = decode(args);
        trace.push(request);
        if (request.resolve !== undefined) return words(symbols[request.resolve] ?? 0);
        if (request.set !== undefined) return [0, 0];
        if (request.variable !== undefined) return words(variables[request.variable]);
        const name = Object.keys(symbols).find(key => symbols[key] === request.address);
        const reply = functions[name]?.(...request.args);
        return reply?.status ? reply : words(reply ?? 0);
    }}};
}
async function run(t, source, fake) {
    const result = await runCompiledNativeGraphics(await build(t, source), {provider: fake.provider, timeoutMs: 10000});
    return {...result, text: result.stdout.toString('latin1').replace(/\r\n/g, '\n'), error: result.stderr.toString('latin1')};
}

test('TouchIDE line 9: SYS() resolves, and only an exported function is called', posix, async t => {
    const line = 'Chromebook% = FALSE\nIF SYS("SDL_IsChromebook") SYS "SDL_IsChromebook" TO Chromebook%\nPRINT Chromebook%\n';
    const missing = renderer({});
    const absent = await run(t, line, missing);
    assert.equal(absent.exitCode, 0, absent.error);
    assert.equal(absent.text, '         0\n');
    assert.deepEqual(missing.trace, [{resolve: 'SDL_IsChromebook'}]);
    const present = renderer({SDL_IsChromebook: 0x10000n}, {SDL_IsChromebook: () => 0x700000001n});
    const called = await run(t, line, present);
    assert.equal(called.text, '         1\n', 'TO a % variable keeps the low 32 bits');
    assert.deepEqual(present.trace, [{resolve: 'SDL_IsChromebook'}, {resolve: 'SDL_IsChromebook'}, {address: 0x10000n, args: []}]);
});

test('a missing function is error 51 before any argument is evaluated; a present absent-class name is refused', posix, async t => {
    const source = 'ON ERROR PRINT ERR;" ";REPORT$ : END\nSYS "SetWindowText", FNside, "x" TO r%\nPRINT "after"\nEND\nDEF FNside : PRINT "side" : =1\n';
    const missing = renderer({});
    const result = await run(t, source, missing);
    assert.equal(result.exitCode, 0, result.error);
    assert.equal(result.text, '        51 No such system call\n');
    assert.deepEqual(missing.trace, [{resolve: 'SetWindowText'}]);
    const untrapped = await run(t, 'SYS "ShowWindow", @hwnd%, 3\n', renderer({}));
    assert.equal(untrapped.exitCode, 1);
    assert.match(untrapped.error, /BASIC line 1: error 51: No such system call/);
    // macOS exports a ShowWindow: the IDE never meant it, so it is not called.
    const present = renderer({ShowWindow: 0x19649E734n});
    const refused = await run(t, source.replace('SetWindowText', 'ShowWindow'), present);
    assert.equal(refused.exitCode, 1);
    assert.equal(refused.text, '');
    assert.match(refused.error, /SYS refused: SYS "ShowWindow" exists in this renderer, but the provider table lists it as a windows name/);
    assert.deepEqual(present.trace, [{resolve: 'ShowWindow'}]);
});

test('arguments are encoded exactly, left to right, and TO stores 32 or 64 bits', posix, async t => {
    const fake = renderer({SDL_memcpy: 0x1000020000n, SDL_SetWindowTitle: 0x1000030000n},
        {SDL_memcpy: () => 0x180000001n, SDL_SetWindowTitle: () => -2n});
    const result = await run(t, [
        'SYS "SDL_memcpy", FNa(&7FFFFFFF+1), "a"+CHR$0+"b"+CHR$255, FNa(-1) TO r%',
        'PRINT r%',
        'SYS "SDL_memcpy", 0, "", 0 TO r%%',
        'PRINT r%% = 6442450945',
        'SYS "SDL_SetWindowTitle", @hwnd%, "T", @memhdc% TO w%%',
        'PRINT w%%',
        'END', 'DEF FNa(n) : PRINT "a";n : =n'].join('\n') + '\n', fake);
    assert.equal(result.exitCode, 0, result.error);
    assert.equal(result.text, 'a2.14748365E9\na-1\n-2.14748365E9\n        -1\n        -2\n');
    assert.match(compileSource('SYS "SDL_malloc", 1 TO r%\n', native).c, /cb_sys_int\(/);
    assert.deepEqual(fake.trace, [
        {resolve: 'SDL_memcpy'}, {address: 0x1000020000n, args: [2147483648n, 'a\0b\xff', -1n]},
        {resolve: 'SDL_memcpy'}, {address: 0x1000020000n, args: [0n, '', 0n]},
        {resolve: 'SDL_SetWindowTitle'}, {variable: 1}, {variable: 2},
        {address: 0x1000030000n, args: [0x123456789n, 'T', 0xABCDEF012n]}]);
});

test('calls by address check the address (error 8) and argument counts (error 31) as bbexec.c does', posix, async t => {
    const fake = renderer({SDL_malloc: 0x20000n}, {SDL_malloc: size => 0x5000000000n + size});
    const result = await run(t, [
        'f%%=SYS("SDL_malloc") : SYS f%%, 16 TO p%% : PRINT p%% = 343597383696',
        'FOR n%=1 TO 4 : PROCcase(n%) : NEXT',
        'END',
        'DEF PROCcase(n%)',
        'ON ERROR LOCAL PRINT "E";ERR;" ";REPORT$ : ENDPROC',
        'IF n%=1 SYS 0',
        'IF n%=2 SYS &FFFF',
        // The 17th integer argument is evaluated, then refused; a ninth real
        // argument is refused before the next one.
        'IF n%=3 SYS f%%,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,FNx,FNx',
        'IF n%=4 SYS f%%,0.5,1.5,2.5,3.5,4.5,5.5,6.5,7.5,8.5,FNx',
        'ENDPROC',
        'END', 'DEF FNx : PRINT "x" : =1'].join('\n') + '\n', fake);
    assert.equal(result.exitCode, 0, result.error);
    assert.equal(result.text, '        -1\nE8 Address out of range\nE8 Address out of range\nx\nE31 Incorrect arguments\nE31 Incorrect arguments\n');
    assert.deepEqual(fake.trace.slice(0, 2), [{resolve: 'SDL_malloc'}, {address: 0x20000n, args: [16n]}]);
});

test('real arguments travel as binary64 for the renderer to refuse; Escape and errors propagate', posix, async t => {
    const fake = renderer({SDL_free: 0x30000n}, {SDL_free: () => ({status: 17})});
    const result = await run(t, 'ON ERROR PRINT "E";ERR;" ";REPORT$ : END\nSYS "SDL_free", 2.5\n', fake);
    assert.equal(result.text, 'E17 Escape\n');
    assert.deepEqual(fake.trace[1], {address: 0x30000n, args: [{real: 2.5}]});
});

test('the four renderer handles read 64-bit values; only @hwo% may be assigned', posix, async t => {
    const fake = renderer({});
    const result = await run(t, 'PRINT @hpal% = 4294967296;" ";@hwo%;" ";@hwnd% = 4886718345\n', fake);
    assert.equal(result.text, '        -1 -2 -1\n');
    assert.deepEqual(fake.trace, [{variable: 3}, {variable: 4}, {variable: 1}]);
    refusal('@hwnd% = 0\n', native, 'unsupported-system-variable', 1, 1, /assignment to system variable @hwnd%/);
    refusal('@hwo% = 0\n', {target: 'native'}, 'unsupported-system-variable', 1, 1, /needs the native graphics pipe/);
    const set = renderer({});
    const assigned = await run(t, 'ON ERROR PRINT "E";ERR : END\n@hwo% = 0\n@hwo% = -7\n@hwo% = 2147483648\n', set);
    assert.equal(assigned.text, 'E20\n', 'the 32-bit assignment check precedes the request');
    assert.deepEqual(set.trace, [{set: 0}, {set: -7}]);
});

test('the display origin, zoom and pan are 32-bit renderer variables (TouchIDE 37, 70-72, 354)', posix, async t => {
    const fake = renderer({}, {}, {5: 3n, 6: -4n, 7: 0x8000n, 8: 0n, 9: 1n});
    const result = await run(t, 'ON ERROR PRINT "E";ERR : END\n@ox% = 0 : @oy% = 1.9 : @zoom% = &8000 : @panx% = -1 : @pany% = 2\n' +
        'PRINT @ox%;@oy%;@zoom%;@panx%;@pany%\n@pany% = -2147483649\n', fake);
    assert.equal(result.text, '         3-43276801\nE20\n');
    assert.deepEqual(fake.trace, [{set: 0, variable: 5}, {set: 1, variable: 6}, {set: 0x8000, variable: 7}, {set: -1, variable: 8},
        {set: 2, variable: 9}, {variable: 5}, {variable: 6}, {variable: 7}, {variable: 8}, {variable: 9}]);
    refusal('@ox% = 0\n', {target: 'native'}, 'unsupported-system-variable', 1, 1, /needs the native graphics pipe/);
    refusal('@ox% += 1\n', native, 'unsupported-system-variable', 1, 1, /assignment to system variable @ox%/);
});

test('WASM display origin uses signed integer stores and revision 7 without enabling SYS', () => {
    const source = '@ox%=0 : @oy%=-7.9\nPRINT ;@ox%;":";@oy%\n';
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const options = {target};
        const {metadata, c} = compileSource(source, options);
        assert.equal(metadata.graphicsHostABI, 1);
        assert.equal(metadata.graphicsRevision, 7);
        assert.equal(metadata.sysProvider, undefined);
        assert.match(c, /cb_set\(&cb_sys_holder/);
        assert.match(c, /cb_platform_graphics_request\(55,[^;]+, 1,[^;]+, 1\)/);
        assert.match(c, /cb_platform_graphics_request\(56,[^;]+, 2, NULL, 0\)/);
        refusal('@ox% += 1\n', options, 'unsupported-system-variable', 1, 1);
        refusal('@zoom% += 1\n', options, 'unsupported-system-variable', 1, 1);
        refusal('PRINT @hwnd%\n', options, 'unsupported-system-variable', 1, 7);
    }
});

test('WASM pan and zoom use checked integer stores and revision 9 alongside older requests', () => {
    const source = '@ox%=0 : @panx%=-20 : @pany%=10.75 : @zoom%=&10000\n' +
        'PRINT ;@panx%;":";@pany%;":";@zoom%\n';
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const {metadata, c} = compileSource(source, {target});
        assert.equal(metadata.graphicsHostABI, 1);
        assert.equal(metadata.graphicsRevision, 9);
        assert.equal(metadata.sysProvider, undefined);
        assert.match(c, /cb_platform_graphics_request\(56,[^;]+, 2, NULL, 0\)/);
        assert.match(c, /cb_platform_graphics_request\(60,[^;]+, 1,[^;]+, 1\)/);
        assert.match(c, /cb_platform_graphics_request\(61,[^;]+, 2, NULL, 0\)/);
        assert.match(c, /cb_set\(&cb_sys_holder/);
    }
    assert.equal(compileSource(source, native).metadata.graphicsRevision, 5);
});

test('WASM admits only the SDL renderer audio device lifecycle at revision 8', () => {
    const source = '@ox%=0\nPRINT @hwo%\nIF @hwo% SYS "SDL_CloseAudioDevice", @hwo%, @memhdc% : @hwo%=0\n';
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const options = {target};
        const {metadata, c} = compileSource(source, options);
        assert.equal(metadata.graphicsRevision, 8);
        assert.equal(metadata.sysProvider, undefined);
        assert.match(c, /cb_platform_graphics_request\(57, NULL, 0,[^;]+, 1\)/);
        assert.match(c, /cb_platform_graphics_request\(58, NULL, 0, NULL, 0\)/);
        assert.match(c, /cb_platform_graphics_request\(59, NULL, 0, NULL, 0\)/);
        refusal('@hwo%=1\n', options, 'unsupported-system-variable', 1, 7);
        refusal('@hwo%=0+1\n', options, 'unsupported-system-variable', 1, 8);
        refusal('PRINT @memhdc%\n', options, 'unsupported-system-variable', 1, 7);
        refusal('SYS "SDL_CloseAudioDevice", 2, @memhdc%\n', options, 'unsupported-sys-call', 1, 29);
        refusal('SYS "SDL_CloseAudioDevice", @hwo%, @memhdc% TO result%\n', options, 'unsupported-sys-call', 1, 45);
        refusal('SYS "SDL_CloseAudioDevice", @hwo%\n', options, 'unsupported-sys-call', 1, 34);
    }
});

test('WASM window calls and named or fixed VDU fields declare revision 10', () => {
    const source = 'SYS "SDL_GetWindowFlags", @hwnd%, @memhdc% TO F%\n' +
        'SYS "SDL_SetWindowFullscreen", @hwnd%, &1001, @memhdc% TO result%%\n' +
        'PRINT @vdu%!208\n@vdu.m.c& OR= &80\nPROCtest\nEND\n' +
        'DEF PROCtest\nLOCAL @vdu.l.x%,@vdu%!252\nENDPROC\n';
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const {metadata, c} = compileSource(source, {target});
        assert.equal(metadata.graphicsRevision, 10);
        assert.equal(metadata.sysProvider, undefined);
        assert.doesNotMatch(c, /^#define CB_HAS_RAW_MEMORY/m);
        assert.match(c, /cb_platform_graphics_request\(62, NULL, 0,[^;]+, 1\)/);
        assert.match(c, /cb_platform_graphics_request\(63,[^;]+, 1,[^;]+, 1\)/);
        assert.match(c, /cb_local_web_vdu\(&cb_scope, 8\)/);
        assert.match(c, /cb_local_web_vdu\(&cb_scope, 252\)/);
        assert.match(c, /cb_platform_graphics_request\(65,[^;]+, 2, NULL, 0\)/);
        for (const source of ['PRINT @vdu%\n', 'PRINT @vdu%!F%\n', 'PRINT @vdu%!56\n',
            '@vdu%!208=1\n', 'PRINT @vdu.hf%%\n', 'PRINT @vdu{}\n'])
            assert.throws(() => compileSource(source, {target}), {code: 'unsupported-system-variable'});
        for (const source of ['SYS "SDL_GetWindowFlags", 1, @memhdc%\n',
            'SYS "SDL_GetWindowFlags", @hwnd%, 0\n', 'SYS "SDL_GetWindowFlags", @hwnd%, @memhdc% TO result\n'])
            assert.throws(() => compileSource(source, {target}), {code: 'unsupported-sys-call'});
    }
});

test('WASM LOCAL saves font metrics without admitting ordinary metric writes', () => {
    const source = 'PROCtest\nEND\nDEF PROCtest\nON ERROR LOCAL ENDPROC\n' +
        'LOCAL @char.x%,@char.y%,@vdu.l.x%\nPRINT ;@char.x%;@char.y%\nENDPROC\n';
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const {metadata, c} = compileSource(source, {target});
        assert.equal(metadata.graphicsRevision, 19);
        assert.match(c, /cb_local_web_metric\(&cb_scope, 216\)/);
        assert.match(c, /cb_local_web_metric\(&cb_scope, 220\)/);
        assert.match(c, /cb_local_web_vdu\(&cb_scope, 8\)/);
        assert.match(c, /cb_finish_web_metric\(record,0\)/);
        assert.throws(() => compileSource('@char.x%=10\n', {target}), {code: 'unsupported-system-variable'});
        assert.throws(() => compileSource('PROCtest\nEND\nDEF PROCtest\nLOCAL @vdu%?203\nENDPROC\n', {target}),
            {code: 'unsupported-system-variable'});
    }
});

test('WASM dialog reads of the VDU graphics origin declare revision 22', () => {
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const options = {target};
        const {metadata, c} = compileSource('PRINT @vdu%!0;@vdu%!4;@vdu.o.x%;@vdu.o.y%\n', options);
        assert.equal(metadata.graphicsRevision, 22);
        assert.doesNotMatch(c, /^#define CB_HAS_RAW_MEMORY/m);
        for (const source of ['@vdu%!0=10\n', '@vdu.o.y%=1\n'])
            assert.throws(() => compileSource(source, options), {code: 'unsupported-system-variable'});
    }
});

test('WASM message-box transfers admit complete palette and clip regions only', () => {
    const declarations = 'DIM pal{0%(15)},clip{0%(3)}\n';
    const source = declarations + 'SYS "SDL_memcpy",pal{},@hpal%,64\n' +
        'SYS "SDL_memcpy",@vdu.hr%,clip{},16\nPRINT @vdu.hf%\n@vdu.hr%=0\n';
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const options = {target};
        const {metadata, c} = compileSource(source, options);
        assert.equal(metadata.graphicsRevision, 21);
        assert.equal(metadata.sysProvider, undefined);
        assert.doesNotMatch(c, /^#define CB_HAS_RAW_MEMORY/m);
        assert.match(c, /cb_platform_graphics_request\(83, args, 2, words \+ i, 4\)/);
        assert.match(c, /cb_platform_graphics_request\(84, payload,[^;]+, &result, 1\)/);
        assert.match(c, /cb_platform_graphics_request\(85,[^;]+, 2,[^;]+, 1\)/);
        for (const call of ['pal{},@hpal%,60', '@vdu.hr%,clip{},16 TO status%', 'pal{},@hpal%,n%'])
            assert.throws(() => compileSource(declarations + 'SYS "SDL_memcpy",' + call + '\n', options),
                {code: 'unsupported-sys-call'});
        for (const source of ['@vdu.hf%=1\n', '@vdu.hr%=0+0\n'])
            assert.throws(() => compileSource(source, options), {code: 'unsupported-system-variable'});
    }
});

test('WASM whole VDU assignment uses scoped renderer tickets through an explicit prototype', () => {
    const source = 'PROCsave\nEND\nDEF PROCsave\nLOCAL saved{}\nDIM saved{}=@vdu{}\n' +
        'saved{}=@vdu{}\n@vdu{}=saved{}\nPRINT ;DIM(saved{});DIM(@vdu{})\nENDPROC\n';
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const {metadata, c} = compileSource(source, {target});
        assert.equal(metadata.graphicsRevision, 20);
        assert.match(c, /cb_struct_clone_zero\(cb_web_vdu_template\(\)\)/);
        assert.match(c, /cb_capture_web_vdu_snapshot\(\*cb_/);
        assert.match(c, /cb_restore_web_vdu_snapshot\(\*cb_/);
        assert.doesNotMatch(c, /^#define CB_HAS_RAW_MEMORY/m);
        assert.throws(() => compileSource('PRINT @vdu{}\n', {target}), {code: 'unsupported-system-variable'});
        assert.throws(() => compileSource('DIM saved{}=@char{}\n', {target}), {code: 'unsupported-system-variable'});
    }
});

test('a string argument beyond the renderer limit is refused, not truncated', posix, async t => {
    const fake = renderer({SDL_SetHint: 0x40000n});
    const result = await run(t, 'a$=STRING$(65535,"x")\nON ERROR PRINT "trapped" : END\nSYS "SDL_SetHint", a$, "v"\n', fake);
    assert.equal(result.exitCode, 1);
    assert.match(result.error, /SYS refused: SYS string arguments exceed the renderer request limit/);
    assert.deepEqual(fake.trace, [{resolve: 'SDL_SetHint'}]);
});

test('the renderer-side decoder and call policy', () => {
    const call = Buffer.from('02' + '0000010000000000' + '04' + '01' + 'ffffffffffffffff' + '03' + '03000000' + '610062' +
        '02' + '000000000000f83f' + '03' + '00000000', 'hex');
    const decoded = decodeSysRequest(new Uint8Array(call));
    assert.equal(decoded.address, 0x10000n);
    assert.deepEqual(decoded.args.map(arg => arg.kind), ['int', 'string', 'real', 'string']);
    assert.equal(decoded.args[0].value, -1n);
    assert.deepEqual([...decoded.args[1].value], [0x61, 0, 0x62]);
    assert.equal(decoded.args[2].value, 1.5);
    assert.deepEqual(decodeSysRequest(new Uint8Array([1, 0x41])), {sub: 1, name: 'A'});
    assert.deepEqual(decodeSysRequest(new Uint8Array([3, 2])), {sub: 3, variable: 2});
    for (const bad of [[], [1], [1, 0x41, 0], [3, 10], [3, 0], [4, 3, 0, 0, 0, 0], [4, 10, 0, 0, 0, 0], [2, 0], [4], [...call, 0], [...call.subarray(0, -1)]])
        assert.throws(() => decodeSysRequest(new Uint8Array(bad)), TypeError, JSON.stringify(bad));
    const memcpy = sysProvider('SDL_memcpy'), title = sysProvider('SDL_SetWindowTitle');
    const int = value => ({kind: 'int', value}), string = text => ({kind: 'string', value: Buffer.from(text, 'latin1')});
    assert.equal(sysCallRefusal('SDL_memcpy', memcpy, [int(1n), string('abc'), int(3n)]), null);
    assert.equal(sysCallRefusal('SDL_memcpy', memcpy, [int(1n), int(2n), int(3n), int(4n)]), null);
    assert.match(sysCallRefusal('SDL_memcpy', memcpy, [int(1n), string('ab\0'), int(3n)]), /ends with NUL/);
    assert.match(sysCallRefusal('SDL_memcpy', memcpy, [int(1n), int(2n)]), /needs 3 arguments/);
    assert.match(sysCallRefusal('SDL_memcpy', memcpy, [string('x'), int(2n), int(3n)]), /argument 1 is a string/);
    assert.match(sysCallRefusal('SDL_memcpy', memcpy, [int(1n), int(2n), {kind: 'real', value: 3}]), /floating-point/);
    // A C string reader stops at the first NUL either way.
    assert.equal(sysCallRefusal('SDL_SetWindowTitle', title, [int(1n), string('T\0'), int(2n)]), null);
});

// ---------------------------------------------------------------------------
// Pointer parameters ('ptr4', 'rect'): the script library's SDL_ttf calls
// (validation/ide-ttf-20261204).

test('pointer parameters admit ^variable and ^structure members; other forms keep their refusals', () => {
    for (const name of ['TTF_SizeUTF8', 'TTF_RenderUTF8_Shaded', 'TTF_RenderUTF8_Blended', 'TTF_SetFontDirection',
        'TTF_SetFontScriptName', 'SDL_QueryTexture', 'SDL_RenderCopy', 'SDL_ComposeCustomBlendMode'])
        assert.equal(sysProvider(name)?.kind, 'call', name);
    const c = compileSource('DIM rc{x%,y%,w%,h%}\nSYS "TTF_SizeUTF8", @vdu.hf%, "x", ^W%, ^rc.h%\n' +
        'SYS "SDL_QueryTexture", 1, 0, ^w%, ^rc.w%, ^rc.h%\nSYS "SDL_RenderCopy", @memhdc%, 1, FALSE, rc{}\n', native).c;
    assert.match(c, /cb_sys_pointer_in\(/);
    assert.match(c, /cb_sys_pointer_out\([^;]*, 4u, 1\)/);
    assert.match(c, /cb_struct_member_address\(\*[a-z_0-9]+, "\\150\\045"\)/);
    assert.match(c, /cb_sys_pointer_disjoint\(/);
    // A value parameter still refuses ^; a pointer parameter wants ^ alone.
    refusal('SYS "TTF_SizeUTF8", ^x%, "x", 0, 0\n', native, 'unsupported-sys-call', 1, 21, /argument 1 passes an address/);
    refusal('SYS "TTF_SizeUTF8", 0, "x", ^x% + 4, 0\n', native, 'unsupported-sys-call', 1, 29, /argument 3 must be \^variable alone/);
    refusal('SYS "TTF_SizeUTF8", 0, "x", "w", 0\n', native, 'unsupported-sys-call', 1, 29, /argument 3 is a string/);
    refusal('DIM s{a%(2)}\nSYS "TTF_SizeUTF8", 0, "x", ^s.a%(1), 0\n', native, 'unsupported-raw-memory', 2, 30, /array member/);
    refusal('SYS "TTF_SizeUTF8", 0, "x", ^x%, 0\n', {target: 'native', allowNativeGraphics: true, numericProfile: 'binary64'},
        'unsupported-sys-call', 1, 1, /binary64/);
});

// Fake renderer memory: ops 50-53 and SDL_malloc/SDL_free, written
// separately from src/renderer-memory.mjs.
function memoryRenderer(functions) {
    const blocks = new Map(), trace = [];
    let next = 0x7000000000n;
    const symbols = {SDL_malloc: 0x10000n, SDL_free: 0x20000n, TTF_SizeUTF8: 0x30000n, SDL_RenderCopy: 0x40000n};
    const find = address => { for (const [base, bytes] of blocks) if (address >= base && address < base + BigInt(bytes.length)) return [bytes, Number(address - base)]; throw new Error(`no block at ${address}`); };
    const join = (low, high) => (BigInt(high >>> 0) << 32n) | BigInt(low >>> 0);
    const memory = {
        read: (address, n) => { const [bytes, at] = find(address); return bytes.subarray(at, at + n); },
        write: (address, data) => { const [bytes, at] = find(address); Buffer.from(data).copy(bytes, at); }
    };
    return {trace, provider: {request(operation, args) {
        if (operation === 50) { trace.push('open'); return [...words(0x6000000000n), ...words(0x6100000000n)]; }
        if (operation === 51) {
            const address = join(args[0], args[1]), out = Buffer.alloc(64);
            memory.read(address, args[2]).copy(out);
            trace.push({read: address, bytes: args[2]});
            return Array.from({length: 16}, (_, i) => out.readInt32LE(i * 4));
        }
        if (operation === 52) {
            const b = Buffer.from(args), address = b.readBigUInt64LE(0);
            memory.write(address, b.subarray(8));
            trace.push({write: address, bytes: [...b.subarray(8)]});
            return [];
        }
        if (operation !== 22) return operation === 21 ? [] : [0];
        const request = decode(args);
        if (request.resolve !== undefined) return words(symbols[request.resolve] ?? 0);
        const name = Object.keys(symbols).find(key => symbols[key] === request.address);
        trace.push({call: name, args: request.args});
        if (name === 'SDL_malloc') { const base = next; next += 0x1000n; blocks.set(base, Buffer.alloc(Number(request.args[0]))); return words(base); }
        if (name === 'SDL_free') { blocks.delete(request.args[0]); return words(0); }
        return words(functions[name](memory, ...request.args));
    }}};
}

test('a pointer into the program is copied to a renderer block and back; NULL and renderer addresses pass unchanged', posix, async t => {
    const size = (memory, font, text, w, h) => {
        const out = Buffer.alloc(4);
        if (w) { out.writeInt32LE(text.length * 7); memory.write(w, out); }
        if (h) { out.writeInt32LE(-13); memory.write(h, out); }
        return 0n;
    };
    const fake = memoryRenderer({TTF_SizeUTF8: size});
    const result = await run(t, ['DIM rc{x%,y%,w%,h%}', 'W% = 5 : rc.h% = 9 : rc.x% = 1',
        'SYS "TTF_SizeUTF8", 1, "abc", ^W%, ^rc.h% TO r%', 'PRINT W%, rc.h%, rc.x%, r%',
        'SYS "TTF_SizeUTF8", 1, "abcd", 0, ^w%', 'PRINT w%',
        'SYS "SDL_malloc", 8 TO m%%', 'SYS "TTF_SizeUTF8", 1, "ab", m%%, m%%+4', 'PRINT !m%%, m%%!4'].join('\n') + '\n', fake);
    assert.equal(result.exitCode, 0, result.error);
    assert.equal(result.text, '        21       -13         1         0\n       -13\n        14       -13\n');
    const calls = fake.trace.filter(entry => entry.call === 'TTF_SizeUTF8');
    // The first call receives two fresh blocks, not the program's addresses.
    assert.ok(calls[0].args[2] >= 0x7000000000n && calls[0].args[3] >= 0x7000000000n && calls[0].args[2] !== calls[0].args[3]);
    assert.equal(calls[1].args[2], 0n);
    // A renderer block passes as it is: no copy, no extra allocation.
    const m = fake.trace.filter(entry => entry.call === 'SDL_malloc').at(-1);
    assert.equal(calls[2].args[3] - calls[2].args[2], 4n);
    assert.ok(calls[2].args[2] >= 0x7000000000n);
    assert.equal(m.args[0], 8n);
    // Copy in (op 52) before the call, copy out (op 51) and SDL_free after.
    const first = fake.trace.indexOf(calls[0]);
    assert.deepEqual(fake.trace.slice(first - 4, first).map(e => e.call ?? Object.keys(e)[0]), ['SDL_malloc', 'write', 'SDL_malloc', 'write']);
    assert.deepEqual(fake.trace.slice(first + 1, first + 5).map(e => e.call ?? Object.keys(e)[0]), ['read', 'SDL_free', 'read', 'SDL_free']);
});

test('overlapping copied pointers and low addresses are refused at run time', posix, async t => {
    const fake = memoryRenderer({TTF_SizeUTF8: () => 0n});
    const same = await run(t, 'SYS "TTF_SizeUTF8", 1, "a", ^W%, ^W%\n', fake);
    assert.equal(same.exitCode, 1);
    assert.match(same.error, /SYS refused: two SYS pointer arguments name overlapping bytes/);
    const low = await run(t, 'x%% = ^W%\nSYS "TTF_SizeUTF8", 1, "a", &FFFF, 0\n', memoryRenderer({TTF_SizeUTF8: () => 0n}));
    assert.equal(low.exitCode, 1);
    assert.match(low.error, /SYS refused: a SYS pointer argument below &10000/);
});

test('the provider admits a pointer argument only as NULL or inside a renderer region', async () => {
    const {createRendererMemoryPolicy} = await import('../src/renderer-memory.mjs');
    const {sysPointerParam} = await import('../src/compiler/sys-call.mjs');
    const policy = createRendererMemoryPolicy(message => new Error(message));
    const split = value => [Number(BigInt.asIntN(32, value & 0xFFFFFFFFn)), Number(BigInt.asIntN(32, value >> 32n))];
    policy.pointer(0n, 4, true);
    assert.throws(() => policy.pointer(0x7000000000n, 4, true), /before its window was opened/);
    policy.admit(50, [...split(0x100000n), ...split(0x2100000n), ...split(0x3000000n)]);
    policy.completed(50, [...split(0x6000000000n), ...split(0x6100000000n)]);
    await policy.called('SDL_malloc', [{kind: 'int', value: 16n}], 0x7000000000n, async () => null);
    policy.pointer(0x7000000000n + 12n, 4, true);
    policy.pointer(0x7000000000n, 16, false);
    policy.pointer(0x6000000000n, 4, true);
    assert.throws(() => policy.pointer(0x7000000000n + 13n, 4, true), /outside every region/);
    assert.throws(() => policy.pointer(0x200000n, 4, true), /outside every region/);
    await policy.called('SDL_GetClipboardText', [], 0x7300000000n, async () => [5]);
    assert.throws(() => policy.pointer(0x7300000000n, 4, true), /read-only/);
    assert.deepEqual(sysPointerParam('ptr4'), {bytes: 4, write: true});
    assert.deepEqual(sysPointerParam('rect'), {bytes: 16, write: false});
    assert.equal(sysPointerParam('int'), null);
    assert.match(sysCallRefusal('TTF_SizeUTF8', sysProvider('TTF_SizeUTF8'),
        [{kind: 'int', value: 1n}, {kind: 'string', value: Buffer.from('a')}, {kind: 'string', value: Buffer.from('w')}, {kind: 'int', value: 0n}]),
        /argument 3 is a string/);
});
