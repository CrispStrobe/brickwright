#include "../commands.h"

#include <cassert>

int main() {
    technic::Command command;
    assert(technic::decode("AOHH", 4, 4, command));
    assert(command.axes[0] == -7 && command.axes[1] == 7 && command.axes[4] == 0);
    assert(!technic::decode("A PH", 4, 4, command));
    assert(!technic::decode("HHHHH", 5, 4, command));
    assert(technic::decode("HHHHO", 5, 5, command));
    assert(technic::decode("KF", 2, 2, command));
    assert(command.axes[0] == 3 && command.axes[1] == -2 && command.axes[2] == 0);
    assert(technic::servoDuty(0, 1500) == 1229);
    assert(technic::servoDuty(7, 1500) == 1516);
    assert(technic::servoDuty(-7, 1500) == 942);
    assert(technic::decode("HHHHO", 5, 5, command));

    technic::MotorState state;
    command.receivedAt = UINT32_MAX - 100;
    assert(!state.update(&command, false, command.receivedAt));
    assert(state.output().axes[4] == 0);
    assert(state.update(&command, true, command.receivedAt));
    assert(state.output().axes[4] == 7);

    // millis() wraps during motion. A heartbeat sustains motion without
    // rewriting the outputs, then a late command must stop and stay stopped.
    command.receivedAt += 200;
    assert(!state.update(&command, true, command.receivedAt));
    assert(!state.update(nullptr, true, command.receivedAt + technic::timeoutMs - 1));
    assert(state.update(&command, true, command.receivedAt + technic::timeoutMs));
    assert(state.output().axes[4] == 0);
    assert(!state.update(&command, true, command.receivedAt + technic::timeoutMs + 1));

    command.receivedAt += technic::timeoutMs + 1;
    assert(state.update(&command, true, command.receivedAt));
    assert(state.update(nullptr, false, command.receivedAt + 1));
    assert(state.output().axes[4] == 0);
}
