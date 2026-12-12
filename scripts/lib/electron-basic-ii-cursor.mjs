// SPDX-License-Identifier: BSD-3-Clause
// Draw the same seven-pixel outline both on full paints and on a move.
// PLOT 9 omits the endpoint so that XOR touches each corner only once.
// In MODE 4 the grid lines are eight pixels apart. Stay inside the cell.
export function fastCursor (slim) {
    const edit = (before, after) => {
        const block = before instanceof RegExp ? slim.match(before)?.[0] : before;
        if (!block || slim.split(block).length !== 2) throw Error('Review GOMOKU cursor at ' + before);
        slim = slim.replace(block, () => after);
    };
    // Preserve the ordinary refresh when a hint, warning or move analysis
    // must disappear. Leave clamping, arrow keys and aliases to PROCco.
    edit('z%=ASC(a$)\nam%=FALSE', `z%=ASC(a$)
IF f%=0 AND r%=1 AND NOT am% AND m$="" AND (INSTR("aAdDwWsSzZxX:/",a$)<>0 OR (z%>=136 AND z%<=139)) THEN
PROCcursor:PROCco(a$):PROCcursor
PRINT TAB(7,3);CHR$(65+h%);j%+1;" ";
ELSE
am%=FALSE`);
    edit('IF f%>0 AND f%<3 AND TIME-bu%>=25 THEN', 'ENDIF\nIF f%>0 AND f%<3 AND TIME-bu%>=25 THEN');
    edit('IF s% PROCbv', 'IF s% AND NOT al% PROCbv');
    edit('GCOL 0,1\nRECTANGLE FNau(h%)-16,FNav(j%)-16,32,32', 'PROCcursor');
    edit('DEF PROCco(a$)', `DEF PROCcursor
GCOL 3,1
MOVE 324+32*h%,800-32*j%
PLOT 9,24,0:PLOT 9,0,24:PLOT 9,-24,0:PLOT 9,0,-24
GCOL 0,1
ENDPROC
DEF PROCco(a$)`);
    edit('=298+x%*36+18', '=336+x%*32');
    edit('=848-y%*36-18', '=812-y%*32');
    edit('LINE k%-12,l%-16,k%+12,l%-16\nLINE k%-12,l%+16,k%+12,l%+16',
        'LINE k%-12,l%-12,k%+12,l%-12\nLINE k%-12,l%+12,k%+12,l%+12');
    edit('RECTANGLE FNau(cz%+i%*db%)-16,FNav(da%+i%*dc%)-16,32,32',
        'RECTANGLE FNau(cz%+i%*db%)-12,FNav(da%+i%*dc%)-12,24,24');
    // The two grid strokes fit into the top and left of each MODE 4
    // character. A five-pixel counter, solid or hollow, fits inside.
    edit('c%=grid%+48:PROCengine', `c%=grid%+48:PROCengine
VDU 23,224,255,128,128,128,128,128,128,128
VDU 23,225,255,128,156,190,190,190,156,128
VDU 23,226,255,128,190,190,190,190,190,128
VDU 23,227,255,128,136,156,190,156,136,128
VDU 23,228,255,128,156,162,162,162,156,128
VDU 23,229,255,128,190,162,162,162,190,128
VDU 23,230,255,128,136,148,162,148,136,128
VDU 23,231,128,128,128,128,128,128,128,128
VDU 23,232,255,0,0,0,0,0,0,0
VDU 23,233,128,0,0,0,0,0,0,0
DIM tiles% 23,row% 20
row%?19=231:row%?20=13
P%=tiles%
[OPT 2
LDY #18
.tile% LDA (&70),Y:TAX:LDA &72,X:STA row%,Y:DEY:BPL tile%
RTS
]`);
    // Translate only the 19 live bytes of each padded row. The scratch
    // pointer and three-entry alphabet are dead before PROCde starts.
    edit(/FOR x%=0 TO e%\nk%=298\+x%\*36[^]*?IF ax% AND f%=0 PROCde/, `PRINT TAB(10,5);"ABCDEFGHIJKLMNOPQRS"
FOR y%=0 TO 18
!&70=c%+23*y%:?&72=224:?&73=225+bm%:?&74=228+bn%
CALL tiles%
PRINT TAB(7,6+y%);RIGHT$(" "+STR$(y%+1),2);" ";$row%;
NEXT
PRINT TAB(10,25);STRING$(19,CHR$(232));CHR$(233);
IF ax% AND f%=0 PROCde`);
    edit(/GCOL 0,1\nVDU 5\nFOR x%=0 TO e%-1[^]*?VDU 4\nCOLOUR 1/, 'COLOUR 1');
    return slim;
}
