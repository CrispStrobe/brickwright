REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: welcome, activity browser and shared clock.
lang%=0
PROCmain
END

DEF PROCmain
LOCAL key$,choice$,choice%,quit%,returning%,switching%,info%
PROCmenuInit
REM Static integers survive CHAIN. Reserve S..Z for this collection only.
REM S = visited mask; T = guided position; U/Y = selection/page; Z = launcher; V/W/X = clock cookie/tick/seconds.
returning%=(Z%=&454C53)
REM A language change preserves progress but does not complete an activity.
switching%=(Z%=&454C54)
IF returning% OR switching% THEN
  IF U%>=0 AND U%<19 THEN
    menuSelection%=U%:menuPage%=FNmenuPage(U%)
    IF returning% S%=S% OR (1 << U%)
  ENDIF
ENDIF
IF NOT (returning% OR switching%) V%=0:T%=0:S%=0
Z%=0
PROCmenuPalette
IF switching% AND Y%<>-1 THEN
  REM On language switches Y holds the screen to resume, not a page number.
  IF Y%=-2 PROCtourIndex(1)
  IF Y%=-3 PROCtourIndex(15)
  IF Y%>=1 AND Y%<=18 PROCtourBrowse(Y%)
ELSE
  IF NOT returning% THEN
    key$=FNwelcomeKey$
    IF key$="q" OR key$="Q" THEN Z%=0:ON:ENDPROC
    IF FNmenuUpper$(key$)="G" PROCtourIndex(1)
  ELSE
    IF T%>0 AND T%<=18 THEN
      IF T%=14 OR T%=18 THEN
        T%=0:menuNotice$=FNtr$("Tour complete. Choose another activity.","Tour beendet. Was nun?")
      ELSE
        PROCtourBrowse(T%+1)
      ENDIF
    ENDIF
  ENDIF
ENDIF
quit%=FALSE
REPEAT
  PROCmenuPalette
  PROCmenuDraw
  choice$=FNmenuRead$
  IF choice$="Q" quit%=TRUE
  IF choice$="N" OR choice$="P" PROCmenuMove(9)
  IF choice$="T" PROCmenuSetClock
  IF choice$="L" OR choice$="EN" OR choice$="DE" THEN
    IF choice$<>menuLang$ PROCswitchLanguage(0)
    choice$=""
  ENDIF
  IF choice$="H" PROCmenuHelp
  IF choice$="G" PROCtourIndex(1)
  IF choice$="B" PROCtourIndex(15)
  IF LEFT$(choice$,1)="?" THEN
    info%=FNmenuChoice(MID$(choice$,2))
    IF LEN(choice$)=1 info%=menuSelection%+1
    IF info%>0 THEN
      key$=FNmenuInfo$(info%-1)
      choice$=""
      IF key$=CHR$(13) OR key$=" " choice$=STR$(info%)
    ELSE
      menuNotice$=FNtr$("Try ?3 or ?piano for activity help.","Hilfe mit ?3 oder ?piano.")
    ENDIF
  ENDIF
  choice%=FNmenuChoice(choice$)
  IF choice$="D" choice%=18
  IF choice%>0 THEN
    menuSelection%=choice%-1:menuPage%=FNmenuPage(menuSelection%)
    IF choice%=18 THEN
      key$=FNwelcomeKey$
      IF key$="q" OR key$="Q" quit%=TRUE
      IF FNmenuUpper$(key$)="G" PROCtourIndex(1)
    ELSE
      T%=0:Y%=menuPage%:U%=menuSelection%
      PROClaunch(menuNames$(menuSelection%))
    ENDIF
  ENDIF
  IF choice%=0 AND choice$<>"" AND INSTR("|N|P|T|H|Q|G|B|","|"+choice$+"|")=0 AND LEFT$(choice$,1)<>"?" menuNotice$=FNtr$("Unknown choice. Try a name, 1-19 or H.","Unbekannt. Name, 1-19 oder H eingeben.")
UNTIL quit%
Z%=0:V%=0:U%=0:Y%=0:T%=0:S%=0
CLS
COLOUR 3
PRINT FNtr$("Thanks for exploring Electron Starter.","Danke und bis zum nächsten Mal!")
PRINT FNtr$("Try changing a few lines next time.","Probier eigene Änderungen am Code.")
ON
ENDPROC

