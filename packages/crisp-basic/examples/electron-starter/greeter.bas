REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: a rule-based greeting toy.
PROCmain
END

DEF PROCmain
LOCAL name$,style%,greeting%,key$,quit%
MODE 6
style%=1:greeting%=0:quit%=0
CLS
PRINT "GREETER - a little conversation toy"
PRINT
PRINT "I follow a few written rules."
PRINT "I remember your name and style while"
PRINT "this program runs. I am not an AI."
PRINT
name$=FNaskName$
IF name$="" THEN ENDPROC
REPEAT
CLS
PRINT "GREETER"
PRINT
PROCgreet(name$,style%,greeting%)
PRINT
PRINT "Choose what happens next:"
PRINT "G  Another greeting"
PRINT "N  Change your name"
PRINT "S  Change the greeting style"
PRINT "Q  Finish"
REPEAT
key$=INKEY$(10)
UNTIL key$<>""
IF key$="q" OR key$="Q" THEN quit%=-1
IF key$="g" OR key$="G" THEN greeting%+=1
IF key$="n" OR key$="N" THEN
CLS:name$=FNaskName$
IF name$="" THEN quit%=-1
ENDIF
IF key$="s" OR key$="S" THEN
CLS
PRINT "1  Warm"
PRINT "2  Formal"
PRINT "3  Playful"
PRINT "Q  Finish"
REPEAT
key$=INKEY$(10)
UNTIL key$="1" OR key$="2" OR key$="3" OR key$="q" OR key$="Q"
IF key$="q" OR key$="Q" THEN quit%=-1 ELSE style%=VAL(key$)
ENDIF
UNTIL quit%
PRINT
PRINT "Your greetings end here. Goodbye!"
ENDPROC

DEF FNaskName$
LOCAL name$
REPEAT
PRINT "What name should I use?"
PRINT "Up to 24 letters. Q + Return exits."
INPUT LINE name$
name$=FNtrim$(name$)
IF name$="q" OR name$="Q" THEN =""
IF LEN(name$)>24 THEN PRINT "Please use a name of 24 letters or less."
IF LEN(name$)=0 THEN PRINT "Please enter a name."
UNTIL LEN(name$)>0 AND LEN(name$)<=24
=name$

DEF FNtrim$(text$)
WHILE LEN(text$)>0 AND LEFT$(text$,1)=" "
text$=MID$(text$,2)
ENDWHILE
WHILE LEN(text$)>0 AND RIGHT$(text$,1)=" "
text$=LEFT$(text$,LEN(text$)-1)
ENDWHILE
=text$

DEF PROCgreet(name$,style%,number%)
IF style%=1 THEN
PRINT "Hello, ";name$;"."
IF number% MOD 3=0 THEN PRINT "There is room here for a new idea."
IF number% MOD 3=1 THEN PRINT "Welcome back to our little screen."
IF number% MOD 3=2 THEN PRINT "I hope you find something fun to try."
ENDIF
IF style%=2 THEN
PRINT "Welcome, ";name$;"."
IF number% MOD 3=0 THEN PRINT "Your presence has been duly greeted."
IF number% MOD 3=1 THEN PRINT "Please accept this orderly welcome."
IF number% MOD 3=2 THEN PRINT "A pleasant session to you."
ENDIF
IF style%=3 THEN
PRINT "Make way for ";name$;"!"
IF number% MOD 3=0 THEN PRINT "The imaginary trumpets are ready."
IF number% MOD 3=1 THEN PRINT "A tiny parade marches across my rules."
IF number% MOD 3=2 THEN PRINT "Confetti made of commas is on its way."
ENDIF
ENDPROC
