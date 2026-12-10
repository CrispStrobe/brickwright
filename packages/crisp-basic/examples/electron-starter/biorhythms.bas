REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: a calendar for exploring periodic motion.
lang%=0
PROCmain
END

DEF PROCmain
LOCAL key$,birth%,reference%,quit%,demo%
MODE 1
COLOUR 0,14,18,31
COLOUR 1,235,239,244
COLOUR 2,80,215,180
COLOUR 3,255,184,76
COLOUR 128:COLOUR 1
birth%=FNdayNumber(1,1,2000):reference%=FNdayNumber(29,2,2000)
demo%=TRUE:quit%=FALSE
REPEAT
  dateFields%=FALSE
  birth%=FNreadDate(1,birth%,0,demo%)
  IF birth%<0 ENDPROC
  IF NOT dateSample% THEN
    IF reference%<birth% reference%=birth%
    reference%=FNreadDate(2,reference%,birth%,FALSE)
    IF reference%<0 ENDPROC
  ENDIF
  demo%=FALSE
  OFF
  PROCdateInit(birth%,reference%)
  IF dateFields% THEN
    IF NOT FNdateGuide THEN ON:ENDPROC
    dateReveal%=TRUE
  ENDIF
  REPEAT
    PROCdateDraw
    REPEAT
      key$=INKEY$(10)
    UNTIL key$<>""
    IF key$="j" OR key$="J" THEN
      datePointer%=FNreadDate(3,datePointer%,birth%,FALSE)
      IF datePointer%<0 ENDPROC
      OFF
    ELSE
      IF key$="H" OR key$="h" THEN
        IF NOT FNdateGuide THEN ON:ENDPROC
      ELSE
        PROCdateKey(key$)
      ENDIF
    ENDIF
    quit%=(key$="Q" OR key$="q")
  UNTIL quit% OR key$="r" OR key$="R"
  ON
UNTIL quit%
ENDPROC

DEF FNreadDate(field%,default%,birth%,demo%)
LOCAL date$,valid%,value%,message$,label$,parts%
label$=FNtr$("1 / Start date","1 / Startdatum")
IF field%=2 label$=FNtr$("2 / Reference date","2 / Stichtag")
IF field%=3 label$=FNtr$("Jump to a date","Zu einem Datum springen")
message$=""
REPEAT
  CLS
  COLOUR 2
  PRINT TAB(1,1);FNtr$("BIORHYTHMS    /    WAVES IN TIME","BIORHYTHMS    /    WELLEN UND ZEIT")
  COLOUR 1
  PRINT TAB(1,4);FNtr$("Three sine waves start at zero.","Drei Sinuskurven starten bei null.")
  PRINT TAB(1,5);FNtr$("How often does each return to zero?","Wann treffen sie wieder auf null?")
  PRINT TAB(1,7);FNtr$("A maths exercise. These waves cannot","Eine Matheaufgabe. Diese Kurven sagen")
  PRINT TAB(1,8);FNtr$("predict health or future events.","weder Gesundheit noch Zukunft voraus.")
  COLOUR 2
  PRINT TAB(1,11);label$
  COLOUR 1
  IF field%>1 PRINT TAB(1,13);"Start  ";FNdateLabel$(birth%)
  PRINT TAB(1,15);FNtr$("Type DD/MM/YYYY or eight digits.","TT/MM/JJJJ oder acht Ziffern tippen.")
  PRINT TAB(1,16);FNtr$("Or enter day, month and year one","Du kannst Tag, Monat und Jahr auch")
  PRINT TAB(1,17);FNtr$("at a time. Use years 0001 to 9999.","einzeln eingeben. Jahre 0001 bis 9999.")
  IF demo% THEN
    PRINT TAB(1,19);FNtr$("Return for the leap day example","Enter zeigt den Schalttag im Beispiel")
    PRINT TAB(1,20);FNtr$("01/01/2000 to 29/02/2000","01/01/2000 bis 29/02/2000")
  ELSE
    PRINT TAB(1,19);FNtr$("Return to keep ","Enter behält ");FNdateLabel$(default%)
  ENDIF
  COLOUR 3
  PRINT TAB(1,26);message$
  COLOUR 1
  PRINT TAB(1,30);FNtr$("Q + Return quits","Q und Enter beenden")
  PRINT TAB(1,23);
  ON
  INPUT LINE "> " date$
  dateSample%=(demo% AND date$="")
  IF date$="q" OR date$="Q" THEN =-1
  IF date$="" THEN =default%
  parts%=(LEN(date$)<=2 AND FNdateDigits(date$))
  IF parts% THEN
    date$=FNdateParts$(date$)
    IF date$="" THEN =-1
  ENDIF
  valid%=FNentryDate(date$)
  message$=FNtr$("Invalid date. Try DD/MM/YYYY.","Ungültiges Datum. Nutze TT/MM/JJJJ.")
  IF valid% THEN
    value%=FNdayNumber(dateDay%,dateMonth%,dateYear%)
    IF value%<birth% valid%=FALSE:message$=FNtr$("Use the start date or a later date.","Wähle ein Datum ab dem Starttag.")
  ENDIF
