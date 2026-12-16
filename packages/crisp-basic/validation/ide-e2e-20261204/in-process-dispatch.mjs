// SPDX-License-Identifier: BSD-3-Clause
import {nativeSDLGraphicsSource} from '../../src/native-sdl-graphics.mjs';

export function inProcessLibraryName(platform = process.platform) {
    if (platform === 'win32') return 'editor.dll';
    if (platform === 'linux') return 'editor.so';
    return 'editor.dylib';
}

/**
 * Keep the pinned renderer's operation handlers, including its BASIC
 * error handling, timer traps and CHAIN semantics. Replace only the
 * file transport for this trusted, local IDE experiment.
 */
export function inProcessDispatchSource(platform = process.platform) {
    const windows = platform === 'win32';
    const linux = platform === 'linux';
    let source = nativeSDLGraphicsSource();
    function replace(from, to) {
        if (source.split(from).length !== 2)
            throw new Error('In-process renderer transport no longer matches: ' + from);
        source = source.replace(from, to);
    }

    replace('ON ERROR IF ERR=17', 'syncPending%=FALSE\nPROCbridge\nON ERROR IF ERR=17');
    replace('f%=OPENIN("request.bin")\nIF f%=0 THEN\nPROCidle', `SYS bridgewait%% TO reqpos%%
IF reqpos%%=0 THEN
REM No request arrived during the bounded wait`);
    replace('m%=FNword(f%)', `IF reqpos%%<0 THEN QUIT -reqpos%%-1
f%=TRUE:reqend%%=reqpos%%+20+reqpos%%!12
m%=FNword(f%)`);
    replace('m%<>&31474243', 'm%<>&32474243');
    replace('IF n%<0 OR n%>65536 OR EXT#f%<>16+n%', 'vdun%=FNword(f%)\nIF n%<0 OR n%>65536 OR vdun%<0 OR vdun%>65536');
    replace('IF op%=0 THEN\nphase%=4\nWHILE PTR#f%<EXT#f%:VDU BGET#f%:ENDWHILE\nELSE', 'IF op%<>0 THEN');
    replace('CLOSE#f%:f%=0\nphase%=3', `f%=0
IF vdun% THEN
phase%=4
SYS bridgevdu%%
syncPending%=TRUE
ENDIF
phase%=3`);
    replace('IF phase%=4 THEN\nIF f%<>0 THEN\nWHILE PTR#f%<EXT#f%:VDU BGET#f%:ENDWHILE\nCLOSE#f%:f%=0\nENDIF\nrc%=0:phase%=2\nENDIF', `IF phase%=4 THEN
SYS bridgevdu%%
syncPending%=TRUE
IF op%>0 THEN phase%=5 ELSE rc%=0:phase%=2
ENDIF`);
    replace('IF PTR#f%<>EXT#f%', 'IF reqpos%%<>reqend%%');
    replace('SYS "getcsr",0,0\nCASE op% OF', 'PROCsync\nCASE op% OF');
    replace('text$=STRING$(n%,CHR$0)\nIF n%>0 THEN\nFOR i%=1 TO n%\nMID$(text$,i%,1)=CHR$(BGET#f%)\nNEXT\nENDIF',
        'text$=STRING$(n%,CHR$0)\nIF n% THEN SYS bridgemem%%,PTR(text$),reqpos%%,n%');
    replace('WHEN 40:PROCoscli(text$):rc%=1', 'WHEN 40:PROCoscli(text$):syncPending%=TRUE:rc%=1');
    if (linux) replace('\nOSCLI c$\nIF osdir$', '\nIF NOT FNpreviewRun(c$) THEN OSCLI c$\nIF osdir$');
    else if (!windows) replace('oserr$="":r%(0)=0\nIF osdir$', `oserr$="":r%(0)=0
LOCAL previewRunner$, previewPrefix$, previewAccess%
previewRunner$=@lib$+"../bbcsdl"
previewPrefix$="RUN "+CHR$34+previewRunner$+CHR$34+" "
IF LEFT$(c$,LEN(previewPrefix$))=previewPrefix$ THEN
SYS "access",previewRunner$,1 TO previewAccess%
IF previewAccess% THEN r%(0)=254:oserr$="Cannot run the SDLIDE child interpreter":ENDPROC
ENDIF
IF osdir$`);
    replace('WHEN 41:PROChosttext(a%(0),a%(1)):rc%=3',
        'WHEN 41:PROChosttext(a%(0),a%(1)):rc%=3\nWHEN 54:PROChosttext(a%(0),a%(1)):rc%=16');
    replace('r%(0)=LEN(t$):r%(1)=0:r%(2)=0\nFOR j%=0 TO 7', `r%(0)=LEN(t$):r%(1)=0:r%(2)=0
IF op%=54 THEN
SYS bridgezero%%,^r%(1),0,60
c%=LEN(t$)-o%
IF c%>60 THEN c%=60
IF c%>0 AND o%>=0 THEN SYS bridgemem%%,^r%(1),PTR(t$)+o%,c%
ENDPROC
ENDIF
FOR j%=0 TO 7`);
    replace('WHEN 22:PROCsys:rc%=2', 'WHEN 22:PROCsys:syncPending%=TRUE:rc%=2');
    replace('FOR j%=0 TO 15:r%(j%)=0:NEXT\nIF n%<1 OR n%>64 THEN ERROR 254,"Invalid memory read"\nFOR j%=0 TO n%-1\nr%(j% DIV 4)=r%(j% DIV 4) OR (?(m%%+j%) << (8*(j% MOD 4)))\nNEXT',
        'IF n%<1 OR n%>64 THEN ERROR 254,"Invalid memory read"\nSYS bridgezero%%,^r%(0),0,64\nSYS bridgemem%%,^r%(0),m%%,n%');
    replace('FOR j%=9 TO LEN(t$):?(m%%+j%-9)=ASC(MID$(t$,j%,1)):NEXT',
        'SYS bridgemem%%,m%%,PTR(t$)+8,LEN(t$)-8');
    source = source.replaceAll('CLOSE#f%:f%=0', 'f%=0').replaceAll('BGET#f%', 'FNbyte(f%)');
    replace('CLOSE#0\nPROCrespond', 'PRINT message$\nPROCrespond');

    if (windows) {
        replace('SYS "chdir",d$ TO e%', 'SYS "_chdir",d$ TO e%');
        replace('SYS "getcwd",cwd%%,4096', 'SYS "_getcwd",cwd%%,4096 TO cwdResult%%\nIF cwdResult%%=0 THEN ERROR 254,"Cannot resolve the Windows working directory"');
    }
    const library = inProcessLibraryName(platform);
    const load = windows ? 'SYS "SDL_LoadObject",bridge$ TO bridge%%' : 'SYS "dlopen",bridge$,2 TO bridge%%';
    const symbol = windows ? 'SDL_LoadFunction' : 'dlsym';
    const startWorker = windows ? `bridgeout%%=SYS("oswrch")
IF bridgeout%%=0 THEN ERROR 254,"Missing host VDU callback"
SYS bridgestart%%,@dir$,bridgeout%% TO bridgeerror%` : 'SYS bridgestart%%,@dir$ TO bridgeerror%';
    const loadRunner = linux ? `
SYS "dlsym",bridge%%,"crispbasic_sdl_run_document" TO bridgerun%%
IF bridgerun%%=0 THEN ERROR 254,"Missing compiled IDE child launcher"` : '';
    const runDocument = linux ? `DEF FNpreviewRun(c$)
LOCAL runner$, prefix$, argument$, closing%, status%
runner$=@lib$+"../bbcsdl"
prefix$="RUN "+CHR$34+runner$+CHR$34+" "
IF LEFT$(c$,LEN(prefix$))<>prefix$ THEN =FALSE
argument$=MID$(c$,LEN(prefix$)+1)
IF ASC(argument$)=34 THEN
closing%=INSTR(argument$,CHR$34,2)
IF closing%>2 IF MID$(argument$,closing%+1)=" ;" THEN
SYS bridgerun%%,runner$,MID$(argument$,2,closing%-2) TO status%
IF status% THEN ERROR 254,"Cannot run the SDLIDE child interpreter"
=TRUE
ENDIF
ENDIF
SYS "access",runner$,1 TO status%
IF status% THEN ERROR 254,"Cannot run the SDLIDE child interpreter"
=FALSE
` : '';

    const start = source.indexOf('DEF FNword(f%)');
    const end = source.indexOf('REM Revision 4:', start);
    if (start < 0 || end <= start) throw new Error('Cannot locate the file transport helpers');
    return source.slice(0, start) + `DEF FNbyte(f%)
LOCAL v%
IF reqpos%%>=reqend%% THEN ERROR 254,"Short graphics request"
v%=?reqpos%%:reqpos%%+=1
=v%
DEF FNword(f%)
LOCAL v%
IF reqend%%-reqpos%%<4 THEN ERROR 254,"Short graphics request"
v%=reqpos%%!0:reqpos%%+=4
=v%
DEF PROCsync
REM WIDTH synchronises itself. Host text and directory operations use
REM interpreter state. Reading successive VDU fields only needs a barrier
REM after output, OSCLI or SYS has queued display work.
IF op%=16 OR op%=41 OR op%=42 OR op%=54 THEN ENDPROC
IF (op%=51 OR op%=52) AND NOT syncPending% THEN ENDPROC
SYS "getcsr",0,0
syncPending%=FALSE
ENDPROC
DEF PROCrespond(sequence%,code%,count%,message$)
IF sequence% THEN SYS bridgereply%%,code%,count%,^r%(0),PTR(message$),LEN(message$)
ENDPROC
${runDocument}DEF PROCbridge
bridge$=@dir$+"${library}"
SYS "${windows ? 'SDL_getenv' : 'getenv'}","CRISPBASIC_IN_PROCESS_LIBRARY" TO bridgepath%%
IF bridgepath%%<>0 THEN bridge$=$$bridgepath%%
${load}
IF bridge%%=0 THEN ERROR 254,"Cannot load the compiled IDE library"
SYS "${symbol}",bridge%%,"crispbasic_sdl_start" TO bridgestart%%
SYS "${symbol}",bridge%%,"crispbasic_sdl_wait" TO bridgewait%%
SYS "${symbol}",bridge%%,"crispbasic_sdl_reply" TO bridgereply%%
SYS "${symbol}",bridge%%,"crispbasic_sdl_flush" TO bridgevdu%%
bridgemem%%=SYS("SDL_memcpy")
bridgezero%%=SYS("SDL_memset")
IF bridgestart%%=0 OR bridgewait%%=0 OR bridgereply%%=0 OR bridgevdu%%=0 OR bridgemem%%=0 OR bridgezero%%=0 THEN ERROR 254,"Incomplete compiled IDE library"${loadRunner}
${startWorker}
IF bridgeerror% THEN ERROR 254,"Cannot start the compiled IDE worker"
ENDPROC
` + source.slice(end);
}
