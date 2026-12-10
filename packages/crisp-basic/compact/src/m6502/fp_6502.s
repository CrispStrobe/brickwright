; fp_6502.s -- hand-written 6502 float core of CrispBASIC Compact (ca65, cc65
; calling convention): f_add, f_sub, f_mul, f_div, f_cmp and f_copy. Built
; with -DFP_ASM -DFP_ASM_COPY, which drop the C versions in src/fp.c. Results are bit-identical to the C
; code (same alignment, rounding and range checks); see fp.c for the format:
; 5 bytes, 32-bit little-endian mantissa with the sign in bit 31 and an
; implicit leading 1, byte 4 = exponent biased by 128, 0 = zero.
;
; cc65 fastcall: the last argument arrives in A/X, the first is on the C stack
; (popped with popax); s8 results are returned in A with X sign-extended.
; The llvm-mos build (hal/c64/build.sh llvm-mos) translates this file with
; tools/ca65-gnu.mjs; the parts that depend on the calling convention are
; under .ifdef LLVM_MOS.
; Scratch lives in the program's own zero page (segment ZEROPAGE); see
; hal/c64/c64.cfg for the zero-page budget on the C64.

.ifdef LLVM_MOS
; llvm-mos: pointer arguments arrive in the zero-page registers __rc2/__rc3
; (a) and __rc4/__rc5 (b), both free to clobber; an s8 result is in A.
ptr1 = __rc2
ptr2 = __rc4
        .zeropage __rc2, __rc4
        .import _error
.else
        .importzp ptr1, ptr2
        .import popax, _error
.endif
        .export _f_add, _f_sub, _f_mul, _f_div, _f_cmp, _f_copy

E_DIV0     = 3
E_OVERFLOW = 4

        .segment "ZEROPAGE"
ma:     .res 4          ; mantissa a / result
mb:     .res 4          ; mantissa b / divisor
lo:     .res 4          ; low product / trial difference
ea:     .res 1
eb:     .res 1
eh:     .res 1          ; high byte of the 16-bit exponent (mul/div)
sa:     .res 1
sb:     .res 1
rr:     .res 1          ; rounding bit / 33rd dividend bit
tb:     .res 5          ; negated copy of b for f_sub

        .code

; ---------------------------------------------------------------- f_copy(d, s)
_f_copy:
.ifndef LLVM_MOS
        sta ptr2
        stx ptr2+1
        jsr popax
        sta ptr1
        stx ptr1+1
.endif
        ldy #4
@c:     lda (ptr2),y
        sta (ptr1),y
        dey
        bpl @c
        rts

; ---------------------------------------------------------------- f_sub(a, b)
_f_sub:
.ifndef LLVM_MOS
        sta ptr2
        stx ptr2+1
.endif
        ldy #4
@cp:    lda (ptr2),y
        sta tb,y
        dey
        bpl @cp
        lda tb+4
        beq @z
        lda tb+3
        eor #$80
        sta tb+3
.ifdef LLVM_MOS
@z:     lda #<tb
        sta mos8(__rc4)
        lda #>tb
        sta mos8(__rc5)
.else
@z:     lda #<tb
        ldx #>tb
.endif
        ; fall through into f_add(a, tb)

; ---------------------------------------------------------------- f_add(a, b)
_f_add:
.ifndef LLVM_MOS
        sta ptr2
        stx ptr2+1
        jsr popax
        sta ptr1
        stx ptr1+1
.endif
        ldy #4
        lda (ptr2),y
        bne @bnz
        rts                     ; b = 0: a unchanged
@bnz:   sta eb
        lda (ptr1),y
        bne @anz
@copy:  lda (ptr2),y            ; a = 0: a = b
        sta (ptr1),y
        dey
        bpl @copy
        rts
@anz:   sta ea
        dey                     ; y = 3
        lda (ptr1),y
        tax
        and #$80
        sta sa
        txa
        ora #$80
        sta ma+3
        lda (ptr2),y
        tax
        and #$80
        sta sb
        txa
        ora #$80
        sta mb+3
        dey
        lda (ptr1),y
        sta ma+2
        lda (ptr2),y
        sta mb+2
        dey
        lda (ptr1),y
        sta ma+1
        lda (ptr2),y
        sta mb+1
        dey
        lda (ptr1),y
        sta ma
        lda (ptr2),y
        sta mb
        lda ea
        cmp eb
        bcs @noswap
        ldx #3                  ; ea < eb: swap so that a is the larger
