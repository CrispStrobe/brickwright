// SPDX-License-Identifier: BSD-3-Clause
// BASIC II's packed line records, as used by the numbered Starter ports.
// This tokenizer does not evaluate BASIC. Use full uppercase keywords.
// BASIC II uses immediate commands in &C6..&CD and a CR / high / low /
// length header for each line, unlike the modern SDL listing format.
const tokens = [
    'AND DIV EOR MOD OR ERROR LINE OFF STEP SPC TAB( ELSE THEN - OPENIN PTR',
    'PAGE TIME LOMEM HIMEM ABS ACS ADVAL ASC ASN ATN BGET COS COUNT DEG ERL ERR',
    'EVAL EXP EXT FALSE FN GET INKEY INSTR( INT LEN LN LOG NOT OPENUP OPENOUT PI',
    'POINT( POS RAD RND SGN SIN SQR TAN TO TRUE USR VAL VPOS CHR$ GET$ INKEY$',
    'LEFT$( MID$( RIGHT$( STR$ STRING$( EOF AUTO DELETE LOAD LIST NEW OLD RENUMBER SAVE - -',
    '- - - - SOUND BPUT CALL CHAIN CLEAR CLOSE CLG CLS DATA DEF DIM DRAW',
    'END ENDPROC ENVELOPE FOR GOSUB GOTO GCOL IF INPUT LET LOCAL MODE MOVE NEXT ON VDU',
    'PLOT PRINT PROC READ REM REPEAT REPORT RESTORE RETURN RUN STOP COLOUR TRACE UNTIL WIDTH OSCLI'
].join(' ').split(' ');
const keywords = new Map();
for (const [index, word] of tokens.entries()) {
    if (word === '-') continue;
    if (!keywords.has(word[0])) keywords.set(word[0], []);
    keywords.get(word[0]).push({word, value: 128 + index});
}
for (const list of keywords.values()) list.sort((a, b) => b.word.length - a.word.length);

const delimited = new Set(('PTR PAGE TIME LOMEM HIMEM BGET COUNT ERL ERR EXT FALSE PI POS RND TRUE VPOS EOF NEW OLD ' +
    'BPUT CLEAR CLOSE CLG CLS END ENDPROC REPORT RETURN RUN STOP').split(' '));
const targetLine = new Set(['THEN', 'ELSE', 'GOSUB', 'GOTO', 'RESTORE', 'AUTO', 'DELETE', 'LIST', 'RENUMBER', 'TRACE']);
const statement = new Set(['THEN', 'ELSE', 'ERROR', 'REPEAT', 'LET']);
const isName = c => /[@A-Za-z_0-9]/.test(c);

function encodeLine (body, line) {
    const bytes = [];
    let left = true;
    let reference = true;
    let pos = 0;
    const copy = end => {
        while (pos < end) bytes.push(body.charCodeAt(pos++));
    };
    const name = () => {
        while (isName(body.charAt(pos))) copy(pos + 1);
    };
    while (pos < body.length) {
        const c = body[pos];
        if (c === ' ' || (reference && c === ',')) {
            copy(pos + 1);
            continue;
        }
        if (c === '*' && left) {
            copy(body.length);
            break;
        }
        if (reference && /[0-9]/.test(c)) {
            const digits = body.slice(pos).match(/^\d+/)[0];
            const n = Number(digits);
            if (n > 32767) throw Error('Invalid BASIC II destination at line ' + line);
            // The top two bits of each byte are stored in a separate
            // printable byte. RENUMBER can then follow constant targets.
            bytes.push(0x8d, 0x54 ^ ((n >> 2) & 48) ^ ((n >> 12) & 12), 64 | (n & 63), 64 | ((n >> 8) & 63));
            pos += digits.length;
            left = false;
            continue;
        }
        reference = false;
        const keyword = keywords.get(c)?.find(({word}) => body.startsWith(word, pos) &&
            !(delimited.has(word) && isName(body.charAt(pos + word.length))));
        if (keyword) {
            const {word, value} = keyword;
            bytes.push(left && value >= 0x8f && value <= 0x93 ? value + 64 : value);
            pos += word.length;
            if (word === 'REM' || word === 'DATA') copy(body.length);
            if (word === 'FN' || word === 'PROC') name();
            left = statement.has(word);
            reference = targetLine.has(word);
        } else {
            left = c === ':';
            copy(pos + 1);
            if (c === '"') {
                const end = body.indexOf('"', pos);
                copy(end < 0 ? body.length : end + 1);
            } else if (c === '&') {
                while (/[A-F0-9]/.test(body.charAt(pos))) copy(pos + 1);
            } else if (/[@A-Za-z_]/.test(c)) {
                name();
                if (body[pos] === '.') throw Error('Use full BASIC II keywords at line ' + line);
            }
        }
    }
    return bytes;
}

export function tokenizeBasicII (source, mode) {
    if (typeof source !== 'string' || source.length > 65536) throw Error('Expected a numbered BASIC II listing');
    const program = [];
    const capacity = (mode === 1 ? 12288 : mode === 6 ? 24576 : 22528) - 3584;
    let last = -1;
    for (const [i, text] of source.split(/\r\n?|\n/).entries()) {
        if (/^ *$/.test(text)) continue;
        const match = text.length <= 255 && /^(\d+)([ -~]*)$/.exec(text);
        if (!match || !match[2].trim() || +match[1] <= last || +match[1] > 32767) {
            throw Error('Expected increasing numbered ASCII lines up to 255 characters at editor line ' + (i + 1));
        }
        last = Number(match[1]);
        const body = encodeLine(match[2], last);
        if (body.length > 251) throw Error('BASIC II line is too long at ' + last);
        program.push(13, last >> 8, last & 255, body.length + 4, ...body);
        if (program.length + 2 > capacity) throw Error('Listing exceeds Electron program space in MODE ' + mode);
    }
    if (!program.length) throw Error('Empty BASIC II listing');
    return Uint8Array.from([...program, 13, 255]);
}
