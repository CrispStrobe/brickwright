// SPDX-License-Identifier: BSD-3-Clause
// SDL_ttf and the script library through the native SDL provider (graphics
// ABI revision 5, operation 22 with pointer parameters, operations 50-53):
// the same BASIC programs run in the pinned native BBCSDL interpreter and as
// independently compiled C programs whose SYS calls execute in the pinned
// BBCSDL renderer. Programs print sizes, return values, VDU variables after
// drawing and checksums of TINT samples over the drawn text, never
// host-assigned addresses.
//
// Usage: node ttf-probe.mjs reference   (pinned bbcsdl, CRISP_BASIC_VDU_STDOUT=1)
//        node ttf-probe.mjs compiled    (C99 compiler + native SDL provider;
//                                        CB_CFLAGS selects e.g. sanitizers)
//        node ttf-probe.mjs compare [compiled-file-suffix]
// The pinned checkout is CRISP_BASIC_UPSTREAM or .build/BBCSDL. Results:
// reference-<host>.json, compiled-<host><suffix>.json, comparison-<host><suffix>.json.
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir, platform, arch} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileSource, CompileError} from '../../../src/compiler/index.mjs';
import {decodeInterpreterSource} from '../../../src/detokenize.mjs';
import {runCompiledNativeSDL} from '../../../src/run-compiled-native-sdl.mjs';
import {hostSDLTarget} from '../../../scripts/sdl-native-targets.mjs';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '../../..');
const host = `${platform()}-${arch()}`;
const pack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native', hostSDLTarget(), 'runtime'));
const env = {SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy',
    ...(platform() === 'linux' ? {SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'offscreen'} : {})};
const lock = JSON.parse(readFileSync(join(root, 'ide/upstream.lock.json'), 'utf8'));
const checkout = resolve(process.env.CRISP_BASIC_UPSTREAM || join(root, '.build/BBCSDL'));
const pinned = path => execFileSync('git', ['-C', checkout, 'show', `${lock.bbcSDL.commit}:${path}`], {maxBuffer: 64 << 20});
// The library as SDLIDE INSTALLs it, appended after END on both sides.
const script = decodeInterpreterSource(pinned('lib/script.bbc'), {filename: 'lib/script.bbc'}).split(/\r?\n/);
const dlglibWidth = ['DEF FN_stringwidth(a$)', 'IF POS REM SDL thread sync.', 'LOCAL @vdu.l.x%,@vdu.l.y%,@vdu.w.c&',
    'VDU 5,23,16,64;0;0;0;', '@vdu.l.y% = &1000', 'IF POS REM SDL thread sync.', 'PRINT a$;CHR$0;CHR$0;',
    'IF POS REM SDL thread sync.', '= 2 * @vdu.l.x%'];

export const cases = [];
const add = (id, lines, {library = false, width = false} = {}) => cases.push({id, lines, library, width});
const trap = 'ON ERROR PRINT "E";ERR;" ";REPORT$ : END';
// A TINT checksum over a rectangle of graphics units, every d% units.
const sum = ['DEF FNsum(x0%,y0%,x1%,y1%,d%)', 'LOCAL x%,y%,s%', 'FOR y%=y0% TO y1% STEP d%', 'FOR x%=x0% TO x1% STEP d%',
    's%=(s%*31 + TINT(x%,y%)) MOD 16777213', 'NEXT', 'NEXT', '=s%'];
// The font is created on BBCSDL's GUI thread: sync before @vdu.hf% is read
// (the reference's own unsynchronised read can be stale, see
// validation/ide-vdu-20261204, and SDL_ttf calls on the interpreter thread
// would race the GUI thread's use of the new face). Likewise every PRINT
// that precedes an SDL_ttf call without @memhdc% is followed by a sync: the
// call runs on the interpreter thread while the GUI thread may still draw
// that text with the same font, and the unsynchronised reference then
// varies between runs (TTF_SizeUTF8 of "Hel" gave 25 or 26 pixels).
const font = size => `OSCLI "FONT """ + Font$ + """,${size}" : IF POS REM sync`;

