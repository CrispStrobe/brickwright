// SPDX-License-Identifier: BSD-3-Clause
// These listings fit the ATmega168P binary64 build's 16 KiB flash and
// 512-byte static SRAM budgets. The pin numbers follow the AVR GPIO mapping.
const lesson = (id, en, de, source, kind = 'simulator') => ({
    id: `basic-atmega168p-c99-${id}`, title: {en, de}, source: source.trim() + '\n',
    language: 'basic', machine: 'atmega168p', profile: 'source:atmega168p', kind,
    ...(kind === 'circuit' && {sketchBoardOutput: true, outputLed: 'd13'})
});

export default [
    lesson('ready', 'Print a serial startup banner', 'Eine serielle Startmeldung ausgeben', `
PRINT "ATMEGA168P READY"
PRINT "UART 9600"
END
`),
    lesson('integer', 'Add two integer counts', 'Zwei ganzzahlige Zählwerte addieren', `
REM Add the two integer literals directly to fit in the 16 KiB image.
PRINT 40 + 2
END
`),
    lesson('fraction', 'Print a fractional voltage', 'Eine Spannung mit Nachkommastellen ausgeben', `
REM This literal uses binary64 arithmetic; no sensor is needed.
PRINT 4.25
END
`),
    lesson('join-output', 'Join two parts on one output line', 'Zwei Ausgaben in einer Zeile verbinden', `
PRINT "STATUS ";
PRINT "READY"
END
`),
    lesson('classify', 'Classify a sample below a threshold', 'Einen Messwert unter einer Schwelle einordnen', `
IF 3 < 5 THEN PRINT "LOW" ELSE PRINT "HIGH"
END
`),
    lesson('skip-line', 'Skip a line with GOTO', 'Eine Zeile mit GOTO überspringen', `
10 GOTO 30
20 PRINT "SKIPPED"
30 PRINT "ARRIVED"
40 END
`),
    lesson('procedure', 'Print from a procedure', 'Aus einer Prozedur drucken', `
PROCbanner
END

DEF PROCbanner
    PRINT "IN PROCEDURE"
ENDPROC
`),
    lesson('delay', 'Mark the start and end of a delay', 'Beginn und Ende einer Wartezeit markieren', `
PRINT "BEGIN"
PROCdelay(200)
PRINT "FINISH"
END
`),
    lesson('serial-bytes', 'Send the letters AVR as character codes', 'AVR als Zeichencodes senden', `
VDU 65,86,82,13,10
END
`),
    lesson('hex', 'Display an integer in hexadecimal', 'Eine Ganzzahl hexadezimal anzeigen', `
PRINT "HEX ";
PRINT ~42
END
`),
    lesson('output-high', 'Drive PB5 high', 'PB5 auf High setzen', `
REM Wire an LED and series resistor from PB5 to GND.
PROCpinMode(13, "output")
PROCdigitalWrite(13, 1)
END
`, 'circuit'),
    lesson('pulse', 'Pulse PB5 for 250 milliseconds', 'Auf PB5 einen 250-ms-Impuls ausgeben', `
REM Wire an LED and series resistor from PB5 to GND.
PROCpinMode(13, "output")
PROCdigitalWrite(13, 1)
PROCdelay(250)
PROCdigitalWrite(13, 0)
END
`, 'circuit')
];
