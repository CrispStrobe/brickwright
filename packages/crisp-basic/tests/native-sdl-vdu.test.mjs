// SPDX-License-Identifier: BSD-3-Clause
// W1b in the real native BBCSDL renderer: VDU structures, renderer memory
// (revision 5, operations 50-53), SYS structure arguments and struct views
// over SDL_malloc blocks. Expected outputs are the pinned reference's
// (scripts/run-sdl-native.mjs with CRISP_BASIC_VDU_STDOUT=1, BBCSDL
// 6c302988) for the same programs; reads follow a POS sync because the
// reference's own unsynchronised VDU reads can be stale.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {runCompiledNativeSDL} from '../src/run-compiled-native-sdl.mjs';
import {hostSDLTarget} from '../scripts/sdl-native-targets.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const supported = process.platform === 'linux' || process.platform === 'darwin';
const pack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native', hostSDLTarget(), 'runtime'));
const required = process.env.CRISPBASIC_REQUIRE_NATIVE_SDL === '1';
const sdlAvailable = supported && existsSync(join(pack, 'runtime.json'));
const sdlExecution = {skip: !sdlAvailable && !required && 'matching full native SDL runtime unavailable', timeout: 180000};
const env = {SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy',
    ...(process.platform === 'linux' ? {SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'offscreen'} : {})};

async function compileNative(t, source) {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-native-sdl-vdu-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const cPath = join(directory, 'program.c'), executable = join(directory, 'program');
    await writeFile(cPath, compileSource(source, {allowNativeGraphics: true, filename: 'vdu.bas'}).c);
    const build = spawnSync(process.env.CRISP_BASIC_C99_CC || (process.platform === 'darwin' ? 'cc' : 'gcc'),
        ['-std=c99', '-O1', cPath, '-lm', '-o', executable], {encoding: 'utf8', timeout: 60000});
    assert.equal(build.status, 0, build.stderr);
    return executable;
}
const runNative = executable => runCompiledNativeSDL(executable, {timeoutMs: 60000, sdl: {runtimePack: pack, env}});
const crlf = text => text.replace(/\n/g, '\r\n');

