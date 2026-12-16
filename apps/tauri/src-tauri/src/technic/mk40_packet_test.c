#include "mk40_packet.h"
#include "mk40_program_lease.h"

#include <assert.h>

static void check_program_lease(void) {
    MK40ProgramLease lease = {0};
    assert(mk40_program_command(&lease, 100, true) == MK40_PROGRAM_REFRESH);
    assert(mk40_program_command(&lease, 499, true) == MK40_PROGRAM_REFRESH);
    assert(mk40_program_command(&lease, 899, true) == MK40_PROGRAM_EXPIRED);
    assert(mk40_program_command(&lease, 900, false) == MK40_PROGRAM_EXPIRED);

    mk40_program_clear(&lease);
    assert(mk40_program_command(&lease, 901, false) == MK40_PROGRAM_STOP);
    assert(mk40_program_command(&lease, 902, true) == MK40_PROGRAM_REFRESH);
    assert(mk40_program_command(&lease, 1301, false) == MK40_PROGRAM_STOP);
    assert(mk40_program_command(&lease, 1400, true) == MK40_PROGRAM_REFRESH);
    assert(mk40_program_command(&lease, 1800, false) == MK40_PROGRAM_EXPIRED);
}

int main(void) {
    check_program_lease();
    // MouldKingino 1.5.0 encoder at iOS offset 13, with BrickController2 padding.
    const uint8_t motion[] = {
        0xF9, 0x08, 0x49, 0x22, 0x47, 0xBA, 0xC4, 0xBC, 0x13, 0xA0, 0xAC, 0x75, 0x6C,
        0xB1, 0xBD, 0x0B, 0x25, 0x09, 0xEE, 0x64, 0x12, 0x13, 0x14, 0x15, 0x16, 0x17
    };
    const uint8_t bind[] = {
        0xF9, 0x08, 0x49, 0x22, 0x47, 0xBA, 0xC4, 0xBC, 0xC3, 0xA0, 0xAC, 0x8A, 0x6D,
        0xB9, 0x7A, 0xD1, 0x79, 0x28, 0x12, 0x13, 0x14, 0x15, 0x16, 0x17, 0x18, 0x19
    };
    const int8_t power[] = {7, -7, 0, 1};
    uint8_t packet[MK40_AD_BYTES];
    mk40_ios_packet(false, 0x1234, power, packet);
    assert(memcmp(motion, packet, sizeof(packet)) == 0);
    mk40_ios_packet(true, 0x1234, power, packet);
    assert(memcmp(bind, packet, sizeof(packet)) == 0);
}
