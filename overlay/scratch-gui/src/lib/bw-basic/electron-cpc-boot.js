// SPDX-License-Identifier: BSD-3-Clause
export const number = lines => lines.map((line, i) => {
    const record = (i + 1) + ' ' + line;
    if (record.length > 238 || /[^ -~]/.test(record)) throw new Error('Review CPC record ' + record);
    return record;
}).join('\n') + '\n';

// The &AF00 page is unused static RAM in this particular ROM pair.
// Map expansion bank 4 over &4000..&7FFF only during the transfer. The
// code, arguments and data live above that window. No firmware calls or
// stack access with the bank selected. C0 restores the ordinary map.
// The boot file is separate so that CHAIN releases the assembler source.
export function cpcBoot (name, learner = false) {
    if (!/^(en|de)[a-z]+$/.test(name)) throw new Error('Invalid CPC activity');
    return number([
        'REM SPDX-License-Identifier: BSD-3-Clause',
        'P%=&AF00',
        '[OPT 0', 'LD HL,(&AFF0)', 'LD DE,&AFF4', 'JP &AF20', ']',
        'P%=&AF10',
        '[OPT 0', 'LD DE,(&AFF0)', 'LD HL,&AFF4', 'JP &AF20', ']',
        'P%=&AF20',
        '[OPT 0', 'DI', 'LD BC,&7FC4', 'OUT (C),C', 'LD BC,4', 'LDIR', 'LD BC,&7FC0', 'OUT (C),C', 'EI', 'RET', ']',
        'P%=&AF40',
        '[OPT 0', 'DI', 'LD BC,&7FC4', 'OUT (C),C', 'LD HL,(&AFF0)', 'LD (HL),0', 'LD D,H', 'LD E,L', 'INC DE',
        'LD BC,(&AFF4)', 'LDIR', 'LD BC,&7FC0', 'OUT (C),C', 'EI', 'RET', ']',
        // A verified gallery lesson can hand its BBCZ80 CALL table to
        // the host between frames. All other boots install just RET.
        // &AF6C is the LD A,(&AFE3) wait loop, after the three stores.
        'P%=&AF60', '[OPT 0',
        ...(learner ? ['LD (&AFE0),IX', 'LD (&AFE2),A', 'LD A,245', 'LD (&AFE3),A',
            'LD A,(&AFE3)', 'OR A', 'JR NZ,&AF6C'] : []),
        'RET', ']',
        'Z%=0:CHAIN "' + name + '"'
    ]);
}
