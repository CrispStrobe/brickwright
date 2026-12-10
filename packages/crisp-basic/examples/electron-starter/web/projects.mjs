// SPDX-License-Identifier: BSD-3-Clause
import {captureLesson, checkLesson, isLesson, lessonSource} from './lessons.mjs';
// Read each project directly from the running BASIC arrays.
// The optional printer stream is independent of volume, drawing and timing.
// Only unmodified workshop programs have these two hooks.
const format = 'CrispBASIC Electron Starter 1';
const limits = {piano: 96, sketch: 512, greeter: 3, rivergame: 1};
export const supportsWork = id => Object.hasOwn(limits, id);
export const saveKey = String.fromCharCode(31);
// Mouse, touch and pen all feed the BASIC history. No extra canvas layer.
// Use printable bytes so the input path never sees CR, Escape or NUL.
export function sketchPoint(phase, x, y) {
    check(['S','M','E','T','X'].includes(phase) && tuple([x,y], [[64,1216],[160,800]]));
    return String.fromCharCode(30) + phase +
        String.fromCharCode(48+(x>>6),48+(x&63),48+(y>>6),48+(y&63));
}

const pointer = `
DEF PROCsketchPoint
LOCAL phase$,x%,y%,upper%
phase$=GET$
upper%=GET-48:x%=upper%*64+GET-48
upper%=GET-48:y%=upper%*64+GET-48
IF sketchHelp% PROCsketchAction(" "):ENDPROC
IF phase$="X" THEN
  IF sketchShape%<>0 PROCsketchAction("X")
  ENDPROC
ENDIF
IF phase$="S" THEN
  sketchX%=x%:sketchY%=y%
  IF sketchShape%<>0 sketchAnchorX%=x%:sketchAnchorY%=y%
  ENDPROC
ENDIF
IF phase$="T" THEN
  sketchX%=x%:sketchY%=y%
  IF sketchShape%<>0 PROCsketchAction(CHR$(13)):ENDPROC
  IF sketchPen% AND sketchSpan% AND sketchColour%>0 AND sketchCount%<sketchLimit% THEN
    PROCsketchRecord(x%,y%,6)
  ELSE
    IF sketchPen% PROCsketchAction(CHR$(13)):ENDPROC
  ENDIF
ELSE
  PROCsketchMove(x%-sketchX%,y%-sketchY%)
  IF phase$="E" AND sketchShape%<>0 PROCsketchAction(CHR$(13)):ENDPROC
ENDIF
PROCsketchAction("")
ENDPROC
`;
const writer = `
DEF PROCsendWord(value%)
VDU 1,value% AND 255,1,value% DIV 256
ENDPROC
DEF PROCsaveWork
LOCAL row%,field%
`;
const records = {
    piano: `PROCsendWord(pianoTotal%)
PROCsendWord(pianoTempo%)
PROCsendWord(ABS(pianoWide%))
IF pianoTotal%=0 ENDPROC
FOR row%=0 TO pianoTotal%-1
  PROCsendWord(pianoScore%(row%))
NEXT`,
    sketch: `PROCsendWord(sketchCount%)
IF sketchCount%=0 ENDPROC
FOR row%=0 TO sketchCount%-1
  FOR field%=0 TO 7
    PROCsendWord(sketchLines%(row%,field%))
  NEXT
NEXT`
};

function check(valid) {
    if (!valid) throw Error('Invalid workshop file');
}

function tuple(row, bounds) {
    return Array.isArray(row) && row.length === bounds.length &&
        bounds.every(([min, max], i) => Number.isInteger(row[i]) && row[i] >= min && row[i] <= max);
}

export function validateWork(id, data) {
    check(supportsWork(id) && data?.format === format && data.activity === id);
    const {items} = data;
    check(Array.isArray(items) && items.length <= limits[id]);
    if (isLesson(id)) return checkLesson(data);
    if (id === 'piano') {
        check(tuple([data.tempo, data.wide], [[40, 240], [0, 1]]));
        for (const item of items) check(tuple(item, [[-1,12],[3,8],[1,4]]) && item[2] !== 3 &&
            (item[1] !== 8 || item[0] === 1));
    } else {
        const x = [64,1216], y = [160,800];
        for (const item of items) check(tuple(item,[x,y,x,y,[0,7],[0,9],[0,3],[0,2]]));
    }
    return data;
}

// Consume only the expected number of printer bytes, even across worker
// messages. The launcher's own printer trailer is outside a save request.
export function captureWork(id) {
    check(supportsWork(id));
    if (isLesson(id)) return captureLesson(id,format);
    const words = [];
    let low, expected;
    return byte => {
        if (low === undefined) { low = byte; return; }
        words.push(low + 256 * byte);
        low = undefined;
        if (words.length === 1) {
            check(words[0] <= limits[id]);
            expected = id === 'piano' ? 3 + words[0] : 1 + 8 * words[0];
        }
        if (words.length !== expected) return;
        const data = {format, activity:id, items:[]};
        if (id === 'piano') {
            data.tempo = words[1];
            data.wide = words[2];
            for (const packed of words.slice(3)) data.items.push([(packed & 15)-1, (packed >> 4) & 15, packed >> 8]);
        } else {
            for (let i = 1; i < words.length; i += 8) data.items.push(words.slice(i, i+8));
        }
        return validateWork(id, data);
    };
}

// Only bounded integers enter a DATA statement. An imported project cannot
// supply BAS text, a procedure name, a destination or a file path.
function loader(id, data) {
    const {items} = validateWork(id, data);
    const read = id === 'piano' ?
        `pianoTempo%=${data.tempo}:pianoWide%=${-data.wide}
pianoTotal%=${items.length}:pianoCursor%=pianoTotal%
IF pianoTotal%=0 ENDPROC
FOR row%=0 TO pianoTotal%-1
  READ note%,octave%,units%
  pianoScore%(row%)=note%+1+16*octave%+256*units%
NEXT
PROCpianoWindow(pianoCursor%)` :
        `sketchCount%=${items.length}:sketchStored%=sketchCount%
IF sketchCount%=0 ENDPROC
FOR row%=0 TO sketchCount%-1
  FOR field%=0 TO 7
    READ sketchLines%(row%,field%)
  NEXT
  sketchX%=sketchLines%(row%,2):sketchY%=sketchLines%(row%,3)
NEXT`;
    return `DEF PROCopenWork
LOCAL row%,field%,note%,octave%,units%
${read}
ENDPROC
${items.map(row => 'DATA ' + row.join(',')).join('\n')}
`;
}

export function workshopSource(source, id, data) {
    check(supportsWork(id));
    if (isLesson(id)) return lessonSource(source,id,data && validateWork(id,data));
    const init = 'PROC' + id + 'Init';
    const action = id === 'piano' ? '  PROCpianoAction(key$)' :
        '  IF key$<>"" AND key$<>"Q" PROCsketchAction(key$)';
    check(source.includes('\n' + init + '\n') && source.includes('\n' + action + '\n'));
    if (data) source = source.replace('\n' + init + '\n', '\n' + init + '\nPROCopenWork\n');
    const drawing = id === 'sketch' ? '  IF key$=CHR$(30) PROCsketchPoint:key$=""\n' : '';
    return source.replace('\n' + action + '\n',
        '\n  IF key$=CHR$(31) PROCsaveWork:key$=""\n' + drawing + action + '\n') +
        writer + records[id] + '\nENDPROC\n' + (drawing ? pointer : '') + (data ? loader(id, data) : '');
}
