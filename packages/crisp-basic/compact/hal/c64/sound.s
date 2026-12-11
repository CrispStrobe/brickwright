; sound.s -- the SID voices of SOUND, ENV and ENT (sound_c64.c has the
; rules). snd_start sets voices up from snd_req; the interrupt, chained in
; front of the KERNAL's IRQ vector, runs durations and envelopes at 60 Hz
; (5/300 s per interrupt; the envelopes count in 1/300 s). The X register
; holds the voice (0-2) throughout; per-voice state lives in 3-byte arrays.
; snd_start runs with interrupts off, so the interrupt can use the same
; scratch bytes without saving them.

        .export _snd_init, _snd_start, _snd_busy, _snd_req, _snd_envs

CINV    = $0314         ; IRQ vector
SID     = $D400         ; voice 1; voice 2 +7, voice 3 +14
SIDVOL  = $D418

        .zeropage
ep:     .res 2          ; envelope pointer
kernirq: .res 2         ; the KERNAL's IRQ handler (zero page: a JMP (ind)
                        ; pointer must not straddle a page)

        .bss
_snd_busy: .res 1       ; bit v: voice v plays
_snd_req:               ; filled by hal_sound_env (sound_c64.c)
r_ch:   .res 1
r_per:  .res 2
r_dur:  .res 2
r_vol:  .res 1
r_env:  .res 1
r_ent:  .res 1
r_nz:   .res 1
_snd_envs: .res 480     ; ENV 1-15, then ENT 1-15, 16 bytes each

wave:   .res 3          ; $40 pulse, $80 noise
vol0:   .res 3          ; start volume
vol:    .res 3          ; current volume
lvl:    .res 3          ; the level the SID was gated to
hw:     .res 3          ; a hardware section changed attack/decay
noise:  .res 3
per0l:  .res 3          ; start tone period
per0h:  .res 3
perl:   .res 3          ; current tone period
perh:   .res 3
durl:   .res 3          ; SOUND's duration
durh:   .res 3
lfl:    .res 3          ; duration > 0: 1/300 s left (24 bits)
lfm:    .res 3
lfh:    .res 3
ael:    .res 3          ; amplitude envelope
aeh:    .res 3
apl:    .res 3          ; its next section
aph:    .res 3
asec:   .res 3          ; sections left
astep:  .res 3          ; steps left in the section
adone:  .res 3          ; ended, the volume holds
asize:  .res 3
apause: .res 3
atl:    .res 3          ; 1/300 s left in this step (signed)
ath:    .res 3
tel:    .res 3          ; tone envelope
teh:    .res 3
tql:    .res 3
tqh:    .res 3
tsec:   .res 3
tstep:  .res 3
tdone:  .res 3
tsize:  .res 3
tpause: .res 3
ttl:    .res 3
tth:    .res 3

tl:     .res 1          ; scratch
th:     .res 1
dvd:    .res 3          ; division: dividend, then quotient
dvs:    .res 2          ; divisor
rem:    .res 2
cnt:    .res 1
shape:  .res 1

        .rodata
bits:   .byte 1, 2, 4
sidoff: .byte 0, 7, 14
env_default: .byte 1, 1, 0, 200         ; envelope 0: constant for 2 s
env_none: .byte 0
; SID decay times (15 -> 0) for rates 0-15 in 1/300 s; attack is 3x faster
timel:  .lobytes 2, 7, 14, 22, 34, 50, 61, 72, 90, 225, 450, 720, 900, 2700, 4500, 7200
timeh:  .hibytes 2, 7, 14, 22, 34, 50, 61, 72, 90, 225, 450, 720, 900, 2700, 4500, 7200

        .code

; void snd_init(void): chain the interrupt in front of the KERNAL's
_snd_init:
        sei
        lda CINV
        sta kernirq
        lda CINV+1
        sta kernirq+1
        lda #<irq
        sta CINV
        lda #>irq
        sta CINV+1
        cli
        rts

; void snd_start(void): start snd_req on the voices it names
_snd_start:
        lda #$0F
        sta SIDVOL      ; master volume, no filter
        sei
        ldx #0
@v:     lda bits,x
        and r_ch
        beq @n
        jsr start1
