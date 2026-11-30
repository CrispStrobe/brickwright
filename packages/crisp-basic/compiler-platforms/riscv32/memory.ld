/* SPDX-License-Identifier: BSD-3-Clause. Original CrispBASIC RV32 layout. */
OUTPUT_ARCH(riscv)
ENTRY(_start)
MEMORY { RAM (rwx) : ORIGIN = 0x1000, LENGTH = 4M - 0x1000 }
PHDRS { code PT_LOAD FLAGS(5); data PT_LOAD FLAGS(6); tls PT_TLS FLAGS(4); }
SECTIONS {
    .text ORIGIN(RAM) : {
        KEEP(*(.text.cb_start))
        *(.text*) *(.rodata*) *(.srodata*)
        . = ALIGN(16);
    } > RAM :code
    .data : { __data_start = .; *(.data*) *(.sdata*) . = ALIGN(16); } > RAM :data
    __global_pointer$ = __data_start + 0x800;
    .tdata : { __tls_base = .; *(.tdata*) } > RAM :data :tls
    .tbss (NOLOAD) : { __bss_start = .; *(.tbss*) . = ALIGN(8); } > RAM :data :tls
    .bss (NOLOAD) : { *(.bss*) *(.sbss*) *(COMMON) . = ALIGN(8); __bss_end = .; } > RAM :data
    __heap_start = .;
    __stack_top = ORIGIN(RAM) + LENGTH(RAM);
    __stack_bottom = __stack_top - 32K;
    __heap_end = __stack_bottom;
    /DISCARD/ : { *(.comment) *(.note*) }
}
ASSERT(_start == 0x1000, "RV32 entry must be at 0x1000")
ASSERT(__heap_start + 1024 <= __heap_end, "RV32 program leaves less than 1 KiB heap below reserved stack")
