// SPDX-License-Identifier: BSD-3-Clause
// Run-time EVAL for compiled programs (roadmap P20-C4). Original C99 support
// code; no interpreter code is incorporated. The behaviour follows the pinned
// BBCSDL sources, which the comments name: bbeval.c TEVAL/item/expr..expr5/
// relop/con/cons, bbmain.c lexan/tokit/encode/getvar/locate/scanll/nxt.
//
// Contract (validation/ide-eval-20261204/README.md has the full text):
// - EVAL's operand is an item, as items() reads it: a string, else error 6;
//   65,536 bytes or more give error 19.
// - The text is copied with a CR terminator and tokenised in place exactly as
//   lexan(accs, accs, 0) does, with the compiled liston: *HEX 32 (other
//   settings are refused at compile time) and the run-time *LOWERCASE bit
//   (cb_lowercase), which tokit(), lexan()'s hexadecimal mode and con() read.
// - The tokenised text is evaluated with the reference's precedence levels and
//   space handling. Trailing text after the expression is ignored, as expr()
//   ignores it.
// - Supported items: decimal, & and % constants, quoted strings, ( ), unary
//   + - NOT, TRUE, FALSE, PI, scalar variables by name (the program's
//   globals and A%..Z%, @%), and @lib$ @dir$ @usr$ @tmp$ @cmd$ @platform%.
//   Binary operators use the compiled program's own operator semantics;
//   SUM (math() TSUM, a wrapping integer add) and <<< are implemented here.
// - Names that do not exist give the reference's errors: 26 for a variable,
//   16 for an unknown @ name or a non-item. Named array elements and selected
//   single-argument builtins share the compiled program's runtime semantics.
//   Other functions, structures and indirection remain explicit refusals.
// - After EVAL the accumulator holds the tokenised text. It may be read only
//   in the statement that `IF EVAL(...)` guards, when that statement is
//   `v$ = $(address)` with a numeric address expression (SDLIDE 4201, TouchIDE
//   1920/1922), and only if the evaluation itself wrote no string (the
//   reference would then have overwritten the accumulator).

const T = {
    AND: -128, DIV: -127, EOR: -126, MOD: -125, OR: -124, ERROR: -123, LINE: -122, OFF: -121, STEP: -120, SPC: -119,
    TAB: -118, ELSE: -117, THEN: -116, LINO: -115, OPENIN: -114, PTRR: -113, PAGER: -112, TIMER: -111, LOMEMR: -110,
    HIMEMR: -109, ABS: -108, ACS: -107, ADVAL: -106, ASC: -105, ASN: -104, ATN: -103, BGET: -102, COS: -101, COUNT: -100,
    DEG: -99, ERL: -98, ERR: -97, EVAL: -96, EXP: -95, EXTR: -94, FALSE: -93, FN: -92, GET: -91, INKEY: -90, INSTR: -89,
    INT: -88, LEN: -87, LN: -86, LOG: -85, NOT: -84, OPENUP: -83, OPENOUT: -82, PI: -81, POINT: -80, POS: -79, RAD: -78,
    RND: -77, SGN: -76, SIN: -75, SQR: -74, TAN: -73, TO: -72, TRUE: -71, USR: -70, VAL: -69, VPOS: -68, CHR: -67,
    GETS: -66, INKEYS: -65, LEFT: -64, MID: -63, RIGHT: -62, STR: -61, STRING: -60, EOF: -59, SUM: -58, WHILE: -57,
    CASE: -56, WHEN: -55, OF: -54, ENDCASE: -53, OTHERWISE: -52, ENDIF: -51, ENDWHILE: -50, PTRL: -49, PAGEL: -48,
    TIMEL: -47, LOMEML: -46, HIMEML: -45, SOUND: -44, BPUT: -43, CALL: -42, CHAIN: -41, CLEAR: -40, CLOSE: -39,
    CLG: -38, CLS: -37, DATA: -36, DEF: -35, DIM: -34, DRAW: -33, END: -32, ENDPROC: -31, ENVEL: -30, FOR: -29,
    GOSUB: -28, GOTO: -27, GCOL: -26, IF: -25, INPUT: -24, LET: -23, LOCAL: -22, MODE: -21, MOVE: -20, NEXT: -19,
    ON: -18, VDU: -17, PLOT: -16, PRINT: -15, PROC: -14, READ: -13, REM: -12, REPEAT: -11, REPORT: -10, RESTOR: -9,
    RETURN: -8, RUN: -7, STOP: -6, COLOUR: -5, TRACE: -4, UNTIL: -3, WIDTH: -2, OSCLI: -1, CIRCLE: 1, ELLIPSE: 2,
    FILL: 3, MOUSE: 4, ORIGIN: 5, QUIT: 6, RECT: 7, SWAP: 8, SYS: 9, TINT: 10, WAIT: 11, INSTALL: 12, PRIVATE: 14,
    BY: 15, EXIT: 16
};