UNTIL valid%
IF parts% dateFields%=TRUE
=value%

DEF FNdateDigits(text$)
LOCAL i%
IF LEN(text$)=0 THEN =FALSE
FOR i%=1 TO LEN(text$)
  IF INSTR("0123456789",MID$(text$,i%,1))=0 THEN =FALSE
NEXT
=TRUE

DEF FNdateParts$(day$)
LOCAL month$,year$
IF VAL(day$)<1 OR VAL(day$)>31 THEN ="invalid"
PRINT TAB(1,24);
PRINT FNtr$("Month 1-12   ","Monat 1-12   ");:INPUT LINE "" month$
IF month$="Q" OR month$="q" THEN =""
IF LEN(month$)>2 OR NOT FNdateDigits(month$) THEN ="invalid"
IF VAL(month$)<1 OR VAL(month$)>12 THEN ="invalid"
PRINT TAB(1,25);
PRINT FNtr$("Year 1-9999  ","Jahr 1-9999  ");:INPUT LINE "" year$
IF year$="Q" OR year$="q" THEN =""
IF LEN(year$)>4 OR NOT FNdateDigits(year$) THEN ="invalid"
=RIGHT$("0"+day$,2)+"/"+RIGHT$("0"+month$,2)+"/"+RIGHT$("000"+year$,4)

DEF FNentryDate(text$)
IF LEN(text$)=8 text$=LEFT$(text$,2)+"/"+MID$(text$,3,2)+"/"+RIGHT$(text$,4)
=FNparseDate(text$)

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

DEF FNdateLabel$(ordinal%)
LOCAL low%,high%,middle%,month%,day%,days%
IF ordinal%<0 OR ordinal%>3652058 THEN =""
REM Find the last 1 January at or before the requested day.
low%=1:high%=10000
WHILE low%+1<high%
  middle%=(low%+high%) DIV 2
  IF FNdayNumber(1,1,middle%)<=ordinal% low%=middle% ELSE high%=middle%
ENDWHILE
day%=ordinal%-FNdayNumber(1,1,low%)+1
month%=1:days%=FNmonthDays(month%,low%)
WHILE day%>days%
  day%-=days%:month%+=1:days%=FNmonthDays(month%,low%)
ENDWHILE
=RIGHT$("0"+STR$(day%),2)+"/"+RIGHT$("0"+STR$(month%),2)+"/"+RIGHT$("000"+STR$(low%),4)

DEF FNwaveValue$(elapsed%,period%)
LOCAL hundredths%,sign$,value$
hundredths%=INT(100*FNcycle(elapsed%,period%)+0.5)
sign$="+"
IF hundredths%<0 sign$="-"
IF hundredths%=0 sign$=" "
hundredths%=ABS(hundredths%)
value$=STR$(hundredths% DIV 100)+"."+RIGHT$("0"+STR$(hundredths% MOD 100),2)
=sign$+value$

