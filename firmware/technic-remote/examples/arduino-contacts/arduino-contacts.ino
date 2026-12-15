// Uno/Pico contact demo. D4 and D5 drive separate isolated, normally-open
// switches. The handset's contacts are on the isolated side.
constexpr uint8_t forwardPin = 4;
constexpr uint8_t reversePin = 5;

void setup() {
    digitalWrite(forwardPin, LOW);
    digitalWrite(reversePin, LOW);
    pinMode(forwardPin, OUTPUT);
    pinMode(reversePin, OUTPUT);

    digitalWrite(forwardPin, HIGH);
    delay(300);
    digitalWrite(forwardPin, LOW);
}

void loop() {}
