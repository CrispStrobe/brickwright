// SPDX-License-Identifier: BSD-3-Clause
// The BASIC helper definitions are from CrispLib (MIT).
// See the provenance note in docs/CRISPLIB.md.

export const buttonLed = {
    id: 'debounced-button-led',
    title: {en: 'Debounce a button and drive an LED', de: 'Einen Taster entprellen und eine LED schalten'},
    description: {en: 'The LED follows GP3 after three matching samples 10 ms apart.',
        de: 'Die LED folgt GP3 nach drei gleichen Messungen im Abstand von 10 ms.'},
    circuitId: 'pico04-button',
    machine: 'pico',
    source: `PROCpinMode(3, "input")
PROCpinMode(15, "output")
state% = 0
FOR sample% = 1 TO 500
    previous% = state% MOD 2
    state% = FNcldebounce(state%, FNdigitalRead(3), 3)
    IF state% MOD 2 <> previous% THEN PROCdigitalWrite(15, state% MOD 2)
    PROCdelay(10)
NEXT sample%
PROCdigitalWrite(15, 0)
END

REM SPDX-License-Identifier: MIT
DEF FNcldebounce(state%, level%, samples%)
LOCAL stable%, count%
IF samples% < 1 OR samples% > 255 THEN =-1
IF state% < 0 OR state% >= samples% * 2 THEN =-1
IF level% <> 0 AND level% <> 1 THEN =-1
stable% = state% MOD 2
IF level% = stable% THEN =stable%
count% = state% DIV 2 + 1
IF count% = samples% THEN =level%
=count% * 2 + stable%`
};

export const dcMotor = {
    id: 'dc-motor-modes',
    title: {en: 'Drive, coast and brake a DC motor', de: 'Einen Gleichstrommotor antreiben, auslaufen lassen und bremsen'},
    description: {en: 'Use the Uno zoetrope circuit. D9 enables the H-bridge and D4/D5 select its direction.',
        de: 'Verwende die Uno-Zoetrop-Schaltung. D9 aktiviert die H-Brücke, D4/D5 wählen die Richtung.'},
    circuitId: 'arduino-sk-p10-zoetrope',
    machine: 'arduino-uno',
    source: `PROCpinMode(9, "output")
PROCpinMode(4, "output")
PROCpinMode(5, "output")
PRINT "Forward"
PROCclmotor(9, 4, 5, 1)
PROCdelay(300)
PRINT "Coast"
PROCclmotor(9, 4, 5, 0)
PROCdelay(100)
PRINT "Reverse"
PROCclmotor(9, 4, 5, 2)
PROCdelay(300)
PRINT "Brake"
PROCclmotor(9, 4, 5, 3)
PROCdelay(100)
PROCclmotor(9, 4, 5, 0)
END

REM SPDX-License-Identifier: MIT
DEF FNclmotorlevels(command%)
IF command% = 0 THEN =0
IF command% = 1 THEN =6
IF command% = 2 THEN =5
IF command% = 3 THEN =4
=-1

DEF PROCclmotor(enable%, inA%, inB%, command%)
LOCAL levels%
levels% = FNclmotorlevels(command%)
IF levels% = -1 THEN ERROR 100, "Unknown motor command"
PROCdigitalWrite(enable%, 0)
PROCdigitalWrite(inA%, (levels% DIV 2) MOD 2)
PROCdigitalWrite(inB%, levels% MOD 2)
IF levels% >= 4 THEN PROCdigitalWrite(enable%, 1)
ENDPROC`
};

export const dcMotorPwm = {
    id: 'dc-motor-pwm',
    title: {en: 'Change DC motor speed with PWM', de: 'Gleichstrommotordrehzahl per PWM ändern'},
    description: {en: 'Compare 25% and 75% duty on the Uno zoetrope H-bridge enable pin.',
        de: 'Vergleiche 25 % und 75 % Tastgrad am Enable-Pin der Uno-Zoetrop-H-Brücke.'},
    circuitId: dcMotor.circuitId,
    machine: dcMotor.machine,
    source: `PROCpinMode(9, "output")
PROCdigitalWrite(9, 0)
PROCpinMode(4, "output")
PROCpinMode(5, "output")
PROCdigitalWrite(4, 1)
PROCdigitalWrite(5, 0)

PRINT "25% duty"
PROCclpwm(9, 25, 20, 8)
PRINT "75% duty"
PROCclpwm(9, 75, 20, 8)
PROCdigitalWrite(4, 0)
END

REM SPDX-License-Identifier: MIT
DEF FNclpwmon(period%, duty%)
IF period% < 1 OR period% > 32767 THEN =-1
IF duty% < 0 OR duty% > 100 THEN =-1
=(period% DIV 100) * duty% + ((period% MOD 100) * duty% + 50) DIV 100

DEF PROCclpwm(pin%, duty%, period%, cycles%)
LOCAL high%, low%, cycle%
high% = FNclpwmon(period%, duty%)
IF high% < 0 THEN ERROR 100, "Invalid PWM period or duty"
IF cycles% < 1 OR cycles% > 32767 DIV period% THEN ERROR 100, "Invalid PWM run length"
low% = period% - high%
IF high% = 0 THEN
    PROCdigitalWrite(pin%, 0)
    PROCdelay(period% * cycles%)
ELSE
    IF low% = 0 THEN
        PROCdigitalWrite(pin%, 1)
        PROCdelay(period% * cycles%)
        PROCdigitalWrite(pin%, 0)
    ELSE
        FOR cycle% = 1 TO cycles%
            PROCdigitalWrite(pin%, 1)
            PROCdelay(high%)
            PROCdigitalWrite(pin%, 0)
            PROCdelay(low%)
        NEXT cycle%
    ENDIF
ENDIF
ENDPROC`
};
