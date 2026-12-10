REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: a playable keyboard and a retained musical sketchbook.
lang%=0
PROCmain
END

DEF PROCmain
LOCAL key$
MODE 1
OFF
COLOUR 0,245,240,222
COLOUR 1,26,32,45
COLOUR 2,35,135,130
COLOUR 3,215,95,40
COLOUR 128
COLOUR 1
PROCpianoInit
IF Z%=&454C53 AND T%=3 pianoWide%=TRUE
PROCpianoDraw(-1)
REPEAT
  key$=INKEY$(1)
  PROCpianoAction(key$)
  IF pianoPlaying% PROCpianoPlayAt(TIME)
  PROCpianoSound
  IF pianoChanged% PROCpianoDraw(pianoLast%)
UNTIL pianoQuit%
SOUND OFF
ON
ENDPROC

DEF PROCpianoSound
REM Flush the piano voice to silence without closing/reopening the mixer.
IF pianoSilence% AND pianoSoundPitch%<0 SOUND 17,0,0,1
IF pianoSoundPitch%>=0 SOUND 17,-12,pianoSoundPitch%,FNpianoDuration
ENDPROC

DEF PROCpianoInit
REM The two staves are a movable 24-slot window on a 96-slot score.
DIM pianoScore%(95),pianoBackup%(95)
DIM pianoNotes%(23),pianoOctaves%(23),pianoLengths%(23)
pianoWide%=FALSE:pianoHelp%=FALSE:pianoLength%=1:pianoUnits%=1
pianoOctave%=4:pianoPrint%=TRUE:pianoTempo%=150
pianoQuit%=FALSE:pianoChanged%=TRUE
pianoInsert%=FALSE:pianoBlind%=FALSE:pianoSaved%=FALSE
PROCpianoClear
ENDPROC

DEF PROCpianoClear
pianoCount%=0:pianoDropped%=0:pianoTotal%=0:pianoCursor%=0
pianoMark%=-1:pianoLoop%=FALSE
pianoLast%=-1:pianoLastOctave%=pianoOctave%:pianoLastRest%=FALSE
pianoPlaying%=FALSE:pianoPlayIndex%=0:pianoActive%=-1
pianoSoundPitch%=-1:pianoChanged%=TRUE:pianoSilence%=TRUE
pianoClockStarted%=FALSE
ENDPROC

DEF PROCpianoAction(key$)
LOCAL note%,code%
pianoChanged%=FALSE:pianoSoundPitch%=-1:pianoSilence%=FALSE
IF LEN(key$)<>1 ENDPROC
key$=FNpianoUpper$(key$):code%=ASC(key$)
IF key$="Q" pianoQuit%=TRUE:pianoPlaying%=FALSE:pianoSilence%=TRUE:ENDPROC
IF pianoHelp% pianoHelp%=FALSE:pianoChanged%=TRUE:ENDPROC
IF key$="?" THEN
  PROCpianoStop:pianoHelp%=TRUE
  ENDPROC
ENDIF
IF code%=9 THEN
  pianoWide%=NOT pianoWide%:pianoChanged%=TRUE
  IF pianoWide% AND pianoOctave%<4 pianoOctave%=4
  ENDPROC
ENDIF
IF key$="[" OR code%=138 PROCpianoOctave(-1)
IF key$="]" OR code%=139 PROCpianoOctave(1)
IF key$="+" OR key$="=" PROCpianoTempo(10)
IF key$="-" PROCpianoTempo(-10)
IF key$="3" THEN
  PROCpianoStop
  pianoBlind%=NOT pianoBlind%
  IF pianoBlind% THEN PROCpianoLesson ELSE PROCpianoSeek(pianoCursor%)
  ENDPROC
ENDIF
IF pianoBlind% THEN
  IF key$="9" PROCpianoLesson:ENDPROC
  IF code%=8 OR code%=127 PROCpianoHint:ENDPROC
  IF code%=13 THEN
    IF pianoPlaying% THEN PROCpianoStop ELSE PROCpianoPlayStart
    ENDPROC
  ENDIF
  IF pianoTry%>pianoTo% ENDPROC
  IF key$=" " PROCpianoStop:PROCpianoGuess(-1):ENDPROC
  IF pianoWide% THEN
    note%=INSTR("ZSXCFVGBNJMK,L./:",key$)
    IF note%>0 PROCpianoStrike(note%-4)
  ELSE
    note%=FNpianoIndex(key$)
    IF note%>=0 PROCpianoStrike(note%)
  ENDIF
  ENDPROC