@sw:    lda ma,x
        ldy mb,x
        sta mb,x
        sty ma,x
        dex
        bpl @sw
        lda sa
        ldy sb
        sta sb
        sty sa
        lda eb
        sec
        sbc ea
        tax                     ; d = eb - ea
        lda eb
        sta ea
        jmp @align
@noswap:
        sbc eb                  ; carry set
        tax                     ; d = ea - eb
@align: cpx #33
        bcc @near
        jmp store               ; d > 32: b vanishes
@near:  lda #0
        sta rr
        cpx #0
        beq @addsub
@bytes: cpx #9                  ; while (d > 8) mb >>= 8, d -= 8
        bcc @bits
        lda mb+1
        sta mb
        lda mb+2
        sta mb+1
        lda mb+3
        sta mb+2
        lda #0
        sta mb+3
        txa
        sbc #8                  ; carry set by cpx
        tax
        jmp @bytes
@bits:  dex                     ; while (--d) mb >>= 1
        beq @last
@bl:    lsr mb+3
        ror mb+2
        ror mb+1
        ror mb
        dex
        bne @bl
@last:  lsr mb+3                ; r = mb & 1, mb >>= 1
        ror mb+2
        ror mb+1
        ror mb
        rol rr
@addsub:
        lda sa
        cmp sb
        bne @sub
        clc                     ; same signs: t = ma + mb
        lda ma
        adc mb
        sta ma
        lda ma+1
        adc mb+1
        sta ma+1
        lda ma+2
        adc mb+2
        sta ma+2
        lda ma+3
        adc mb+3
        sta ma+3
        bcc @round
        ror ma+3                ; carry out: t = t >> 1 | $80000000, r = lsb
        ror ma+2
        ror ma+1
        ror ma
        lda #0
        rol a
        sta rr
        inc ea
        bne @round
        jmp ovf
@round: lda rr
        beq @st0
        inc ma
        bne @st0
        inc ma+1
        bne @st0
        inc ma+2
        bne @st0
        inc ma+3
        bne @st0
        lda #$80                ; wrapped: t = $80000000, ++e
        sta ma+3
        inc ea
        bne @st0
        jmp ovf
@st0:   jmp store

@sub:   lda ma+3                ; different signs: t = |ma - mb|
        cmp mb+3
        bne @cmpd
        lda ma+2
        cmp mb+2
        bne @cmpd
        lda ma+1
        cmp mb+1
        bne @cmpd
        lda ma
        cmp mb
@cmpd:  bcc @bbig
        sec
        lda ma
        sbc mb
        sta ma
        lda ma+1
        sbc mb+1
        sta ma+1
        lda ma+2
        sbc mb+2
        sta ma+2
        lda ma+3
        sbc mb+3
        sta ma+3
        jmp @norm
@bbig:  sec
        lda mb
        sbc ma
        sta ma
        lda mb+1
        sbc ma+1
        sta ma+1
        lda mb+2
        sbc ma+2
        sta ma+2
        lda mb+3
        sbc ma+3
        sta ma+3
        lda sb
        sta sa
@norm:  lda ma
        ora ma+1
        ora ma+2
        ora ma+3
        beq zeroa
@nb:    lda ma+3                ; while top byte is 0: shift by 8
        bne @nbit
        lda ea
        cmp #9
        bcc zeroa
        sbc #8
        sta ea
        lda ma+2
        sta ma+3
        lda ma+1
        sta ma+2
        lda ma
        sta ma+1
        lda #0
        sta ma
        jmp @nb
@nbit:  bmi store               ; then bit by bit
@nbl:   lda ea
        cmp #1
        beq zeroa
        asl ma
        rol ma+1
        rol ma+2
        rol ma+3
        dec ea
        lda ma+3
        bpl @nbl
        ; fall through

