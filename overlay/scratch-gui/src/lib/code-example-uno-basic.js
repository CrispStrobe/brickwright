// SPDX-License-Identifier: BSD-3-Clause
// The Uno runtime provides UART0, a millisecond clock and digital GPIO on D0–D13
// and A0–A5. These sources also compile for the identical bare ATmega328P.
const lesson = (id, en, de, source, kind = 'simulator') => ({
    id: `basic-uno-c99-${id}`, title: {en, de}, source: source.trim() + '\n',
    language: 'basic', machine: 'arduino-uno', machines: ['atmega328p'],
    profile: 'bbc-c99', kind
});

const unoBasic = [
    lesson('serial-banner', 'Send a two-line serial banner', 'Zwei Zeilen über die serielle Schnittstelle senden', `
REM Read the two lines in Controller Serial (9600 baud).
PRINT "UNO READY"
PRINT "SERIAL 9600"
END
`),
    lesson('fahrenheit', 'Convert Celsius to Fahrenheit', 'Celsius in Fahrenheit umrechnen', `
REM Convert four Celsius readings. Integer and real arithmetic work together.
FOR CELSIUS% = 0 TO 30 STEP 10
    FAHRENHEIT = CELSIUS% * 9 / 5 + 32
    PRINT ;CELSIUS%; " C = "; FAHRENHEIT; " F"
NEXT CELSIUS%
END
`),
    lesson('probe-average', 'Average four stored readings', 'Vier gespeicherte Messwerte mitteln', `
REM The array is 0-based. DIM SAMPLES%(3) reserves four elements.
DIM SAMPLES%(3)
SAMPLES%(0) = 21
SAMPLES%(1) = 19
SAMPLES%(2) = 22
SAMPLES%(3) = 24
ACC% = 0
FOR I% = 0 TO 3
    ACC% = ACC% + SAMPLES%(I%)
NEXT I%
PRINT ;"Average "; ACC% / 4
END
`),
    lesson('batch-id', 'Split a serial batch identifier', 'Eine serielle Chargennummer aufteilen', `
REM Read the board prefix, batch number and final revision as separate fields.
ID$ = "UNO-042-A"
PRINT LEFT$(ID$, 3)
PRINT MID$(ID$, 5, 3)
PRINT RIGHT$(ID$, 1)
END
`),
    lesson('voltage-alert', 'Classify sample voltages', 'Beispielspannungen einordnen', `
REM These test values come from the program, so the example needs no sensor.
FOR MV% = 3000 TO 4000 STEP 500
    PRINT ;MV%; " mV ";
    IF MV% < 3500 THEN PRINT "LOW" ELSE PRINT "OK"
NEXT MV%
END
`),
    lesson('barcode', 'Produce a short text barcode', 'Einen kurzen Textbarcode ausgeben', `
REM Repeatedly inspect the least significant bit and shift by division.
PATTERN% = 45
FOR I% = 1 TO 6
    IF PATTERN% MOD 2 = 1 THEN PRINT "|"; ELSE PRINT ".";
    PATTERN% = PATTERN% DIV 2
NEXT I%
PRINT
END
`),
    lesson('pulse', 'Pulse D13 for 250 milliseconds', 'D13 für 250 Millisekunden einschalten', `
REM Use the Uno's onboard LED. With a bare 328P, add an LED and resistor to PB5.
PROCpinMode(13, "output")
PROCdigitalWrite(13, 1)
PROCdelay(250)
PROCdigitalWrite(13, 0)
PRINT "Pulse complete"
END
`, 'circuit'),
    lesson('double-flash', 'Flash D13 twice using a procedure', 'D13 zweimal mit einer Prozedur blinken lassen', `
REM The procedure takes the on and off times in milliseconds.
PROCpinMode(13, "output")
PROCflash(80, 120)
PROCflash(200, 200)
PRINT "Two flashes complete"
END

DEF PROCflash(A%, B%)
    PROCdigitalWrite(13, 1)
    PROCdelay(A%)
    PROCdigitalWrite(13, 0)
    PROCdelay(B%)
ENDPROC
`, 'circuit'),
    lesson('alternating-leds', 'Alternate outputs D12 and D13', 'Die Ausgänge D12 und D13 abwechseln', `
REM Wire a second LED and resistor on D12 (PB4). D13 (PB5) is the onboard LED.
PROCpinMode(12, "output")
PROCpinMode(13, "output")
FOR J% = 1 TO 2
    PROCdigitalWrite(12, 0)
    PROCdigitalWrite(13, 1)
    PROCdelay(150)
    PROCdigitalWrite(12, 1)
    PROCdigitalWrite(13, 0)
    PROCdelay(150)
NEXT J%
PROCdigitalWrite(12, 0)
PROCdigitalWrite(13, 0)
PRINT "Alternation complete"
END
`, 'circuit'),
    lesson('read-output', 'Read back a digital output', 'Einen Digitalausgang zurücklesen', `
REM Read the physical pin level after setting its output latch.
PROCpinMode(13, "output")
PROCdigitalWrite(13, 1)
PRINT ;"After write: "; FNdigitalRead(13)
PROCdigitalToggle(13)
PRINT ;"After toggle: "; FNdigitalRead(13)
END
`, 'circuit'),
    lesson('button', 'Sample a button with the internal pull-up', 'Eine Taste mit internem Pull-up abfragen', `
REM Wire a button from D2 (PD2) to GND. Press it during the 1-second sampling window.
PROCpinMode(2, "input-pullup")
FOR SAMPLE% = 1 TO 5
    IF FNdigitalRead(2) = 0 THEN PRINT "PRESSED" ELSE PRINT "OPEN"
    PROCdelay(200)
NEXT SAMPLE%
END
`, 'circuit'),
    lesson('elapsed', 'Measure time between LED transitions', 'Zeit zwischen LED-Umschaltungen messen', `
REM FNmillis uses the Uno's millisecond clock. Inspect the reported elapsed time.
PROCpinMode(13, "output")
START% = FNmillis
PROCdigitalWrite(13, 1)
PROCdelay(120)
PROCdigitalWrite(13, 0)
PRINT ;"Elapsed ms: "; FNmillis - START%
END
`, 'circuit')
];

export default unoBasic;

// These lessons use digital numbers common to Uno, Nano and Mega.
export const avrBoardBasic = [['arduino-nano', 'NAN'], ['arduino-mega', 'MEG']].flatMap(([machine, prefix]) =>
    unoBasic.map(example => ({
        ...example,
        id: example.id.replace('basic-uno-', `basic-${machine}-`),
        machine,
        machines: [],
        profile: `source:${machine}`,
        source: example.source
            .replace('UNO READY', machine === 'arduino-nano' ? 'NANO READY' : 'MEGA READY')
            .replace('UNO-042-A', `${prefix}-042-A`)
            .replace("Use the Uno's onboard LED. With a bare 328P, add an LED and resistor to PB5.",
                'Use the onboard D13 LED.')
            .replace('D12 (PB4). D13 (PB5)', 'D12. D13')
            .replace('D2 (PD2)', 'D2')
            .replace("the Uno's millisecond clock", "the board's millisecond clock")
    })));