ENDIF
IF key$="5" PROCpianoRestore:ENDPROC
IF key$="6" PROCpianoMark:ENDPROC
IF key$="7" THEN
  IF pianoPlaying% THEN
    PROCpianoStop
  ELSE
    PROCpianoPlayStart:pianoLoop%=pianoPlaying%
  ENDIF
  ENDPROC
ENDIF
IF key$="1" PROCpianoSeek(0):ENDPROC
IF key$="9" PROCpianoSeek(pianoTotal%):ENDPROC
IF code%=136 PROCpianoSeek(pianoCursor%-1):ENDPROC
IF code%=137 PROCpianoSeek(pianoCursor%+1):ENDPROC
IF key$="R" pianoInsert%=NOT pianoInsert%:pianoChanged%=TRUE:ENDPROC
IF key$="8" OR key$="4" OR key$="2" PROCpianoLength(8 DIV VAL(key$)):ENDPROC
IF code%=8 OR code%=127 PROCpianoUndo:ENDPROC
IF key$="0" OR (NOT pianoWide% AND key$="C") THEN
  IF pianoTotal%>0 PROCpianoSave
  PROCpianoClear
  ENDPROC
ENDIF
IF key$=" " THEN
  pianoPlaying%=FALSE:pianoActive%=-1:pianoSilence%=TRUE
  pianoLast%=-1:pianoLastRest%=TRUE:pianoUnits%=pianoLength%
  PROCpianoStore(-1)
  pianoChanged%=TRUE
  ENDPROC
ENDIF
IF pianoWide% THEN
  IF key$="O" OR key$="P" pianoPrint%=(key$="P"):pianoChanged%=TRUE:ENDPROC
  note%=INSTR("ZSXCFVGBNJMK,L./:",key$)
  IF note%>0 PROCpianoStrike(note%-4):ENDPROC
ELSE
  IF key$="N" pianoPrint%=NOT pianoPrint%:pianoChanged%=TRUE:ENDPROC
  IF key$="Z" PROCpianoUndo:ENDPROC
  note%=FNpianoIndex(key$)
  IF note%>=0 PROCpianoStrike(note%):ENDPROC
ENDIF
IF key$="P" OR code%=13 THEN
  IF pianoPlaying% THEN
    PROCpianoStop
  ELSE
    PROCpianoPlayStart
  ENDIF
  pianoChanged%=TRUE:pianoSilence%=TRUE
ENDIF
ENDPROC

DEF PROCpianoStrike(note%)
LOCAL octave%
octave%=pianoOctave%
IF note%<0 note%+=12:octave%-=1
IF note%>12 note%-=12:octave%+=1
pianoPlaying%=FALSE:pianoActive%=-1:pianoSilence%=TRUE
pianoLastRest%=FALSE:pianoUnits%=pianoLength%
pianoLast%=note%:pianoLastOctave%=octave%
pianoSoundPitch%=FNpianoPitchAt(note%,octave%)
IF pianoBlind% THEN PROCpianoGuess(pianoSoundPitch%) ELSE PROCpianoStoreAt(note%,octave%)
pianoChanged%=TRUE
ENDPROC

DEF PROCpianoLesson
PROCpianoPlayStart
pianoTry%=pianoFrom%:pianoMiss%=0:pianoHints%=0
pianoReply$=FNtr$("Play the phrase back.","Spiele die Melodie nach.")
ENDPROC

DEF FNpianoTarget
LOCAL item%
item%=pianoScore%(pianoTry%)
=FNpianoPitchAt(item% MOD 16-1,item% DIV 16 MOD 16)

DEF PROCpianoGuess(pitch%)
LOCAL target%
target%=FNpianoTarget
IF pitch%=target% THEN
  pianoTry%+=1:pianoReply$=FNtr$("Right! Next sound?","Richtig! Was kommt jetzt?")
ELSE
  pianoMiss%+=1
  IF pitch%<target% THEN pianoReply$=FNtr$("Try higher.","Versuch es höher.") ELSE pianoReply$=FNtr$("Try lower.","Versuch es tiefer.")
  IF pitch%=-1 pianoReply$=FNtr$("Play a note.","Spiele einen Ton.")
  IF target%=-1 pianoReply$=FNtr$("Rest here. Press Space.","Pause. Drücke die Leertaste.")
ENDIF
ENDPROC

