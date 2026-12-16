#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Actual two-way compiled applications and independent pinned SDL source.
import assert from 'node:assert/strict';
import test, {before, after} from 'node:test';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import {mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import {dirname, isAbsolute, join, relative, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {compileSource} from '../src/compiler/index.mjs';
import {SYS_PROVIDERS, wasmMissingSysSymbol} from '../src/compiler/sys-call.mjs';
import {buildCompiledC} from '../src/compiler-targets.mjs';
import {prepareSource} from '../src/source.mjs';
import {SDL_WEB_MAILBOX_REVISION, GRAPHICS_OPERATIONS} from '../src/graphics-protocol.mjs';
import {decodeInterpreterSource} from '../src/detokenize.mjs';
import {readLibraryLock} from '../src/library-lock.mjs';
import {textQueryCases, textQuerySource} from '../tests/fixtures/sdl-text-queries.mjs';
import {runRecordedBrowserCase, finalizeBrowserReceipt} from './browser-qualification-receipt.mjs';
import {waitForBrowserFrame} from './browser-frame.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pack = resolve(process.env.CRISP_BASIC_SDL_WEB_PACK || join(root, '.build/sdl-web'));
const artifacts = join(root, '.build/sdl-interactive-applications');
const engine = process.env.CRISPBASIC_BROWSER || 'chromium';
const focus = process.env.CRISP_BASIC_SDL_INTERACTION_CASE;
const receiptPath = join(root, `.build/sdl-interaction-${engine}${focus ? '-focused' : ''}.json`);
assert.ok(['chromium', 'firefox', 'webkit'].includes(engine));
const headless = process.env.CRISPBASIC_BROWSER_HEADLESS ?? '1';
assert.ok(['0', '1'].includes(headless));
const digest = value => createHash('sha256').update(value).digest('hex');
const fixtureNames = ['readback', 'keyboard', 'mouse', 'timing', 'sound',
    'cancel-get', 'cancel-wait', 'cancel-point', 'cancel-tint', 'cancel-sound', 'escape-inkey', 'escape-disabled', 'system-flags', 'function-key', 'escape-trapped', 'os-commands',
    'event-time', 'event-mouse', 'event-close', 'event-move', 'event-sys'];
const sources = new Map(await Promise.all(fixtureNames.map(async name =>
    [name, await readFile(join(root, `examples/compiler/interactive-${name}.bas`), 'utf8')])));
sources.set('text-queries', textQuerySource());
const backdropFixture = 'vdu-backdrop';
const backdropCase = 'VDU backdrop restores pixels and retires its texture ticket';
sources.set(backdropFixture, `MODE 8
OFF
COLOUR 0,0,0,0
COLOUR 1,255,0,0
COLOUR 2,0,255,0
GCOL 0,128
CLG
ORIGIN 50,50
GCOL 0,1
RECTANGLE FILL 40,40,64,64
VDU 24,40;40;100;100;
SYS "crisp_sdl_capture_backdrop",40,40,64,64 TO saved%
before%=TINT(52,52)
GCOL 0,2
RECTANGLE FILL 20,20,110,110
changed%=TINT(52,52)
outside%=TINT(24,24)
SYS "crisp_sdl_restore_backdrop",saved%,40,40 TO restored%
after%=TINT(52,52)
SYS "crisp_sdl_restore_backdrop",saved%,40,40 TO stale%
SYS "crisp_sdl_capture_backdrop",-32768,-32768,64,64 TO outsideTicket%
VDU 24,-50;-50;1024;450;
visibleOutside%=TINT(24,24)
PRINT ;saved%;":";before%;":";changed%;":";outside%;":";restored%;":";after%;":";stale%;":";outsideTicket%;":";visibleOutside%
END
`);
const captureCase = 'SDLIDE mouse capture and clipboard calls match the SDL interpreter';
const captureFixture = 'sdlide-capture';
sources.set(captureFixture, `calls%=0
SYS "SDL_CaptureMouse", FNflag, @memhdc% TO gui%%
SYS "SDL_CaptureMouse", 0 TO released%
SYS "SDL_CaptureMouse", -1 TO direct%%
SYS "SDL_CaptureMouse", 0, @memhdc% TO narrow%
SYS "SDL_SetClipboardText", FNclipboard TO set%%
SYS "SDL_HasClipboardText" TO has%
PRINT ;(gui%%=4294967295);":";(direct%%=-1);":";released%;":";narrow%;":";set%%;":";has%;":";calls%
PRINT ;(FNflag=@hwnd%);":";(@hwnd%<>0);":";(0.5=@hwnd%);":";(@hwnd%<>4294967296);":";(@hwnd%=@hwnd%);":";calls%
SYS "SDL_GetClipboardText" TO text%%
PRINT ;(text%%<>0);":";LEN($$text%%)
SYS "SDL_free", text%%
ON ERROR PRINT ;ERR;":";REPORT$ : END
PRINT "x"=@hwnd%
END
DEF FNflag
calls%+=1
=TRUE
DEF FNclipboard
calls%+=1
="copy test"
`);
const paletteCase = 'SDLIDE palette save and restore match SDL interpreter colours';
const keyQueueCase = 'SDLIDE synthetic keys preserve byte order and queue bounds';
const keyQueueFixture = 'sdlide-key-queue';
sources.set(keyQueueFixture, `BB4W%=0
PRINT ;@vdu%?203;":";@vdu%?204
PROCputkey(65)
PROCputkey(200)
PRINT ;@vdu%?203;":";@vdu%?204
PRINT ;INKEY(0);":";INKEY(0);":";INKEY(0)
PRINT ;@vdu%?203;":";@vdu%?204
FOR i%=1 TO 257 : PROCputkey(66) : NEXT
PRINT ;@vdu%?203;":";@vdu%?204
count%=0 : sum%=0
REPEAT
  k%=INKEY(0)
  IF k%>=0 count%+=1 : sum%+=k%
UNTIL k%<0
PRINT ;count%;":";sum%;":";@vdu%?203;":";@vdu%?204
*KEY 1 AB
PRINT ;(!436=0);
PROCputkey(145)
PRINT ;":";INKEY(0);":";(!436<>0);":";INKEY(0);":";(!436=0)
END
DEF PROCputkey(K%)
LOCAL A%, B%
B% = @vdu%?203 : A% = (B% + 1) AND &FF
IF NOT BB4W% IF @platform% AND &40 THEN
IF A% <> @vdu%?204 ?(]428 + B%) = K% : @vdu%?203 = A%
ELSE
IF A% <> @vdu%?204 ?(!428 + B%) = K% : @vdu%?203 = A%
ENDIF
ENDPROC
`);
const paletteFixture = 'sdlide-palette';
sources.set(paletteFixture, `MODE 8
OFF
COLOUR 0,17,34,51
fence%=POS
savpal%=!@hpal%
last%=@hpal%!1020
!@hpal%=&FF00FF00
GCOL 0,0
RECTANGLE FILL 40,40,120,100
fence%=POS
calls%=0
@hpal%!(FNslot)+=1
PRINT ;(savpal%=&FF332211);":";(!@hpal%=&FF00FF01);":";calls%
fence%=POS
!@hpal%=savpal%
GCOL 0,0
RECTANGLE FILL 200,40,120,100
PRINT ;(!@hpal%=savpal%);":";(@hpal%!1020=last%)
GCOL 0,5
COLOUR 3 : COLOUR 132
fence%=POS
PRINT ;@vdu%?65;":";@vdu%?70;":";@vdu%?71
END
DEF FNslot
calls%+=1
=0
`);
const startupCase = 'SDLIDE window title, performance counter and render hint match the SDL interpreter';
const startupFixture = 'sdlide-startup';
const startupTitle = 'CrispBASIC SDLIDE web probe';
sources.set(startupFixture, `Title$="${startupTitle}"+CHR$(0)+"ignored"
SYS "SDL_SetWindowTitle", @hwnd%, Title$, @memhdc% TO result%
SYS "SDL_GetPerformanceCounter" TO start%%
WAIT 2
SYS "SDL_GetPerformanceCounter" TO finish%%
SYS "SDL_SetHint", "SDL_RENDER_SCALE_QUALITY", "linear" TO hint%
PRINT ;result%;":";(finish%%>start%%);":";hint%
END
`);
const chainCase = 'CHAIN recovers from a missing file and hands the display to tokenized BASIC';
const chainFixture = 'chain-handoff';
sources.set(chainFixture, `A%=123 : Z%=-7 : @%=&90A
source%=OPENIN("/workspace/touchide/template.bbc")
save%=OPENOUT("/workspace/touchide/child.bbc")
WHILE NOT EOF#source%
BPUT#save%,BGET#source%
ENDWHILE
CLOSE #0
*DELETE "/workspace/touchide/missing.bbc"
PROCmissing
D$="/workspace/touchide/"
$PTR(@dir$)=D$ : !(^@dir$+4)=LEN(D$)
HIMEM=PAGE+&1000000
PRINT "handoff"
CHAIN "touchide/child"
PRINT "unexpected return"
END
DEF PROCmissing
ON ERROR LOCAL PRINT ;ERR;":";REPORT$ : ENDPROC
CHAIN "touchide/missing"
ENDPROC
`);
// Token records use a length byte, a little-endian line number and a CR.
const chainChild = Buffer.concat([
    '\xF1 "child ";A%;":";Z%;":";@%;":";\x9F',
    '\xF1 \xF6$',
    '\xF1 "[";@dir$;"]"',
    '\xF1 "[";$\x8F(@dir$);"]"',
    '\xF1 "@cmd$=[";@cmd$;"]"',
    '\xF1 ;\x93-\x90',
    '\xF1 "key:";',
    '\xF1 \xBE',
    '\xE0'
].map((line, index) => Buffer.from(
    String.fromCharCode(line.length + 4, (index + 1) * 10, 0) + line + '\r', 'latin1'
)).concat(Buffer.of(0)));
const runFixture = 'sdlide-run';
sources.set(runFixture, `PROCtry("/tmp/missing.tmp", "")
PROCtry("/tmp/../escape.tmp", "")
source%=OPENIN("run-child.bbc")
save%=OPENOUT("/tmp/child.tmp")
WHILE NOT EOF#source%
BPUT#save%,BGET#source%
ENDWHILE
CLOSE #0
PROCtry("/tmp/child.tmp", "-hidden")
PRINT "editor before"
PROCexecute("/tmp/child.tmp", "")
PROChelp("https://www.bbcbasic.co.uk/wiki/")
PROChelp("data:text/plain,no")
PRINT "editor waiting"
PRINT GET$
END
DEF PROCtry(path$, flags$)
ON ERROR LOCAL PRINT ;ERR : ENDPROC
PROCexecute(path$, flags$)
ENDPROC
DEF PROCexecute(bbcfile$, flag$)
OSCLI "RUN """ + @lib$ + "../bbcsdl"" """ + bbcfile$ + """ " + flag$ + ";"
ENDPROC
DEF PROChelp(url$)
ON ERROR LOCAL PRINT ;ERR : ENDPROC
SYS "emscripten_run_script_string", "window.open(""" + url$ + """, ""_blank"")", @memhdc%
ENDPROC
`);
const runChild = Buffer.concat(['\xF1 "separate child"', '\xE0'].map((line, index) => Buffer.from(
    String.fromCharCode(line.length + 4, (index + 1) * 10, 0) + line + '\r', 'latin1'
)).concat(Buffer.of(0)));
const memoryCase = 'BASIC memory bounds and directory descriptor match the SDL interpreter';
sources.set('memory-directory', `p%=PAGE
PRINT ;HIMEM-PAGE;":";(^Z%-^A%)
HIMEM=PAGE+&1000000+3.75
PRINT ;HIMEM-PAGE;":";(p%=PAGE)
A%=-1024 : M%=7 : Z%=255 : @%=&90A
PRINT ;!^A%;":";!^M%;":";!^Z%
FOR p%%=^A% TO ^Z% STEP 4 : !p%%=0 : NEXT
PRINT ;A%;":";M%;":";Z%;":";@%
!^A%+=7 : A%+=1
PRINT ;!^A%
len%=LEN(@dir$)
dir$="/tmp/touchide-probe/"
$PTR(@dir$)=dir$
PRINT ;(LEN(@dir$)=len%);":";(!(^@dir$+4)=len%)
!(^@dir$+4)=LEN(dir$)
PRINT "["+@dir$+"]";":";(EVAL("@dir$")=dir$);":";($PTR(@dir$)=dir$)
p%=PAGE
HIMEM=HIMEM+4 : HIMEM=PAGE+&2000000
PRINT ;HIMEM-PAGE;":";(p%=PAGE)
IF @platform% AND &40 Accs%% = ]332 ELSE Accs%% = !332
wide%% = ]332
PRINT ;(Accs%%<>0);":";(Accs%%=wide%% MOD 4294967296);":";(wide%% DIV 4294967296-Accs%%)
a$ = "PRINT 1"
IF EVAL("1RECTANGLERECTANGLE:"+a$) a$ = $(Accs%%+4)
PRINT ;ASC(a$);":";LEN(a$)
a$ = "x=1:y=2"
IF EVAL("1RECTANGLERECTANGLE:"+a$) THEN
a$ = $(!332+4)
ENDIF
PRINT a$
PROCaccumulator(!332)
END
DEF PROCaccumulator(ptr%%)
LOCAL $$ptr%%
a$="PRINT 2"
IF EVAL("1RECTANGLERECTANGLE:"+a$) a$=$(ptr%%+4)
PRINT ;ASC(a$);":";LEN(a$)
ENDPROC
`);
const sortCase = 'locked directory sort and EVAL match the SDL interpreter';
const sortFixture = 'directory-sort-eval';
const sortFixturePath = 'validation/ide-e2e-20261204/fixtures/touchide-directory-sort.bas.txt';
let sortlibBytes, sortLibraries;
if (!focus || ['wasm32-wasi', 'wasm32-brickwright'].some(target =>
    `${target} ${sortCase}`.includes(focus))) {
    const lock = readLibraryLock().bbcSDL;
    const library = lock.libraries.find(entry => entry.install === 'sortlib.bbc');
    const checkout = resolve(process.env.CRISP_BASIC_UPSTREAM || join(root, '.build/BBCSDL'));
    sortlibBytes = execFileSync('git', ['-C', checkout, 'show', `${lock.commit}:${library.path}`]);
    assert.equal(sortlibBytes.length, library.bytes);
    assert.equal(digest(sortlibBytes), library.sha256);
    sortLibraries = {'@lib$/sortlib.bbc': {filename: library.path, sha256: library.sha256,
        source: decodeInterpreterSource(sortlibBytes, {filename: library.path})}};
    const fixture = await readFile(join(root, sortFixturePath), 'utf8');
    sources.set(sortFixture, fixture.replace(/END\s*$/, `Sort%% = FN_sortinit(1,0)
CALL Sort%%, type&(1), name$(1)
FOR I%=0 TO 7:PRINT ;type&(I%);"/";ASC(name$(I%));"/";LEN(name$(I%)):NEXT
DIM sortA%(1), sortB%(1), sortNames$(1)
sortA%()=2,1 : sortB%()=9,8 : sortNames$()="two","one"
C%=2 : Sort%%=FN_sortinit(0,0)
CALL Sort%%, sortA%(0), sortNames$(FNswapSortArray)
PRINT ;sortA%(0);":";sortB%(0);":";sortNames$(0)
dir$=""
PROCrun(dir$, "@lib$")
PRINT ;(dir$=@lib$)
PROCrun(dir$, "@usr$")
PRINT ;(dir$=@usr$)
PRINT ;EVAL("@platform% AND &F")
PRINT ;EVAL("N%+type&(0)")
ON ERROR PRINT ;ERR;":";REPORT$ : END
PRINT EVAL("@doesnotexist$")
END
DEF PROCrun(RETURN dir$, file$)
IF RIGHT$(file$) = "$" dir$ = EVAL(file$) : ENDPROC
ENDPROC
DEF FNswapSortArray
SWAP sortA%(),sortB%()
=0
`));
}
sources.set('window-vdu', `MODE 8
SYS "SDL_GetWindowFlags", @hwnd% TO before%
PRINT ;(before%<>0);":";(before% AND &1001)
PRINT "ENTER:"
key%=GET
SYS "SDL_SetWindowFullscreen", @hwnd%, &1001, @memhdc% TO result%
PRINT ;result%
PRINT "LEAVE:"
key%=GET
SYS "SDL_SetWindowFullscreen", @hwnd%, 0, @memhdc%
PRINT "RESTORED:"
key%=GET
SYS "SDL_GetWindowFlags", @hwnd%, @memhdc% TO F%%
PRINT ;(F%% AND &1001)
@vdu.m.a&=&FF : @vdu.m.b&=&F
@vdu.m.c& OR= &80
PRINT ;@vdu.m.a&;":";@vdu.m.b&;":";@vdu.m.c&
@vdu.m.c& AND= &7F
PRINT ;@vdu.m.c&
VDU 20
fence%=POS
PRINT ;(@vdu%!208=@size.x%);":";(@vdu%!212=@size.y%);":";@char.x%;":";@char.y%
@vdu.l.x%=-12 : @vdu%!252=17
PROCtest
PRINT ;@vdu.l.x%;":";@vdu%!252
END
DEF PROCtest
LOCAL @vdu.l.x%,@vdu%!252
PRINT ;@vdu.l.x%;":";@vdu%!252
@vdu.l.x%=44 : @vdu%!252=23
ENDPROC
`);
const toolbarFixture = 'sdlide-toolbar-vdu';
sources.set(toolbarFixture, `MODE 8
IF POS
@vdu%!64=&04020203
@vdu.l.x%=31 : @vdu.l.y%=42
@vdu.p.x%=71 : @vdu.p.y%=82
PROCstate
PROCtoolbar(FALSE)
PROCstate
PROCtoolbar(TRUE)
PROCstate
END
DEF PROCtoolbar(fail%)
ON ERROR LOCAL PRINT ;ERR : ENDPROC
LOCAL @vdu%!64, @vdu.l.x%, @vdu.l.y%, @vdu.p.x%, @vdu.p.y%
PROCstate
@vdu%!64=&01020304
@vdu.l.x%=4 : @vdu.l.y%=5 : @vdu.p.x%=6 : @vdu.p.y%=7
PROCstate
IF fail% ERROR 123, "test"
ENDPROC
DEF PROCstate
PRINT ;@vdu%!64;":";@vdu.l.x%;":";@vdu.l.y%;":";@vdu.p.x%;":";@vdu.p.y%
ENDPROC
`);
const characterMetricsFixture = 'sdlide-character-metrics';
sources.set(characterMetricsFixture, `MODE 8
origx%=@char.x% : origy%=@char.y%
zeroX%=99 : zeroY%=99 : nestedX%=99 : nestedY%=99
PROCouter
PRINT ;(origx%>0);":";(origy%>0);":";zeroX%;":";zeroY%;":";nestedX%;":";nestedY%
PRINT ;(@char.x%=origx%);":";(@char.y%=origy%)
failed%=0 : errorX%=99 : errorY%=99
PROCfail
IF (failed%<>123) OR (errorX%<>0) OR (errorY%<>0) OR (@char.x%<>0) OR (@char.y%<>0) ERROR 124,"unexpected discarded metrics"
END
DEF PROCouter
LOCAL @char.x%,@char.y%
zeroX%=@char.x% : zeroY%=@char.y%
PROCinner
ENDPROC
DEF PROCinner
LOCAL @char.y%,@char.x%
nestedX%=@char.x% : nestedY%=@char.y%
ENDPROC
DEF PROCfail
ON ERROR LOCAL failed%=ERR : errorX%=@char.x% : errorY%=@char.y% : ENDPROC
LOCAL @char.x%,@char.y%
ERROR 123,"discard metrics saves"
ENDPROC
`);
const vduSnapshotFixture = 'sdlide-vdu-snapshot';
const vduSnapshotCase = 'window fullscreen and VDU fields match the SDL interpreter';
let vduSnapshotFont;
if (!focus || ['wasm32-wasi', 'wasm32-brickwright'].some(target => `${target} ${vduSnapshotCase}`.includes(focus))) {
    const lock = JSON.parse(await readFile(join(root, 'sdl/reference-fonts.lock.json'), 'utf8'));
    const font = lock.files.find(file => file.sourcePath === 'lib/DejaVuSans.ttf');
    const checkout = resolve(process.env.CRISP_BASIC_UPSTREAM || join(root, '.build/BBCSDL'));
    vduSnapshotFont = execFileSync('git', ['-C', checkout, 'show', `${lock.bbcSDL.commit}:${font.sourcePath}`]);
    assert.equal(vduSnapshotFont.length, font.bytes);
    assert.equal(digest(vduSnapshotFont), font.sha256);
}
sources.set(vduSnapshotFixture, `MODE 8
*FONT "/workspace/snapshot.ttf",17
initial%=WIDTH("Wig")
VDU 24,0;0;128;128;
IF POS
@vdu.l.x%=31 : @vdu.l.y%=42 : @vdu%!64=&04020203
PROCsave
PRINT ;size%;":";(initial%>0);":";(other%<>initial%);":";(restored%=initial%)
PRINT ;@vdu.l.x%;":";@vdu.l.y%;":";@vdu%!64
*FONT
GCOL 0,1
RECTANGLE FILL 16,16,24,24
RECTANGLE FILL 240,240,24,24
VDU 26
IF POS
PRINT ;(TINT(20,20)<>0);":";(TINT(248,248)=0)
END
DEF PROCsave
LOCAL @char.x%,@char.y%,saved{},alternate{}
DIM saved{}=@vdu{},alternate{}=@vdu{}
size%=DIM(saved{})
saved{}=@vdu{}
saved{}=@vdu{}
@vdu.hf%=0
*FONT "/workspace/snapshot.ttf",26
other%=WIDTH("Wig")
VDU 26
IF POS
@vdu.l.x%=1 : @vdu.l.y%=2 : @vdu%!64=3
alternate{}=@vdu{}
REM Reference closes its temporary font here
@vdu{}=saved{}
restored%=WIDTH("Wig")
ENDPROC
`);
const vduRegionFixture = 'sdlide-vdu-regions';
sources.set(vduRegionFixture, `MODE 8
ORIGIN 19,-27
IF POS
PRINT ;@vdu%!0;":";@vdu%!4
ORIGIN 0,0
VDU 24,0;0;128;128;
COLOUR 2,10,20,30
IF POS
DIM pal{0%(15)},clip{0%(3)},saved{}=@vdu{}
saved{}=@vdu{}
SYS "SDL_memcpy",pal{},@hpal%,64
IF @vdu.hr% SYS "SDL_memcpy",clip{},@vdu.hr%,16
@vdu.hr%=0
PRINT ;(@vdu.hr%=0)
VDU 24,0;0;512;512;
COLOUR 2,30,20,10
IF POS
@vdu{}=saved{}
IF @vdu.hr% SYS "SDL_memcpy",@vdu.hr%,clip{},16
SYS "SDL_memcpy",@hpal%,pal{},64
IF POS
PRINT ;(@hpal%!8=pal.0%(2));":";(@vdu.hr%<>0)
GCOL 0,1
RECTANGLE FILL 16,16,24,24
RECTANGLE FILL 240,240,24,24
VDU 26
IF POS
PRINT ;(TINT(20,20)<>0);":";(TINT(248,248)=0)
END
`);
const scriptPreparationFixture = 'sdlide-script-preparation';
sources.set(scriptPreparationFixture, `MODE 8
SYS "SDL_ComposeCustomBlendMode",8,4,1,1,2,1,@memhdc% TO mode%
SYS "SDL_ComposeCustomBlendMode",2,1,1,2,1,1 TO standard%%
PRINT ;~mode%;":";standard%%
IF POS
@vdu.l.x%=31 : @vdu.c.y%=42
x%%=^@vdu.l.x% : y%%=^@vdu.c.y%
first%=!x%% : !x%%+=7 : !y%%=19
saved%=@vdu%!64 : @vdu%!64=&010203FE
PRINT ;first%;":";@vdu.l.x%;":";!y%%;":";@vdu%?64
@vdu%!64=saved%
w%=11 : h%=22
SYS "TTF_SizeUTF8",@vdu.hf%,"missing",^w%,^h% TO status%
PRINT ;status%;":";w%;":";h%
SYS "TTF_SizeUTF8",@vdu.hf%,"missing",^unsetWidth%,^unsetHeight% TO status%
PRINT ;status%;":";unsetWidth%;":";unsetHeight%
*FONT "/workspace/snapshot.ttf",17
@vdu.m.c& OR= &80
text$="Wig"+CHR$195+CHR$169
SYS "TTF_SizeUTF8",@vdu.hf%,text$,^w%,^h%,@memhdc% TO status%
PRINT ;status%;":";w%;":";h%
END
`);
const scriptTextureFixture = 'sdlide-script-texture';
sources.set(scriptTextureFixture, `MODE 8
*FONT "/workspace/snapshot.ttf",17
DIM dest{x%,y%,w%,h%},crop{x%,y%,w%,h%},measured{x%,y%,w%,h%}
SYS "TTF_RenderUTF8_Shaded",@vdu.hf%," ",&FFFFFFFF,&FF0000FF TO surface%%
SYS "SDL_CreateTextureFromSurface",@memhdc%,surface%% TO texture%%
SYS "SDL_FreeSurface",surface%%
SYS "SDL_QueryTexture",texture%%,FALSE,FALSE,^measured.w%,^measured.h%,@memhdc% TO queried%
PRINT ;queried%;":";(measured.w%*2=WIDTH(" "));":";(measured.h%=@char.y%)
SYS "SDL_SetTextureBlendMode",texture%%,0,@memhdc% TO blended%
dest.x%=40 : dest.y%=50 : dest.w%=32 : dest.h%=32
SYS "SDL_RenderCopy",@memhdc%,texture%%,FALSE,dest{} TO copied%
crop.x%=0 : crop.y%=0 : crop.w%=1 : crop.h%=2 : dest.x%=84
SYS "SDL_RenderCopy",@memhdc%,texture%%,crop{},dest{} TO cropped%
SYS "SDL_DestroyTexture",texture%%,@memhdc%
measured.w%=81 : measured.h%=82
SYS "SDL_QueryTexture",texture%%,0,0,^measured.w%,^measured.h% TO stale%
PRINT ;blended%;":";copied%;":";cropped%;":";stale%;":";measured.w%;":";measured.h%
screeny%=@vdu%!212
COLOUR 2,255,0,0 : GCOL 0,2
RECTANGLE FILL 256,900,20,20
red%=TINT(260,906)
PRINT ;(red%<>0);":";(TINT(84,(screeny%-55)*2)=red%);":";(TINT(172,(screeny%-55)*2)=red%)
SYS "TTF_RenderUTF8_Blended",@vdu.hf%,"Wig",&FFFFFFFF TO remaining%%
PRINT ;(remaining%%<>0);":";(remaining%%<>surface%%)
END
`);
sources.set('display-transform', `MODE 8
MOUSE ON
@ox%=0 : @oy%=0
@panx%=0 : @pany%=0 : @zoom%=&8000
GCOL 0,1
RECTANGLE FILL 0,0,1278,1022
GCOL 0,2
RECTANGLE FILL 80,850,120,90
PRINT ;@panx%;":";@pany%;":";@zoom%
PRINT "BEFORE:"
key%=GET
MOUSE x0%,y0%,b%
@panx%=20.75 : @pany%=10.75 : @zoom%=&10000
PRINT ;@panx%;":";@pany%;":";@zoom%
PRINT "AFTER:"
key%=GET
MOUSE x%,y%,b%
PRINT ;x%-x0%;":";y%-y0%
ON ERROR PRINT ;ERR;":";@panx%;":";@pany%;":";@zoom% : END
@zoom%=2147483648
PRINT "unexpected assignment"
END
`);
sources.set('audio-device', `PRINT ;@hwo%
SOUND 1,0,100,1
before%=@hwo%
PRINT ;(before%<>0)
IF @hwo% SYS "SDL_CloseAudioDevice", @hwo%, @memhdc%
PRINT ;(@hwo%=before%)
@hwo%=0
PRINT ;@hwo%
SOUND 1,0,100,1
PRINT ;(@hwo%<>0)
IF @hwo% SYS "SDL_CloseAudioDevice", @hwo%, @memhdc% : @hwo%=0
PRINT ;@hwo%
END
`);
sources.set('display-origin', `MODE 8
MOUSE ON
PRINT ;@ox%;":";@oy%
@ox%=-8.75 : @oy%=12.75
PRINT ;@ox%;":";@oy%
@ox%=0 : @oy%=0
PRINT "BEFORE:"
key%=GET
MOUSE x0%,y0%,b%
@ox%=12 : @oy%=7
PRINT "AFTER:"
key%=GET
MOUSE x%,y%,b%
PRINT ;x%-x0%;":";y%-y0%
ON ERROR PRINT ;ERR;":";@ox%;":";@oy% : END
@ox%=2147483648
PRINT "unexpected assignment"
END
`);
const missingSysNames = Object.keys(SYS_PROVIDERS).filter(wasmMissingSysSymbol);
sources.set('sys-missing-probes', `10 chromebook%=0:side%=0
20 IF SYS("SDL_IsChromebook") SYS "SDL_IsChromebook" TO chromebook%
30 PRINT ;chromebook%
${missingSysNames.map((name, i) => `${100 + i} PRINT "${name}:";SYS("${name}")`).join('\n')}
200 ON ERROR PRINT ;ERR;":";REPORT$;":";side% : GOTO 300
210 SYS "SDL_IsChromebook", FNside TO chromebook%
220 PRINT "unexpected call" : END
300 DIM ev{type%, stamp%, winid%, event%, data1%, data2%}
310 ev.type% = &2000
320 ON ERROR PRINT ;ERR;":";REPORT$;":";side% : END
330 SYS "SDL_PushEvent", ev{}, FNside
340 PRINT "unexpected call" : END
350 DEF FNside
360 side%+=1
370 =0
`);
sources.set('event-timer-progress', `n%=0:depth%=0:peak%=0
ON TIME PROCtick : RETURN
FOR i%=1 TO 3
target%=n%+1
REPEAT UNTIL n%>=target%
PRINT ;i%;":";depth%;":";peak%
NEXT
ON TIME OFF
END
DEF PROCtick
depth%+=1
IF depth%>peak% THEN peak%=depth%
p%=POINT(0,0):p%=POINT(0,0)
n%+=1:depth%-=1
ENDPROC
`);
const sourcePaths = ['scripts/test-sdl-interaction-browser.mjs', 'scripts/browser-qualification-receipt.mjs', 'scripts/browser-frame.mjs', ...fixtureNames.map(name =>
    `examples/compiler/interactive-${name}.bas`), 'src/sdl-stream.mjs', 'src/graphics-protocol.mjs',
    'src/compiled-wasm.mjs', 'src/compiled-wasm-worker.mjs', 'src/compiled-wasm-session.mjs', 'src/compiled-wasm-workspace.mjs',
    'src/sdlide-web-debug.mjs',
    'src/compiler/index.mjs', 'src/compiler/runtime.mjs', 'src/compiler/extended-platforms.mjs',
    'src/compiler/sys-call.mjs', 'src/compiler/vdu-variables.mjs',
    'sdl/vdu-stream.h', 'sdl/web-host.c', 'sdl/web-text.h', 'sdl/web-backdrop.h', 'sdl/web-chain.c', 'sdl/web-debug.h',
    'sdl/web-debug-variables.h', 'sdl/web-profile.h', 'sdl/patch-web.mjs',
    'sdl/web-audio-lifecycle.js',
    'sdl/reference-fonts.lock.json', 'tests/fixtures/sdl-text-queries.mjs',
    'src/compiler/host-routines.mjs', 'src/compiler/linkage.mjs', 'src/compiler/eval.mjs', 'src/library-lock.mjs',
    'src/compiler/wasm-memory.mjs', 'src/compiler/os-runtime.mjs', 'src/detokenize.mjs', 'ide/libraries.lock.json', sortFixturePath];
const fingerprints = async () => Promise.all(sourcePaths.map(async path => {
    const bytes = await readFile(join(root, path)); return {path, bytes: bytes.length, sha256: digest(bytes)};
}));
const report = {schemaVersion: 1, suite: 'interactive-sdl-compiled-wasm', engine,
    node: process.version, startedAt: new Date().toISOString(), sourceInputs: await fingerprints(), tests: []};
if (focus) report.focus = focus;
let browser, server, origin, runtime, runtimeJS, runtimeWasm;
const records = [];
const headers = {'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp',
    'Cross-Origin-Resource-Policy': 'same-origin'};

function verify(name, run) {
    if (focus && !name.includes(focus)) return;
    records.push(name);
    test(`${engine}: ${name}`, {timeout: 90000}, async t => {
        const record = {name, status: 'running'}, started = performance.now();
        report.tests.push(record);
        // The scope registers context/page checks for execution inside the
        // recorded test, before a successful status can be assigned.
        try { await runRecordedBrowserCase(record, scope => run(record, scope), {signal: t.signal}); }
        finally { record.durationMs = Math.round(performance.now() - started); }
    });
}

async function buildApplication(target, name) {
    const source = sources.get(name);
    const id = target + '-' + name;
    const generated = compileSource(source, {target, filename: `interactive-${name}.bas`,
        ...([chainFixture, runFixture].includes(name) ? {allowFileIO: true} : {}),
        ...(name === sortFixture ? {libraries: sortLibraries} : {})}).c;
    const paths = {source: join(artifacts, id + '.bas'), c: join(artifacts, id + '.c'),
        wasm: join(artifacts, id + '.wasm'), build: join(artifacts, id + '.build.json')};
    let reusable = false, wasm;
    try {
        const old = JSON.parse(await readFile(join(artifacts, id + '.identity.json'), 'utf8'));
        wasm = await readFile(paths.wasm);
        reusable = old.sourceSha256 === digest(source) && old.cSha256 === digest(generated) &&
            old.wasmSha256 === digest(wasm) && await readFile(paths.c, 'utf8') === generated &&
            await readFile(paths.source, 'utf8') === source;
    } catch (failure) { if (failure.code !== 'ENOENT') throw failure; }
    if (!reusable) {
        await writeFile(paths.source, source); await writeFile(paths.c, generated);
        const receipt = await buildCompiledC({target, sourcePath: paths.c, output: paths.wasm});
        await writeFile(paths.build, JSON.stringify(receipt, null, 2) + '\n');
        wasm = await readFile(paths.wasm);
    }
    const identity = {id, target, sourceSha256: digest(source), cSha256: digest(generated),
        wasmSha256: digest(wasm), wasmBytes: wasm.length};
    await writeFile(join(artifacts, id + '.identity.json'), JSON.stringify(identity, null, 2) + '\n');
    return {identity, wasm};
}

const childHTML = `<!doctype html><link rel="icon" href="data:,"><canvas id="canvas" width="640" height="500"></canvas>
<script src="/runtime.js"></script><script>
let child;
window.startChild=async({path,program,workspace})=>{
 child=await createCrispBasicSDL({canvas,mainScriptUrlOrBlob:location.origin+'/runtime.js',
   locateFile:()=>location.origin+'/runtime.wasm',arguments:[path],print:()=>{},printErr:()=>{},
   preRun:[m=>{
    for (const [name,bytes] of [...Object.entries(workspace).map(([name,bytes])=>['/workspace/'+name,bytes]),[path,program]]) {
      m.FS.mkdirTree(name.slice(0,name.lastIndexOf('/')));
      m.FS.writeFile(name,new Uint8Array(bytes));
    }
    const bootstrap=Uint8Array.from('10 CHAIN "'+path+'"\\r',c=>c.charCodeAt(0));
    m.FS.writeFile('/program.bas',bootstrap);
    Object.assign(m.ENV,{CRISP_BASIC_SOURCE:'/program.bas',CRISP_BASIC_PROGRAM_PATH:path,CRISP_BASIC_CWD:'/workspace',
      CRISP_BASIC_BATCH:'1',CRISP_BASIC_CAPTURE_VDU:'1'});
   }]});
};
window.childResult=()=>{
 if (!child?._crisp_sdl_finished()) return null;
 const p=child._crisp_sdl_output(), n=child._crisp_sdl_output_length();
 return {exitCode:child._crisp_sdl_exit_code(),text:String.fromCharCode(...child.HEAPU8.slice(p,p+n))};
};
window.disposeChild=()=>{
 if(!child)return;
 child._crisp_sdl_stop();child._crisp_sdl_dispose();child.PThread.terminateAllThreads();
 return child.PThread.runningWorkers.length+child.PThread.unusedWorkers.length;
};
</script>`;

const html = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><button id="start">Start</button><canvas id="canvas" tabindex="0" width="640" height="500"></canvas>
<script src="/runtime.js"></script><script type="module">
import {createSDLStream} from '/src/sdl-stream.mjs';
import {createCompiledWasmSession} from '/src/compiled-wasm-session.mjs';
const query=new URLSearchParams(location.search), fixture=query.get('fixture'), reference=query.has('reference');
const canvas=document.getElementById('canvas');
window.requests=[];window.runtimeMessages=[];window.timerTicks=0;setInterval(()=>window.timerTicks++,5);
window.byteOutput=()=>{
 if(reference&&window.module){const p=module._crisp_sdl_output(),n=module._crisp_sdl_output_length();return [...module.HEAPU8.slice(p,p+n)];}
 return window.stream?[...stream.output]:[];
};
const createModule=async options=>{
 const capture=callback=>value=>{
  if(runtimeMessages.length<64)runtimeMessages.push(String(value).slice(0,2048));
  if(callback)callback(value);
 };
 const attempt=sdlResources.begin(options.canvas), module=await createCrispBasicSDL({...options,
  print:capture(options.print),printErr:capture(options.printErr)});
 attempt.module=module;window.module=module;
 const submit=module._crisp_sdl_request_submit;
 module._crisp_sdl_request_submit=(operation,...args)=>{
  const result=submit(operation,...args);
  if(result===1&&operation===window.cancelOnSubmit){
   window.submittedCancel={operation,state:module._crisp_sdl_request_state()};
   window.cancelAccepted=session.cancel();
  }
  return result;
 };
 return module;
};
window.disposeDisplay=async()=>{
 if(window.childFrame){
  try{window.childWorkers=childFrame.contentWindow.disposeChild?.();}
  finally{childFrame.remove();}
 }
 if(window.stream)await stream.dispose();
 else if(window.module){module._crisp_sdl_stop();module._crisp_sdl_dispose();module.PThread.terminateAllThreads();}
 return sdlResources.snapshot();
};
document.getElementById('start').onclick=async()=>{
 try{
  const child=fixture==='${chainFixture}' ? new Uint8Array(await(await fetch('/chain-child.bbc')).arrayBuffer()) : null;
  const workspace=child ? {'touchide/template.bbc':child,'touchide/child.bbc':Uint8Array.of(0),
    'touchide/missing.bbc':child,'touchide/bad.bbc':Uint8Array.of(5,10,0)} :
    fixture==='${runFixture}' ? {'run-child.bbc':new Uint8Array(await(await fetch('/run-child.bbc')).arrayBuffer())} :
    ['${vduSnapshotFixture}', '${scriptPreparationFixture}', '${scriptTextureFixture}'].includes(fixture) ? {'snapshot.ttf':new Uint8Array(await(await fetch('/snapshot.ttf')).arrayBuffer())} : undefined;
  window.workspace=workspace;
  if(reference){
   const program=new Uint8Array(await(await fetch('/source/'+fixture+'.bas')).arrayBuffer());
   const sortlib=fixture==='${sortFixture}' ? new Uint8Array(await(await fetch('/sortlib.bbc')).arrayBuffer()) : null;
   await createModule({canvas,arguments:['/program.bas'],mainScriptUrlOrBlob:location.origin+'/runtime.js',
    locateFile:()=>location.origin+'/runtime.wasm',print:()=>{},printErr:()=>{},
    preRun:[m=>{m.FS.mkdirTree('/lib');m.FS.writeFile('/program.bas',program);
     if(sortlib)m.FS.writeFile('/lib/sortlib.bbc',sortlib);
     if(workspace){m.FS.mkdirTree('/workspace/touchide');
      for(const [name,bytes] of Object.entries(workspace))m.FS.writeFile('/workspace/'+name,bytes);
      m.ENV.CRISP_BASIC_PROGRAM_PATH='/workspace/program.bas';m.ENV.CRISP_BASIC_CWD='/workspace';}
     m.ENV.CRISP_BASIC_SOURCE='/program.bas';m.ENV.CRISP_BASIC_BATCH='1';m.ENV.CRISP_BASIC_CAPTURE_VDU='1';
     if(query.has('debug'))m.ENV.CRISP_BASIC_DEBUG='1';}]});
   if(module._crisp_sdl_startup_failed())throw Error('reference initialization failed (exit '+
    module._crisp_sdl_exit_code()+'): '+runtimeMessages.join(' | '));
   window.ready=true;
   const timer=setInterval(()=>{
    if(!module._crisp_sdl_finished())return;clearInterval(timer);
    window.result={exitCode:module._crisp_sdl_exit_code(),stdout:byteOutput(),displayed:byteOutput()};
   },5);
  }else{
   window.stream=await createSDLStream({createModule,canvas,mainScriptUrlOrBlob:location.origin+'/runtime.js',
    locateFile:()=>location.origin+'/runtime.wasm',capture:true,workspace,...(fixture==='${runFixture}'?{
      onOpenURL(url){ window.openedURL=url; },
      async onRun(program){
        const frame=document.createElement('iframe');
        frame.title='BASIC child session';
        const loaded=new Promise(resolve=>frame.addEventListener('load',resolve,{once:true}));
        frame.src='/run-child';document.body.append(frame);window.childFrame=frame;
        await loaded;await frame.contentWindow.startChild(program);
      }
    }:{})});
   if(!stream.supportsRequests)throw Error('compiled graphics exports unavailable');
   window.ready=true;
  }
 }catch(error){window.failure={code:error.code,message:String(error)};}
};
window.run=async(target,cancelOperation=0,deferClose=false)=>{
 window.cancelOnSubmit=cancelOperation;window.session=createCompiledWasmSession({timeoutMs:20000});
 const response=await fetch('/'+target+'-'+fixture+'.wasm');
 if(!response.ok)throw Error('Loading '+target+' '+fixture+' failed: '+await response.text());
 const wasm=new Uint8Array(await response.arrayBuffer());
 window.producer=session.run(wasm,{workspace:window.workspace,onStdout:bytes=>stream.write(bytes),onGraphics:async(operation,args,options)=>{
  const request={operation,args:[...args],startedAt:performance.now(),ticksBefore:timerTicks};requests.push(request);
  try{request.results=await stream.request(operation,args,options);}
  catch(error){request.failure={code:error.code,message:String(error)};throw error;}
  request.elapsedMs=performance.now()-request.startedAt;request.ticksAfter=timerTicks;
  return request.results;
 }}).then(async application=>{
  if(deferClose)await new Promise(resolve=>window.finishProducer=resolve);
  const display=await stream.close();window.result={exitCode:application.exitCode,stdout:[...application.stdout],
   stderr:[...application.stderr],displayed:[...display.output],requests};return window.result;
 }).catch(error=>{window.failure={code:error.code,message:String(error),stdout:[...(error.stdout??[])]};})
 .finally(async()=>{await session.dispose();window.producerFinished=true;});
};
window.pageReady=true;
</script>`;

before(async () => {
    await mkdir(dirname(receiptPath), {recursive: true});
    await writeFile(receiptPath, JSON.stringify({...report, passed: false}, null, 2) + '\n');
    await mkdir(artifacts, {recursive: true});
    report.applications = [];
    const receiptBytes = await readFile(join(pack, 'build.json'));
    runtime = JSON.parse(receiptBytes);
    assert.equal(runtime.capabilities.compiledGraphics.version, 1);
    assert.equal(runtime.capabilities.compiledGraphics.revision, SDL_WEB_MAILBOX_REVISION);
    assert.equal(runtime.capabilities.compiledGraphics.operations, 24);
    assert.deepEqual(runtime.capabilities.compiledGraphics.hostOSOperations, [40, 41, 42]);
    assert.deepEqual(runtime.capabilities.compiledGraphics.displayOriginOperations, [55, 56]);
    assert.deepEqual(runtime.capabilities.compiledGraphics.audioDeviceOperations, [57, 58, 59]);
    assert.deepEqual(runtime.capabilities.compiledGraphics.displayTransformOperations, [60, 61]);
    assert.deepEqual(runtime.capabilities.compiledGraphics.windowOperations, [62, 63]);
    assert.deepEqual(runtime.capabilities.compiledGraphics.vduFieldOperations, [64, 65]);
    assert.equal(runtime.capabilities.compiledGraphics.vduLocalOperation, GRAPHICS_OPERATIONS.VDU_FIELD_LOCAL);
    assert.deepEqual(runtime.capabilities.compiledGraphics.keyQueueOperations,
        [GRAPHICS_OPERATIONS.KEY_QUEUE_INDEX, GRAPHICS_OPERATIONS.KEY_QUEUE_PUSH]);
    assert.equal(runtime.capabilities.compiledGraphics.vduMetricScopeOperation, GRAPHICS_OPERATIONS.VDU_METRIC_SCOPE);
    assert.equal(runtime.capabilities.compiledGraphics.vduSnapshotOperation, GRAPHICS_OPERATIONS.VDU_SNAPSHOT);
    assert.deepEqual(runtime.capabilities.compiledGraphics.vduRegionOperations, [
        GRAPHICS_OPERATIONS.VDU_REGION_GET, GRAPHICS_OPERATIONS.VDU_REGION_SET, GRAPHICS_OPERATIONS.VDU_RESOURCE
    ]);
    assert.deepEqual(runtime.capabilities.compiledGraphics.vduOriginOffsets, [0, 4]);
    assert.deepEqual(runtime.capabilities.compiledGraphics.textPreparationOperations, [
        GRAPHICS_OPERATIONS.COMPOSE_BLEND_MODE, GRAPHICS_OPERATIONS.FONT_SIZE_UTF8
    ]);
    assert.equal(runtime.capabilities.compiledGraphics.keyExpansionOperation, GRAPHICS_OPERATIONS.KEY_EXPANSION_ACTIVE);
    assert.equal(runtime.capabilities.compiledGraphics.widthBatchOperation, GRAPHICS_OPERATIONS.WIDTH_BATCH);
    assert.equal(runtime.capabilities.compiledGraphics.vduBackdropOperation, GRAPHICS_OPERATIONS.VDU_BACKDROP);
    assert.deepEqual(runtime.capabilities.compiledGraphics.textTextureOperations, [
        GRAPHICS_OPERATIONS.FONT_SURFACE_UTF8, GRAPHICS_OPERATIONS.TEXT_TEXTURE
    ]);
    assert.equal(runtime.capabilities.compiledGraphics.requestWakeup, true);
    assert.equal(runtime.capabilities.compiledGraphics.programTransferOperation, GRAPHICS_OPERATIONS.WEB_CHAIN);
    assert.deepEqual(runtime.capabilities.compiledGraphics.startupOperations, [
        GRAPHICS_OPERATIONS.WINDOW_TITLE, GRAPHICS_OPERATIONS.PERFORMANCE_COUNTER, GRAPHICS_OPERATIONS.RENDER_SCALE_QUALITY
    ]);
    assert.deepEqual(runtime.capabilities.compiledGraphics.paletteOperations, [
        GRAPHICS_OPERATIONS.PALETTE_WORD_GET, GRAPHICS_OPERATIONS.PALETTE_WORD_SET
    ]);
    assert.equal(runtime.capabilities.compiledGraphics.vduStatusOperation, GRAPHICS_OPERATIONS.VDU_STATUS_GET);
    assert.equal(runtime.capabilities.compiledGraphics.mouseCaptureOperation, GRAPHICS_OPERATIONS.MOUSE_CAPTURE);
    assert.equal(runtime.capabilities.compiledGraphics.windowMatchOperation, GRAPHICS_OPERATIONS.WINDOW_MATCH);
    assert.equal(runtime.capabilities.compiledGraphics.maxTextBytes, 65536);
    assert.equal(runtime.capabilities.vduStream.readback, true);
    runtimeJS = await readFile(join(pack, runtime.module));
    runtimeWasm = await readFile(join(pack, runtime.wasm));
    for (const [name, bytes] of [[runtime.module, runtimeJS], [runtime.wasm, runtimeWasm]]) {
        const file = runtime.files.find(file => file.path === name);
        assert.equal(digest(bytes), file.sha256); assert.equal(bytes.length, file.bytes);
    }
    for (const input of runtime.localSourceInputs)
        assert.equal(digest(await readFile(join(root, input.path))), input.sha256, 'fresh SDL runtime source: ' + input.path);
    report.runtime = {upstreamCommit: runtime.upstreamCommit, compiler: runtime.compiler,
        receiptSha256: digest(receiptBytes), moduleSha256: digest(runtimeJS), wasmSha256: digest(runtimeWasm)};
    const routes = new Map([
        ['/', [Buffer.from(html), 'text/html']], ['/runtime.js', [runtimeJS, 'text/javascript']],
        ['/runtime.wasm', [runtimeWasm, 'application/wasm']],
        ['/chain-child.bbc', [chainChild, 'application/octet-stream']],
        ['/run-child.bbc', [runChild, 'application/octet-stream']],
        ['/run-child', [Buffer.from(childHTML), 'text/html']]
    ]);
    if (sortlibBytes) routes.set('/sortlib.bbc', [sortlibBytes, 'application/octet-stream']);
    if (vduSnapshotFont) routes.set('/snapshot.ttf', [vduSnapshotFont, 'application/octet-stream']);
    if (focus && interpreterDebugCase.includes(focus)) {
        routes.set('/source/interpreter-debug.bas',
            [Buffer.from(prepareSource(interpreterDebugSource).numberedSource, 'latin1'), 'application/octet-stream']);
    }
    for (const [name, source] of sources) {
        let referenceSource = source;
        if (name === vduSnapshotFixture)
            referenceSource = source.replace('REM Reference closes its temporary font here', '*FONT');
        if (name === scriptPreparationFixture) {
            // The pinned browser exports no TTF_SizeUTF8 SYS entry. WIDTH in
            // UTF-8 mode and the character cell height use the same font.
            referenceSource = source
                .replace('SYS "TTF_SizeUTF8",@vdu.hf%,"missing",^w%,^h% TO status%', 'status%=-1')
                .replace('SYS "TTF_SizeUTF8",@vdu.hf%,"missing",^unsetWidth%,^unsetHeight% TO status%',
                    'status%=-1 : unsetWidth%=0 : unsetHeight%=0')
                .replace('SYS "TTF_SizeUTF8",@vdu.hf%,text$,^w%,^h%,@memhdc% TO status%',
                    'status%=0 : w%=WIDTH(text$) DIV 2 : h%=@char.y%');
        }
        routes.set('/source/' + name + '.bas',
            [Buffer.from(prepareSource(referenceSource).numberedSource, 'latin1'), 'application/octet-stream']);
    }
    async function addModules(directory) {
        for (const entry of await readdir(directory, {withFileTypes: true})) {
            const path = join(directory, entry.name);
            if (entry.isDirectory()) await addModules(path);
            else if (/\.m?js$/.test(entry.name)) routes.set('/' + relative(root, path).replaceAll('\\', '/'),
                [await readFile(path), 'text/javascript']);
        }
    }
    await addModules(join(root, 'src'));
    const applications = new Map();
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        for (const name of sources.keys()) applications.set('/' + target + '-' + name + '.wasm', {target, name});
    }
    function applicationRoute(path) {
        const application = applications.get(path);
        if (!application) return undefined;
        application.route ??= buildApplication(application.target, application.name).then(({identity, wasm}) => {
            report.applications.push(identity);
            const route = [wasm, 'application/wasm'];
            routes.set(path, route);
            return route;
        });
        return application.route;
    }
    // A full qualification builds its complete inventory before measuring.
    // Focused cases ask for their fixtures as they run.
    if (!focus) for (const path of applications.keys()) await applicationRoute(path);
    server = createServer(async (request, response) => {
        const path = new URL(request.url, 'http://localhost').pathname;
        try {
            const route = routes.get(path) ?? await applicationRoute(path);
            response.writeHead(route ? 200 : 404, {...headers, 'Content-Type': route?.[1] || 'text/plain'});
            response.end(route?.[0] || 'Not found');
        } catch (error) {
            response.writeHead(500, {...headers, 'Content-Type': 'text/plain'});
            response.end(error.message);
        }
    });
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    origin = `http://127.0.0.1:${server.address().port}`;
    const override = process.env.CRISP_BASIC_PLAYWRIGHT;
    const engines = await import(override && isAbsolute(override) ? pathToFileURL(override).href : override || 'playwright');
    const executablePath = process.env['CRISP_BASIC_' + engine.toUpperCase()];
    browser = await engines[engine].launch({headless: headless === '1',
        ...(executablePath ? {executablePath} : {}),
        ...(engine === 'chromium' ? {args: ['--no-sandbox', '--disable-dev-shm-usage',
            '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']} : {})});
    report.browserVersion = browser.version();
}, {timeout: 180000});

