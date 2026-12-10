REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: a note about tape sides.
PROCmain
END

DEF PROCmain
LOCAL key$
MODE 6
PRINT "MESSAGE - turning the page"
PRINT
PRINT "A cassette stored programs in a long"
PRINT "sequence of sound. Finding the next"
PRINT "one could mean winding the tape and"
PRINT "listening for its recorded signal."
PRINT
PRINT "A collection could use both sides."
PRINT "A short message might ask its owner"
PRINT "to turn the cassette over before"
PRINT "loading the next part."
PRINT
PRINT "Press a key to continue, Q to exit."
key$=GET$
IF key$="q" OR key$="Q" THEN ENDPROC
CLS
PRINT "MESSAGE - a collection of files"
PRINT
PRINT "This new collection lives in files."
PRINT "There is no tape to wind or turn."
PRINT "INTRO shows the program menu."
PRINT
PRINT "You can inspect each BASIC source,"
PRINT "change a number, and run it again."
PRINT "Try keeping a copy before editing."
PRINT
PRINT "The pause is still useful: choose"
PRINT "what you would like to explore next."
PRINT
PRINT "Press any key to finish."
key$=GET$
ENDPROC
