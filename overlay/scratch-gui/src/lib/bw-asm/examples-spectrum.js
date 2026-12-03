// SPDX-License-Identifier: BSD-3-Clause
const fill = (address, count, value) => `    ld hl, #${address}
    ld de, #${address + 1}
    ld bc, #${count - 1}
    ld (hl), #${value}
    ldir
`;
const bitmap = 0x4000;
const attributes = 0x5800;
const starter = (id, label, labelDe, body, data = '') => ({
    id: 'spectrum-' + id,
    label,
    labelDe,
    source: `; Standalone ZX Spectrum 48K / 128K reset ROM.
    .area CODE (ABS)
    .org 0x0000
    di
${body}    halt
${data}`
});

export default [
    starter('border', 'Set the border color', 'Rahmenfarbe festlegen', `; The ULA border color is in bits 0–2 on port FE.
    ld a, #2
    out (0xfe), a
`),
    starter('paper', 'Fill the screen with blue paper', 'Den Bildschirm mit Blau füllen',
        `; Copy the first attribute across all 768 character cells.
${fill(attributes, 768, 0x08)}`),
    starter('pinstripes', 'Draw one-pixel vertical stripes', 'Senkrechte Pixelstreifen zeichnen',
        `; AA is the repeating pixel pattern 10101010.
${fill(attributes, 768, 0x47)}${fill(bitmap, 6144, 0xaa)}`),
    starter('scanlines', 'Draw black and green scanlines', 'Schwarze und grüne Bildzeilen zeichnen',
        `${fill(attributes, 768, 0x44)}; H bit zero is the lowest bit of the pixel row.
    ld hl, #0x4000
next_byte:
    ld a, h
    and #1
    jr z, paint
    ld a, #0xff
paint:
    ld (hl), a
    inc hl
    ld a, h
    cp #0x58
    jr nz, next_byte
`),
    starter('checkerboard', 'Draw an attribute checkerboard', 'Schachbrett aus Farbzellen zeichnen', `; Alternate the paper color across a row and reverse it on the next.
    ld hl, #0x5800
    ld c, #24
    ld a, #0x10
row:
    ld b, #32
column:
    ld (hl), a
    inc hl
    xor #0x20
    djnz column
    xor #0x20
    dec c
    jr nz, row
`),
    starter('rainbow', 'Draw eight horizontal color bands', 'Acht waagerechte Farbbänder zeichnen', `; Each block of 96 attributes colors three rows.
    ld hl, #0x5800
    ld c, #8
    xor a
band:
    ld b, #96
cell:
    ld (hl), a
    inc hl
    djnz cell
    add a, #8
    dec c
    jr nz, band
`),
    starter('glyph', 'Draw a glyph from eight bytes', 'Ein Zeichen aus acht Bytes zeichnen',
        `${fill(attributes, 768, 0x46)}; In the top character row, increment H to move down one pixel.
    ld hl, #0x400f
    ld de, #glyph
    ld b, #8
draw:
    ld a, (de)
    ld (hl), a
    inc h
    inc de
    djnz draw
`, `glyph:
    .db 0x18, 0x3c, 0x7e, 0xff, 0xff, 0x7e, 0x3c, 0x18
`),
    starter('diagonal', 'Shift one bit to draw a diagonal', 'Ein Bit für eine Diagonale verschieben',
        `${fill(attributes, 768, 0x45)}    ld hl, #0x4008
    ld a, #0x80
    ld b, #8
draw:
    ld (hl), a
    inc h
    srl a
    djnz draw
`),
    starter('window', 'Draw two colored panels', 'Zwei Farbflächen zeichnen',
        `${fill(attributes, 768, 0x09)}    ld sp, #0xfffe
    ld hl, #0x58a4
    ld c, #8
row:
    push hl
    ld b, #10
left:
    ld (hl), #0x30
    inc hl
    djnz left
    ld de, #4
    add hl, de
    ld b, #10
right:
    ld (hl), #0x68
    inc hl
    djnz right
    pop hl
    ld de, #32
    add hl, de
    dec c
    jr nz, row
`),
    starter('bright', 'Compare normal and bright ink', 'Normale und helle Tinte vergleichen',
        `${fill(bitmap, 6144, 0xff)}${fill(attributes, 384, 0x02)}${fill(attributes + 384, 384, 0x42)}`),
    starter('bars', 'Draw vertical color bars', 'Senkrechte Farbbalken zeichnen', `; Load a different paper color every four cells.
    ld hl, #0x5800
    ld d, #24
row:
    xor a
    ld c, #8
stripe:
    ld b, #4
cell:
    ld (hl), a
    inc hl
    djnz cell
    add a, #8
    dec c
    jr nz, stripe
    dec d
    jr nz, row
`),
    starter('keyboard', 'Light the border while Z is held', 'Rahmen beim Drücken von Z beleuchten',
        `; Port FEFE selects the bottom-left keyboard row. Z is bit 1, active low.
    ld bc, #0xfefe
poll:
    in a, (c)
    and #2
    jr z, pressed
    ld a, #1
    jr show
pressed:
    ld a, #6
show:
    out (0xfe), a
    jr poll
`)
];
