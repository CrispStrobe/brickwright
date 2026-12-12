; crt_preamble.asm -- included by z88dk's +z80 classic crt0 (CRT_INCLUDE_PREAMBLE)
; at the start of `start:`: the same machine set-up as hal/cpc/crt0.s.
    di
    ld      bc,0x7F8D       ; gate array: mode 1, lower+upper ROM off
    out     (c),c           ; (RAM holds an identical copy of this image)
