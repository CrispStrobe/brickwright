; bitmap.s -- points and lines on the C64 HAL's hires bitmap (gfx_c64.c).
; Bitmap at $E000-$FF3F (RAM under the KERNAL ROM), colour matrix at
; $D000-$D3E7 (RAM under the I/O area): both are reached with $01 = $34 and
; interrupts off (the NMI vector at $FFFA is pointed at an RTI by kernal.s).
;
; Coordinates are C64 pixels, (0,0) top left, signed 16-bit; points off the
; 320x200 screen are skipped. gfx_c64.c keeps them within +-4000 so that the
; line's error terms stay inside 16 bits.

        .export _bm_pset, _bm_line
        .export _bm_x0, _bm_y0, _bm_x1, _bm_y1, _bm_fg

        .zeropage
_bm_x0: .res 2
_bm_y0: .res 2
bmp:    .res 2          ; bitmap byte of the point (row base)
cmp_:   .res 2          ; colour matrix cell

        .bss
_bm_x1: .res 2
_bm_y1: .res 2
_bm_fg: .res 1          ; C64 colour of the pen
dx:     .res 2          ; |x1 - x0|
dy:     .res 2          ; -|y1 - y0|
err:    .res 2
e2:     .res 2
sxneg:  .res 1          ; $80: x steps down
syneg:  .res 1          ; $80: y steps down
fghi:   .res 1

        .rodata
; row r (y >> 3): bitmap $E000 + 320 * r, matrix $D000 + 40 * r
r320lo: .lobytes $E000+320*0, $E000+320*1, $E000+320*2, $E000+320*3, $E000+320*4
        .lobytes $E000+320*5, $E000+320*6, $E000+320*7, $E000+320*8, $E000+320*9
        .lobytes $E000+320*10, $E000+320*11, $E000+320*12, $E000+320*13, $E000+320*14
        .lobytes $E000+320*15, $E000+320*16, $E000+320*17, $E000+320*18, $E000+320*19
        .lobytes $E000+320*20, $E000+320*21, $E000+320*22, $E000+320*23, $E000+320*24
r320hi: .hibytes $E000+320*0, $E000+320*1, $E000+320*2, $E000+320*3, $E000+320*4
        .hibytes $E000+320*5, $E000+320*6, $E000+320*7, $E000+320*8, $E000+320*9
        .hibytes $E000+320*10, $E000+320*11, $E000+320*12, $E000+320*13, $E000+320*14
        .hibytes $E000+320*15, $E000+320*16, $E000+320*17, $E000+320*18, $E000+320*19
        .hibytes $E000+320*20, $E000+320*21, $E000+320*22, $E000+320*23, $E000+320*24
r40lo:  .lobytes $D000+40*0, $D000+40*1, $D000+40*2, $D000+40*3, $D000+40*4
        .lobytes $D000+40*5, $D000+40*6, $D000+40*7, $D000+40*8, $D000+40*9
        .lobytes $D000+40*10, $D000+40*11, $D000+40*12, $D000+40*13, $D000+40*14
        .lobytes $D000+40*15, $D000+40*16, $D000+40*17, $D000+40*18, $D000+40*19
        .lobytes $D000+40*20, $D000+40*21, $D000+40*22, $D000+40*23, $D000+40*24
r40hi:  .hibytes $D000+40*0, $D000+40*1, $D000+40*2, $D000+40*3, $D000+40*4
        .hibytes $D000+40*5, $D000+40*6, $D000+40*7, $D000+40*8, $D000+40*9
        .hibytes $D000+40*10, $D000+40*11, $D000+40*12, $D000+40*13, $D000+40*14
        .hibytes $D000+40*15, $D000+40*16, $D000+40*17, $D000+40*18, $D000+40*19
        .hibytes $D000+40*20, $D000+40*21, $D000+40*22, $D000+40*23, $D000+40*24
mask:   .byte $80, $40, $20, $10, $08, $04, $02, $01

        .code

; void bm_pset(void): the point (bm_x0, bm_y0) in colour bm_fg. In a cell
; whose background is bm_fg the pixel is cleared; otherwise it is set and
; bm_fg becomes the cell's foreground.
psout:  rts
_bm_pset:
        lda _bm_y0+1
        bne psout
        lda _bm_y0
        cmp #200
        bcs psout
        lda _bm_x0+1
        beq @in
        cmp #1
        bne psout
        lda _bm_x0
        cmp #64         ; 256 + 64 = 320
        bcs psout
