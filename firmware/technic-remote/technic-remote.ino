#include <Arduino.h>
#include <Preferences.h>
#include <WebServer.h>
#include <WiFi.h>
#include <atomic>
#include <esp_random.h>

#include "commands.h"
#include "page.h"

// The default build targets MK 4.0. Select a wired profile at compile time.
#ifndef TECHNIC_CADA_CONTACTS
#define TECHNIC_CADA_CONTACTS 0
#endif
#ifndef TECHNIC_SERVO_ROVER
#define TECHNIC_SERVO_ROVER 0
#endif
#if TECHNIC_CADA_CONTACTS && TECHNIC_SERVO_ROVER
#error Select one Technic output profile
#endif
#define TECHNIC_MK40 (!TECHNIC_CADA_CONTACTS && !TECHNIC_SERVO_ROVER)

#if TECHNIC_CADA_CONTACTS
// ESP32-S3 DevKitC-1 GPIO pairs, positive then negative. Each pin drives
// one normally-open isolated switch across a measured handset contact.
constexpr uint8_t contacts[technic::axisCount][2] = {
    {4, 5}, {6, 7}, {8, 9}, {10, 11}, {12, 13}
};
constexpr size_t outputCount = technic::axisCount;
constexpr char profile[] = "cada";
#elif TECHNIC_SERVO_ROVER
#ifndef TECHNIC_LEFT_NEUTRAL_US
#define TECHNIC_LEFT_NEUTRAL_US 1500
#endif
#ifndef TECHNIC_RIGHT_NEUTRAL_US
#define TECHNIC_RIGHT_NEUTRAL_US 1500
#endif
constexpr uint8_t leftServoPin = 18;
constexpr uint8_t rightServoPin = 21;
constexpr size_t outputCount = 2;
constexpr char profile[] = "servo360";
static_assert(TECHNIC_LEFT_NEUTRAL_US >= 1350 && TECHNIC_LEFT_NEUTRAL_US <= 1650,
              "Left neutral must keep both pulse endpoints in range");
static_assert(TECHNIC_RIGHT_NEUTRAL_US >= 1350 && TECHNIC_RIGHT_NEUTRAL_US <= 1650,
              "Right neutral must keep both pulse endpoints in range");
#else
#include <NimBLEDevice.h>
#include <MouldKingino.h>
MouldKing40 mouldKing;
constexpr size_t outputCount = 4;
constexpr char profile[] = "mk40";
#endif

WebServer server(80);
QueueHandle_t commands;
enum class RadioState { idle, bindRequested, binding, ready };
std::atomic<RadioState> radioState{RadioState::idle};
technic::MotorState motors;

void applyOutputs(const technic::Command &command) {
#if TECHNIC_CADA_CONTACTS
    for (size_t i = 0; i < outputCount; ++i) {
        const int8_t value = command.axes[i];
        if (value <= 0) digitalWrite(contacts[i][0], LOW);
        if (value >= 0) digitalWrite(contacts[i][1], LOW);
        if (value != 0) digitalWrite(contacts[i][value < 0], HIGH);
    }
#elif TECHNIC_SERVO_ROVER
    ledcWrite(leftServoPin, technic::servoDuty(command.axes[0], TECHNIC_LEFT_NEUTRAL_US));
    ledcWrite(rightServoPin, technic::servoDuty(-command.axes[1], TECHNIC_RIGHT_NEUTRAL_US));
#else
    for (size_t i = 0; i < outputCount; ++i) {
        mouldKing.updateMotorOutput(i, command.axes[i] / 7.0f);
    }
    mouldKing.applyUpdates(0, true);
#endif
}

bool isLocalRequest() {
    if (server.hostHeader() == "192.168.4.1") return true;
    server.send(403);
    return false;
}

bool isControlRequest() {
    if (!isLocalRequest()) return false;
    if (server.header("X-Brickwright-Control") == "1") return true;
    server.send(403);
    return false;
}

void requestBind() {
#if TECHNIC_MK40
    RadioState state = radioState.load();
    if (state == RadioState::idle || state == RadioState::ready) {
        radioState.compare_exchange_strong(state, RadioState::bindRequested);
    }
#endif
}

bool queueMotion(const char *data, size_t length) {
    if (radioState != RadioState::ready) return false;
    technic::Command command;
    if (!technic::decode(data, length, outputCount, command)) return false;
    command.receivedAt = millis();
    xQueueOverwrite(commands, &command);
    return true;
}

