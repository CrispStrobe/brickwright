// SPDX-License-Identifier: BSD-3-Clause
/**
 * Amstrad CPC assembler syntax for Cowgol's Z80 assembler (cowasm-z80).
 *
 * CPC sources are written for Maxam, WinAPE, rasm, abasm or sjasmplus. They
 * spell numbers and operators in ways cowasm does not read: `&C000`, `#C000`
 * and `$C000` for hexadecimal, `%1010` for binary, `&`/`|`/`^`/`<<`/`>>`/`%`
 * as operators. cowasm reads `0xC000`, `0C000h`, `1010b`, `AND`, `OR`, `XOR`,
 * `SHL`, `SHR` and `MOD`. `normalizeCpcZ80Source` rewrites the first spelling
 * into the second, token by token, so a CPC listing assembles unchanged.
 *
 * Rules (each pinned by test/cowgol-cpc-asm-syntax.test.mjs):
 *  - Nothing inside a string ('...' or "...") or a comment (`;` to the end of
 *    the line) is rewritten, except that a `!` in a comment becomes `.`:
 *    cowasm ends a comment and a statement at `!`.
 *  - `&`, `#` and `$` followed by hex digits, where a VALUE may stand (at the
 *    start of an operand, after an operator, `(` or `,`), are hexadecimal.
 *    `$` alone stays the program counter, as cowasm reads it.
 *  - `&` and `|` and `^` and `%` (and `&&`, `||`, `<<`, `>>`) after a value
 *    are operators; `%` followed by binary digits where a value may stand is
 *    a binary literal. A `#` in front of a value that is not hex (sdasz80's
 *    immediate marker, as in `ld a,#6`) is dropped.
 *  - `x & y` precedence: cowasm's AND/OR/XOR are rewritten verbatim, so an
 *    expression keeps cowasm's precedence. CPC sources rarely mix them.
 *
 * Line structure is preserved (one output line per input line), so cowasm's
 * line numbers in error messages point at the user's own line.
 */

const HEX = /[0-9A-Fa-f]/;
const IDENT = /[A-Za-z0-9_.@?]/;
const BIN = /[01]/;

/** Is the previous significant token a value (so an operator may follow)? */
const afterValue = out => {
    for (let i = out.length - 1; i >= 0; i--) {
        const c = out[i];
        if (c === ' ' || c === '\t') continue;
        // `)` closes a value; a quote closes a character constant; a word or
        // number ends with an identifier character. Mnemonics and directives
        // are words too, so a word followed by space is checked by the caller.
        return /[A-Za-z0-9_)'"$]/.test(c);
    }
    return false;
};

/** The word that ends `out` (ignoring trailing spaces), if any. */
const lastWord = out => {
    const m = /([A-Za-z_.][A-Za-z0-9_.]*)\s*$/.exec(out);
    return m ? m[1] : '';
};

/** True when a value may stand at the end of `out`: start of operand list, after an operator, `(` or `,`. */
const valuePosition = (out, lineStart) => {
    const text = out.slice(lineStart);
    if (!/\S/.test(text)) return true;
    if (!afterValue(text)) return true;
    // `defb &FF`, `ld a, &FF` (after ','), `org &4000`: a value follows a
    // word that is separated from it by space and is not itself a value in
    // an expression. A word preceded by space and followed by space is the
    // mnemonic/directive or an operator word (AND, OR, MOD...).
    const trailingSpace = /\s$/.test(text);
    if (!trailingSpace) return false;
    const word = lastWord(text);
    if (!word) return false;
    const before = text.slice(0, text.length - text.match(/\s*$/)[0].length - word.length);
    // The first word of the statement (mnemonic or directive), or a word
    // after a label (`label: defb`, `label defb`, `label equ`).
    if (!/\S/.test(before)) return true;
    if (/^\s*[A-Za-z_.][A-Za-z0-9_.]*:?\s+$/.test(before) || /:\s*$/.test(before)) return true;
    return /^(AND|OR|XOR|MOD|NOT|SHL|SHR)$/i.test(word);
};

/**
 * Directives that name the output file, the entry point or listing control
 * and emit no bytes (Maxam/WinAPE ENT, WRITE; rasm/abasm RUN, LIMIT, SAVE,
 * BUILDSNA, NOLIST; sjasmplus OUTPUT). The single-file assembler has no use
 * for them, so they become comments; a label in front of one keeps its value.
 */
export const CPC_NO_BYTE_DIRECTIVES = Object.freeze(['ENT', 'WRITE', 'RUN', 'LIMIT', 'SAVE', 'OUTPUT',
    'LIST', 'NOLIST', 'BUILDSNA', 'BUILDCPR', 'SNASET', 'BANKSET', 'AMSDOS']);