@in:    lda _bm_y0
        lsr
        lsr
        lsr
        tay             ; character row
        lda _bm_x0
        and #$F8
        clc
        adc r320lo,y
        sta bmp
        lda _bm_x0+1
        adc r320hi,y
        sta bmp+1
        lda _bm_x0+1
        lsr
        lda _bm_x0
        ror
        lsr
        lsr             ; column 0..39
        clc
        adc r40lo,y
        sta cmp_
        lda r40hi,y
        adc #0
        sta cmp_+1
        lda _bm_fg
        asl
        asl
        asl
        asl
        sta fghi
        lda _bm_x0
        and #7
        tax
        lda _bm_y0
        and #7
        tay
        php
        sei
        lda $01
        pha
        lda #$34        ; RAM everywhere
        sta $01
        sty e2          ; pixel row in the cell
        ldy #0
        lda (cmp_),y
        and #$0F
        cmp _bm_fg
        beq @clear
        ora fghi
        sta (cmp_),y
        ldy e2
        lda (bmp),y
        ora mask,x
        sta (bmp),y
        jmp @done
@clear: ldy e2
        lda mask,x
        eor #$FF
        and (bmp),y
        sta (bmp),y
@done:  pla
        sta $01
        plp
        rts

; void bm_line(void): from (bm_x0, bm_y0) to (bm_x1, bm_y1), both ends
; included (Bresenham). bm_x0/bm_y0 end at the last point.
_bm_line:
        ldx #0
        sec
        lda _bm_x1
        sbc _bm_x0
        sta dx
        lda _bm_x1+1
        sbc _bm_x0+1
        sta dx+1
        bpl @dxok
        ldx #$80
        sec
        lda #0
        sbc dx
        sta dx
        lda #0
        sbc dx+1
        sta dx+1
@dxok:  stx sxneg
        ldx #$80
        sec
        lda _bm_y1
        sbc _bm_y0
        sta dy
        lda _bm_y1+1
        sbc _bm_y0+1
        sta dy+1
        bmi @dyok       ; y1 < y0: dy is -|y1 - y0| already, step up
        ora dy
        beq @dyok       ; zero
        ldx #0          ; y1 > y0: step down the screen, dy = -(y1 - y0)
        sec
        lda #0
        sbc dy
        sta dy
        lda #0
        sbc dy+1
        sta dy+1
@dyok:  stx syneg
        clc
        lda dx
        adc dy
        sta err
        lda dx+1
        adc dy+1
        sta err+1
@loop:  jsr _bm_pset
        lda _bm_x0
        cmp _bm_x1
        bne @step
        lda _bm_x0+1
        cmp _bm_x1+1
        bne @step
        lda _bm_y0
        cmp _bm_y1
        bne @step
        lda _bm_y0+1
        cmp _bm_y1+1
        bne @step
        rts
@step:  lda err         ; e2 = 2 * err
        asl
        sta e2
        lda err+1
        rol
        sta e2+1
        sec             ; e2 >= dy: err += dy, x0 += sx
        lda e2
        sbc dy
        lda e2+1
        sbc dy+1
        bmi @noxs
        clc
        lda err
        adc dy
        sta err
        lda err+1
        adc dy+1
        sta err+1
        bit sxneg
        bmi @xdn
        inc _bm_x0
        bne @noxs
        inc _bm_x0+1
        bne @noxs       ; always (x stays within +-4000)
@xdn:   lda _bm_x0
        bne @xd1
        dec _bm_x0+1
@xd1:   dec _bm_x0
@noxs:  sec             ; e2 <= dx: err += dx, y0 += sy
        lda dx
        sbc e2
        lda dx+1
        sbc e2+1
        bpl @ys
        jmp @loop
@ys:    clc
        lda err
        adc dx
        sta err
        lda err+1
        adc dx+1
        sta err+1
        bit syneg
        bmi @ydn
        inc _bm_y0
        bne @yl
        inc _bm_y0+1
@yl:    jmp @loop
@ydn:   lda _bm_y0
        bne @yd1
        dec _bm_y0+1
@yd1:   dec _bm_y0
        jmp @loop