; store ma (bit 31 = implicit 1), sign sa, exponent ea into (ptr1)
store:  ldy #0
        lda ma
        sta (ptr1),y
        iny
        lda ma+1
        sta (ptr1),y
        iny
        lda ma+2
        sta (ptr1),y
        iny
        lda ma+3
        and #$7F
        ora sa
        sta (ptr1),y
        iny
        lda ea
        sta (ptr1),y
        rts

ovf:    lda #E_OVERFLOW
        jmp _error

zeroa:  ldy #4
        lda #0
@zl:    sta (ptr1),y
        dey
        bpl @zl
        rts

; load both operands for mul/div: ptr1 = a, ptr2 = b, ma/mb with implicit 1,
; sa = sign of the result
loadab: ldy #3
        lda (ptr1),y
        eor (ptr2),y
        and #$80
        sta sa
        lda (ptr1),y
        ora #$80
        sta ma+3
        lda (ptr2),y
        ora #$80
        sta mb+3
        dey
@l:     lda (ptr1),y
        sta ma,y
        lda (ptr2),y
        sta mb,y
        dey
        bpl @l
        rts

; range check of the 16-bit exponent eh:ea, then store (mexp() in fp.c)
mexp:   lda eh
        bmi zeroa               ; e < 0
        bne ovf                 ; e > 255
        lda ea
        beq zeroa               ; e = 0
        jmp store

; ---------------------------------------------------------------- f_mul(a, b)
_f_mul:
.ifndef LLVM_MOS
        sta ptr2
        stx ptr2+1
        jsr popax
        sta ptr1
        stx ptr1+1
.endif
        ldy #4
        lda (ptr1),y
        bne @anz
        rts                     ; a = 0
@anz:   lda (ptr2),y
        beq zeroa               ; b = 0
        clc                     ; e = a4 + b4 - 128 (16 bits)
        adc (ptr1),y
        sta ea
        lda #0
        adc #0
        sta eh
        lda ea
        sec
        sbc #128
        sta ea
        lda eh
        sbc #0
        sta eh
        jsr loadab
        ; 32x32 -> 64: high half in ma (multiplicand is moved to lo), low half in mb
        ldx #3
@mv:    lda ma,x
        sta lo,x
        lda #0
        sta ma,x
        dex
        bpl @mv
        ldx #32
        lsr mb+3
        ror mb+2
        ror mb+1
        ror mb
@ml:    bcc @na
        clc
        lda ma
        adc lo
        sta ma
        lda ma+1
        adc lo+1
        sta ma+1
        lda ma+2
        adc lo+2
        sta ma+2
        lda ma+3
        adc lo+3
        sta ma+3
@na:    ror ma+3
        ror ma+2
        ror ma+1
        ror ma
        ror mb+3
        ror mb+2
        ror mb+1
        ror mb
        dex
        bne @ml
        ; ma = P[63:32], mb = P[31:0]
        lda ma+3
        bmi @n
        asl mb+3                ; m = m << 1 | P31, e--, round bit = P30
        rol ma
        rol ma+1
        rol ma+2
        rol ma+3
        lda ea
        bne @d
        dec eh
@d:     dec ea
@n:     lda mb+3                ; round bit = top bit of what is left
        bpl @st
        inc ma
        bne @st
        inc ma+1
        bne @st
        inc ma+2
        bne @st
        inc ma+3
        bne @st
        lda #$80
        sta ma+3
        inc ea
        bne @st
        inc eh
@st:    jmp mexp

; ---------------------------------------------------------------- f_div(a, b)
_f_div:
.ifndef LLVM_MOS
        sta ptr2
        stx ptr2+1
        jsr popax
        sta ptr1
        stx ptr1+1
.endif
        ldy #4
        lda (ptr2),y
        bne @bnz
        lda #E_DIV0
        jmp _error
@bnz:   lda (ptr1),y
        bne @anz
        rts                     ; a = 0
