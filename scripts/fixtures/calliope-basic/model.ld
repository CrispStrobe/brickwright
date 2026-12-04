/* SPDX-License-Identifier: BSD-3-Clause */
ENTRY(Reset_Handler)
MEMORY {
    FLASH (rx) : ORIGIN = 0x18000, LENGTH = 144K
    RAM (rwx) : ORIGIN = 0x20002000, LENGTH = 8K
}
__stack_top = ORIGIN(RAM) + LENGTH(RAM);
SECTIONS {
    .text : { KEEP(*(.vectors)) *(.text*) *(.rodata*) } > FLASH
    .ARM.extab : { *(.ARM.extab*) } > FLASH
    .ARM.exidx : { *(.ARM.exidx*) } > FLASH
    .data : { . = ALIGN(4); __data_start = .; *(.data*); . = ALIGN(4); __data_end = .; } > RAM AT > FLASH
    __data_load = LOADADDR(.data);
    .bss (NOLOAD) : { . = ALIGN(4); __bss_start = .; *(.bss*) *(COMMON); . = ALIGN(4); __bss_end = .; } > RAM
    end = .;
    __heap_end = __stack_top - 4096;
    ASSERT(end <= __heap_end, "RAM must leave 4 KiB for stack")
}
