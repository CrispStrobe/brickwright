// SPDX-License-Identifier: BSD-3-Clause
// These sketches work with the same Arduino GPIO interface on boards with or
// without a hardware serial port. Observe LED_BUILTIN on the board in Circuit.
const rows = [
    ['heartbeat', 'Send a two-pulse heartbeat', 'Zwei kurze Lichtimpulse senden', `
  digitalWrite(LED_BUILTIN, HIGH); delay(140);
  digitalWrite(LED_BUILTIN, LOW); delay(160);
  digitalWrite(LED_BUILTIN, HIGH); delay(140);
  digitalWrite(LED_BUILTIN, LOW); delay(660);`],
    ['morse-sos', 'Send SOS in Morse code', 'SOS als Morsezeichen senden', `
  const unsigned int pulse[] = {100, 100, 100, 300, 300, 300, 100, 100, 100};
  for (byte i = 0; i < 9; ++i) {
    digitalWrite(LED_BUILTIN, HIGH);
    delay(pulse[i]);
    digitalWrite(LED_BUILTIN, LOW);
    delay(i == 2 || i == 5 ? 300 : 100);
  }
  delay(700);`],
    ['countdown', 'Count down with three, two and one flashes', 'Drei, zwei und einen Lichtimpuls ausgeben', `
  for (byte count = 3; count > 0; --count) {
    for (byte i = 0; i < count; ++i) {
      digitalWrite(LED_BUILTIN, HIGH); delay(100);
      digitalWrite(LED_BUILTIN, LOW); delay(100);
    }
    delay(500);
  }
  delay(1000);`],
    ['ramp-duty', 'Increase the LED duty cycle', 'Das Tastverhältnis der LED erhöhen', `
  for (byte duty = 1; duty < 10; ++duty) {
    for (byte repeat = 0; repeat < 20; ++repeat) {
      digitalWrite(LED_BUILTIN, HIGH); delay(duty);
      digitalWrite(LED_BUILTIN, LOW); delay(10 - duty);
    }
  }`],
    ['soft-clock', 'Schedule a flash with millis()', 'Einen Lichtimpuls mit millis() planen', `
  static unsigned long previous;
  static bool lit;
  unsigned long now = millis();
  if (now - previous >= (lit ? 100UL : 900UL)) {
    previous = now;
    lit = !lit;
    digitalWrite(LED_BUILTIN, lit);
  }`],
    ['button-follow', 'Light the LED while a button is held', 'Die LED mit einem Taster einschalten', `
  digitalWrite(LED_BUILTIN, digitalRead(2) == LOW);`, '  pinMode(2, INPUT_PULLUP);'],
    ['button-toggle', 'Toggle the LED on each button press', 'Die LED bei jedem Tastendruck umschalten', `
  static bool wasPressed;
  static bool lit;
  bool pressed = digitalRead(2) == LOW;
  if (pressed && !wasPressed) {
    lit = !lit;
    digitalWrite(LED_BUILTIN, lit);
  }
  wasPressed = pressed;
  delay(25);`, '  pinMode(2, INPUT_PULLUP);'],
    ['release-pulse', 'Flash when a button is released', 'Beim Loslassen des Tasters kurz aufleuchten', `
  static bool wasPressed;
  bool pressed = digitalRead(2) == LOW;
  if (wasPressed && !pressed) {
    digitalWrite(LED_BUILTIN, HIGH); delay(160);
    digitalWrite(LED_BUILTIN, LOW);
  }
  wasPressed = pressed;
  delay(20);`, '  pinMode(2, INPUT_PULLUP);'],
    ['long-press', 'Distinguish a long button press', 'Einen langen Tastendruck erkennen', `
  static unsigned long since;
  static bool wasPressed;
  bool pressed = digitalRead(2) == LOW;
  if (pressed && !wasPressed) since = millis();
  digitalWrite(LED_BUILTIN, pressed && millis() - since >= 600UL);
  wasPressed = pressed;`, '  pinMode(2, INPUT_PULLUP);'],
    ['pin-mirror', 'Copy a switch to an output pin', 'Einen Schalterzustand auf einen Ausgang kopieren', `
  bool on = digitalRead(2) == LOW;
  digitalWrite(3, on);
  digitalWrite(LED_BUILTIN, on);`, '  pinMode(2, INPUT_PULLUP);\n  pinMode(3, OUTPUT);'],
    ['alternating', 'Alternate between two outputs', 'Zwei Ausgänge abwechselnd schalten', `
  static bool alternate;
  digitalWrite(LED_BUILTIN, alternate);
  digitalWrite(3, !alternate);
  alternate = !alternate;
  delay(300);`, '  pinMode(3, OUTPUT);']
];

export const avrGpioExamples = rows.map(([id, label, labelDe, body, setup = '']) => {
    const inputButton = setup.includes('INPUT_PULLUP') ? 'd2' : undefined;
    return {
        id: 'ino-gpio-' + id, label, labelDe, serial: false, inputButton,
        source: `// Observe LED_BUILTIN on the board in Circuit.${inputButton ? '\n// Use a momentary switch from digital pin 2 to GND.' : ''}

void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
${setup ? setup + '\n' : ''}}

void loop() {${body}
}
`
    };
});