@n:     inx
        cpx #3
        bne @v
        cli
        rts

start1: jsr ch_stop
        ldy #$40
        lda r_nz
        sta noise,x
        beq @w
        ldy #$80
@w:     tya
        sta wave,x
        ldy sidoff,x
        lda #0
        sta SID+2,y
        sta SID+5,y     ; attack 2 ms, decay 6 ms
        sta SID+6,y
        sta hw,x
        sta lvl,x
        lda #8
        sta SID+3,y     ; pulse width $800: 50%
        lda r_vol
        sta vol0,x
        lda r_per
        sta per0l,x
        lda r_per+1
        sta per0h,x
        lda r_dur
        sta durl,x
        asl a           ; 1/300 s left = 3 * duration
        sta lfl,x
        lda r_dur+1
        sta durh,x
        rol a
        sta lfm,x
        lda #0
        rol a
        sta lfh,x
        clc
        lda lfl,x
        adc durl,x
        sta lfl,x
        lda lfm,x
        adc durh,x
        sta lfm,x
        bcc @e
        inc lfh,x
@e:     lda r_env       ; amplitude envelope
        bne @a
        lda #<env_default
        ldy #>env_default
        bne @as
@a:     jsr envoff
        adc #<_snd_envs
        pha
        lda #>_snd_envs
        adc #0
        tay
        pla
@as:    sta ael,x
        tya
        sta aeh,x
        lda r_ent       ; tone envelope
        bne @t
        lda #<env_none
        ldy #>env_none
        bne @ts
@t:     jsr envoff
        adc #<(_snd_envs+240)
        pha
        lda #>(_snd_envs+240)
        adc #0
        tay
        pla
@ts:    sta tel,x
        tya
        sta teh,x
        lda bits,x
        ora _snd_busy
        sta _snd_busy
        jsr t_restart   ; the period (and a first step)
        jmp a_restart   ; the volume: gates the voice unless 0

; A = envelope 1-15 -> A = 16 * (A - 1), carry clear
envoff: sec
        sbc #1
        asl a
        asl a
        asl a
        asl a
        clc
        rts

ch_stop:                ; gate off (release), the voice is free
        ldy sidoff,x
        lda wave,x
        sta SID+4,y
        lda bits,x
        eor #$FF
        and _snd_busy
        sta _snd_busy
        rts

gate:                   ; gate the voice again: attack from the current level
        ldy sidoff,x
        lda wave,x
        sta SID+4,y
        ora #1
        sta SID+4,y
        rts

; the volume as the sustain level; upwards the SID needs a new attack
set_vol:
        ldy sidoff,x
        lda vol,x
        asl a
        asl a
        asl a
        asl a
        sta SID+6,y
        lda hw,x
        beq @s
        lda #0
        sta SID+5,y
        sta hw,x
        sta lvl,x
@s:     lda vol,x
        cmp lvl,x
        sta lvl,x
        beq @r
        bcs gate
@r:     rts

; the SID frequency of the current period (or noise period)
set_freq:
        lda noise,x
        beq @tone
        cmp #2
        bcc @max
        sta dvs         ; 66517 / noise period
        lda #0
        sta dvs+1
        lda #$D5
        sta dvd
        lda #$03
        sta dvd+1
        lda #$01
        bne @div
@tone:  lda perh,x
        bne @per
        lda perl,x
        beq @zero       ; no tone: the oscillator stops
        cmp #17
        bcc @max
@per:   lda perl,x      ; 1064276 / period
        sta dvs
        lda perh,x
        sta dvs+1
        lda #$54
        sta dvd
        lda #$3D
        sta dvd+1
        lda #$10
@div:   sta dvd+2
        jsr div
@put:   ldy sidoff,x
        lda dvd
        sta SID,y
        lda dvd+1
        sta SID+1,y
        rts
@zero:  sta dvd
        sta dvd+1
        beq @put
@max:   lda #$FF
        sta dvd
        sta dvd+1
        bne @put

; dvd (24 bits) / dvs (16 bits) -> dvd; X and Y kept
div:    lda #0
        sta rem
        sta rem+1
        lda #24
        sta cnt
