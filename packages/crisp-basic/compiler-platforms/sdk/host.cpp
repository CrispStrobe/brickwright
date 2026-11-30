// SPDX-License-Identifier: BSD-3-Clause
// Original CrispBASIC Arduino SDK adapter. No compiler or interpreter lives here.
#include <Arduino.h>
#include <setjmp.h>
#include "profile.h"

static jmp_buf program_return;
static volatile int program_status;
extern "C" int crispbasic_sdk_main(void);

extern "C" void crispbasic_sdk_init(void) {
    Serial.begin(115200);
#if CRISPBASIC_USB_CONSOLE
    unsigned long start = millis();
    while (!Serial && (unsigned long)(millis() - start) < 2000) yield();
#endif
}
extern "C" void crispbasic_sdk_putchar(unsigned char byte) { Serial.write(byte); }
extern "C" int crispbasic_sdk_getchar(void) {
    while (!Serial.available()) yield();
    return Serial.read();
}
extern "C" void crispbasic_sdk_mode(int pin, int mode, int latch) {
    const int native = crispbasic_native_pin(pin);
    if (mode == 1) { digitalWrite(native, latch ? HIGH : LOW); pinMode(native, OUTPUT); }
    else pinMode(native, mode == 2 ? INPUT_PULLUP : INPUT);
}
extern "C" void crispbasic_sdk_write(int pin, int value) { digitalWrite(crispbasic_native_pin(pin), value ? HIGH : LOW); }
extern "C" int crispbasic_sdk_read(int pin) { return digitalRead(crispbasic_native_pin(pin)) == HIGH; }
extern "C" unsigned long crispbasic_sdk_millis(void) { return millis(); }
extern "C" void crispbasic_sdk_delay(unsigned long ms) { delay(ms); }
extern "C" void crispbasic_sdk_exit(int status) {
    program_status = status;
    Serial.flush();
    longjmp(program_return, 1);
}
void setup(void) {
    program_status = 0;
    if (!setjmp(program_return)) program_status = crispbasic_sdk_main();
    Serial.flush();
}
void loop(void) { delay(1); }
