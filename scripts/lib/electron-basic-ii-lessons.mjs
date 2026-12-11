// SPDX-License-Identifier: BSD-3-Clause
import {monochrome} from './electron-basic-ii-compact.mjs';

export function greeter (source) {
    if (!source.includes('DIM an%(31),ay$(31),o%(7)')) throw Error('Review GREETER tables');
    return monochrome(source)
        .replace('ae%=(Z%=&454C53 AND T%>0)\n', '')
        .replace('IF NOT bp% THEN\n', '').replace('bp%=TRUE\nENDIF\n', '')
        .replace(/:PROCah\b|^PROCah\n/gm, '').replace('DEF PROCah\nENDPROC\n', '')
        .replace('IF c%=228 OR c%=246 OR c%=252 c%-=32\n', '')
        .replace(/IF \(ASC\(b\$\)>=32 .* THEN/, 'IF ASC(b$)>=32 AND ASC(b$)<=126 THEN')
        .replace(/GCOL 0,1:RECTANGLE 976[^]*?\nENDPROC/, 'ENDPROC')
        .replace('FOR j%=1 TO 3\nIF FNbv(e%*3+j%-1,a%,h%,g%) THEN =j%\nNEXT',
            'j%=1\nWHILE j%<=3\nIF FNbv(e%*3+j%-1,a%,h%,g%) THEN =j%\nj%+=1\nENDWHILE')
        .replace('PROCbl\nREPEAT\nPROCbx', 'PROCbl\nWHILE NOT k%\nPROCbx')
        .replace('UNTIL k%\nENDPROC\nDEF PROCbx', 'ENDWHILE\nENDPROC\nDEF PROCbx')
        // The four selector fields each hold a single value from 0 to 4.
        .replace('an%(31)', 'an% 31')
        // The 32 mood and 24 priority replies each reserve 34 ASCII
        // characters plus CR. Repeated edits cannot fragment BASIC's heap.
        .replace('ay$(31)', 'ay% 1119').replace('t$(23)', 't% 839')
        .replace(/\b(ay|t)\$\(([^)]+)\)/g, '$($1%+35*($2))')
        .replace('z%(23),aa%(23),ab%(23)', 'z% 23,aa% 23,ab% 23')
        .replace(/\b(an|z|aa|ab)%\(([^)]+)\)/g, '$1%?($2)');
}

// Three 24-pixel passengers. Each row is three adjacent UDG bytes.
// Keep the vessel, farmer and cargo labels independent of the stamp.
const pictures = [
    // Fox
    [
        0x000000, 0x000000, 0x000204, 0x00030c, 0x00039c, 0x8003fc,
        0xc003fc, 0xe003ec, 0x7003fe, 0x783fff, 0x7ffffe, 0x3ffff8,
        0x1ffff0, 0x0ffff0, 0x07fff0, 0x03ffe0, 0x01f0e0, 0x01b060,
        0x019860, 0x018060, 0x01c070, 0x000000, 0x000000, 0x000000
    ],
    // Hen
    [
        0x000000, 0x0000a8, 0x0000f8, 0x0001f8, 0x0001d8, 0x8001fe,
        0xc001ff, 0x6001f0, 0xb003f0, 0x5ffff0, 0x3fcff0, 0x3e37e0,
        0x1f01e0, 0x0fc3e0, 0x0fffc0, 0x07ff80, 0x01fe00, 0x009000,
        0x009000, 0x009000, 0x00d800, 0x000000, 0x000000, 0x000000
    ],
    // Bound wheat
    [
        0x001000, 0x803801, 0x403803, 0x70910e, 0x39693c, 0x099a30,
        0x26b964, 0x775aee, 0x3bb9dc, 0x0b5ad0, 0x19bb98, 0x0d5ab0,
        0x0799e0, 0x035ac0, 0x019980, 0x00db00, 0x007e00, 0x03ffc0,
        0x007e00, 0x00db00, 0x019980, 0x0300c0, 0x000000, 0x000000
    ]
];
function stamps () {
    const definitions = [];
    for (const picture of pictures) {
        for (let y = 0; y < 24; y += 8) {
            for (const shift of [16, 8, 0]) {
                const rows = picture.slice(y, y + 8).map(bits => (bits >> shift) & 255);
                definitions.push('VDU 23,' + (224 + definitions.length) + ',' + rows.join(','));
            }
        }
    }
    return definitions.join('\n');
}

export function rivergame (source) {
    if (!source.includes('DIM h%(3),am%(127),az%(127)')) throw Error('Review RIVERGAME history');
    return monochrome(source)
        .replace('ai%=(Z%=&454C53 AND T%>0)\n', '')
        .replace('IF NOT cf% THEN\n', '').replace('cf%=TRUE\nENDIF\n', '')
        .replace(/:PROCbx\b|^PROCbx\n/gm, '').replace('DEF PROCbx\nENDPROC\n', '')
        .replaceAll('1 << (', '2^(')
        .replace('FOR i%=1 TO 5\nIF INSTR("0123456789",MID$(bj$,i%,1))=0 =FALSE\nNEXT',
            'i%=1\nWHILE i%<=5\nIF INSTR("0123456789",MID$(bj$,i%,1))=0 =FALSE\ni%+=1\nENDWHILE')
        // 128 turns. Old state (0..15) and passenger (0..3) each fit a byte.
        .replace('am%(127),az%(127)', 'am% 127,az% 127')
        .replace(/\b(am|az)%\(([^)]+)\)/g, '$1%?($2)')
        .replaceAll('RECTANGLE FILL 48,256,416,560', 'RECTANGLE 48,256,416,560')
        .replaceAll('RECTANGLE FILL 816,256,416,560', 'RECTANGLE 816,256,416,560')
        .replace('DEF PROCcr\nOFF', 'DEF PROCcr\nOFF\n' + stamps() + '\nVDU 23,251,60,126,255,255,255,255,126,60')
        .replace('CIRCLE FILL x%,408,16', 'VDU 5:MOVE x%-16,424:VDU 251,4')
        .replace(/MOVE 464,256[^]*?\nNEXT\nFOR b%=1 TO 3/, `FOR ck%=0 TO 3
PRINT TAB(16,9+ck%*3);"~";TAB(21,10+ck%*3);"~";
NEXT
FOR b%=1 TO 3`)
        .replace(/DEF PROCcm\(b%,x%,y%\)[^]*?DEF PROCap/, `DEF PROCcm(b%,x%,y%)
LOCAL p%
p%=224+9*(b%-1)
VDU 5
MOVE x%-48,y%+48:VDU p%,p%+1,p%+2
MOVE x%-48,y%+16:VDU p%+3,p%+4,p%+5
MOVE x%-48,y%-16:VDU p%+6,p%+7,p%+8
VDU 4
ENDPROC
DEF PROCap`);
}
