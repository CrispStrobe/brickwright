10REM SPDX-License-Identifier: BSD-3-Clause
20MODE 1:save%=@%:@%=0:n%=18
30VDU 19,1,6,0,0,0,19,2,3,0,0,0,23,1,0;0;0;0;
40A%=4:X%=1:Y%=0:old%=(USR(&FFF4) AND &FF00) DIV 256
50DIM num%(n%),id$(n%),note$(n%),tip$(n%)
60IF Z%<>&454C52 OR U%<1 OR U%>n% THEN R%=1:S%=0:T%=0:U%=1:V%=0
70Z%=0:PROCread:done%=FALSE
80IF T%>n% done%=TRUE:T%=0
90IF T%>0 U%=T%:GOTO 300
100PROCmenu:d$=""
110PRINT TAB(2,28);"> ";d$;"_  ";
120k%=FNkey
130IF k%=81 GOTO 500
140IF k%=76 R%=1-R%:PROCread:GOTO 100
150IF k%=71 T%=1:U%=1:GOTO 300
160IF k%=72 PROChelp:GOTO 100
170IF k%=138 OR k%=43 PROCmove(1):d$="":GOTO 110
180IF k%=139 OR k%=45 PROCmove(-1):d$="":GOTO 110
190IF k%=8 OR k%=127 THEN IF LEN(d$)>0 d$=LEFT$(d$,LEN(d$)-1):GOTO 110
200IF k%>=48 AND k%<=57 AND LEN(d$)<2 d$=d$+CHR$(k%)
210IF k%<>13 AND k%<>32 THEN 110
220IF d$="" GOTO 300
230sel%=0:FOR i%=1 TO n%:IF VAL(d$)=num%(i%) sel%=i%
240NEXT
250IF sel%=0 VDU 7:PRINT TAB(2,30);FNtr("Choose a listed number.","Nummer aus der Liste waehlen.");:d$="":GOTO 110
260U%=sel%
300PROCcard
310k%=FNkey
320IF k%=77 OR k%=27 T%=0:GOTO 100
330IF k%=81 GOTO 500
340IF k%<>13 AND k%<>32 THEN 310
350PROCleave:Z%=&454C53
360MODE 6:CHAIN file$
500Z%=0:R%=0:S%=0:T%=0:U%=0:V%=0:K%=0:W%=0
510PROCleave:MODE 6:END
530DEF PROCleave
540A%=4:X%=old%:Y%=0:CALL &FFF4:@%=save%
550VDU 23,1,1;0;0;0;
560ENDPROC
580DEF FNkey
590LOCAL k%:k%=GET:IF k%>=97 AND k%<=122 k%=k%-32
600=k%
620DEF FNtr(e$,g$)
630IF R%=1 =g$
640=e$
660DEF PROCread
670LOCAL i%,e$,g$:RESTORE
680FOR i%=1 TO n%
690READ num%(i%),id$(i%),e$,g$:note$(i%)=FNtr(e$,g$)
700READ e$,g$:tip$(i%)=FNtr(e$,g$)
710NEXT
720ENDPROC
740DEF PROChead
750CLS:COLOUR 129:COLOUR 0
760PRINT TAB(0,1);"  ELECTRON STARTER     BASIC II    ";FNtr("EN","DE");"  ";
770COLOUR 128:COLOUR 3
780ENDPROC
800DEF PROCmenu
810LOCAL i%,v%:PROChead:v%=0
820FOR i%=1 TO n%
830PROCrow(i%):IF (S% AND 2^(num%(i%)-1))<>0 v%=v%+1
870NEXT
880COLOUR 1:PRINT TAB(2,3);FNtr("CASSETTES   * visited ","KASSETTEN   * besucht ");v%;"/";n%
890PROCtip
900COLOUR 3:PRINT TAB(2,23);FNtr("Number or +/- then Return","Nummer oder +/- und Enter")
910PRINT TAB(2,25);FNtr("G  Guided tour     L  Deutsch","G  Rundgang       L  English")
920PRINT TAB(2,26);FNtr("H  Tape help       Q  Quit","H  Kassettenhilfe Q  Ende")
930IF done% PRINT TAB(2,30);FNtr("Tour complete!","Rundgang beendet!");:done%=FALSE
940ENDPROC
960DEF PROCcard
970PROChead:file$=FNtr("E","D")+LEFT$(id$(U%),9)
980COLOUR 1:PRINT TAB(2,4);FNtr("CASSETTE  ","KASSETTE  ");num%(U%);"   ";id$(U%)
990COLOUR 3:PRINT TAB(2,7);note$(U%)
1000PRINT TAB(2,9);tip$(U%)
1010COLOUR 2:IF T%>0 THEN 1060
1020PRINT TAB(2,13);FNtr("Insert the visit tape","Besuchskassette einlegen")
1030PRINT TAB(2,15);"visit/";FNtr("","de-");id$(U%);".uef"
1040PRINT TAB(2,17);FNtr("Rewind it. Keep auto-run off.","Zurueckspulen. Autostart aus.")
1050GOTO 1100
1060PRINT TAB(2,13);FNtr("GUIDED TOUR   ","RUNDGANG   ");T%;"/";n%
1070PRINT TAB(2,15);FNtr("Keep tour.uef mounted.","de-tour.uef eingelegt lassen.")
1080IF T%=1 PRINT TAB(2,17);FNtr("Rewind if already played.","Bei Wiederholung zurueckspulen.")
1100COLOUR 3:PRINT TAB(2,20);FNtr("Q in the activity reloads INTRO.","Q im Programm laedt INTRO.")
1110PRINT TAB(2,22);FNtr("Keep the tape in the drive.","Kassette im Geraet lassen.")
1120COLOUR 1:PRINT TAB(2,26);FNtr("Return  Load      M  Menu","Enter  Laden      M  Menue")
1130ENDPROC
1150DEF PROChelp
1160PROChead:COLOUR 2:PRINT TAB(2,4);FNtr("TWO WAYS TO PLAY","ZWEI WEGE ZUM START")
1170COLOUR 3:PRINT TAB(2,7);FNtr("G plays the tour in tape order.","G folgt der Reihenfolge auf Band.")
1180PRINT TAB(2,9);FNtr("Use tour.uef from the beginning.","de-tour.uef am Anfang einlegen.")
1190PRINT TAB(2,13);FNtr("For a single visit choose a number.","Fuer ein Programm Nummer waehlen.")
1200PRINT TAB(2,15);FNtr("Swap tapes at the next screen.","Erst im naechsten Bild wechseln.")
1210PRINT TAB(2,19);FNtr("Q ends a visit. For a text prompt","Q beendet den Besuch. Bei Eingaben")
1220PRINT TAB(2,20);FNtr("press Return after Q.","mit Enter bestaetigen.")
1230PRINT TAB(2,24);FNtr("Progress lasts until you quit.","Besuche bleiben bis zum Ende.")
1240COLOUR 1:PRINT TAB(2,28);FNtr("Any key  Menu","Taste  Menue")
1250k%=FNkey
1260ENDPROC
1300DEF PROCrow(i%)
1310LOCAL a$:a$=" ":IF (S% AND 2^(num%(i%)-1))<>0 a$="*"
1320COLOUR 3:IF i%=U% COLOUR 130:COLOUR 0
1330PRINT TAB(1,3+i%);a$;RIGHT$(" "+STR$(num%(i%)),2);"  ";id$(i%);SPC(12-LEN(id$(i%)));LEFT$(note$(i%)+STRING$(20," "),20);
1340COLOUR 128:COLOUR 3:ENDPROC
1360DEF PROCtip
1370COLOUR 2:PRINT TAB(2,22);LEFT$(tip$(U%)+STRING$(37," "),37);:COLOUR 3
1380ENDPROC
1400DEF PROCmove(step%)
1410LOCAL was%:was%=U%:U%=(U%+n%+step%-1) MOD n%+1
1420PROCrow(was%):PROCrow(U%):PROCtip
1430ENDPROC
2000DATA 3,"PIANO","Record a tune","Melodie aufnehmen","Play A S. P plays both notes back.","A S spielen. P spielt beide ab."
2010DATA 7,"BIORHYTHMS","Sine curves","Sinuskurven","Return for day 59. H explains it.","Enter fuer Tag 59. H erklaert ihn."
2020DATA 1,"CLOCK","Set the hands","Uhr stellen","Return for noon. Try 1, 2 and 3.","Enter fuer 12 Uhr. Teste 1, 2 und 3."
2030DATA 8,"GOMOKU","Five in a row","Fuenferreihe","T starts a puzzle. D W then Space.","T startet ein Raetsel. D W Leer."
2040DATA 9,"MESSAGE","Turn the tape","Seite wechseln","Space for side B. L for controls.","Leer fuer Seite B. L zum Ueben."
2050DATA 10,"PATTERNS","Design a fan","Faecher zeichnen","Type 12. S saves. F changes family.","12 tippen. S merkt sich das Bild."
2060DATA 4,"MARSLANDER","Land safely","Sicher landen","T for training. M for the lab.","T zum Ueben. M fuer das Labor."
2070DATA 11,"BUGZAP","Time a shot","Timing testen","Z and X move. Space fires.","Z und X bewegen. Leer zum Start."
2080DATA 12,"ISLAND","Catch a wave","Auf den Wellen","W opens the lab. K twice, Return.","W oeffnet das Labor. K K Enter."
2090DATA 13,"PLANETS","Find the moon","Mond finden","2 hides the moon. J for contact.","2 verbirgt den Mond. J zum Kontakt."
2100DATA 14,"GREETER","Teach a greeting","Begruessung","Enter a name. Try T to teach.","Namen eingeben. T zum Lehren."
2110DATA 15,"RIVERGAME","Cross the river","Fluss ueberqueren","H for a hint. U undoes a move.","H gibt Tipps. U nimmt zurueck."
2120DATA 5,"KEYBOARD","Typing coach","Tippen lernen","1 to type. Ctrl-I for menu. Q quits.","1 tippen. Ctrl-I Menue. Q beendet."
2130DATA 2,"SKETCH","Draw a picture","Bild zeichnen","B K K Return. U undoes. Y restores.","B K K Enter. U zurueck. Y vorwaerts."
2140DATA 6,"DODGEMS","Plan a turn","Kurven planen","J next junction. U rewind. L lab.","J zur Kreuzung. U zurueck. L Labor."
2150DATA 16,"TURTLE","Draw with commands","Zeichne mit Befehlen","GRID Return. F 3;R 90;F 5 Return.","GRID Enter. F 3;R 90;F 5 und Enter."
2160DATA 17,"SOLVER","Solve a maze","Labyrinth loesen","4 Return. Try LAB or RULE BEST.","4 Enter. LAB oder RULE BEST testen."
2170DATA 19,"BYE","Edit a farewell","Abschied gestalten","N for an idea. L opens the lab.","N zeigt Ideen. L fuer die Werkstatt."
