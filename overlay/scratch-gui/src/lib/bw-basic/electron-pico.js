// SPDX-License-Identifier: BSD-3-Clause
// The PicoBB console translates text and TAB into VT100 bytes. It discards
// graphics and has no SOUND. Keep BASIC expressions on the chip, sending
// just their evaluated arguments to a drawing / sound terminal on UART0.
import {liveActivities} from './live-electron-activities.js';
import {picoBasicProfileCommands} from '../bw-machines/pico-basic-source.js';

export function picoEdition (source) {
    const match = /^2 REM BW-PICOBB (en|de) ([a-z]+)\r?$/m.exec(source);
    return match && liveActivities.includes(match[2]) ? {language: match[1], id: match[2]} : null;
}

export function picoListing ({id, language}, source) {
    if (!liveActivities.includes(id) || !['en', 'de'].includes(language) ||
        !source.startsWith('REM SPDX-License-Identifier: BSD-3-Clause\nPROCmain\nEND\n')) {
        throw new Error('Invalid PicoBB activity');
    }
    const spell = {ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue', ß: 'ss'};
    const lines = source.trimEnd().replace(/[äöüÄÖÜß]/g, ch => spell[ch]).split('\n');
    lines.splice(1, 0, 'REM BW-PICOBB ' + language + ' ' + id);
    return lines.filter(line => line.trim()).map((line, i) => i + 1 + ' ' + line).join('\n');
}

// Fixed-size, little-endian records. FF 42 50 00 is outside the ASCII
// console alphabet. Each argument is a signed BBC BASIC integer (including
// negative coordinates and amplitudes). Never evaluate a host expression.
const service = [
    '65000 END',
    '65001 DEF PROCbwPico(bwOp%,bwA%,bwB%,bwC%,bwD%)',
    '65002 bwBuf%!0=&5042FF:bwBuf%!4=bwOp%:bwBuf%!8=bwA%:bwBuf%!12=bwB%:bwBuf%!16=bwC%:bwBuf%!20=bwD%',
    '65003 SYS "uart_write_blocking",&40034000,bwBuf%,24',
    '65004 ENDPROC'
];

const commands = {
    MODE: [22, 1], CLS: [12, 0], COLOUR: [17, 1], LOGICAL: [23, 2], PALETTE: [19, 4], GCOL: [18, 2],
    MOVE: [4, 2], DRAW: [5, 2], PLOT: [25, 3], LINE: [6, 4], RECTANGLE: [7, 4],
    'RECTANGLE FILL': [8, 4], CIRCLE: [9, 3], 'CIRCLE FILL': [10, 3],
    ELLIPSE: [13, 4], 'ELLIPSE FILL': [14, 4], SOUND: [15, 4], 'SOUND OFF': [16, 0],
    'VDU 4': [20, 0], 'VDU 5': [21, 0]
};

// Only the statements used by the Starter catalogue. Preserve line numbers,
// strings, remarks and DATA. Leave VDU key echo and TAB to the firmware.
function rewrite (line) {
    const masked = line.replace(/"(?:[^"]|"")*(?:"|$)|\b(?:REM|DATA)\b.*/g, s => ' '.repeat(s.length));
    if (/\b(?:PROCbwPico|bwBuf%)/.test(masked)) throw Error('Reserved PicoBB terminal name');
    const pattern = /\b(VDU [45]|MODE|CLS|COLOUR|GCOL|MOVE|DRAW|PLOT|LINE|RECTANGLE(?: FILL)?|CIRCLE(?: FILL)?|ELLIPSE(?: FILL)?|SOUND(?: OFF)?)\b([^:]*?)(?=\bELSE\b|:|$)/g;
    let start = 0;
    let out = '';
    for (const match of masked.matchAll(pattern)) {
        let name = match[1];
        if (name === 'LINE' && /\bINPUT\s+$/.test(masked.slice(0, match.index))) continue;
        const args = line.slice(match.index + name.length, match.index + match[0].length).trim();
        if (name === 'COLOUR' && args.includes(',')) name = args.split(',').length === 2 ? 'LOGICAL' : 'PALETTE';
        const [op, count] = commands[name];
        if (!count && args) throw Error('Unexpected PicoBB arguments at ' + line);
        out += line.slice(start, match.index) + 'PROCbwPico(' + op + (args ? ',' + args : '') + ',0'.repeat(4 - count) + ')';
        start = match.index + match[0].length;
        if (masked.startsWith('ELSE', start)) out += ' ';
    }
    return out + line.slice(start);
}

const handoff = 'PROCbwPico(30,S%,T%,U%,V%):PROCbwPico(31,W%-TIME,X%,Y%,Z%):END';

export function picoTerminalCommands (source, profile, values, files) {
    const activity = picoEdition(source);
    if (!activity || profile.dialect !== 'bbc') throw Error('Expected a PicoBB Electron listing');
    const registers = values || Array(8).fill(0);
    if (registers.length !== 8 || !registers.every(Number.isSafeInteger)) throw Error('Invalid PicoBB menu registers');
    const restore = registers.map((value, i) => 'STUVWXYZ'[i] + '%=' + value).join(':');
    const lines = source.trimEnd().split(/\r?\n/).map(rewrite);
    if (lines[2] !== '3 PROCmain' || lines[3] !== '4 END' || lines.some(line => parseInt(line, 10) >= 65000)) {
        throw Error('Keep the PicoBB entry at lines 3-4 and reserve lines 65000 onward');
    }
    lines[2] = '3 DIM bwBuf% 23:' + (files ? 'PROCbwRestore:' : '') + restore + ':W%=W%+TIME:PROCmain';
    lines[3] = '4 ' + (files ? 'PROCbwSave:' : '') + (values && activity.id !== 'intro' ? handoff : 'PROCbwPico(32,0,0,0,0):END');
    if (activity.id === 'intro') {
        const preview = lines.findIndex(line => /^\d+ DEF PROCcontrollerSwitch$/.test(line));
        if (preview < 0) throw Error('Missing PicoBB menu transfer');
        const end = lines.findIndex((line, i) => i > preview && /^\d+ ENDPROC$/.test(line));
        if (end < 0) throw Error('Unclosed PicoBB menu transfer');
        lines.splice(preview + 1, end - preview, parseInt(lines[preview], 10) + 1 + ' ' + handoff);
    }
    if (files) {
        if (lines[5] !== '6 A%=FALSE') throw Error('Missing PicoBB learner entry');
        lines[5] = '6 A%=TRUE';
    }
    return picoBasicProfileCommands([...lines, ...service, ...(files?.commands || [])].join('\n'), profile);
}

const bytes = (...args) => String.fromCharCode(...args.map(x => x & 255));
const plot = (mode, x, y) => bytes(25, mode, x, x >> 8, y, y >> 8);
const move = (x, y) => plot(4, x, y);
const draw = (x, y) => plot(5, x, y);

// Expand primitives in the same logical coordinates as VduTerminal. PLOT
// tracks both preceding points, e.g. for a filled triangle or an ellipse.
export function picoVdu (op, x, y, a, b) {
    switch (op) {
    case 4: return move(x, y);
    case 5: return draw(x, y);
    case 6: return move(x, y) + draw(a, b);
    case 7: return move(x, y) + draw(x + a, y) + draw(x + a, y + b) + draw(x, y + b) + draw(x, y);
    case 8: return move(x, y) + plot(101, x + a, y + b);
    case 9: case 10: return move(x, y) + plot(op === 9 ? 149 : 157, x + a, y);
    case 12: return bytes(12);
    case 13: case 14: return move(x, y) + move(x + a, y) + plot(op === 13 ? 197 : 205, x, y + b);
    case 17: case 22: return bytes(op, x);
    case 18: return bytes(op, x, y);
    case 19: return bytes(19, x, 16, y, a, b);
    case 20: case 21: return bytes(op - 16);
    case 23: return bytes(19, x, y, 0, 0, 0);
    case 25: return plot(x, y, a);
    default: throw Error('Unknown PicoBB terminal command ' + op);
    }
}
