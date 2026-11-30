/* SPDX-License-Identifier: BSD-3-Clause */
/* CPU execution with direct FUZIX write/exit ABI traps; link external 6800.c. */
#include <stdio.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include "6800.h"
static uint8_t memory[65536];
uint8_t m6800_read(struct m6800 *cpu, uint16_t a) { (void)cpu; return memory[a]; }
uint8_t m6800_debug_read(struct m6800 *cpu, uint16_t a) { return m6800_read(cpu, a); }
void m6800_write(struct m6800 *cpu, uint16_t a, uint8_t v) { (void)cpu; memory[a] = v; }
void m6800_sci_change(struct m6800 *cpu) { (void)cpu; }
void m6800_tx_byte(struct m6800 *cpu, uint8_t v) { (void)cpu; (void)v; }
void m6800_port_output(struct m6800 *cpu, int p) { (void)cpu; (void)p; }
uint8_t m6800_port_input(struct m6800 *cpu, int p) { (void)cpu; (void)p; return 255; }
void m68hc11_port_direction(struct m6800 *cpu, int p) { (void)cpu; (void)p; }
void m68hc11_spi_begin(struct m6800 *cpu, uint8_t v) { (void)cpu; (void)v; }
uint8_t m68hc11_spi_done(struct m6800 *cpu) { (void)cpu; return 255; }
static unsigned word(unsigned a) { return (memory[a & 65535] << 8) | memory[(a + 1) & 65535]; }
int main(int argc, char **argv) {
    FILE *file;
    struct m6800 cpu;
    unsigned long instructions;
    if (argc != 2 || !(file = fopen(argv[1], "rb"))) return 2;
    memset(memory, 0xa5, sizeof(memory));
    if (!fread(memory + 0x100, 1, 0xef00, file) || !feof(file)) return 2;
    fclose(file);
    if (word(0x100) != 0x80a8) return 2;
    memory[0xfffe] = 1; memory[0xffff] = memory[0x10c];
    memset(&cpu, 0, sizeof(cpu)); m6800_reset(&cpu, CPU_6303, INTIO_6803, 3); cpu.s = 0xefff;
    for (instructions = 0; instructions < 200000000UL; instructions++) {
        if (memory[cpu.pc] == 0x3f) {
            unsigned fd = word(cpu.s + 3), ptr = word(cpu.s + 5), len = word(cpu.s + 7), n;
            if (cpu.a == 0 && cpu.b == 2) return fd & 255;
            if (cpu.a != 8 || cpu.b != 6 || fd != 1 || ptr + len > 65536) {
                fprintf(stderr, "Unexpected FUZIX syscall %u/%u fd=%u\n", cpu.a, cpu.b, fd); return 4;
            }
            for (n = 0; n < len; n++) if (putchar(memory[ptr + n]) == EOF) return 3;
            cpu.a = len >> 8; cpu.b = len; cpu.x = 0; cpu.pc++;
        } else m6800_execute(&cpu);
    }
    fprintf(stderr, "FUZIX instruction limit at %04x\n", cpu.pc); return 124;
}