after(async () => {
    await finalizeBrowserReceipt(report, {
        cleanups: [['browser', () => browser?.close()], ['server', async () => {
            if (!server?.listening) return;
            server.closeAllConnections();
            await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
        }]],
        inspectInputs: async () => ({
            sourceInputsUnchanged: JSON.stringify(report.sourceInputs) === JSON.stringify(await fingerprints()),
            runtimeUnchanged: Boolean(report.runtime && digest(await readFile(join(pack, 'build.json'))) === report.runtime.receiptSha256 &&
                digest(await readFile(join(pack, runtime.module))) === report.runtime.moduleSha256 &&
                digest(await readFile(join(pack, runtime.wasm))) === report.runtime.wasmSha256)
        }),
        writeReceipt: value => writeFile(receiptPath, JSON.stringify(value, null, 2) + '\n'),
        expectedTests: records.length
    });
});
function trackSDLResources() {
    const workers = [], listeners = [], attempts = [];
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
        constructor(...args) {
            super(...args);
            workers.push({worker: this, terminated: false});
        }
        terminate() {
            super.terminate();
            workers.find(entry => entry.worker === this).terminated = true;
        }
    };
    const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;
    const capture = options => typeof options === 'boolean' ? options : Boolean(options?.capture);
    EventTarget.prototype.addEventListener = function(type, callback, options) {
        if (callback && !listeners.some(entry => !entry.removed && entry.target === this &&
            entry.type === type && entry.callback === callback && entry.capture === capture(options)))
            listeners.push({target: this, type, callback, capture: capture(options), removed: false});
        return add.call(this, type, callback, options);
    };
    EventTarget.prototype.removeEventListener = function(type, callback, options) {
        for (const entry of listeners) {
            if (entry.target === this && entry.type === type && entry.callback === callback &&
                entry.capture === capture(options)) entry.removed = true;
        }
        return remove.call(this, type, callback, options);
    };
    window.sdlResources = {
        get attemptCount() { return attempts.length; },
        begin(canvas) {
            // Take the baseline inside the factory, after Playwright installs
            // its own input handlers for the start-button click.
            const attempt = {canvas, workerStart: workers.length, listenerStart: listeners.length, module: null};
            attempts.push(attempt);
            return attempt;
        },
        snapshot(index = attempts.length - 1) {
            const attempt = attempts[index], next = attempts[index + 1];
            if (!attempt) return null;
            return {
                workerTerminated: workers.slice(attempt.workerStart, next?.workerStart).map(entry => entry.terminated),
                listeners: listeners.slice(attempt.listenerStart, next?.listenerStart).filter(entry => !entry.removed &&
                    [window, document, attempt.canvas].includes(entry.target)).map(entry => ({
                    target: entry.target === window ? 'window' : entry.target === document ? 'document' : 'canvas',
                    type: entry.type})),
                pool: attempt.module ? {running: attempt.module.PThread.runningWorkers.length,
                    unused: attempt.module.PThread.unusedWorkers.length} : null,
                canvas: [attempt.canvas.width, attempt.canvas.height]
            };
        }
    };
}

