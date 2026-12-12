#
! boot.s -- ACK (mach/z80, plat/z80native runtime) start-up for CrispBASIC
! Compact on the CPC test machine of compact/harness/cpc.mjs, for the
! toolchain comparison (compact/toolchains). It is plat/z80native/boot.s
! (BSD-3, ACK) with the memory map of hal/cpc/crt0.s: the CPC ROMs are
! switched off, .rom/.data/.bss sit above the console rings (from &C000,
! see build.sh), the stack starts at the top of RAM, and
! main() is called without arguments.

! Declare segments (the order is important).

.sect .text
.sect .rom
.sect .data
.sect .bss

.sect .text
begtext:
	di
	ld bc, 0x7F8D		! gate array: mode 1, lower+upper ROM off
	.data1 0xED, 0x49	! out (c),c (the ACK z80 assembler lacks it): RAM
				! holds an identical copy of this image
	ld sp, 0		! stack from the top of RAM (data is at &C000+)

	! Copy initialised data from ROM (endrom) to RAM (begdata..enddata).

	ld hl, endrom
	ld de, begdata
	ld bc, enddata
1:
	ld a, d
	cp b
	jp nz, 2f
	ld a, e
	cp c
	jp z, 3f
2:
	ld a, (hl)
	ld (de), a
	inc hl
	inc de
	jp 1b
3:

	! Clear BSS (begbss..endbss).

	ld hl, begbss
	ld bc, endbss
1:
	ld a, h
	cp b
	jp nz, 2f
	ld a, l
	cp c
	jp z, 3f
2:
	ld (hl), 0
	inc hl
	jp 1b
3:

	! main(void): CrispBASIC Compact never returns from it
	call __m_a_i_n

.define EXIT, __exit
EXIT:
__exit:
	di
1:
	halt
	jp 1b

! Define symbols at the beginning of our various segments, so that we can find
! them. (Except .text, which has already been done.)

.define begtext, begdata, begbss
.sect .data;       begdata:
.sect .rom;        begrom:
.sect .bss;        begbss:

! Some magic data. All EM systems need these.

.define ignmask, _errno
.comm ignmask, 2
.comm _errno, 2

! Scratch words kept for compatibility with the runtime's expectations.

.define .retadr, .retadr1
.define .bcreg, .areg
.define .tmp1, .fra, block1, block2, block3

.comm .retadr, 2        ! used to save return address
.comm .retadr1, 2       ! reserve
.comm .bcreg, 2
.comm .areg, 2
.comm .tmp1, 2
.comm .fra, 8           ! 8 bytes function return area
block1: .space 4        ! used by 32 bits divide and
block2: .space 4        ! multiply routines
block3: .space 4        ! must be contiguous (.comm doesn't guarantee this)