DEF PROCdateInit(birth%,reference%)
dateOrigin%=birth%:dateReference%=reference%:datePointer%=reference%
dateFocus%=0:dateSpan%=15:dateReveal%=FALSE
ENDPROC

DEF PROCdateKey(key$)
LOCAL code%,step%
IF LEN(key$)<>1 ENDPROC
code%=ASC(key$)
step%=0
IF code%=136 step%=-1
IF code%=137 step%=1
IF code%=138 step%=-7
IF code%=139 step%=7
IF key$="n" OR key$="N" THEN
  IF dateFocus%>0 step%=18+dateFocus%*5
ENDIF
IF code%=13 datePointer%=dateReference%
IF code%>=48 AND code%<=51 dateFocus%=code%-48
IF key$="Z" OR key$="z" THEN
  CASE dateSpan% OF
    WHEN 15:dateSpan%=7
    WHEN 7:dateSpan%=30
    OTHERWISE:dateSpan%=15
  ENDCASE
ENDIF
datePointer%+=step%
IF datePointer%<dateOrigin% datePointer%=dateOrigin%
IF datePointer%>3652058 datePointer%=3652058
ENDPROC

DEF FNnextZero$(origin%,pointer%,period%)
LOCAL halfDays%,ordinal%,part$
IF period%<1 THEN =""
REM Sine reaches zero after every half period. Odd periods include noon.
halfDays%=((2*(pointer%-origin%)) DIV period%+1)*period%
ordinal%=origin%+halfDays% DIV 2
IF ordinal%>3652058 THEN =FNtr$("Beyond 9999","Nach 9999")
part$=" 00:00"
IF halfDays% MOD 2 part$=" 12:00"
=FNdateLabel$(ordinal%)+part$

DEF FNdateGuide
LOCAL key$
CLS
COLOUR 2
PRINT TAB(1,1);FNtr$("HOW TO READ THE WAVES","SO LIEST DU DIE KURVEN")
COLOUR 1
PRINT TAB(1,4);FNtr$("From ","Von ");FNdateLabel$(dateOrigin%);FNtr$(" to "," bis ");FNdateLabel$(datePointer%)
PRINT TAB(1,5);FNtr$("Elapsed days   ","Vergangene Tage   ");datePointer%-dateOrigin%
PRINT TAB(1,8);FNtr$("A sine wave crosses zero twice in","Eine Sinuskurve geht pro Periode")
PRINT TAB(1,9);FNtr$("each cycle. Odd periods put some","zweimal durch null. Bei ungerader")
PRINT TAB(1,10);FNtr$("crossings halfway through a day.","Tageszahl auch genau mittags.")
PRINT TAB(1,13);FNtr$("Days   Old label    Next crossing","Tage   Alter Name   Nächste Null")
PRINT TAB(1,15);FNtr$("23     Physical     ","23     Körper       ");FNnextZero$(dateOrigin%,datePointer%,23)
COLOUR 2
PRINT TAB(1,17);FNtr$("28     Emotional    ","28     Gefühl       ");FNnextZero$(dateOrigin%,datePointer%,28)
COLOUR 3
PRINT TAB(1,19);FNtr$("33     Intellectual ","33     Verstand     ");FNnextZero$(dateOrigin%,datePointer%,33)
COLOUR 1
PRINT TAB(1,22);FNtr$("These historical labels describe","Die alten Namen geben eine Annahme")
PRINT TAB(1,23);FNtr$("a belief. The curves predict nothing","wieder. Die Kurven sagen nichts über")
PRINT TAB(1,24);FNtr$("about your body, feelings or skills.","Körper, Gefühle oder Können aus.")
COLOUR 2
PRINT TAB(1,28);FNtr$("Space plots the waves     Q quits","Leertaste zeichnet Kurven     Q Ende")
REPEAT
  key$=INKEY$(10)
UNTIL key$=" " OR key$=CHR$(13) OR key$="Q" OR key$="q" OR key$="h" OR key$="H"
=(key$<>"Q" AND key$<>"q")

