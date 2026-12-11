// SPDX-License-Identifier: BSD-3-Clause
// Materialise readable data directives in both editable listings. Values are
// integral pixels, sampled once per 1/256 turn. No host calculation at play.
function table(label, bytes) {
    return '.' + label + ' ' + bytes.map((byte, i) =>
        (i === 0 ? '' : i % 8 ? ':' : '\n') + 'EQUB ' + byte).join('');
}

const sine = Array.from({length: 65}, (_, i) => Math.round(48 * Math.sin(i * Math.PI / 128)));
// A MODE 1 row starts 640 bytes after the previous eight scanlines.
// The low byte repeats every 16 scanlines.
const low = Array.from({length: 16}, (_, row) => (row & 7) + (row & 8 ? 128 : 0));
const high = Array.from({length: 32}, (_, block) => (0x3000 + block * 640) >> 8);

export const waveCode = `REM One point per CALL. Phase &75-76 and step &77-78 use 65536 units/turn.
REM Round phase to &79, reflect the second quarter, negate the second half.
REM &74 holds Y in pixels from bottom. &7A holds half X, always an integer.
REM &7B-7C point into MODE 1 RAM. &7D selects ink 3 for the even columns.
DIM wavePlot% 255
FOR pass%=0 TO 2 STEP 2
P%=wavePlot%
[OPT pass%
LDX &76
LDA &75
ASL A
TXA
ADC #0
STA &79
AND #127
CMP #65
BCC waveIndex
EOR #127
CLC
ADC #1
.waveIndex TAX
LDA waveQuarter,X
BIT &79
BPL waveBase
EOR #255
CLC
ADC #1
.waveBase CLC
ADC #128
STA &74
EOR #255
TAX
AND #15
TAY
LDA waveLow,Y
STA &7B
TXA
LSR A
LSR A
LSR A
TAX
LDA &7A
LSR A
TAY
LDA #&88
BCC waveMask
LDA #&22
.waveMask STA &7D
TYA
LSR A
LSR A
LSR A
LSR A
LSR A
CLC
ADC waveHigh,X
STA &7C
TYA
ASL A
ASL A
ASL A
TAY
LDA (&7B),Y
ORA &7D
STA (&7B),Y
INC &7A
CLC
LDA &75
ADC &77
STA &75
LDA &76
ADC &78
STA &76
RTS
${table('waveQuarter', sine)}
${table('waveLow', low)}
${table('waveHigh', high)}
]
NEXT`;

