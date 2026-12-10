// SPDX-License-Identifier: BSD-3-Clause
import {RECORD_SERVICE, learns, projects, field} from '../../overlay/scratch-gui/src/lib/bw-basic/z80-records.js';

// Make references before shortening identifiers, so a change in alias order
// cannot redirect a save. The two general registers used here are reserved
// to the live adaptation, independent of the S%..Z% launcher registers.
export function prepareRecords(source, id) {
    const groups = projects[id];
    if (!groups && !learns[id]) return source;
    if (/\b[AC]%|\blive(?:Book|Load|Group|Index)%/.test(source)) throw new Error('Review Z80 record names for ' + id);
    function edit(before, after) {
        if (source.split(before).length !== 2) throw new Error('Review ' + id + ' checkpoint at ' + before);
        source = source.replace(before, () => after);
    }
    const call = (op, fields) => {
        const args = fields.flatMap(f => f.args);
        if (args.length > 14) throw new Error('Too many Z80 record fields');
        return 'A%=' + op + ':C%=' + RECORD_SERVICE + ':CALL 5,' + args.join(',');
    };
    if (learns[id]) {
        const counters = [field('learn%(' + (learns[id] - 1) + ')')];
        edit('REM LEARN LOAD', call(1, id === 'keyboard' ? [...counters, field('practiceDay%')] : counters));
        edit('REM LEARN SAVE', call(2, counters));
    }
    if (!groups) return source;
    // One routine for both directions. 3/4 is the first load/save pair,
    // 5/6 the second and 7/8 the third. A partial save is never published.
    source += '\nDEF PROCliveWork(liveGroup%)\n' +
        groups.map((fields, i) => call('liveGroup%+' + (i * 2), fields)).join('\n') + '\nENDPROC\n';
    if (id === 'sketch') {
        edit('\nPROCsketchInit\n', '\nPROCsketchInit\nPROCliveWork(3)\nsketchOldX%=sketchX%:sketchOldY%=sketchY%\n');
        edit('PROCsketchAction(key$)\nUNTIL', 'PROCsketchAction(key$):PROCliveWork(4)\nUNTIL');
    } else if (id === 'piano') {
        edit('\nPROCpianoInit\n', '\nPROCpianoInit\nPROCliveWork(3)\npianoCursor%=pianoTotal%:PROCpianoWindow(pianoCursor%)\n');
        edit('  PROCpianoAction(key$)\n', '  PROCpianoAction(key$)\n  IF key$<>"" AND pianoChanged% PROCliveWork(4)\n');
    } else if (id === 'gomoku') {
        edit('\nPROCsetup\n', '\nPROCsetup\nPROCliveWork(3)\n');
        edit('\nUNTIL quit%\n', '\n  IF key$<>"" AND refresh% PROCliveWork(4)\nUNTIL quit%\n');
    } else if (id === 'turtle') {
        edit('\nPROCturtleReset\n', '\nPROCturtleReset\nPROCliveWork(3)\nPROCturtleTarget(turtleTarget%)\nturtleOldX=turtleX:turtleOldY=turtleY\n');
        edit('  PROCturtleCommand(command$)\n', '  PROCturtleCommand(command$)\n  IF NOT turtleQuit% PROCliveWork(4)\n');
    } else if (id === 'greeter') {
        // Let BASIC own all string allocation. Only a previously saved book
        // needs these buffers. Names, replies and rules never become source.
        edit('\nPROCgreeterInit\n', `
PROCgreeterInit
liveBook%=FALSE:liveLoad%=FALSE
${call(9, [field('liveBook%'), field('liveLoad%')])}
IF liveLoad% THEN
  FOR liveIndex%=0 TO 31
    IF liveIndex%<8 visitor$(liveIndex%)=STRING$(24," "):phrase$(liveIndex%)=STRING$(34," ")
    IF liveIndex%<24 say$(liveIndex%)=STRING$(34," ")
    custom$(liveIndex%)=STRING$(34," ")
  NEXT
  PROCliveWork(3)
ENDIF
`);
        const banner = 'PRINT TAB(2,11);FNtr$("THIS SESSION ONLY","NUR IN DIESER RUNDE")';
        edit(banner, `IF liveBook% THEN
PRINT TAB(2,11);FNtr$("REMEMBER VISITORS ON THIS DEVICE","GÄSTE AUF DIESEM GERÄT MERKEN")
ELSE
${banner}
ENDIF`);
        const footer = 'PRINT TAB(2,30);FNtr$("Closing the book clears every page.","Beim Schließen leere ich das Buch.")';
        edit(footer, `IF liveBook% THEN
PRINT TAB(2,30);FNtr$("F removes this visitor and all rules.","F löscht diesen Gast und alle Regeln.")
ELSE
${footer}
ENDIF`);
        edit('    PROCgreeterCard\n', '    IF liveBook% PROCliveWork(4)\n    PROCgreeterCard\n');
        edit('    ENDCASE\n  ENDIF\nUNTIL greeterQuit%', '    ENDCASE\n    IF liveBook% PROCliveWork(4)\n  ENDIF\nUNTIL greeterQuit%');
    }
    return source;
}
