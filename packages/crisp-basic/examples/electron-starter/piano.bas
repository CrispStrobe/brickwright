REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: single-channel keyboard music activity.
PROCmain
END

DEF PROCmain
LOCAL key$,note%
MODE 1
COLOUR 0,0
COLOUR 1,7
COLOUR 2,6
COLOUR 3,3
COLOUR 1
OFF
PROCpianoDraw(-1)
REPEAT
key$=FNpianoUpper$(INKEY$(5))
note%=FNpianoIndex(key$)
IF note%>=0 SOUND 17,-12,FNpianoPitch(note%),4:PROCpianoDraw(note%)
UNTIL key$="Q"
SOUND OFF
ON
ENDPROC

DEF FNpianoIndex(key$)
LOCAL position%
IF LEN(key$)<>1 =-1
key$=FNpianoUpper$(key$)
position%=INSTR("AWSEDFTGYHUJK",key$)
IF position%=0 =-1
=position%-1

DEF FNpianoPitch(index%)
IF index%<0 OR index%>12 =-1
=100+4*index%

DEF FNpianoName$(index%)
IF index%<0 OR index%>12 =""
=MID$("C C#D D#E F F#G G#A A#B C ",index%*2+1,2)

DEF FNpianoStep(index%)
IF index%<0 OR index%>12 =-1
=VAL(MID$("0011233445567",index%+1,1))

DEF FNpianoBlack(index%)
IF index%<0 OR index%>12 =FALSE
=(index%=1 OR index%=3 OR index%=6 OR index%=8 OR index%=10)

DEF PROCpianoDraw(note%)
LOCAL i%,x%,y%,step%,white%,index%,name$
CLS
COLOUR 1
PRINT TAB(0,0);"PIANO - try a tune of your own"
PRINT TAB(0,2);"A W S E D F T G Y H U J K : C to C"
PRINT TAB(0,3);"One key at a time                Q quit"
FOR i%=0 TO 4
GCOL 0,1
MOVE 192,588+i%*32
DRAW 1088,588+i%*32
NEXT
IF note%>=0 PROCpianoNote(note%)
FOR white%=0 TO 7
x%=128+white%*128
GCOL 0,1
RECTANGLE FILL x%,144,120,280
NEXT
FOR index%=0 TO 12
step%=FNpianoStep(index%)
x%=128+step%*128
IF FNpianoBlack(index%) GCOL 0,0:RECTANGLE FILL x%+80,268,80,156
IF FNpianoBlack(index%) GCOL 0,2:RECTANGLE x%+80,268,80,156
NEXT
FOR index%=0 TO 12
step%=FNpianoStep(index%)
x%=128+step%*128
y%=186
IF FNpianoBlack(index%) x%=x%+60:y%=316
IF note%=index% GCOL 0,3:CIRCLE FILL x%+60,y%,18
NEXT
COLOUR 1
PRINT TAB(5,28);"A   S   D   F   G   H   J   K"
PRINT TAB(7,19);"W   E       T   Y   U"
name$="Play a key to light its note."
IF note%>=0 name$="Note "+FNpianoName$(note%)+"   Pitch "+STR$(FNpianoPitch(note%))
PRINT TAB(0,30);name$
ENDPROC

DEF PROCpianoNote(note%)
LOCAL y%,step%
step%=FNpianoStep(note%)
y%=556+step%*16
GCOL 0,3
IF step%<2 MOVE 568,556:DRAW 648,556
CIRCLE FILL 608,y%,16
MOVE 624,y%
DRAW 624,y%+106
IF FNpianoBlack(note%) PRINT TAB(17,INT((1024-y%)/32));"#"
ENDPROC

DEF FNpianoUpper$(key$)
IF LEN(key$)<>1 =key$
IF ASC(key$)>=97 AND ASC(key$)<=122 =CHR$(ASC(key$)-32)
=key$