DEF PROCmenuInit
menuLang$=FNtr$("EN","DE")
menuOtherLanguage$=FNtr$("Deutsch","English")
menuPrefix$="":menuOther$="de-intro.bbc"
IF menuLang$="DE" menuPrefix$="de-":menuOther$="intro.bbc"
DIM menuNames$(18),menuNotes$(18),menuControls$(18),menuTry$(18),tourOrder%(18)
menuNames$(0)="clock":menuNotes$(0)=FNtr$("Hands, digits and a shared time","Eine Uhr mit Zeigern und Ziffern")
menuControls$(0)=FNtr$("1 hands. 2 digits. 3 both. L lesson.","1 Zeiger. 2 Ziffern. 3 beide. L Übung.")
menuTry$(0)=FNtr$("Set 23:59:55; watch midnight pass.","Starte um 23:59:55 und warte ab.")
menuNames$(1)="sketch":menuNotes$(1)=FNtr$("Draw in colour; undo and redo","In Farbe zeichnen und korrigieren")
menuControls$(1)=FNtr$("1-7 ink. 8 move. R mirror. G fill. H.","1-7 Farbe. 8 bewegen. R Achse. G füllt")
menuTry$(1)=FNtr$("Draw a house, undo a line, redo it.","Zeichne ein Haus. Teste U und Y.")
menuNames$(2)="piano":menuNotes$(2)=FNtr$("Play, record and replay a tune","Eine Melodie spielen und aufnehmen")
menuControls$(2)=FNtr$("Tab layout. 1 edit. 3 ear test. ? help","Tab Layout. 1 ändern. 3 Hörtest. ?")
menuTry$(2)=FNtr$("Play A S D F G. Return to replay.","Spiele A S D F G. Mit Enter abspielen.")
menuNames$(3)="marslander":menuNotes$(3)=FNtr$("Read the instruments, land safely","Instrumente lesen und sicher landen")
menuControls$(3)=FNtr$("Z/X rotate. Space puff. B burn. L log.","Z/X drehen. Leer kurz. B Schub. L Log.")
menuTry$(3)=FNtr$("T demo. E trek. M landing lab.","T Demo. E Tour. M Landelabor.")
menuNames$(4)="keyboard":menuNotes$(4)=FNtr$("Train the keys you find tricky","Schwierige Tasten gezielt üben")
menuControls$(4)=FNtr$("7 coach. 8 course. 9 stats. 0 custom.","7 Coach. 8 Kurs. 9 Bilanz. 0 Text.")
menuTry$(4)=FNtr$("9 then S plan, F fingers, H history.","9 dann S Plan, F Finger, H Verlauf.")
menuNames$(5)="dodgems":menuNotes$(5)=FNtr$("Outsmart a rival on two courses","Zwei Kurse und ein cleverer Gegner")
menuControls$(5)=FNtr$("P pause. J junction. U undo. H help.","P Pause. J Kreuzung. U zurück. H Hilfe")
menuTry$(5)=FNtr$("T J I L F finds the split. V swaps.","T J I L F zeigt den Abzweig. V tauscht")
menuNames$(6)="biorhythms":menuNotes$(6)=FNtr$("Explore dates and sine curves","Daten und Sinuskurven erkunden")
menuControls$(6)=FNtr$("Return demo. Arrows browse. 1-3 focus.","Enter Demo. Pfeile Datum. 1-3 Kurve.")
menuTry$(6)=FNtr$("Try 28/02/2000 and 01/03/2000.","Teste 28/02/2000 und 01/03/2000.")
menuNames$(7)="gomoku":menuNotes$(7)=FNtr$("Test a move or play five in a row","Züge prüfen und fünf bilden")
menuControls$(7)=FNtr$("L level. E test. Space place. V wins.","L Stufe. E Test. Leer setzt. V Siege.")
menuTry$(7)=FNtr$("Try T three times, then H and E.","Dreimal T, dann H und E drücken.")
menuNames$(8)="message":menuNotes$(8)=FNtr$("Learn the cassette controls","Den Kassettenrekorder bedienen")
menuControls$(8)=FNtr$("Space flip. L practise. Q finish.","Leer wenden. L üben. Q Ende.")
menuTry$(8)=FNtr$("In the lab, stop before you flip.","Im Labor vor dem Wenden anhalten.")
menuNames$(9)="patterns":menuNotes$(9)=FNtr$("Make a new kaleidoscope","Ein eigenes Kaleidoskop gestalten")
menuControls$(9)=FNtr$("F family. G guides. S save. B compare.","F Form. G Linien. S merken. B Tausch.")
menuTry$(9)=FNtr$("Type 34, F twice, D. Count the petals.","34, zweimal F, D. Zähle die Blätter.")
menuNames$(10)="bugzap":menuNotes$(10)=FNtr$("Aim, fire and build a hit streak","Zielen und Treffer in Serie landen")
menuControls$(10)=FNtr$("Z/X move. Space fire. C test. L log.","Z/X zielen. Leer feuern. C Test. L Log")
menuTry$(10)=FNtr$("T M relay. J steps. Enter advances.","T M Staffel. J Schritte. Enter weiter.")
menuNames$(11)="island":menuNotes$(11)=FNtr$("Explore waves and sail a course","Wellen erkunden und segeln")
menuControls$(11)=FNtr$("W waves. S sail. T wind. H help.","W Wellen. S segeln. T Wind. H Hilfe.")
menuTry$(11)=FNtr$("Pause, change the waves and step.","Pausiere und ändere die Wellen.")
menuNames$(12)="planets":menuNotes$(12)=FNtr$("Orbits, wire spheres and depth","Umlaufbahnen und Tiefe erkunden")
menuControls$(12)=FNtr$("J contact. V orbits. E ellipse. H help","J Kontakt. V Bahn. E Ellipse. H Hilfe")
menuTry$(12)=FNtr$("Try V, 4, E five times. Compare A, F.","V, 4, fünfmal E. Vergleiche A und F.")
menuNames$(13)="greeter":menuNotes$(13)=FNtr$("Teach and test a greeting","Begrüßungen erfinden und testen")
menuControls$(13)=FNtr$("T teach. L moods. D rules. P predict.","T lehren. L Laune. D Regeln. P raten.")
menuTry$(13)=FNtr$("Enter a name, then D to design rules.","Nach dem Namen D für eigene Regeln.")
menuNames$(14)="rivergame":menuNotes$(14)=FNtr$("Build a puzzle or solve five","Rätsel bauen oder fünf lösen")
menuControls$(14)=FNtr$("L lab. B guide. H hint. U undo.","L Labor. B Hilfe. H Tipp. U zurück.")
menuTry$(14)=FNtr$("D to design. K to enter a code.","D zum Bauen. K für einen Code.")
menuNames$(15)="turtle":menuNotes$(15)=FNtr$("Draw with commands and repeats","Mit Befehlen und Schleifen zeichnen")
menuControls$(15)=FNtr$("F/B steps. GRID or FREE. LIST shapes.","F/B Schritte. GRID/FREE. LIST Figuren.")
menuTry$(15)=FNtr$("A square: REPEAT 4 [F 140; L 90]","Quadrat mit REPEAT 4 [F 140; L 90]")
menuNames$(16)="solver":menuNotes$(16)=FNtr$("Build a maze; step through search","Ein Labyrinth bauen und lösen")
menuControls$(16)=FNtr$("T walk. Enter commands. G free. P run.","T gehen. G frei. Enter Befehle. P Weg.")
menuTry$(16)=FNtr$("Enter, then MAZE 7, then LAB.","Enter, dann MAZE 7, dann LAB.")
menuNames$(17)="intro":menuNotes$(17)=FNtr$("See the welcome demonstration","Die Sammlung kennenlernen")
menuControls$(17)=FNtr$("G tour. Space browse. L EN/DE. Q quit.","G Tour. Leer Auswahl. L EN/DE. Q Ende.")
menuTry$(17)=FNtr$("Press G then H for the first steps.","Drücke G und H für den Einstieg.")
menuNames$(18)="bye":menuNotes$(18)=FNtr$("Code your own farewell","Den Abschied selbst programmieren")
menuControls$(18)=FNtr$("L lab. N ideas. Space farewell.","L Labor. N Ideen. Leer Abschied.")
menuTry$(18)=FNtr$("In the lab edit, step, then run.","Im Labor ändern, testen und starten.")
REM Welcome at zero. Stops 1-14 follow the index. Book activities 15-18.
tourOrder%()=17,4,1,2,5,6,0,7,8,9,3,10,11,12,18,13,14,15,16
menuPage%=0:menuSelection%=0:menuNotice$=""
ENDPROC

