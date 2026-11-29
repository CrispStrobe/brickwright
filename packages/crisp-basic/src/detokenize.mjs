/**
 * Detokenize BBCSDL / BBC BASIC (Z80/x86/SDL) binary `.bbc` programs
 * into plain-text Latin-1 BBC BASIC source for CrispBASIC.
 */

// Exact token -> keyword mapping from BBCSDL src/bbmain.c (`keywds[]` + `BBC.h`),
// using unsigned byte values (0x80..0xFF and 0x01..0x10).
const TOKEN_MAP = new Map([
    [0x80, 'AND'], [0x81, 'DIV'], [0x82, 'EOR'], [0x83, 'MOD'],
    [0x84, 'OR'], [0x85, 'ERROR'], [0x86, 'LINE'], [0x87, 'OFF'],
    [0x88, 'STEP'], [0x89, 'SPC'], [0x8A, 'TAB('], [0x8B, 'ELSE'],
    [0x8C, 'THEN'],
    // 0x8D is TLINO (3-byte encoded line number)
    [0x8E, 'OPENIN'], [0x8F, 'PTR'],
    [0x90, 'PAGE'], [0x91, 'TIME'], [0x92, 'LOMEM'], [0x93, 'HIMEM'],
    [0x94, 'ABS'], [0x95, 'ACS'], [0x96, 'ADVAL'], [0x97, 'ASC'],
    [0x98, 'ASN'], [0x99, 'ATN'], [0x9A, 'BGET'], [0x9B, 'COS'],
    [0x9C, 'COUNT'], [0x9D, 'DEG'], [0x9E, 'ERL'], [0x9F, 'ERR'],
    [0xA0, 'EVAL'], [0xA1, 'EXP'], [0xA2, 'EXT'], [0xA3, 'FALSE'],
    [0xA4, 'FN'], [0xA5, 'GET'], [0xA6, 'INKEY'], [0xA7, 'INSTR('],
    [0xA8, 'INT'], [0xA9, 'LEN'], [0xAA, 'LN'], [0xAB, 'LOG'],
    [0xAC, 'NOT'], [0xAD, 'OPENUP'], [0xAE, 'OPENOUT'], [0xAF, 'PI'],
    [0xB0, 'POINT('], [0xB1, 'POS'], [0xB2, 'RAD'], [0xB3, 'RND'],
    [0xB4, 'SGN'], [0xB5, 'SIN'], [0xB6, 'SQR'], [0xB7, 'TAN'],
    [0xB8, 'TO'], [0xB9, 'TRUE'], [0xBA, 'USR'], [0xBB, 'VAL'],
    [0xBC, 'VPOS'], [0xBD, 'CHR$'], [0xBE, 'GET$'], [0xBF, 'INKEY$'],
    [0xC0, 'LEFT$('], [0xC1, 'MID$('], [0xC2, 'RIGHT$('], [0xC3, 'STR$'],
    [0xC4, 'STRING$('], [0xC5, 'EOF'], [0xC6, 'SUM'], [0xC7, 'WHILE'],
    [0xC8, 'CASE'], [0xC9, 'WHEN'], [0xCA, 'OF'], [0xCB, 'ENDCASE'],
    [0xCC, 'OTHERWISE'], [0xCD, 'ENDIF'], [0xCE, 'ENDWHILE'], [0xCF, 'PTR'],
    [0xD0, 'PAGE'], [0xD1, 'TIME'], [0xD2, 'LOMEM'], [0xD3, 'HIMEM'],
    [0xD4, 'SOUND'], [0xD5, 'BPUT'], [0xD6, 'CALL'], [0xD7, 'CHAIN'],
    [0xD8, 'CLEAR'], [0xD9, 'CLOSE'], [0xDA, 'CLG'], [0xDB, 'CLS'],
    [0xDC, 'DATA'], [0xDD, 'DEF'], [0xDE, 'DIM'], [0xDF, 'DRAW'],
    [0xE0, 'END'], [0xE1, 'ENDPROC'], [0xE2, 'ENVELOPE'], [0xE3, 'FOR'],
    [0xE4, 'GOSUB'], [0xE5, 'GOTO'], [0xE6, 'GCOL'], [0xE7, 'IF'],
    [0xE8, 'INPUT'], [0xE9, 'LET'], [0xEA, 'LOCAL'], [0xEB, 'MODE'],
    [0xEC, 'MOVE'], [0xED, 'NEXT'], [0xEE, 'ON'], [0xEF, 'VDU'],
    [0xF0, 'PLOT'], [0xF1, 'PRINT'], [0xF2, 'PROC'], [0xF3, 'READ'],
    [0xF4, 'REM'], [0xF5, 'REPEAT'], [0xF6, 'REPORT'], [0xF7, 'RESTORE'],
    [0xF8, 'RETURN'], [0xF9, 'RUN'], [0xFA, 'STOP'], [0xFB, 'COLOUR'],
    [0xFC, 'TRACE'], [0xFD, 'UNTIL'], [0xFE, 'WIDTH'], [0xFF, 'OSCLI'],
    [0x01, 'CIRCLE'], [0x02, 'ELLIPSE'], [0x03, 'FILL'], [0x04, 'MOUSE'],
    [0x05, 'ORIGIN'], [0x06, 'QUIT'], [0x07, 'RECTANGLE'], [0x08, 'SWAP'],
    [0x09, 'SYS'], [0x0A, 'TINT'], [0x0B, 'WAIT'], [0x0C, 'INSTALL'],
    [0x0E, 'PRIVATE'], [0x0F, 'BY'], [0x10, 'EXIT'],
]);