test('VDU structures, the palette and SYS structure arguments match the reference', sdlExecution, async t => {
    assert.ok(sdlAvailable, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
    const result = await runNative(await compileNative(t, [
        'MODE 8', 'IF POS REM sync', 'DIM pal{a%(15)}, edit{x%,y&,z#,w%%,q%(2)}', 'PRINT DIM(edit{}), DIM(pal{})',
        'SYS "SDL_memcpy", pal{}, @hpal%, 64', 'PRINT ~pal.a%(0) AND &FFFFFF, ~pal.a%(15) AND &FFFFFF',
        'pal.a%(1) = &FF112233', 'SYS "SDL_memcpy", @hpal%, pal{}, 64', 'PRINT ~@hpal%!4',
        'VDU 24,100;100;500;400;', 'IF POS REM sync', 'PROCr', 'PRINT ^@vdu.l.x% - @vdu%, ^@vdu.hr% - @vdu%, ^@char.y% - @vdu%', 'END',
        'DEF PROCr',
        'IF @vdu.hr% THEN LOCAL rc{} : DIM rc{0%(3)} : SYS "SDL_memcpy", rc{}, @vdu.hr%, 16 : PRINT rc.0%(2), rc.0%(3)',
        'ENDPROC'].join('\n') + '\n'));
    assert.equal(result.exitCode, 0, result.stderr.toString());
    assert.equal(result.stdout.toString('latin1'), '\x16\x08' + crlf('        33        64\n         0    FFFFFF\n  FF112233\n') +
        '\x18d\x00d\x00\xf4\x01\x90\x01' + crlf('       201       151\n         8        -8       220\n'));
    const operations = new Set(result.requests.map(request => request.operation));
    for (const operation of [22, 50, 51, 52]) assert.ok(operations.has(operation), `operation ${operation}`);
});

test('macOS logical rectangle fills preserve the pixel differences used by SDLIDE menus', {
    ...sdlExecution, skip: (process.platform !== 'darwin' && 'macOS renderer') || sdlExecution.skip
}, async t => {
    const executable = await compileNative(t, [
        'MODE 8', 'COLOUR 1,16,32,64', 'COLOUR 2,128,64,32', 'COLOUR 3,32,128,16',
        'GCOL 0,1 : RECTANGLE FILL 60,60,180,180',
        'GCOL 0,2 : RECTANGLE FILL 120,120,100,100',
        'VDU 24,100;100;200;200;',
        'GCOL 1,3 : RECTANGLE FILL 80,80,150,150',
        'VDU 26',
        'a%=TINT(110,110) : b%=TINT(160,160) : c%=TINT(90,90)',
        'GCOL 2,3 : RECTANGLE FILL 100,100,100,100',
        'd%=TINT(110,110) : e%=TINT(160,160)',
        'PRINT a%;",";b%;",";c%;",";d%;",";e%'
    ].join('\n') + '\n');
    const result = await runCompiledNativeSDL(executable, {timeoutMs: 60000,
        sdl: {runtimePack: pack, env: {...env, SDL_VIDEODRIVER: 'dummy', SDL_MAC_BACKGROUND_APP: '1'}}});
    assert.equal(result.exitCode, 0, result.stderr.toString());
    const rgb = (red, green, blue) => red | green << 8 | blue << 16;
    const expected = [rgb(48, 160, 80), rgb(160, 192, 48), rgb(16, 32, 64),
        rgb(32, 128, 16), rgb(32, 128, 16)].join(',');
    assert.ok(result.stdout.toString('latin1').endsWith(expected + '\r\n'), result.stdout.toString('latin1'));
});

test('plain graphics text measurement matches the VDU cursor advance', sdlExecution, async t => {
    const font = join(pack, 'lib', 'DejaVuSans.ttf');
    const fixture = [
        'MODE 8', 'PROCmeasure', ...(existsSync(font) ? ['OSCLI "FONT """+@lib$+"DejaVuSans"",16"', 'PROCmeasure'] : []),
        'END',
        'DEF PROCmeasure',
        'LOCAL table%%, ok%, n%, i%, match%',
        'DIM table%% LOCAL 379',
        'SYS "crisp_sdl_graphics_text_advances", table%%, @memhdc% TO ok%',
        'PRINT "table:";ok%',
        'FOR j%=1 TO 5',
        'READ a$',
        'n%=0',
        'IF LEN(a$)>0 THEN',
        'FOR i%=1 TO LEN(a$)',
        'n%+=table%%!((ASCMID$(a$,i%)-32)*4)',
        'NEXT',
        'ENDIF',
        'match%=(n%=FNadvance(a$))',
        'VDU 4 : PRINT "match:";match%',
        'NEXT',
        'RESTORE', 'ENDPROC',
        'DEF FNadvance(s$)',
        'IF POS REM SDL thread sync.',
        'LOCAL @vdu.l.x%,@vdu.l.y%,@vdu.w.c&',
        'VDU 5,23,16,64;0;0;0;',
        '@vdu.l.y%=&1000',
        'IF POS REM SDL thread sync.',
        'PRINT s$;CHR$0;CHR$0;',
        'IF POS REM SDL thread sync.',
        '=2*@vdu.l.x%',
        'DATA "       Run Program","",W,i,"To AV fi"'
    ].join('\n') + '\n';
    const executable = await compileNative(t, fixture);
    const result = await runCompiledNativeSDL(executable, {timeoutMs: 60000,
        sdl: {runtimePack: pack, env: {...env, SDL_VIDEODRIVER: 'dummy', SDL_MAC_BACKGROUND_APP: '1'}}});
    assert.equal(result.exitCode, 0, result.stderr.toString());
    const display = result.stdout.toString('latin1');
    const matches = [...display.matchAll(/match: *(-?\d+)/g)].map(([, value]) => Number(value));
    assert.deepEqual(matches, Array(existsSync(font) ? 10 : 5).fill(-1), JSON.stringify(display));
    assert.match(display, /table: *-1/);
});

test('struct views over SDL_malloc blocks follow the reference (SDLIDE compare)', sdlExecution, async t => {
    assert.ok(sdlAvailable, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
    const result = await runNative(await compileNative(t, [
        'MODE 8', 'DIM edit{link%%, line1%, line2%, op&}, a{} = edit{}, b{} = edit{}', 'start%% = 0',
        'FOR i% = 1 TO 4', 'SYS "SDL_malloc", DIM(edit{}) TO new%%', 'PROC_setptr(a{}, new%%)',
        'a.link%% = start%% : a.line1% = i% : a.line2% = i% * 100 : a.op& = 64 + i%', 'start%% = new%%', 'NEXT',
        'PROC_setptr(a{}, start%%) : PROC_setptr(b{}, 0)',
        'WHILE a{} : n%% = a.link%% : a.link%% = b{} : PROC_setptr(b{}, a{}) : PROC_setptr(a{}, n%%) : ENDWHILE',
        'WHILE b{}', 'PRINT b.line1%, b.line2%, CHR$(b.op&), ?(b{}+16) = b.op&', 'link%% = b{}',
        'PROC_setptr(b{}, b.link%%)', 'SYS "SDL_free", link%%', 'ENDWHILE', 'END',
        'DEF PROC_setptr(RETURN d{},p%%) : PTR(d{}) = p%% : ENDPROC'].join('\n') + '\n'));
    assert.equal(result.exitCode, 0, result.stderr.toString());
    assert.equal(result.stdout.toString('latin1'), '\x16\x08' + crlf([1, 2, 3, 4].map(i =>
        `${String(i).padStart(10)}${String(i * 100).padStart(10)}${String.fromCharCode(64 + i)}${'-1'.padStart(19)}\n`).join('')));
});

test('renderer memory outside the reported and allocated regions is refused', sdlExecution, async t => {
    assert.ok(sdlAvailable, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
    for (const [source, pattern] of [
        ['SYS "SDL_malloc", 17 TO m%%\nPRINT ?(m%%+17)\n', /renderer memory &[0-9A-F]+ \(1 byte\) is outside every region/],
        ['SYS "SDL_malloc", 8 TO m%%\nSYS "SDL_free", m%%\nPRINT !m%%\n', /outside every region/],
        ['PRINT @vdu%!256\n', /outside every region/]]) {
        const result = await runNative(await compileNative(t, source)).then(() => null, error => error);
        assert.ok(result, source);
        assert.match(result.message, pattern, source);
    }
});