DEF PROCmenuDraw
LOCAL index%,row%,group$
CLS
COLOUR 2:PRINT TAB(1,0);"ELECTRON STARTER"
COLOUR 2:PRINT TAB(20,0);menuLang$;"   L ";menuOtherLanguage$
COLOUR 3:PRINT TAB(1,1);FNtr$("19 activities to play, learn and edit","19 Programme zum Spielen und Lernen")
COLOUR 1:PRINT TAB(1,3);FNtr$("CHOOSE AN ACTIVITY             ","PROGRAMM WÄHLEN                ");menuPage%+1;"/2"
FOR index%=menuPage%*9 TO menuPage%*9+8+menuPage%
  row%=5+index%-menuPage%*9
  group$=FNtr$("Side A","Seite A")
  IF index%=3 OR (index%>=9 AND index%<=12) OR index%=18 group$=FNtr$("Side B","Seite B")
  IF index%>=13 AND index%<=16 group$=FNtr$("Book","Buch")
  IF index%=17 group$=FNtr$("Welcome","Start")
  COLOUR 3
  IF index%=menuSelection% THEN
    COLOUR 130:COLOUR 0
    PRINT TAB(0,row%);">";SPC(38)
  ENDIF
  PRINT TAB(1,row%);RIGHT$(" "+STR$(index%+1),2);"  ";FNmenuUpper$(menuNames$(index%))
  PRINT TAB(19,row%);group$
  IF (S% AND (1 << index%))<>0 PRINT TAB(30,row%);FNtr$("visited","besucht")
  COLOUR 128
