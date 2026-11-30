/* SPDX-License-Identifier: BSD-3-Clause. Original CrispBASIC SRAM layout. */
OUTPUT_ARCH(arm)
ENTRY(cb_reset)
MEMORY { RAM (rwx) : ORIGIN = 0x20000000, LENGTH = 264K }
PHDRS { code PT_LOAD FLAGS(5); data PT_LOAD FLAGS(6); }
SECTIONS {
    .text ORIGIN(RAM) : {
        KEEP(*(.vectors))
        KEEP(*(.text.cb_reset))
        *(.text*) *(.rodata*)
        . = ALIGN(8);
    } > RAM :code
    .ARM.extab : { *(.ARM.extab*) } > RAM :code
    .ARM.exidx : { __exidx_start = .; *(.ARM.exidx*) __exidx_end = .; } > RAM :code
    .data : { *(.data*) . = ALIGN(8); } > RAM :data
    .bss (NOLOAD) : {
        __bss_start = .;
        *(.bss*) *(COMMON)
        . = ALIGN(8);
        __bss_end = .;
    } > RAM :data
    __heap_start = .;
    __stack_top = ORIGIN(RAM) + LENGTH(RAM);
    __stack_bottom = __stack_top - 16K;
    __status_mailbox = __stack_bottom - 16;
    __heap_end = __status_mailbox;
    /DISCARD/ : { *(.comment) *(.note*) }
}
ASSERT(SIZEOF(.text) >= 192, "RP2040 vector table is missing")
ASSERT(__heap_start + 1024 <= __heap_end, "RP2040 program leaves less than 1 KiB heap below reserved stack")