// The keyword table in the reference's search order. A trailing space means
// the keyword matches only before a character that cannot continue a name.
const KEYWORDS = [
    ['AND', 'AND'], ['ABS', 'ABS'], ['ACS', 'ACS'], ['ADVAL', 'ADVAL'], ['ASC', 'ASC'], ['ASN', 'ASN'], ['ATN', 'ATN'],
    ['BGET', 'BGET '], ['BPUT', 'BPUT '], ['BY', 'BY '], ['COLOUR', 'COLOUR'], ['COLOUR', 'COLOR'], ['CALL', 'CALL'],
    ['CASE', 'CASE'], ['CHAIN', 'CHAIN'], ['CHR', 'CHR$'], ['CLEAR', 'CLEAR '], ['CLOSE', 'CLOSE '], ['CLG', 'CLG '],
    ['CLS', 'CLS '], ['COS', 'COS'], ['COUNT', 'COUNT '], ['CIRCLE', 'CIRCLE'], ['DATA', 'DATA'], ['DEG', 'DEG'],
    ['DEF', 'DEF'], ['DIV', 'DIV'], ['DIM', 'DIM'], ['DRAW', 'DRAW'], ['ENDPROC', 'ENDPROC '], ['ENDWHILE', 'ENDWHILE '],
    ['ENDCASE', 'ENDCASE '], ['ENDIF', 'ENDIF '], ['END', 'END '], ['ENVEL', 'ENVELOPE'], ['ELSE', 'ELSE'],
    ['EVAL', 'EVAL'], ['ERL', 'ERL '], ['ERROR', 'ERROR'], ['EOF', 'EOF '], ['EOR', 'EOR'], ['ERR', 'ERR '],
    ['EXIT', 'EXIT '], ['EXP', 'EXP'], ['EXTR', 'EXT '], ['ELLIPSE', 'ELLIPSE'], ['FOR', 'FOR'], ['FALSE', 'FALSE '],
    ['FILL', 'FILL'], ['FN', 'FN'], ['GOTO', 'GOTO'], ['GETS', 'GET$'], ['GET', 'GET'], ['GOSUB', 'GOSUB'],
    ['GCOL', 'GCOL'], ['HIMEMR', 'HIMEM '], ['INPUT', 'INPUT'], ['IF', 'IF'], ['INKEYS', 'INKEY$'], ['INKEY', 'INKEY'],
    ['INT', 'INT'], ['INSTR', 'INSTR('], ['INSTALL', 'INSTALL'], ['LINE', 'LINE'], ['LOMEMR', 'LOMEM '],
    ['LOCAL', 'LOCAL'], ['LEFT', 'LEFT$('], ['LEN', 'LEN'], ['LET', 'LET'], ['LOG', 'LOG'], ['LN', 'LN'],
    ['MID', 'MID$('], ['MODE', 'MODE'], ['MOD', 'MOD'], ['MOVE', 'MOVE'], ['MOUSE', 'MOUSE'], ['NEXT', 'NEXT'],
    ['NOT', 'NOT'], ['ON', 'ON'], ['OFF', 'OFF '], ['OF', 'OF '], ['ORIGIN', 'ORIGIN'], ['OR', 'OR'],
    ['OPENIN', 'OPENIN'], ['OPENOUT', 'OPENOUT'], ['OPENUP', 'OPENUP'], ['OSCLI', 'OSCLI'], ['OTHERWISE', 'OTHERWISE'],
    ['PRINT', 'PRINT'], ['PAGER', 'PAGE '], ['PRIVATE', 'PRIVATE'], ['PTRR', 'PTR '], ['PI', 'PI '], ['PLOT', 'PLOT'],
    ['POINT', 'POINT('], ['PROC', 'PROC'], ['POS', 'POS '], ['QUIT', 'QUIT '], ['RETURN', 'RETURN '],
    ['REPEAT', 'REPEAT'], ['REPORT', 'REPORT '], ['READ', 'READ'], ['REM', 'REM'], ['RUN', 'RUN '], ['RAD', 'RAD'],
    ['RESTOR', 'RESTORE'], ['RIGHT', 'RIGHT$('], ['RND', 'RND '], ['RECT', 'RECTANGLE'], ['STEP', 'STEP'],
    ['SGN', 'SGN'], ['SIN', 'SIN'], ['SQR', 'SQR'], ['SPC', 'SPC'], ['STR', 'STR$'], ['STRING', 'STRING$('],
    ['SOUND', 'SOUND'], ['STOP', 'STOP '], ['SUM', 'SUM'], ['SWAP', 'SWAP'], ['SYS', 'SYS'], ['TAN', 'TAN'],
    ['TAB', 'TAB('], ['THEN', 'THEN'], ['TIMER', 'TIME '], ['TINT', 'TINT'], ['TO', 'TO'], ['TRACE', 'TRACE'],
    ['TRUE', 'TRUE '], ['UNTIL', 'UNTIL'], ['USR', 'USR'], ['VDU', 'VDU'], ['VAL', 'VAL'], ['VPOS', 'VPOS '],
    ['WHILE', 'WHILE'], ['WHEN', 'WHEN'], ['WAIT', 'WAIT '], ['WIDTH', 'WIDTH'], ['HIMEML', 'HIMEM '],
    ['LOMEML', 'LOMEM '], ['PAGEL', 'PAGE '], ['PTRL', 'PTR '], ['TIMEL', 'TIME ']
];

// Additional item() tokens in bbeval.c. Those without a case below are refusals.
const ITEM_TOKENS = ['PTRR', 'EXTR', 'EOF', 'BGET', 'PAGER', 'TO', 'LOMEMR', 'END', 'HIMEMR', 'MODE', 'TIMER', 'ADVAL',
    'COUNT', 'WIDTH', 'DIM', 'GET', 'GETS', 'INKEY', 'INKEYS', 'POS', 'VPOS', 'TINT', 'POINT', 'ASC', 'ERR', 'ERL',
    'SIN', 'COS', 'TAN', 'ASN', 'ACS', 'ATN', 'DEG', 'RAD', 'EXP', 'LN', 'LOG', 'SQR', 'MOD', 'SUM', 'ABS', 'SGN',
    'INT', 'LEN', 'RND', 'VAL', 'EVAL', 'STR', 'CHR', 'MID', 'LEFT', 'RIGHT', 'STRING', 'INSTR', 'REPORT', 'LINO',
    'SYS', 'FN', 'USR', 'OPENIN', 'OPENOUT', 'OPENUP'];