add('names', [trap, ...['TTF_SetFontDirection', 'TTF_SetFontScriptName', 'TTF_RenderUTF8_Blended', 'TTF_RenderUTF8_Shaded',
    'TTF_SizeUTF8', 'SDL_ComposeCustomBlendMode', 'SDL_CreateTextureFromSurface', 'SDL_FreeSurface', 'SDL_QueryTexture',
    'SDL_SetTextureBlendMode', 'SDL_RenderCopy', 'SDL_DestroyTexture'].map(name => `PRINT "${name} ";SYS("${name}") <> 0`)]);
add('font-handle', [trap, 'PRINT @vdu.hf% = 0', font(12), 'PRINT @vdu.hf% <> 0', 'f%% = @vdu.hf%', font(20), 'PRINT @vdu.hf% <> f%%']);
add('direction-script', [trap, font(12),
    'SYS "TTF_SetFontScriptName",@vdu.hf%,"Latn" TO r%', 'PRINT r% : IF POS REM sync', 'SYS "TTF_SetFontScriptName",@vdu.hf%,"Arab" TO r%', 'PRINT r% : IF POS REM sync',
    'SYS "TTF_SetFontDirection",@vdu.hf%,0 TO r%', 'PRINT r% : IF POS REM sync', 'SYS "TTF_SetFontDirection",@vdu.hf%,1 TO r%', 'PRINT r% : IF POS REM sync',
    'SYS "TTF_SetFontDirection",0,1 TO r%', 'PRINT r%']);
// TTF_SizeUTF8 into static, dynamic, array, structure and DIM-block
// integers; a failing call (no font) leaves them unchanged.
add('size-variables', [trap, font(12), 'DIM a%(3), s{w%,h%}', 'DIM b%% 7', 'W%=-7 : H%=-9 : w%=-1 : h%=-2',
    // UTF-8 text is built with CHR$ so that both sides see the same bytes
    // (the reference's source preparation re-encodes Latin-1 text as UTF-8).
    ...['"Hello"', '""', '"Wij"', '"A"+CHR$&C3+CHR$&A9+CHR$&C3+CHR$&BC'].flatMap(text => [
        `SYS "TTF_SizeUTF8",@vdu.hf%,${text},^W%,^H% TO r%`, 'PRINT W%,H%,r% : IF POS REM sync',
        `SYS "TTF_SizeUTF8",@vdu.hf%,${text}+"x",^w%,^h%`, 'PRINT w%,h% : IF POS REM sync',
        `SYS "TTF_SizeUTF8",@vdu.hf%,${text}+"xx",^a%(1),^a%(3)`, 'PRINT a%(0),a%(1),a%(2),a%(3) : IF POS REM sync',
        `SYS "TTF_SizeUTF8",@vdu.hf%,${text}+"xxx",^s.h%,^s.w%`, 'PRINT s.w%,s.h% : IF POS REM sync',
        `SYS "TTF_SizeUTF8",@vdu.hf%,${text}+"xxxx",b%%,b%%+4`, 'PRINT !b%%,b%%!4 : IF POS REM sync']),
    'W%=-7 : H%=-9', 'SYS "TTF_SizeUTF8",0,"Hello",^W%,^H% TO r%', 'PRINT W%,H%,r% : IF POS REM sync',
    'SYS "TTF_SizeUTF8",@vdu.hf%,"Hello",0,^H% TO r%', 'PRINT H%,r%']);
