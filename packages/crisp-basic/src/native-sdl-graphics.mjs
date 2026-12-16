// SPDX-License-Identifier: BSD-3-Clause
// Original renderer glue. User programs remain independently compiled code.
import {spawn, execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {watch} from 'node:fs';
import {mkdtemp, mkdir, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {bundleSDL} from './bundle-sdl.mjs';
import {hostSDLTarget, sdlNativeTarget} from '../scripts/sdl-native-targets.mjs';
import {graphicsArguments, graphicsOperation, graphicsOperationRevision, graphicsValues, NATIVE_GRAPHICS_ABI_REVISION,
    DEFAULT_GRAPHICS_REQUESTS, MAX_GRAPHICS_REQUESTS} from './graphics-protocol.mjs';
import {decodeSysRequest, sysCallRefusal, sysPointerParam, sysProvider, SYS_CALL, SYS_RESOLVE} from './compiler/sys-call.mjs';
import {createRendererMemoryPolicy} from './renderer-memory.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const execFileAsync = promisify(execFile);
const MAGIC = 0x31474243;
const CHUNK_BYTES = 65536;
const optionNames = new Set(['runtimePack', 'target', 'env', 'signal', 'startupTimeoutMs', 'requestTimeoutMs',
    'maxOutputBytes', 'maxRequests', 'maxQueuedBytes']);
const digest = value => createHash('sha256').update(value).digest('hex');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

export class NativeSDLGraphicsError extends Error {
    constructor(code, message) { super(message); this.name = 'NativeSDLGraphicsError'; this.code = code; }
}
const error = (code, message) => new NativeSDLGraphicsError(code, message);

/** Fixed dispatcher for a private mailbox in the caller's working directory.
 * Only one request is outstanding. Publish completed packets by sequence.
 * Windows SDL denies deletion of open inputs and opens outputs exclusively,
 * so it uses fresh filenames and atomically publishes replies after close.
 */
export function nativeSDLGraphicsSource({
    eventNotification = false, windows = false, sequencedFiles = windows, wideHostText = false
} = {}) {
    return `DIM a%(13),r%(15),evh%(5),evq%(31,3),si%%(15),ss$(15),sk%(15),cs%(26),cl%(5),cb$(5),cwd%% 4095
seq%=0:op%=0:esc%=0:pend%=0:phase%=0:f%=0:rc%=0:started%=0:evr%=0:evw%=0:evp%%=0:lr%=TIME
osdir$="":oserr$="":cz%=0:home$=FNcwd
${sequencedFiles ? 'published%=FALSE:publishing%=-1:stagingReply%=FALSE\n' : ''}ON ERROR IF ERR=17 AND esc%<>0 THEN PROCescaped ELSE PROCfailed:QUIT 70
IF started%=0 THEN
${eventNotification ? 'PROCeventmap\n' : ''}PROCrespond(0,0,0,""):started%=1
ENDIF
REPEAT
f%=OPENIN(${sequencedFiles ? '"request-"+STR$(seq%+1)+".bin"' : '"request.bin"'})
IF f%=0 THEN
PROCidle
ELSE
m%=FNword(f%)
s%=FNword(f%)
IF m%<>&31474243 THEN ERROR 254,"Invalid graphics request magic"
IF s%<>seq%+1 THEN
CLOSE#f%:f%=0
PROCidle
ELSE
op%=-2:phase%=1:seq%=s%:lr%=TIME
op%=FNword(f%)
n%=FNword(f%)
IF n%<0 OR n%>65536 OR EXT#f%<>16+n% THEN ERROR 254,"Invalid graphics request size"
rc%=0
IF op%=0 THEN
phase%=4
WHILE PTR#f%<EXT#f%:VDU BGET#f%:ENDWHILE
ELSE
IF op%=22 THEN
PROCsysread(f%,n%)
ELSE
IF op%=16 OR op%=20 OR op%=40 OR op%=42 OR op%=52 OR op%=80 THEN
text$=STRING$(n%,CHR$0)
IF n%>0 THEN
FOR i%=1 TO n%
MID$(text$,i%,1)=CHR$(BGET#f%)
NEXT
ENDIF
ELSE
IF n%>56 OR (n% AND 3)<>0 THEN ERROR 254,"Invalid graphics integer payload"
IF n%>0 THEN
FOR i%=0 TO n%DIV4-1
a%(i%)=FNword(f%)
NEXT
ENDIF
ENDIF
ENDIF
ENDIF
CLOSE#f%:f%=0
phase%=3
IF pend%<>0 AND esc%<>0 AND op%>0 AND op%<>23 AND NOT(op%=21 AND a%(0)=0) THEN
pend%=0:phase%=5
PROCeventflag
PROCrespond(seq%,-17,0,"")
phase%=0
ELSE
IF op%>0 AND op%<>1 AND op%<>2 AND op%<>5 AND op%<>12 AND op%<>13 AND op%<>14 AND op%<>15 AND op%<>22 AND op%<>23 AND op%<>24 THEN SYS "getcsr",0,0
CASE op% OF
WHEN -1,0
WHEN 1:r%(0)=POINT(a%(0),a%(1)):rc%=1
WHEN 2:r%(0)=TINT(a%(0),a%(1)):rc%=1
WHEN 3:r%(0)=INKEY(a%(0)):rc%=1
WHEN 4:r%(0)=GET:rc%=1
WHEN 5:MOUSE r%(0),r%(1),r%(2):rc%=3
WHEN 6
IF a%(0)<0 THEN
WAIT
ELSE
WAIT a%(0)
ENDIF
WHEN 7:SOUND a%(0),a%(1),a%(2),a%(3)
WHEN 8:ENVELOPE a%(0),a%(1),a%(2),a%(3),a%(4),a%(5),a%(6),a%(7),a%(8),a%(9),a%(10),a%(11),a%(12),a%(13)
WHEN 9:SOUND OFF
WHEN 10:MOUSE ON a%(0)
WHEN 11:MOUSE OFF
WHEN 12:MOUSE TO a%(0),a%(1)
WHEN 13:r%(0)=POS:rc%=1
WHEN 14:r%(0)=VPOS:rc%=1
WHEN 15:r%(0)=GET(a%(0),a%(1)):rc%=1
WHEN 16:r%(0)=WIDTH(text$):rc%=1
WHEN 17
IF a%(0) THEN
*ESC OFF
ELSE
*ESC ON
ENDIF
WHEN 18:OSCLI "SYS "+STR$(a%(0))
WHEN 19:r%(0)=@flags%:rc%=1
WHEN 20
IF LEN(text$)<1 THEN ERROR 254,"Invalid graphics key payload"
OSCLI "KEY "+STR$(ASC(text$))+" "+FNkeytext(MID$(text$,2))
WHEN 21
IF a%(0)=0 AND pend%<>0 THEN
pend%=0:esc%=0
PROCeventflag
ERROR 17,"Escape"
ENDIF
esc%=a%(0)<>0
WHEN 22:PROCsys:rc%=2
WHEN 40:PROCoscli(text$):rc%=1
WHEN 41:PROChosttext(a%(0),a%(1)):rc%=3
${wideHostText ? `WHEN 54:
IF a%(0)<0 OR a%(0)>7 OR a%(1)<0 THEN ERROR 254,"Invalid wide host text request"
PROChosttext(a%(0),a%(1)):rc%=16
` : ''}WHEN 42:r%(0)=FNenter(text$):IF r%(0)=0 THEN osdir$=text$:r%(0)=FNenter(home$)
rc%=1
WHEN 23:PROCtrap(a%(0),a%(1))
WHEN 24
IF evr%<>evw% THEN
r%(0)=evq%(evr%,0):r%(1)=evq%(evr%,1):r%(2)=evq%(evr%,2):r%(3)=evq%(evr%,3)
evr%=(evr%+1) MOD 32
PROCeventflag
ELSE
r%(0)=0:r%(1)=0:r%(2)=0:r%(3)=0
ENDIF
rc%=4
WHEN 50:PROCsplit(@vdu%,0):PROCsplit(@hpal%,2):rc%=4
WHEN 51:PROCmemread(FNjoin(a%(0),a%(1)),a%(2)):rc%=16
WHEN 52:PROCmemwrite(text$)
WHEN 53:r%(0)=FNmemstring(FNjoin(a%(0),a%(1)),a%(2),a%(3)):rc%=1
WHEN 80:PROCchain(text$):rc%=1
OTHERWISE:ERROR 254,"Unknown graphics operation"
ENDCASE
phase%=2
PROCrespond(seq%,0,rc%,"")
phase%=0
ENDIF
ENDIF
ENDIF
UNTIL op%=-1
QUIT
REM Poll for the next request. Within two centiseconds of the last request
REM the poll does not yield: a WAIT makes the next POINT wait for a frame
REM (3 ms instead of 0.1 ms in the pinned host). Then, within half a second,
REM WAIT 0 (one SDL_Delay(1)) keeps a round trip near a millisecond, so a
REM program's ON TIME handlers are not outrun by the timer they serve; an
REM idle renderer falls back to WAIT 1.
DEF PROCidle
IF TIME-lr%<2 THEN ENDPROC
IF TIME-lr%<50 THEN WAIT 0 ELSE WAIT 1
ENDPROC
REM Revision 5: SYS. The provider has checked the call against its table.
REM Strings become NUL-terminated copies passed by address; unused integer
REM slots are 0, as no admitted function reads them.
DEF PROCsysread(f%,n%)
LOCAL j%,k%,t%,l%
IF n%<1 THEN ERROR 254,"Invalid SYS request"
sys%=BGET#f%
IF sys%=1 THEN
IF n%<2 OR n%>256 THEN ERROR 254,"Invalid SYS name"
sn$=""
FOR j%=2 TO n%:sn$+=CHR$(BGET#f%):NEXT
ENDIF
IF sys%=3 THEN
IF n%<>2 THEN ERROR 254,"Invalid SYS variable"
sv%=BGET#f%
IF sv%<1 OR sv%>9 THEN ERROR 254,"Invalid SYS variable"
ENDIF
IF sys%=2 THEN
IF n%<10 THEN ERROR 254,"Invalid SYS call"
sf%%=FNword64(f%)
sc%=BGET#f%
IF sc%>16 THEN ERROR 254,"Invalid SYS argument count"
FOR j%=0 TO 15:si%%(j%)=0:ss$(j%)="":sk%(j%)=0:NEXT
REM A BASIC FOR loop runs at least once: guard empty ranges.
IF sc%>0 THEN
FOR j%=0 TO sc%-1
t%=BGET#f%
IF t%=1 THEN
si%%(j%)=FNword64(f%)
ELSE
IF t%<>3 THEN ERROR 254,"Invalid SYS argument kind"
l%=FNword(f%)
IF l%<0 OR l%>65534 THEN ERROR 254,"Invalid SYS string"
ss$(j%)=STRING$(l%+1,CHR$0)
IF l%>0 THEN
FOR k%=1 TO l%:MID$(ss$(j%),k%,1)=CHR$(BGET#f%):NEXT
ENDIF
sk%(j%)=1
ENDIF
NEXT
ENDIF
ENDIF
IF sys%=4 THEN
IF n%<>6 THEN ERROR 254,"Invalid SYS variable assignment"
sv%=BGET#f%:IF sv%<4 OR sv%>9 THEN ERROR 254,"Invalid SYS variable assignment"
sw%=FNword(f%)
ENDIF
IF sys%<1 OR sys%>4 THEN ERROR 254,"Invalid SYS sub-operation"
IF PTR#f%<>EXT#f% THEN ERROR 254,"Invalid SYS payload length"
ENDPROC
DEF PROCsys
LOCAL j%
IF sys%=1 THEN sr%%=SYS(sn$)
IF sys%=3 THEN
CASE sv% OF
WHEN 1:sr%%=@hwnd%
WHEN 2:sr%%=@memhdc%
WHEN 3:sr%%=@hpal%
WHEN 4:sr%%=@hwo%
WHEN 5:sr%%=@ox%
WHEN 6:sr%%=@oy%
WHEN 7:sr%%=@zoom%
WHEN 8:sr%%=@panx%
WHEN 9:sr%%=@pany%
ENDCASE
ENDIF
IF sys%=4 THEN
CASE sv% OF
WHEN 4:@hwo%=sw%
WHEN 5:@ox%=sw%
WHEN 6:@oy%=sw%
WHEN 7:@zoom%=sw%
WHEN 8:@panx%=sw%
WHEN 9:@pany%=sw%
ENDCASE
sr%%=0
ENDIF
IF sys%=2 THEN
FOR j%=0 TO 15
IF sk%(j%) THEN si%%(j%)=PTR(ss$(j%))
NEXT
PROCsyscall
ENDIF
r%(1)=sr%% >> 32
su%%=sr%%-r%(1)*4294967296:IF su%%>=2147483648 THEN su%%-=4294967296
r%(0)=su%%
ENDPROC
REM A call runs in the program's directory, as the reference's SYS runs in
REM the interpreter's: SYS "system" resolves names there.
DEF PROCsyscall
LOCAL e%
IF osdir$<>"" THEN IF FNenter(osdir$) THEN ERROR 254,"Cannot enter the program directory"
ON ERROR LOCAL RESTORE ERROR:e%=FNenter(home$):ERROR ERR,REPORT$
SYS sf%%,si%%(0),si%%(1),si%%(2),si%%(3),si%%(4),si%%(5),si%%(6),si%%(7),si%%(8),si%%(9),si%%(10),si%%(11),si%%(12),si%%(13),si%%(14),si%%(15) TO sr%%
IF osdir$<>"" THEN e%=FNenter(home$)
ENDPROC
REM Without *HEX 64, << keeps only 32 bits: combine and split by arithmetic.
DEF FNword64(f%)
LOCAL l%,h%,u%%
l%=FNword(f%):h%=FNword(f%)
u%%=l%:IF u%%<0 THEN u%%+=4294967296
=h%*4294967296+u%%
REM Revision 5 events. This interpreter's own SDL thread queues events
REM for its traps; each trap's handler copies one event, stamped with the
REM compiled handler id, into a 32-slot ring like putevt's. Before a trap
REM changes, statement boundaries drain events queued under the old id.
DEF PROCtrap(k%,h%)
LOCAL i%
IF k%<1 OR k%>5 THEN ERROR 254,"Invalid event trap"
FOR i%=1 TO 40:NEXT
evh%(k%)=h%
IF h%=0 THEN
CASE k% OF
WHEN 1:ON TIME OFF
WHEN 2:ON CLOSE OFF
WHEN 3:ON MOVE OFF
WHEN 4:ON SYS OFF
WHEN 5:ON MOUSE OFF
ENDCASE
ELSE
CASE k% OF
WHEN 1:ON TIME PROCevq(1):RETURN
WHEN 2:ON CLOSE PROCevq(2):RETURN
WHEN 3:ON MOVE PROCevq(3):RETURN
WHEN 4:ON SYS PROCevq(4):RETURN
WHEN 5:ON MOUSE PROCevq(5):RETURN
ENDCASE
ENDIF
ENDPROC
DEF PROCevq(evk%)
IF (evw%+1) MOD 32=evr% THEN ENDPROC
evq%(evw%,0)=evh%(evk%):evq%(evw%,1)=@msg%:evq%(evw%,2)=@wparam%:evq%(evw%,3)=@lparam%
evw%=(evw%+1) MOD 32
IF evp%%<>0 THEN ?evp%%=1
ENDPROC
REM Share one byte with the compiled process. Operation 24 still carries the
REM event itself and preserves the request's output watermark.
DEF PROCeventmap
${windows ? `LOCAL fd%%,map%%
SYS "CreateFileA","event-pending.bin",&C0000000,7,0,3,&80,0 TO fd%%
IF fd%%=-1 THEN ERROR 254,"Cannot open event notification"
SYS "CreateFileMappingA",fd%%,0,4,0,0,0 TO map%%
SYS "CloseHandle",fd%%
IF map%%=0 THEN ERROR 254,"Cannot map event notification"
SYS "MapViewOfFile",map%%,2,0,0,1 TO evp%%
SYS "CloseHandle",map%%
IF evp%%=0 THEN ERROR 254,"Cannot map event notification"` : `LOCAL fd%
SYS "open","event-pending.bin",2 TO fd%
IF fd%<0 THEN ERROR 254,"Cannot open event notification"
SYS "mmap",0,1,3,1,fd%,0 TO evp%%
SYS "close",fd%
IF evp%%=-1 THEN evp%%=0:ERROR 254,"Cannot map event notification"`}
ENDPROC
DEF PROCeventflag
IF evp%%=0 THEN ENDPROC
REM Clear before rechecking the queue: a trap can run between statements
REM and publish 1 itself, or leave an event for this recheck to see.
?evp%%=0
IF evr%<>evw% OR pend%<>0 THEN ?evp%%=1
ENDPROC
DEF FNkeytext(t$)
LOCAL e$,j%,c%
IF LEN(t$)=0 THEN =""
e$=""""
FOR j%=1 TO LEN(t$)
c%=ASC(MID$(t$,j%,1))
IF c%>127 THEN e$+="|!":c%-=128
IF c%<32 OR c%=127 THEN
e$+="|"+CHR$(c% EOR 64)
ELSE
IF c%=34 OR c%=124 THEN e$+="|"+CHR$(c%) ELSE e$+=CHR$(c%)
ENDIF
NEXT
=e$+""""
REM Revision 5: the reference OSCLI in the program's directory. A BASIC
REM error completes the request with ERR; REPORT$ is host text 0.
DEF PROCoscli(c$)
LOCAL e%
oserr$="":r%(0)=0
IF osdir$<>"" THEN IF FNenter(osdir$) THEN ERROR 254,"Cannot enter the program directory"
ON ERROR LOCAL RESTORE ERROR:e%=FNenter(home$):IF ERR=17 THEN ERROR 17,REPORT$ ELSE r%(0)=ERR:oserr$=REPORT$:ENDPROC
OSCLI c$
IF osdir$<>"" THEN e%=FNenter(home$)
ENDPROC
REM Revision 5 CHAIN (operation 80). This interpreter becomes the chained
REM program, as the reference interpreter does. The payload carries what
REM CHAIN keeps there: flags, HIMEM-PAGE, @% and A%-Z%, ERR and REPORT$,
REM the @ string slots (bit i of a mask: 256 bytes and a length each) and
REM the name. The reference's own OPENIN and CHAIN check the name in the
REM program's directory; an error leaves this dispatcher intact and is the
REM reply. Then the state is applied, the reply published, and CHAIN runs.
DEF PROCchain(t$)
LOCAL o%,j%,k%,m%,g%,e%,cf%,ch%,ce%,cr$,cn$
oserr$="":r%(0)=0
IF LEN(t$)<125 THEN ERROR 254,"Invalid CHAIN request"
cf%=FNle(t$,1):ch%=FNle(t$,5):o%=9
FOR j%=0 TO 26:cs%(j%)=FNle(t$,o%):o%+=4:NEXT
ce%=FNle(t$,o%):k%=FNle(t$,o%+4):o%+=8
IF k%<0 OR k%>255 OR o%+k%>LEN(t$) THEN ERROR 254,"Invalid CHAIN request"
cr$=MID$(t$,o%,k%):o%+=k%
m%=ASC(MID$(t$,o%,1)):o%+=1
FOR j%=1 TO 5
IF m% AND (1<<(j%-1)) THEN
IF o%+259>LEN(t$) THEN ERROR 254,"Invalid CHAIN request"
cl%(j%)=FNle(t$,o%):cb$(j%)=MID$(t$,o%+4,256):o%+=260
ENDIF
NEXT
cn$=MID$(t$,o%)
IF osdir$<>"" THEN IF FNenter(osdir$) THEN ERROR 254,"Cannot enter the program directory"
ON ERROR LOCAL RESTORE ERROR:IF cz% THEN QUIT 70 ELSE e%=FNenter(home$):IF ERR=17 THEN ERROR 17,REPORT$ ELSE r%(0)=ERR:oserr$=REPORT$:ENDPROC
g%=OPENIN(cn$)
IF g%=0 THEN CHAIN cn$
IF EXT#g%=0 THEN CLOSE#g%:CHAIN cn$
CLOSE#g%
IF cf% AND 1 THEN HIMEM=PAGE+ch%
FOR j%=1 TO 5
IF m% AND (1<<(j%-1)) THEN PROCslot(j%)
NEXT
cz%=1
REM The mailbox is in the dispatcher's own directory; CHAIN runs in the
REM program's, as the reference's process does.
e%=FNenter(home$)
phase%=2:PROCrespond(seq%,0,1,""):phase%=0
IF osdir$<>"" THEN e%=FNenter(osdir$)
FOR j%=0 TO 26:!(j%*4)=cs%(j%):NEXT
IF ce%>0 AND ce%<256 THEN PROCchainerr(cn$,ce%,cr$)
CHAIN cn$
DEF PROCslot(j%)
LOCAL k%,p%%,q%%
CASE j% OF
WHEN 1:p%%=PTR(@lib$):q%%=^@lib$
WHEN 2:p%%=PTR(@dir$):q%%=^@dir$
WHEN 3:p%%=PTR(@usr$):q%%=^@usr$
WHEN 4:p%%=PTR(@tmp$):q%%=^@tmp$
WHEN 5:p%%=PTR(@cmd$):q%%=^@cmd$
ENDCASE
FOR k%=0 TO 255:?(p%%+k%)=ASC(MID$(cb$(j%),k%+1,1)):NEXT
!(q%%+4)=cl%(j%)
ENDPROC
REM ERR and REPORT$ survive CHAIN: raise them, then CHAIN from the handler.
DEF PROCchainerr(n$,e%,r$)
ON ERROR LOCAL IF cz%=2 THEN QUIT 70 ELSE cz%=2:CHAIN n$
ERROR e%,r$
ENDPROC
DEF FNle(t$,o%)
=ASC(MID$(t$,o%,1))+(ASC(MID$(t$,o%+1,1))<<8)+(ASC(MID$(t$,o%+2,1))<<16)+(ASC(MID$(t$,o%+3,1))<<24)
DEF FNenter(d$)
LOCAL e%
SYS "${windows ? '_chdir' : 'chdir'}",d$ TO e%
=e%
DEF FNcwd
SYS "${windows ? '_getcwd' : 'getcwd'}",cwd%%,4096
=$$cwd%%
DEF PROChosttext(s%,o%)
LOCAL t$,j%,c%
REM Keyboard state needed by SDLIDE: the macro pointer and keyboard queue
REM come from the reference statics. Only the queue is a writable region.
IF s%=8 THEN r%(0)=8:PROCsplit(]436,1):ENDPROC
IF s%=9 THEN r%(0)=8:PROCsplit(]428,1):ENDPROC
CASE s% OF
WHEN 0:t$=oserr$
WHEN 1:t$=@lib$
WHEN 2:t$=@dir$
WHEN 3:t$=@usr$
WHEN 4:t$=@tmp$
WHEN 5:t$=@cmd$
WHEN 6:t$=CHR$(@platform% AND 255)+CHR$((@platform% >>> 8) AND 255)+CHR$((@platform% >>> 16) AND 255)+CHR$(@platform% >>> 24)
WHEN 7:t$=FNcwd
ENDCASE
r%(0)=LEN(t$):r%(1)=0:r%(2)=0
${wideHostText ? `IF op%=54 THEN
SYS "SDL_memset",^r%(1),0,60
c%=LEN(t$)-o%
IF c%>60 THEN c%=60
IF c%>0 THEN SYS "SDL_memcpy",^r%(1),PTR(t$)+o%,c%
ENDPROC
ENDIF
` : ''}FOR j%=0 TO 7
IF o%+j%<LEN(t$) THEN c%=ASC(MID$(t$,o%+j%+1,1)):r%(1+j% DIV 4)=r%(1+j% DIV 4) OR (c% << (8*(j% MOD 4)))
NEXT
ENDPROC
REM Revision 5 renderer memory. The provider has checked every address
REM against the regions it admitted; each request follows a thread sync.
DEF PROCsplit(v%%,i%)
LOCAL h%,l%%
h%=v%% >> 32
l%%=v%%-h%*4294967296:IF l%%>=2147483648 THEN l%%-=4294967296
r%(i%)=l%%:r%(i%+1)=h%
ENDPROC
DEF FNjoin(l%,h%)
LOCAL u%%
u%%=l%:IF u%%<0 THEN u%%+=4294967296
=h%*4294967296+u%%
DEF PROCmemread(m%%,n%)
LOCAL j%
FOR j%=0 TO 15:r%(j%)=0:NEXT
IF n%<1 OR n%>64 THEN ERROR 254,"Invalid memory read"
FOR j%=0 TO n%-1
r%(j% DIV 4)=r%(j% DIV 4) OR (?(m%%+j%) << (8*(j% MOD 4)))
NEXT
ENDPROC
DEF PROCmemwrite(t$)
LOCAL j%,m%%
IF LEN(t$)<9 THEN ERROR 254,"Invalid memory write"
m%%=FNjoin(ASC(t$)+(ASC(MID$(t$,2))<<8)+(ASC(MID$(t$,3))<<16)+(ASC(MID$(t$,4))<<24),ASC(MID$(t$,5))+(ASC(MID$(t$,6))<<8)+(ASC(MID$(t$,7))<<16)+(ASC(MID$(t$,8))<<24))
FOR j%=9 TO LEN(t$):?(m%%+j%-9)=ASC(MID$(t$,j%,1)):NEXT
ENDPROC
DEF FNmemstring(m%%,t%,n%)
LOCAL j%
j%=0
WHILE j%<n%
IF ?(m%%+j%)=t% THEN =j%
j%+=1
ENDWHILE
=-1
DEF FNword(f%)
LOCAL v%,j%
v%=0
FOR j%=0 TO 3
IF EOF#f% THEN ERROR 254,"Short graphics request"
v%=v% OR (BGET#f% << (j%*8))
NEXT
=v%
DEF PROCword(f%,v%)
LOCAL j%
FOR j%=0 TO 3
BPUT#f%,(v% >> (j%*8)) AND 255
NEXT
ENDPROC
DEF PROCrespond(sequence%,code%,count%,message$)
LOCAL out%,j%
${sequencedFiles ? `IF publishing%=sequence% AND published% THEN ENDPROC
published%=FALSE:publishing%=sequence%
stagingReply%=TRUE
out%=OPENOUT("response.next")` : 'out%=OPENOUT("response.bin")'}
PROCword(out%,&31474243)
PROCword(out%,sequence%)
PROCword(out%,code%)
PROCword(out%,count%)
IF count%>0 THEN
FOR j%=0 TO count%-1
PROCword(out%,r%(j%))
NEXT
ENDIF
IF LEN(message$)>0 THEN
FOR j%=1 TO LEN(message$)
BPUT#out%,ASC(MID$(message$,j%,1))
NEXT
ENDIF
CLOSE#out%
${sequencedFiles ? `stagingReply%=FALSE
SYS "${windows ? 'MoveFileA' : 'rename'}","response.next","response-"+STR$(sequence%)+".bin" TO published%
${windows ? 'IF published%=0 THEN ERROR 254,"Cannot publish graphics response"' : 'IF published%<>0 THEN published%=FALSE:ERROR 254,"Cannot publish graphics response" ELSE published%=TRUE'}` : `out%=OPENOUT("ready.bin")
PROCword(out%,sequence%)
CLOSE#out%`}
ENDPROC
REM Revision 4: the interpreter has already acknowledged this Escape.
REM Reading: re-read the request. Drawing output: finish the chunk.
REM Executing: complete with -17. Responding: repeat the reply.
DEF PROCescaped
${sequencedFiles ? 'REM The request channel has closed. CLOSE#0 also works if the reply has already closed.\nIF stagingReply% THEN CLOSE#0:stagingReply%=FALSE\n' : ''}pend%=1
IF evp%%<>0 THEN ?evp%%=1
IF phase%=4 THEN
IF f%<>0 THEN
WHILE PTR#f%<EXT#f%:VDU BGET#f%:ENDWHILE
CLOSE#f%:f%=0
ENDIF
rc%=0:phase%=2
ENDIF
IF f%<>0 THEN CLOSE#f%:f%=0
IF phase%=1 THEN phase%=0:seq%=s%-1:ENDPROC
IF phase%=3 AND op%>0 THEN phase%=5
IF phase%=3 THEN rc%=0:phase%=2
IF phase%=5 THEN
pend%=0
PROCeventflag
PROCrespond(seq%,-17,0,""):phase%=0:ENDPROC
ENDIF
IF phase%=2 THEN PROCrespond(seq%,0,rc%,""):phase%=0
ENDPROC
DEF PROCfailed
LOCAL code%,message$
code%=ERR:message$=LEFT$(REPORT$,1024)
ON ERROR OFF
IF evp%%<>0 THEN ?evp%%=1
CLOSE#0
PROCrespond(seq%,code%,0,message$)
ENDPROC
`;
}

function bounded(value, fallback, maximum, name) {
    const result = value === undefined ? fallback : value;
    if (!Number.isSafeInteger(result) || result < 1 || result > maximum)
        throw new RangeError(`${name} must be an integer from 1 to ${maximum}`);
    return result;
}
function validSignal(signal) {
    if (signal !== undefined && (!(signal instanceof AbortSignal))) throw new TypeError('signal must be an AbortSignal');
}

/** Start one pinned full native SDL renderer for a compiled application's VDU
 * bytes and ABI requests. The existing bundler validates all runtime hashes and
 * native binary identities; its private snapshot is what actually executes.
 * Starts a renderer for the host’s own desktop platform and architecture.
 * startupTimeoutMs bounds renderer readiness and archive extraction. Runtime
 * verification/packaging and local ad-hoc macOS signing precede that wait.
 */
export async function createNativeSDLGraphics(options = {}) {
    if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('options must be an object');
    for (const name of Object.keys(options)) if (!optionNames.has(name)) throw new TypeError(`Unknown native SDL graphics option: ${name}`);
    const {runtimePack, target = hostSDLTarget(), env = {}, signal} = options;
    const configuration = sdlNativeTarget(target);
    if (target !== hostSDLTarget())
        throw error('unsupported-host', 'Native SDL graphics requires a matching desktop runtime');
    const windows = configuration.platform === 'win32';
    if (!env || typeof env !== 'object' || Array.isArray(env) || Object.entries(env).some(([key, value]) =>
        !key || key.includes('=') || key.includes('\0') || typeof value !== 'string' || value.includes('\0')))
        throw new TypeError('env must contain string environment values without NUL');
    validSignal(signal);
    if (signal?.aborted) throw error('aborted', 'Native SDL graphics startup was cancelled');
    const startupTimeoutMs = bounded(options.startupTimeoutMs, 10000, 300000, 'startupTimeoutMs');
    const requestTimeoutMs = bounded(options.requestTimeoutMs, 10000, 3600000, 'requestTimeoutMs');
    const maxOutputBytes = bounded(options.maxOutputBytes, 16 * 1024 * 1024, 256 * 1024 * 1024, 'maxOutputBytes');
    const maxRequests = bounded(options.maxRequests, DEFAULT_GRAPHICS_REQUESTS, MAX_GRAPHICS_REQUESTS, 'maxRequests');
    const maxQueuedBytes = bounded(options.maxQueuedBytes, 1024 * 1024, 16 * 1024 * 1024, 'maxQueuedBytes');
    const pack = resolve(runtimePack ?? join(root, '.build/sdl/native', target, 'runtime'));
    const [packReceipt, lock] = await Promise.all([
        readFile(join(pack, 'runtime.json'), 'utf8').then(JSON.parse),
        readFile(join(root, 'sdl/upstream.lock.json'), 'utf8').then(JSON.parse)
    ]);
    if (packReceipt.upstreamCommit !== lock.bbcSDL.commit)
        throw error('runtime-identity', 'Native SDL runtime does not identify the locked upstream commit');
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-native-graphics-'));
    let child, exitResult, failure, closing = false, disposed = false, killTimer, closingPromise, cleanupPromise;
    let sequence = 0, queuedBytes = 0, requests = 0, outputBytes = 0, pending = 0;
    // Revision 5 CHAIN: once the renderer accepts operation 80 its
    // interpreter runs the chained program; no further request may follow.
    let chained = false;
    let tail = Promise.resolve(), diagnostics = Buffer.alloc(0);
    let exitPromise;
    let responseWatcher, responseWake, responseChange = 0;
    function notifyResponse() {
        responseChange++;
        responseWake?.();
    }
    function waitForResponseChange(previous, ms) {
        if (!responseWatcher) return delay(ms);
        if (previous !== responseChange) return Promise.resolve();
        return new Promise(resolve => {
            const finish = () => {
                clearTimeout(timer);
                responseWake = undefined;
                resolve();
            };
            const timer = setTimeout(finish, ms);
            responseWake = finish;
        });
    }
    const kill = signalName => {
        if (!child?.pid || exitResult) return;
        if (windows) { child.kill(signalName); return; }
        try { process.kill(-child.pid, signalName); }
        catch (cause) { if (cause.code !== 'ESRCH') child.kill(signalName); }
    };
    const fail = cause => {
        if (!failure) failure = cause;
        kill('SIGTERM');
        if (!killTimer && !exitResult) killTimer = setTimeout(() => kill('SIGKILL'), 250);
    };
    const cancelled = () => fail(error('aborted', 'Native SDL graphics was cancelled'));
    const assertLive = () => {
        if (failure) throw failure;
        if (chained) throw error('chained', 'The native SDL renderer now runs a CHAINed program; the compiled program has ended');
        if (exitResult) throw error('renderer-exit', `Native SDL renderer exited (${exitResult.code ?? exitResult.signal})${diagnostics.length ? ': ' + diagnostics.toString('utf8') : ''}`);
    };
    async function waitResponse(expectedSequence, resultCount, timeoutMs) {
        const started = performance.now(), deadline = started + timeoutMs;
        const responsePath = join(directory, windows ? `response-${expectedSequence}.bin` : 'response.bin');
        for (;;) {
            if (failure) throw failure;
            const previous = responseChange;
            // Read the published response before observing exit: errors and
            // graceful QUIT may publish their final reply immediately before exit.
            let bytes;
            if (windows) {
                try { bytes = await readFile(responsePath); }
                catch (cause) { if (cause.code !== 'ENOENT') throw cause; }
            } else {
                let ready;
                try { ready = await readFile(join(directory, 'ready.bin')); }
                catch (cause) { if (cause.code !== 'ENOENT') throw cause; }
                if (ready?.length === 4 && ready.readInt32LE() === expectedSequence)
                    bytes = await readFile(responsePath);
            }
            if (bytes) {
                if (bytes.length < 16 || bytes.length > 1040 || bytes.readUInt32LE() !== MAGIC ||
                    bytes.readInt32LE(4) !== expectedSequence) throw error('invalid-response', 'Invalid native SDL response identity');
                const status = bytes.readInt32LE(8), count = bytes.readInt32LE(12);
                // -17: Escape reported while ESCAPE_REPORT is on (revision 4).
                if (status === -17 && count === 0 && bytes.length === 16) return {status: 17};
                if (status !== 0) throw error('renderer-error', `Native SDL request failed with ERR ${status}: ${bytes.subarray(16).toString('latin1')}`);
                if (count !== resultCount || bytes.length !== 16 + count * 4)
                    throw error('invalid-response', 'Invalid native SDL result count');
                return Array.from({length: count}, (_, i) => bytes.readInt32LE(16 + i * 4));
            }
            assertLive();
            if (performance.now() >= deadline) throw error('timeout', `Native SDL renderer did not respond within ${timeoutMs} ms`);
            // A Linux watch event is a wakeup only. Keep the sequence check
            // and timer fallback for coalesced or unavailable notifications.
            await waitForResponseChange(previous, performance.now() - started < 50 ? 1 : 5);
        }
    }
    async function exchange(operation, payload, resultCount, requestSignal) {
        assertLive();
        if (requestSignal?.aborted) throw error('aborted', 'Native SDL request was cancelled');
        const abort = () => fail(error('aborted', 'Native SDL request was cancelled'));
        requestSignal?.addEventListener('abort', abort, {once: true});
        try {
            const packet = Buffer.alloc(16 + payload.length);
            packet.writeUInt32LE(MAGIC); packet.writeInt32LE(++sequence, 4);
            packet.writeInt32LE(operation, 8); packet.writeInt32LE(payload.length, 12); payload.copy(packet, 16);
            const staged = join(directory, 'request.next');
            const requestPath = join(directory, windows ? `request-${sequence}.bin` : 'request.bin');
            await writeFile(staged, packet, {mode: 0o600});
            await rename(staged, requestPath);
            const reply = await waitResponse(sequence, resultCount, requestTimeoutMs);
            if (windows) await Promise.all([
                rm(requestPath),
                rm(join(directory, `response-${sequence}.bin`))
            ]);
            return reply;
        } finally { requestSignal?.removeEventListener('abort', abort); }
    }
    function enqueue(bytes, action, requestSignal, admitted = () => {}) {
        validSignal(requestSignal);
        if (closing || disposed) return Promise.reject(error('closed', 'Native SDL graphics is closed'));
        if (failure) return Promise.reject(failure);
        if (requestSignal?.aborted) return Promise.reject(error('aborted', 'Native SDL request was cancelled'));
        if (queuedBytes + bytes > maxQueuedBytes) return Promise.reject(error('queue-limit', `Native SDL queue exceeds ${maxQueuedBytes} bytes`));
        admitted();
        queuedBytes += bytes; pending++;
        // Cancellation must also release work queued behind a blocked GET.
        const abort = () => fail(error('aborted', 'Native SDL request was cancelled'));
        requestSignal?.addEventListener('abort', abort, {once: true});
        const promise = tail.then(async () => { assertLive(); return action(); }).catch(cause => { fail(cause); throw cause; })
            .finally(() => { queuedBytes -= bytes; pending--; requestSignal?.removeEventListener('abort', abort); });
        tail = promise.catch(() => {});
        return promise;
    }
    function cleanup() {
        if (cleanupPromise) return cleanupPromise;
        cleanupPromise = (async () => {
            disposed = true; signal?.removeEventListener('abort', cancelled);
            if (child) {
                if (!exitResult) {
                    kill('SIGTERM');
                    if (!killTimer) killTimer = setTimeout(() => kill('SIGKILL'), 250);
                }
                await exitPromise;
            }
            clearTimeout(killTimer);
            await tail;
            responseWatcher?.close();
            // A command run in the background (*RUN ...;) may still hold the
            // renderer's output pipes after the renderer itself exited.
            child?.stdout?.destroy(); child?.stderr?.destroy();
            await rm(directory, {recursive: true, force: true});
        })();
        return cleanupPromise;
    }
    try {
        await mkdir(join(directory, 'extract'));
        if (configuration.platform === 'linux') {
            try {
                responseWatcher = watch(directory, {persistent: false}, (_, name) => {
                    if (name === 'ready.bin' || name === null) notifyResponse();
                });
                responseWatcher.on('error', () => {
                    responseWatcher.close();
                    responseWatcher = undefined;
                    notifyResponse();
                });
            } catch {
                // The ordinary polling path also works on filesystems without watches.
            }
        }
        const eventPendingPath = join(directory, 'event-pending.bin');
        await writeFile(eventPendingPath, Buffer.alloc(1), {flag: 'wx', mode: 0o600});
        const source = nativeSDLGraphicsSource({eventNotification: true, windows, wideHostText: true});
        const bundled = await bundleSDL(source, {filename: join(directory, 'renderer.bas'),
            output: join(directory, configuration.platform === 'darwin' ? 'renderer.app.zip' : windows ? 'renderer.exe' : 'renderer'),
            runtimePack: pack, target, title: 'CrispBASIC compiled graphics',
            // Running a private renderer must never inherit optional public
            // distribution signing/notarization from the caller's environment.
            ...(configuration.platform === 'darwin' ? {macosSigning: {identity: '-'}} : {})});
        if (bundled.metadata.upstreamCommit !== lock.bbcSDL.commit)
            throw error('runtime-identity', 'Bundled native SDL runtime does not identify the locked upstream commit');
        let executable = bundled.path;
        if (configuration.platform === 'darwin') {
            await execFileAsync('/usr/bin/ditto', ['-x', '-k', bundled.path, join(directory, 'app')], {timeout: startupTimeoutMs});
            executable = join(directory, 'app/CrispBASIC.app/Contents/MacOS/launcher');
            // @lib$ is Contents/Resources/lib/, a directory in every BBCSDL
            // installation, even when the pack carries no libraries: paths
            // through it, such as the IDEs' @lib$+"../bbcsdl", must resolve.
            await mkdir(join(directory, 'app/CrispBASIC.app/Contents/Resources/lib'), {recursive: true});
        }
        if (signal?.aborted) throw error('aborted', 'Native SDL graphics startup was cancelled');
        const childEnv = {...process.env, ...env, TMPDIR: join(directory, 'extract'), CRISP_BASIC_VDU_STDOUT: '0'};
        // A caller's cross-target testing override must not replace the
        // hash-verified native renderer or silently insert another program.
        for (const key of Object.keys(childEnv)) if (key.startsWith('CRISP_BASIC_SDL_RUNNER')) delete childEnv[key];
        child = spawn(executable, [], {cwd: directory, env: childEnv, stdio: ['ignore', 'pipe', 'pipe'], detached: !windows, windowsHide: true});
        exitPromise = new Promise(resolveExit => {
            child.once('error', cause => { fail(cause); });
            // 'exit', not only 'close': a background command started by *RUN
            // may keep the output pipes open, as it does for the reference.
            // Wait briefly for the pipes so diagnostics stay complete.
            child.once('exit', (code, signalName) => {
                const done = () => { if (!exitResult) { exitResult = {code, signal: signalName}; resolveExit(exitResult); } };
                const timer = setTimeout(done, 250);
                child.once('close', () => { clearTimeout(timer); done(); });
            });
        });
        const capture = bytes => {
            if (diagnostics.length + bytes.length > 65536) { fail(error('diagnostic-limit', 'Native SDL diagnostics exceed 65536 bytes')); return; }
            diagnostics = Buffer.concat([diagnostics, bytes]);
        };
        child.stdout.on('data', capture); child.stderr.on('data', capture);
        signal?.addEventListener('abort', cancelled, {once: true});
        await waitResponse(0, 0, startupTimeoutMs);
        const receipt = Object.freeze({schemaVersion: 1, provider: 'native-sdl-mailbox', target,
            graphicsHostABI: 1, graphicsRevision: NATIVE_GRAPHICS_ABI_REVISION,
            upstreamCommit: bundled.metadata.upstreamCommit, sourceSha256: bundled.metadata.sourceSha256,
            dispatcherSourceSha256: digest(Buffer.from(source, 'ascii')), bundleSha256: bundled.sha256,
            runtimeFiles: bundled.metadata.runtimeFiles});
        // Revision 5 SYS policy. The compiler checks literal names; this
        // host checks every request again, including calls by address.
        const sysCallable = new Map();
        const admitSys = bytes => {
            const request = decodeSysRequest(bytes);
            if (request.sub === SYS_RESOLVE) {
                const entry = sysProvider(request.name);
                if (!entry || entry.kind === 'refused')
                    throw error('sys-refused', `SYS "${request.name}" is not an admitted native SDL provider`);
                return {...request, entry};
            }
            if (request.sub === SYS_CALL) {
                const name = sysCallable.get(request.address);
                if (name === undefined)
                    throw error('sys-refused', `SYS by address &${BigInt.asUintN(64, request.address).toString(16).toUpperCase()} was not returned by this renderer for an admitted function`);
                const refusal = sysCallRefusal(name, sysProvider(name), request.args);
                if (refusal) throw error('sys-refused', refusal);
                return {...request, name};
            }
            return request;
        };
        // Revision 5 renderer memory (operations 50-53): the regions the
        // compiled program may read or write in this renderer.
        const memory = createRendererMemoryPolicy(message => error('memory-refused', message));
        const provider = {
            receipt, eventPendingPath, wideHostText: true,
            get pid() { return child.pid; },
            get closed() { return closing || disposed; },
            get stats() { return {requests, outputBytes, queuedBytes, pending, sequence}; },
            /** null, or {exitCode, signal} of the CHAINed program once close() has seen it end. */
            get chained() { return chained ? {exitCode: exitResult?.code ?? null, signal: exitResult?.signal ?? null} : null; },
            onOutput(bytes, {signal: requestSignal} = {}) {
                if (!(bytes instanceof Uint8Array) || (typeof SharedArrayBuffer !== 'undefined' && bytes.buffer instanceof SharedArrayBuffer))
                    return Promise.reject(new TypeError('Native SDL output must be owned Uint8Array bytes'));
                if (outputBytes + bytes.byteLength > maxOutputBytes) return Promise.reject(error('output-limit', `Native SDL output exceeds ${maxOutputBytes} bytes`));
                if (queuedBytes + bytes.byteLength + 16 > maxQueuedBytes)
                    return Promise.reject(error('queue-limit', `Native SDL queue exceeds ${maxQueuedBytes} bytes`));
                const snapshot = Buffer.from(bytes);
                return enqueue(snapshot.length + 16, async () => {
                    for (let offset = 0; offset < snapshot.length; offset += CHUNK_BYTES)
                        await exchange(0, snapshot.subarray(offset, offset + CHUNK_BYTES), 0, requestSignal);
                }, requestSignal, () => { outputBytes += snapshot.length; });
            },
            request(operation, args, {signal: requestSignal} = {}) {
                let values, shape, sys;
                try {
                    shape = graphicsOperation(operation);
                    if (graphicsOperationRevision(operation) > NATIVE_GRAPHICS_ABI_REVISION)
                        throw error('unsupported-runtime', 'The native SDL renderer does not support this compiled graphics operation revision');
                    values = graphicsArguments(operation, args);
                    if (operation === 22) sys = admitSys(values);
                } catch (cause) { return Promise.reject(cause); }
                if (memory.handles(operation)) {
                    if (requests >= maxRequests) return Promise.reject(error('request-limit', `Native SDL requests exceed ${maxRequests}`));
                    return enqueue(16 + (shape.argumentType === 'bytes' ? values.length : values.length * 4), async () => {
                        // Checked when it executes: earlier replies may have
                        // added or removed regions.
                        const forwarded = memory.admit(operation, values);
                        const reply = await exchange(operation, forwarded, shape.resultsCount, requestSignal);
                        if (reply?.status === 17) return {status: 17};
                        const results = graphicsValues(reply, shape.resultsCount, 'native SDL results');
                        memory.completed(operation, results);
                        return results;
                    }, requestSignal, () => { requests++; });
                }
                if (requests >= maxRequests) return Promise.reject(error('request-limit', `Native SDL requests exceed ${maxRequests}`));
                const payload = shape.argumentType === 'bytes' ? Buffer.from(values) : Buffer.alloc(values.length * 4);
                if (shape.argumentType !== 'bytes') values.forEach((value, i) => payload.writeInt32LE(value, i * 4));
                return enqueue(payload.length + 16, async () => {
                    // Pointer parameters must name a region the renderer
                    // reported or allocated (checked when the call runs:
                    // earlier replies may have added or removed regions).
                    if (sys?.sub === SYS_CALL) sysProvider(sys.name).params.forEach((param, index) => {
                        const pointer = sysPointerParam(param), arg = sys.args[index];
                        if (pointer && arg?.kind === 'int') memory.pointer(arg.value, pointer.bytes, pointer.write);
                    });
                    const reply = await exchange(operation, payload, shape.resultsCount, requestSignal);
                    if (reply?.status === 17) return {status: 17};
                    const results = graphicsValues(reply, shape.resultsCount, 'native SDL results');
                    if (operation === 80 && results[0] === 0) chained = true;
                    if (operation === 41 && values[0] === 9 && results[0] === 8)
                        memory.keyboardQueue((BigInt(results[2]) << 32n) | BigInt(results[1] >>> 0));
                    // Only addresses of admitted callable names may be called.
                    if (sys?.sub === SYS_RESOLVE && sys.entry.kind === 'call') {
                        const address = (BigInt(results[1]) << 32n) | BigInt(results[0] >>> 0);
                        if (address !== 0n) sysCallable.set(address, sys.name);
                    }
                    // Blocks SDL allocated or released become or stop being
                    // renderer memory the program may address.
                    if (sys?.sub === SYS_CALL)
                        await memory.called(sys.name, sys.args, (BigInt(results[1]) << 32n) | BigInt(results[0] >>> 0),
                            (operation, payload, count) => exchange(operation, payload, count, requestSignal));
                    return results;
                }, requestSignal,
                () => { requests++; });
            },
            close() {
                if (closingPromise) return closingPromise;
                closing = true;
                closingPromise = (async () => {
                    try {
                        await tail;
                        if (chained && !failure) {
                            // The renderer runs the CHAINed program until it
                            // ends, as the reference's process does; its exit
                            // status is the application's. Cancel with signal.
                            await Promise.race([exitPromise, new Promise((_, no) => {
                                const check = setInterval(() => { if (failure) { clearInterval(check); no(failure); } }, 50);
                                exitPromise.then(() => clearInterval(check));
                            })]);
                            return;
                        }
                        if (!failure && exitResult) throw error('renderer-exit', `Native SDL renderer exited before graceful shutdown (${exitResult.code ?? exitResult.signal})`);
                        if (!failure && !exitResult) {
                            await exchange(-1, Buffer.alloc(0), 0);
                            const deadline = performance.now() + 2000;
                            while (!exitResult && performance.now() < deadline) await delay(5);
                            if (!exitResult) throw error('shutdown-timeout', 'Native SDL renderer did not exit after QUIT');
                            if (exitResult.code !== 0) throw error('renderer-exit', `Native SDL renderer exited (${exitResult.code ?? exitResult.signal})`);
                        }
                        if (failure) throw failure;
                    } finally { await cleanup(); }
                })();
                return closingPromise;
            },
            async dispose() { closing = true; fail(error('disposed', 'Native SDL graphics was disposed')); await cleanup(); }
        };
        return provider;
    } catch (cause) { fail(cause); await cleanup(); throw cause; }
}
