// SPDX-License-Identifier: BSD-3-Clause
const boards = [
    {machine: 'stc12c5a16s2', pins: ['P1.0', 'P1.1', 'P1.2'], activeLow: true},
    {machine: 'stc15w408as', pins: ['P1.0', 'P1.1', 'P1.2'], activeLow: true},
    {machine: 'stc89c52', pins: ['P1.0', 'P1.1', 'P1.2'], activeLow: true},
    {machine: 'atmega328p', pins: ['D13', 'D12', 'D11']},
    {machine: 'esp8266', pins: ['GP2', 'GP4', 'GP5'], activeLow: true},
    {machine: 'eater6502', machines: ['eater6502', 'w65c02'], pins: ['PB0', 'PB1', 'PB2'], circuitId: 'eater6502-blink'}
];

const examples = [
    ['power-light', 'Light a status LED', 'Eine Status-LED einschalten', 1, `WHEN flag clicked:
  turn on led1`],
    ['pulse', 'Send one timed pulse', 'Einen Zeitimpuls senden', 1, `WHEN flag clicked:
  turn on led1
  wait 0.3 seconds
  turn off led1`],
    ['double-flash', 'Flash twice with a pause', 'Mit Pause zweimal blinken', 1, `WHEN flag clicked:
  REPEAT 2:
    turn on led1
    wait 0.2 seconds
    turn off led1
    wait 0.2 seconds`],
    ['duty-cycle', 'Compare a short ON and long OFF time', 'Kurze Ein- und lange Aus-Zeit vergleichen', 1, `WHEN flag clicked:
  FOREVER:
    turn on led1
    wait 0.1 seconds
    turn off led1
    wait 0.4 seconds`],
    ['toggle', 'Change an output with toggle', 'Einen Ausgang mit toggle umschalten', 1, `WHEN flag clicked:
  turn off led1
  toggle led1
  wait 0.4 seconds
  toggle led1`],
    ['alarm', 'Use a subroutine for a warning light', 'Eine Warnleuchte mit einem Unterprogramm steuern', 1, `DEFINE flash:
  turn on led1
  wait 0.15 seconds
  turn off led1
  wait 0.1 seconds

WHEN flag clicked:
  flash
  wait 0.5 seconds
  flash`],
    ['selector', 'Choose an LED using a comparison', 'Mit einem Vergleich eine LED auswählen', 2, `GLOBAL level

WHEN flag clicked:
  set level to 3
  IF level > 2 THEN:
    turn on led1
    turn off led2
  ELSE:
    turn off led1
    turn on led2`],
    ['counter', 'Stop flashing after a counter reaches zero', 'Das Blinken bei Zählerstand null beenden', 1, `GLOBAL remaining

WHEN flag clicked:
  set remaining to 3
  REPEAT UNTIL remaining = 0:
    turn on led1
    wait 0.1 seconds
    turn off led1
    wait 0.1 seconds
    change remaining by -1`],
    ['alternator', 'Alternate two LEDs', 'Zwei LEDs abwechselnd einschalten', 2, `WHEN flag clicked:
  FOREVER:
    turn on led1
    turn off led2
    wait 0.3 seconds
    turn off led1
    turn on led2
    wait 0.3 seconds`],
    ['chase', 'Move a light along three outputs', 'Ein Licht über drei Ausgänge wandern lassen', 3, `WHEN flag clicked:
  FOREVER:
    turn on led1
    wait 0.2 seconds
    turn off led1
    turn on led2
    wait 0.2 seconds
    turn off led2
    turn on led3
    wait 0.2 seconds
    turn off led3`],
    ['two-bit', 'Count in binary with two LEDs', 'Mit zwei LEDs binär zählen', 2, `WHEN flag clicked:
  turn off led1
  turn off led2
  wait 0.25 seconds
  turn on led1
  wait 0.25 seconds
  turn off led1
  turn on led2
  wait 0.25 seconds
  turn on led1`],
    ['accelerate', 'Make each pulse shorter than the last', 'Jeden Impuls kürzer als den vorherigen machen', 1, `GLOBAL duration

WHEN flag clicked:
  set duration to 0.4
  REPEAT 3:
    turn on led1
    wait duration seconds
    turn off led1
    wait 0.15 seconds
    change duration by -0.1`]
];

export default boards.flatMap(({machine, machines, pins, activeLow, circuitId}) =>
    examples.map(([id, en, de, outputs, body]) => ({
        id: `${machine}-pseudocode-gpio-${id}`, title: {en, de}, machine, language: 'pseudocode', kind: 'circuit',
        ...(machines && {machines}),
        ...(circuitId && {circuitId}),
        source: [
            `DEVICE ${machine.toUpperCase()}`,
            ...pins.slice(0, outputs).map((pin, index) =>
                `PIN led${index + 1} = ${pin} OUTPUT${activeLow ? ' ACTIVE LOW' : ''}`),
            '', body, ''
        ].join('\n')
    })));
