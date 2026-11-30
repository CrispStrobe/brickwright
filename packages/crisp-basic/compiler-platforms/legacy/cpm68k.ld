/* SPDX-License-Identifier: BSD-3-Clause */
/* Absolute Amiga CP/M-68K program, contiguous text/data/BSS at $500. */
OUTPUT_ARCH(m68k)
ENTRY(_start)
SECTIONS
{
    . = 0x500;
    .text : {
        KEEP(*(.text.startup))
        *(.text .text.*)
        *(.rodata .rodata.*)
        . = ALIGN(4);
    }
    .data : { *(.data .data.*) . = ALIGN(4); }
    .bss (NOLOAD) : {
        __bss_start = .;
        *(.bss .bss.*) *(COMMON)
        . = ALIGN(4);
        __bss_end = .;
    }
    __stack_top = 0x20500;
    ASSERT(__bss_end + 4096 <= __stack_top, "CP/M-68K program exceeds the 128 KiB TPA and 4 KiB stack budget")
    /DISCARD/ : { *(.comment) *(.note*) *(.eh_frame*) }
}