@l:     asl dvd
        rol dvd+1
        rol dvd+2
        rol rem
        rol rem+1
        lda rem
        sec
        sbc dvs
        sta tl
        lda rem+1
        sbc dvs+1
        bcc @s
        sta rem+1
        lda tl
        sta rem
        inc dvd
@s:     dec cnt
        bne @l
        rts

; A = pause in 1/100 s (0 = 256) -> tl/th = 1/300 s
p3:     sta tl
        lda #0
        sta th
        lda tl
        bne @n
        lda #3
        sta th
        rts
@n:     asl a
        rol th
        clc
        adc tl
        sta tl
        bcc @r
        inc th
@r:     rts

; ---- amplitude envelope; C clear on return: the sound ended ----
a_restart:
        lda ael,x
        sta ep
        lda aeh,x
        sta ep+1
        ldy #0
        lda (ep),y
        and #7
        cmp #6
        bcc @n
        lda #5
@n:     sta asec,x
        clc
        lda ael,x
        adc #1
        sta apl,x
        lda aeh,x
        adc #0
        sta aph,x
        lda #0
        sta astep,x
        sta adone,x
        sta atl,x
        sta ath,x
        lda vol0,x
        sta vol,x
a_step: lda astep,x
        bne @do
        lda asec,x
        bne @sect
        lda durh,x      ; the envelope has run out
        bmi @rep
        ora durl,x
        beq @stop
        lda #1          ; a set duration: hold the last volume
        sta adone,x
        sec
        rts
@rep:   inc durl,x      ; repeated: once less
        bne @r1
        inc durh,x
@r1:    lda durl,x
        ora durh,x
        beq @stop
        lda ael,x       ; an empty envelope cannot repeat
        sta ep
        lda aeh,x
        sta ep+1
        ldy #0
        lda (ep),y
        and #7
        bne a_restart
@stop:  jsr ch_stop
        clc
        rts
@sect:  dec asec,x
        lda apl,x
        sta ep
        clc
        adc #3
        sta apl,x
        lda aph,x
        sta ep+1
        adc #0
        sta aph,x
        ldy #1
        lda (ep),y
        sta asize,x
        iny
        lda (ep),y
        sta apause,x
        ldy #0
        lda (ep),y      ; step count
        bmi @hw
        bne @steps
        lda asize,x     ; 0: absolute volume
        and #15
        sta vol,x
        jmp @out
@steps: sta astep,x
@do:    dec astep,x
        clc
        lda vol,x
        adc asize,x
        and #15
        sta vol,x
@out:   jsr set_vol
        lda apause,x
        jsr p3
@add:   clc
        lda atl,x
        adc tl
        sta atl,x
        lda ath,x
        adc th
        sta ath,x
        sec
        rts
; hardware section (=shape,period): the SID's own envelope, at the rate
; nearest one cycle of the CPC's (period x 256 us = period x 5 / 64 1/300 s)
@hw:    and #15
        sta shape
        lda asize,x     ; dvd = period * 5
        sta dvd
        lda apause,x
        sta dvd+1
        lda #0
        sta dvd+2
        lda dvd
        asl a
        sta tl
        lda dvd+1
        rol a
        sta th
        lda #0
        rol a
        sta cnt
        asl tl
        rol th
        rol cnt
        clc
        lda tl
        adc dvd
        sta dvd
        lda th
        adc dvd+1
        sta dvd+1
        lda cnt
        adc #0
        sta dvd+2
        ldy #6          ; >> 6
@sh:    lsr dvd+2
        ror dvd+1
        ror dvd
        dey
        bne @sh
        lda dvd
        ora dvd+1
        bne @t1
        inc dvd         ; at least one 1/300 s
@t1:    lda dvd
        sta tl
        lda dvd+1
        sta th
        lda shape
        and #4
        beq @fall
        asl tl          ; rising: attack, 3x the decay rate
        rol th
        clc
        lda tl
        adc dvd
        sta tl
        lda th
        adc dvd+1
        sta th
        jsr rate
        asl a
        asl a
        asl a
        asl a
        bcc @ad         ; (carry is clear)
@fall:  jsr rate
@ad:    ldy sidoff,x
        sta SID+5,y
        lda #0
        ldy shape
        cpy #11
        beq @full
        cpy #13
        bne @sus