DEF PROCpianoHint
IF pianoTry%>pianoTo% ENDPROC
PROCpianoStop
PROCpianoSelect(pianoTry%)
pianoSoundPitch%=FNpianoTarget:pianoHints%+=1
pianoReply$=FNtr$("Listen for ","Achte auf ")+FNpianoLabel$(pianoLast%,pianoLastOctave%)
IF pianoLastRest% pianoReply$=FNtr$("Rest here. Press Space.","Pause. Drücke die Leertaste.")
ENDPROC

DEF PROCpianoOctave(change%)
pianoOctave%=pianoOctave%+change%
IF pianoOctave%<3 pianoOctave%=3
IF pianoWide% AND pianoOctave%<4 pianoOctave%=4
IF pianoOctave%>7 pianoOctave%=7
pianoChanged%=TRUE
ENDPROC

DEF PROCpianoTempo(change%)
pianoTempo%+=change%
IF pianoTempo%<40 pianoTempo%=40
IF pianoTempo%>240 pianoTempo%=240
pianoChanged%=TRUE
ENDPROC

DEF FNpianoTicks
REM TIME uses centiseconds: an eighth note is 3000 / beats per minute.
=3000*pianoUnits%/pianoTempo%

DEF FNpianoDuration
REM SOUND lasts in 1/20-second units. Round upward; the next grid boundary
REM flushes this voice, so adjacent notes and rests keep the exact grid.
=-INT(-600*pianoUnits%/pianoTempo%)

DEF PROCpianoStop
pianoPlaying%=FALSE:pianoLoop%=FALSE:pianoSilence%=TRUE
pianoSoundPitch%=-1:pianoActive%=-1:pianoChanged%=TRUE
PROCpianoWindow(pianoCursor%)
ENDPROC

DEF PROCpianoWindow(slot%)
LOCAL i%,item%
REM pianoDropped% counts slots to the left. Moving back recovers them.
IF slot%>=pianoTotal% slot%=pianoTotal%-1
IF slot%<0 slot%=0
IF slot%<pianoDropped% pianoDropped%=slot%
IF slot%>=pianoDropped%+24 pianoDropped%=slot%-23
pianoCount%=pianoTotal%-pianoDropped%
IF pianoCount%>24 pianoCount%=24
IF pianoCount%=0 ENDPROC
FOR i%=0 TO pianoCount%-1
  item%=pianoScore%(pianoDropped%+i%)
  pianoNotes%(i%)=item% MOD 16-1
  pianoOctaves%(i%)=item% DIV 16 MOD 16
  pianoLengths%(i%)=item% DIV 256
NEXT
ENDPROC

DEF PROCpianoSelect(slot%)
LOCAL i%
PROCpianoWindow(slot%)
pianoActive%=slot%:i%=slot%-pianoDropped%
pianoLast%=pianoNotes%(i%):pianoLastOctave%=pianoOctaves%(i%)
pianoLastRest%=(pianoLast%=-1):pianoUnits%=pianoLengths%(i%)
ENDPROC

DEF PROCpianoSeek(slot%)
PROCpianoStop
IF slot%<0 slot%=0
IF slot%>pianoTotal% slot%=pianoTotal%
pianoCursor%=slot%
IF slot%=pianoTotal% THEN
  pianoLast%=-1:pianoLastRest%=FALSE
  PROCpianoWindow(slot%)
  ENDPROC
ENDIF
PROCpianoSelect(slot%)
pianoSoundPitch%=FNpianoPitchAt(pianoLast%,pianoLastOctave%)
ENDPROC

DEF PROCpianoMark
PROCpianoStop
IF pianoMark%>=0 pianoMark%=-1:ENDPROC
IF pianoTotal%=0 ENDPROC
pianoMark%=pianoCursor%
IF pianoMark%=pianoTotal% pianoMark%-=1
ENDPROC

DEF PROCpianoSave
LOCAL i%
pianoSaved%=TRUE:pianoOldTotal%=pianoTotal%
pianoOldCursor%=pianoCursor%:pianoOldMark%=pianoMark%
IF pianoTotal%=0 ENDPROC
FOR i%=0 TO pianoTotal%-1
  pianoBackup%(i%)=pianoScore%(i%)
NEXT
ENDPROC

DEF PROCpianoRestore
LOCAL i%,temp%
IF NOT pianoSaved% ENDPROC
REM Swap so 5 works as redo too. A new edit replaces the saved state.
FOR i%=0 TO 95
  temp%=pianoBackup%(i%):pianoBackup%(i%)=pianoScore%(i%):pianoScore%(i%)=temp%
