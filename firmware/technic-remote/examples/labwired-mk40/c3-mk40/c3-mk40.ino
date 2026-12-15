// Two ESP32-C3 firmware roles for LabWired's dual BLE world. Arduino ESP32
// 3.x, its bundled Bluedroid BLE library. Default: receiver; define
// MK40_WITNESS_SENDER=1 in compiler.cpp.extra_flags for the sender.
#include <BLEDevice.h>
#include "mk40_packets.h"

#ifndef MK40_WITNESS_SENDER
#define MK40_WITNESS_SENDER 0
#endif

#if MK40_WITNESS_SENDER
void advertise(const uint8_t (&bytes)[26]) {
    BLEAdvertisementData data;
    data.setFlags(0x06);
    data.setManufacturerData(String(reinterpret_cast<const char *>(bytes), sizeof(bytes)));
    BLEAdvertising *radio = BLEDevice::getAdvertising();
    radio->stop();
    radio->setAdvertisementData(data);
    radio->start();
}
#else
class Mk40Witness : public BLEAdvertisedDeviceCallbacks {
    void onResult(BLEAdvertisedDevice peer) override {
        if (!peer.haveManufacturerData()) return;
        const auto data = peer.getManufacturerData();
        if (data.length() != sizeof(bindPacket)) return;
        const char *bytes = data.c_str();
        if (memcmp(bytes, bindPacket, sizeof(bindPacket)) == 0) {
            if (phase == 0) {
                phase = 1;
                Serial.println("MK40 RX bind");
            }
        } else if (phase == 1 && memcmp(bytes, motionPacket, sizeof(motionPacket)) == 0) {
            phase = 2;
            Serial.println("MK40 RX A=3");
        } else if (phase == 2 && memcmp(bytes, neutralPacket, sizeof(neutralPacket)) == 0) {
            phase = 3;
            Serial.println("MK40 RX neutral");
            Serial.println("MK40 COMPLETE");
        }
    }

    uint8_t phase = 0;
} witness;
#endif

void setup() {
    Serial.begin(115200);
    BLEDevice::init("");
#if MK40_WITNESS_SENDER
    BLEAdvertising *radio = BLEDevice::getAdvertising();
    radio->setAdvertisementType(ADV_TYPE_NONCONN_IND);
    radio->setScanResponse(false);
    radio->setMinInterval(0xa0);
    radio->setMaxInterval(0xc0);
#else
    BLEScan *scan = BLEDevice::getScan();
    scan->setAdvertisedDeviceCallbacks(&witness, true);
    scan->setActiveScan(false);
    scan->setInterval(160);
    scan->setWindow(159);
    scan->start(0, nullptr, false);
#endif
}

void loop() {
#if MK40_WITNESS_SENDER
    advertise(bindPacket);
    delay(1500);
    advertise(motionPacket);
    delay(1500);
    advertise(neutralPacket);
    Serial.println("MK40 COMPLETE");
    delay(1500);
#else
    delay(100);
#endif
}
