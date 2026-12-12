// SPDX-License-Identifier: BSD-3-Clause

// These are AVR C programs with setup/loop entry points for the Code tab's
// Arduino sketch runner. PB0, PB1 and PB2 refer to ATtiny85 port bits.
const led = 'Wire an LED and series resistor from PB0 (DIP pin 5) to GND.';
const button = 'Connect a normally open switch from PB2 (DIP pin 7) to GND.';
const threeLeds = 'Wire LEDs with series resistors from PB0, PB1 and PB2 to GND.';

export const attiny85CExamples = [
    ['blink', 'Blink an LED on PB0', led, `
void setup(void) {
    DDRB |= _BV(PB0);
}

void loop(void) {
    PINB = _BV(PB0);
    _delay_ms(250);
}`],
    ['double-pulse', 'Send a double flash', led, `
static void flash(void) {
    PORTB |= _BV(PB0);
    _delay_ms(75);
    PORTB &= ~_BV(PB0);
    _delay_ms(75);
}

void setup(void) {
    DDRB |= _BV(PB0);
}

void loop(void) {
    flash();
    flash();
    _delay_ms(400);
}`],
    ['traffic-light', 'Cycle a three-LED traffic light', threeLeds, `
void setup(void) {
    DDRB |= _BV(PB0) | _BV(PB1) | _BV(PB2);
}

void loop(void) {
    PORTB = _BV(PB0); /* red */
    _delay_ms(600);
    PORTB = _BV(PB2); /* green */
    _delay_ms(600);
    PORTB = _BV(PB1); /* yellow */
    _delay_ms(250);
}`],
    ['binary-counter', 'Count in binary with three LEDs', threeLeds, `
static uint8_t count;

void setup(void) {
    DDRB |= _BV(PB0) | _BV(PB1) | _BV(PB2);
}

void loop(void) {
    PORTB = count;
    count = (count + 1) & 7;
    _delay_ms(200);
}`],
    ['gray-counter', 'Count with one LED change per step', threeLeds, `
static uint8_t count;

void setup(void) {
    DDRB |= _BV(PB0) | _BV(PB1) | _BV(PB2);
}

void loop(void) {
    PORTB = count ^ (count >> 1);
    count = (count + 1) & 7;
    _delay_ms(200);
}`],
    ['button-follow', 'Light an LED while a button is held', `${led}
   ${button}`, `
void setup(void) {
    DDRB |= _BV(PB0);
    PORTB |= _BV(PB2);  /* Enable the internal pull-up. */
}

void loop(void) {
    if (PINB & _BV(PB2)) PORTB &= ~_BV(PB0);
    else PORTB |= _BV(PB0);
}`],
    ['button-toggle', 'Debounce a button and toggle an LED', `${led}
   ${button}`, `
static uint8_t was_pressed;

void setup(void) {
    DDRB |= _BV(PB0);
    PORTB |= _BV(PB2);
}

void loop(void) {
    uint8_t pressed = !(PINB & _BV(PB2));
    if (pressed == was_pressed) return;
    _delay_ms(20);
    if (pressed != !(PINB & _BV(PB2))) return;
    if (pressed) PINB = _BV(PB0);
    was_pressed = pressed;
}`],
    ['timer-blink', 'Time an LED with Timer0 compare match', led, `
void setup(void) {
    DDRB |= _BV(PB0);
    /* 8 MHz / 64 / (124 + 1) = 1000 compare matches per second. */
    TCCR0B = 0;
    TIMSK &= ~_BV(TOIE0);
    TCCR0A = _BV(WGM01);
    OCR0A = 124;
    TCNT0 = 0;
    TIFR = _BV(OCF0A);
    TCCR0B = _BV(CS01) | _BV(CS00);
}

void loop(void) {
    static uint16_t elapsed;
    if (!(TIFR & _BV(OCF0A))) return;
    TIFR = _BV(OCF0A);
    if (++elapsed == 250) {
        PINB = _BV(PB0);
        elapsed = 0;
    }
}`],
    ['pwm-dimmer', 'Dim an LED with Timer0 PWM', led, `
void setup(void) {
    DDRB |= _BV(PB0);  /* PB0 is OC0A. */
    TCCR0B = 0;
    TIMSK &= ~_BV(TOIE0);
    TCNT0 = 0;
    OCR0A = 63;  /* About 25% duty cycle. */
    TCCR0A = _BV(COM0A1) | _BV(WGM01) | _BV(WGM00);
    TCCR0B = _BV(CS01) | _BV(CS00);
}

void loop(void) {}
`],
    ['buzzer', 'Generate a tone on a piezo buzzer', 'Connect a passive piezo from PB0 (DIP pin 5) to GND.', `
void setup(void) {
    DDRB |= _BV(PB0);
}

void loop(void) {
    /* Half-period of about 1136 us gives approximately 440 Hz. */
    PINB = _BV(PB0);
    _delay_us(1136);
}`],
    ['adc-window', 'Turn an LED on above an analog threshold', `${led}
   Connect a potentiometer between VCC and GND, with its wiper at PB2 (ADC1).`, `
void setup(void) {
    DDRB |= _BV(PB0);
    ADMUX = _BV(MUX0);  /* VCC reference, ADC1 on PB2. */
    ADCSRA = _BV(ADEN) | _BV(ADPS2) | _BV(ADPS1);  /* ADC clock: 125 kHz. */
}

void loop(void) {
    ADCSRA |= _BV(ADSC);
    while (ADCSRA & _BV(ADSC)) {}
    uint16_t sample = ADC;
    /* Separate thresholds keep noise near the boundary from flickering. */
    if (sample >= 600) PORTB |= _BV(PB0);
    if (sample <= 424) PORTB &= ~_BV(PB0);
    _delay_ms(10);
}`],
    ['shift-byte', 'Send a byte to a 74HC595 shift register', 'Connect PB0 to SER, PB1 to SRCLK and PB2 to RCLK.\n   Tie /SRCLR to VCC and /OE to GND.', `
static void shift_out(uint8_t value) {
    for (uint8_t bit = 0; bit < 8; ++bit) {
        if (value & 0x80) PORTB |= _BV(PB0);
        else PORTB &= ~_BV(PB0);
        PORTB |= _BV(PB1);
        _delay_us(5);
        PORTB &= ~_BV(PB1);
        value <<= 1;
    }
    PORTB |= _BV(PB2);
    _delay_us(5);
    PORTB &= ~_BV(PB2);
}

void setup(void) {
    DDRB |= _BV(PB0) | _BV(PB1) | _BV(PB2);
}

void loop(void) {
    shift_out(0xa6);
    _delay_ms(400);
    shift_out(0x59);
    _delay_ms(400);
}`]
].map(([id, title, wiring, body]) => {
    const circuitPath = wiring === threeLeds ? 'examples/14-traffic-light/circuit.attiny85.json' :
        wiring === led ? 'examples/01-blink/circuit.attiny85.json' : null;
    return [id, title, `/* ${wiring} */
#include <avr/io.h>
#include <util/delay.h>

${body.trim()}
`, circuitPath ? 'circuit' : 'simulator', {runProfile: 'bw-run-arduino-sketch', ...(circuitPath && {circuitPath})}];
});
