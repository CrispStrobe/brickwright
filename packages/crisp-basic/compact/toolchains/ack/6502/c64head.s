! c64head.s -- ACK (mach/6500) start-up, zero page runtime and KERNAL glue
! for CrispBASIC Compact on the C64 machine of compact/harness/c64.mjs, for
! the toolchain comparison (compact/toolchains). It takes the place of
! plat/eater65c02's boot.o and libsys head.s (BSD-3, ACK), from which it is
! adapted:
!   - the program is a PRG loaded at $0801; aout2prg.mjs writes the BASIC
!     SYS stub, and .text starts at $0900 with __start (256-byte aligned
!     sections, as the 6500 high-byte relocations need)
!   - data is loaded in place (no ROM copy); .bss is cleared here
!   - the zero page pseudo registers start at $02 and end below $90 (the
!     KERNAL owns $90-$FF; BASIC's $02-$8F is free with the BASIC ROM out)
!   - the BASIC ROM is banked out ($01 = $36: RAM to $CFFF, KERNAL and I/O
!     stay), interrupts stay on (the KERNAL's keyboard and screen editor)
!   - the EM software stack starts at $CFF0 and grows down
!   - console: k_chrout/k_chrin (toolchains/hal/hal_c64.c) call the KERNAL
!     CHROUT/CHRIN; putc_raw (libsys's write) uses CHROUT too

.define ADDR, ARTH, BASE, BRANCH, ERRPROC, EXG, HP, IGNMASK
.define LB, LBl, NBYTES, RETSIZE, RETURN, SIGN, SP, STACK
.define TRAPVAL, UNSIGN, Ytmp, hol0
.define Push, Pop, __start, __irq, __exit, _putc_raw, _sbrk
.define CVDST, CVSRC, CVAL, CFILL
.define EXIT, Mprint
.define begdata, begbss
.define _k_chrout, _k_chrin

CHROUT		= 0xFFD2
CHRIN		= 0xFFCF

! The section order of plat/eater65c02 (led merges sections by index):
!   0 .text  1 .rom  2 .data  3 .bss  4 .end  5 .zero  6 .vectors  7 .datacopy
! .vectors and .datacopy stay empty here.
.sect .text
.sect .rom
.sect .data
.sect .bss
.sect .end
.sect .zero
.sect .vectors
.sect .datacopy

! ---------------------------------------------------------------- page zero

.sect .zero
		.space 2	! $00/$01: the 6510's own I/O port
hol0:		.space 16	! line number / program name block
IGNMASK:	.space 2
ADDR:		.space 4	! indirect pointer and scratch
LB:		.space 2	! local base
LBl:		.space 2	! local base - BASE
SP:		.space 3	! software stack: [SP]=low, [SP+1]=high, SP+2=Y
HP:		.space 2	! heap pointer for sbrk
BRANCH:		.space 2
ERRPROC:	.space 2	! error handler address (0 = none)
Ytmp:		.space 1
EXG:		.space 2
ARTH:		.space 16	! arithmetic scratch
NBYTES:		.space 2
RETURN:		.space 4	! return value area
RETSIZE:	.space 1
SIGN:		.space 1
UNSIGN:		.space 1
TRAPVAL:	.space 1
STACK:		.space 1	! hardware stack pointer at entry
CPYDST:		.space 2	! .bss clear pointer
CVDST:		.space 2	! Cii/Cuu: destination size
CVSRC:		.space 2	! Cii/Cuu: source size
CVAL:		.space 4	! Cii/Cuu: bytes being converted
CFILL:		.space 1	! Cii/Cuu: 0x00 zero-extend, 0xFF sign-extend

BASE = 240

.sect .data
begdata:
.sect .bss
begbss:

! ---------------------------------------------------------------- startup
! (first in .text: the SYS stub jumps to $0900)

.sect .text
__start:
	cld
	lda #0x36		! BASIC ROM out: RAM $A000-$BFFF
	sta 0x01

	! Software stack: [SP]=0xCF00, Y=0xF0, so it starts at 0xCFF0.
	lda #0xF0
	sta LB
	sta SP+2
	lda #0
	sta SP
	sta ERRPROC
	sta ERRPROC+1
	sta hol0
	sta hol0+1
	lda #0xCF
	sta SP+1
	sta LB+1

	! Heap starts at endbss (sbrk; Compact does not use it).
	lda #[endbss].l
	sta HP
	lda #[endbss].h
	sta HP+1

	! Clear .bss (begbss .. endbss).
	lda #[begbss].l
	sta CPYDST
	lda #[begbss].h
	sta CPYDST+1
5:	lda CPYDST
	cmp #[endbss].l
	bne 6f
	lda CPYDST+1
	cmp #[endbss].h
	beq 8f
6:	ldy #0
	lda #0
	sta (CPYDST),y
	inc CPYDST
	bne 5b
	inc CPYDST+1
	jmp 5b

	! argc = 1, argv = { NULL }, envp = NULL, then the C entry.
8:	lda #0
	ldx #0
	jsr Push		! envp
	lda #[nullv].h
	ldx #[nullv].l
	jsr Push		! argv
	lda #0
	ldx #1
	jsr Push		! argc
	jsr __m_a_i_n
__exit:
EXIT:
9:	jmp 9b

__irq:
	rti

! ---------------------------------------------------------------- KERNAL

! void k_chrout(u8 c): CHROUT. The argument is a word at BASE+2.
_k_chrout:
	jsr Pro
	ldy #BASE+2
	lda (LBl),y
	jsr CHROUT
	ldy #0
	jmp Ret

! u8 k_chrin(void): CHRIN, the character returned as a word.
_k_chrin:
	jsr Pro
	jsr CHRIN
	tax
	lda #0
	jsr Push
	ldy #2
	jmp Ret

! void putc_raw(int c): for libsys's write(); returns 0 in RETURN.
_putc_raw:
	jsr Pro
	ldy #BASE+2
	lda (LBl),y
	jsr CHROUT
	lda #0
	sta RETURN
	sta RETURN+1
	ldy #0
	jmp Ret

! Mprint: print the zero-terminated string at A(high)/X(low).
Mprint:
	stx ADDR
	sta ADDR+1
	ldy #0
1:	lda (ADDR),y
	beq 2f
	jsr CHROUT
	iny
	bne 1b
2:	rts

! Push the register pair A(high)/X(low) on the EM stack.
Push:
	sty Ytmp
	ldy SP+2
	bne 1f
	dec SP+1
1:	dey
	dey
	sty SP+2
	pha
	txa
	sta (SP),y
	iny
	pla
	sta (SP),y
	ldy Ytmp
	rts

! Pop the register pair A(high)/X(low) from the EM stack.
Pop:
	sty Ytmp
	ldy SP+2
	lda (SP),y
	tax
	iny
	lda (SP),y
	iny
	bne 1f
	inc SP+1
1:	sty SP+2
	pha
	pla
	ldy Ytmp
	rts

! void* sbrk(int n): bump the heap pointer; fails above 0xC800 (2 KB below
! the software stack).
_sbrk:
	jsr Pro
	lda HP
	pha
	lda HP+1
	pha
	clc
	ldy #BASE+2
	lda HP
	adc (LBl),y
	tax
	iny
	lda HP+1
	adc (LBl),y
	cmp #0xC8
	bcs 1f
	sta HP+1
	stx HP
	pla
	sta RETURN+1
	pla
	sta RETURN
	ldy #2
	jmp Ret
1:	pla
	pla
	lda #0xFF
	sta RETURN
	sta RETURN+1
	ldy #2
	jmp Ret

.sect .bss
nullv:	.space 2		! empty argv vector
