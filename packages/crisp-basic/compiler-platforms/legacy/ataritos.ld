/* SPDX-License-Identifier: BSD-3-Clause */
/* Link at zero and retain relocations for the real GEMDOS PRG writer. */
OUTPUT_ARCH(m68k)
ENTRY(_start)
SECTIONS
{
    . = 0;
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
        . += 4096;
        __stack_top = .;
    }
    ASSERT(__stack_top <= 512 * 1024, "Atari TOS program exceeds the 512 KiB image and stack budget")
    /DISCARD/ : { *(.comment) *(.note*) *(.eh_frame*) }
}
