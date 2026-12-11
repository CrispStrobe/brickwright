// SPDX-License-Identifier: BSD-3-Clause
// Optional Acorn Electron trials. Consume only the reviewed standalone MODE 4 listings.
import assert from 'node:assert/strict';

// BASIC II collects each argument of CALL as an address and type in page six.
// A one-byte RTS lets us ask the interpreter where the four five-byte reals
// live. LOCAL saves their previous values on the stack, keeping addresses fixed.
// D%, E%, F%, G% point at x, y, old x, old y. &70 selects the courier terrain.
// A normalised positive real with exponent 129+n is in [2^n,2^(n+1)).
// Return 0 for a whole segment in open sky or a box over the first pad.
// Any uncertain case returns 1, preserving FNnear and the exact two-foot sweep.
const clearance = `DEF PROCfast
DIM C% 99:?C%=96:x=0:y=0:ck=0:cl=0:CALL C%,x,y,ck,cl
D%=!&601 AND &FFFF:E%=!&604 AND &FFFF:F%=!&607 AND &FFFF:G%=!&60A AND &FFFF
FOR I%=0 TO 2 STEP 2:P%=C%:[OPT I%:LDA D%+1:ORA E%+1:ORA F%+1:ORA G%+1:BMI H%
LDA D%:SEC:SBC #134:CMP #5:BCS H%:LDA F%:SEC:SBC #134:CMP #5:BCS H%
LDA E%:CMP G%:BNE H%:CMP #138:BEQ J%:CMP #137:BNE H%:CMP D%:BNE H%:CMP F%:BNE H%
LDA D%+1:ORA F%+1:CMP #64:BCS H%:LDA &70:BEQ H%:BNE K%
.J% LDA E%+1:CMP #107:BCS H%:LDA G%+1:CMP #107:BCS H%
.K% LDA #0:RTS:.H% LDA #1:RTS:]:NEXT:IF P%>C%+100 STOP
ENDPROC`;

// Called after PROCcx. The existing breadth-first search may use &70-75
// between samples, so keep all persistent state in &76-7C.
// &76 path offset, &77 rival-cell offset, &78 turn offset, &79 first crash,
// &7A minimum gap, &7B moves, &7C step, &7D crashed, &7E turn, &7F rival y.
// A,X,Y give player x,y and rival x. Temporary &70-73 hold the same three
// coordinates and a subtotal. All board distances fit in one unsigned byte.
const comparison = `DEF PROCcompare
DIM rec% 223
FOR I%=0 TO 2 STEP 2:P%=rec%:[OPT I%
STA &70:STX &71:STY &72:LDX &76:STA paths%,X:TXA:CLC:ADC #4:STA &76
LDA &71:STA paths%+1,X:TYA:STA paths%+2,X:LDA &7F:STA paths%+3,X
ASL A:ASL A:ASL A:ASL A:CLC:ADC &7F:ADC &7F:ADC &7F:ADC &72
LDY &77:STA bb%,Y:LDY &7C:BEQ D%:LDY &77:CMP bb%-4,Y:BEQ B%:INC &7B
.B% LDA paths%-4,X:CMP &70:BNE D%:LDA paths%-3,X:CMP &71:BNE D%:LDA #0:STA &7E
.D% LDA &7D:BEQ E%:LDA &79:BNE F%:LDA &7C:STA &79
.F% LDA #0:STA &7E:STA &7A:BEQ G%
.E% LDA &70:SEC:SBC &72:BCS H%:EOR #255:ADC #1
.H% STA &73:LDA &71:SEC:SBC &7F:BCS J%:EOR #255:ADC #1
.J% CLC:ADC &73:CMP &7A:BCS G%:STA &7A
.G% LDY &78:LDA &7E:STA cd%,Y:INC &78:INC &7C:LDA &77:CLC:ADC #4:STA &77:RTS
.split% LDX #4
.K% LDA bb%+1,X:CMP bb%+2,X:BNE L%:CMP bb%+3,X:BNE L%:INX:INX:INX:INX:CPX #68:BNE K%:LDA #0:RTS
.L% TXA:LSR A:LSR A:RTS:]:NEXT:IF P%>rec%+224 STOP
ENDPROC`;

// Reuse the fixed integer registers unclaimed by PROCfast or the probes.
// Shorten the remaining high-frequency names with unused lowercase names.
// The one-to-one mapping is identical in the control and the 6502 trial.
const aliases = new Map('ac aa ad ix ab at ak ao au ap aq ar as bb aw az ae ba bi bd'.split(' ')
    .map((name, i) => [name + '%', 'BLMOQRSTUVWZbcfjmqtz'[i] + '%']));

