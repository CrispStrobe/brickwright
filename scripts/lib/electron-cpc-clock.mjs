// SPDX-License-Identifier: BSD-3-Clause
// CLOCK draws 60 ticks and 12 numerals with trigonometry. On the open
// 6128 this took about eight emulated seconds on *every* update. Keep
// a clean face in bank 4, which CLOCK has to itself until the next CHAIN.
// The two entries live above BOOT's &AF60 learner code and below &AFE0.
// Use the same mode 1 ROM mask as the pinned MOS screen writer. Restore
// both maps every 128 bytes so firmware timer and keyboard interrupts
// run between chunks. No stack or firmware access while bank 4 is mapped.
const copier = [
    'P%=&AF80', '[OPT 0', 'LD HL,&C000', 'LD DE,&4000', 'JP &AFA0', ']',
    'P%=&AF90', '[OPT 0', 'LD HL,&4000', 'LD DE,&C000', 'JP &AFA0', ']',
    'P%=&AFA0', '[OPT 0', 'LD A,128', 'DI',
    'LD BC,&7FC4', 'OUT (C),C', 'LD BC,&7F89', 'OUT (C),C', 'LD BC,128', 'LDIR',
    'LD BC,&7F81', 'OUT (C),C', 'LD BC,&7FC0', 'OUT (C),C',
    'EI', 'DEC A', 'JR NZ,&AFA2', 'RET', ']'
];

export function clockDisplay (lines) {
    // The live loop already resets z% to -1 on a mode change, a new
    // time, or leaving the lab. Never cache the lab or big-digit mode.
    const source = [...lines];
    const replace = (line, ...replacement) => {
        const index = source.indexOf(line);
        if (index < 0 || source.lastIndexOf(line) !== index) throw new Error('Review CPC CLOCK: ' + line);
        source.splice(index, 1, ...replacement);
    };
    const footer = source.find(line => line.startsWith('VDU 17,1:VDU 31,0,30:PRINT '));
    if (!footer || source.some(line => /PROCzh\b|PROCzt\b|&AF[89A]0/i.test(line))) {
        throw new Error('Review CPC CLOCK layout or scratch space');
    }
    replace('PROCmain', ...copier, 'PROCmain');
    replace('IF g%<>z% PROCbk:z%=g%', 'IF g%<>z% THEN',
        'IF z%=-1 OR aa%=2 THEN PROCbk ELSE PROCzt', 'z%=g%', 'ENDIF');
    // Draw the static labels before saving the face. Every update
    // restores those pixels, including any text covered by the old hands.
    replace('IF aa%<>1 VDU 17,2:VDU 31,16,4:PRINT FNaz$');
    replace('PROCba(g%,TRUE)');
    replace(footer, footer, 'IF aa%<>2 PROCba(g%,TRUE)');
    replace('aq=c% MOD 60', 'IF bs% CALL &AF80', 'PROCzh(c%,bs%)', 'ENDPROC',
        'DEF PROCzt', 'CALL &AF90', 'PROCzh(g%,TRUE)', 'ENDPROC',
        'DEF PROCzh(c%,bs%)', 'LOCAL bb,ab,aq',
        'IF bs% AND aa%<>1 VDU 17,2:VDU 31,16,4:PRINT FNaz$', 'aq=c% MOD 60');
    return source;
}
