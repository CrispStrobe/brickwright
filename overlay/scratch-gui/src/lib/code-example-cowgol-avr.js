// SPDX-License-Identifier: BSD-3-Clause

// The hosted Arduino and bare AVR profiles use the same Arduino digital pin numbers.
export const cowgolAvrBoardLessons = [
    ['pulse-d13', 'Blink D13 three times', 'D13 dreimal blinken lassen', `
# D13 is PB5 on a bare ATmega. The Uno and Nano have an onboard LED here.
const led := 13;
bw_pin_mode(led, 1);
var pulses: int32 := 0;
while pulses < 3 loop
    bw_digital_write(led, 1);
    bw_delay(100);
    bw_digital_write(led, 0);
    bw_delay(100);
    pulses := pulses + 1;
end loop;
bw_print_number(pulses);`],
    ['button-mirror', 'Read an active-low button on D2', 'Einen aktiv-niedrigen Taster an D2 lesen', `
# Connect a button between D2 (PD2) and ground. Mode 2 enables the pull-up.
# D13 lights when the button is pressed. Watch the four readings in Serial.
const button := 2;
const led := 13;
bw_pin_mode(button, 2);
bw_pin_mode(led, 1);
var sample: int32 := 0;
while sample < 4 loop
    var pressed: int32 := 1 - bw_digital_read(button);
    bw_digital_write(led, pressed);
    bw_print_number(pressed);
    bw_delay(300);
    sample := sample + 1;
end loop;
bw_digital_write(led, 0);`],
    ['binary-leds', 'Count in binary on three output pins', 'Mit drei Ausgängen binär zählen', `
# Connect LEDs through resistors to D8, D9 and D10 (PB0, PB1 and PB2).
bw_pin_mode(8, 1);
bw_pin_mode(9, 1);
bw_pin_mode(10, 1);
var count: int32 := 0;
while count < 8 loop
    bw_digital_write(8, count % 2);
    bw_digital_write(9, (count / 2) % 2);
    bw_digital_write(10, (count / 4) % 2);
    bw_print_number(count);
    bw_delay(150);
    count := count + 1;
end loop;
bw_digital_write(8, 0);
bw_digital_write(9, 0);
bw_digital_write(10, 0);`]
];
