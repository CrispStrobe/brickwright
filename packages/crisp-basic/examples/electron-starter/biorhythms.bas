REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: dates and sine curves.
PROCmain
END

DEF PROCmain
LOCAL birth%,reference%,quit%,key$
MODE 1
REPEAT
CLS
PRINT "BIORHYTHMS - a historical maths idea"
PRINT
PRINT "People once linked repeating curves"
PRINT "to events in their lives. These curves"
PRINT "do not predict health, ability or the"
PRINT "future. This is a date and sine demo."
PRINT
PRINT "Use DD/MM/YYYY, including zeroes."
PRINT "Years: 0001 to 9999. Q + Return exits."
PRINT
birth%=FNreadDate("Birth date")
IF birth%<0 THEN ENDPROC
REPEAT
reference%=FNreadDate("Reference date")
IF reference%<0 THEN ENDPROC
IF reference%<birth% THEN PRINT "Use a date on or after the birth date."
UNTIL reference%>=birth%
PROCcurves(reference%-birth%)
PRINT TAB(0,27);"The middle line is the reference day."
PRINT "Colours: 23, 28 and 33-day periods."
PRINT "R: new dates               Q: exit"
REPEAT
key$=INKEY$(10)
UNTIL key$="r" OR key$="R" OR key$="q" OR key$="Q"
quit%=(key$="q" OR key$="Q")
UNTIL quit%
ENDPROC

DEF FNreadDate(prompt$)
LOCAL date$,valid%
REPEAT
PRINT prompt$;" (DD/MM/YYYY):"
INPUT LINE date$
IF date$="q" OR date$="Q" THEN =-1
valid%=FNparseDate(date$)
IF NOT valid% THEN PRINT "That date is not valid. Please retry."
UNTIL valid%
=FNdayNumber(dateDay%,dateMonth%,dateYear%)

DEF FNparseDate(text$)
LOCAL i%,character%
IF LEN(text$)<>10 THEN =0
IF MID$(text$,3,1)<>"/" OR MID$(text$,6,1)<>"/" THEN =0
FOR i%=1 TO 10
IF i%<>3 AND i%<>6 THEN
character%=ASC(MID$(text$,i%,1))
IF character%<48 OR character%>57 THEN =0
ENDIF
NEXT
dateDay%=VAL(LEFT$(text$,2))
dateMonth%=VAL(MID$(text$,4,2))
dateYear%=VAL(RIGHT$(text$,4))
=FNdateValid(dateDay%,dateMonth%,dateYear%)

DEF FNleap(year%)
=(year% MOD 4=0) AND ((year% MOD 100<>0) OR (year% MOD 400=0))

DEF FNmonthDays(month%,year%)
IF month%<1 OR month%>12 THEN =0
IF month%=2 THEN =28-FNleap(year%)
IF month%=4 OR month%=6 OR month%=9 OR month%=11 THEN =30
=31

DEF FNdateValid(day%,month%,year%)
IF year%<1 OR year%>9999 THEN =0
IF month%<1 OR month%>12 THEN =0
IF day%<1 OR day%>FNmonthDays(month%,year%) THEN =0
=-1

DEF FNdayNumber(day%,month%,year%)
LOCAL previous%,total%,m%
IF NOT FNdateValid(day%,month%,year%) THEN =-1
previous%=year%-1
total%=365*previous%+previous% DIV 4-previous% DIV 100+previous% DIV 400+day%-1
m%=1
WHILE m%<month%
total%+=FNmonthDays(m%,year%)
m%+=1
ENDWHILE
=total%

DEF FNcycle(elapsed%,period%)
IF period%<1 THEN =0
=SIN(2*PI*(elapsed% MOD period%)/period%)

DEF PROCcurves(elapsed%)
LOCAL cycle%,period%,offset%,x%,y%
CLS
PRINT "BIORHYTHMS: sine-curve demonstration"
PRINT "Days between dates: ";elapsed%
PRINT "No prediction of health or events."
GCOL 0,3
MOVE 64,288:DRAW 1216,288:DRAW 1216,832:DRAW 64,832:DRAW 64,288
MOVE 64,560:DRAW 1216,560
MOVE 640,288:DRAW 640,832
FOR cycle%=1 TO 3
period%=18+cycle%*5
GCOL 0,cycle%
FOR offset%=-15 TO 15
x%=640+offset%*36
y%=560+INT(232*FNcycle(elapsed%+offset%,period%))
IF offset%=-15 THEN MOVE x%,y% ELSE DRAW x%,y%
NEXT
COLOUR cycle%
PRINT TAB((cycle%-1)*13,5);period%;" days"
NEXT
COLOUR 3
PRINT TAB(1,24);"-15 days";TAB(20,24);"0";TAB(29,24);"+15 days"
ENDPROC
