; SPDX-License-Identifier: BSD-3-Clause
; Independent fixed-load FUZIX executable and FCC 6303 ABI startup.
; FUZIX kernel ABI: A = syscall, B = argument byte count; D = result.
	.setcpu 6303
	.code
head:
	.word $80a8
	.byte 2,3
	.byte >head,0
	.word __code_size
	.word __data_size
	.word __bss_size
	.byte <start,0,4,0
	.word 0
start:
	clr @zero
	ldd #1
	std @one
	ldx #__bss
clear_bss:
	cpx #__end
	beq ready
	clr ,x
	inx
	bra clear_bss
ready:
	jsr _main
	pshb
	psha
	jsr _cb_osexit
halt:
	bra halt
	.export _cb_osexit
_cb_osexit:
	ldd #$0002
	swi
	bra halt
	.export _cb_osread
_cb_osread:
	ldd #$0706
	swi
	rts
	.export _cb_oswrite
_cb_oswrite:
	ldd #$0806
	swi
	rts