NEXT
GCOL 0,1:LINE 32,506,1240,506
COLOUR 2:PRINT TAB(1,17);FNmenuUpper$(menuNames$(menuSelection%));FNtr$("     Tab for a challenge","     Tab zur Aufgabe")
COLOUR 3:PRINT TAB(1,19);menuNotes$(menuSelection%)
COLOUR 1:PRINT TAB(1,21);menuControls$(menuSelection%)
GCOL 0,1:LINE 32,284,1240,284
COLOUR 3:PRINT TAB(1,24);FNtr$("Arrows browse   Return play   Tab info","Pfeile Auswahl  Enter Start  Tab Info")
PRINT TAB(1,25);FNtr$("G tour   B book   H help   T clock","G Tour   B Buch   H Hilfe   T Uhr")
PRINT TAB(1,26);FNtr$("L language / Sprache   EN / DE","L Sprache / language   DE / EN")
COLOUR 1:PRINT TAB(1,27);FNtr$("Type name, number or Q then Return","Name, Nummer oder Q und dann Enter")
COLOUR 2:PRINT TAB(1,30);menuNotice$
menuNotice$=""
COLOUR 3
ENDPROC

DEF FNmenuPage(index%)
IF index%<9 =0
=1

DEF PROCmenuMove(delta%)
IF ABS(delta%)=9 THEN
  IF menuSelection%<9 THEN
    menuSelection%+=9
  ELSE
    menuSelection%-=9
    IF menuSelection%>8 menuSelection%=8
  ENDIF
ELSE
  menuSelection%=(menuSelection%+delta%+38) MOD 19
ENDIF
menuPage%=FNmenuPage(menuSelection%)
ENDPROC

DEF FNmenuRead$
LOCAL key$,text$,code%
text$=""
REPEAT
  PRINT TAB(1,29);LEFT$(text$+"_"+STRING$(37," "),38)
  key$=GET$:code%=ASC(key$)
  IF code%=136 OR code%=137 OR code%=138 OR code%=139 THEN
    IF code%=136 OR code%=137 PROCmenuMove(9)
    IF code%=138 PROCmenuMove(1)
    IF code%=139 PROCmenuMove(-1)
    text$="":PROCmenuDraw
  ENDIF
  IF code%=9 THEN ="?"+STR$(menuSelection%+1)
  IF code%=8 OR code%=127 THEN
    IF LEN(text$)>0 text$=LEFT$(text$,LEN(text$)-1)
  ENDIF
  IF code%>=32 AND code%<=126 AND LEN(text$)<36 text$+=key$
UNTIL code%=13 OR code%=10
text$=FNmenuTrim$(FNmenuUpper$(text$))
IF text$="" text$=STR$(menuSelection%+1)
=text$

DEF FNmenuChoice(text$)
LOCAL index%,choice%
text$=FNmenuTrim$(FNmenuUpper$(text$))
choice%=FNmenuNumber(text$)
IF choice%>0 THEN =choice%
FOR index%=0 TO 18
  IF text$=FNmenuUpper$(menuNames$(index%)) choice%=index%+1
NEXT
=choice%

DEF FNmenuTrim$(text$)
WHILE LEN(text$)>0 AND LEFT$(text$,1)=" "
  text$=MID$(text$,2)
ENDWHILE
WHILE LEN(text$)>0 AND RIGHT$(text$,1)=" "
  text$=LEFT$(text$,LEN(text$)-1)
ENDWHILE
=text$

DEF FNmenuInfo$(index%)
LOCAL key$
CLS
COLOUR 2:PRINT TAB(1,2);FNmenuUpper$(menuNames$(index%))
COLOUR 3:PRINT TAB(1,4);menuNotes$(index%)
COLOUR 1:PRINT TAB(1,7);FNtr$("CONTROLS","TASTEN")
COLOUR 3:PRINT TAB(1,9);menuControls$(index%)
IF index%=17 THEN
  PRINT TAB(1,11);FNtr$("Q exits from the welcome screen.","Q beendet das Programm am Start.")
ELSE
  PRINT TAB(1,11);FNtr$("Q returns here from the activity.","Q bringt dich zurück ins Menü.")
ENDIF
COLOUR 1:PRINT TAB(1,14);FNtr$("TRY THIS","PROBIER MAL")
COLOUR 3:PRINT TAB(1,16);menuTry$(index%)
COLOUR 1:PRINT TAB(1,19);FNtr$("EXPLORE THE CODE","SCHAU IN DEN CODE")
COLOUR 3:PRINT TAB(1,21);menuPrefix$;menuNames$(index%);".bas"
PRINT TAB(1,23);FNtr$("Change one number and run it again.","Ändere eine Zahl und starte erneut.")
COLOUR 2:PRINT TAB(1,27);FNtr$("Return/Space play. Any other key back.","Enter/Leer Start. Sonst zurück.")
key$=GET$
=key$

