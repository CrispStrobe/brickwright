// Direct BLE from an ESP32 with NimBLE-Arduino and MouldKingino 1.5.0.
#include <NimBLEDevice.h>
#include <MouldKingino.h>
MouldKing40 box;

void setup() {
    NimBLEDevice::init("");
    NimBLEDevice::getAdvertising()->setConnectableMode(BLE_GAP_CONN_MODE_NON);
    box.connect();
    box.updateMotorOutput(MOTOR_A, 3.0f / 7.0f);
    box.applyUpdates(0, true);
    delay(500);
    box.resetChannels(0, true);
}

void loop() {}