// The script library's pipeline, written out: render, texture, query,
// blend, copy, destroy; then pixels and the texture's size.
for (const [id, render] of [
    ['shaded', 'SYS "TTF_RenderUTF8_Shaded",@vdu.hf%,"Shaded text",&FF2040C0,&FF000000 TO s%%'],
    ['blended', 'SYS "TTF_RenderUTF8_Blended",@vdu.hf%,"Blended text",&FFFFFFFF TO s%%']])
    add(`pipeline-${id}`, [trap, 'MODE 8', font(16), 'IF POS REM sync', 'DIM rc{x%,y%,w%,h%}', render, 'PRINT s%% <> 0 : IF POS REM sync',
        'SYS "SDL_CreateTextureFromSurface",@memhdc%,s%% TO t%%', 'PRINT t%% <> 0', 'SYS "SDL_FreeSurface",s%%',
        'f% = -1 : a% = -1', 'SYS "SDL_QueryTexture",t%%,^f%,^a%,^rc.w%,^rc.h%,@memhdc% TO r%', 'PRINT ~f%,a%,rc.w%,rc.h%,r%',
        'rc.x% = 30 : rc.y% = 40', 'SYS "SDL_SetTextureBlendMode",t%%,1,@memhdc% TO r%', 'PRINT r%',
        'SYS "SDL_RenderCopy",@memhdc%,t%%,FALSE,rc{} TO r%', 'PRINT r%',
        'DIM src{x%,y%,w%,h%} : src.w% = rc.w% DIV 2 : src.h% = rc.h% : rc.y% = 100 : rc.w% = src.w%',
        'SYS "SDL_RenderCopy",@memhdc%,t%%,src{},rc{} TO r%', 'PRINT r%',
        'SYS "SDL_DestroyTexture",t%%,@memhdc%', 'PRINT FNsum(40,1024-200,500,1024-60,4)', 'END', ...sum]);
add('compose', [trap, 'SYS "SDL_ComposeCustomBlendMode",8,4,1,1,2,1,@memhdc% TO B%', 'PRINT ~B%',
    'SYS "SDL_ComposeCustomBlendMode",8,4,1,1,2,1 TO C%', 'PRINT B% = C%']);
// PROC_script verbatim (lib/script.bbc), VDU 5 in each GCOL plotting mode
// and VDU 4 text, with the IDE's own calls (SDLIDE 3876-3877, 4425).
add('script-vdu5', [trap, 'MODE 8', font(14), 'VDU 5', 'FOR m% = 0 TO 7', 'GCOL m%, 3 : GCOL 0, 129',
    'MOVE 20, 1000 - m% * 60', 'PROC_script("Mode "+STR$m%+" text", "Latn", 0)', 'PRINT ;@vdu.l.x%;",";@vdu.l.y%; : IF POS REM sync',
    'NEXT', 'VDU 4', 'PRINT', 'PRINT FNsum(20,1000-7*60-40,600,1000,8)', 'END', ...sum], {library: true});
add('script-vdu4', [trap, 'MODE 8', font(14), 'COLOUR 1 : COLOUR 130', 'PRINT TAB(2,3);',
    'PROC_script("VDU 4 text", "Latn", 0)', 'x% = @vdu.c.x% : y% = @vdu.c.y%', 'PROC_script("", "Latn", 0)',
    'PRINT TAB(0,10);x%;",";y%', 'PRINT FNsum(0,1024-200,600,1024-60,6)', 'END', ...sum], {library: true});
add('scriptsel', [trap, 'MODE 8', font(14), 'COLOUR 0 : COLOUR 135 : CLS', 'FOR d% = 0 TO 1', 'FOR dir% = 0 TO 1',
    'PRINT TAB(1,2+d%*4+dir%*2);', 'PROC_scriptsel("Hello selected world", "Latn", dir%, 2, 9, d%)',
    'X% = @vdu.c.x% : Y% = @vdu.c.y%', 'PROC_script("", "Latn", 0)', 'PRINT TAB(30,2+d%*4+dir%*2);X%;",";Y%; : IF POS REM sync', 'NEXT', 'NEXT',
    'PRINT TAB(0,20);FNsum(0,1024-300,900,1024-20,8)', 'END', ...sum], {library: true});
