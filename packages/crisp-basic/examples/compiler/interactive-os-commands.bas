REM Revision-5 host operations: OS commands, host strings, *CD.
PRINT ;~@platform%
PRINT @lib$
PRINT @tmp$
PRINT @usr$
PRINT @dir$
PRINT "[";@cmd$;"]"
*TEMPO 69
PRINT ;~@flags% AND &FFFF
*VOICE 0,0
*STEREO 1,0
*TIMER 250
*FX 15
*REFRESH OFF
PRINT ;~@flags% AND &FFFFFF
*REFRESH ON
PROCtry("FONT nosuchfont,12")
PROCtry("DISPLAY nosuch")
PROCtry("KEY 99")
PROCtry("CD nowhere")
PROCtry("HEX 7")
PROCtry("DEL missing")
PROCtry("RENAME missing other")
*MKDIR /tmp/oscmd
*CD /tmp/oscmd
OSCLI "SPOOL spool.txt"
PRINT "spooled"
*SPOOL
*CD
c$="MKDIR two":OSCLI c$
*CD two
OSCLI "CD"
*CD ..
PROCtry("RMDIR two")
PROCtry("RMDIR two")
PRINT "done"
END
DEF PROCtry(c$)
ON ERROR LOCAL PRINT ERR;" ";REPORT$:ENDPROC
OSCLI c$
PRINT "ok ";c$
ENDPROC