// Remove spaces after keywords and between unambiguous delimiters and
// keywords. Use the same pass for the control, preserving string literals.
function pack (line, flight) {
    return line.split(/("[^"]*")/).map((part, i) => i % 2 ? part : part
        .replace(/[a-z]+%/g, name => flight && aliases.has(name) ? aliases.get(name) : name)
        .replace(/(THEN|GOTO|AND|OR|NOT|IF|TO|MOD|DIV|PRINT|GCOL|ELSE|VDU|UNTIL) /g, '$1')
        .replace(/(?<=[0-9)%$]) (?=THEN|AND|OR|GOTO|ELSE|TO|MOD|DIV)/g, '')).join('');
}

export function motionEdition (edition, control = false) {
    const {id, mode} = edition;
    assert.ok(mode === 4 && ['marslander', 'dodgems'].includes(id));
    const lines = edition.lines.slice();
    const end = id === 'marslander' ? 436 : 343;
    if (id === 'marslander') {
        const code = lines.join('\n').replace(/"[^"\n]*"/g, '');
        const used = new Set(code.match(/(?<![a-z])[a-zA-Z]%/g));
        for (const alias of aliases.values()) assert.ok(!used.has(alias), 'Reserved flight variable ' + alias);
    }
    const change = (n, from, to) => {
        assert.ok(lines[n - 1].includes(from), 'Review ' + id + ' line ' + n);
        lines[n - 1] = lines[n - 1].replace(from, to);
    };
    if (!control) {
        if (id === 'marslander') {
            const maps = lines.filter(line => /^\d+DATA /.test(line)).map(line => line.split(' ')[1].split(',').map(Number));
            assert.equal(maps.length, 4);
            assert.deepEqual(maps[0].slice(4, 8), [220, 170, 410, 170]);
            assert.ok(maps.every(map => map.every((v, i) => i % 2 === 0 || v <= 440)));
            assert.ok(lines[213].includes('cm=-10*cs-16*sn:ev=10*sn-16*cs:cn=10*cs-16*sn:ew=-10*sn-16*cs'));
            change(5, 'PROCfb:PROCbt', 'PROCfb:PROCfast:PROCbt');
            change(54, ':r%=TRUE:', ':r%=TRUE:?&70=1:');
            change(59, ':r%=FALSE:', ':r%=FALSE:?&70=0:');
            change(213, 'IF(FNnear(ck,cl))=0 THEN 227', 'IF(USR(C%) AND 1)=0 THEN 227 ELSE IF(FNnear(ck,cl))=0 THEN 227');
        } else {
            assert.ok(lines[15].includes('DIMpaths% 203') && lines[15].includes('DIMbb% 67,cd% 50'));
            assert.ok(lines[205].includes('FOR d=0 TO 16:p=j:q=k:IFd<>0ANDNOT g PROCcx'));
            change(18, 'PROCengine:', 'PROCengine:PROCcompare:');
            change(203, 'LOCALa,d,e,f,h,i,m,o,p,q:', 'LOCALa,d,e,f,h,i:');
            change(205, ':ca=0:FOR a=1 TO 3', ':?&76=0:?&78=0:FOR a=1 TO 3');
            assert.ok(lines[218] === '219ENDPROC' && lines[219] === '220DEF PROCew');
            // Keep all branch targets after the procedure stable by leaving
            // the obsolete line numbers free. The assembly follows the engine.
            lines.splice(205, 13,
                '206bi=a:?&77=a:!&79=&6300:FOR d=0 TO 16:IFd<>0ANDNOT g PROCcx',
                '207A%=b:X%=c:Y%=j:?&7F=k:?&7D=g:?&7E=FNcg:CALL rec%:NEXT',
                '208an%(a)=?&79:cc%(a)=?&7A:dm%(a)=?&7B:j=e:k=f:ed=h:g=i:PROCbw(9):NEXT',
                '209bi=0:aj%=paths%+68*(ac-1):ca=USR(split%) AND 255');
        }
        const last = parseInt(lines.at(-1), 10);
        (id === 'marslander' ? clearance : comparison).split('\n').forEach((line, i) => lines.push(last + 1 + i + line));
    }
    return {...edition, lines: lines.map(line => parseInt(line, 10) <= end ? pack(line, id === 'marslander') : line)};
}
