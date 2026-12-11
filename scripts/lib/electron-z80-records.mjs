// SPDX-License-Identifier: BSD-3-Clause
import {RECORD_SERVICE, learns, projects, field} from '../../overlay/scratch-gui/src/lib/bw-basic/z80-records.js';

// Make references before shortening identifiers, so a change in alias order
// cannot redirect a save. The two general registers used here are reserved
// to the live adaptation, independent of the S%..Z% launcher registers.
// The compiled editions share these exact lesson and project checkpoints.
// Only the transport differs (managed files in place of BBCZ80 CALLs).
export function prepareRecords(source, id, transport = {}) {
    const groups = projects[id];
    if (!groups && !learns[id]) return source;
    if (/\b[AC]%|\blive[A-Z]/.test(source)) throw new Error('Review Z80 record names for ' + id);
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
        edit('REM LEARN LOAD', transport.load ?? call(1, id === 'keyboard' ? [...counters, field('practiceDay%')] : counters));
        edit('REM LEARN SAVE', transport.save ?? call(2, counters));
    }
    if (!groups) return source;
    // One routine for both directions. 3/4 is the first load/save pair,
    // 5/6 the second and 7/8 the third. A partial save is never published.
    source += transport.work ?? ('\nDEF PROCliveWork(liveGroup%)\n' +
        groups.map((fields, i) => call('liveGroup%+' + (i * 2), fields)).join('\n') + '\nENDPROC\n');
    if (id === 'dodgems') {
        // BASIC swaps the road and ring records when the board changes.
        // Keep that orientation together with the two independent scores.
        edit('\nPROCsetup\n', '\nPROCsetup\nPROCliveWork(3)\n');
        edit('    PROCcontrol(key$)\n', '    PROCcontrol(key$)\n    IF oldspeed%<>speed% OR key$="t" OR key$="T" PROCliveWork(4)\n');
        edit('IF NOT practice% AND score%>best% best%=score%', 'IF NOT practice% AND score%>best% THEN best%=score%:PROCliveWork(4)');
    } else if (id === 'marslander') {
        edit('\nPROCsetup\n', '\nPROCsetup\nPROCliveWork(3)\n');
        // Store a diagnostic code. Build each explanation from its original
        // FNtr$ pair in the language of the current visit.
        const reasons = [...source.matchAll(/crash\$=(FNtr\$\("[^"]+","[^"]+"\))/g)].map(m => m[1]);
        if (reasons.length !== 7) throw new Error('Review MARSLANDER crash reasons');
        reasons.forEach((text, i) => edit('crash$=' + text, 'liveReason%=' + (i + 1) + ':crash$=FNliveReason$(liveReason%)'));
        source += '\nDEF FNliveReason$(liveCode%)\n' +
            reasons.map((text, i) => 'IF liveCode%=' + (i + 1) + ' THEN =' + text).join('\n') + '\n=""\n';
        edit('flightReason$(11)', 'flightReason%(11)');
        edit('flightReason$(k%)=crash$', 'flightReason%(k%)=0\nIF status%=2 flightReason%(k%)=liveReason%\nPROCliveWork(4)');
        edit(';flightReason$(k%)', ';FNliveReason$(flightReason%(k%))');
    } else if (id === 'bugzap') {
        edit('\nPROCsetup\n', '\nPROCsetup\nPROCliveWork(3)\nliveDirty%=FALSE\n');
        // The log entry precedes the award. Publish once the score, record
        // and bonuses all describe the same attempt, even when interrupted.
        edit('IF result%=1 tryTotal%(k%)+=FNnextAward', 'IF result%=1 tryTotal%(k%)+=FNnextAward\nliveDirty%=TRUE');
        const flush = 'IF liveDirty% THEN PROCliveWork(4):liveDirty%=FALSE';
        edit('  IF score%<>oldscore%', '  ' + flush + '\n  IF score%<>oldscore%');
        edit('PROClabStart(1):PROCdraw', flush + '\nPROClabStart(1):PROCdraw');
        edit('  NEXT\nENDIF\nENDPROC\n\nDEF PROClabKey', '  NEXT\n  PROCliveWork(4)\nENDIF\nENDPROC\n\nDEF PROClabKey');
        edit('FNtr$("New personal best this session!","Neuer Rekord in dieser Sitzung!")',
            'FNtr$("New personal best!","Neuer persönlicher Rekord!")');
    } else if (id === 'patterns') {
        // Save only after S has set a bookmark. Both recipes return paused.
        // Encode the completed pair 00..99 as 1..100. A half-entered digit
        // and help, guide and full-screen overlays stay on this visit.
        edit('PROCpatternInit\nPROCpatternScreen', `PROCpatternInit
PROCliveWork(3)
IF patternSaved% THEN
  patternPaused%=TRUE:patternBatches%=(patternGroups%+15) DIV 16
  IF livePair% patternPair$=RIGHT$("0"+STR$(livePair%-1),2)
  savedPair$=""
  IF liveBookmark% savedPair$=RIGHT$("0"+STR$(liveBookmark%-1),2)
ENDIF
PROCpatternScreen`);
        edit('  key$=FNpatternUpper$(INKEY$(3))', '  liveStep%=patternGroups%\n  key$=FNpatternUpper$(INKEY$(3))');
        edit('UNTIL key$="Q"', `  IF patternSaved% AND (key$<>"" OR patternGroups%<>liveStep%) THEN
    livePair%=0:liveBookmark%=0
    IF patternPair$<>"" livePair%=1+VAL(patternPair$)
    IF savedPair$<>"" liveBookmark%=1+VAL(savedPair$)
    PROCliveWork(4)
  ENDIF
UNTIL key$="Q"`);
    } else if (id === 'solver') {
        // Recreate derived dimensions in BASIC, leaving the restored walls
        // intact. Searches and robots stay stopped until explicitly started.
        const dimensions = /IF wide% THEN\n  mazeWidth%=30:[\s\S]*?mazeUnit%=mazeCell% DIV 32/.exec(source)?.[0];
        if (!dimensions || !source.includes('DIM maze%(31),memory%(31,21)')) throw new Error('Review packed SOLVER dimensions');
        edit(dimensions, 'PROCliveLayout(wide%)');
        source += '\nDEF PROCliveLayout(wide%)\n' + dimensions + '\nENDPROC\n';
        edit('PROCmazeInit\nmazeQuit%=0', `PROCmazeInit
PROCliveWork(3)
PROCliveLayout(mazeWide%)
walkNotice$="":walkAction$=""
mazeQuit%=0`);
        edit('  IF NOT mazeQuit% PROCmazeTick', '  IF NOT mazeQuit% PROCmazeTick\n  IF NOT mazeQuit% PROCliveWork(4)');
    } else if (id === 'sketch') {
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
${transport.visitors ?? call(9, [field('liveBook%'), field('liveLoad%')])}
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
