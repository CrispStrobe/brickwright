// SPDX-License-Identifier: BSD-3-Clause
// Independent byte-console adapters. Keep the embedded C in sync with compiler-platforms/retro.

export const COMPACT_COMPILER_TARGETS = Object.freeze([
    {
        "id": "cpm8080",
        "aliases": [],
        "toolchain": "ack",
        "format": "com",
        "extension": ".com",
        "numericProfile": "portable-integer",
        "backend": "crispbasic-c89",
        "artifactExtensions": []
    },
    {
        "id": "cpmz80",
        "aliases": [],
        "toolchain": "sdcc",
        "format": "com",
        "extension": ".com",
        "numericProfile": "portable-integer",
        "backend": "crispbasic-c89",
        "artifactExtensions": []
    },
    {
        "id": "msdos",
        "aliases": [],
        "toolchain": "ack",
        "format": "mz",
        "extension": ".exe",
        "numericProfile": "portable-integer",
        "backend": "crispbasic-c89",
        "artifactExtensions": []
    },
    {
        "id": "unixv7",
        "aliases": [],
        "toolchain": "ack",
        "format": "aout",
        "extension": ".exe",
        "numericProfile": "portable-integer",
        "backend": "crispbasic-c89",
        "artifactExtensions": []
    },
    {
        "id": "eater6502",
        "aliases": [],
        "toolchain": "cc65",
        "format": "rom",
        "extension": ".bin",
        "numericProfile": "portable-integer",
        "backend": "crispbasic-c89",
        "artifactExtensions": []
    },
    {
        "id": "bbct",
        "aliases": [],
        "toolchain": "cc65",
        "format": "bbc-tube",
        "extension": ".bin",
        "numericProfile": "portable-integer",
        "backend": "crispbasic-c89",
        "artifactExtensions": []
    },
    {
        "id": "bbctiny",
        "aliases": [],
        "toolchain": "cc65",
        "format": "bbc-tube",
        "extension": ".bin",
        "numericProfile": "portable-integer",
        "backend": "crispbasic-c89",
        "artifactExtensions": []
    },
    {
        "id": "bbct6502",
        "aliases": [],
        "toolchain": "cc65",
        "format": "bbc-tube",
        "extension": ".bin",
        "numericProfile": "portable-integer",
        "backend": "crispbasic-c89",
        "artifactExtensions": []
    },
    {
        "id": "stc89c52rc",
        "aliases": [],
        "toolchain": "sdcc",
        "format": "ihex",
        "extension": ".ihx",
        "numericProfile": "portable-integer",
        "backend": "crispbasic-c89",
        "artifactExtensions": []
    },
    {
        "id": "ataritos",
        "aliases": [],
        "toolchain": "m68k-gcc-68000",
        "format": "tos",
        "extension": ".tos",
        "numericProfile": "portable-integer",
        "backend": "crispbasic-c89",
        "artifactExtensions": [
            ".elf"
        ]
    },
    {
        "id": "amigacpm",
        "aliases": [],
        "toolchain": "m68k-gcc-68000",
        "format": "cpm68k",
        "extension": ".68k",
        "numericProfile": "portable-integer",
        "backend": "crispbasic-c89",
        "artifactExtensions": [
            ".elf"
        ]
    },
    {
        "id": "fuzix6303",
        "aliases": [],
        "toolchain": "fcc",
        "format": "fuzix",
        "extension": ".exe",
        "numericProfile": "portable-integer",
        "backend": "crispbasic-c89",
        "artifactExtensions": []
    },
    {
        "id": "em44",
        "aliases": [],
        "toolchain": "ack-em",
        "format": "em-load",
        "extension": ".em",
        "numericProfile": "portable-integer",
        "backend": "crispbasic-c89",
        "artifactExtensions": [
            ".e"
        ]
    },
    {
        "id": "em22",
        "aliases": [],
        "toolchain": "ack-em",
        "format": "em22-load",
        "extension": ".em",
        "numericProfile": "portable-integer",
        "backend": "crispbasic-c89",
        "artifactExtensions": [
            ".e"
        ]
    },
    {
        "id": "bk10dx",
        "aliases": [],
        "toolchain": "ack-pdp11",
        "format": "bk-load-image",
        "extension": ".bin",
        "numericProfile": "portable-integer",
        "backend": "crispbasic-c89",
        "artifactExtensions": [
            ".ack"
        ]
    }
].map(Object.freeze));

