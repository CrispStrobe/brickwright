// Arduino-IRremote 4.x. Connect a demodulating IR receiver output to D2.
#define RAW_BUFFER_LENGTH 200
#include <IRremote.hpp>

void setup() {
    Serial.begin(115200);
    IrReceiver.begin(2);
}

void loop() {
    if (!IrReceiver.decode()) return;
    if (!(IrReceiver.decodedIRData.flags & IRDATA_FLAGS_WAS_OVERFLOW)) {
        // This library helper prints the replayable raw mark/space array.
        IrReceiver.compensateAndPrintIRResultAsCArray(&Serial, true);
    }
    IrReceiver.resume();
}
