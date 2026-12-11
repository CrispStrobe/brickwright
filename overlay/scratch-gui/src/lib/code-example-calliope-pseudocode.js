// SPDX-License-Identifier: BSD-3-Clause
const examples = [
    ['greeting', 'Scroll a Calliope greeting', `WHEN flag clicked:
  show text "Hello, Calliope!"
  serial write text "Calliope greeting complete"`],
    ['compass-arrow', 'Draw a north arrow', `WHEN flag clicked:
  show icon 00900:09990:90909:00900:00900`],
    ['diagonal', 'Draw a diagonal one pixel at a time', `GLOBAL pixel

WHEN flag clicked:
  set pixel to 0
  REPEAT 5:
    plot x pixel y pixel on
    change pixel by 1
    wait 0.2 seconds`],
    ['countdown', 'Count down to zero', `GLOBAL remaining

WHEN flag clicked:
  set remaining to 3
  REPEAT 4:
    show number remaining
    change remaining by -1
    wait 0.3 seconds
  clear display`],
    ['button-choice', 'Choose an arrow with A or B', `WHEN flag clicked:
  FOREVER:
    IF button A pressed THEN:
      show icon 00900:09000:99999:09000:00900
    ELSE:
      IF button B pressed THEN:
        show icon 00900:00090:99999:00090:00900
    wait 0.05 seconds`],
    ['traffic-light', 'Animate a traffic signal', `WHEN flag clicked:
  FOREVER:
    clear display
    plot x 2 y 0 on
    wait 1 second
    clear display
    plot x 2 y 2 on
    wait 0.5 seconds
    clear display
    plot x 2 y 4 on
    wait 1 second`],
    ['light-meter', 'Measure light with the LED matrix', `WHEN flag clicked:
  FOREVER:
    plot bar graph of read light up to 255
    wait 0.3 seconds`],
    ['temperature', 'Report temperature when A is held', `WHEN flag clicked:
  FOREVER:
    IF button A pressed THEN:
      serial write text "Temperature in Celsius: "
      serial write number (read temperature)
      wait until not (button A pressed)
    wait 0.05 seconds`],
    ['tilt', 'Use tilt to choose a direction', `WHEN flag clicked:
  FOREVER:
    IF read accel x > 250 THEN:
      plot x 4 y 2 on
      plot x 0 y 2 off
    ELSE:
      IF read accel x < -250 THEN:
        plot x 0 y 2 on
        plot x 4 y 2 off
      ELSE:
        clear display
    wait 0.05 seconds`],
    ['pin-pulse', 'Send three pulses to P0', `WHEN flag clicked:
  REPEAT 3:
    set pin P0 to 1
    plot x 2 y 2 on
    wait 0.25 seconds
    set pin P0 to 0
    plot x 2 y 2 off
    wait 0.25 seconds`],
    ['pin-monitor', 'Light the middle LED while P0 is touched', `WHEN flag clicked:
  FOREVER:
    IF pin P0 touched THEN:
      plot x 2 y 2 on
    ELSE:
      plot x 2 y 2 off
    wait 0.05 seconds`],
    ['serial-total', 'Add five numbers on the serial console', `GLOBAL number
GLOBAL total

WHEN flag clicked:
  set number to 1
  set total to 0
  REPEAT 5:
    change total by number
    change number by 1
  serial write text "Sum of 1 through 5: "
  serial write number total`]
];

const examplesFor = (machine, board) => examples.map(([id, title, source]) => ({
    id: `${machine}-pseudocode-${id}`,
    title: title.replaceAll('Calliope', board),
    source: `DEVICE ${machine.toUpperCase()}\n\n${source.replaceAll('Calliope', board)}\n`,
    language: 'pseudocode',
    machine,
    kind: 'simulator',
    routes: ['microbit-pseudocode']
}));

export const calliopePseudocodeExamples = examplesFor('calliopemini', 'Calliope');
export const microbitPseudocodeExamples = examplesFor('microbit', 'micro:bit');