NEXT
temp%=pianoTotal%:pianoTotal%=pianoOldTotal%:pianoOldTotal%=temp%
temp%=pianoCursor%:pianoCursor%=pianoOldCursor%:pianoOldCursor%=temp%
temp%=pianoMark%:pianoMark%=pianoOldMark%:pianoOldMark%=temp%
PROCpianoSeek(pianoCursor%)
ENDPROC

DEF PROCpianoLength(units%)
pianoLength%=units%:pianoChanged%=TRUE
IF pianoCursor%=pianoTotal% OR NOT pianoPrint% ENDPROC
IF pianoScore%(pianoCursor%) DIV 256=units% ENDPROC
PROCpianoSave
pianoScore%(pianoCursor%)=pianoScore%(pianoCursor%) MOD 256+256*units%
PROCpianoSeek(pianoCursor%)
ENDPROC

DEF PROCpianoUndo
LOCAL i%
PROCpianoStop
IF pianoTotal%=0 ENDPROC
PROCpianoSave
IF pianoCursor%=pianoTotal% pianoCursor%-=1
pianoTotal%-=1:pianoMark%=-1
IF pianoCursor%<pianoTotal% THEN
  FOR i%=pianoCursor% TO pianoTotal%-1
    pianoScore%(i%)=pianoScore%(i%+1)
  NEXT
ENDIF
pianoLast%=-1:pianoLastRest%=FALSE
IF pianoCursor%<pianoTotal% PROCpianoSelect(pianoCursor%):ENDPROC
IF pianoTotal%>0 THEN PROCpianoSelect(pianoTotal%-1) ELSE PROCpianoWindow(0)
ENDPROC

DEF PROCpianoRecord(note%)
IF note%<0 OR note%>12 ENDPROC
PROCpianoStore(note%)
ENDPROC

DEF PROCpianoStore(note%)
PROCpianoStoreAt(note%,pianoOctave%)
ENDPROC

DEF PROCpianoStoreAt(note%,octave%)
LOCAL i%
IF NOT pianoPrint% OR note%< -1 OR note%>12 ENDPROC
REM Pack one slot in an integer. The low nibble is zero for a rest,
REM then 1..13 for notes. The second nibble stores the octave.
IF pianoInsert% OR pianoCursor%=pianoTotal% THEN
  IF pianoTotal%=96 ENDPROC
  PROCpianoSave
  IF pianoCursor%<pianoTotal% THEN
    FOR i%=pianoTotal% TO pianoCursor%+1 STEP -1
      pianoScore%(i%)=pianoScore%(i%-1)
    NEXT
  ENDIF
  pianoTotal%+=1
ELSE
  PROCpianoSave
ENDIF
pianoScore%(pianoCursor%)=note%+1+16*octave%+256*pianoLength%
pianoActive%=pianoCursor%:pianoCursor%+=1:pianoMark%=-1
PROCpianoWindow(pianoCursor%)
ENDPROC

DEF PROCpianoRange
LOCAL temp%
pianoFrom%=pianoCursor%:pianoTo%=pianoTotal%-1
IF pianoFrom%=pianoTotal% pianoFrom%=0
IF pianoMark%<0 ENDPROC
pianoFrom%=pianoMark%
IF pianoCursor%<pianoTotal% pianoTo%=pianoCursor%
IF pianoTo%<pianoFrom% temp%=pianoTo%:pianoTo%=pianoFrom%:pianoFrom%=temp%
ENDPROC

DEF PROCpianoPlayStart
PROCpianoRange
pianoPlaying%=(pianoTotal%>0):pianoLoop%=FALSE
pianoPlayIndex%=pianoFrom%:pianoActive%=-1:pianoSoundPitch%=-1
pianoClockStarted%=FALSE:pianoSilence%=TRUE:pianoChanged%=TRUE
ENDPROC

DEF PROCpianoPlayAt(now%)
LOCAL elapsed
pianoSoundPitch%=-1:pianoSilence%=FALSE
IF NOT pianoPlaying% ENDPROC
IF NOT pianoClockStarted% THEN
  pianoStartTick%=now%:pianoNextTick=0:pianoClockStarted%=TRUE
ENDIF
elapsed=FNpianoElapsed(now%,pianoStartTick%)
IF elapsed>=pianoNextTick THEN
  REM A stalled window slows the tune instead of firing a backlog of notes.
  IF elapsed-pianoNextTick>FNpianoTicks pianoNextTick=elapsed
  PROCpianoPlayStep
  REM Keep fractional ticks: 240 BPM alternates 12/13cs, without drift.
  pianoNextTick+=FNpianoTicks
ENDIF
ENDPROC