DEF PROCmenuHelp
LOCAL key$
CLS
COLOUR 2:PRINT TAB(1,2);FNtr$("YOUR FIRST FIVE MINUTES","DEINE ERSTEN FÜNF MINUTEN")
COLOUR 3
PRINT TAB(1,5);FNtr$("1  KEYBOARD: get comfortable typing.","1  KEYBOARD zum Tippenlernen")
PRINT TAB(1,8);FNtr$("2  SKETCH or PIANO: make something.","2  Malen mit SKETCH, Musik mit PIANO")
PRINT TAB(1,11);FNtr$("3  RIVERGAME: reason through a puzzle.","3  RIVERGAME zum Knobeln")
PRINT TAB(1,14);FNtr$("4  TURTLE: give the computer commands.","4  TURTLE folgt deinen Befehlen")
COLOUR 1:PRINT TAB(1,18);FNtr$("FIND YOUR WAY","SO FINDEST DU DICH ZURECHT")
COLOUR 3
PRINT TAB(1,20);FNtr$("Arrows browse; Return starts a program.","Pfeile zur Auswahl, Enter zum Start.")
PRINT TAB(1,22);FNtr$("Tab or ?piano shows an activity card.","Tab oder ?piano zeigt die Infokarte.")
PRINT TAB(1,24);FNtr$("Names and numbers work on either page.","Name oder Zahl geht auf jeder Seite.")
PRINT TAB(1,25);FNtr$("G cassette tour. B book. T set clock.","G Kassetten-Tour. B Buch. T Uhr.")
PRINT TAB(1,26);FNtr$("N/P turn page. D repeats the welcome.","N/P umblättern. D zum Startbild.")
PRINT TAB(1,27);FNtr$("Q in an activity returns to INTRO.","Q bringt dich zurück zu INTRO.")
COLOUR 2:PRINT TAB(1,29);FNtr$("Press any key to return to the menu.","Beliebige Taste zum Menü.")
key$=GET$
ENDPROC

DEF PROCmenuPalette
MODE 1
OFF
COLOUR 0,10,16,24
COLOUR 1,94,196,151
COLOUR 2,255,204,102
COLOUR 3,237,241,234
COLOUR 3
ENDPROC

DEF FNmenuNumber(text$)
LOCAL i%,digit%
IF LEN(text$)<1 OR LEN(text$)>2 THEN =0
FOR i%=1 TO LEN(text$)
  digit%=ASC(MID$(text$,i%,1))
  IF digit%<48 OR digit%>57 THEN =0
NEXT
digit%=VAL(text$)
IF digit%<1 OR digit%>19 THEN =0
=digit%

DEF FNmenuUpper$(text$)
LOCAL i%,code%,result$
IF LEN(text$)=0 THEN =""
result$=""
FOR i%=1 TO LEN(text$)
  code%=ASC(MID$(text$,i%,1))
  IF code%>=97 AND code%<=122 code%-=32
  result$+=CHR$(code%)
NEXT
=result$

DEF PROClaunch(name$)
LOCAL key$
ON ERROR LOCAL Z%=0:T%=0:PRINT TAB(0,30);FNtr$("Cannot load ","Fehler bei ");name$;FNtr$(". Press a key.",". Taste drücken.");:key$=GET$:ENDPROC
Z%=&454C53
CHAIN @dir$+"menu/"+menuPrefix$+name$+".bbc"
ENDPROC

DEF FNmenuClockValid(text$)
LOCAL i%,code%,valid%
IF LEN(text$)<>8 THEN =FALSE
IF MID$(text$,3,1)<>":" OR MID$(text$,6,1)<>":" THEN =FALSE
valid%=TRUE
FOR i%=1 TO 8
  IF i%<>3 AND i%<>6 THEN
    code%=ASC(MID$(text$,i%,1))
    IF code%<48 OR code%>57 valid%=FALSE
  ENDIF
NEXT
IF NOT valid% THEN =FALSE
=(VAL(LEFT$(text$,2))<24 AND VAL(MID$(text$,4,2))<60 AND VAL(RIGHT$(text$,2))<60)

DEF PROCmenuSetClock
LOCAL value$,minute$,second$
CLS
PRINT TAB(1,2);FNtr$("SET THE COLLECTION CLOCK","UHR DER SAMMLUNG STELLEN")
PRINT TAB(1,5);FNtr$("Enter HH:MM:SS, for example 14:30:00.","Uhrzeit als HH:MM:SS, z.B. 14:30:00.")
PRINT TAB(1,7);FNtr$("CLOCK keeps time while you explore.","CLOCK läuft beim Spielen weiter.")
PRINT TAB(1,9);FNtr$("Q cancels. Or enter just the hour,","Q bricht ab. Du kannst auch erst")
PRINT TAB(1,10);FNtr$("then minutes and seconds separately.","die Stunde eingeben, dann Min. / Sek.")
REPEAT
  PRINT TAB(1,12);SPC(38)
  PRINT TAB(1,12);
  ON:INPUT LINE value$:OFF
  IF FNmenuUpper$(value$)="Q" ENDPROC
  IF FNmenuField(value$,23) THEN
    minute$=FNmenuTimePart$(FNtr$("Minutes","Minuten"),16)
    IF minute$="" ENDPROC
    second$=FNmenuTimePart$(FNtr$("Seconds","Sekunden"),19)
    IF second$="" ENDPROC
    value$=RIGHT$("0"+value$,2)+":"+minute$+":"+second$
  ENDIF
  IF NOT FNmenuClockValid(value$) PRINT TAB(1,15);FNtr$("Use 00-23 hours and 00-59 min/sec.","Stunden 00-23 und Min. / Sek. 00-59.")