const TLINO = 0x8D;
const TREM = 0xF4;
const TDATA = 0xDC;
const TTHEN = 0x8C;
const TELSE = 0x8B;
const TREPEAT = 0xF5;
const TERROR = 0x85;
const TCLOSE = 0xD9;
const TMOUSE = 0x04;
const TMOVE = 0xEC;
const TSYS = 0x09;
const LEFT_MODE_TOKENS = new Set([TTHEN, TELSE, TREPEAT, TERROR, TCLOSE, TMOUSE, TMOVE, TSYS, 0x3A /* ':' */]);

/**
 * Returns true if `bytes` is a valid BBCSDL / BBC BASIC (Z80/x86/SDL) tokenized
 * binary program: sequence of `[len, lino_lo, lino_hi, ...body..., 0x0D]` records
 * terminated by `len === 0` (or exact EOF after at least one valid record).
 */
export function isTokenizedBbc(bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.length < 4) return false;
    let pos = 0;
    let lines = 0;
    while (pos < bytes.length) {
        const len = bytes[pos];
        if (len === 0) return lines > 0;
        if (len < 4 || pos + len > bytes.length || bytes[pos + len - 1] !== 0x0D) return false;
        lines++;
        pos += len;
    }
    return lines > 0;
}

/**
 * Detokenize a BBCSDL / BBC BASIC tokenized binary program into plain-text Latin-1 source.
 * If the program mixes `lino === 0` and `lino > 0` (e.g., an unnumbered `ON ERROR` preamble
 * followed by numbered lines), unnumbered lines are omitted or renumbered? No: we preserve
 * line numbers when all lines are numbered (>0), omit numbers when all lines are 0, and
 * renumber sequentially if mixed so `prepareSource` can load it cleanly.
 */
export function detokenizeBbc(bytes) {
    if (!isTokenizedBbc(bytes)) {
        throw new Error('Input is not a valid tokenized BBC BASIC binary');
    }
    const records = [];
    let pos = 0;
    while (pos < bytes.length) {
        const len = bytes[pos];
        if (len === 0) break;
        const lino = bytes[pos + 1] | (bytes[pos + 2] << 8);
        let p = pos + 3;
        const end = pos + len - 1; // points to trailing 0x0D
        let out = '';
        let mode = 0x01; // BIT0: left mode; BIT4: *cmd; BIT5: DATA; BIT6: REM; BIT7: quoted
        while (p < end) {
            const b = bytes[p++];
            if (b === 0x22 /* '"' */ && !(mode & 0x60)) {
                mode ^= 0x80;
            }
            if (mode & 0xE0) {
                // Inside DATA, REM, or string literal: emit raw byte (Latin-1),
                // except strip raw control bytes other than TAB inside REM/strings if needed?
                // Keep exact Latin-1 byte; prepareSource validates control bytes.
                out += String.fromCharCode(b);
            } else {
                if (b === 0x2A /* '*' */ && (mode & 0x01)) mode |= 0x10;
                if (b === TDATA && (mode & 0x01)) mode |= 0x20;
                if (b === TREM) mode |= 0x40;
                if (b !== 0x20) mode &= ~0x03;
                if (LEFT_MODE_TOKENS.has(b)) mode |= 0x01;
                if (b === TLINO && p + 2 < end) {
                    const ah = bytes[p++];
                    const lo = bytes[p++] ^ ((ah << 2) & 0xC0);
                    const hi = bytes[p++] ^ ((ah << 4) & 0xC0);
                    out += String(lo + hi * 256);
                } else if (b >= 0x20 && b <= 0x7E) {
                    out += String.fromCharCode(b);
                } else {
                    const kw = TOKEN_MAP.get(b);
                    out += kw !== undefined ? kw : String.fromCharCode(b);
                }
            }
        }
        records.push({lino, body: out});
        pos += len;
    }

    const hasZero = records.some(r => r.lino === 0);
    const hasPos = records.some(r => r.lino > 0);
    if (!hasPos) {
        return records.map(r => r.body).join('\n') + '\n';
    }
    if (!hasZero) {
        return records.map(r => `${r.lino} ${r.body}`).join('\n') + '\n';
    }
    // Mixed lino=0 and lino>0: drop leading/unnumbered lines? No, only if no GOTO/GOSUB targets?
    // Wait: if we assign lino=1..N only when no explicit lino>0, vs keeping lino>0 and
    // assigning unused numbers before the next line!
    const used = new Set(records.map(r => r.lino).filter(n => n > 0));
    let nextFree = 1;
    return records.map(r => {
        if (r.lino > 0) return `${r.lino} ${r.body}`;
        while (used.has(nextFree)) nextFree++;
        const assigned = nextFree++;
        used.add(assigned);
        return `${assigned} ${r.body}`;
    }).join('\n') + '\n';
}