@anz:   sec                     ; e = a4 - b4 + 128 (16 bits)
        sbc (ptr2),y
        sta ea
        lda #0
        sbc #0
        sta eh
        lda ea
        clc
        adc #128
        sta ea
        lda eh
        adc #0
        sta eh
        jsr loadab              ; ma = r (dividend), mb = d (divisor)
        lda #0
        sta lo                  ; reuse: quotient in tb[0..3]
        sta tb
        sta tb+1
        sta tb+2
        sta tb+3
        sta rr
        lda ma+3                ; r < d ?
        cmp mb+3
        bne @c0
        lda ma+2
        cmp mb+2
        bne @c0
        lda ma+1
        cmp mb+1
        bne @c0
        lda ma
        cmp mb
@c0:    bcs @ge
        inc rr                  ; c = 1, r <<= 1
        asl ma
        rol ma+1
        rol ma+2
        rol ma+3
        jmp @go
@ge:    inc ea                  ; else e++
        bne @go
        inc eh
@go:    ldx #32
@dl:    asl tb                  ; q <<= 1
        rol tb+1
        rol tb+2
        rol tb+3
        jsr trial               ; if (c || r >= d) { r -= d; q |= 1; }
        bcc @nq
        inc tb                  ; bit 0 is free after the shift
@nq:    asl ma                  ; c = r >> 31, r <<= 1
        rol ma+1
        rol ma+2
        rol ma+3
        lda #0
        rol a
        sta rr
        dex
        bne @dl
        jsr trial               ; round: if (c || r >= d) ++q
        bcc @q
        inc tb
        bne @q
        inc tb+1
        bne @q
        inc tb+2
        bne @q
        inc tb+3
        bne @q
        lda #$80
        sta tb+3
        inc ea
        bne @q
        inc eh
@q:     ldx #3
@cq:    lda tb,x
        sta ma,x
        dex
        bpl @cq
        jmp mexp

; trial subtraction for f_div: if (rr || ma >= mb) { ma -= mb; C = 1 } else C = 0
trial:  sec
        lda ma
        sbc mb
        sta lo
        lda ma+1
        sbc mb+1
        sta lo+1
        lda ma+2
        sbc mb+2
        sta lo+2
        lda ma+3
        sbc mb+3
        sta lo+3
        bcs @take               ; no borrow: r >= d
        lda rr
        bne @take
        clc
        rts
@take:  lda lo
        sta ma
        lda lo+1
        sta ma+1
        lda lo+2
        sta ma+2
        lda lo+3
        sta ma+3
        sec
        rts

; ---------------------------------------------------------------- f_cmp(a, b)
; returns -1, 0, 1 in A (X = sign extension)
_f_cmp:
.ifndef LLVM_MOS
        sta ptr2
        stx ptr2+1
        jsr popax
        sta ptr1
        stx ptr1+1
.endif
        ldy #3
        lda (ptr1),y
        and #$80
        sta sa
        lda (ptr2),y
        and #$80
        sta sb
        iny
        lda (ptr1),y
        bne @anz
        lda (ptr2),y
        bne @bsign
        lda #0                  ; both zero
        tax
        rts
@bsign: lda sb                  ; a = 0: sb ? 1 : -1
        bne pos
        beq neg
@anz:   lda (ptr2),y
        bne @bnz
@asign: lda sa                  ; b = 0 or signs differ: sa ? -1 : 1
        bne neg
        beq pos
@bnz:   lda sa
        cmp sb
        bne @asign
        lda (ptr1),y            ; exponents
        cmp (ptr2),y
        bne @mag
        dey                     ; y = 3: mantissa without the sign bit
        lda (ptr1),y
        and #$7F
        sta ea
        lda (ptr2),y
        and #$7F
        cmp ea                  ; C = (b3 >= a3); compare a3 against b3 instead
        bne @m3
        dey
@ml:    lda (ptr1),y
        cmp (ptr2),y
        bne @mag
        dey
        bpl @ml
        lda #0                  ; equal
        tax
        rts
@m3:    ; flags from cmp b3,a3: C=1 if b3 >= a3 (here b3 > a3, as not equal)
        bcs @less
        bcc @greater
@mag:   bcc @less               ; a < b in magnitude
@greater:
        lda sa
        bne neg
        beq pos
@less:  lda sa
        bne pos
neg:    lda #$FF
        tax
        rts
pos:    lda #1
        ldx #0
        rts