async function observeAudio(context) {
    await context.addInitScript(() => {
        window.observedAudioSamples = 0;
        window.observedAudioDevices = {opened: 0, closed: 0};
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        const original = Audio.prototype.createScriptProcessor;
        Audio.prototype.createScriptProcessor = function(...args) {
            const node = original.apply(this, args);
            observedAudioDevices.opened++;
            const disconnect = node.disconnect;
            node.disconnect = function(...args) {
                const result = disconnect.apply(this, args);
                observedAudioDevices.closed++;
                return result;
            };
            let prototype = node, descriptor;
            while (prototype && !descriptor) {
                descriptor = Object.getOwnPropertyDescriptor(prototype, 'onaudioprocess');
                prototype = Object.getPrototypeOf(prototype);
            }
            // Observe the actual buffer immediately after SDL's producer has
            // filled it. Browsers may recycle it before a deferred timer runs.
            Object.defineProperty(node, 'onaudioprocess', {
                configurable: true,
                get() { return descriptor.get.call(node); },
                set(callback) {
                    descriptor.set.call(node, typeof callback === 'function' ? function(event) {
                        callback.call(this, event);
                        for (const sample of event.outputBuffer.getChannelData(0)) {
                            if (sample !== 0) window.observedAudioSamples++;
                        }
                    } : callback);
                }
            });
            return node;
        };
    });
}