UNTIL FNmenuClockValid(value$)
X%=VAL(LEFT$(value$,2))*3600+VAL(MID$(value$,4,2))*60+VAL(RIGHT$(value$,2))
W%=TIME:V%=&434C4B
ENDPROC

DEF FNmenuField(text$,maximum%)
LOCAL i%
IF LEN(text$)<1 OR LEN(text$)>2 THEN =FALSE
FOR i%=1 TO LEN(text$)
  IF INSTR("0123456789",MID$(text$,i%,1))=0 THEN =FALSE
NEXT
=VAL(text$)<=maximum%

DEF FNmenuTimePart$(prompt$,row%)
LOCAL value$
REPEAT
  PRINT TAB(1,row%);SPC(38)
  PRINT TAB(1,row%);prompt$;" (0-59) ";
  ON:INPUT LINE value$:OFF
  IF FNmenuUpper$(value$)="Q" THEN =""
UNTIL FNmenuField(value$,59)
=RIGHT$("0"+value$,2)

DEF PROCswitchLanguage(resume%)
LOCAL key$
ON ERROR LOCAL Z%=0:PRINT TAB(1,30);FNtr$("Language unavailable. Press a key.","Sprache fehlt. Taste drücken.");:key$=GET$:ENDPROC
U%=menuSelection%:Y%=resume%:Z%=&454C54
CHAIN @dir$+menuOther$
ENDPROC

DEF FNwelcomeKey$
LOCAL key$
REPEAT
  PROCwelcome
  key$=FNmenuUpper$(GET$)
  IF key$="L" PROCswitchLanguage(-1)
  IF key$="B" PROCtourIndex(15)
UNTIL key$<>"L"
=key$

DEF PROCwelcome
LOCAL ring%,point%,angle,radius,x%,y%
CLS
GCOL 0,1
RECTANGLE 32,96,1216,896
RECTANGLE 44,108,1192,872
COLOUR 2
PRINT TAB(4,3);FNtr$("WELCOME TO ELECTRON STARTER","WILLKOMMEN BEI ELECTRON STARTER")
COLOUR 3
PRINT TAB(4,6);FNtr$("A keyboard. A screen. An idea.","Tastatur. Bildschirm. Eine Idee.")
FOR ring%=1 TO 9
  GCOL 0,1+(ring% MOD 3)
  radius=24+ring%*24
  FOR point%=0 TO 12
    angle=point%*PI/6+ring%*PI/36
    x%=640+radius*COS(angle)
    y%=520+radius*SIN(angle)
    IF point%=0 THEN MOVE x%,y% ELSE DRAW x%,y%
  NEXT
NEXT
SOUND 17,-8,53,2
SOUND 1,-8,69,2
SOUND 1,-8,81,3
COLOUR 2:PRINT TAB(4,23);menuLang$;"    L  ";menuOtherLanguage$
COLOUR 3:PRINT TAB(4,25);FNtr$("19 activities    Q exits","19 Programme     Q Ende")
PRINT TAB(4,27);FNtr$("G tour   B book   Space browse","G Tour   B Buch   Leer Auswahl")
ENDPROC

DEF PROCtourIndex(first%)
LOCAL i%,key$,last%,row%
last%=14
IF first%=15 last%=18
REPEAT
  CLS
  COLOUR 2
  IF first%=1 THEN
    PRINT TAB(1,1);FNtr$("CASSETTE TOUR    INTRO","KASSETTEN-TOUR    INTRO")
    COLOUR 1:PRINT TAB(1,3);FNtr$("SIDE A","SEITE A")
    PRINT TAB(1,13);FNtr$("SIDE B","SEITE B")
  ELSE
    PRINT TAB(1,1);FNtr$("BOOK TOUR    Four experiments","BUCH-TOUR    Vier Experimente")
  ENDIF
  FOR i%=first% TO last%
    row%=4+i%-first%
    IF first%=1 AND i%>=9 row%+=2
    COLOUR 3
    PRINT TAB(2,row%);RIGHT$("0"+STR$(i%-first%+1),2);"  ";FNmenuUpper$(menuNames$(tourOrder%(i%)))
    IF (S% AND (1 << tourOrder%(i%)))<>0 COLOUR 1:PRINT TAB(23,row%);FNtr$("visited","besucht")
  NEXT
  COLOUR 1:PRINT TAB(1,21);FNtr$("Try each activity at your own pace.","Nimm dir Zeit zum Ausprobieren.")
  COLOUR 3:PRINT TAB(1,22);FNtr$("Q in a program brings up the next.","Q führt zur nächsten Station.")
  PRINT TAB(1,23);FNtr$("Use Return too at a typing prompt.","Bei Texteingabe danach Enter.")
  IF first%=1 THEN
    IF V%=&434C4B THEN
      PRINT TAB(1,25);FNtr$("Clock running. T to change the time.","Die Uhr läuft. T zum Stellen.")
    ELSE
      PRINT TAB(1,25);FNtr$("T sets a time to check later in CLOCK.","T stellt die Uhr für CLOCK.")
    ENDIF
  ENDIF
  COLOUR 2:PRINT TAB(1,27);FNtr$("Space start   Q menu","Leer Start   Q Menü")
  IF first%=1 PRINT TAB(1,29);FNtr$("2 jump to side B","2 direkt zu Seite B");TAB(21,29);FNtr$("H first steps","H Einstieg")
  PRINT TAB(23,27);"L ";menuOtherLanguage$
  key$=FNmenuUpper$(GET$)
  IF key$="Q" ENDPROC
  IF key$="L" AND first%=1 PROCswitchLanguage(-2)
  IF key$="L" AND first%=15 PROCswitchLanguage(-3)
  IF key$="T" AND first%=1 PROCmenuSetClock
  IF key$="2" AND first%=1 PROCtourBrowse(9):ENDPROC
  IF key$="H" AND first%=1 PROCfirstTape
