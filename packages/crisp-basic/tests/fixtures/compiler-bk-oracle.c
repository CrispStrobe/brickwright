/* SPDX-License-Identifier: BSD-3-Clause */
/* Test-only BK BIN loader + documented DX IOT console ABI, using the separate
 * Apout PDP-11/EIS CPU. It is not an emulator of BK peripherals or ROM. */
#include "defines.h"

static unsigned char memory[65536];
int AC; /* Required by Apout's unused floating-point decoder. */
static unsigned readword(unsigned address) {
    if (address > 65534 || (address & 1)) { fprintf(stderr, "unaligned/out-of-range PDP word\n"); exit(125); }
    return memory[address] | (unsigned)memory[address + 1] * 256;
}
int main(int argc, char **argv) {
    FILE *file;
    unsigned char header[4];
    unsigned start, size, function;
    unsigned long count;
    if (argc < 2 || argc > 3 || (argc == 3 && strcmp(argv[2], "--no-eis-rom"))) {
        fprintf(stderr, "usage: bk-oracle program.bin [--no-eis-rom]\n"); return 2;
    }
    file = fopen(argv[1], "rb");
    if (!file || fread(header, 1, 4, file) != 4) return 2;
    start = header[0] | (unsigned)header[1] * 256;
    size = header[2] | (unsigned)header[3] * 256;
    if (start != 0x200 || !size || start + size > 0x3c00 ||
        fread(memory + start, 1, size, file) != size || fgetc(file) != EOF) return 2;
    fclose(file);
    /* Exercise startup discovery/selection, not the vendor's ROM contents.
     * The independent CPU below implements EIS instructions in software. */
    if (argc == 2) { memory[0160016] = 0167; memory[0175774] = 1; }
    memory[0167777] = 0340; /* Signed SMK signature below octal 176000. */
    sim_init(); ispace = dspace = memory; dwrite_base = 0;
    regs[PC] = start;
    for (count = 0; count < 200000000UL; ++count) {
        ir = readword(regs[PC]); regs[PC] += 2;
        if (ir >= 0170000) { fprintf(stderr, "BK integer profile used a floating-point instruction\n"); return 125; }
        if (ir == 4) { /* IOT followed by one inline DX function word. */
            if (argc == 2 && (readword(010) != 0160016 || readword(0175774))) {
                fprintf(stderr, "BK startup did not install/select the EIS ROM\n"); return 125;
            }
            function = readword(regs[PC]); regs[PC] += 2;
            if (function == 0) return 0;
            if (function == 2) putchar(regs[0] & 255);
            else if (function == 1) regs[0] = getchar() & 255;
            else { fprintf(stderr, "unexpected DX IOT %u\n", function); return 125; }
        } else itab[ir >> 6]();
        if (regs[SP] && (regs[SP] < start + size || regs[SP] > 0x4000)) {
            fprintf(stderr, "PDP stack collides with program/display memory\n"); return 125;
        }
    }
    fprintf(stderr, "PDP instruction budget exhausted\n"); return 125;
}