async function open(t, fixture, {reference = false, debug = false} = {}) {
    const context = await browser.newContext({viewport: {width: 1280, height: 1000}, deviceScaleFactor: 1});
    t.after(() => context.close());
    await context.addInitScript(trackSDLResources);
    await observeAudio(context);
    const page = await context.newPage(), errors = [];
    page.on('pageerror', failure => errors.push(failure.message));
    await page.goto(origin + '?fixture=' + fixture + (reference ? '&reference=1' : '') + (debug ? '&debug=1' : ''));
    await page.waitForFunction(() => window.pageReady);
    assert.equal(await page.evaluate(() => crossOriginIsolated), true);
    await page.locator('#start').click();
    await page.waitForFunction(() => window.ready || window.failure);
    assert.equal(await page.evaluate(() => window.failure), undefined);
    t.after(() => assert.deepEqual(errors, [], 'no browser page errors'));
    return page;
}

async function finished(page, {handoff = false} = {}) {
    await page.waitForFunction(() => window.result || window.failure, undefined, {timeout: 25000});
    const outcome = await page.evaluate(() => ({result: window.result, failure: window.failure}));
    assert.equal(outcome.failure, undefined, JSON.stringify(outcome.failure));
    assert.equal(outcome.result.exitCode, 0);
    if (!handoff) assert.deepEqual(outcome.result.stdout, outcome.result.displayed);
    if (outcome.result.stderr) assert.deepEqual(outcome.result.stderr, []);
    return outcome.result;
}

async function marker(page, text) {
    try {
        await page.waitForFunction(text => String.fromCharCode(...byteOutput()).includes(text) || window.failure,
            text, {timeout: 15000});
    } catch (cause) {
        const seen = await page.evaluate(() => String.fromCharCode(...byteOutput())).catch(() => '?');
        throw new Error(`marker ${JSON.stringify(text)} not printed; output so far ${JSON.stringify(seen)}`, {cause});
    }
    assert.equal(await page.evaluate(() => window.failure), undefined);
}

async function keyboard(page) {
    for (const [markerText, key] of [['K1:', 'a'], ['K2:', 'b'], ['K3:', 'c'], ['K4:', 'd']]) {
        await marker(page, markerText);
        await page.keyboard.press(key);
    }
}

async function mouse(page) {
    await marker(page, 'MOUSE:');
    // Source stdout can become visible before SDL handles MODE's resize event.
    // Wait for MODE 8's real backing dimensions before fixing the CSS size;
    // otherwise a stale 500px style scales input against the later 512px canvas.
    await page.waitForFunction(() => {
        const canvas = document.getElementById('canvas');
        return canvas.width === 640 && canvas.height === 512;
    });
    await page.locator('#canvas').evaluate(canvas => Object.assign(canvas.style, {
        width: `${canvas.width}px`, height: `${canvas.height}px`, maxWidth: 'none', border: 'none',
        padding: '0', margin: '0', display: 'block', position: 'fixed', left: '0', top: '0'}));
    await page.mouse.move(123, 234);
    await page.mouse.down({button: 'left'});
    await page.keyboard.down('Shift');
    await page.keyboard.press('m');
}

async function bounded(pending, label) {
    let timer;
    try { return await Promise.race([pending, new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(label + ' exceeded 10 seconds')), 10000);
    })]); }
    finally { clearTimeout(timer); }
}
function released(snapshot, label) {
    assert.ok(snapshot.workerTerminated.length > 0, label + ' allocated real workers');
    assert.ok(snapshot.workerTerminated.every(Boolean), label + ' terminated every worker');
    assert.deepEqual(snapshot.listeners, [], label + ' removed global and canvas listeners');
    assert.deepEqual(snapshot.pool, {running: 0, unused: 0});
    assert.deepEqual(snapshot.canvas, [0, 0]);
}

async function pixelSnapshot(page, name, x = 30, y = 481, points = []) {
    await page.locator('#canvas').evaluate(canvas => Object.assign(canvas.style, {
        width: `${canvas.width}px`, height: `${canvas.height}px`, maxWidth: 'none', border: 'none',
        outline: 'none', padding: '0', margin: '0', display: 'block', position: 'fixed', left: '0', top: '0'}));
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const png = await page.locator('#canvas').screenshot({animations: 'disabled'});
    await writeFile(join(artifacts, `${engine}-${name}.png`), png);
    return page.evaluate(async ({image, x, y, points}) => {
        const decoded = new Image(); decoded.src = 'data:image/png;base64,' + image; await decoded.decode();
        const surface = document.createElement('canvas'); surface.width = decoded.naturalWidth; surface.height = decoded.naturalHeight;
        const context = surface.getContext('2d'); context.drawImage(decoded, 0, 0);
        const rgba = context.getImageData(0, 0, surface.width, surface.height).data;
        const pixel = (x, y) => [...rgba.slice((y * surface.width + x) * 4, (y * surface.width + x) * 4 + 4)];
        return {width: surface.width, height: surface.height,
            sha256: [...new Uint8Array(await crypto.subtle.digest('SHA-256', rgba))].map(x => x.toString(16).padStart(2, '0')).join(''),
            pixel: pixel(x, y), ...(points.length ? {pixels: points.map(([x, y]) => pixel(x, y))} : {})};
    }, {image: png.toString('base64'), x, y, points});
}

