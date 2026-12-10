REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: elapsed-time clock activity.
PROCmain
END

DEF PROCmain
LOCAL h%,m%,s%,shown%,key$
MODE 1
COLOUR 0,0
COLOUR 1,7
COLOUR 2,6
COLOUR 3,1
COLOUR 1
OFF
REPEAT
CLS
PRINT "CLOCK - set a time"
PRINT "Enter numbers, or Q to finish."
PRINT
h%=FNclockRead("Hours (0-23): ",23)
IF h%<0 ON:ENDPROC
m%=FNclockRead("Minutes (0-59): ",59)
IF m%<0 ON:ENDPROC
s%=FNclockRead("Seconds (0-59): ",59)
IF s%<0 ON:ENDPROC
PROCclockSet(h%,m%,s%,TIME)
shown%=-1
REPEAT
PROCclockAdvance(TIME)
IF clockSeconds%<>shown% PROCclockDraw:shown%=clockSeconds%
key$=FNclockUpper$(INKEY$(5))
UNTIL key$="Q" OR key$="R"
UNTIL key$="Q"
ON
ENDPROC

DEF FNclockValid(h%,m%,s%)
=(h%>=0 AND h%<24 AND m%>=0 AND m%<60 AND s%>=0 AND s%<60)

DEF FNclockDigits(value$,maximum%)
LOCAL i%,valid%,code%
valid%=(LEN(value$)>0 AND LEN(value$)<=2)
FOR i%=1 TO LEN(value$)
code%=ASC(MID$(value$,i%,1))
IF code%<48 OR code%>57 valid%=FALSE
NEXT
IF valid% IF VAL(value$)>maximum% valid%=FALSE
=valid%

DEF FNclockRead(prompt$,maximum%)
LOCAL value$,valid%
REPEAT
PRINT prompt$;
INPUT LINE value$
IF FNclockUpper$(value$)="Q" =-1
valid%=FNclockDigits(value$,maximum%)
IF NOT valid% PRINT "Use a whole number in the range."
UNTIL valid%
=VAL(value$)

DEF PROCclockSet(h%,m%,s%,tick%)
clockSeconds%=h%*3600+m%*60+s%
clockLastTick%=tick%
clockRemainder%=0
ENDPROC

DEF PROCclockAdvance(tick%)
LOCAL elapsed,total,whole%
elapsed=1.0*tick%-clockLastTick%
IF elapsed<0 elapsed=elapsed+4294967296
total=clockRemainder%+elapsed
whole%=INT(total/100)
clockRemainder%=total-whole%*100.0
clockSeconds%=(clockSeconds%+whole%) MOD 86400
clockLastTick%=tick%
ENDPROC

DEF FNclockTwo$(number%)
=RIGHT$("0"+STR$(number%),2)

DEF FNclockText$
=FNclockTwo$(clockSeconds% DIV 3600)+":"+FNclockTwo$((clockSeconds% DIV 60) MOD 60)+":"+FNclockTwo$(clockSeconds% MOD 60)

DEF PROCclockDraw
LOCAL i%,r%,angle,hours,minutes,seconds
CLS
COLOUR 1
PRINT TAB(0,0);"CLOCK - follow the hands"
PRINT TAB(0,2);"R reset time                   Q quit"
PRINT TAB(16,4);FNclockText$
GCOL 0,1
CIRCLE 640,480,296
FOR i%=0 TO 59
r%=280
IF i% MOD 5=0 r%=260
angle=2*PI*i%/60
MOVE 640+r%*SIN(angle),480+r%*COS(angle)
DRAW 640+290*SIN(angle),480+290*COS(angle)
NEXT
PRINT TAB(19,8);"12"
PRINT TAB(29,16);"3"
PRINT TAB(19,26);"6"
PRINT TAB(10,16);"9"
seconds=clockSeconds% MOD 60
minutes=(clockSeconds% DIV 60) MOD 60+seconds/60
hours=(clockSeconds% DIV 3600) MOD 12+minutes/60
PROCclockHand(hours*PI/6,155,1)
PROCclockHand(minutes*PI/30,230,2)
PROCclockHand(seconds*PI/30,250,3)
GCOL 0,1
CIRCLE FILL 640,480,9
PRINT TAB(0,29);"Short: hours   Long: minutes"
PRINT TAB(0,30);"Red hand: seconds"
ENDPROC

DEF PROCclockHand(angle,length%,colour%)
GCOL 0,colour%
MOVE 640,480
DRAW 640+length%*SIN(angle),480+length%*COS(angle)
ENDPROC

DEF FNclockUpper$(key$)
IF LEN(key$)<>1 =key$
IF ASC(key$)>=97 AND ASC(key$)<=122 =CHR$(ASC(key$)-32)
=key$
