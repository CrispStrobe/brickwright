// SPDX-License-Identifier: BSD-3-Clause
const lesson = (id, en, de, source) => ({
    id: `basic-calliope-mini-v1-${id}`, title: {en, de}, source: source.trim() + '\n',
    language: 'basic', machine: 'calliopemini', profile: 'source:calliope-mini-v1', kind: 'simulator'
});

export default [
    lesson('banner', 'Send a Calliope serial banner', 'Eine Calliope-Startmeldung senden', `
PRINT "CALLIOPE MINI READY"
PRINT "Ring pads P0 to P3"
END
`),
    lesson('echo', 'Read and echo a Calliope serial line', 'Eine serielle Zeile auf dem Calliope zurücksenden', `
INPUT LINE "Type a line";TEXT$
PRINT "Received"
PRINT TEXT$
PRINT ;LEN(TEXT$);" characters"
END
`),
    lesson('countdown', 'Count down on the Calliope console', 'Auf der Calliope-Konsole herunterzählen', `
FOR N%=3 TO 1 STEP -1
    PRINT N%
    PROCdelay(250)
NEXT N%
PRINT "GO"
END
`),
    lesson('command', 'Pulse P3 with a serial command', 'P3 mit einem seriellen Befehl pulsen', `
REM Send PULSE in the Controller serial console.
INPUT LINE "Command";COMMAND$
IF COMMAND$="PULSE" THEN
    PROCpinMode(3,"output")
    PROCdigitalWrite(3,1)
    PROCdelay(300)
    PROCdigitalWrite(3,0)
    PRINT "P3 pulse complete"
ELSE
    PRINT "Try PULSE"
ENDIF
END
`),
    lesson('pulse', 'Pulse ring pad P0', 'Einen Impuls auf Ringkontakt P0 ausgeben', `
REM Watch P0 in the Controller.
PROCpinMode(0,"output")
PROCdigitalWrite(0,1)
PROCdelay(500)
PROCdigitalWrite(0,0)
PRINT "P0 pulse complete"
END
`),
    lesson('chase', 'Chase across four ring pads', 'Die vier Ringkontakte der Reihe nach schalten', `
FOR PAD%=0 TO 3
    PROCpinMode(PAD%,"output")
    PRINT ;"P";PAD%
    PROCdigitalWrite(PAD%,1)
    PROCdelay(150)
    PROCdigitalWrite(PAD%,0)
NEXT PAD%
PRINT "Chase complete"
END
`),
    lesson('alternate', 'Alternate ring pads P0 and P3', 'Die Ringkontakte P0 und P3 abwechseln', `
PROCpinMode(0,"output")
PROCpinMode(3,"output")
FOR N%=1 TO 2
    PROCdigitalWrite(0,1)
    PROCdelay(150)
    PROCdigitalWrite(0,0)
    PROCdigitalWrite(3,1)
    PROCdelay(150)
    PROCdigitalWrite(3,0)
NEXT N%
PRINT "Alternation complete"
END
`),
    lesson('binary', 'Count in binary on the ring pads', 'An den Ringkontakten binär zählen', `
REM P0 is the least significant bit.
FOR PAD%=0 TO 3
    PROCpinMode(PAD%,"output")
NEXT PAD%
FOR N%=0 TO 9
    WEIGHT%=1
    FOR PAD%=0 TO 3
        BIT%=(N% DIV WEIGHT%) MOD 2
        PROCdigitalWrite(PAD%,BIT%)
        WEIGHT%=WEIGHT%*2
    NEXT PAD%
    PRINT N%
    PROCdelay(125)
NEXT N%
FOR PAD%=0 TO 3
    PROCdigitalWrite(PAD%,0)
NEXT PAD%
PRINT "Count complete"
END
`),
    lesson('pullup', 'Compare P1 input modes', 'Die Eingangsmodi an P1 vergleichen', `
REM Leave P1 unconnected in the simulator.
PROCpinMode(1,"input")
PRINT ;"Plain input: ";FNdigitalRead(1)
PROCpinMode(1,"input-pullup")
PROCdelay(300)
PRINT ;"Pull-up: ";FNdigitalRead(1)
PROCpinMode(1,"input")
PRINT ;"Plain again: ";FNdigitalRead(1)
END
`),
    lesson('readback', 'Toggle P2 and read it back', 'P2 umschalten und den Zustand lesen', `
PROCpinMode(2,"output")
FOR N%=1 TO 4
    PROCdigitalToggle(2)
    PRINT ;"P2 reads ";FNdigitalRead(2)
    PROCdelay(150)
NEXT N%
END
`),
    lesson('elapsed', 'Measure a ring-pad pulse', 'Einen Impuls am Ringkontakt messen', `
PROCpinMode(2,"output")
PROCdigitalWrite(2,1)
START%=FNmillis
PROCdelay(250)
PROCdigitalWrite(2,0)
PRINT ;"Elapsed ms: ";FNmillis-START%
END
`),
    lesson('select-pad', 'Choose a ring pad over UART', 'Einen Ringkontakt über UART wählen', `
INPUT "Pad number (0 to 3)";PAD%
IF PAD%<0 OR PAD%>3 THEN
    PRINT "Choose 0, 1, 2 or 3"
    END
ENDIF
PROCpinMode(PAD%,"output")
PROCdigitalWrite(PAD%,1)
PROCdelay(350)
PROCdigitalWrite(PAD%,0)
PRINT ;"P";PAD%;" pulse complete"
END
`)
];