// The interpreter's system variable list (bbdata_*.s sysvar), names after '@'.
const SYSTEM_VARIABLES = ['wparam%', 'memhdc%%', 'lparam%', 'hwnd%%', 'hpal%%', 'ox%', 'oy%', 'msg%', 'vdu%%', 'platform%',
    'flags%', 'cache%%', 'zoom%', 'hwo%', 'chrmap%%', 'dir$', 'lib$', 'cmd$', 'usr$', 'tmp$', 'vdu{', 'ispal%', 'panx%',
    'pany%', 'brkpt%', 'brkhi%', 'size{', 'char{', 'hfile%%(', 'fn%%('];
// Selectors of hostValueRuntime: @lib$ 1, @dir$ 2, @usr$ 3, @tmp$ 4, @cmd$ 5, @platform% 6.
const HOST_SELECTORS = {'lib$': 1, 'dir$': 2, 'usr$': 3, 'tmp$': 4, 'cmd$': 5, 'platform%': 6};

const byte = value => value & 0xFF;
const cBytes = values => values.map(value => String(byte(value))).join(',');

function keywordBytes() {
    const out = [];
    for (const [token, spelling] of KEYWORDS) {
        if (!(token in T)) throw new Error('eval keyword token ' + token);
        out.push(T[token], ...[...spelling].map(c => c.charCodeAt(0)));
    }
    out.push(0x00, 0x7F);
    return out;
}

/** Declarations the rest of the runtime needs before the evaluator itself. */
export const evalPrelude = String.raw`
#ifdef CB_HAS_EVAL
/* The accumulator snapshot EVAL leaves (bytes incl. CR; 0: none) and the
 * statement window in which the program may read it. */
static size_t cb_eval_snapshot;
static int cb_eval_window;
static unsigned long cb_eval_serial, cb_eval_guard;
static unsigned char cb_eval_accs[65537];
#endif
`;

/** The evaluator and the program's name table, emitted after the variable
 * declarations. Kinds identify scalar and array bindings and refused structures. */
