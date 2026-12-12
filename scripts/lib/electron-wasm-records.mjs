// SPDX-License-Identifier: BSD-3-Clause
import {learns, projects} from '../../overlay/scratch-gui/src/lib/bw-basic/z80-records.js';
import {slimStarterSource} from '../../packages/crisp-basic/scripts/electron-starter-slim.mjs';
import {packSolver} from '../../packages/crisp-basic/scripts/electron-starter-solver.mjs';
import {prepareRecords} from './electron-z80-records.mjs';
import {prepareTurtle} from './electron-z80-turtle.mjs';

// BBC PRINT# writes a five-byte number or CR-terminated string. Walk the
// reviewed dimensions in BBCZ80 order (rightmost subscript changes first).
function transfer(fields, command) {
    return fields.map(({key, args, length}) => {
        const item = command + '#liveFile%,' + key;
        if (length === 1) return item;
        const bounds = args[1].match(/\d+/g);
        const indices = bounds.map((_, i) => ['liveRow%', 'liveCol%'][i]);
        if (indices.length > 2) throw Error('Review Electron record dimensions');
        return [...bounds.map((high, i) => 'FOR ' + indices[i] + '=0 TO ' + high),
            item + '(' + indices.join(',') + ')', ...indices.map(() => 'NEXT')].join('\n');
    }).join('\n');
}

function projectRoutine(fields) {
    return `
DEF PROCliveWork(liveGroup%)
LOCAL liveFile%,liveRow%,liveCol%
IF liveGroup%=3 THEN
  liveFile%=OPENIN("project.in")
  IF liveFile%=0 ENDPROC
  ${transfer(fields, 'INPUT')}
ELSE
  liveFile%=OPENOUT("project.out")
  ${transfer(fields, 'PRINT')}
ENDIF
CLOSE#liveFile%
ENDPROC
`;
}

// A short, older KEYBOARD record must leave the new practice-plan defaults
// intact. Only restore the supplied prefix. Always save the latest layout.
function learnRoutine(id) {
    return `
DEF PROCliveLearn(liveSaving%)
LOCAL liveFile%,liveIndex%,liveCount%
IF liveSaving% THEN
  liveFile%=OPENOUT("progress.out")
  FOR liveIndex%=0 TO ${learns[id] - 1}
    PRINT#liveFile%,learn%(liveIndex%)
  NEXT
ELSE
  liveFile%=OPENIN("progress.in")
  IF liveFile%=0 ENDPROC
  INPUT#liveFile%,liveCount%${id === 'keyboard' ? ',practiceDay%' : ''}
  IF liveCount%>0 AND liveCount%<=${learns[id]} THEN
    FOR liveIndex%=0 TO liveCount%-1
      INPUT#liveFile%,learn%(liveIndex%)
    NEXT
  ENDIF
ENDIF
CLOSE#liveFile%
ENDPROC
`;
}

const visitors = `LOCAL liveFile%
liveFile%=OPENIN("remember.in")
IF liveFile%<>0 THEN
  INPUT#liveFile%,liveBook%,liveLoad%
  CLOSE#liveFile%
ENDIF`;

// This is a build-only adapter. The editable SDL listing has no file hooks.
// No identifier, filename or BASIC text is ever derived from learner data.
export function wasmRecordSource({id, language, source, raw}, {pico = false} = {}) {
    const lesson = Object.hasOwn(learns, id);
    const project = Object.hasOwn(projects, id);
    if (!lesson && !project) return source;
    let listing = raw.replaceAll('\r\n', '\n');
    if (id === 'solver') {
        // The editor can checkpoint walls before the first walk. BBCZ80
        // CALL supplies storage, whereas compiled PRINT# reads the values.
        const marker = '  walkHelp%=FALSE:walkPrompt%=FALSE:walkPrevious$=""';
        if (listing.split(marker).length !== 2) throw Error('Review SOLVER walker defaults');
        listing = packSolver(listing).replace(marker, marker + '\n' +
            '  walkX%=0:walkY%=0:walkHeading%=0:walkFree%=0:walkPen%=0:walkMark%=0\n' +
            '  walkSteps%=0:walkBest%=0:walkTop%=0:walkCount%=0');
    }
    if (id === 'turtle') listing = prepareTurtle(listing);
    listing = prepareRecords(listing, id, {
        load: 'PROCliveLearn(FALSE)', save: 'PROCliveLearn(TRUE)', visitors,
        work: project ? projectRoutine(projects[id].flat()) : undefined
    });
    if (lesson) listing += learnRoutine(id);
    if (pico) {
        // prepareRecords reserves A%. The editable text leaves it clear
        // even if copied to hardware. Only the authorized run sets it.
        listing = listing.replace(/^(DEF PROClive(?:Work|Learn)\(.+\))$/gm, '$1\nIF NOT A% ENDPROC');
        if (id === 'greeter') listing = listing.replace(visitors, 'IF A% THEN\n' + visitors + '\nENDIF');
        // Rewriting a 20 KiB drawing on LittleFS after every mark would
        // stall the keyboard. Preserve the BASIC checkpoint conditions
        // and flush each changed file once on normal exit.
        const setup = ['A%=FALSE'], flush = [];
        const defer = (call, flag) => {
            if (!listing.includes(call)) throw Error('Review PicoBB checkpoint in ' + id);
            listing = listing.replaceAll(call, flag + '=TRUE');
            setup.push(flag + '=FALSE');
            flush.push('IF ' + flag + ' ' + call);
        };
        if (lesson) defer('PROCliveLearn(TRUE)', 'liveScorePending%');
        if (project) defer('PROCliveWork(4)', 'liveWorkPending%');
        const entry = /\nDEF PROCmain\n([\s\S]*?)\nENDPROC\n/;
        if (!entry.test(listing)) throw Error('Review PicoBB exit in ' + id);
        listing = listing.replace(entry, (_, body) =>
            ['', 'DEF PROCmain', ...setup, body, ...flush, 'ENDPROC', ''].join('\n'));
    }
    return slimStarterSource(listing, id === 'solver' ? 'packed-solver' : id, language);
}