DEF PROCpianoPlayStep
pianoSoundPitch%=-1
IF NOT pianoPlaying% ENDPROC
IF pianoPlayIndex%>pianoTo% THEN
  IF NOT pianoLoop% PROCpianoStop:ENDPROC
  pianoPlayIndex%=pianoFrom%
ENDIF
PROCpianoSelect(pianoPlayIndex%)
pianoSilence%=TRUE
pianoSoundPitch%=FNpianoPitchAt(pianoLast%,pianoLastOctave%)
pianoPlayIndex%+=1:pianoChanged%=TRUE
ENDPROC

DEF FNpianoElapsed(now%,then%)
LOCAL elapsed
elapsed=now%-then%
IF elapsed<0 elapsed+=4294967296
=elapsed

DEF FNpianoIndex(key$)
LOCAL position%
IF LEN(key$)<>1 =-1
key$=FNpianoUpper$(key$)
position%=INSTR("AWSEDFTGYHUJK",key$)
IF position%=0 =-1
=position%-1

DEF FNpianoPitch(index%)
=FNpianoPitchAt(index%,4)

DEF FNpianoPitchAt(index%,octave%)
IF octave%=8 AND index%=1 =249
IF index%<0 OR index%>12 OR octave%<3 OR octave%>7 =-1
REM BBC SOUND pitch 53 is middle C; each semitone spans four pitch units.
=53+(octave%-4)*48+4*index%

DEF FNpianoName$(index%)
IF index%<0 OR index%>12 =""
=MID$(FNtr$("C C#D D#E F F#G G#A A#B C ","C C#D D#E F F#G G#A A#H C "),index%*2+1,2)

DEF FNpianoLabel$(index%,octave%)
LOCAL name$
name$=FNpianoName$(index%)
IF name$="" =""
IF RIGHT$(name$,1)=" " name$=LEFT$(name$,1)
IF index%=12 octave%+=1
=name$+STR$(octave%)

DEF FNpianoStep(index%)
IF index%<0 OR index%>12 =-1
=VAL(MID$("0011233445567",index%+1,1))

DEF FNpianoBlack(index%)
IF index%<0 OR index%>12 =FALSE
=(index%=1 OR index%=3 OR index%=6 OR index%=8 OR index%=10)

DEF PROCpianoDraw(note%)
LOCAL name$,state$
CLS
COLOUR 1
IF pianoHelp% PROCpianoGuide:ENDPROC
IF pianoBlind% PROCpianoTutor:ENDPROC
IF pianoWide% THEN
  PRINT TAB(0,0);FNtr$("P I A N O     Electron     Tab switch","P I A N O     Electron     Tab Wechsel")
  PRINT TAB(0,2);FNtr$("Up/Down octave  +/- tempo  P on O off","Auf/ab Oktave  +/- Tempo  P an O aus")
  PRINT TAB(0,3);FNtr$("Return play/stop  Space rest  0 clear","Enter Start/Stopp  Leer Pause  0 neu")
ELSE
  PRINT TAB(0,0);FNtr$("P I A N O     Studio       Tab switch","P I A N O     Studio       Tab Wechsel")
  PRINT TAB(0,2);FNtr$("Up/down octave  +/- tempo  N record","Auf/ab Oktave  +/- Tempo  N Aufnahme")
  PRINT TAB(0,3);FNtr$("P play/stop Space rest Z delete C wipe","P Start/Stopp Leer Pause Z weg C neu")
ENDIF
PRINT TAB(0,4);FNtr$("2/4/8 length  Backspace delete  ? help","2/4/8 Dauer  Rücktaste löscht  ? Hilfe")
PRINT TAB(0,5);FNtr$("1 first  9 end  Left/right edit  5 undo","1 Start 9 Ende  Links/rechts 5 zurück")
state$=FNtr$("OFF","AUS")
IF pianoPrint% state$=FNtr$("ON","AN")
PRINT TAB(0,6);"C";pianoOctave%;"  ";pianoTempo%;FNtr$(" BPM  Print "," BPM  Aufn. ");state$;"  ";pianoTotal%;"/96  1/";8 DIV pianoLength%
PROCpianoBar
PROCpianoStaves
COLOUR 1
IF pianoWide% THEN
  PROCpianoKeys("ZXCVBNM,./","S FG JKL :",note%)
  name$=FNtr$("C is the root. Z and X reach below it.","C ist der Grundton. Z und X darunter.")
ELSE
  PROCpianoKeys("ASDFGHJK","WE TYU  ",note%)
  name$=FNtr$("A W S E D F T G Y H U J K : play notes","A W S E D F T G Y H U J K zum Spielen")