@full:  lda #$F0
@sus:   ldy sidoff,x
        sta SID+6,y
        lda #1
        sta hw,x
        jsr gate
        lda dvd
        sta tl
        lda dvd+1
        sta th
        jmp @add

; tl/th = a time in 1/300 s -> A = the first SID rate that takes as long
rate:   ldy #0
@l:     cpy #15
        beq @d
        lda timeh,y
        cmp th
        bcc @nx
        bne @d
        lda timel,y
        cmp tl
        bcs @d
@nx:    iny
        bne @l
@d:     tya
        rts

; ---- tone envelope ----
t_restart:
        lda tel,x
        sta ep
        lda teh,x
        sta ep+1
        ldy #0
        lda (ep),y
        and #7
        cmp #6
        bcc @n
        lda #5
@n:     sta tsec,x
        clc
        lda tel,x
        adc #1
        sta tql,x
        lda teh,x
        adc #0
        sta tqh,x
        lda #0
        sta tstep,x
        sta ttl,x
        sta tth,x
        sta tdone,x
        lda per0l,x
        sta perl,x
        lda per0h,x
        sta perh,x
        jsr set_freq
        lda tsec,x
        bne t_step
        inc tdone,x     ; no sections
        rts
t_step: lda tstep,x
        bne @do
        lda tsec,x
        bne @sect
        lda tel,x
        sta ep
        lda teh,x
        sta ep+1
        ldy #0
        lda (ep),y
        bmi t_restart   ; a repeating envelope starts again
        lda #1
        sta tdone,x
        rts
@sect:  dec tsec,x
        lda tql,x
        sta ep
        clc
        adc #3
        sta tql,x
        lda tqh,x
        sta ep+1
        adc #0
        sta tqh,x
        ldy #1
        lda (ep),y
        sta tsize,x
        iny
        lda (ep),y
        sta tpause,x
        ldy #0
        lda (ep),y      ; step count
        cmp #$F0
        bcc @rel
        and #15         ; &F0 + n: absolute period
        sta perh,x
        lda tsize,x
        sta perl,x
        jmp @out
@rel:   cmp #0
        beq @wait       ; no steps: a pause
        sta tstep,x
@do:    dec tstep,x
        ldy #0          ; period += signed step size, 12 bits
        lda tsize,x
        bpl @pos
        dey
@pos:   clc
        adc perl,x
        sta perl,x
        tya
        adc perh,x
        and #$0F
        sta perh,x
@out:   jsr set_freq
@wait:  lda tpause,x
        jsr p3
        clc
        lda ttl,x
        adc tl
        sta ttl,x
        lda tth,x
        adc th
        sta tth,x
        rts

; ---- the interrupt ----
irq:    lda _snd_busy
        bne @go
        jmp (kernirq)
@go:    ldx #2
@v:     lda bits,x
        and _snd_busy
        bne @on
        jmp @next
@on:    lda durh,x      ; duration > 0: count it down
        bmi @env
        ora durl,x
        beq @env
        sec
        lda lfl,x
        sbc #5
        sta lfl,x
        lda lfm,x
        sbc #0
        sta lfm,x
        lda lfh,x
        sbc #0
        sta lfh,x
        bmi @stop
        ora lfm,x
        ora lfl,x
        bne @env
@stop:  jsr ch_stop
        jmp @next
@env:   lda adone,x
        bne @tone
        sec
        lda atl,x
        sbc #5
        sta atl,x
        bcs @al
        dec ath,x
@al:    lda adone,x
        bne @tone
        lda ath,x
        bmi @as
        ora atl,x
        bne @tone
@as:    jsr a_step
        bcs @al
        bcc @next       ; ended
@tone:  lda tdone,x
        bne @next
        sec
        lda ttl,x
        sbc #5
        sta ttl,x
        bcs @tl
        dec tth,x
@tl:    lda tdone,x
        bne @next
        lda tth,x
        bmi @ts
        ora ttl,x
        bne @next
@ts:    jsr t_step
        jmp @tl
@next:  dex
        bmi @done
        jmp @v
@done:  jmp (kernirq)