async function textQueries(record, t, target) {
    const reference = await open(t, 'text-queries', {reference: true});
    const expected = await finished(reference);
    const text = Buffer.from(expected.stdout).toString('latin1');
    const observations = [...text.matchAll(/\|TEXTQ(\d+)\|([-\d,]+)\r\n/g)].map(match =>
        ({index: Number(match[1]), values: match[2].split(',').map(Number)}));
    assert.equal(observations.length, textQueryCases.length, 'every independent source query group completed');
    // Compile and execute the same source through the public worker host and
    // actual SDL renderer. The separate host-only checks below still isolate
    // transport correctness from the source-language emitter.
    const compiled = await open(t, 'text-queries');
    await compiled.evaluate(target => run(target), target);
    const compiledResult = await finished(compiled);
    assert.deepEqual(compiledResult.stdout, expected.stdout,
        'compiled cursor, character, string and width queries match every full SDL source output byte');
    assert.deepEqual(compiledResult.requests.map(request => request.operation),
        textQueryCases.flatMap(value => value.queries.map(query => query.operation)),
        'the source-language expressions use the expected revision-2 host operations');
    record.compiledTextQueries = {
        scope: 'BBC source compiled to WASM; production worker, graphics ABI and full SDL renderer',
        application: report.applications.find(value => value.id === target + '-text-queries'),
        queryCount: compiledResult.requests.length, outputSha256: digest(Buffer.from(compiledResult.stdout)),
        requests: compiledResult.requests.map(request => ({operation: request.operation,
            ...(request.operation === 16 ? {textBytes: request.args.length,
                textSha256: digest(Buffer.from(request.args))} : {args: request.args}), results: request.results})),
        cleanup: await bounded(compiled.evaluate(() => disposeDisplay()), 'compiled text query display disposal')
    };
    released(record.compiledTextQueries.cleanup, 'compiled text queries');
    const page = await open(t, 'text-queries');
    const {actual, batches} = await page.evaluate(async ({cases, width, batch}) => {
        if (stream.graphicsRevision < 2 || ![13,14,15,16].every(operation => stream.supportsOperation(operation)))
            throw Error('SDL text query revision 2 is unavailable');
        const results = [];
        for (const value of cases) {
            const output = stream.write(Uint8Array.from(value.bytes));
            const values = [], packed = [];
            for (const query of value.queries) {
                const args = query.operation === 16
                    ? Uint8Array.from({length: query.args.length * query.repeat}, (_, i) => query.args[i % query.args.length])
                    : query.args;
                const [reply] = await stream.request(query.operation, args);
                packed.push(reply);
                if (query.select) {
                    const bytes = [];
                    if (reply >= 0) {
                        for (let i = 0; i < 4; ++i) {
                            const byte = (reply >>> (i * 8)) & 255;
                            if (!byte) break;
                            bytes.push(byte);
                        }
                    }
                    values.push(query.select === 'length' ? bytes.length : bytes[query.select - 1]);
                } else values.push(reply);
            }
            await output;
            results.push({name: value.name, values, packed});
        }
        const strings = [[65, 86], [], [233], [32, 87, 105]];
        const packed = Uint8Array.from(strings.flatMap((bytes, index) => index ? [0, ...bytes] : bytes));
        const batches = [];
        for (const cellWidth of [8, 12]) {
            // Submit the batch behind an unapplied VDU 23,22 mode change.
            const output = stream.write(Uint8Array.of(23, 22, 128, 2, 0, 2, cellWidth, 16, 16, 0, 5));
            const measured = await stream.request(batch, packed);
            await output;
            const scalar = [];
            for (const bytes of strings) scalar.push((await stream.request(width, Uint8Array.from(bytes)))[0]);
            batches.push({cellWidth, measured, scalar});
        }
        await stream.close();
        return {actual: results, batches};
    }, {cases: textQueryCases, width: GRAPHICS_OPERATIONS.WIDTH, batch: GRAPHICS_OPERATIONS.WIDTH_BATCH});
    for (const {cellWidth, measured, scalar} of batches)
        assert.deepEqual(measured, scalar, `batched widths with ${cellWidth}-pixel character cells`);
    assert.notDeepEqual(batches[0].measured, batches[1].measured, 'width batch sees the preceding mode change');
    actual.forEach((value, index) => {
        assert.equal(observations[index].index, index);
        assert.deepEqual(value.values, observations[index].values, value.name + ': every host query matches full SDL BASIC');
        textQueryCases[index].queries.forEach((query, position) => {
            if (query.expected !== undefined) assert.equal(value.values[position], query.expected,
                value.name + ': independent ' + query.name + ' anchor');
        });
    });
    record.hostTextQueries = {scope: 'revision-2 host operations; compiler source emitter not used',
        sourceSha256: digest(sources.get('text-queries')), groups: actual, batches,
        queryCount: textQueryCases.reduce((sum, value) => sum + value.queries.length, 0),
        referenceOutputSha256: digest(Buffer.from(expected.stdout)),
        cleanup: await bounded(page.evaluate(() => disposeDisplay()), 'text query display disposal')};
    released(record.hostTextQueries.cleanup, 'text queries');
    await bounded(reference.evaluate(() => disposeDisplay()), 'text query reference disposal');
}

if (focus) for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    verify(`${target} ${backdropCase}`, async (record, t) => {
        const page = await open(t, backdropFixture);
        await page.evaluate(target => run(target), target);
        const actual = await finished(page);
        const bytes = Buffer.from(actual.stdout);
        const result = bytes.toString('latin1').match(/(\d+):255:65280:-1:0:255:-1:0:0\r\n/);
        assert.ok(result && Number(result[1]) > 0, JSON.stringify(bytes.toString('latin1')));
        const calls = actual.requests.filter(request => request.operation === GRAPHICS_OPERATIONS.VDU_BACKDROP);
        assert.deepEqual(calls.map(request => request.results[0]), [Number(result[1]), 0, -1, 0]);
        record.outputSha256 = digest(bytes);
        record.cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'VDU backdrop display disposal');
        released(record.cleanup, 'VDU backdrop');
    });
}

const interpreterDebugCase = 'SDL interpreter portable debugger pauses, steps, resumes and stops';
const interpreterDebugSource = `PRINT "waiting"
a%=GET
A%=7
count%=42
wide%%=9007199254740992:wide%%+=1
speed#=3.25
label$="alpha"+CHR$1+"<tag>"
DIM samples%(2)
DIM record{value%}
PRINT "before"
TRACE STEP
PRINT "one"
PRINT "two"
TRACE STEP
PRINT "after"
END
`;
if (focus) verify(interpreterDebugCase, async (record, t) => {
    const page = await open(t, 'interpreter-debug', {reference: true, debug: true});
    const position = () => page.evaluate(() => module._crisp_sdl_debug_position());
    const command = code => page.evaluate(code => module._crisp_sdl_debug_command(code), code);
    const stdout = () => page.evaluate(() => String.fromCharCode(...byteOutput()));
    async function paused(after) {
        await page.waitForFunction(previous => module._crisp_sdl_debug_state() === 2 &&
            module._crisp_sdl_debug_position() > previous, after, {timeout: 10000});
        return position();
    }
    await marker(page, 'waiting\r\n');
    await page.keyboard.press('a');
    const first = await paused(-1);
    assert.equal(await stdout(), 'waiting\r\nbefore\r\n');
    if (runtime.capabilities.interpreterDebug?.version >= 3) {
        const snapshot = await page.evaluate(async () => {
            const {readSDLIDEWebVariables} = await import('/src/sdlide-web-debug.mjs');
            return readSDLIDEWebVariables(module);
        });
        assert.ok(snapshot && !snapshot.limited);
        record.variables = snapshot;
        const values = new Map(snapshot.variables.map(({name, value}) => [name, value]));
        for (const [name, value] of Object.entries({
            'A%': '7', 'count%': '42', 'wide%%': '9007199254740993', 'speed#': '3.25',
            'label$': '"alpha\\x01<tag>"', 'samples%()': '<array>', 'record{}': '<structure>'
        })) assert.equal(values.get(name), value, name);
    }
    assert.equal(await command(99), 0);
    assert.equal(await command(3), 1);
    const second = await paused(first);
    assert.equal(await stdout(), 'waiting\r\nbefore\r\none\r\n');
    assert.equal(await command(2), 1);
    const third = await paused(second);
    assert.equal(await stdout(), 'waiting\r\nbefore\r\none\r\ntwo\r\n');
    assert.equal(await command(4), 1);
    assert.equal(Buffer.from((await finished(page)).stdout).toString('latin1'), 'waiting\r\nbefore\r\none\r\ntwo\r\n');
    assert.equal(await page.evaluate(() => module._crisp_sdl_debug_state()), 3);
    assert.equal(await command(2), 0);
    record.positions = [first, second, third];
    record.cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'interpreter debug disposal');
    released(record.cleanup, 'interpreter debug');

    const stopped = await open(t, 'interpreter-debug', {reference: true, debug: true});
    await marker(stopped, 'waiting\r\n');
    assert.equal(await stopped.evaluate(() => module._crisp_sdl_debug_command(1)), 1);
    await stopped.keyboard.press('a');
    await stopped.waitForFunction(() => module._crisp_sdl_debug_state() === 2, undefined, {timeout: 10000});
    assert.equal(await stopped.evaluate(() => String.fromCharCode(...byteOutput())), 'waiting\r\n');
    record.pausedCleanup = await bounded(stopped.evaluate(() => disposeDisplay()), 'paused interpreter disposal');
    released(record.pausedCleanup, 'paused interpreter');
});

