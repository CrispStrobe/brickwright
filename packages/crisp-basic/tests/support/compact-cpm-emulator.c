/* SPDX-License-Identifier: BSD-3-Clause */
/* CPU execution with a minimal CP/M console ABI. Link with external libz80. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include "z80.h"
static unsigned char memory[65536];
static byte read_memory(int unused, ushort address) { (void)unused; return memory[address]; }
static void write_memory(int unused, ushort address, byte value) { (void)unused; memory[address] = value; }
static byte read_port(int unused, ushort port) { (void)unused; (void)port; return 255; }
static void write_port(int unused, ushort port, byte value) { (void)unused; (void)port; (void)value; }
int main(int argc, char **argv) {
    Z80Context cpu;
    FILE *file;
    unsigned long instructions;
    if (argc != 2 || !(file = fopen(argv[1], "rb"))) return 2;
    memset(memory, 0xa5, sizeof(memory));
    if (!fread(memory + 0x100, 1, 0xdf00, file) || !feof(file)) return 2;
    fclose(file);
    memset(&cpu, 0, sizeof(cpu));
    cpu.memRead = read_memory; cpu.memWrite = write_memory;
    cpu.ioRead = read_port; cpu.ioWrite = write_port;
    Z80RESET(&cpu); cpu.PC = 0x100; cpu.R1.wr.SP = 0xf000;
    memory[0xf000] = 0; memory[0xf001] = 0;
    memory[0] = 0xc3; memory[1] = 0; memory[2] = 0;
    memory[5] = 0xc3; memory[6] = 0; memory[7] = 0xe0;
    memory[0x80] = 0;
    for (instructions = 0; instructions < 200000000UL; instructions++) {
        if (cpu.PC == 0) return 0;
        if (cpu.PC == 5 || cpu.PC == 0xe000) {
            switch (cpu.R1.br.C) {
                case 0: return 0;
                case 2: if (putchar(cpu.R1.br.E) == EOF) return 3; break;
                case 12: cpu.R1.wr.HL = 0x22; cpu.R1.br.A = 0x22; break;
                default: fprintf(stderr, "Unsupported CP/M BDOS function %u\n", cpu.R1.br.C); return 4;
            }
            cpu.PC = memory[cpu.R1.wr.SP] | (memory[(cpu.R1.wr.SP + 1) & 65535] << 8);
            cpu.R1.wr.SP += 2;
        } else Z80Execute(&cpu);
    }
    fprintf(stderr, "CP/M instruction limit at %04x\n", cpu.PC);
    return 124;
}