const waveLab = `
REM F opens the plotter. Four samples per day plus the closing point.
DEF FNwaveLab$
LOCAL key$
waveActive%=TRUE
wavePick%=dateFocus%:IF wavePick%=0 wavePick%=1
waveCursor%=FALSE
PROCwaveReset
REPEAT
  PROCwaveReport
  key$=GET$
  IF key$>="a" AND key$<="z" key$=CHR$(ASC(key$)-32)
  CASE key$ OF
    WHEN "1","2","3":wavePick%=VAL(key$):PROCwaveReset
    WHEN "D":waveCursor%=NOT waveCursor%:PROCwaveReset
    WHEN "R":PROCwaveReset
    WHEN "N":IF wavePoint%<=waveSteps% PROCwavePair
    WHEN "P"
      IF wavePoint%>waveSteps% PROCwaveReset
      REPEAT
        PROCwavePair
      UNTIL wavePoint%>waveSteps%
  ENDCASE
UNTIL key$="Q" OR key$="F"
IF key$="F" waveActive%=FALSE
=key$

DEF PROCwaveReset
LOCAL phase%,step%
wavePeriod%=18+5*wavePick%:waveSteps%=4*wavePeriod%
waveStart%=0:IF waveCursor% waveStart%=datePointer%-dateOrigin%
phase%=INT((waveStart% MOD wavePeriod%)*65536/wavePeriod%+0.5)
step%=INT(65536/waveSteps%+0.5)
wavePoint%=0:waveMax%=0:waveMiss%=0:waveError%=0
waveBasic%=0:waveCpu%=0
?&74=0:?&75=phase% AND 255:?&76=phase% DIV 256
?&77=step% AND 255:?&78=step% DIV 256:?&7A=80-waveSteps% DIV 2
CLS:COLOUR 1
PRINT TAB(1,1);FNtr$("FIXED POINT    /    6 HOURS PER DOT","FESTKOMMA    /    6 STUNDEN JE PUNKT")
PRINT TAB(1,3);FNtr$("Period ","Periode ");STR$(wavePeriod%);FNtr$(" days   From day "," Tage   Ab Tag ");STR$(waveStart%)
COLOUR 2:PRINT TAB(1,5);FNtr$("BASIC line","BASIC-Linie")
COLOUR 3:PRINT TAB(20,5);FNtr$("6502 dots","6502-Punkte")
COLOUR 1
PRINT TAB(0,9);"176";TAB(0,15);"128";TAB(1,21);"80"
GCOL 0,1
MOVE 96,704:DRAW 104,704
MOVE 96,512:DRAW 104,512
MOVE 96,320:DRAW 104,320
PRINT TAB(1,26);FNtr$("N one dot   P plot rest   1-3 wave","N Punkt   P Rest zeichnen   1-3 Welle")
PRINT TAB(1,27);FNtr$("D start/cursor   R reset","D Start/Cursor   R neu")
PRINT TAB(1,29);FNtr$("F calendar   Q quit   Watch &74","F Kalender   Q Ende   Prüfe &74")
COLOUR 2
PRINT TAB(1,30);FNtr$("Try ADC #136 for ADC #128.","Teste ADC #136 für ADC #128.")
ENDPROC

DEF PROCwavePair
LOCAL x%,phase%
REM Independent reference in floating point. OR preserves existing dots.
phase%=(4*(waveStart% MOD wavePeriod%)+wavePoint%) MOD waveSteps%
waveBasic%=INT(128.5+48*SIN(2*PI*phase%/waveSteps%))
x%=4*(160-waveSteps%+2*wavePoint%)
GCOL 1,2
IF wavePoint%=0 PLOT 69,x%,4*waveBasic% ELSE DRAW x%,4*waveBasic%
CALL wavePlot%
waveCpu%=?&74
waveError%=ABS(waveBasic%-waveCpu%)
IF waveError%>waveMax% waveMax%=waveError%
IF waveError%<>0 waveMiss%+=1
wavePoint%+=1
ENDPROC

DEF PROCwaveReport
COLOUR 1
PRINT TAB(1,22);FNtr$("Dots ","Punkte ");STR$(wavePoint%);"/";STR$(waveSteps%+1);TAB(18,22);FNtr$("Different ","Abweichend ");STR$(waveMiss%);"  "
IF wavePoint%=0 THEN
  PRINT TAB(1,23);FNtr$("Press N or P to draw.","N oder P zum Zeichnen drücken.")
ELSE
  COLOUR 2:PRINT TAB(1,23);"BASIC Y ";STR$(waveBasic%);"       ";
  COLOUR 3:PRINT TAB(18,23);"6502 Y ";STR$(waveCpu%);"        "
  COLOUR 1:PRINT TAB(1,24);FNtr$("Error ","Fehler ");STR$(waveError%);" px    ";TAB(18,24);"Max ";STR$(waveMax%);" px"
ENDIF
ENDPROC
`;

export function waveComparison(source, change) {
    const listing = change(source, '        PROCdateKey(key$)', `        IF key$="F" OR key$="f" THEN
          key$=FNwaveLab$
        ELSE
          PROCdateKey(key$)
        ENDIF`);
    return change(listing, '"R edit dates   H crossings    Q quit","R Daten   H Nullstellen    Q Ende"',
        '"R dates   H zeros   F 6502   Q quit","R Daten   H Nullen   F 6502   Q Ende"') + waveLab;
}