for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    for (const fixture of ['readback', 'keyboard', 'mouse', 'timing', 'sound', 'system-flags']) {
        verify(`${target} ${fixture} matches actual full SDL source`, async (record, t) => {
            const reference = await open(t, fixture, {reference: true});
            if (fixture === 'keyboard') await keyboard(reference);
            if (fixture === 'mouse') await mouse(reference);
            const expected = await finished(reference);
            record.reference = {exitCode: expected.exitCode, output: expected.stdout};
            if (fixture === 'sound') {
                await reference.waitForFunction(() => observedAudioSamples > 0, undefined, {timeout: 5000});
                record.referenceAudioSamples = await reference.evaluate(() => observedAudioSamples);
            }
            const page = await open(t, fixture);
            await page.evaluate(target => run(target), target);
            if (fixture === 'keyboard') await keyboard(page);
            if (fixture === 'mouse') await mouse(page);
            const actual = await finished(page);
            record.compiled = actual;
            assert.deepEqual(actual.stdout, expected.stdout, 'complete binary output matches independent source');
            const text = Buffer.from(actual.stdout).toString('latin1');
            if (fixture === 'readback') {
                assert.deepEqual(actual.requests.map(request => request.results[0]), [1,255,2,65280,2,65280,-1,-1]);
                assert.ok(text.includes('1:255\r\n') && text.includes('2:65280\r\n') && text.includes('-1:-1\r\n'));
                assert.deepEqual(actual.stdout.slice(-2), [0,255]);
                const expectedPixels = await pixelSnapshot(reference, target + '-reference');
                let actualPixels = await pixelSnapshot(page, target + '-compiled');
                // SDL completion can precede the compositor's final glyph.
                // Each new capture waits for two animation frames. Keep the
                // exact full-frame assertion and retain the last PNG on failure.
                for (let attempt = 1; attempt < 5 && actualPixels.sha256 !== expectedPixels.sha256; attempt++) {
                    actualPixels = await pixelSnapshot(page, target + '-compiled');
                }
                assert.deepEqual(actualPixels.pixel, [0,255,0,255]);
                assert.deepEqual(actualPixels, expectedPixels, 'complete rendered canvas RGBA is exact');
                const {pixel: greenPixel, ...canvas} = actualPixels;
                record.canvas = {...canvas, greenPixel};
            } else if (fixture === 'keyboard') {
                assert.ok(text.endsWith('K1:97\r\nK2:98\r\nK3:99\r\nK4:100\r\n-1:0\r\n'));
                assert.deepEqual(actual.requests.map(request => request.results[0]), [97,98,99,100,-1,-1]);
            } else if (fixture === 'mouse') {
                assert.ok(text.endsWith('MOUSE:246:554:4:-1:-1\r\n'), JSON.stringify(text));
                assert.deepEqual(actual.requests.find(request => request.operation === 5).results, [246,554,4]);
            } else if (fixture === 'timing') {
                assert.equal(text, 'timing-ok\r\n');
                const wait = actual.requests.find(request => request.operation === 6);
                assert.ok(wait.elapsedMs >= 90 && wait.elapsedMs < 5000, 'real WAIT must elapse');
                assert.ok(wait.ticksAfter - wait.ticksBefore >= 3, 'main-thread timers progress during compiled WAIT');
            } else if (fixture === 'system-flags') {
                // The *SYS byte and ESCDIS bit after each form, from the
                // pinned bbccli.c rules (%i into a char; onoff).
                assert.equal(text, ['0:0', '4:0', '4:0', '255:0', '8:0', '0:0', '0:0', '6:0', '12:0', '12:1', '12:0',
                    '12:1', '12:1', '2:0'].join('\r\n') + '\r\n');
                const show = [19, 19];
                assert.deepEqual(actual.requests.map(request => request.operation), [...show,
                    ...Array(8).fill([18, ...show]).flat(), ...Array(3).fill([17, ...show]).flat(),
                    19, ...show, 17, 19, 18, ...show]);
            } else if (fixture === 'sound') {
                assert.equal(text, 'sound complete\r\n');
                await page.waitForFunction(() => observedAudioSamples > 0, undefined, {timeout: 5000});
                record.compiledAudioSamples = await page.evaluate(() => observedAudioSamples);
                assert.ok(record.referenceAudioSamples > 0 && record.compiledAudioSamples > 0);
            }
            record.cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'completed display disposal');
            released(record.cleanup, 'completed ' + fixture);
            await bounded(reference.evaluate(() => disposeDisplay()), 'reference display disposal');
            if (fixture === 'readback') await textQueries(record, t, target);
        });
    }

    verify(`${target} audio device closes and reopens like the SDL interpreter`, async (record, t) => {
        const fixture = 'audio-device';
        const reference = await open(t, fixture, {reference: true});
        const expected = await finished(reference);
        const output = Buffer.from(expected.stdout).toString('latin1');
        assert.equal(output, '0\r\n-1\r\n-1\r\n0\r\n-1\r\n0\r\n');
        const referenceDevices = await reference.evaluate(() => observedAudioDevices);
        assert.deepEqual(referenceDevices, {opened: 2, closed: 2});
        record.referenceCleanup = await bounded(reference.evaluate(() => disposeDisplay()), 'audio device reference disposal');
        released(record.referenceCleanup, 'audio device reference');

        const page = await open(t, fixture);
        assert.deepEqual(await page.evaluate(() => [
            module._crisp_sdl_request_submit(57, 1, 1),
            module._crisp_sdl_request_submit(58, 1, 0),
            module._crisp_sdl_request_submit(59, 0, 1)
        ]), [-1, -1, -1]);
        await page.evaluate(target => run(target), target);
        const actual = await finished(page);
        assert.deepEqual(actual.stdout, expected.stdout);
        const compiledDevices = await page.evaluate(() => observedAudioDevices);
        assert.deepEqual(compiledDevices, referenceDevices);
        const {AUDIO_DEVICE_GET, AUDIO_DEVICE_CLOSE, AUDIO_DEVICE_CLEAR} = GRAPHICS_OPERATIONS;
        const requests = actual.requests.filter(request =>
            [AUDIO_DEVICE_GET, AUDIO_DEVICE_CLOSE, AUDIO_DEVICE_CLEAR].includes(request.operation));
        assert.deepEqual(requests.map(request => request.operation), [57, 57, 57, 58, 57, 59, 57, 57, 57, 58, 59, 57]);
        assert.ok(requests.every(request => request.args.length === 0));
        record.audioDevice = {output, referenceDevices, compiledDevices, requests};
        record.cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'audio device disposal');
        released(record.cleanup, fixture);
    });

    verify(`${target} ${captureCase}`, async (record, t) => {
        const reference = await open(t, captureFixture, {reference: true});
        const expected = await finished(reference);
        const output = Buffer.from(expected.stdout).toString('latin1');
        assert.equal(output, '-1:-1:-1:-1:-1:0:2\r\n0:-1:0:-1:-1:3\r\n-1:0\r\n6:Type mismatch\r\n');
        await bounded(reference.evaluate(() => disposeDisplay()), 'SDLIDE capture reference disposal');

        const page = await open(t, captureFixture);
        await page.evaluate(target => run(target), target);
        const actual = await finished(page);
        assert.deepEqual(actual.stdout, expected.stdout);
        const requests = actual.requests.map(({operation, args, results}) => [operation, args, results]);
        const {MOUSE_CAPTURE: capture, WINDOW_MATCH: match} = GRAPHICS_OPERATIONS;
        assert.deepEqual(requests, [[capture, [-1], [-1]], [capture, [0], [-1]],
            [capture, [-1], [-1]], [capture, [0], [-1]], [match, [-1], [0]], [match, [0], [0]]]);
        record.capture = {output, requests};
        record.cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'SDLIDE capture disposal');
        released(record.cleanup, captureFixture);
    });

    verify(`${target} ${paletteCase}`, async (record, t) => {
        const reference = await open(t, paletteFixture, {reference: true});
        const expected = await finished(reference);
        const rows = [...Buffer.from(expected.stdout).toString('latin1').matchAll(/(-?\d+:-?\d+(?::-?\d+)?)\r\n/g)];
        assert.deepEqual(rows.map(row => row[1]), ['-1:-1:1', '-1:-1', '5:3:4']);
        // BASIC completion and two animation frames can still precede SDL's
        // last presented glyph in WebKit. Sample both rectangles and the
        // background of the final "4" in "5:3:4" from one captured frame.
        // Two unchanged captures are insufficient: both may be incomplete.
        const points = [[30, 481], [110, 481], [39, 47]];
        const pixels = [[0, 255, 0, 255], [17, 34, 51, 255], [0, 0, 206, 255]];
        const referenceCapture = await waitForBrowserFrame(
            () => pixelSnapshot(reference, target + '-palette-reference', 30, 481, points),
            {pixels, label: target + ' palette reference'});
        const expectedFrame = referenceCapture.frame;
        const {pixels: [firstPixel, restoredPixel], ...frame} = expectedFrame;
        const first = {...frame, pixel: firstPixel}, restored = {...frame, pixel: restoredPixel};
        await bounded(reference.evaluate(() => disposeDisplay()), 'SDLIDE palette reference disposal');

        const page = await open(t, paletteFixture);
        await page.evaluate(target => run(target), target);
        const actual = await finished(page);
        assert.deepEqual(actual.stdout, expected.stdout);
        const compiledCapture = await waitForBrowserFrame(
            () => pixelSnapshot(page, target + '-palette-compiled', 30, 481, points),
            {pixels, expectedFrame, label: target + ' palette compiled'});
        assert.deepEqual(compiledCapture.frame, expectedFrame, 'complete rendered palette canvas RGBA is exact');
        const {PALETTE_WORD_GET: get, PALETTE_WORD_SET: set} = GRAPHICS_OPERATIONS;
        const requests = actual.requests.filter(request => request.operation === get || request.operation === set)
            .map(({operation, args}) => [operation, args[0]]);
        assert.deepEqual(requests, [[get, 0], [get, 1020], [set, 0], [get, 0], [set, 0],
            [get, 0], [set, 0], [get, 0], [get, 1020]]);
        record.palette = {first, restored, requests, presentation: {points, pixels,
            referenceCaptures: referenceCapture.attempts, compiledCaptures: compiledCapture.attempts}};
        record.cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'SDLIDE palette disposal');
        released(record.cleanup, paletteFixture);
    });

    verify(`${target} ${startupCase}`, async (record, t) => {
        const reference = await open(t, startupFixture, {reference: true});
        const expected = await finished(reference);
        assert.equal(Buffer.from(expected.stdout).toString('latin1'), '0:-1:1\r\n');
        assert.equal(await reference.title(), startupTitle);
        await bounded(reference.evaluate(() => disposeDisplay()), 'SDLIDE startup reference disposal');

        const page = await open(t, startupFixture);
        await page.evaluate(target => run(target), target);
        const actual = await finished(page);
        assert.deepEqual(actual.stdout, expected.stdout);
        assert.equal(await page.title(), startupTitle);
        const {WINDOW_TITLE, PERFORMANCE_COUNTER, RENDER_SCALE_QUALITY} = GRAPHICS_OPERATIONS;
        const requests = actual.requests.filter(request =>
            [WINDOW_TITLE, PERFORMANCE_COUNTER, RENDER_SCALE_QUALITY].includes(request.operation));
        assert.deepEqual(requests.map(request => request.operation), [WINDOW_TITLE, PERFORMANCE_COUNTER,
            PERFORMANCE_COUNTER, RENDER_SCALE_QUALITY]);
        assert.equal(Buffer.from(requests[0].args).toString('latin1'), startupTitle + '\0ignored');
        const counter = request => BigInt(request.results[1]) << 32n | BigInt(request.results[0] >>> 0);
        assert.ok(counter(requests[2]) > counter(requests[1]));
        assert.equal(Buffer.from(requests[3].args).toString('latin1'), 'linear');
        record.startup = {title: await page.title(), output: Buffer.from(actual.stdout).toString('latin1'), requests};
        record.cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'SDLIDE startup display disposal');
        released(record.cleanup, startupFixture);
    });

    verify(`${target} ${chainCase}`, async (record, t) => {
        const reference = await open(t, chainFixture, {reference: true});
        await marker(reference, 'key:');
        await reference.keyboard.press('q');
        const expected = await finished(reference);
        const prefix = '214:File or path not found\r\nhandoff\r\n';
        assert.equal(Buffer.from(expected.stdout).toString('latin1'), prefix + [
            'child 123:-7:2314:214', 'File or path not found', '[/workspace/touchide/]', '[/workspace/touchide/]',
            '@cmd$=[/program.bas]',
            '16777216', 'key:q', ''
        ].join('\r\n'));
        await bounded(reference.evaluate(() => disposeDisplay()), 'CHAIN reference disposal');

        const page = await open(t, chainFixture);
        const malformed = await page.evaluate(async operation => {
            const name = new TextEncoder().encode('touchide/bad');
            const request = new Uint8Array(125 + name.length);
            request.set(name, 125);
            return stream.request(operation, request);
        }, GRAPHICS_OPERATIONS.WEB_CHAIN);
        assert.deepEqual(malformed, [189]);
        await page.evaluate(target => run(target, 0, true), target);
        await page.waitForFunction(() => window.finishProducer || window.failure);
        assert.equal(await page.evaluate(() => window.failure), undefined);
        assert.equal(await page.evaluate(() => String.fromCharCode(...byteOutput())), prefix);
        assert.equal(await page.evaluate(() => stream.write(Uint8Array.of(33)).catch(error => error.code)), 'closed');
        await page.evaluate(() => { window.finishProducer(); });
        await marker(page, 'key:');
        await page.keyboard.press('q');
        const actual = await finished(page, {handoff: true});
        assert.equal(Buffer.from(actual.stdout).toString('latin1'), prefix);
        assert.deepEqual(actual.displayed, expected.displayed);
        const results = actual.requests.filter(request => request.operation === GRAPHICS_OPERATIONS.WEB_CHAIN)
            .map(request => request.results[0]);
        assert.deepEqual(results, [214, 0]);
        const files = await page.evaluate(() => ({
            saved: [...module.FS.readFile('/workspace/touchide/child.bbc')],
            deleted: !module.FS.analyzePath('/workspace/touchide/missing.bbc').exists
        }));
        assert.deepEqual(files, {saved: [...chainChild], deleted: true});
        record.chain = {results, output: Buffer.from(actual.displayed).toString('latin1')};
        record.cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'CHAIN display disposal');
        released(record.cleanup, chainFixture);

        const blocked = await open(t, chainFixture);
        await blocked.evaluate(target => run(target), target);
        await marker(blocked, 'key:');
        record.cancelledChildCleanup = await bounded(blocked.evaluate(() => disposeDisplay()), 'CHAIN child disposal');
        released(record.cancelledChildCleanup, chainFixture);
        await blocked.waitForFunction(() => window.producerFinished);
        assert.equal(await blocked.evaluate(() => window.failure?.code), 'cancelled');

        const editor = await open(t, runFixture);
        await editor.evaluate(target => run(target), target);
        await marker(editor, 'editor waiting');
        await editor.waitForFunction(() => window.childFrame?.contentWindow.childResult?.() || window.failure);
        assert.deepEqual(await editor.evaluate(() => childFrame.contentWindow.childResult()),
            {exitCode: 0, text: 'separate child\r\n'});
        assert.equal(await editor.evaluate(() => openedURL), 'https://www.bbcbasic.co.uk/wiki/');
        assert.equal(await editor.evaluate(() => session.state), 'running');
        await editor.locator('#canvas').focus();
        await editor.keyboard.press('q');
        const runResult = await finished(editor);
        assert.equal(Buffer.from(runResult.stdout).toString('latin1'),
            '214\r\n204\r\n255\r\neditor before\r\n204\r\neditor waiting\r\nq\r\n');
        const launches = runResult.requests.filter(request => request.operation === GRAPHICS_OPERATIONS.WEB_RUN);
        assert.equal(launches.length, 1);
        assert.equal(Buffer.from(launches[0].args).toString('latin1'), '/tmp/child.tmp');
        assert.deepEqual(launches[0].results, [0]);
        record.run = {parent: Buffer.from(runResult.stdout).toString('latin1'), child: 'separate child\r\n'};
        released(await bounded(editor.evaluate(() => disposeDisplay()), 'Run display disposal'), runFixture);
        assert.equal(await editor.evaluate(() => childWorkers), 0);
    });

    verify(`${target} ${memoryCase}`, async (record, t) => {
        const fixture = 'memory-directory';
        const reference = await open(t, fixture, {reference: true});
        const expected = await finished(reference);
        const output = Buffer.from(expected.stdout).toString('latin1');
        assert.equal(output, ['33554432:100', '16777216:-1', '-1024:7:255', '0:0:0:2314', '8', '-1:-1',
            '[/tmp/touchide-probe/]:-1:-1', '33554432:-1', '-1:-1:65536', '241:3', 'x=1:y=2', '241:3', ''].join('\r\n'));
        await bounded(reference.evaluate(() => disposeDisplay()), 'BASIC memory reference disposal');

        const page = await open(t, fixture);
        await page.evaluate(target => run(target), target);
        const actual = await finished(page);
        assert.deepEqual(actual.stdout, expected.stdout);
        const hostReads = actual.requests.filter(request => request.operation === GRAPHICS_OPERATIONS.HOST_TEXT && request.args[1] === 0);
        assert.deepEqual(hostReads.map(request => request.args[0]), [2, 2, 6]);
        record.memory = {output, hostReads};
        record.cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'BASIC memory display disposal');
        released(record.cleanup, fixture);
    });

    verify(`${target} ${sortCase}`, async (record, t) => {
        const reference = await open(t, sortFixture, {reference: true});
        const expected = await finished(reference);
        const output = Buffer.from(expected.stdout).toString('latin1');
        assert.equal(output, [
            '9/76/1', '1/200/1', '1/65/1', '1/97/1', '1/97/2', '2/112/1', '2/112/1', '8/82/1',
            '9/76/1', '2/112/1', '2/112/1', '1/97/2', '1/97/1', '1/65/1', '1/200/1', '8/82/1',
            '9:1:one', '-1', '-1', '5', '15', '16:Syntax error', ''
        ].join('\r\n'));
        await bounded(reference.evaluate(() => disposeDisplay()), 'directory sort reference disposal');

        const page = await open(t, sortFixture);
        await page.evaluate(target => run(target), target);
        const actual = await finished(page);
        assert.deepEqual(actual.stdout, expected.stdout);
        const selectors = actual.requests.filter(request => request.operation === 41 && request.args[1] === 0)
            .map(request => request.args[0]);
        assert.deepEqual(selectors, [1, 6, 6, 6, 1, 1, 3, 3, 6]);
        record.directorySort = {output, selectors, sortlibSha256: digest(sortlibBytes)};
        record.cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'directory sort display disposal');
        released(record.cleanup, sortFixture);
    });

    verify(`${target} ${vduSnapshotCase}`, async (record, t) => {
        const fixture = 'window-vdu';
        const runWindow = async page => {
            const fullscreen = () => document.fullscreenElement?.contains(document.getElementById('canvas')) === true;
            await marker(page, 'ENTER:');
            assert.equal(await page.evaluate(fullscreen), false);
            await page.keyboard.press('Space');
            await marker(page, 'LEAVE:');
            await page.waitForFunction(fullscreen, undefined, {timeout: 5000});
            await page.keyboard.press('Space');
            await marker(page, 'RESTORED:');
            await page.waitForFunction(() => document.fullscreenElement === null, undefined, {timeout: 5000});
            await page.keyboard.press('Space');
            return finished(page);
        };
        const reference = await open(t, fixture, {reference: true});
        const expected = await runWindow(reference);
        const output = Buffer.from(expected.stdout).toString('latin1');
        assert.ok(output.startsWith('\x16\x08-1:0\r\nENTER:\r\n0\r\nLEAVE:\r\nRESTORED:\r\n0\r\n'));
        assert.match(output, /255:15:128\r\n0\r\n\x14-1:-1:[1-9][0-9]*:[1-9][0-9]*\r\n0:0\r\n-12:17\r\n$/);
        await bounded(reference.evaluate(() => disposeDisplay()), 'window reference disposal');

        const page = await open(t, fixture);
        const invalid = await page.evaluate(() => {
            const args = new DataView(module.HEAPU8.buffer, module._crisp_sdl_request_buffer(), 8);
            const before = module._crisp_sdl_request_state(), field = args.getInt32(0, true);
            const rejected = [module._crisp_sdl_request_submit(62, 1, 1), module._crisp_sdl_request_submit(63, 1, 0)];
            args.setInt32(0, 56, true);
            rejected.push(module._crisp_sdl_request_submit(64, 1, 1));
            args.setInt32(0, 208, true);
            rejected.push(module._crisp_sdl_request_submit(65, 2, 0));
            args.setInt32(0, field, true);
            return {before, after: module._crisp_sdl_request_state(), rejected};
        });
        assert.deepEqual(invalid.rejected, [-1, -1, -1, -1]);
        assert.equal(invalid.after, invalid.before);
        await page.evaluate(target => run(target), target);
        const actual = await runWindow(page);
        assert.deepEqual(actual.stdout, expected.stdout);
        const requests = actual.requests.filter(request => request.operation >= 62 && request.operation <= 65);
        assert.deepEqual(requests.slice(0, 4).map(request => [request.operation, request.args]),
            [[62, []], [63, [4097]], [63, [0]], [62, []]]);
        assert.deepEqual(requests.filter(request => request.operation === 65).slice(-4).map(request => request.args),
            [[8, 44], [252, 23], [252, 17], [8, -12]]);
        record.windowVdu = {output, requests};
        record.cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'window display disposal');
        released(record.cleanup, fixture);

        const toolbarReference = await open(t, toolbarFixture, {reference: true});
        const toolbarExpected = await finished(toolbarReference);
        const toolbarOutput = Buffer.from(toolbarExpected.stdout).toString('latin1');
        assert.deepEqual(toolbarOutput, '\x16\x08' + [
            '67240451:31:42:71:82', '0:0:0:0:0', '16909060:4:5:6:7',
            '67240451:31:42:71:82', '0:0:0:0:0', '16909060:4:5:6:7',
            '123', '16909060:4:5:6:7', ''
        ].join('\r\n'));
        await bounded(toolbarReference.evaluate(() => disposeDisplay()), 'toolbar reference disposal');

        const toolbar = await open(t, toolbarFixture);
        await toolbar.evaluate(target => run(target), target);
        const toolbarActual = await finished(toolbar);
        assert.deepEqual(toolbarActual.stdout, toolbarExpected.stdout);
        const saved = toolbarActual.requests.filter(request => request.operation === GRAPHICS_OPERATIONS.VDU_FIELD_LOCAL)
            .map(({args, results}) => [args[0], results[0]]);
        const fields = [[64, 67240451], [8, 31], [12, 42], [16, 71], [20, 82]];
        assert.deepEqual(saved, [...fields, ...fields]);
        record.toolbarVdu = {output: toolbarOutput, saved};
        released(await bounded(toolbar.evaluate(() => disposeDisplay()), 'toolbar display disposal'), toolbarFixture);

        const metricsReference = await open(t, characterMetricsFixture, {reference: true});
        const metricsExpected = await finished(metricsReference);
        const metricsOutput = Buffer.from(metricsExpected.stdout).toString('latin1');
        assert.equal(metricsOutput, '\x16\x08-1:-1:0:0:0:0\r\n-1:-1\r\n');
        await bounded(metricsReference.evaluate(() => disposeDisplay()), 'character metrics reference disposal');

        const metrics = await open(t, characterMetricsFixture);
        assert.deepEqual(await metrics.evaluate(() => stream.request(81, [216, 1])), [0],
            'a session cannot restore a character metric without a matching save');
        await metrics.evaluate(target => run(target), target);
        const metricsActual = await finished(metrics);
        assert.deepEqual(metricsActual.stdout, metricsExpected.stdout);
        const scopes = metricsActual.requests.filter(request => request.operation === GRAPHICS_OPERATIONS.VDU_METRIC_SCOPE)
            .map(({args, results}) => [args[0], args[1], results[0]]);
        assert.deepEqual(scopes, [
            [216, 0, 1], [220, 0, 2], [220, 0, 3], [216, 0, 4],
            [216, 4, 1], [220, 3, 1], [220, 2, 1], [216, 1, 1],
            [216, 0, 5], [220, 0, 6], [220, -6, 1], [216, -5, 1]
        ]);
        record.characterMetrics = {output: metricsOutput, scopes};
        released(await bounded(metrics.evaluate(() => disposeDisplay()), 'character metrics display disposal'), characterMetricsFixture);

        const snapshotReference = await open(t, vduSnapshotFixture, {reference: true});
        const snapshotExpected = await finished(snapshotReference);
        const snapshotOutput = Buffer.from(snapshotExpected.stdout).toString('latin1');
        const snapshotLines = snapshotOutput.match(/[\x20-\x7e]+\r\n/g);
        assert.deepEqual(snapshotLines.slice(0, 2), ['80:-1:-1:-1\r\n', '31:42:67240451\r\n']);
        assert.ok(snapshotOutput.endsWith('-1:-1\r\n'), 'restored clipping affects subsequent draws');
        await bounded(snapshotReference.evaluate(() => disposeDisplay()), 'snapshot reference disposal');

        const snapshot = await open(t, vduSnapshotFixture);
        assert.deepEqual(await snapshot.evaluate(() => stream.request(82, [1, 1])), [0],
            'a session cannot restore an unknown ticket');
        await snapshot.evaluate(target => run(target), target);
        const snapshotActual = await finished(snapshot);
        assert.deepEqual(snapshotActual.stdout, snapshotExpected.stdout);
        const tickets = snapshotActual.requests.filter(request => request.operation === GRAPHICS_OPERATIONS.VDU_SNAPSHOT)
            .map(({args, results}) => [args[0], args[1], results[0]]);
        assert.deepEqual(tickets, [[0, 0, 1], [0, 0, 2], [2, 1, 1], [0, 0, 3], [1, 2, 1], [2, 3, 1], [2, 2, 1]]);
        record.vduSnapshots = {output: snapshotOutput, tickets, fontSha256: digest(vduSnapshotFont)};
        released(await bounded(snapshot.evaluate(() => disposeDisplay()), 'snapshot display disposal'), vduSnapshotFixture);

        const regionReference = await open(t, vduRegionFixture, {reference: true});
        const expectedRegions = await finished(regionReference);
        const regionOutput = Buffer.from(expectedRegions.stdout).toString('latin1');
        assert.ok(regionOutput.includes('19:-27\r\n'), 'graphics origin retains signed BASIC coordinates');
        assert.ok(regionOutput.endsWith('-1:-1\r\n'), 'restored clipping affects subsequent draws');
        assert.match(regionOutput, /-1:-1\r\n.*-1:-1\r\n$/s, 'restored palette matches the saved entries');
        await bounded(regionReference.evaluate(() => disposeDisplay()), 'VDU region reference disposal');

        const regions = await open(t, vduRegionFixture);
        await regions.evaluate(target => run(target), target);
        const actualRegions = await finished(regions);
        assert.deepEqual(actualRegions.stdout, expectedRegions.stdout);
        const origins = actualRegions.requests.filter(({operation}) => operation === GRAPHICS_OPERATIONS.VDU_FIELD_GET);
        assert.deepEqual(origins.map(({args, results}) => [args[0], results[0]]), [[0, 19], [4, -27]]);
        const reads = actualRegions.requests.filter(({operation}) => operation === GRAPHICS_OPERATIONS.VDU_REGION_GET);
        const writes = actualRegions.requests.filter(({operation}) => operation === GRAPHICS_OPERATIONS.VDU_REGION_SET);
        assert.deepEqual(reads.map(({args}) => args), [[0, 0], [0, 1], [0, 2], [0, 3], [1, 0]]);
        assert.deepEqual(writes.map(({args, results}) => [args[0], args.length, results[0]]),
            [[1, 17, 1], [0, 65, 1]]);
        record.vduRegions = {output: regionOutput};
        released(await bounded(regions.evaluate(() => disposeDisplay()), 'VDU region display disposal'), vduRegionFixture);

        const scriptReference = await open(t, scriptPreparationFixture, {reference: true});
        const expectedScript = await finished(scriptReference);
        const scriptOutput = Buffer.from(expectedScript.stdout).toString('latin1');
        assert.equal(expectedScript.exitCode, 0, scriptOutput);
        assert.match(scriptOutput, /2110481:0\r\n31:38:19:254\r\n-1:11:22\r\n-1:0:0\r\n0:[1-9][0-9]*:[1-9][0-9]*\r\n$/);
        await bounded(scriptReference.evaluate(() => disposeDisplay()), 'script preparation reference disposal');

        const script = await open(t, scriptPreparationFixture);
        await script.evaluate(target => run(target), target);
        const actualScript = await finished(script);
        assert.equal(actualScript.exitCode, 0);
        assert.deepEqual(actualScript.stdout, expectedScript.stdout);
        const blendModes = actualScript.requests.filter(({operation}) => operation === GRAPHICS_OPERATIONS.COMPOSE_BLEND_MODE);
        assert.deepEqual(blendModes.map(({results}) => results[0]), [0x2110481, 0]);
        const sizes = actualScript.requests.filter(({operation}) => operation === GRAPHICS_OPERATIONS.FONT_SIZE_UTF8);
        assert.deepEqual(sizes.slice(0, 2).map(({results}) => results), [[-1, 0, 0], [-1, 0, 0]]);
        assert.deepEqual(Array.from(sizes[2].args), Array.from(Buffer.from('Wigé', 'utf8')));
        assert.equal(sizes[2].results[0], 0);
        record.scriptPreparation = {output: scriptOutput};
        released(await bounded(script.evaluate(() => disposeDisplay()), 'script preparation display disposal'), scriptPreparationFixture);

        const texture = await open(t, scriptTextureFixture);
        await texture.evaluate(target => run(target), target);
        const actualTexture = await finished(texture);
        const textureOutput = Buffer.from(actualTexture.stdout).toString('latin1');
        assert.equal(actualTexture.exitCode, 0, textureOutput);
        const lines = textureOutput.match(/[ -~]+\r\n/g).map(line => line.trim());
        assert.deepEqual(lines, ['0:-1:-1', '0:0:0:-1:81:82', '-1:-1:-1', '-1:-1']);
        const textures = actualTexture.requests.filter(({operation}) => operation === GRAPHICS_OPERATIONS.TEXT_TEXTURE);
        assert.deepEqual(textures.map(({args}) => args[0]), [0, 1, 2, 3, 4, 5, 6, 2]);
        const surfaces = actualTexture.requests.filter(({operation}) => operation === GRAPHICS_OPERATIONS.FONT_SURFACE_UTF8);
        assert.deepEqual(surfaces.map(({args}) => args[0]), [1, 0]);
        assert.ok(surfaces[1].results[0] > textures[0].results[0] && textures[0].results[0] > surfaces[0].results[0]);
        record.scriptTexture = {output: textureOutput};
        released(await bounded(texture.evaluate(() => disposeDisplay()), 'script texture display disposal'), scriptTextureFixture);
    });

    verify(`${target} ${keyQueueCase}`, async (record, t) => {
        const fixture = keyQueueFixture;
        const reference = await open(t, fixture, {reference: true});
        const expected = await finished(reference);
        const output = Buffer.from(expected.stdout).toString('latin1');
        assert.equal(output, '0:0\r\n2:0\r\n65:200:-1\r\n2:2\r\n1:2\r\n255:16830:1:1\r\n-1:65:-1:66:-1\r\n');
        await bounded(reference.evaluate(() => disposeDisplay()), 'keyboard queue reference disposal');

        const page = await open(t, fixture);
        const rejected = await page.evaluate(() => {
            const args = new Int32Array(module.HEAPU8.buffer, module._crisp_sdl_request_buffer(), 1);
            const before = module._crisp_sdl_request_state(), previous = args[0];
            args[0] = 2;
            const selector = module._crisp_sdl_request_submit(78, 1, 1);
            args[0] = 256;
            const byte = module._crisp_sdl_request_submit(79, 1, 0);
            args[0] = previous;
            return {selector, byte, unchanged: before === module._crisp_sdl_request_state()};
        });
        assert.deepEqual(rejected, {selector: -1, byte: -1, unchanged: true});
        await page.evaluate(target => run(target), target);
        const actual = await finished(page);
        assert.deepEqual(actual.stdout, expected.stdout);
        const bytes = actual.requests.filter(request => request.operation === GRAPHICS_OPERATIONS.KEY_QUEUE_PUSH)
            .map(request => request.args[0]);
        assert.deepEqual(bytes, [65, 200, ...Array(255).fill(66), 145]);
        record.keyQueue = {output, bytesEnqueued: bytes.length};
        released(await bounded(page.evaluate(() => disposeDisplay()), 'keyboard queue display disposal'), fixture);
    });

    verify(`${target} display pan and zoom match the SDL interpreter`, async (record, t) => {
        const fixture = 'display-transform';
        const sample = async (page, route) => {
            await marker(page, 'BEFORE:');
            await page.waitForFunction(() => {
                const canvas = document.getElementById('canvas');
                return canvas.width === 640 && canvas.height === 512;
            });
            const before = await pixelSnapshot(page, `${target}-${fixture}-${route}-before`, 130, 120);
            await page.mouse.click(120, 120);
            await page.keyboard.press('Space');
            await marker(page, 'AFTER:');
            const after = await pixelSnapshot(page, `${target}-${fixture}-${route}-after`, 130, 120);
            await page.keyboard.press('Space');
            return {before: before.pixel, after: after.pixel, result: await finished(page)};
        };
        const reference = await open(t, fixture, {reference: true});
        const expected = await sample(reference, 'reference');
        const output = Buffer.from(expected.result.stdout).toString('latin1');
        assert.ok(output.endsWith('0:0:32768\r\nBEFORE:\r\n20:10:65536\r\nAFTER:\r\n-80:100\r\n20:20:10:65536\r\n'));
        assert.ok(expected.before[0] > 128 && expected.before[1] === 0, 'sample begins in the red background');
        assert.ok(expected.after[0] === 0 && expected.after[1] > 128, 'zoom and pan move green artwork over the sample');
        await bounded(reference.evaluate(() => disposeDisplay()), 'display transform reference disposal');

        const page = await open(t, fixture);
        const invalid = await page.evaluate(() => {
            const args = new DataView(module.HEAPU8.buffer, module._crisp_sdl_request_buffer(), 8);
            const before = module._crisp_sdl_request_state(), field = args.getInt32(0, true);
            args.setInt32(0, 3, true);
            const badWrite = module._crisp_sdl_request_submit(61, 2, 0);
            args.setInt32(0, -1, true);
            const badRead = module._crisp_sdl_request_submit(60, 1, 1);
            args.setInt32(0, field, true);
            return {before, after: module._crisp_sdl_request_state(), badRead, badWrite};
        });
        assert.equal(invalid.badRead, -1);
        assert.equal(invalid.badWrite, -1);
        assert.equal(invalid.after, invalid.before);
        await page.evaluate(target => run(target), target);
        const actual = await sample(page, 'compiled');
        assert.deepEqual(actual.result.stdout, expected.result.stdout);
        assert.deepEqual(actual.before, expected.before);
        assert.deepEqual(actual.after, expected.after);
        const {DISPLAY_TRANSFORM_GET, DISPLAY_TRANSFORM_SET} = GRAPHICS_OPERATIONS;
        const requests = actual.result.requests.filter(request =>
            request.operation === DISPLAY_TRANSFORM_GET || request.operation === DISPLAY_TRANSFORM_SET);
        assert.deepEqual(requests.map(request => [request.operation, request.args, request.results]), [
            [61, [0, 0], []], [61, [1, 0], []], [61, [2, 32768], []],
            [60, [0], [0]], [60, [1], [0]], [60, [2], [32768]],
            [61, [0, 20], []], [61, [1, 10], []], [61, [2, 65536], []],
            [60, [0], [20]], [60, [1], [10]], [60, [2], [65536]],
            [60, [0], [20]], [60, [1], [10]], [60, [2], [65536]]
        ]);
        record.transform = {output, before: actual.before, after: actual.after, requests};
        record.cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'display transform disposal');
        released(record.cleanup, fixture);
    });

    verify(`${target} display origin shifts mouse coordinates like the SDL interpreter`, async (record, t) => {
        const fixture = 'display-origin';
        const sample = async page => {
            await marker(page, 'BEFORE:');
            await page.waitForFunction(() => {
                const canvas = document.getElementById('canvas');
                return canvas.width === 640 && canvas.height === 512;
            });
            await page.locator('#canvas').evaluate(canvas => Object.assign(canvas.style, {
                width: '640px', height: '512px', maxWidth: 'none', border: 'none',
                padding: '0', margin: '0', display: 'block', position: 'fixed', left: '0', top: '0'}));
            await page.mouse.click(123, 234);
            await page.keyboard.press('Space');
            await marker(page, 'AFTER:');
            await page.keyboard.press('Space');
            return finished(page);
        };
        const reference = await open(t, fixture, {reference: true});
        const expected = await sample(reference);
        const output = Buffer.from(expected.stdout).toString('latin1');
        assert.equal(output, '\x16\x080:0\r\n-8:12\r\nBEFORE:\r\nAFTER:\r\n24:-14\r\n20:12:7\r\n');
        await bounded(reference.evaluate(() => disposeDisplay()), 'display origin reference disposal');

        const page = await open(t, fixture);
        const invalid = await page.evaluate(() => {
            const pointer = module._crisp_sdl_request_buffer();
            const args = new DataView(module.HEAPU8.buffer, pointer, 8);
            const before = module._crisp_sdl_request_state(), axis = args.getInt32(0, true);
            const rejected = [
                module._crisp_sdl_request_submit(55, 0, 1),
                module._crisp_sdl_request_submit(56, 1, 0),
                module._crisp_sdl_request_submit(56, 2, 1)
            ];
            args.setInt32(0, 2, true);
            rejected.push(module._crisp_sdl_request_submit(55, 1, 1));
            args.setInt32(0, -1, true);
            rejected.push(module._crisp_sdl_request_submit(56, 2, 0));
            args.setInt32(0, axis, true);
            return {before, after: module._crisp_sdl_request_state(), rejected};
        });
        assert.deepEqual(invalid.rejected, [-1, -1, -1, -1, -1]);
        assert.equal(invalid.after, invalid.before);
        await page.evaluate(target => run(target), target);
        const actual = await sample(page);
        assert.deepEqual(actual.stdout, expected.stdout);
        const {DISPLAY_ORIGIN_GET, DISPLAY_ORIGIN_SET} = GRAPHICS_OPERATIONS;
        const originRequests = actual.requests.filter(request =>
            request.operation === DISPLAY_ORIGIN_GET || request.operation === DISPLAY_ORIGIN_SET);
        assert.deepEqual(originRequests.map(request => [request.operation, request.args, request.results]), [
            [55, [0], [0]], [55, [1], [0]],
            [56, [0, -8], []], [56, [1, 12], []], [55, [0], [-8]], [55, [1], [12]],
            [56, [0, 0], []], [56, [1, 0], []], [56, [0, 12], []], [56, [1, 7], []],
            [55, [0], [12]], [55, [1], [7]]
        ]);
        record.origin = {output, requests: originRequests};
        record.cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'display origin disposal');
        released(record.cleanup, fixture);
    });

    verify(`${target} OS commands and host values match actual full SDL source`, async (record, t) => {
        // Host operations 40-42 (revision 5). The reference page runs the
        // program as /program.bas, which becomes its @dir$ and @cmd$; the
        // compiled program's host loaded no program. Every other byte,
        // including host errors and *CD output, must be identical.
        const reference = await open(t, 'os-commands', {reference: true});
        const expected = await finished(reference);
        const page = await open(t, 'os-commands');
        await page.evaluate(target => run(target), target);
        const actual = await finished(page);
        record.reference = {exitCode: expected.exitCode, output: expected.stdout};
        record.compiled = actual;
        const lines = bytes => Buffer.from(bytes).toString('latin1').split('\r\n');
        const want = lines(expected.stdout), got = lines(actual.stdout);
        assert.equal(want[4], '/'); assert.equal(want[5], '[/program.bas]');
        assert.match(got[4], /\/$/); assert.match(got[5], /^\[.*\]$/);
        record.hostValues = {reference: want.slice(0, 6), compiled: got.slice(0, 6)};
        assert.deepEqual([...got.slice(0, 4), ...got.slice(6)], [...want.slice(0, 4), ...want.slice(6)]);
        assert.ok(want.includes('/tmp/oscmd') && want.includes('/tmp/oscmd/two') && want.includes('spooled'), want.join('|'));
        const operations = new Set(actual.requests.map(request => request.operation));
        for (const operation of [40, 41]) assert.ok(operations.has(operation), `operation ${operation} used`);
        record.cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'completed display disposal');
        released(record.cleanup, 'completed os-commands');
        await bounded(reference.evaluate(() => disposeDisplay()), 'reference display disposal');

        const probeReference = await open(t, 'sys-missing-probes', {reference: true});
        let expectedProbe;
        try {
            expectedProbe = await finished(probeReference);
        } catch (cause) {
            record.sysMissingProbes = await probeReference.evaluate(() => ({
                output: String.fromCharCode(...byteOutput()), messages: runtimeMessages
            }));
            throw cause;
        }
        const probe = await open(t, 'sys-missing-probes');
        await probe.evaluate(target => run(target), target);
        const actualProbe = await finished(probe);
        const expectedOutput = Buffer.from(expectedProbe.stdout).toString('latin1');
        assert.deepEqual(lines(expectedProbe.stdout), ['0', ...missingSysNames.map(name => name + ':0'),
            '51:No such system call:0', '51:No such system call:0', '']);
        assert.deepEqual(actualProbe.stdout, expectedProbe.stdout);
        assert.deepEqual(actualProbe.requests, []);
        record.sysMissingProbes = {output: expectedOutput, graphicsRequests: actualProbe.requests.length};
        released(await bounded(probe.evaluate(() => disposeDisplay()), 'SYS probe disposal'), 'Missing SYS probes');
        await bounded(probeReference.evaluate(() => disposeDisplay()), 'SYS probe reference disposal');
    });

    verify(`${target} cancellation releases blocked input timing sound and readback requests`, async (record, t) => {
        record.cases = [];
        for (const fixture of ['cancel-get', 'cancel-wait', 'cancel-point', 'cancel-tint', 'cancel-sound']) {
            const page = await open(t, fixture);
            const operation = fixture === 'cancel-point' ? 1 : fixture === 'cancel-tint' ? 2 : 0;
            await page.evaluate(({target, operation}) => run(target, operation), {target, operation});
            if (!operation) {
                await page.waitForFunction(fixture => {
                    const pending = requests.filter(request => !request.results);
                    return pending.some(request => request.operation === (fixture === 'cancel-get' ? 4 : fixture === 'cancel-wait' ? 6 : 7)) &&
                        (fixture !== 'cancel-sound' || requests.filter(request => request.operation === 7).length >= 5);
                }, fixture, {timeout: 10000});
                assert.equal(await page.evaluate(() => session.cancel()), true);
            }
            await page.waitForFunction(() => window.producerFinished, undefined, {timeout: 10000});
            const outcome = await bounded(page.evaluate(async () => ({failure: window.failure,
                submittedCancel: window.submittedCancel, cancelAccepted: window.cancelAccepted,
                requests: window.requests, cleanup: await disposeDisplay()})), 'cancelled display disposal');
            assert.equal(outcome.failure.code, 'cancelled');
            if (operation) {
                assert.deepEqual(outcome.submittedCancel, {operation, state: 1});
                assert.equal(outcome.cancelAccepted, true);
            }
            released(outcome.cleanup, fixture);
            record.cases.push({fixture, ...outcome});
        }
    });

    verify(`${target} physical Escape stops pending input and timing requests`, async (record, t) => {
        record.cases = [];
        for (const [fixture, operation] of [['cancel-get', 4], ['escape-inkey', 3], ['cancel-wait', 6]]) {
            const reference = await open(t, fixture, {reference: true});
            await marker(reference, 'waiting');
            await reference.keyboard.press('Escape');
            await reference.waitForFunction(() => window.result || window.failure, undefined, {timeout: 5000});
            const source = await reference.evaluate(() => ({result: window.result, failure: window.failure}));
            assert.equal(source.failure, undefined);
            assert.equal(source.result.exitCode, 17);
            assert.equal(Buffer.from(source.result.stdout).toString('latin1'), 'waiting\r\nEscape at line 2\r\n');
            await bounded(reference.evaluate(() => disposeDisplay()), 'Escape reference disposal');

            const page = await open(t, fixture);
            await page.evaluate(target => run(target), target);
            await page.waitForFunction(operation => requests.some(request => request.operation === operation &&
                !request.results && !request.failure), operation, {timeout: 5000});
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => window.producerFinished, undefined, {timeout: 5000});
            const outcome = await page.evaluate(() => ({result: window.result, failure: window.failure,
                requests: window.requests, state: stream.state, displayed: byteOutput()}));
            assert.equal(outcome.result, undefined, 'Escape must not produce a successful result');
            assert.equal(outcome.failure?.code, 'graphics-callback');
            assert.match(outcome.failure.message, /Escape/);
            assert.deepEqual(outcome.failure.stdout, [...Buffer.from('waiting')]);
            assert.equal(outcome.state, 'failed');
            assert.equal(outcome.requests.at(-1).operation, operation);
            assert.equal(outcome.requests.at(-1).results, undefined);
            assert.equal(outcome.requests.at(-1).failure?.code, 'escape');
            assert.match(outcome.requests.at(-1).failure.message, /Escape/);
            const cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'Escape compiled disposal');
            released(cleanup, fixture + ' Escape');
            record.cases.push({fixture, reference: source.result, ...outcome, cleanup});
        }
    });
    verify(`${target} *KEY definitions expand through the original key reader`, async (record, t) => {
        // F2 is key 2. The definition expands to "ab" and CR; after *KEY 2
        // clears it, F2 returns its own key code again.
        record.cases = [];
        const fixture = 'function-key';
        const reference = await open(t, fixture, {reference: true});
        for (const text of ['waiting', 'plain']) {
            await marker(reference, text);
            await reference.waitForTimeout(300);
            await reference.keyboard.press('F2');
        }
        const expected = await finished(reference);
        const page = await open(t, fixture);
        await page.evaluate(target => run(target), target);
        const pendingGets = count => page.waitForFunction(count => requests.filter(request => request.operation === 4).length === count &&
            !requests.at(-1).results && !requests.at(-1).failure, count, {timeout: 5000});
        await pendingGets(1); await page.keyboard.press('F2');
        await pendingGets(4); await page.keyboard.press('F2');
        const actual = await finished(page);
        assert.deepEqual(actual.stdout, expected.stdout, 'complete binary output matches independent source');
        const text = Buffer.from(actual.stdout).toString('latin1');
        assert.match(text, /^waiting97:98:13:0:0\r\nplain\d+\r\n$/);
        assert.deepEqual(actual.requests.map(request => request.operation), [20, 4, 72, 4, 4, 72, 20, 4]);
        assert.deepEqual(actual.requests[0].args, [2, 97, 98, 13]);
        assert.deepEqual(actual.requests[6].args, [2]);
        assert.deepEqual(actual.requests.filter(request => request.operation === 72).map(request => request.args), [[207], [207]]);
        const cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'function-key compiled disposal');
        released(cleanup, fixture);
        await bounded(reference.evaluate(() => disposeDisplay()), 'function-key reference disposal');
        record.cases.push({fixture, reference: expected, compiled: actual, cleanup});
    });

    verify(`${target} ON ERROR traps Escape during GET and INKEY as error 17`, async (record, t) => {
        // Revision 4: with a handler active the host reports Escape (status
        // 17) and the program raises it; the reference handler runs the same.
        record.cases = [];
        const fixture = 'escape-trapped', expected = 'firstE17:Escape\r\nsecondE17:Escape\r\n';
        const reference = await open(t, fixture, {reference: true});
        for (const text of ['first', 'second']) {
            await marker(reference, text);
            await reference.waitForTimeout(300);
            await reference.keyboard.press('Escape');
        }
        const source = await finished(reference);
        assert.equal(Buffer.from(source.stdout).toString('latin1'), expected);
        await bounded(reference.evaluate(() => disposeDisplay()), 'trapped-Escape reference disposal');

        const page = await open(t, fixture);
        await page.evaluate(target => run(target), target);
        const pending = operation => page.waitForFunction(operation => requests.some(request =>
            request.operation === operation && !request.results && !request.failure), operation, {timeout: 5000});
        await pending(4); await page.keyboard.press('Escape');
        await pending(3); await page.keyboard.press('Escape');
        const actual = await finished(page);
        assert.deepEqual(actual.stdout, source.stdout, 'complete binary output matches independent source');
        assert.deepEqual(actual.requests.map(request => [request.operation, request.args, request.results]),
            [[21, [1], []], [4, [], {status: 17}], [3, [60000], {status: 17}]]);
        const cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'trapped-Escape compiled disposal');
        released(cleanup, fixture);
        record.cases.push({fixture, reference: source, compiled: actual, cleanup});
    });

    verify(`${target} ON TIME, MOUSE, CLOSE, MOVE and SYS handlers match the reference SDL interpreter`, async (record, t) => {
        // Revision 5. The timer and mouse clicks are real. The browser cannot
        // produce SDL_QUIT, window or gesture events, so both runs receive
        // them through the pack's crisp_sdl_test_push_event hook, which posts
        // them into the unchanged upstream SDL event loop.
        record.cases = [];
        const push = (page, ...args) => page.evaluate(args => module._crisp_sdl_test_push_event(...args), args);
        const inject = {
            'event-time': async () => {},
            'event-timer-progress': async () => {},
            'event-mouse': async page => {
                await marker(page, 'CLICK:');
                await page.waitForFunction(() => {
                    const canvas = document.getElementById('canvas');
                    return canvas.width === 640 && canvas.height === 512;
                });
                await page.locator('#canvas').evaluate(canvas => Object.assign(canvas.style, {
                    width: `${canvas.width}px`, height: `${canvas.height}px`, maxWidth: 'none', border: 'none',
                    padding: '0', margin: '0', display: 'block', position: 'fixed', left: '0', top: '0'}));
                await page.waitForTimeout(200);
                await page.mouse.click(123, 234, {button: 'left'});
                await page.waitForTimeout(200);
                await page.mouse.click(300, 100, {button: 'right'});
            },
            'event-close': async page => {
                await marker(page, 'ready'); await page.waitForTimeout(200);
                assert.equal(await push(page, 1, 0, 0, 0), 1); assert.equal(await push(page, 1, 0, 0, 0), 1);
            },
            'event-move': async page => {
                await marker(page, 'ready'); await page.waitForTimeout(200);
                // SDL_WINDOWEVENT_RESIZED (5) 300x200, then MOVED (4) to 10,20.
                assert.equal(await push(page, 2, 5, 300, 200), 1); assert.equal(await push(page, 2, 4, 10, 20), 1);
            },
            'event-sys': async page => {
                await marker(page, 'ready'); await page.waitForTimeout(200);
                assert.equal(await push(page, 3, 6554, 32768, 16384), 1);
            }
        };
        for (const fixture of Object.keys(inject)) {
            const reference = await open(t, fixture, {reference: true});
            await inject[fixture](reference);
            const source = await finished(reference);
            await bounded(reference.evaluate(() => disposeDisplay()), fixture + ' reference disposal');
            await reference.context().close();
            const page = await open(t, fixture);
            await page.evaluate(target => run(target), target);
            await inject[fixture](page);
            const actual = await finished(page);
            const referenceOutput = Buffer.from(source.stdout).toString('latin1');
            if (fixture === 'event-timer-progress') {
                // BBCSDL re-enters timer handlers when a pixel read lasts
                // across a tick. The compiled scheduler caps timer depth.
                assert.match(referenceOutput, /^1:0:[1-9]\d*\r\n2:0:[1-9]\d*\r\n3:0:[1-9]\d*\r\n$/);
                assert.equal(Buffer.from(actual.stdout).toString('latin1'), '1:0:1\r\n2:0:1\r\n3:0:1\r\n');
            } else assert.deepEqual(actual.stdout, source.stdout, `${fixture}: complete binary output matches the reference`);
            const {EVENT_POLL, EVENT_TRAP, POINT} = GRAPHICS_OPERATIONS;
            const polls = actual.requests.filter(request => request.operation === EVENT_POLL);
            const traps = actual.requests.filter(request => request.operation === EVENT_TRAP);
            const delivered = polls.filter(request => request.results?.[0]);
            assert.ok(traps.some(request => request.args[1] === 1), fixture);
            assert.ok(delivered.length >= 1, fixture + ' delivered an event through operation 24');
            const observation = {fixture, reference: referenceOutput, trapRequests: traps.map(request => request.args),
                delivered: delivered.map(request => request.results), polls: polls.length};
            if (fixture === 'event-timer-progress') {
                const reads = actual.requests.filter(request => request.operation === POINT).length;
                assert.ok(reads >= 6 && reads % 2 === 0 && reads <= 2 * delivered.length,
                    `${reads} reads across ${delivered.length} delivered timer events`);
                const lastPoll = polls.at(-1), elapsedMs = lastPoll.startedAt + lastPoll.elapsedMs - traps[0].startedAt;
                const emptyPolls = polls.length - delivered.length;
                const emptyPollLimit = Math.ceil(elapsedMs / 10) + delivered.length + traps.length + 2;
                assert.ok(emptyPolls <= emptyPollLimit, `${emptyPolls} empty polls in ${elapsedMs} ms`);
                Object.assign(observation, {reads, emptyPolls, emptyPollLimit, elapsedMs});
            }
            const cleanup = await bounded(page.evaluate(() => disposeDisplay()), fixture + ' compiled disposal');
            released(cleanup, fixture);
            await page.context().close();
            record.cases.push(observation);
        }
    });

    verify(`${target} *ESC OFF queues Escape as 27 and *ESC ON restores interruption`, async (record, t) => {
        // Escape is pressed only while the program waits for a key, so both
        // GET and INKEY observe the host's ESCDIS state, not a race.
        record.cases = [];
        const fixture = 'escape-disabled', expected = 'waiting27\r\n27\r\narmed';
        const reference = await open(t, fixture, {reference: true});
        for (const text of ['waiting', 'waiting27', 'armed']) {
            await marker(reference, text);
            // The interpreter checks Escape between statements; let it enter
            // the GET/INKEY wait so the error names the waiting line.
            await reference.waitForTimeout(300);
            await reference.keyboard.press('Escape');
        }
        await reference.waitForFunction(() => window.result || window.failure, undefined, {timeout: 5000});
        const source = await reference.evaluate(() => ({result: window.result, failure: window.failure}));
        assert.equal(source.failure, undefined);
        assert.equal(source.result.exitCode, 17);
        assert.equal(Buffer.from(source.result.stdout).toString('latin1'), expected + '\r\nEscape at line 9\r\n');
        await bounded(reference.evaluate(() => disposeDisplay()), 'disabled-Escape reference disposal');

        const page = await open(t, fixture);
        await page.evaluate(target => run(target), target);
        const pending = operation => page.waitForFunction(operation => requests.some(request =>
            request.operation === operation && !request.results && !request.failure), operation, {timeout: 5000});
        await pending(4); await page.keyboard.press('Escape');
        await pending(3); await page.keyboard.press('Escape');
        await page.waitForFunction(() => requests.filter(request => request.operation === 4).length === 2 &&
            !requests.at(-1).results && !requests.at(-1).failure, undefined, {timeout: 5000});
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => window.producerFinished, undefined, {timeout: 5000});
        const outcome = await page.evaluate(() => ({result: window.result, failure: window.failure,
            requests: window.requests, state: stream.state}));
        assert.equal(outcome.result, undefined, 're-enabled Escape must not produce a successful result');
        assert.deepEqual(outcome.failure.stdout, [...Buffer.from(expected, 'latin1')]);
        assert.deepEqual(outcome.requests.map(request => [request.operation, request.args, request.results]),
            [[17, [1], []], [4, [], [27]], [3, [60000], [27]], [17, [0], []], [4, [], undefined]]);
        assert.equal(outcome.requests.at(-1).failure?.code, 'escape');
        const cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'disabled-Escape compiled disposal');
        released(cleanup, fixture);
        record.cases.push({fixture, reference: source.result, ...outcome, cleanup});
    });
}

assert.ok(records.length, `No SDL interaction cases match ${JSON.stringify(focus)}`);
