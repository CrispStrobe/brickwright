// Uno/Nano D1 TX -> 5 V to 3.3 V level shifter -> bridge GPIO16 RX.
// Connect grounds. Disconnect TX when uploading a sketch to the Uno.
// On a Mega, use Serial1 instead and connect TX1.
void setup() {
    Serial.begin(115200);
    Serial.print("TB\n");
    delay(1300);
    for (uint8_t i = 0; i < 5; ++i) {
        Serial.print("TDKHHH\n");
        delay(100);
    }
    Serial.print("TDHHHH\n");
}

void loop() {}
