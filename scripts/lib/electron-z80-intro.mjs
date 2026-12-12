// SPDX-License-Identifier: BSD-3-Clause
import {menuActivities, menuCall} from '../../overlay/scratch-gui/src/lib/bw-basic/live-electron-activities.js';

// The original BASIC drives both tours, cards, selection and clock. Replace
// just the two disk transfers with the live runner's fixed register handoff.
export function prepareIntro(source) {
    function edit(before, after, count = 1) {
        if (source.split(before).length !== count + 1) throw new Error('Review INTRO adaptation for ' + before);
        source = source.replaceAll(before, () => after);
    }
    for (const [i, name] of menuActivities.entries()) {
        if (!source.includes('menuNames$(' + i + ')="' + name + '"')) throw new Error('Review INTRO selection ' + i);
    }
    const handlers = source.match(/^ON ERROR LOCAL Z%=0:.*$/gm);
    if (handlers?.length !== 2) throw new Error('Review INTRO disk error handlers');
    for (const handler of handlers) edit(handler, '');
    edit('CHAIN @dir$+"menu/"+menuPrefix$+name$+".bbc"', menuCall);
    edit('CHAIN @dir$+menuOther$', menuCall);
    edit('IF point%=0 THEN MOVE x%,y% ELSE DRAW x%,y%', 'IF point%=0 THEN\nMOVE x%,y%\nELSE\nDRAW x%,y%\nENDIF');
    // Unwind before a string return. The normal trim path leaves "?N" intact.
    edit('IF code%=9 THEN ="?"+STR$(menuSelection%+1)', 'IF code%=9 THEN text$="?"+STR$(menuSelection%+1):EXIT REPEAT');
    edit('IF FNmenuUpper$(value$)="Q" THEN =""', 'IF FNmenuUpper$(value$)="Q" THEN value$="":EXIT REPEAT');
    edit('UNTIL FNmenuField(value$,59)', 'UNTIL FNmenuField(value$,59)\nIF value$="" THEN =""');
    edit('IF INSTR("0123456789",MID$(text$,i%,1))=0 THEN =FALSE',
        'IF INSTR("0123456789",MID$(text$,i%,1))=0 THEN =0');
    edit('ON:INPUT LINE value$:OFF', 'INPUT LINE "" value$', 2);
    return source;
}