export function evalRuntime(names, {hostValues, wasmHost = false}) {
    const table = names.map(([name, c, kind]) =>
        `    {${JSON.stringify(name).replace(/[^\x20-\x7e]/g, ch => '\\' + ch.charCodeAt(0).toString(8).padStart(3, '0'))}, ${c ? '&' + c : 'NULL'}, ${kind}},`);
    const itemTokens = ITEM_TOKENS.map(name => byte(T[name]));
    return String.raw`
/* ---- Run-time EVAL (src/compiler/eval.mjs) ---- */
typedef struct { const char *name; void *binding; int kind; } cb_eval_name;
static const cb_eval_name cb_eval_names[] = {
${table.join('\n')}
    {NULL, NULL, 0}
};
static const unsigned char cb_eval_keywords[] = {${cBytes(keywordBytes())}};
static const unsigned char cb_eval_item_tokens[] = {${cBytes(itemTokens)}};
static const char *const cb_eval_system[] = {${SYSTEM_VARIABLES.map(n => JSON.stringify(n)).join(', ')}, NULL};
static unsigned char cb_eval_text[65537];
static const unsigned char *cb_eval_p;
static size_t cb_eval_limit;
static int cb_eval_clean;
static unsigned int cb_eval_depth;
static void cb_eval_refuse(const char *reason) {
    fprintf(stderr, "BASIC line %lu: unsupported-eval: %s\n", cb_line, reason);
    exit(1);
}
static void cb_eval_error(int32_t code, const char *text) {
    cb_basic_error(code, cb_string_value((const unsigned char *)text, strlen(text)));
}
/* Bytes as the reference's signed char. */
static int cb_eval_signed(unsigned char c) { return c < 128 ? (int)c : (int)c - 256; }
static int cb_eval_range0(int c) {
    return (c >= '_' && c <= '{') || (c >= '@' && c <= 'Z') || (c >= '0' && c <= '9') || (c >= '#' && c <= '&') || c == '(' || c == '.';
}
static int cb_eval_range1(int c) { return (c >= '_' && c <= 'z') || (c >= '@' && c <= 'Z') || (c >= '0' && c <= '9'); }
static int cb_eval_range2(int c) { return (c >= '_' && c <= 'z') || (c >= '@' && c <= 'Z'); }

/* ---- lexan(accs, accs, 0), in place ----
 * Reads may see bytes this pass already wrote, as the reference's do. A read
 * past the terminator, or output longer than the text, would reach bytes the
 * reference left in its accumulator from earlier work: refused. */
static size_t cb_eval_lexan_length;
static size_t cb_eval_lexan_written;
static int cb_eval_lx(size_t at) {
    if (at > cb_eval_lexan_length)
        cb_eval_refuse("tokenising this text reads past its end into the interpreter's accumulator");
    return cb_eval_signed(cb_eval_accs[at]);
}
static void cb_eval_lexan_put(size_t at, unsigned char value) {
    if (at >= cb_eval_lexan_length)
        cb_eval_refuse("the tokenised text is longer than the text (the reference tokenises in place)");
    cb_eval_accs[at] = value;
    if (at + 1 > cb_eval_lexan_written) cb_eval_lexan_written = at + 1;
}
/* tokit(): first keyword in table order that matches; '.' abbreviates.
 * With *LOWERCASE ON a keyword may also be spelled all in lowercase: the
 * first letter fixes the offset lc, which '(' and '$' reset to 0. */
static int cb_eval_tokit(size_t *position) {
    const unsigned char *k = cb_eval_keywords;
    for (;;) {
        size_t esi = *position;
        int token = cb_eval_signed(*k++), al = cb_eval_lx(esi++), ah = cb_eval_signed(*k++);
        if (al < ah) break;
        if (al == ah || (cb_lowercase && al - 0x20 == ah)) {
            int lc = al - ah;
            do {
                al = cb_eval_lx(esi++); ah = cb_eval_signed(*k++);
                if (ah == '(' || ah == '$') lc = 0;
            } while (al - lc == ah && ah > ' ');
            if (al == '.' || ah < ' ' || (ah == ' ' && !cb_eval_range1(al))) {
                *position = al == '.' ? esi - 1 : esi - 2;
                return token;
            }
        }
        while (cb_eval_signed(*k) >= ' ') k++;
    }
    return cb_eval_lx(*position);
}
static int cb_eval_in_list(int al, const int *list) {
    if (al == 0) return 1; /* strchr() finds the terminator */
    for (; *list; list++) if (*list == al) return 1;
    return 0;
}
/* sscanf(" %u%n"): white space, an optional sign, decimal digits. */
static size_t cb_eval_line_number(size_t esi, uint32_t *line) {
    size_t at = esi;
    int c = cb_eval_lx(at), negative = 0, digits = 0;
    uint64_t value = 0;
    while (c == ' ' || (c >= 9 && c <= 13)) c = cb_eval_lx(++at);
    if (c == '+' || c == '-') { negative = c == '-'; c = cb_eval_lx(++at); }
    while (c >= '0' && c <= '9') {
        if (value > (UINT64_MAX - 9) / 10)
            cb_eval_refuse("a line number beyond 64 bits has a host-library-dependent sscanf value");
        value = value * 10 + (unsigned)(c - '0');
        digits++;
        c = cb_eval_lx(++at);
    }
    if (!digits) { *line = 0; return 0; }
    if (negative) value = (uint64_t)0 - value;
    *line = (uint32_t)value;
    return at - esi;
}
static size_t cb_eval_lexan(size_t length) {
    static const int list1[] = {${[T.GOTO, T.GOSUB, T.RESTOR, T.TRACE, T.THEN, T.ELSE].join(', ')}, 0};
    static const int list2[] = {${[T.THEN, T.ELSE, T.REPEAT, T.ERROR, T.CLOSE, T.MOUSE, T.MOVE, T.SYS, 58].join(', ')}, 0};
    size_t esi = 0, ebx = 0;
    unsigned int mode = 0;
    cb_eval_lexan_length = length;
    cb_eval_lexan_written = 0;
    for (;;) {
        int al = cb_eval_lx(esi);
        if (al == 0x0D) break;
        if (!cb_eval_range1(al)) mode &= ~(0x08u | 0x20u);
        if (al != ' ' && al != ',') {
            /* Not in hex: with *LOWERCASE ON, a to f continue the digits. */
            if (al >= 'g' || al == '@' || al == '_' || al == 0x60 || (al >= 'G' && (!cb_lowercase || al < 'a')))
                mode &= ~0x08u;
            if (al == '"') mode ^= 0x80u;
            if (mode & 0x10u) {
                uint32_t line = 0;
                size_t n = 0;
                mode &= ~0x10u;
                if (al != '+') n = cb_eval_line_number(esi, &line);
                esi += n;
                if (line) {
                    uint16_t lino = (uint16_t)line;
                    unsigned int lo = lino & 0xC0u, hi = (lino >> 8) & 0xC0u;
                    lino = (uint16_t)((lino & 0x3F3Fu) | 0x4040u);
                    mode |= 0x10u;
                    cb_eval_lexan_put(ebx, ${byte(T.LINO)});
                    cb_eval_lexan_put(ebx + 1, (unsigned char)(((lo | (hi >> 2)) >> 2) ^ 0x54u));
                    cb_eval_lexan_put(ebx + 2, (unsigned char)(lino & 0xFFu));
                    cb_eval_lexan_put(ebx + 3, (unsigned char)(lino >> 8));
                    ebx += 4;
                }
                continue;
            }
            if (mode <= 1) {
                if (mode == 1) {
                    mode = 0;
                    if (al == '*') mode |= 0x40u;
                    else if (al >= 'A' && al <= 'z') al = cb_eval_tokit(&esi);
                    if (al == ${T.DATA}) mode |= 0x40u;
                    else if (al >= ${T.PTRR} && al <= ${T.HIMEMR}) al += ${T.PTRL - T.PTRR};
                } else if (al >= 'A' && al <= 'z') al = cb_eval_tokit(&esi);
                if (al == ${T.REM}) mode |= 0x40u;
                if (al == ${T.FN} || al == ${T.PROC} || cb_eval_range2(al)) mode |= 0x20u;
                if (al == '&') mode |= 0x08u;
                if (cb_eval_in_list(al, list1)) mode |= 0x10u;
                if (cb_eval_in_list(al, list2)) mode |= 0x01u;
            }
        }
        cb_eval_lexan_put(ebx++, (unsigned char)al);
        esi++;
    }
    if (ebx > cb_eval_lexan_length)
        cb_eval_refuse("the tokenised text is longer than the text (the reference tokenises in place)");
    cb_eval_accs[ebx++] = 0x0D;
    return ebx;
}

/* ---- Evaluation over the pushed copy (bbeval.c) ---- */
static int cb_eval_at(size_t offset) {
    size_t at = (size_t)(cb_eval_p - cb_eval_text) + offset;
    if (at >= cb_eval_limit) cb_eval_refuse("the expression runs past the end of its text");
    return cb_eval_signed(cb_eval_text[at]);
}
static int cb_eval_nxt(void) {
    while (cb_eval_at(0) == ' ') cb_eval_p++;
    if (cb_eval_at(0) == '\\')
        cb_eval_refuse("a \\ continuation in EVAL text continues into the bytes after it");
    return cb_eval_at(0);
}
static cb_value cb_eval_expr(void);
static void cb_eval_need_number(cb_value v) {
    if (v.string) { cb_release(v); cb_fail("type mismatch: number required"); }
}
static cb_value cb_eval_string_item(cb_value v) {
    cb_eval_clean = 0; /* the reference built or copied it in the accumulator */
    return v;
}
/* con(): decimal digits, '.', 'E' exponent ('e' too with *LOWERCASE ON),
 * optional '#'. */
static long double cb_eval_scale(long double value, int64_t exponent) {
#ifdef CB_REAL_BINARY64
    if (exponent >= 512) cb_eval_error(20, "Number too big");
#else
    if (exponent >= 8192) cb_eval_error(20, "Number too big");
#endif
    return cb_decimal_scale(value, exponent);
}
static cb_value cb_eval_con(void) {
    const char *cursor = (const char *)cb_eval_p;
    uint32_t count, discarded;
    uint64_t whole, fraction;
    long double value;
    int real;
    whole = cb_decimal_digits(&cursor, &count, &discarded);
    real = discarded || whole > (uint64_t)INT64_MAX || *cursor == '.';
    value = (long double)whole;
    if (discarded) value = cb_eval_scale(value, discarded);
    if (*cursor == '.') {
        ++cursor;
        fraction = cb_decimal_digits(&cursor, &count, &discarded);
        value += cb_eval_scale((long double)fraction, (int64_t)discarded - count);
    }
    if (*cursor == 'E' || (cb_lowercase && *cursor == 'e')) {
        int negative = 0;
        uint32_t bits;
        int64_t exponent;
        real = 1;
        ++cursor;
        if (*cursor == '-') { negative = 1; ++cursor; } else if (*cursor == '+') ++cursor;
        fraction = cb_decimal_digits(&cursor, &count, &discarded);
        bits = (uint32_t)fraction;
        if (negative) bits = 0u - bits;
        exponent = bits <= INT32_MAX ? (int64_t)bits : (int64_t)bits - INT64_C(4294967296);
        value = cb_eval_scale(value, exponent);
        if (!isfinite(value)) cb_eval_error(20, "Number too big");
    }
    if (*cursor == '#') ++cursor;
    cb_eval_p = (const unsigned char *)cursor;
    if (!real) return cb_integer_value((int64_t)whole);
    return cb_number_value(value);
}
/* cons(): "" is a quote; a CR first is error 9. */
static cb_value cb_eval_cons(void) {
    size_t capacity = 64, length = 0;
    unsigned char *bytes = cb_allocate(capacity);
    cb_value v;
    for (;;) {
        int al = cb_eval_at(0);
        cb_eval_p++;
        if (al == 0x0D) { free(bytes); cb_eval_error(9, "Missing \""); }
        if (al == '"') {
            if (cb_eval_at(0) != '"') break;
            cb_eval_p++;
        }
        if (length == capacity) {
            unsigned char *larger = realloc(bytes, capacity * 2);
            if (!larger) { free(bytes); cb_fail("out of memory"); }
            bytes = larger; capacity *= 2;
        }
        bytes[length++] = (unsigned char)al;
    }
    v = cb_string_value(bytes, length);
    free(bytes);
    return cb_eval_string_item(v);
}
/* scanll(): does the name entry match the text here? Returns the bytes the
 * name occupies in the text, or 0. 'system' is the @ list (base NULL). */
static size_t cb_eval_match(const unsigned char *text, const char *name, int system) {
    size_t i = 0;
    int al;
    while (name[i] && (unsigned char)name[i] == text[i]) i++;
    al = (unsigned char)name[i];
    if (al == 0 && text[i] == 0)
        cb_eval_refuse("a NUL byte after a name would be compared with the interpreter's variable storage");
    if ((al == 0 && !cb_eval_range0(cb_eval_signed(text[i]))) ||
        (al == 0 && text[i - 1] == '(') ||
        (al == 0 && text[i] != '%' && text[i] != '(' && !cb_eval_range1(cb_eval_signed(text[i - 1]))) ||
        (al == '{' && name[i + 1] == 0 && text[i] == '.') ||
        (system && al == '%' && text[i - 1] == '%' && text[i] != '(' && name[i + 1] == 0) ||
        (system && al == '%' && text[i - 1] == '%' && text[i] == '(' && name[i + 1] == '(' && name[i + 2] == 0))
        return text[i - 1] == '(' ? i - 1 : i;
    return 0;
}
static cb_value cb_eval_load(cb_var *variable) {
    cb_value v;
    if (cb_eval_at(0) == '!' || cb_eval_at(0) == '?')
        if (variable->kind != 2) cb_eval_refuse("infix indirection on a variable is outside the EVAL subset");
    v = cb_get(variable);
    return v.string ? cb_eval_string_item(v) : v;
}
static cb_value cb_eval_element(const cb_array *binding) {
    cb_array array;
    size_t dimension = 0, index = 0;
    if (!binding->dimensions) cb_fail("no such variable");
    array = cb_array_snapshot(binding);
    if (cb_eval_nxt() == ')') cb_eval_refuse("array values are outside the EVAL subset");
    if (++cb_eval_depth > 256) cb_eval_refuse("subscripts nested more than 256 deep");
    for (;;) {
        cb_index_dimension(&array, dimension);
        index = cb_index(&array, dimension++, index, cb_eval_expr());
        if (cb_eval_nxt() != ',') break;
        cb_eval_p++;
    }
    cb_var *element = cb_element(&array, dimension, index);
    if (cb_eval_nxt() != ')') cb_fail("Missing )");
    cb_eval_p++;
    cb_eval_depth--;
    return cb_eval_load(element);
}
static cb_value cb_eval_variable(void) {
    int al = cb_eval_at(0);
    const cb_eval_name *entry;
    size_t used;
    if (al == '$' || al == '?' || al == '!' || al == '|' || al == ']')
        cb_eval_refuse("indirection is outside the EVAL subset");
    if (al < '@') {
        if (al == ${T.FN}) cb_eval_refuse("FN calls are outside the EVAL subset");
        if (al >= 0x19 && al <= 0x1F) cb_eval_refuse("a fast-variable byte names interpreter storage");
        cb_fail("Syntax error");
    }
    if (al <= 'Z' && cb_eval_at(1) == '%' && cb_eval_at(2) != '(' && cb_eval_at(2) != '%') {
        char name[3];
        name[0] = (char)al; name[1] = '%'; name[2] = 0;
        cb_eval_p += 2;
        for (entry = cb_eval_names; entry->name; entry++)
            if (entry->kind == 0 && !strcmp(entry->name, name)) return cb_eval_load(entry->binding);
        cb_eval_refuse("a static integer variable is missing from the name table");
    }
    if (al > 'Z' && (al < '_' || al > 'z')) cb_fail("Syntax error");
    if (al == '@') {
        size_t i;${wasmHost ? '' : String.raw`
#if CB_FATAL_ERROR_CODE == 255
        /* The binary64 profile's reference (WASM BBCSDL) has no @ variables. */
        cb_eval_refuse("@ system variables in EVAL text have no binary64 reference");
#endif`}
        for (i = 0; cb_eval_system[i]; i++) {
            const char *name = cb_eval_system[i];
            used = cb_eval_match(cb_eval_p + 1, name, 1);
            if (!used) continue;
            cb_eval_p += 1 + used;
${Object.entries(HOST_SELECTORS).map(([name, selector]) => hostValues ? `            if (!strcmp(name, ${JSON.stringify(name)})) ${selector === 6 ? 'return cb_host_platform();' : `return cb_eval_string_item(cb_host_string(${selector}));`}` : '').filter(Boolean).join('\n')}
            cb_eval_refuse("this system variable is outside the EVAL subset");
        }
        cb_fail("Syntax error"); /* locate() returns NULL for an unknown @ name */
    }
    for (entry = cb_eval_names; entry->name; entry++) {
        if ((unsigned char)entry->name[0] != (unsigned)al) continue;
        used = cb_eval_match(cb_eval_p, entry->name, 0);
        if (!used) continue;
        if (entry->kind == 1) {
            cb_eval_p += used + 1;
            return cb_eval_element(entry->binding);
        }
        if (entry->kind == 2) cb_eval_refuse("structures are outside the EVAL subset");
        cb_eval_p += used;
        return cb_eval_load(entry->binding);
    }
    /* An array, structure or member reference that names nothing existing
     * here may exist in the reference (DIM, a structure array): refuse. */
    {
        size_t j = 0;
        while (cb_eval_range1(cb_eval_at(j))) j++;
        while (cb_eval_at(j) == '%' || cb_eval_at(j) == '$' || cb_eval_at(j) == '#' || cb_eval_at(j) == '&') j++;
        if (cb_eval_at(j) == '(' || cb_eval_at(j) == '{' || cb_eval_at(j) == '.')
            cb_eval_refuse("arrays and structures are outside the EVAL subset");
    }
    cb_fail("no such variable");
    return cb_integer_value(0);
}
static cb_value cb_eval_item(void);
static cb_value cb_eval_builtin(const char *name, int needs_string) {
    cb_value argument, result, unused = cb_integer_value(0);
    if (++cb_eval_depth > 256) cb_eval_refuse("functions nested more than 256 deep");
    argument = cb_eval_item();
    cb_eval_depth--;
    if (needs_string) (void)cb_text(argument);
    else cb_eval_need_number(argument);
    result = cb_builtin(name, 1, argument, unused, unused, 0);
    return result.string ? cb_eval_string_item(result) : result;
}
static cb_value cb_eval_item(void) {
    int al = cb_eval_nxt();
    size_t i;
    cb_value v;
    cb_eval_p++;
    switch (al) {
    case '(':
        if (++cb_eval_depth > 256) cb_eval_refuse("parentheses nested more than 256 deep");
        v = cb_eval_expr();
        cb_eval_depth--;
        if (cb_eval_nxt() != ')') { cb_release(v); cb_fail("Missing )"); }
        cb_eval_p++;
        return v;
    case ${T.FALSE}: return cb_integer_value(0);
    case ${T.TRUE}: return cb_integer_value(-1);
    case ${T.PI}:
        if (cb_eval_at(0) == '#') cb_eval_p++;
        return cb_number_value(3.141592653589793238462643383279502884L);
    case ${T.NOT}:
        return cb_unary("NOT", cb_eval_item());
${['ABS', 'INT', 'SGN', 'SIN', 'COS', 'TAN', 'SQR', 'CHR', 'ASC', 'LEN'].map(name =>
    `    case ${T[name]}: return cb_eval_builtin("${name === 'CHR' ? 'CHR$' : name}", ${['ASC', 'LEN'].includes(name) ? 1 : 0});`).join('\n')}
    case ${T.PROC}:
        cb_fail("Syntax error");
        break;
    case '&': {
        uint64_t n = 0;
        int digits = 0;
        for (;; digits++, cb_eval_p++) {
            int x = cb_eval_at(0), d;
            if (x >= '0' && x <= '9') d = x - '0';
            else if (x >= 'A' && x <= 'F') d = x - 55;
            else if (x >= 'a' && x <= 'f') d = x - 87;
            else break;
            n = (n << 4) | (unsigned)d;
        }
        if (!digits) cb_eval_error(28, "Bad hex or binary");
        return cb_integer_value((uint32_t)n <= INT32_MAX ? (int64_t)(uint32_t)n : (int64_t)(uint32_t)n - INT64_C(4294967296));
    }
    case '%': {
        uint64_t n = 0;
        int b = cb_eval_at(0);
        cb_eval_p++;
        if (b != '0' && b != '1') cb_eval_error(28, "Bad hex or binary");
        while (b == '0' || b == '1') { n = (n << 1) | (unsigned)(b - '0'); b = cb_eval_at(0); cb_eval_p++; }
        cb_eval_p--;
        return cb_integer_value((uint32_t)n <= INT32_MAX ? (int64_t)(uint32_t)n : (int64_t)(uint32_t)n - INT64_C(4294967296));
    }
    case '+':
        v = cb_eval_item();
        cb_eval_need_number(v);
        return v;
    case '-':
        v = cb_eval_item();
        cb_eval_need_number(v);
        return cb_unary("-", v);
    case '"':
        return cb_eval_cons();
    case '^':
        cb_eval_refuse("address-of is outside the EVAL subset");
        break;
    default:
        break;
    }
    cb_eval_p--;
    if ((al >= '0' && al <= '9') || al == '.') return cb_eval_con();
    for (i = 0; i < sizeof cb_eval_item_tokens; i++)
        if (al == cb_eval_signed(cb_eval_item_tokens[i])) cb_eval_refuse("this function is outside the EVAL subset");
    return cb_eval_variable();
}
static cb_value cb_eval_expr5(void) {
    cb_value x = cb_eval_item();
    int op = cb_eval_nxt();
    if (x.string) return x;
    while (op == '^') {
        cb_value y;
        cb_eval_p++;
        y = cb_eval_item();
        if (y.string) { cb_release(x); cb_release(y); cb_fail("type mismatch: number required"); }
        x = cb_binary("^", x, y);
        op = cb_eval_nxt();
    }
    return x;
}
static cb_value cb_eval_expr4(void) {
    cb_value x = cb_eval_expr5();
    if (x.string) return x;
    for (;;) {
        int op = cb_eval_at(0);
        const char *name = op == '*' ? "*" : op == '/' ? "/" : op == ${T.MOD} ? "MOD" : op == ${T.DIV} ? "DIV" : NULL;
        cb_value y;
        if (!name) return x;
        cb_eval_p++;
        y = cb_eval_expr5();
        if (y.string) { cb_release(x); cb_release(y); cb_fail("type mismatch: number required"); }
        x = cb_binary(name, x, y);
    }
}
static cb_value cb_eval_expr3(void) {
    cb_value x = cb_eval_expr4();
    if (x.string) {
        while (cb_eval_at(0) == '+') {
            cb_value y;
            cb_eval_p++;
            y = cb_eval_expr4();
            if (!y.string) { cb_release(x); cb_release(y); cb_fail("type mismatch: string required"); }
            if (x.text->length + y.text->length > 65535) { cb_release(x); cb_release(y); cb_fail("string too long"); }
            x = cb_binary("+", x, y);
        }
        return x;
    }
    for (;;) {
        int op = cb_eval_at(0);
        cb_value y;
        if (op != '+' && op != '-' && op != ${T.SUM}) return x;
        cb_eval_p++;
        y = cb_eval_expr4();
        if (y.string) { cb_release(x); cb_release(y); cb_fail("type mismatch: number required"); }
        if (op == ${T.SUM}) {
            /* math() TSUM: both operands as integers, then a wrapping add. */
            int64_t a = cb_as_int64(x), b = cb_as_int64(y);
            uint64_t sum = (uint64_t)a + (uint64_t)b;
            x = cb_integer_value(sum <= (uint64_t)INT64_MAX ? (int64_t)sum : -1 - (int64_t)(UINT64_MAX - sum));
        } else x = cb_binary(op == '+' ? "+" : "-", x, y);
    }
}
/* relop(): < = > <= <> >= (== is =), << >> >>>. */
static int cb_eval_relop(void) {
    int op = cb_eval_at(0), al;
    if (op != '<' && op != '=' && op != '>') return 0;
    cb_eval_p++;
    al = cb_eval_nxt();
    if (al != '<' && al != '=' && al != '>') return op;
    cb_eval_p++;
    if (al != op) return op + al;
    if (al == '=') return op;
    al = cb_eval_nxt();
    if (al == op) { cb_eval_p++; op += 1; }
    return op & 7;
}
static cb_value cb_eval_expr2(void) {
    cb_value x = cb_eval_expr3(), y;
    int op = cb_eval_relop();
    const char *name;
    if (!op) return x;
    switch (op) {
    case '<': name = "<"; break;
    case '=': name = "="; break;
    case '>': name = ">"; break;
    case '<' + '=': name = "<="; break;
    case '<' + '>': name = "<>"; break;
    case '>' + '=': name = ">="; break;
    case 4: name = "<<"; break;
    case 6: name = ">>"; break;
    case 7: name = ">>>"; break;
    case 5: name = "<<<"; break;
    default: name = NULL; break; /* =< => >< sum to the same codes as <= >= <> */
    }
    y = cb_eval_expr3();
    if (x.string != y.string) { cb_release(x); cb_release(y); cb_fail("type mismatch in comparison"); }
    if (x.string && (op == 4 || op == 6 || op == 7)) { cb_release(x); cb_release(y); cb_fail("Syntax error"); }
    if (!name) { cb_release(x); cb_release(y); cb_eval_refuse("this relational operator pair is outside the EVAL subset"); }
    if (op == 5) {
        /* math() case 5: a 64-bit shift without the 32-bit *HEX 32 cut. */
        int64_t a = cb_as_int64(x), b = cb_as_int64(y);
        uint64_t bits = b > 63 ? 0 : (uint64_t)a << (unsigned)(b & 63);
        return cb_integer_value(bits <= (uint64_t)INT64_MAX ? (int64_t)bits : -1 - (int64_t)(UINT64_MAX - bits));
    }
    return cb_binary(name, x, y);
}
static cb_value cb_eval_expr1(void) {
    cb_value x = cb_eval_expr2();
    if (x.string) return x;
    while (cb_eval_at(0) == ${T.AND}) {
        cb_value y;
        cb_eval_p++;
        y = cb_eval_expr2();
        if (y.string) { cb_release(x); cb_release(y); cb_fail("type mismatch: number required"); }
        x = cb_binary("AND", x, y);
    }
    return x;
}
static cb_value cb_eval_expr(void) {
    cb_value x = cb_eval_expr1();
    if (x.string) return x;
    for (;;) {
        int op = cb_eval_at(0);
        cb_value y;
        if (op != ${T.OR} && op != ${T.EOR}) return x;
        cb_eval_p++;
        y = cb_eval_expr1();
        if (y.string) { cb_release(x); cb_release(y); cb_fail("type mismatch: number required"); }
        x = cb_binary(op == ${T.OR} ? "OR" : "EOR", x, y);
    }
}
/* TEVAL: items(), fixs(), lexan(accs, accs, 0), push l+1 bytes, expr(). */
static cb_value cb_eval(cb_value operand) {
    size_t length, tokenised;
    cb_value result;
    if (!operand.string) { cb_release(operand); cb_fail("type mismatch: string required"); }
    length = operand.text->length;
    if (length > 65535) { cb_release(operand); cb_fail("string too long"); }
    if (length) memcpy(cb_eval_accs, operand.text->data, length);
    cb_eval_accs[length] = 0x0D;
    cb_release(operand);
    cb_eval_snapshot = 0;
    cb_eval_window = 0;
    cb_eval_serial++;
    tokenised = cb_eval_lexan(length);
    memcpy(cb_eval_text, cb_eval_accs, length + 1);
    cb_eval_limit = length + 1;
    cb_eval_p = cb_eval_text;
    cb_eval_clean = 1;
    cb_eval_depth = 0;
    result = cb_eval_expr();
    if (cb_eval_clean) cb_eval_snapshot = tokenised;
    return result;
}
`;
}

/** True when an address expression cannot write the accumulator: numbers,
 * numeric scalars, arithmetic and numeric indirection reads only. */
export function accumulatorAddressIsPure(node) {
    if (!node) return false;
    switch (node.kind) {
        case 'number': return true;
        case 'variable': return node.indices === null && !node.name.endsWith('$');
        case 'unary': return accumulatorAddressIsPure(node.value);
        case 'binary': return accumulatorAddressIsPure(node.left) && accumulatorAddressIsPure(node.right);
        case 'raw-peek': return node.type < 128 && accumulatorAddressIsPure(node.address) &&
            (node.base === null || accumulatorAddressIsPure(node.base)) && (node.offset === null || accumulatorAddressIsPure(node.offset));
        case 'wasm-memory-value': return node.type === 4 && accumulatorAddressIsPure(node.address);
        case 'wasm-accumulator-pair': return true;
        default: return false;
    }
}

/** The IDE idiom `IF EVAL(...) v$ = $(address)`: the guarded statement may
 * read the accumulator EVAL left. */
export function readsEvalAccumulator(condition, statement) {
    return condition?.kind === 'eval' && statement?.kind === 'assign' && statement.op === '=' &&
        statement.variable?.indices === null && statement.variable.name.endsWith('$') &&
        ['raw-peek', 'wasm-memory-value'].includes(statement.value?.kind) && statement.value.type === 128 &&
        accumulatorAddressIsPure(statement.value.address);
}

export {HOST_SELECTORS as evalHostSelectors};
