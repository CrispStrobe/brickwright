// SPDX-License-Identifier: BSD-3-Clause
const lesson = (id, en, de, source, kind = 'simulator') => ({
    id: `basic-esp8266-${id}`, title: {en, de}, source: source.trim() + '\n',
    language: 'basic', machine: 'esp8266', profile: 'source:esp8266', kind
});

export default [
    lesson('banner', 'Send a NodeMCU serial banner', 'Eine NodeMCU-Startmeldung senden', `
PRINT "NODEMCU READY"
PRINT "UART0 115200"
END
`),
    lesson('voltage', 'Report a fractional voltage', 'Eine Spannung mit Nachkommastellen ausgeben', `
REM This sample is a constant. No sensor is needed.
PRINT "Sample voltage"
PRINT 3.125
END
`),
    lesson('temperature', 'Convert three temperatures', 'Drei Temperaturen umrechnen', `
FOR C%=0 TO 20 STEP 10
    PRINT ;C%;" C = ";C% * 9 / 5 + 32;" F"
NEXT C%
END
`),
    lesson('samples', 'Average four stored samples', 'Vier gespeicherte Messwerte mitteln', `
DIM S%(3)
S%(0)=17
S%(1)=18
S%(2)=20
S%(3)=19
ACC%=0
FOR I%=0 TO 3
    ACC%=ACC%+S%(I%)
NEXT I%
PRINT ;"Mean ";ACC% / 4
END
`),
    lesson('field', 'Extract a device ID field', 'Ein Feld aus einer Gerätekennung lesen', `
ID$="ESP-042-A"
PRINT LEFT$(ID$,3)
PRINT MID$(ID$,5,3)
PRINT RIGHT$(ID$,1)
END
`),
    lesson('echo', 'Read a line over UART', 'Eine Zeile über UART lesen', `
INPUT LINE "Type a line";A$
PRINT "Received"
PRINT A$
PRINT ;LEN(A$);" bytes"
END
`),
    lesson('countdown', 'Count down on the serial console', 'Auf der seriellen Konsole herunterzählen', `
FOR I%=3 TO 1 STEP -1
    PRINT I%
    PROCdelay(150)
NEXT I%
PRINT "GO"
END
`),
    lesson('text-meter', 'Draw a text signal meter', 'Einen Signalbalken aus Zeichen zeichnen', `
FOR I%=2 TO 6 STEP 2
    PRINT STRING$(I%,"#")
NEXT I%
END
`),
    lesson('pulse', 'Pulse GPIO2 for 250 milliseconds', 'Auf GPIO2 einen 250-ms-Impuls ausgeben', `
REM Wire an LED and series resistor from GPIO2 to GND.
PROCpinMode(2,"output")
PROCdigitalWrite(2,1)
PROCdelay(250)
PROCdigitalWrite(2,0)
PRINT "Pulse complete"
END
`, 'circuit'),
    lesson('alternating', 'Alternate outputs GPIO4 and GPIO5', 'Die Ausgänge GPIO4 und GPIO5 abwechseln', `
REM Wire LEDs with series resistors from GPIO4 and GPIO5 to GND.
PROCpinMode(4,"output")
PROCpinMode(5,"output")
FOR N%=1 TO 3
    PROCdigitalWrite(4,1)
    PROCdigitalWrite(5,0)
    PROCdelay(100)
    PROCdigitalWrite(4,0)
    PROCdigitalWrite(5,1)
    PROCdelay(100)
NEXT N%
PROCdigitalWrite(5,0)
PRINT "Alternation complete"
END
`, 'circuit'),
    lesson('pullup', 'Sample a switch on GPIO12', 'Einen Schalter an GPIO12 abfragen', `
REM Wire a switch from GPIO12 to GND. An open switch reads high.
PROCpinMode(12,"input-pullup")
FOR I%=1 TO 3
    IF FNdigitalRead(12)=0 THEN PRINT "CLOSED" ELSE PRINT "OPEN"
    PROCdelay(125)
NEXT I%
END
`, 'circuit'),
    lesson('elapsed', 'Measure a GPIO pulse in milliseconds', 'Einen GPIO-Impuls in Millisekunden messen', `
PROCpinMode(2,"output")
START%=FNmillis
PROCdigitalWrite(2,1)
PROCdelay(120)
PROCdigitalWrite(2,0)
PRINT ;"Elapsed ms: ";FNmillis-START%
END
`, 'circuit')
];