DEF PROCcurves(elapsed%)
PROCdateInit(0,elapsed%)
PROCdateDraw
ENDPROC

DEF PROCdateDraw
LOCAL elapsed%,wave%,period%,x%,y%,first%,last%,offset%,hint$
elapsed%=datePointer%-dateOrigin%
first%=-dateSpan%:last%=dateSpan%
IF elapsed%<dateSpan% first%=-elapsed%
IF datePointer%+dateSpan%>3652058 last%=3652058-datePointer%
CLS
COLOUR 2
PRINT TAB(1,0);"BIORHYTHMS   /   ";MID$(FNtr$("MonTueWedThuFriSatSun","Mo.Di.Mi.Do.Fr.Sa.So."),1+3*(datePointer% MOD 7),3);" ";FNdateLabel$(datePointer%)
COLOUR 1
PRINT TAB(1,2);"Start ";FNdateLabel$(dateOrigin%);FNtr$("     Day ","     Tag ");elapsed%
PRINT TAB(0,6);"+1";TAB(1,12);"0";TAB(0,18);"-1"
GCOL 0,1
FOR x%=100 TO 1180 STEP 24
  MOVE x%,624:DRAW x%+4,624
NEXT
FOR y%=432 TO 816 STEP 24
  MOVE 640,y%:DRAW 640,y%+4
NEXT
FOR wave%=1 TO 3
  IF dateFocus%=0 OR dateFocus%=wave% THEN
    period%=18+wave%*5
    COLOUR wave%
    PRINT TAB(1+(wave%-1)*13,4);period%;"d ";FNwaveValue$(elapsed%,period%)
    GCOL 0,wave%
    FOR offset%=first% TO last%
      x%=640+offset%*540/dateSpan%
      y%=624+INT(192*FNcycle(elapsed%+offset%,period%))
      IF offset%=first% MOVE x%,y% ELSE DRAW x%,y%
      IF dateReveal% WAIT 1
    NEXT
    CIRCLE FILL 640,624+INT(192*FNcycle(elapsed%,period%)),10
  ENDIF
NEXT
dateReveal%=FALSE
COLOUR 1
IF first%=-dateSpan% PRINT TAB(1,20);FNdateLabel$(datePointer%+first%)
IF last%=dateSpan% PRINT TAB(29,20);FNdateLabel$(datePointer%+last%)
PRINT TAB(15,20);"+/-";dateSpan%;FNtr$(" days"," Tage")
COLOUR 2
hint$=FNtr$("1 2 3  Inspect one wave    0  Show all","1 2 3  Einzelne Kurve    0  Alle")
IF dateFocus%>0 THEN
  period%=18+dateFocus%*5
  hint$="Phase "+STR$(elapsed% MOD period%)+"/"+STR$(period%)+"   N +"+STR$(period%)+FNtr$(" days   0 all"," Tage   0 alle")
ENDIF
PRINT TAB(1,22);hint$
COLOUR 1
PRINT TAB(1,24);FNtr$("Left/Right -/+ day   Up/Down +/- week","Links/rechts -/+ Tag  Auf/ab +/- Woche")
PRINT TAB(1,25);FNtr$("J jump   Z zoom      Return reset day","J Sprung   Z Zoom   Enter Stichtag")
PRINT TAB(1,26);FNtr$("R edit dates   H crossings    Q quit","R Daten   H Nullstellen    Q Ende")
COLOUR 3
IF datePointer%=3652058 THEN
  PRINT TAB(1,28);FNtr$("At last day of year 9999.","Letzter Tag im Jahr 9999.")
ELSE
  IF datePointer%=dateOrigin% PRINT TAB(1,28);FNtr$("At start. Right moves forward.","Am Start. Nach rechts geht es weiter.")
ENDIF
COLOUR 1
PRINT TAB(1,30);FNtr$("Sine waves only. No health forecast.","Keine Vorhersage zur Gesundheit.")
ENDPROC

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
