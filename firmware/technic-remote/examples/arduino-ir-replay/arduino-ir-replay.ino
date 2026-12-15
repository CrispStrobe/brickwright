// Arduino-IRremote 4.x. D3 -> base resistor -> NPN -> IR LED circuit.
// Replace both placeholders with measured alternating mark/space times in us.
#include <IRremote.hpp>
constexpr uint8_t sendPin = 3;
constexpr uint8_t carrierKhz = 38;
constexpr uint16_t moveCapture[] = {0};
constexpr uint16_t neutralCapture[] = {0};

void setup() {
    IrSender.begin(sendPin);
    if (moveCapture[0] == 0 || neutralCapture[0] == 0) return;
    IrSender.sendRaw(moveCapture, sizeof(moveCapture) / sizeof(moveCapture[0]), carrierKhz);
    delay(100);
    IrSender.sendRaw(neutralCapture, sizeof(neutralCapture) / sizeof(neutralCapture[0]), carrierKhz);
}

void loop() {}
