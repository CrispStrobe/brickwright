// SPDX-License-Identifier: BSD-3-Clause
// Revision-5 operation 22 (SYS) in the real native BBCSDL dispatcher of
// src/native-sdl-graphics.mjs, and through its provider policy.
import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {nativeSDLGraphicsSource} from '../src/native-sdl-graphics.mjs';
import {runCompiledNativeSDL} from '../src/run-compiled-native-sdl.mjs';
import {hostSDLTarget} from '../scripts/sdl-native-targets.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const supported = process.platform === 'linux' || process.platform === 'darwin';
const pack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native', hostSDLTarget(), 'runtime'));
const required = process.env.CRISPBASIC_REQUIRE_NATIVE_SDL === '1';
const sdlAvailable = supported && existsSync(join(pack, 'runtime.json'));
const sdlExecution = {skip: !sdlAvailable && !required && 'matching full native SDL runtime unavailable', timeout: 90000};
const env = {SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy',
    ...(process.platform === 'linux' ? {SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'offscreen'} : {})};

// The dispatcher itself has no table: the provider checks calls before they
// reach it. Driving its file protocol by hand reaches functions such as
// SDL_strlen, which make the exact argument bytes observable.
async function dispatcher(t) {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-native-sdl-sys-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    await writeFile(join(directory, 'dispatcher.bas'), nativeSDLGraphicsSource({sequencedFiles: true}), 'latin1');
    const child = spawn(process.execPath, [join(root, 'scripts/run-sdl-native.mjs'), join(directory, 'dispatcher.bas')], {cwd: directory,
        env: {...process.env, ...env, CRISP_BASIC_SDL_RUNTIME_PACK: pack}, stdio: ['ignore', 'pipe', 'pipe'], detached: true});
    let stderr = '';
    child.stderr.on('data', chunk => { stderr += chunk; });
    // The launcher starts bbcsdl as its own child: end the whole group.
    t.after(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} });
    const response = async sequence => {
        const deadline = Date.now() + 20000;
        for (;;) {
            try {
                const bytes = await readFile(join(directory, `response-${sequence}.bin`));
                assert.equal(bytes.readUInt32LE(0), 0x31474243);
                assert.equal(bytes.readInt32LE(4), sequence);
                const count = bytes.readInt32LE(12);
                return {status: bytes.readInt32LE(8), results: Array.from({length: count}, (_, i) => bytes.readInt32LE(16 + i * 4)),
                    message: bytes.subarray(16 + 4 * count).toString('latin1')};
            } catch (cause) { if (cause.code !== 'ENOENT') throw cause; }
            assert.ok(Date.now() < deadline, `no response ${sequence}; stderr ${stderr}`);
            await new Promise(resolve => setTimeout(resolve, 5));
        }
    };
    let sequence = 0;
    const request = async payload => {
        const packet = Buffer.alloc(16 + payload.length);
        packet.writeUInt32LE(0x31474243, 0); packet.writeInt32LE(++sequence, 4);
        packet.writeInt32LE(22, 8); packet.writeInt32LE(payload.length, 12); payload.copy(packet, 16);
        await writeFile(join(directory, 'request.next'), packet);
        const requestPath = join(directory, `request-${sequence}.bin`);
        await rename(join(directory, 'request.next'), requestPath);
        const reply = await response(sequence);
        await Promise.all([rm(requestPath), rm(join(directory, `response-${sequence}.bin`))]);
        if (reply.status !== 0) return reply;
        assert.equal(reply.results.length, 2);
        return (BigInt(reply.results[1]) << 32n) | BigInt(reply.results[0] >>> 0);
    };
    await response(0);
    const lookup = name => request(Buffer.concat([Buffer.from([1]), Buffer.from(name, 'latin1')]));
    const call = (address, ...args) => request(Buffer.concat([Buffer.from([2]),
        (() => { const b = Buffer.alloc(9); b.writeBigInt64LE(address); b[8] = args.length; return b; })(),
        ...args.map(arg => {
            if (typeof arg === 'bigint') { const b = Buffer.alloc(9); b[0] = 1; b.writeBigInt64LE(arg, 1); return b; }
            const bytes = Buffer.from(arg, 'latin1'), b = Buffer.alloc(5); b[0] = 3; b.writeUInt32LE(bytes.length, 1);
            return Buffer.concat([b, bytes]);
        })]));
    return {lookup, call, request};
}