const NO_BYTES = new RegExp(`^((?:[A-Za-z_][\\w.]*:?)?\\s+|[A-Za-z_][\\w.]*:\\s*|)(${
    CPC_NO_BYTE_DIRECTIVES.join('|')})(?=\\s|;|$)`, 'i');

const BARE_WORDS = new Set(('NOP HALT RET RETI RETN EXX DI EI NEG DAA CPL SCF CCF RLCA RRCA RLA RRA RRD RLD ' +
    'LDI LDD LDIR LDDR CPI CPD CPIR CPDR INI IND INIR INDR OUTI OUTD OTIR OTDR END ENDIF ELSE ' +
    CPC_NO_BYTE_DIRECTIVES.join(' ')).split(' '));

/**
 * cowasm's own words (instructions, directives, operator words). Maxam reads
 * anything at column 0 as a label, so CPC listings use `end`, `ret` or `ex`
 * as label names; cowasm cannot, and they are renamed `_end`, `_ret`...
 */
const COWASM_WORDS = new Set(('DB DEFB DEFM DW DEFW DWORD DS DEFS EQU SET ORG END IF ELSE ENDIF TITLE ASSERT ' +
    'LD MVI STA EX RET RST IM ADD ADC SUB SBC AND XOR OR CP NOP HALT RLCA RRCA RLA RRA DAA CPL SCF CCF EXX DI EI ' +
    'NEG RETN RETI RRD RLD LDI CPI INI OUTI LDD CPD IND OUTD LDIR CPIR INIR OTIR LDDR CPDR INDR OTDR RLC RRC RL RR ' +
    'SLA SRA SRL BIT RES JP CALL JR DJNZ PUSH POP INC DEC IN OUT MOD NOT SHL SHR').split(' '));

const codeOf = line => line.replace(/"[^"]*"|'[^']*'/g, '""').replace(/;.*$/, '');