void readWiredCommands() {
    static char line[2 + technic::axisCount];
    static size_t length = 0;
    static bool overflow = false;
    for (unsigned budget = 32; budget && Serial1.available(); --budget) {
        const int byte = Serial1.read();
        if (byte == '\n') {
            if (!overflow && length == 2 && line[0] == 'T' && line[1] == 'B') requestBind();
            if (!overflow && length == 2 + outputCount && line[0] == 'T' && line[1] == 'D') {
                queueMotion(line + 2, length - 2);
            }
            length = 0;
            overflow = false;
        } else if (length < sizeof(line)) {
            line[length++] = static_cast<char>(byte);
        } else {
            overflow = true;
        }
    }
}

void setupNetwork() {
    WiFi.mode(WIFI_AP);
    Preferences settings;
    const bool persisted = settings.begin("technic-remote", false);
    String password = persisted ? settings.getString("wifi-password") : String();
    if (password.length() != 16) {
        char generated[17];
        snprintf(generated, sizeof(generated), "%08lx%08lx",
                 static_cast<unsigned long>(esp_random()), static_cast<unsigned long>(esp_random()));
        password = generated;
        if (persisted) settings.putString("wifi-password", password);
    }
    if (persisted) settings.end();

    char ssid[32];
    snprintf(ssid, sizeof(ssid), "Brickwright-Technic-%04X",
             static_cast<unsigned>(ESP.getEfuseMac() >> 32) & 0xFFFF);
    if (!WiFi.softAP(ssid, password.c_str(), 1, false, 1)) {
        Serial.println("Could not start the Brickwright-Technic access point");
        return;
    }
    Serial.printf("Join %s with password %s, then open http://192.168.4.1/\n", ssid, password.c_str());

    const char *headers[] = {"X-Brickwright-Control"};
    server.collectHeaders(headers, 1);
    server.on("/", HTTP_GET, [] {
        if (isLocalRequest()) server.send_P(200, "text/html; charset=utf-8", controlPage);
    });
    server.on("/profile", HTTP_GET, [] {
        if (!isLocalRequest()) return;
        server.send(200, "text/plain", profile);
    });
    server.on("/ready", HTTP_GET, [] {
        if (isLocalRequest()) {
            server.send(200, "text/plain", radioState == RadioState::ready ? "yes" : "no");
        }
    });
    server.on("/bind", HTTP_POST, [] {
        if (!isControlRequest()) return;
#if TECHNIC_MK40
        requestBind();
        server.send(202);
#else
        server.send(404);
#endif
    });
    server.on("/drive", HTTP_POST, [] {
        if (!isControlRequest()) return;
        if (radioState != RadioState::ready) {
            server.send(409, "text/plain", "Technic outputs are not ready");
            return;
        }

        const String data = server.arg("plain");
        if (!queueMotion(data.c_str(), data.length())) {
            server.send(400, "text/plain", "Invalid motor values");
            return;
        }
        server.send(204);
    });
    server.begin();
    xTaskCreate([](void *) {
        for (;;) {
            server.handleClient();
            vTaskDelay(pdMS_TO_TICKS(5));
        }
    }, "Technic HTTP", 6144, nullptr, 1, nullptr);
}

void setup() {
    Serial.begin(115200);
    Serial1.begin(115200, SERIAL_8N1, 16, 17);
#if TECHNIC_CADA_CONTACTS
    for (const auto &pair : contacts) {
        for (const uint8_t pin : pair) {
            digitalWrite(pin, LOW);
            pinMode(pin, OUTPUT);
        }
    }
    radioState = RadioState::ready;
#elif TECHNIC_SERVO_ROVER
    if (!ledcAttach(leftServoPin, 50, 14) || !ledcAttach(rightServoPin, 50, 14)) {
        Serial.println("Could not start the servo PWM outputs");
        return;
    }
    applyOutputs(motors.output());
    radioState = RadioState::ready;
#else
    NimBLEDevice::init("");
    NimBLEDevice::getAdvertising()->setConnectableMode(BLE_GAP_CONN_MODE_NON);
#endif
    commands = xQueueCreate(1, sizeof(technic::Command));
    if (commands) setupNetwork();
}

void loop() {
    if (!commands) {
        delay(10);
        return;
    }
#if TECHNIC_MK40
    RadioState pending = RadioState::bindRequested;
    if (radioState.compare_exchange_strong(pending, RadioState::binding)) {
        if (motors.update(nullptr, false, millis())) applyOutputs(motors.output());
        xQueueReset(commands);
        mouldKing.connect();
        applyOutputs(motors.output());
        radioState = RadioState::ready;
    }
#endif
    readWiredCommands();
    technic::Command command;
    const bool received = xQueueReceive(commands, &command, 0) == pdTRUE;
    const uint32_t now = millis();
    const bool ready = radioState == RadioState::ready;
    if (motors.update(received ? &command : nullptr, ready, now)) {
        applyOutputs(motors.output());
    }
    delay(5);
}
