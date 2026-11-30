/* SPDX-License-Identifier: BSD-3-Clause */
/* Test-only machine/loader, linked to an independently built Musashi CPU.
 * This is not shipped in generated programs. It loads real OS containers and
 * implements only the documented byte-console/termination BDOS/GEMDOS ABI. */
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "m68k.h"

#define RAM_SIZE (2U * 1024U * 1024U)
static unsigned char memory[RAM_SIZE];
static unsigned long instructions;
static int is_tos;

static void fail(const char *message) {
    fprintf(stderr, "68000 oracle: %s (PC=%08x)\n", message, m68k_get_reg(NULL, M68K_REG_PC));
    exit(125);
}
static void check(uint32_t address, unsigned width) {
    if (address > RAM_SIZE - width) fail("access outside RAM");
}
uint32_t cpu_read_byte(uint32_t address) { check(address, 1); return memory[address]; }
uint32_t cpu_read_word(uint32_t address) {
    check(address, 2); return (uint32_t)memory[address] * 256 + memory[address + 1];
}
uint32_t cpu_read_long(uint32_t address) {
    return cpu_read_word(address) * 65536U + cpu_read_word(address + 2);
}
uint32_t cpu_read_word_dasm(uint32_t address) { return cpu_read_word(address); }
uint32_t cpu_read_long_dasm(uint32_t address) { return cpu_read_long(address); }
void cpu_write_byte(uint32_t address, uint32_t value) { check(address, 1); memory[address] = value; }
void cpu_write_word(uint32_t address, uint32_t value) {
    check(address, 2); memory[address] = value >> 8; memory[address + 1] = value;
}
void cpu_write_long(uint32_t address, uint32_t value) {
    cpu_write_word(address, value >> 16); cpu_write_word(address + 2, value);
}

void cpu_instr_callback(int pc) {
    uint32_t sp, function;
    if (++instructions > 200000000UL) fail("instruction budget exhausted");
    if (pc == 0x180) fail("CPU exception (requires a real 68000 instruction stream)");
    if (pc == 0x100) {
        if (!is_tos) fail("GEMDOS trap in CP/M program");
        sp = m68k_get_reg(NULL, M68K_REG_SP);
        function = cpu_read_word(sp + 6);
        switch (function) {
            case 0: exit(0);
            case 2: putchar((int)cpu_read_word(sp + 8)); break;
            case 7: m68k_set_reg(M68K_REG_D0, getchar()); break;
            case 0x4c: exit(cpu_read_word(sp + 8) & 255);
            default: fail("unexpected GEMDOS function");
        }
    } else if (pc == 0x104) {
        if (is_tos) fail("BDOS trap in TOS program");
        function = m68k_get_reg(NULL, M68K_REG_D0) & 65535;
        switch (function) {
            case 0: exit(0);
            case 1: m68k_set_reg(M68K_REG_D0, getchar()); break;
            case 2: putchar(m68k_get_reg(NULL, M68K_REG_D1) & 255); break;
            default: fail("unexpected BDOS function");
        }
    }
}

static uint32_t be32(const unsigned char *data) {
    return (uint32_t)data[0] * 16777216U + (uint32_t)data[1] * 65536U + (uint32_t)data[2] * 256U + data[3];
}
int main(int argc, char **argv) {
    FILE *file;
    unsigned char *image;
    long length;
    uint32_t base, text, data, bss, symbols, cursor, offset, previous, i;
    if (argc < 3 || argc > 4) { fprintf(stderr, "usage: m68000-oracle cpm|tos file [load-address]\n"); return 2; }
    is_tos = !strcmp(argv[1], "tos");
    if (!is_tos && strcmp(argv[1], "cpm")) return 2;
    file = fopen(argv[2], "rb");
    if (!file) fail("cannot open executable");
    fseek(file, 0, SEEK_END); length = ftell(file); rewind(file);
    if (length < 28 || length > 1024 * 1024) fail("invalid executable length");
    image = malloc((size_t)length);
    if (!image || fread(image, 1, (size_t)length, file) != (size_t)length) fail("cannot read executable");
    fclose(file);
    if (image[0] != 0x60 || image[1] != 0x1a) fail("OS header is not 0x601a");
    text = be32(image + 2); data = be32(image + 6); bss = be32(image + 10); symbols = be32(image + 14);
    base = is_tos ? (argc == 4 ? (uint32_t)strtoul(argv[3], NULL, 0) : 0x900) : be32(image + 22);
    if (base < 0x500 || base % 2 || text > RAM_SIZE || data > RAM_SIZE || bss > RAM_SIZE ||
        base + text + data + bss + 4096 > RAM_SIZE || 28U + text + data + symbols > (uint32_t)length)
        fail("invalid executable sections");
    memcpy(memory + base, image + 28, text + data);
    if (is_tos) {
        if (image[26] || image[27]) fail("TOS image is not relocatable");
        cursor = 28 + text + data + symbols;
        if (cursor + 4 > (uint32_t)length) fail("missing TOS relocations");
        offset = be32(image + cursor); cursor += 4;
        if (offset) {
            previous = 0;
            for (;;) {
                if (offset < previous || offset % 2 || offset + 4 > text + data) fail("invalid relocation location");
                cpu_write_long(base + offset, cpu_read_long(base + offset) + base); previous = offset;
                do {
                    if (cursor >= (uint32_t)length) fail("truncated relocation stream");
                    i = image[cursor++];
                    if (!i) goto relocated;
                    offset += i == 1 ? 254 : i;
                } while (i == 1);
            }
        }
relocated:
        cpu_write_long(base - 256, base - 256); cpu_write_long(base - 252, RAM_SIZE);
        cpu_write_long(base - 248, base); cpu_write_long(base - 244, text);
        cpu_write_long(base - 240, base + text); cpu_write_long(base - 236, data);
        cpu_write_long(base - 232, base + text + data); cpu_write_long(base - 228, bss);
    } else if (!image[26] && !image[27]) fail("CP/M image needs absolute relocation flag");
    free(image);
    for (i = 8; i < 256; i += 4) cpu_write_long(i, 0x180);
    cpu_write_long(0, RAM_SIZE - 8); cpu_write_long(4, base);
    cpu_write_long(0x84, 0x100); cpu_write_long(0x88, 0x104);
    cpu_write_word(0x100, 0x4e73); cpu_write_word(0x104, 0x4e73); /* RTE */
    cpu_write_long(RAM_SIZE - 4, base - 256);
    m68k_init(); m68k_set_cpu_type(M68K_CPU_TYPE_68000); m68k_pulse_reset();
    for (;;) m68k_execute(100000);
}