UNTIL key$=" " OR key$=CHR$(13)
PROCtourBrowse(first%)
ENDPROC

DEF PROCtourBrowse(stop%)
LOCAL first%,last%,key$,index%
first%=1:last%=14
IF stop%>=15 first%=15:last%=18
REPEAT
  index%=tourOrder%(stop%)
  PROCtourCard(stop%,first%,last%,index%)
  key$=FNmenuUpper$(GET$)
  IF key$="Q" OR key$="M" T%=0:ENDPROC
  IF key$="L" PROCswitchLanguage(stop%)
  IF key$="R" AND T%>=first% AND T%<=last% THEN
    stop%=T%:index%=tourOrder%(stop%):key$=CHR$(13)
  ENDIF
  IF key$=CHR$(13) OR key$=" " THEN
    U%=index%:Y%=FNmenuPage(index%):T%=stop%
    menuSelection%=U%:menuPage%=Y%
    PROClaunch(menuNames$(index%))
    ENDPROC
  ENDIF
  IF key$=CHR$(137) OR key$="N" stop%+=1
  IF key$=CHR$(136) OR key$="P" stop%-=1
  IF stop%>last% stop%=first%
  IF stop%<first% stop%=last%
UNTIL FALSE
ENDPROC

DEF PROCtourCard(stop%,first%,last%,index%)
LOCAL i%,part$,x%
CLS
part$=FNtr$("SIDE A","SEITE A")
IF stop%>=9 part$=FNtr$("SIDE B","SEITE B")
IF stop%>=15 part$=FNtr$("BOOK","BUCH")
COLOUR 1
PRINT TAB(1,1);part$;"    ";stop%-first%+1;FNtr$(" of "," von ");last%-first%+1
FOR i%=first% TO last%
  x%=44+(i%-first%)*84
  GCOL 0,1
  RECTANGLE x%,898,64,18
  IF (S% AND (1 << tourOrder%(i%)))<>0 RECTANGLE FILL x%,898,64,18
  IF i%=stop% GCOL 0,2:RECTANGLE FILL x%,890,64,34
NEXT
COLOUR 2:PRINT TAB(1,6);FNmenuUpper$(menuNames$(index%))
COLOUR 3:PRINT TAB(1,8);menuNotes$(index%)
COLOUR 1:PRINT TAB(1,11);FNtr$("KEYS","TASTEN")
COLOUR 3:PRINT TAB(1,12);menuControls$(index%)
COLOUR 1:PRINT TAB(1,15);FNtr$("TRY THIS","PROBIER MAL")
COLOUR 3
CASE index% OF
  WHEN 2:PRINT TAB(1,16);FNtr$("Play C V B N M. Return to replay.","Spiel C V B N M. Enter spielt es ab.")
  WHEN 15:PRINT TAB(1,16);FNtr$("GRID: F 3; R 90; F 5 reaches (6,4).","GRID mit F 3; R 90; F 5 bis (6,4).")
  OTHERWISE:PRINT TAB(1,16);menuTry$(index%)
ENDCASE
PRINT TAB(1,20);FNtr$("Q in the program ends this stop.","Q beendet die Station.")
IF T%>=first% AND T%<=last% PRINT TAB(1,22);FNtr$("R replay ","R wiederholt ");FNmenuUpper$(menuNames$(tourOrder%(T%)))
COLOUR 2:PRINT TAB(1,25);FNtr$("Return or Space to start","Enter/Leer zum Start")
COLOUR 3:PRINT TAB(1,27);FNtr$("Left/Right browse   Q menu","Links/Rechts blättern   Q Menü")
PRINT TAB(28,25);"L ";menuOtherLanguage$
PRINT TAB(1,29);FNtr$("Source  ","Quelle  ");menuPrefix$;menuNames$(index%);".bas"
ENDPROC

REM An optional tape lesson. M returns to the index at every decision.
DEF PROCfirstTape
LOCAL key$,manual%,i%,x%
CLS
COLOUR 2:PRINT TAB(1,1);FNtr$("FIRST STEPS    Who stops the tape?","EINSTIEG    Wer hält das Band an?")
GCOL 0,1:RECTANGLE 124,510,1032,360
FOR i%=0 TO 1
  x%=388+i%*504
  GCOL 0,1:CIRCLE x%,690,122
  GCOL 0,3:CIRCLE x%,690,96-i%*34
  GCOL 0,2:CIRCLE FILL x%,690,20
