// SPDX-License-Identifier: BSD-3-Clause
export const debugSetup = `debugDue%=0:debugLine%=0:debugFlags%=0:debugMark%=0
debugBefore%=0:debugLast%=0
debugLog%=OPENOUT("debug-probe.log"):CLOSE#debugLog%`;

export const debugInput = `IF TIME<debugDue% THEN ENDPROC
CASE probeStage% OF
WHEN 0:
IF a%(0)=0 THEN PROCprobeEvent(&300,&40000051,0,""):probeStage%=1:debugDue%=TIME+12
WHEN 1:
IF a%(0)=0 THEN PROCprobeEvent(&300,98,&C0,""):probeStage%=2:debugDue%=TIME+12
WHEN 2:
IF a%(0)=0 THEN PROCprobeEvent(&401,251,9,""):probeStage%=3
WHEN 3:
IF a%(0)=4 THEN PROCprobeEvent(&303,0,0,"d"):probeStage%=4:debugDue%=TIME+35
WHEN 4:
IF FNprobeDebugState IF debugLine%>=512 AND debugLine%<768 AND (debugFlags% AND 2) THEN
debugBefore%=debugLine%
PROCprobeDebugLog("breakpoint "+STR$debugLine%)
probeStage%=40:debugDue%=TIME+50
ENDIF
WHEN 40:
IF a%(0)=0 THEN PROCprobeEvent(&300,&40000040,0,""):probeStage%=5:debugDue%=TIME+65
WHEN 5:
IF a%(0)=0 THEN
IF FNprobeDebugState IF debugLine%>debugBefore% AND debugLine%<768 AND (debugFlags% AND 2) THEN
 debugBefore%=debugLine%
 PROCprobeDebugLog("step into "+STR$debugLine%)
 probeStage%=50:debugDue%=TIME+50
 ENDPROC
ENDIF
IF FNprobeDebugState IF debugLine%=debugBefore% AND (debugFlags% AND 2) THEN probeStage%=40
ENDIF
WHEN 50:
IF a%(0)=0 THEN PROCprobeEvent(&300,&4000003E,0,""):probeStage%=6:debugDue%=TIME+65
WHEN 6:
IF a%(0)=0 THEN
IF FNprobeDebugState IF debugLine%>debugBefore% AND debugLine%<768 AND (debugFlags% AND 2) THEN
 PROCprobeDebugLog("step over "+STR$debugLine%)
 PROCprobeEvent(&401,251,9,"")
 probeStage%=7
 ENDPROC
ENDIF
IF FNprobeDebugState IF debugLine%=debugBefore% AND (debugFlags% AND 2) THEN probeStage%=50
ENDIF
WHEN 7:
IF a%(0)=4 THEN PROCprobeEvent(&303,0,0,"s"):probeStage%=8:debugDue%=TIME+40
WHEN 8:
IF FNprobeDebugState THEN debugLast%=debugMark%:probeStage%=9:debugDue%=TIME+50
WHEN 9:
IF a%(0)=0 IF FNprobeDebugState THEN
IF debugLast%<>debugMark% THEN
debugLast%=debugMark%:debugDue%=TIME+50
ELSE
probeFile%=OPENIN("chained.bmp")
IF probeFile% CLOSE#probeFile%:ERROR 254,"Debug session reached the end before Stop"
PROCprobeDebugLog("stop")
PROCprobeEvent(&401,251,9,"")
probeStage%=10
ENDIF
ENDIF
WHEN 10:
IF a%(0)=4 THEN PROCprobeEvent(&303,0,0,"r"):probeStage%=11
WHEN 11:
probeFile%=OPENIN("chained.bmp")
IF probeFile% CLOSE#probeFile%:PROCprobeDebugLog("run"):probeStage%=12:PROCprobeEvent(&100,0,0,"")
ENDCASE`;

// Navigate to the second Run menu item with SDL key events. A text event
// injected at the first timed menu poll can be consumed before it opens.
export const windowsArm64DebugInput = debugInput.replace(
    'IF a%(0)=4 THEN PROCprobeEvent(&303,0,0,"d"):probeStage%=4:debugDue%=TIME+35',
    `IF a%(0)=4 THEN PROCprobeEvent(&300,&40000051,0,""):probeStage%=31
WHEN 31:
IF a%(0)=4 THEN PROCprobeEvent(&300,&40000051,0,""):probeStage%=32
WHEN 32:
IF a%(0)=4 THEN PROCprobeEvent(&300,13,0,""):probeStage%=4:debugDue%=TIME+35`);

export const debugProcedures = `DEF FNprobeDebugState
LOCAL file%,j%,n%,record$
ON ERROR LOCAL RESTORE ERROR:IF file%=0 THEN =FALSE ELSE CLOSE#file%:=FALSE
file%=OPENIN(@tmp$+"sdldebug.dat")
IF file%=0 THEN =FALSE
record$=GET$#file% BY 10:CLOSE#file%
IF LEN(record$)<>10 THEN =FALSE
n%=0
FOR j%=0 TO 3:n%=n% OR (ASCMID$(record$,j%+1,1) << (j%*8)):NEXT
debugMark%=ASCMID$(record$,9,1):debugFlags%=ASCMID$(record$,10,1)
debugLine%=n%
=TRUE
DEF PROCprobeDebugLog(text$)
LOCAL file%
file%=OPENUP("debug-probe.log"):PTR#file%=EXT#file%
BPUT#file%,text$+CHR$10;
CLOSE#file%
ENDPROC
`;