ENDIF
IF note%>=0 name$=FNtr$("Note ","Ton ")+FNpianoLabel$(note%,pianoLastOctave%)+FNtr$("   Pitch ","   Tonhöhe ")+STR$(FNpianoPitchAt(note%,pianoLastOctave%))
IF pianoLastRest% name$=FNtr$("REST   1/","PAUSE   1/")+STR$(8 DIV pianoUnits%)
IF pianoPlaying% name$=FNtr$("Playing ","Spiele ")+STR$(pianoPlayIndex%)+"/"+STR$(pianoTotal%)+"  "+STR$(pianoTempo%)+FNtr$(" BPM  Return stops"," BPM  Enter stoppt")
PRINT TAB(0,30);name$
COLOUR 2
PRINT TAB(0,31);FNtr$("6 mark   7 loop   3 ear test   Q exit","6 Marke  7 Schleife  3 Hörtest  Q Ende");
ENDPROC

DEF PROCpianoTutor
COLOUR 2
PRINT TAB(0,0);FNtr$("PLAY BY EAR    3 score    Q finish","NACH GEHÖR    3 Noten    Q Ende")
COLOUR 1
IF pianoWide% THEN
  PRINT TAB(0,2);FNtr$("Electron    Tab switch    Up/down C","Electron    Tab Wechsel    Auf/ab C");pianoOctave%
  PROCpianoKeys("ZXCVBNM,./","S FG JKL :",-1)
ELSE
  PRINT TAB(0,2);FNtr$("Studio      Tab switch    Up/down C","Studio      Tab Wechsel    Auf/ab C");pianoOctave%
  PROCpianoKeys("ASDFGHJK","WE TYU  ",-1)
ENDIF
IF pianoTotal%=0 THEN
  PRINT TAB(2,9);FNtr$("Press 3 to return to the score.","Mit 3 zurück zu den Noten.")
  PRINT TAB(2,11);FNtr$("Record a few notes, then press 3.","Nimm ein paar Töne auf, dann 3.")
  ENDPROC
ENDIF
PRINT TAB(0,4);FNtr$("Return listen/stop    +/- ","Enter Start/Stopp    +/- ");pianoTempo%;" BPM"
PRINT TAB(0,5);FNtr$("Backspace hint    9 start again","Rücktaste Tipp    9 Neustart")
COLOUR 2
PRINT TAB(2,8);FNtr$("Correct ","Richtig ");pianoTry%-pianoFrom%;"/";pianoTo%-pianoFrom%+1
GCOL 0,2
RECTANGLE 64,696,1152,24
IF pianoTry%>pianoFrom% RECTANGLE FILL 64,696,1152*(pianoTry%-pianoFrom%) DIV (pianoTo%-pianoFrom%+1),24
COLOUR 1
PRINT TAB(2,11);FNtr$("Misses ","Fehler ");pianoMiss%;FNtr$("    Hints ","    Tipps ");pianoHints%
COLOUR 3
IF pianoPlaying% THEN
  PRINT TAB(2,14);FNtr$("Listen...","Hör zu...")
ELSE
  IF pianoTry%>pianoTo% THEN
    PRINT TAB(2,14);FNtr$("Phrase complete! 9 to try again.","Geschafft! 9 zum Wiederholen.")
  ELSE
    PRINT TAB(2,14);pianoReply$
  ENDIF
ENDIF
COLOUR 1
PRINT TAB(2,17);FNtr$("Match pitch and rests at any speed.","Töne und Pausen in deinem Tempo.")
PRINT TAB(2,18);FNtr$("Your score stays as you left it.","Deine Aufnahme bleibt erhalten.")
PRINT TAB(0,30);FNtr$("Space rest    3 return to the score","Leer Pause    3 zurück zu den Noten")
ENDPROC

DEF PROCpianoBar
LOCAL state$
COLOUR 2
state$=FNtr$("Add","Neu")
IF pianoCursor%<pianoTotal% THEN
  state$=FNtr$("Replace","Ändern")
  IF pianoInsert% state$=FNtr$("Insert","Einfügen")
  state$=state$+" "+STR$(pianoCursor%+1)
ENDIF
IF NOT pianoPrint% state$=FNtr$("Listen","Üben")
IF pianoPrint% AND pianoTotal%=96 AND (pianoCursor%=96 OR pianoInsert%) state$=FNtr$("Full","Voll")
IF pianoPlaying% THEN
  state$=FNtr$("Play","Abspiel")
  IF pianoLoop% state$=FNtr$("Loop","Schleife")
