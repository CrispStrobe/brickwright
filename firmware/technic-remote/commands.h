#pragma once

#include <stddef.h>
#include <stdint.h>

namespace technic {
constexpr size_t axisCount = 5;
constexpr uint32_t timeoutMs = 400;

inline uint32_t servoDuty(int axis, int neutralUs) {
    const int pulseUs = neutralUs + axis * 350 / 7;
    return (static_cast<uint32_t>(pulseUs) * 16384UL + 10000UL) / 20000UL;
}

struct Command {
    int8_t axes[axisCount]{};
    uint32_t receivedAt = 0;
};

inline bool decode(const char *data, size_t length, size_t count, Command &command) {
    if (length != count || count > axisCount) return false;
    Command decoded;
    for (size_t i = 0; i < count; ++i) {
        if (data[i] < 'A' || data[i] > 'O') return false;
        decoded.axes[i] = data[i] - 'H';
    }
    command = decoded;
    return true;
}

inline bool expired(uint32_t now, uint32_t receivedAt) {
    return now - receivedAt >= timeoutMs;
}

class MotorState {
public:
    // The returned value says whether the caller needs to change its outputs.
    bool update(const Command *next, bool ready, uint32_t now) {
        if (ready && next && !expired(now, next->receivedAt)) {
            bool changed = false;
            moving = false;
            for (size_t i = 0; i < axisCount; ++i) {
                changed = changed || next->axes[i] != current.axes[i];
                moving = moving || next->axes[i] != 0;
            }
            current = *next;
            return changed;
        }
        if (moving && (!ready || expired(now, current.receivedAt))) {
            current = {};
            moving = false;
            return true;
        }
        return false;
    }

    const Command &output() const { return current; }

private:
    Command current;
    bool moving = false;
};
}
