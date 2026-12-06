// SPDX-License-Identifier: BSD-3-Clause
// Exercise the real menus against a disposable copy of hello.bbc.
export const filesSetup = 'filesPhase%=0:filesKeys$="":filesNext%=0:filesMouse%=0:filesPolls%=0:filesLog%=OPENOUT("file-probe.log"):CLOSE#filesLog%';

export const filesInput = `probeSample%+=1
IF probeSample%<filesNext% THEN ENDPROC
IF filesKeys$<>"" THEN
filesKey$=LEFT$(filesKeys$,1):filesKeys$=MID$(filesKeys$,2)
CASE filesKey$ OF
WHEN "d": PROCprobeEvent(&300,&40000051,0,""):filesNext%=probeSample%+2
WHEN "t": PROCprobeEvent(&300,9,0,""):filesNext%=probeSample%+6
WHEN "e": PROCprobeEvent(&300,13,0,""):filesNext%=probeSample%+8
WHEN "r": PROCprobeEvent(&303,0,0,"renamed.bbc"):filesNext%=probeSample%+18
WHEN "n": PROCprobeEvent(&303,0,0,"check-folder"):filesNext%=probeSample%+18
ENDCASE
ENDPROC
ENDIF
CASE filesPhase% OF
WHEN 0: filesKeys$="ddddtddddere":filesPhase%=1:PROCfilesLog("rename sent")
WHEN 1:
probeFile%=OPENIN("renamed.bbc")
IF probeFile% CLOSE#probeFile%:filesKeys$="ddddtddddde":filesPhase%=2:PROCfilesLog("renamed")
WHEN 2:
probeFile%=OPENIN(@tmp$+"bbc.clip.tmp")
IF probeFile% THEN
filesBytes%=EXT#probeFile%:CLOSE#probeFile%
IF filesBytes%>0 THEN filesKeys$="ddddtdddee":filesPhase%=3:PROCfilesLog("copied")
ENDIF
WHEN 3:
probeFile%=OPENIN("renamed.bbc")
IF probeFile% THEN CLOSE#probeFile% ELSE filesMouse%=1:filesPhase%=4:PROCfilesLog("deleted")
WHEN 4:
probeFile%=OPENIN("renamed.bbc")
IF probeFile% CLOSE#probeFile%:filesMouse%=2:filesPhase%=5:PROCfilesLog("pasted")
WHEN 5:
SYS "access","check-folder",0 TO filesRC%
IF filesRC%=0 THEN QUIT
ENDCASE`;

export const filesPointer = `WHEN 5:
IF filesMouse% THEN filesPolls%+=1
IF filesMouse% AND filesPolls%>=2 THEN
r%(0)=40:r%(1)=100:r%(2)=1
IF filesMouse%=1 THEN filesKeys$="ddde" ELSE filesKeys$="ddene"
PROCfilesLog("context clicked")
filesMouse%=0:filesPolls%=0:filesNext%=probeSample%+4
ELSE
MOUSE r%(0),r%(1),r%(2)
ENDIF
rc%=3`;

export const filesProcedures = `DEF PROCfilesLog(message$)
LOCAL f%
f%=OPENUP("file-probe.log"):PTR#f%=EXT#f%
BPUT#f%,message$+CHR$10;
CLOSE#f%
ENDPROC
`;

// With a single document, the fourth row follows the three navigation entries.
// TouchIDE spaces rows at three graphics font heights in its file list.
export const tapPointer = `WHEN 5:
tapPolls%+=1
CASE tapPolls% OF
WHEN 4:
OSCLI "SCREENSAVE tap-target.bmp"
tapY%=2*@vdu%!212-2-10*@vdu%!220
r%(0)=40:r%(1)=tapY%:r%(2)=4
WHEN 5:
r%(0)=40:r%(1)=tapY%:r%(2)=0
OTHERWISE:
MOUSE r%(0),r%(1),r%(2)
ENDCASE
rc%=3`;