add('cp2xy', [trap, 'MODE 8', font(14), 'FOR n% = -1 TO 6', 'X% = 99 : Y% = 99',
    'PROC_cp2xy@script("Hello", n%, X%, Y%)', 'PRINT n%, X%, Y% : IF POS REM sync', 'NEXT', 'PRINT FN_upos@script("A"+CHR$&C3+CHR$&A9+"B", 3)'], {library: true});
// No TTF font selected: @vdu.hf% is 0 and every TTF call fails cleanly.
add('script-no-font', [trap, 'MODE 8', 'VDU 5', 'MOVE 100,500', 'PROC_script("Bitmap font", "Latn", 0)',
    'PRINT ;@vdu.l.x%;",";@vdu.l.y%', 'VDU 4', 'PRINT'], {library: true});
// SDLIDE's status bar (4282-4290): PROCcentretext's RETURN X% with
// FN_stringwidth (dlglib) as an actual, with a TTF GUI font.
add('sdlide-statusbar', [trap, 'MODE 8', font(12), 'VDU 5', 'GCOL 0', 'oldo% = 1 : oldx% = 12 : oldy% = 345 : olds% = 6 : oldu% = 0',
    'a$ = "caller"', 'X% = @vdu%!208 * 2',
    'PROCcentretext(X%, FN_stringwidth(" OVR "), LEFT$("OVR", oldo%))', 'PRINT ;X%;" ";a$;',
    'PROCcentretext(X%, FN_stringwidth(" 999,99999 "), STR$(oldx%)+","+STR$(oldy%))', 'PRINT ;X%;" ";a$;',
    'PROCcentretext(X%, FN_stringwidth(" 999999 "), STR$(olds%))', 'PRINT ;X%;" ";a$;',
    'PROCcentretext(X%, FN_stringwidth(" Unicode "), MID$("UnicodeANSI", 8+7*oldu%, 7))', 'PRINT ;X%;" ";a$;',
    'VDU 4', 'PRINT', 'PRINT FNsum(600,0,1280,40,4)', 'END',
    'DEF PROCcentretext(RETURN X%, W%, a$)', 'LOCAL L%', 'WHILE ASCa$ = &20 a$ = MID$(a$,2) : ENDWHILE', 'X% -= W%',
    'GCOL 1', 'LINE X%, 0, X%, 40', 'L% = FN_stringwidth(a$)', 'PLOT 0, (W% - L%) DIV 2, @vdu%!220 - 20',
    'GCOL 2 : PRINT a$;', 'ENDPROC', ...sum], {width: true});

function source(item, fontBase) {
    return ['Font$ = "' + fontBase + '"', ...item.lines, ...(item.library || item.width ? ['END'] : []),
        ...(item.width ? dlglibWidth : []), ...(item.library ? script : [])].join('\n') + '\n';
}

function runReference(item, directory, fontBase) {
    const file = join(directory, item.id + '.bas');
    writeFileSync(file, source(item, fontBase), 'latin1');
    const run = spawnSync(process.execPath, [join(root, 'scripts/run-sdl-native.mjs'), file], {cwd: directory,
        env: {...process.env, ...env, CRISP_BASIC_SDL_RUNTIME_PACK: pack, CRISP_BASIC_VDU_STDOUT: '1'},
        encoding: 'latin1', timeout: 120000});
    return {id: item.id, status: run.status, stdout: run.stdout, stderr: run.stderr.slice(0, 2000)};
}