ENDIF
PRINT TAB(0,7);state$;
IF pianoCount%>0 PRINT "  ";pianoDropped%+1;"-";pianoDropped%+pianoCount%;
IF pianoMark%>=0 THEN
  PROCpianoRange
  PRINT "  * ";pianoFrom%+1;"-";pianoTo%+1;FNtr$("  6 reset","  6 aus")
ELSE
  IF pianoInsert% THEN PRINT FNtr$("   R replace","   R ersetzen") ELSE PRINT FNtr$("   R insert","   R einfügen")
ENDIF
ENDPROC

DEF PROCpianoStaves
LOCAL i%,row%,x%,y%,slot%
FOR row%=0 TO 1
  FOR i%=0 TO 4
    GCOL 0,2
    y%=680-row%*200+i%*12
    LINE 32,y%,1248,y%
  NEXT
NEXT
IF pianoCount%=0 THEN
  COLOUR 2
  PRINT TAB(3,12);FNtr$("Play notes or SPACE for a rest.","Leertaste setzt eine Pause.")
  PRINT TAB(3,18);FNtr$("Return plays. Backspace removes.","Enter spielt ab. Rücktaste löscht.")
  ENDPROC
ENDIF
PROCpianoRange
FOR i%=0 TO pianoCount%-1
  slot%=i%+pianoDropped%
  x%=80+(i% MOD 12)*96:y%=668-(i% DIV 12)*200
  pianoDrawUnits%=pianoLengths%(i%)
  IF pianoMark%>=0 AND slot%>=pianoFrom% AND slot%<=pianoTo% GCOL 0,2:RECTANGLE FILL x%-46,y%-97,92,4
  IF NOT pianoPlaying% AND slot%=pianoCursor% GCOL 0,3:RECTANGLE x%-47,y%-90,94,188
  PROCpianoScoreNote(pianoNotes%(i%),pianoOctaves%(i%),x%,y%,slot%=pianoActive%)
NEXT
ENDPROC

DEF PROCpianoKeys(white$,black$,note%)
LOCAL i%,x%,width%,start%,offset%,which%,letter$
width%=128:start%=128:offset%=0
IF pianoWide% width%=112:start%=80:offset%=-3
FOR i%=1 TO LEN(white$)
  x%=start%+(i%-1)*width%
  GCOL 0,1:RECTANGLE x%,100,width%-4,264
  VDU 5:MOVE x%+width%/2-16,136
  PRINT MID$(white$,i%,1);
  VDU 4
NEXT
which%=-100
IF note%>=0 which%=note%+(pianoLastOctave%-pianoOctave%)*12
FOR i%=1 TO LEN(white$)
  x%=start%+(i%-1)*width%
  IF offset%=which% GCOL 0,3:CIRCLE FILL x%+width%/2,178,18
  offset%+=1
  letter$=MID$(black$,i%,1)
  IF letter$<>" " THEN
    GCOL 0,1:RECTANGLE FILL x%+width%-38,228,72,136
    GCOL 0,0
    VDU 5:MOVE x%+width%-16,286:PRINT letter$;:VDU 4
    IF offset%=which% GCOL 0,3:CIRCLE FILL x%+width%-2,324,17
    offset%+=1
  ENDIF
NEXT
ENDPROC

