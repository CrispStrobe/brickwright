/* SPDX-License-Identifier: BSD-3-Clause */
/* CPU execution with BBC MOS or Eater ACIA traps. Link with external lib6502. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <signal.h>
#include <unistd.h>
#include "lib6502.h"
static unsigned char memory[65536];
static int eater;
static void timeout(int unused) { (void)unused; _exit(124); }
static int call(M6502 *cpu, uint16_t address, uint8_t opcode) {
    if (!eater && address == 0xffee) {
        unsigned pc;
        if (putchar(cpu->registers->a) == EOF) exit(3);
        pc = memory[0x100 + ++cpu->registers->s];
        pc |= memory[0x100 + ++cpu->registers->s] << 8;
        return (pc + 1) & 65535;
    }
    if (!eater && address == 0x203) exit(cpu->registers->a);
    if (eater && opcode == 0x4c && memory[address] == 0x4c &&
            (memory[address + 1] | (memory[address + 2] << 8)) == address)
        exit(cpu->registers->a);
    return 0;
}
static int acia_write(M6502 *cpu, uint16_t address, uint8_t value) {
    (void)cpu; (void)address;
    if (putchar(value) == EOF) exit(3);
    return 0;
}
static int acia_status(M6502 *cpu, uint16_t address, uint8_t value) {
    (void)cpu; (void)address; (void)value; return 0x10;
}
int main(int argc, char **argv) {
    M6502 *cpu;
    FILE *file;
    unsigned address;
    size_t size;
    if (argc != 3 || !(file = fopen(argv[2], "rb"))) return 2;
    eater = !strcmp(argv[1], "eater");
    memset(memory, 0xa5, sizeof(memory));
    size = fread(memory + (eater ? 0x8000 : 0x0e00), 1, eater ? 32768 : 0x6a00, file);
    if (!size || (eater && size != 32768)) return 2;
    fclose(file);
    cpu = M6502_new(NULL, memory, NULL);
    for (address = 0; address < 65536; address++) cpu->callbacks->call[address] = call;
    if (eater) {
        cpu->callbacks->write[0x5000] = acia_write;
        cpu->callbacks->read[0x5001] = acia_status;
        M6502_reset(cpu);
    } else {
        /* A MOS-like caller: JSR $0e00, then a completion trap. */
        memory[0x200] = 0x20; memory[0x201] = 0; memory[0x202] = 0x0e;
        memory[0x203] = 0x4c; memory[0x204] = 3; memory[0x205] = 2;
        cpu->registers->pc = 0x200; cpu->registers->s = 0xff;
    }
    signal(SIGALRM, timeout); alarm(20);
    for (;;) M6502_run(cpu);
    return 125;
}