test('the sequenced mailbox resolves names, passes 64-bit integers and NUL-terminated string copies, and reads handles', sdlExecution, async t => {
    assert.ok(sdlAvailable, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
    const {lookup, call, request} = await dispatcher(t);
    assert.equal(await lookup('SetWindowText'), 0n);
    assert.equal(await lookup('NoSuchFunctionAnywhere'), 0n);
    const strlen = await lookup('SDL_strlen'), memcpy = await lookup('SDL_memcpy'), memcmp = await lookup('SDL_memcmp');
    for (const address of [strlen, memcpy, memcmp]) assert.ok(address >= 0x10000n);
    // 65,521 bytes fill the 65,536-byte request exactly (15 bytes of framing).
    for (const text of ['', 'a', 'hello world', '\x80\xff\xfe', 'x'.repeat(300), 'y'.repeat(65521)])
        assert.equal(await call(strlen, text), BigInt(text.length), `strlen of ${text.length} bytes`);
    assert.equal(await call(strlen, 'ab\0cd'), 2n, 'a C reader stops at an embedded NUL');
    // memcpy with length 0 returns its destination: every 64-bit pattern
    // reaches the integer register and comes back unchanged.
    for (const value of [0n, 1n, -1n, 0x7fffffffn, 0x80000000n, 0xffffffffn, 0x100000000n,
        0x123456789abcdef0n, -0x8000000000000000n, 0x7fffffffffffffffn])
        assert.equal(BigInt.asIntN(64, await call(memcpy, value, 'x', 0n)), value);
    // A copied string is the exact bytes followed by NUL.
    const malloc = await lookup('SDL_malloc'), free = await lookup('SDL_free');
    const block = await call(malloc, 16n);
    assert.ok(block > 0n);
    await call(memcpy, block, 'a\0\xffz', 5n);
    assert.equal(await call(memcmp, block, 'a\0\xffz', 5n), 0n);
    assert.notEqual(await call(memcmp, block, 'a\0\xffy', 5n), 0n);
    await call(free, block);
    const hwnd = await request(Buffer.from([3, 1])), memhdc = await request(Buffer.from([3, 2])), hpal = await request(Buffer.from([3, 3]));
    for (const handle of [hwnd, memhdc, hpal]) assert.ok(handle > 0x10000n);
    assert.equal(new Set([hwnd, memhdc, hpal]).size, 3);
    // @memhdc% as an extra argument runs the call on BBCSDL's GUI thread.
    const flags = await lookup('SDL_GetWindowFlags');
    assert.equal(await call(flags, hwnd, memhdc) & 0x1ffn, await call(flags, hwnd) & 0x1ffn);
    // @hwo% is the one assignable handle (TouchIDE line 61).
    const set = value => { const b = Buffer.alloc(6); b[0] = 4; b[1] = 4; b.writeInt32LE(value, 2); return request(b); };
    assert.equal(await set(5), 0n);
    assert.equal(await request(Buffer.from([3, 4])), 5n);
    assert.equal(await set(0), 0n);
    assert.equal(await request(Buffer.from([3, 4])), 0n);
    const bad = await request(Buffer.from([5]));
    assert.equal(bad.status, 254);
});

async function compileNative(t, source) {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-native-sdl-sysc-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const cPath = join(directory, 'program.c'), executable = join(directory, 'program');
    await writeFile(cPath, compileSource(source, {allowNativeGraphics: true, filename: 'sys.bas'}).c);
    const build = spawnSync(process.env.CRISP_BASIC_C99_CC || (process.platform === 'darwin' ? 'cc' : 'gcc'),
        ['-std=c99', '-O1', cPath, '-lm', '-o', executable], {encoding: 'utf8', timeout: 30000});
    assert.equal(build.status, 0, build.stderr);
    return executable;
}
const runNative = executable => runCompiledNativeSDL(executable, {timeoutMs: 30000, sdl: {runtimePack: pack, env}});

test('compiled IDE calls execute in the renderer and missing names raise error 51', sdlExecution, async t => {
    assert.ok(sdlAvailable, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
    const result = await runNative(await compileNative(t, [
        'ON ERROR PRINT "E";ERR;" ";REPORT$ : END',
        'Title$ = "SDLIDE version 1.44a"',
        'SYS "SDL_SetWindowTitle", @hwnd%, Title$, @memhdc%',
        'SYS "SDL_GetPerformanceCounter" TO N%%', 'PRINT N%% > 0',
        'SYS "SDL_SetHint", "SDL_RENDER_SCALE_QUALITY", "linear" TO h%', 'PRINT h%',
        'Chromebook% = FALSE', 'IF SYS("SDL_IsChromebook") SYS "SDL_IsChromebook" TO Chromebook%', 'PRINT Chromebook%',
        'SYS "SDL_malloc", 16 TO m%%', 'SYS "SDL_memcpy", m%%, "abc", 4 TO r%%', 'PRINT r%% - m%%', 'SYS "SDL_free", m%%',
        'SYS "SetWindowText", @hwnd%, Title$'].join('\n') + '\n'));
    assert.equal(result.exitCode, 0, result.stderr.toString());
    assert.equal(result.graphics.graphicsRevision, 6);
    assert.equal(result.stdout.toString('latin1'), '        -1\n         1\n         0\n         0\nE51 No such system call\n'.replace(/\n/g, '\r\n'));
});

// The expected bytes are the pinned reference's for the same program
// (scripts/run-sdl-native.mjs with CRISP_BASIC_VDU_STDOUT=1).
test('the display origin, zoom and pan are assigned and read in the renderer (TouchIDE 37, 70-72, 354)', sdlExecution, async t => {
    assert.ok(sdlAvailable, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
    const result = await runNative(await compileNative(t, [
        'ON ERROR PRINT "E";ERR;" ";REPORT$ : END',
        'PRINT @ox%;@oy%;@zoom%;@panx%;@pany%',
        '@ox% = 5 : @oy% = -3 : @panx% = 7 : @pany% = 9 : @zoom% = &10000',
        'PRINT @ox%;@oy%;@zoom%;@panx%;@pany%',
        '@ox% = 0 : @oy% = 0 : @panx% = 0 : @pany% = 0 : @zoom% = &8000',
        'PRINT @ox%;@oy%;@zoom%;@panx%;@pany%',
        '@ox% = 2.7 : PRINT @ox%', '@ox% = -1 : PRINT @ox%', '@zoom% = 2147483648'].join('\n') + '\n'));
    assert.equal(result.exitCode, 0, result.stderr.toString());
    assert.equal(result.stdout.toString('latin1'),
        '         003276800\r\n         5-36553679\r\n         003276800\r\n         2\r\n        -1\r\nE20 Number too big\r\n');
});

test('the provider refuses calls the table does not admit, before the renderer sees them', sdlExecution, async t => {
    assert.ok(sdlAvailable, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
    for (const [source, pattern] of [
        ['f%% = SYS("SDL_malloc") + 16\nSYS f%%, 1\n', /SYS by address &[0-9A-F]+ was not returned by this renderer for an admitted function/],
        ['SYS "SDL_free", 2.5\n', /argument 1 is a floating-point value/],
        ['SYS "SDL_malloc", 8 TO m%%\nSYS "SDL_memcpy", m%%, "ab"+CHR$0, 3\n', /argument 2 ends with NUL/]]) {
        const result = await runNative(await compileNative(t, source)).then(() => null, error => error);
        assert.ok(result, source);
        assert.match(result.message, pattern, source);
    }
});

// SDL_ttf through pointer parameters (validation/ide-ttf-20261204). The
// font is the pinned checkout's lib/DejaVuSans.ttf; expected bytes are the
// reference's for the same program, synchronised after each PRINT (see
// that README: unsynchronised SDL_ttf calls race the GUI thread there).
const upstream = resolve(process.env.CRISP_BASIC_UPSTREAM || join(root, '.build/BBCSDL'));
function pinnedFont(directory) {
    const lock = JSON.parse(readFileSync(join(root, 'ide/upstream.lock.json'), 'utf8'));
    const font = spawnSync('git', ['-C', upstream, 'show', `${lock.bbcSDL.commit}:lib/DejaVuSans.ttf`], {maxBuffer: 16 << 20});
    if (font.status !== 0) return null;
    writeFileSync(join(directory, 'DejaVuSans.ttf'), font.stdout);
    return join(directory, 'DejaVuSans');
}

test('SDL_ttf sizes and texture queries write ^variables and structure members as in the reference', sdlExecution, async t => {
    assert.ok(sdlAvailable, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-native-sdl-ttf-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const font = pinnedFont(directory);
    if (!font) { t.skip('pinned BBCSDL checkout unavailable for the font'); return; }
    const result = await runNative(await compileNative(t, [
        'ON ERROR PRINT "E";ERR;" ";REPORT$ : END', 'MODE 8',
        `OSCLI "FONT ""${font}"",12" : IF POS REM sync`, 'DIM rc{x%,y%,w%,h%}', 'W% = -7 : H% = -9',
        'SYS "TTF_SizeUTF8",@vdu.hf%,"Hello",^W%,^H% TO r%', 'PRINT W%,H%,r% : IF POS REM sync',
        'SYS "TTF_SizeUTF8",0,"Hello",^rc.w%,^rc.h% TO r%', 'PRINT rc.w%,rc.h%,r% : IF POS REM sync',
        'SYS "TTF_RenderUTF8_Shaded",@vdu.hf%,"Hello",&FFFFFF,0 TO s%%',
        'SYS "SDL_CreateTextureFromSurface",@memhdc%,s%% TO t%%', 'SYS "SDL_FreeSurface",s%%',
        'SYS "SDL_QueryTexture",t%%,FALSE,FALSE,^rc.w%,^rc.h%,@memhdc% TO r%', 'PRINT rc.w%,rc.h%,r%',
        'SYS "SDL_RenderCopy",@memhdc%,t%%,FALSE,rc{} TO r%', 'PRINT r%', 'SYS "SDL_DestroyTexture",t%%,@memhdc%'].join('\n') + '\n'));
    assert.equal(result.exitCode, 0, result.stderr.toString());
    assert.equal(result.stdout.toString('latin1'), '\x16\x08' + ['        40        19         0', '         0         0        -1',
        '        40        19         0', '         0', ''].join('\r\n'));
});

test('the provider refuses a pointer argument outside every renderer region', sdlExecution, async t => {
    assert.ok(sdlAvailable, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
    // Stay outside the BASIC heap even when BBCSDL can reserve a large low-address arena.
    const result = await runNative(await compileNative(t, 'x%% = ^W%\ninvalid%% = 1125899906842624\nSYS "TTF_SizeUTF8", 0, "x", invalid%%, 0\n')).then(() => null, error => error);
    assert.ok(result);
    assert.match(result.message, /renderer memory &4000000000000 \(4 bytes\) is outside every region/);
});