NEXT
GCOL 0,3:LINE 388,594,892,628
COLOUR 3:PRINT TAB(1,18);FNtr$("Some recorders let the computer","Bei manchen Rekordern konnte der")
PRINT TAB(1,19);FNtr$("start and stop the motor. Others","Computer den Motor steuern. Andere")
PRINT TAB(1,20);FNtr$("needed someone at the buttons.","musste man von Hand bedienen.")
COLOUR 1:PRINT TAB(1,23);FNtr$("1  I control the recorder","1  Ich bediene den Rekorder")
PRINT TAB(1,25);FNtr$("2  The computer controls it","2  Der Computer steuert ihn")
COLOUR 2:PRINT TAB(1,29);FNtr$("M index","M Übersicht")
REPEAT
  key$=FNmenuUpper$(GET$)
  IF key$="M" OR key$="Q" ENDPROC
UNTIL key$="1" OR key$="2"
manual%=(key$="1")
CLS
COLOUR 2:PRINT TAB(1,2);FNtr$("FIRST STEPS    A loading exercise","EINSTIEG    Laden üben")
COLOUR 3:PRINT TAB(1,6);FNtr$("INTRO is ready. If the tape keeps","INTRO ist da. Läuft das Band weiter,")
PRINT TAB(1,7);FNtr$("moving we may miss the next file.","verpassen wir die nächste Datei.")
IF manual% THEN
  COLOUR 1:PRINT TAB(1,10);FNtr$("Press S to stop the tape.","S hält das Band an.")
  REPEAT
    key$=FNmenuUpper$(GET$)
    IF key$="M" OR key$="Q" ENDPROC
  UNTIL key$="S"
ELSE
  COLOUR 1:PRINT TAB(1,10);FNtr$("The computer stops the motor.","Der Computer hält den Motor an.")
ENDIF
COLOUR 3:PRINT TAB(1,13);FNtr$("The tape can wait while we explore.","Das Band steht. Zeit zum Spielen!")
PRINT TAB(1,16);FNtr$("Q usually ends an activity. At a","Q beendet meist das Programm. Bei")
PRINT TAB(1,17);FNtr$("text prompt follow Q with Return.","Texteingaben folgt nach Q noch Enter.")
COLOUR 1:PRINT TAB(1,20);FNtr$("Practise now. Press Q.","Probier es aus. Drücke Q.")
COLOUR 2:PRINT TAB(1,29);FNtr$("M index","M Übersicht")
REPEAT
  key$=FNmenuUpper$(GET$)
  IF key$="M" ENDPROC
UNTIL key$="Q"
CLS
COLOUR 2:PRINT TAB(1,2);FNtr$("FIRST STEPS    The clock","EINSTIEG    Die Uhr")
COLOUR 3:PRINT TAB(1,7);FNtr$("Try 8:30 in the evening.","Stell die Uhr auf halb neun abends.")
PRINT TAB(1,10);FNtr$("8 + 12 gives 20 on a 24-hour clock.","8 + 12 ergibt 20 auf der 24-h-Uhr.")
PRINT TAB(1,12);FNtr$("Enter 20:30:00 or 20 then 30 then 0.","Tippe 20:30:00 oder 20, dann 30 und 0.")
PRINT TAB(1,15);FNtr$("At stop six, check how much time","Schau bei Halt sechs nach, wie viel")
PRINT TAB(1,16);FNtr$("has passed while you played.","Zeit seit dem Start vergangen ist.")
COLOUR 1:PRINT TAB(1,21);FNtr$("T set time    Space skip    M index","T Uhr    Leer weiter    M Übersicht")
REPEAT
  key$=FNmenuUpper$(GET$)
  IF key$="M" OR key$="Q" ENDPROC
UNTIL key$="T" OR key$=" "
IF key$="T" PROCmenuSetClock
CLS
COLOUR 2:PRINT TAB(1,2);FNtr$("FIRST STEPS    Next file","EINSTIEG    Nächste Datei")
COLOUR 3:PRINT TAB(1,8);FNtr$("Ready for KEYBOARD?","Bereit für KEYBOARD?")
IF manual% THEN
  COLOUR 1:PRINT TAB(1,12);FNtr$("P play the tape    M index","P Band starten    M Übersicht")
ELSE
  COLOUR 1:PRINT TAB(1,12);FNtr$("Space start motor    M index","Leer Motor starten    M Übersicht")
ENDIF
REPEAT
  key$=FNmenuUpper$(GET$)
  IF key$="M" OR key$="Q" ENDPROC
UNTIL (manual% AND key$="P") OR (NOT manual% AND key$=" ")
U%=tourOrder%(1):T%=1:Y%=FNmenuPage(U%)
menuSelection%=U%:menuPage%=Y%
PROClaunch(menuNames$(U%))
ENDPROC

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