/** Column-0 labels spelled like a cowasm word: written `word:`, or used as an operand somewhere. */
const keywordLabels = lines => {
    const labels = new Set();
    const colon = new Set();
    const operands = new Set();
    for (const raw of lines) {
        const code = codeOf(raw);
        let rest = code;
        const label = /^([A-Za-z_][\w.]*)(:?)/.exec(code);
        if (label) {
            labels.add(label[1].toUpperCase());
            if (label[2]) colon.add(label[1].toUpperCase());
            rest = code.slice(label[0].length);
        }
        for (const part of rest.split(/[:!]/)) {
            const m = /^\s*[A-Za-z_][\w.]*(.*)$/.exec(part);
            if (!m) continue;
            for (const word of m[1].match(/(?<![\w.$&#%])[A-Za-z_][\w.]*/g) || []) operands.add(word.toUpperCase());
        }
    }
    // `end` alone at column 0 with code after it is a label, not the END directive.
    const endAt = lines.findIndex(raw => /^end\s*(;|$)/i.test(raw));
    if (endAt !== -1 && lines.slice(endAt + 1).some(raw => /\S/.test(codeOf(raw)))) colon.add('END');
    return new Set([...labels].filter(w => COWASM_WORDS.has(w) && (colon.has(w) || operands.has(w))));
};

/** Label spellings: `.name` (Maxam/abasm) and `name::` (sdas global) become `name:`; `name = x` is `name set x`. */
const statement = (line, renames = new Set()) => {
    let out = line;
    let changes = 0;
    const swap = (re, to) => {
        const next = out.replace(re, to);
        if (next !== out) { out = next; changes++; }
    };
    swap(/^(\s*)\.([A-Za-z_][\w]*):?(?=\s|;|$)/, '$1$2:');
    // abasm `equ NAME, value` and sjasmplus `define NAME value` (a numeric constant).
    swap(/^\s*equ\s+([A-Za-z_][\w.]*)\s*,\s*/i, '$1 equ ');
    swap(/^\s*define\s+([A-Za-z_][\w.]*)\s+(?=\S)/i, '$1 equ ');
    // A word alone at column 0 is a label (Maxam/WinAPE), unless it is an
    // instruction or directive that takes no operand.
    const alone = /^([A-Za-z_][\w.]*)(?=\s*(?:;|$))/.exec(out);
    if (alone && (!BARE_WORDS.has(alone[1].toUpperCase()) || renames.has(alone[1].toUpperCase()))) { out = `${alone[1]}:${out.slice(alone[1].length)}`; changes++; }
    // Maxam writes the alternate pair without its quote: `ex af,af`.
    swap(/\b(ex\s+af\s*,\s*af)\b(?!')/i, "$1'");
    // `defs n,0`: cowasm's DS takes no fill byte and fills with zeros.
    swap(/\b(defs|ds)(\s+[^,;'"]+?)\s*,\s*(?:0+|[&#$]0+|0x0+)\s*(?=;|$)/i, '$1$2');
    swap(/^([A-Za-z_][\w.]*)::(?=\s|;|$)/, '$1:');
    swap(/^(\s*)([A-Za-z_][\w.]*)(\s*:?\s*)=(?!=)/, '$1$2$3 set ');
    const m = NO_BYTES.exec(out);
    // Column 0 without a colon is a label (`list db 1`), unless the word is
    // alone or followed by an argument that is not an instruction.
    if (m && !(m[1] === '' && /^\S+\s+[A-Za-z]+\s+\S/.test(out) && !/^\S+\s+["'&#$%0-9]/.test(out))) {
        out = `${m[1]};${out.slice(m[1].length)}`;
        changes++;
    }
    return {out, changes};
};

/**
 * @param {string} source a CPC-style Z80 listing
 * @returns {{source: string, rewrites: number}} the cowasm-readable text and how many tokens changed
 */
export function normalizeCpcZ80Source (source) {
    const lines = String(source).split('\n');
    let rewrites = 0;
    const renames = keywordLabels(lines);
    const out = lines.map(original => {
        const {out: line, changes} = statement(original, renames);
        rewrites += changes;
        let o = '';
        let i = 0;
        const n = line.length;
        while (i < n) {
            const c = line[i];
            if (c === ';') {
                const comment = line.slice(i);
                const safe = comment.replace(/!/g, '.');
                if (safe !== comment) rewrites++;
                o += safe;
                break;
            }
            if (c === '"' || c === "'") {
                // `af'` is a register, not a string.
                if (c === "'" && /af$/i.test(o) && !IDENT.test(o[o.length - 3] || ' ')) { o += c; i++; continue; }
                let j = i + 1;
                while (j < n) {
                    if (line[j] === c) {
                        if (line[j + 1] === c) { j += 2; continue; }
                        break;
                    }
                    j++;
                }
                o += line.slice(i, j + 1);
                i = j + 1;
                continue;
            }
            if (IDENT.test(c)) {
                let j = i;
                while (j < n && IDENT.test(line[j])) j++;
                const word = line.slice(i, j);
                const segment = o.slice(o.lastIndexOf('!') + 1);
                const statementWord = i > 0 && (/^\s*$/.test(segment) ||
                    (!o.includes('!') && /^[A-Za-z_][\w.]*:?\s+$/.test(segment)));
                if (renames.has(word.toUpperCase()) && !statementWord && !/[0-9]/.test(word[0])) {
                    o += `_${word}`;
                    rewrites++;
                } else {
                    o += word;
                }
                i = j;
                continue;
            }
            const value = valuePosition(o, 0);
            if ((c === '&' || c === '#' || c === '$') && value && HEX.test(line[i + 1] || '')) {
                let j = i + 1;
                while (j < n && HEX.test(line[j])) j++;
                if (!IDENT.test(line[j] || ' ')) {
                    o += `0x${line.slice(i + 1, j)}`;
                    rewrites++;
                    i = j;
                    continue;
                }
            }
            if (c === '%' && value && BIN.test(line[i + 1] || '')) {
                let j = i + 1;
                while (j < n && BIN.test(line[j])) j++;
                if (!IDENT.test(line[j] || ' ')) {
                    o += `${line.slice(i + 1, j)}b`;
                    rewrites++;
                    i = j;
                    continue;
                }
            }
            if (c === '#' && value) {
                // sdasz80 immediate marker in front of a decimal, label or expression.
                rewrites++;
                i++;
                continue;
            }
            if (!value) {
                const two = line.slice(i, i + 2);
                const op = {'&&': ' AND ', '||': ' OR ', '<<': ' SHL ', '>>': ' SHR '}[two];
                if (op) { o += op; rewrites++; i += 2; continue; }
                const one = {'&': ' AND ', '|': ' OR ', '^': ' XOR ', '%': ' MOD '}[c];
                if (one) { o += one; rewrites++; i++; continue; }
            }
            if (c === ':' && (o.includes('!') || /[\s,]/.test(o.trim()))) {
                // rasm/Maxam statement separator (`ld a,1 : ret`); cowasm's is `!`.
                o += '!';
                rewrites++;
                i++;
                continue;
            }
            if (c === '~' && value) { o += ' NOT '; rewrites++; i++; continue; }
            o += c;
            i++;
        }
        return o;
    });
    return {source: out.join('\n'), rewrites};
}