const platforms = {
    "native": "host",
    "compact-host": "host",
    "cpm8080": "ack-cpm",
    "cpmz80": "sdcc-cpm",
    "msdos": "msdos",
    "unixv7": "unixv7",
    "bbct": "bbc-mos",
    "bbctiny": "bbc-mos",
    "bbct6502": "bbc-mos",
    "eater6502": "eater6502",
    "stc89c52rc": "stc89c52rc",
    "ataritos": "ataritos",
    "amigacpm": "cpm68k",
    "fuzix6303": "fuzix6303",
    "bk10dx": "bk10dx",
    "em44": "em44",
    "em22": "em22"
};

const sources = {
    "unixv7": "/* SPDX-License-Identifier: BSD-3-Clause */\n/* V7 syscalls keep the compact profile independent of stdio and heap state. */\nextern int write(int fd, const void *buffer, unsigned int length);\nextern int read(int fd, void *buffer, unsigned int length);\nextern void _exit(int status);\nstatic unsigned char cb_v7_byte;\nstatic void cb_init(void) {}\nstatic void cb_putchar(unsigned char value) {\n    cb_v7_byte = value;\n    if (write(1, &cb_v7_byte, 1) != 1) _exit(1);\n}\nstatic int cb_getchar(void) {\n    return read(0, &cb_v7_byte, 1) == 1 ? cb_v7_byte : -1;\n}\nstatic void cb_exit(int status) { _exit(status); for (;;) {} }\n",
    "em44": "/* SPDX-License-Identifier: BSD-3-Clause */\n/* ACK EM44 libsys calls: the same bytes on em_int and on each native ACK target. */\nextern int write(int fd, const void *buffer, unsigned int length);\nextern int read(int fd, void *buffer, unsigned int length);\nextern void _exit(int status);\nstatic unsigned char cb_em_byte;\nstatic void cb_init(void) {}\nstatic void cb_putchar(unsigned char value) {\n    cb_em_byte = value;\n    if (write(1, &cb_em_byte, 1) != 1) _exit(1);\n}\nstatic int cb_getchar(void) {\n    return read(0, &cb_em_byte, 1) == 1 ? cb_em_byte : -1;\n}\nstatic void cb_exit(int status) { _exit(status); for (;;) {} }\n",
    "em22": "/* SPDX-License-Identifier: BSD-3-Clause */\n/* ACK EM22 libsys calls on em_int: int, unsigned int and pointers are 16-bit. */\nextern int write(int fd, const void *buffer, unsigned int length);\nextern int read(int fd, void *buffer, unsigned int length);\nextern void _exit(int status);\nstatic unsigned char cb_em_byte;\nstatic void cb_init(void) {}\nstatic void cb_putchar(unsigned char value) {\n    cb_em_byte = value;\n    if (write(1, &cb_em_byte, 1) != 1) _exit(1);\n}\nstatic int cb_getchar(void) {\n    return read(0, &cb_em_byte, 1) == 1 ? cb_em_byte : -1;\n}\nstatic void cb_exit(int status) { _exit(status); for (;;) {} }",
    "ack-cpm": "/* SPDX-License-Identifier: BSD-3-Clause */\n/* Direct BDOS calls preserve bytes; ACK stdio adds CR before LF. */\n#include <cpm.h>\nstatic void cb_init(void) {}\nstatic void cb_putchar(unsigned char value) { cpm_conout(value); }\nstatic int cb_getchar(void) { return (int)cpm_conin(); }\nstatic void cb_exit(int status) { (void)status; cpm_exit(); for (;;) {} }\n",
    "ataritos": "/* SPDX-License-Identifier: BSD-3-Clause */\n/* Direct 68000 C bindings supplied by our GEMDOS startup. */\nextern void crispbasic_tos_putchar(int value);\nextern int crispbasic_tos_getchar(void);\nextern void crispbasic_tos_exit(int status);\nstatic void cb_init(void) {}\nstatic void cb_putchar(unsigned char value) { crispbasic_tos_putchar((int)value); }\nstatic int cb_getchar(void) { return crispbasic_tos_getchar(); }\nstatic void cb_exit(int status) { crispbasic_tos_exit(status); for (;;) {} }\n",
    "bbc-mos": "/* SPDX-License-Identifier: BSD-3-Clause */\n/* BBC MOS byte calls also apply to the Tube MOS interface. */\n#ifndef __CC65__\n#error \"The BBC MOS adapter requires cc65\"\n#endif\n#include <stdlib.h>\nstatic unsigned char cb_mos_byte;\nstatic void cb_init(void) {}\nstatic void cb_putchar(unsigned char value) {\n    cb_mos_byte = value;\n    __asm__(\"lda %v\", cb_mos_byte);\n    __asm__(\"jsr $ffee\");\n}\nstatic int cb_getchar(void) {\n    __asm__(\"jsr $ffe0\");\n    __asm__(\"sta %v\", cb_mos_byte);\n    return (int)cb_mos_byte;\n}\nstatic void cb_exit(int status) { exit(status); }\n",
    "bk10dx": "/* SPDX-License-Identifier: BSD-3-Clause */\n/* The BK-0010 monitor binding is linked by the direct PDP-11 C driver. */\nextern void crispbasic_bk_putchar(unsigned char value);\nextern int crispbasic_bk_getchar(void);\nextern void crispbasic_bk_exit(int status);\nstatic void cb_init(void) {}\nstatic void cb_putchar(unsigned char value) { crispbasic_bk_putchar(value); }\nstatic int cb_getchar(void) { return crispbasic_bk_getchar(); }\nstatic void cb_exit(int status) { crispbasic_bk_exit(status); for (;;) {} }\n",
    "cpm68k": "/* SPDX-License-Identifier: BSD-3-Clause */\n/* Supplied by the independent CP/M-68K C toolchain's BDOS binding. */\nextern long bdos(short function, long parameter);\nstatic void cb_init(void) {}\nstatic void cb_putchar(unsigned char value) { (void)bdos(2, (long)value); }\nstatic int cb_getchar(void) { return (int)(bdos(1, 0L) & 255); }\nstatic void cb_exit(int status) { (void)status; (void)bdos(0, 0L); for (;;) {} }\n",
    "eater6502": "/* SPDX-License-Identifier: BSD-3-Clause */\n/* Fixed 1 MHz W65C02, W65C51 ACIA at $5000, 19200 8N1. */\n#include <stdlib.h>\nstatic void cb_init(void) {\n    *(volatile unsigned char *)0x5001 = 0;\n    *(volatile unsigned char *)0x5002 = 0x0b;\n    *(volatile unsigned char *)0x5003 = 0x1f;\n}\nstatic void cb_putchar(unsigned char value) {\n    volatile unsigned int delay;\n    *(volatile unsigned char *)0x5000 = value;\n    /* W65C51 TDRE is unreliable; this conservative loop exceeds a byte time. */\n    for (delay = 0; delay < 128; ++delay) {}\n}\nstatic int cb_getchar(void) {\n    while ((*(volatile unsigned char *)0x5001 & 8) == 0) {}\n    return (int)*(volatile unsigned char *)0x5000;\n}\nstatic void cb_exit(int status) { exit(status); }\n",
    "host": "/* SPDX-License-Identifier: BSD-3-Clause */\n#include <stdio.h>\n#include <stdlib.h>\nstatic void cb_init(void) {}\nstatic void cb_putchar(unsigned char value) { (void)putchar(value); }\nstatic int cb_getchar(void) { return getchar(); }\nstatic void cb_exit(int status) { exit(status); }\n",
    "sdcc-cpm": "/* SPDX-License-Identifier: BSD-3-Clause */\n#ifndef __SDCC_z80\n#error \"The CP/M Z80 byte adapter requires SDCC's Z80 target\"\n#endif\n/* Specify the stack ABI explicitly, independently of the compiler default. */\nstatic void cb_putchar(unsigned char value) __naked __sdcccall(0) {\n    value;\n    __asm\n        ld hl, #2\n        add hl, sp\n        ld e, (hl)\n        ld c, #2\n        call 5\n        ret\n    __endasm;\n}\nstatic int cb_getchar(void) __naked __sdcccall(0) {\n    __asm\n        ld c, #1\n        call 5\n        ld l, a\n        ld h, #0\n        ret\n    __endasm;\n}\nstatic void cb_exit(int status) __naked __sdcccall(0) {\n    status;\n    __asm\n        jp 0\n    __endasm;\n}\nstatic void cb_init(void) {}\n",
    "stc89c52rc": "/* SPDX-License-Identifier: BSD-3-Clause */\n/* STC89C52RC, 11.0592 MHz crystal, 12T, UART 9600 8N1. */\n#ifndef __SDCC_mcs51\n#error \"The STC89C52RC adapter requires SDCC's MCS-51 target\"\n#endif\n#include <8052.h>\nstatic void cb_init(void) {\n    SCON = 0x50;\n    PCON &= 0x7f;\n    TMOD = (TMOD & 0x0f) | 0x20;\n    TH1 = 0xfd;\n    TL1 = 0xfd;\n    TR1 = 1;\n    TI = 1;\n}\nstatic void cb_putchar(unsigned char value) {\n    while (!TI) {}\n    TI = 0;\n    SBUF = value;\n}\nstatic int cb_getchar(void) {\n    unsigned char value;\n    while (!RI) {}\n    value = SBUF;\n    RI = 0;\n    return (int)value;\n}\nstatic void cb_exit(int status) {\n    (void)status;\n    while (!TI) {}\n    for (;;) {}\n}\n",
    "fuzix6303": "/* SPDX-License-Identifier: BSD-3-Clause */\n/* Direct FUZIX read/write/_exit bindings; no stdio translation or buffering. */\nextern int cb_oswrite(int fd, const void *buffer, unsigned int length);\nextern int cb_osread(int fd, void *buffer, unsigned int length);\nextern void cb_osexit(int status);\nstatic unsigned char cb_fuzix_byte;\nstatic void cb_init(void) {}\nstatic void cb_putchar(unsigned char value) {\n    cb_fuzix_byte = value;\n    if (cb_oswrite(1, &cb_fuzix_byte, 1) != 1)\n        cb_osexit(1);\n}\nstatic int cb_getchar(void) {\n    return cb_osread(0, &cb_fuzix_byte, 1) == 1 ? cb_fuzix_byte : -1;\n}\nstatic void cb_exit(int status) { cb_osexit(status); for (;;) {} }\n",
    "msdos": "/* SPDX-License-Identifier: BSD-3-Clause */\n/* ACK raw DOS handle I/O avoids a second CRLF translation in stdio. */\n#include <stdlib.h>\nextern int _sys_rawwrite(int fd, const char *buffer, unsigned int length);\nextern int _sys_rawread(int fd, char *buffer, unsigned int length);\nstatic void cb_init(void) {}\nstatic void cb_putchar(unsigned char value) {\n    char byte = (char)value;\n    if (_sys_rawwrite(1, &byte, 1) != 1) exit(1);\n}\nstatic int cb_getchar(void) {\n    unsigned char byte;\n    return _sys_rawread(0, (char *)&byte, 1) == 1 ? byte : -1;\n}\nstatic void cb_exit(int status) { exit(status); }\n"
};

export function isCompactTarget(target) {
    const name = typeof target === 'string' ? target : target?.id;
    return name === 'compact-host' || COMPACT_COMPILER_TARGETS.some(item => item.id === name);
}

export function compactPlatform(target = 'native') {
    const name = typeof target === 'string' ? target : target?.id;
    const platform = platforms[name];
    if (!platform) throw new TypeError('No independent compact console adapter for ' + JSON.stringify(name));
    return sources[platform];
}