async function runCompiled(item, directory, fontBase) {
    let c;
    try { c = compileSource(source(item, fontBase), {filename: item.id + '.bas', allowNativeGraphics: true}).c; }
    catch (error) {
        if (!(error instanceof CompileError)) throw error;
        return {id: item.id, refused: {code: error.code, message: error.message, line: error.line}};
    }
    const cPath = join(directory, item.id + '.c'), exe = join(directory, item.id);
    writeFileSync(cPath, c);
    const cc = process.env.CC || (platform() === 'darwin' ? 'cc' : 'gcc');
    const flags = (process.env.CB_CFLAGS || '-O1').split(/\s+/).filter(Boolean);
    const build = spawnSync(cc, ['-std=c99', '-pedantic-errors', ...flags, cPath, '-lm', '-o', exe], {encoding: 'utf8'});
    if (build.status !== 0) throw new Error(`${item.id}: ${build.stderr}`);
    try {
        // Generous limits: each TINT sample is one ordered renderer request, and
        // the shared machine can be heavily loaded.
        const result = await runCompiledNativeSDL(exe, {timeoutMs: 900000,
            sdl: {runtimePack: pack, env, startupTimeoutMs: 120000, requestTimeoutMs: 300000}});
        const operations = {};
        for (const r of result.requests) {
            const key = r.operation === 22 ? `22:${Buffer.from(r.args).subarray(0, 1).toString('hex')}` : String(r.operation);
            operations[key] = (operations[key] ?? 0) + 1;
        }
        return {id: item.id, status: result.exitCode, stdout: result.stdout.toString('latin1'),
            stderr: result.stderr.toString('latin1').slice(0, 2000), operations};
    } catch (error) {
        return {id: item.id, hostError: error.message.slice(0, 2000)};
    }
}

const [mode, suffix = ''] = process.argv.slice(2);
const out = name => join(here, `${name}-${host}${name === 'reference' ? '' : suffix}.json`);
if (mode === 'reference' || mode === 'compiled') {
    const directory = mkdtempSync(join(tmpdir(), 'crispbasic-ttf-probe-'));
    try {
        writeFileSync(join(directory, 'DejaVuSans.ttf'), pinned('lib/DejaVuSans.ttf'));
        const fontBase = join(directory, 'DejaVuSans');
        const results = [];
        const only = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;
        const previous = only ? JSON.parse(readFileSync(out(mode), 'utf8')).results : [];
        for (const item of cases) {
            if (only && !only.has(item.id)) { results.push(previous.find(result => result.id === item.id)); continue; }
            results.push(mode === 'reference' ? runReference(item, directory, fontBase) : await runCompiled(item, directory, fontBase));
            process.stderr.write(`${item.id} `);
        }
        writeFileSync(out(mode), JSON.stringify({schemaVersion: 1, mode, host, node: process.version,
            cflags: mode === 'compiled' ? process.env.CB_CFLAGS || '-O1' : undefined,
            pack: JSON.parse(readFileSync(join(pack, 'runtime.json'), 'utf8')).upstreamCommit,
            cases: cases.map(item => ({id: item.id, source: source(item, '<font directory>/DejaVuSans')})), results}, null, 1) + '\n');
        process.stderr.write('\n');
    } finally { rmSync(directory, {recursive: true, force: true}); }
} else if (mode === 'compare') {
    const reference = JSON.parse(readFileSync(out('reference'), 'utf8')), compiled = JSON.parse(readFileSync(out('compiled'), 'utf8'));
    const rows = reference.results.map(ref => {
        const com = compiled.results.find(result => result.id === ref.id);
        const same = com.stdout === ref.stdout && com.status === ref.status;
        return {id: ref.id, outcome: same ? 'match' : 'mismatch', reference: {status: ref.status, stdout: ref.stdout},
            compiled: {status: com.status, stdout: com.stdout, refused: com.refused, hostError: com.hostError, stderr: com.stderr}};
    });
    const summary = Object.fromEntries(['match', 'mismatch'].map(k => [k, rows.filter(r => r.outcome === k).length]));
    writeFileSync(out('comparison'), JSON.stringify({schemaVersion: 1, host, summary, rows}, null, 1) + '\n');
    console.log(JSON.stringify(summary));
    for (const row of rows.filter(r => r.outcome === 'mismatch')) console.log(JSON.stringify(row));
} else {
    console.log('Usage: node ttf-probe.mjs reference|compiled|compare [suffix]');
    process.exitCode = 2;
}