DEF PROCpianoGuide
COLOUR 2
PRINT TAB(1,1);FNtr$("ONE TUNE, TWO KEYBOARDS","EINE MELODIE, ZWEI TASTATUREN")
COLOUR 1
PRINT TAB(1,4);FNtr$("Tab switches layouts, keeps the score.","Tab wechselt. Die Noten bleiben.")
PRINT TAB(1,6);"Studio     A S D F G H J K"
PRINT TAB(1,7);"Electron   C V B N M , . /"
PRINT TAB(1,8);FNtr$("Both rows play a C scale. Try them!","Beide Reihen spielen C-Dur.")
PRINT TAB(1,9);FNtr$("The dark keys add sharps in between.","Dunkle Tasten spielen erhöhte Töne.")
PRINT TAB(1,10);FNtr$("Up/down shifts the next octave.","Auf/ab wechselt die Oktave.")
PRINT TAB(1,11);FNtr$("O or N stops adding notes. P or N","O oder N beendet die Aufnahme.")
PRINT TAB(1,12);FNtr$("records again. 3 trains your ear.","P oder N nimmt auf. 3 übt das Gehör.")
COLOUR 2
PRINT TAB(1,14);FNtr$("EDIT A TUNE   96 slots, 24 in view","BEARBEITEN   96 Plätze, 24 sichtbar")
COLOUR 1
PRINT TAB(1,16);FNtr$("8 eighth   4 quarter   2 half note","8 Achtel   4 Viertel   2 Halbe")
PRINT TAB(1,17);FNtr$("Space adds a rest of the same length.","Leer setzt eine gleich lange Pause.")
PRINT TAB(1,18);FNtr$("Left/right selects. 1 first, 9 append.","Links/rechts wählt. 1 Anfang, 9 Ende.")
PRINT TAB(1,19);FNtr$("Play to replace. R inserts instead.","Spiele zum Ersetzen. R fügt ein.")
PRINT TAB(1,20);FNtr$("2/4/8 retimes a selected note.","2/4/8 ändert die Dauer der Auswahl.")
PRINT TAB(1,21);FNtr$("Backspace deletes. 5 undoes or redoes.","Rücktaste löscht. 5 zurück/vor.")
PRINT TAB(1,22);FNtr$("Return plays from here, 7 loops.","Enter spielt ab hier. 7 wiederholt.")
PRINT TAB(1,23);FNtr$("6 marks a start. Move to the end.","6 markiert den Start. Wähle das Ende.")
PRINT TAB(1,24);FNtr$("Try 1 6 Right Right 7. Return stops.","Teste 1 6 rechts rechts 7. Enter hält.")
PRINT TAB(1,25);FNtr$("6 clears the mark. 9 resumes adding.","6 hebt die Marke auf. 9 hängt an.")
PRINT TAB(1,26);FNtr$("Above B5 read the octave digit.","Über H5 gilt die Oktavziffer.")
COLOUR 2
PRINT TAB(1,28);FNtr$("Any key back   Q finish","Jede Taste zurück    Q Ende")
ENDPROC

DEF FNpianoStaff(index%,octave%)
LOCAL step%
step%=FNpianoStep(index%)
IF index%=12 octave%+=1:step%=0
IF octave%>5 octave%=5
=step%+(octave%-4)*7

DEF PROCpianoScoreNote(note%,octave%,x%,base%,active%)
LOCAL y%,step%,colour%,side%,i%
IF note%< -1 OR note%>12 ENDPROC
colour%=1
IF active% colour%=3
GCOL 0,colour%
IF active% AND pianoPlaying% RECTANGLE x%-47,base%-90,94,188
IF note%=-1 THEN
  CIRCLE FILL x%+10,base%+60,8
  LINE x%+16,base%+60,x%-4,base%+12
  LINE x%-4,base%+12,x%-12,base%+8
  VDU 5:MOVE x%-24,base%-60:PRINT "-";8 DIV pianoDrawUnits%;:VDU 4
  ENDPROC
ENDIF
step%=FNpianoStaff(note%,octave%):y%=base%+step%*6
GCOL 0,2
IF step%<=0 THEN
  FOR i%=0 TO step% STEP -2
    LINE x%-20,base%+6*i%,x%+20,base%+6*i%
  NEXT
ENDIF
IF step%>=12 LINE x%-20,base%+72,x%+20,base%+72
IF pianoDrawUnits%=4 THEN
  GCOL 0,0:CIRCLE FILL x%,y%,9
  GCOL 0,colour%:CIRCLE x%,y%,9
ELSE
  GCOL 0,colour%:CIRCLE FILL x%,y%,9
ENDIF
side%=1
IF step%>=6 side%=-1
LINE x%+9*side%,y%,x%+9*side%,y%+38*side%
IF pianoDrawUnits%=1 THEN
  LINE x%+9*side%,y%+38*side%,x%+9*side%+14,y%+26*side%
  LINE x%+9*side%+14,y%+26*side%,x%+9*side%+10,y%+16*side%
ENDIF
IF FNpianoBlack(note%) THEN
  LINE x%-26,y%-12,x%-26,y%+12
  LINE x%-36,y%-12,x%-36,y%+12
  LINE x%-42,y%-4,x%-20,y%-4
  LINE x%-42,y%+4,x%-20,y%+4
ENDIF
IF note%=12 octave%+=1
VDU 5
MOVE x%-12,base%-60
PRINT STR$(octave%);
VDU 4
ENDPROC

DEF PROCpianoNote(note%)
pianoDrawUnits%=1
PROCpianoScoreNote(note%,pianoOctave%,608,668,TRUE)
ENDPROC

DEF FNpianoUpper$(key$)
IF LEN(key$)<>1 =key$
IF ASC(key$)>=97 AND ASC(key$)<=122 =CHR$(ASC(key$)-32)
=key$

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
