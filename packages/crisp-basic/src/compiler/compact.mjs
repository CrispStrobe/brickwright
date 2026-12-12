// SPDX-License-Identifier: BSD-3-Clause
// Independent, bounded C89 lowering for machines without a binary64 C runtime.
// This consumes CrispBASIC's own parsed syntax tree; it embeds no interpreter
// and invokes no other language compiler.
import {compactPlatform} from './compact-platforms.mjs';

const MIN = -2147483648n, MAX = 2147483647n;
const cstring = value => '"' + Array.from(value, character => `\\${character.charCodeAt(0).toString(8).padStart(3, '0')}`).join('') + '"';
const literal = value => value === MIN ? 'CB_MIN' : `((cb_int)${value}L)`;

const prelude = (target, lastSourceLine) => {
    const targetId = typeof target === 'string' ? target : target?.id;
    // Keep the frequently accessed runtime counters in the 8051's direct RAM.
    // The large memory model still puts BASIC variables and arrays in XRAM.
    const stc89 = targetId === 'stc89c52rc';
    const storage = stc89 ? '__data ' : '';
    let lineType = 'unsigned long';
    if (stc89 && lastSourceLine <= 0xffff) {
        lineType = lastSourceLine <= 0xff ? 'unsigned char' : 'unsigned int';
    }
    return String.raw`
#include <limits.h>
#if INT_MAX == 2147483647 && UINT_MAX == 4294967295U
typedef int cb_int;
typedef unsigned int cb_uint;
#elif LONG_MAX == 2147483647L && ULONG_MAX == 4294967295UL
typedef long cb_int;
typedef unsigned long cb_uint;
#else
#error "The portable-integer profile requires an exact 32-bit C integer type"
#endif
#if CHAR_BIT != 8
#error "The portable-integer profile requires eight-bit bytes"
#endif
#define CB_MAX ((cb_int)2147483647L)
#define CB_MIN (-CB_MAX - 1)
#define CB_SIGN ((cb_uint)2147483648UL)
static ${storage}${lineType} cb_line;
static ${storage}cb_uint cb_column;
static void cb_fail(const char *message);
`;
};

const runtime = String.raw`
/* Checked signed32 arithmetic, expressed without overflow or signed shifts. */
static cb_int cb_from_bits(cb_uint bits) {
    if (bits <= (cb_uint)CB_MAX) return (cb_int)bits;
    return -1 - (cb_int)(~bits);
}
static cb_uint cb_magnitude(cb_int value) {
    return value < 0 ? (cb_uint)0 - (cb_uint)value : (cb_uint)value;
}
static cb_int cb_signed(cb_uint magnitude, int negative) {
    if (negative) {
        if (magnitude > CB_SIGN) cb_fail("portable-integer overflow");
        if (magnitude == CB_SIGN) return CB_MIN;
        return -(cb_int)magnitude;
    }
    if (magnitude > (cb_uint)CB_MAX) cb_fail("portable-integer overflow");
    return (cb_int)magnitude;
}
static cb_int cb_add(cb_int a, cb_int b) {
    if ((b > 0 && a > CB_MAX - b) || (b < 0 && a < CB_MIN - b)) cb_fail("portable-integer overflow");
    return a + b;
}
static cb_int cb_sub(cb_int a, cb_int b) {
    if ((b > 0 && a < CB_MIN + b) || (b < 0 && a > CB_MAX + b)) cb_fail("portable-integer overflow");
    return a - b;
}
static cb_int cb_neg(cb_int value) {
    if (value == CB_MIN) cb_fail("portable-integer overflow");
    return -value;
}
static cb_int cb_mul(cb_int a, cb_int b) {
    cb_uint left, right, limit, product;
    int negative;
    left = cb_magnitude(a); right = cb_magnitude(b); negative = (a < 0) != (b < 0);
    limit = negative ? CB_SIGN : (cb_uint)CB_MAX;
    if (right && left > limit / right) cb_fail("portable-integer overflow");
    /* Some old C runtime multiply helpers mishandle unsigned low words with
     * bit 15 set. Own shift/add multiplication also avoids that dependency. */
    product = 0;
    while (right) {
        if (right & 1) product += left;
        right >>= 1;
        if (right) left <<= 1;
    }
    return cb_signed(product, negative);
}
static cb_int cb_div(cb_int a, cb_int b) {
    if (!b) cb_fail("division by zero");
    return cb_signed(cb_magnitude(a) / cb_magnitude(b), (a < 0) != (b < 0));
}
static cb_int cb_mod(cb_int a, cb_int b) {
    if (!b) cb_fail("division by zero");
    return cb_signed(cb_magnitude(a) % cb_magnitude(b), a < 0);
}
static cb_int cb_shift(cb_int value, cb_int amount, int mode) {
    cb_uint bits;
    if (amount < 0 || amount > 31) cb_fail("portable-integer shift count must be 0..31");
    if (!amount) return value;
    bits = (cb_uint)value;
    if (mode == 0) bits <<= (unsigned int)amount;
    else {
        bits >>= (unsigned int)amount;
        if (mode == 1 && value < 0) bits |= (~(cb_uint)0) << (32 - (unsigned int)amount);
    }
    return cb_from_bits(bits);
}
static unsigned int cb_index(cb_int index, cb_int limit) {
    if (index < 0 || index > limit) cb_fail("subscript out of range");
    return (unsigned int)index;
}
static void cb_put(unsigned char byte) {
    cb_putchar(byte);
    if (byte == 13) cb_column = 0;
    else if (byte >= 32) ++cb_column;
}
static void cb_text(const char *text, unsigned int length) {
    while (length--) cb_put((unsigned char)*text++);
}
static void cb_newline(void) { cb_put(13); cb_put(10); }
static void cb_print_spaces(cb_int count) {
    while (count > 0) { cb_put(' '); --count; }
}
static void cb_print_tab(cb_int column) {
    cb_uint target = (cb_uint)column, padding;
    if (cb_column > target) cb_newline();
    padding = target - cb_column;
    if (padding <= (cb_uint)CB_MAX) cb_print_spaces((cb_int)padding);
}
static void cb_print_number(cb_int value, unsigned int width, int hex) {
    char reversed[10], rendered[16];
    unsigned int count, length, index, last;
    cb_uint magnitude;
    count = 0; length = 0;
    magnitude = hex ? (cb_uint)value : cb_magnitude(value);
    do {
        reversed[count++] = "0123456789ABCDEF"[(unsigned int)(magnitude % (hex ? 16 : 10))];
        magnitude /= hex ? 16 : 10;
    } while (magnitude);
    if (!hex && value < 0) rendered[length++] = '-';
    if (!hex && count == 10) {
        /* BBC's initial @% has nine significant digits. Round the discarded
         * tenth decimal digit to nearest/even, then use exponent notation. */
        last = (unsigned int)(reversed[0] - '0');
        if (last > 5 || (last == 5 && ((reversed[1] - '0') & 1))) {
            index = 1;
            while (index < count && reversed[index] == '9') reversed[index++] = '0';
            if (index < count) ++reversed[index];
        }
        rendered[length++] = reversed[9];
        last = 1;
        while (last < 9 && reversed[last] == '0') ++last;
        if (last < 9) {
            rendered[length++] = '.';
            index = 9;
            while (index > last) rendered[length++] = reversed[--index];
        }
        rendered[length++] = 'E'; rendered[length++] = '9';
    } else while (count) rendered[length++] = reversed[--count];
    while (width > length) { cb_put(' '); --width; }
    cb_text(rendered, length);
}
static void cb_fail(const char *message) {
    const char *cursor;
    cb_text("BASIC line ", 11); cb_print_number((cb_int)cb_line, 0, 0); cb_text(": ", 2);
    cursor = message; while (*cursor) cb_put((unsigned char)*cursor++);
    cb_newline(); cb_exit(1);
    for (;;) { }
}
`;

class CompactGenerator {
    constructor({prepared, parser, main, target}) {
        Object.assign(this, {prepared, parser, main, target});
        this.variables = new Map(); this.arrays = new Map(); this.lines = []; this.declarations = [];
        this.serial = 0; this.indent = 1; this.loops = []; this.inlineFalse = null;
        this.lineEntries = new Set(); this.usedLines = new Set(); this.gosubReturns = []; this.hasGosub = false;
    }
    error(message, node, code = 'target-profile') {
        this.parser.error(`portable-integer profile: ${message}`, node?.t || node, code);
    }
    emit(text) { this.lines.push('    '.repeat(this.indent) + text); }
    fresh(prefix = 't', type = 'cb_int') {
        const name = `cb_t${this.serial++}`; // Short enough for 16-character legacy assemblers.
        if (type) this.declarations.push(`${type} ${name};`);
        return name;
    }
    label(prefix) { return this.fresh(prefix, null); }
    constant(node) {
        if (node?.kind === 'number' && /^-?\d+$/.test(node.value)) return BigInt(node.value);
        if (node?.kind === 'constant' && ['TRUE', 'FALSE'].includes(node.value)) return node.value === 'TRUE' ? -1n : 0n;
        if (node?.kind === 'unary' && ['+', '-', 'NOT'].includes(node.op)) {
            const value = this.constant(node.value);
            return value === null ? null : node.op === '-' ? -value : node.op === 'NOT' ? ~value : value;
        }
        return null;
    }
    checkedConstant(node) {
        const value = this.constant(node);
        if (value === null) this.error('requires an integer literal without a decimal point or exponent', node);
        if (value < MIN || value > MAX) this.error('integer literal is outside signed32 range', node, 'target-precision');
        return value;
    }
    validateName(variable) {
        if (!variable.name || /(?:\$|%%|#|&)$/.test(variable.name) || variable.name === '@%')
            this.error('only default and % signed32 variables are supported; strings must be literals', variable);
    }
    discover(node) {
        if (!node || typeof node !== 'object') return;
        if (node.kind === 'dim') for (const variable of node.variables) {
            this.validateName(variable);
            const bounds = variable.indices.map(index => {
                const value = this.checkedConstant(index);
                if (value < 0 || value > 8191n) this.error('static DIM bounds must be 0..8191', index, 'target-capacity');
                return Number(value);
            });
            const count = bounds.reduce((result, bound) => result * (bound + 1), 1);
            if (count > 8192) this.error('a static array may contain at most 8192 signed32 elements', variable, 'target-capacity');
            if (this.arrays.has(variable.name)) {
                if (JSON.stringify(this.arrays.get(variable.name).bounds) !== JSON.stringify(bounds))
                    this.error('static DIM declarations for one array must have the same shape', variable);
            } else this.arrays.set(variable.name, {name: `cb_a${this.arrays.size}`, bounds, count, variable});
        }
        // An INPUT item wraps its named variable and has no name or source token itself.
        if (node.kind === 'variable' && node.name !== undefined) {
            this.validateName(node);
            if (node.indices === null && !this.variables.has(node.name)) this.variables.set(node.name, `cb_v${this.variables.size}`);
        }
        if (node.lineEntry !== undefined && !node.multilineDef) this.lineEntries.add(node.lineEntry);
        for (const key of ['elseLineEntry', 'endifLineEntry', 'nextLineEntry', 'endwhileLineEntry', 'untilLineEntry', 'endcaseLineEntry'])
            if (node[key] !== undefined) this.lineEntries.add(node[key]);
        if (node.kind === 'goto' || node.kind === 'gosub' || (node.kind === 'gosub-return' && node.target)) {
            if (node.kind !== 'goto') this.hasGosub = true;
            this.usedLines.add(this.compactTargetLine(node.target, true));
        } else if (node.kind === 'gosub-return') {
            this.hasGosub = true;
        } else if (node.kind === 'on-jump') {
            if (node.mode === 'gosub') this.hasGosub = true;
            for (const target of node.targets) this.usedLines.add(this.compactTargetLine(target, true));
        }
        for (const [key, value] of Object.entries(node)) if (key !== 't') {
            if (Array.isArray(value)) for (const item of value) this.discover(item);
            else if (value && typeof value === 'object') this.discover(value);
        }
    }
    pointer(variable) {
        this.validateName(variable);
        if (variable.indices === null) return `&${this.variables.get(variable.name)}`;
        const array = this.arrays.get(variable.name);
        if (!array) this.error(`array ${variable.name} needs a static DIM declaration`, variable);
        if (array.bounds.length !== variable.indices.length) this.error(`array ${variable.name} has a different number of dimensions`, variable);
        // Dimension state and each bound are checked before any later
        // subscript is evaluated. A later arithmetic error must not mask an
        // earlier bounds failure (or advance its continuation source line).
        this.emit(`if (!${array.name}_d) cb_fail("array not dimensioned");`);
        const offset = this.fresh('index', 'unsigned int');
        this.emit(`${offset} = 0;`);
        variable.indices.forEach((index, dimension) => {
            const value = this.expression(index), bound = array.bounds[dimension];
            this.emit(`${offset} = ${offset} * ${bound + 1}u + cb_index(${value}, ${bound}L);`);
        });
        const pointer = this.fresh('pointer', 'cb_int *');
        this.emit(`${pointer} = &${array.name}[${offset}];`);
        return pointer;
    }
    binary(op, left, right, node) {
        const functions = {'+': 'cb_add', '-': 'cb_sub', '*': 'cb_mul', DIV: 'cb_div', MOD: 'cb_mod'};
        if (functions[op]) return `${functions[op]}(${left}, ${right})`;
        if (['AND', 'OR', 'EOR'].includes(op)) return `cb_from_bits((cb_uint)${left} ${{AND: '&', OR: '|', EOR: '^'}[op]} (cb_uint)${right})`;
        if (['=', '<>', '<', '>', '<=', '>='].includes(op)) return `(${left} ${{'=': '==', '<>': '!='}[op] || op} ${right} ? (cb_int)-1 : (cb_int)0)`;
        if (['<<', '>>', '>>>'].includes(op)) return `cb_shift(${left}, ${right}, ${['<<', '>>', '>>>'].indexOf(op)})`;
        this.error(`operator ${op} requires a numeric profile with real-number support`, node);
    }
    expression(node) {
        if (this.parser.hasContinuations) this.emit(`cb_line = ${node.t.line}UL;`);
        const result = this.expressionValue(node);
        if (node.afterLine !== undefined) this.emit(`cb_line = ${node.afterLine}UL;`);
        return result;
    }
    expressionValue(node) {
        const constant = this.constant(node);
        if (constant !== null) {
            if (this.parser.hasContinuations) {
                // Folding a signed literal must still consume its operand's
                // physical record. Keep this path for -2147483648, whose
                // positive magnitude alone is outside the compact range.
                const cursor = value => value.afterLine ??
                    (value.kind === 'unary' ? cursor(value.value) : value.t.line);
                this.emit(`cb_line = ${cursor(node)}UL;`);
            }
            return literal(this.checkedConstant(node));
        }
        const output = this.fresh();
        let value;
        if (node.kind === 'variable') value = `*(${this.pointer(node)})`;
        else if (node.kind === 'number') this.error('fractional or exponent literals require a real-number profile', node, 'target-precision');
        else if (node.kind === 'constant' && node.value === 'COUNT') value = '(cb_int)cb_column';
        else if (node.kind === 'array-query' || node.kind === 'array-reduce') {
            if (node.name === 'MOD') this.error('MOD array norm requires a numeric profile with real-number support', node, 'target-precision');
            const array = this.arrays.get(node.variable.name);
            if (!array) this.error(`array ${node.variable.name} needs a static DIM declaration`, node.variable);
            if (node.name === 'SUMLEN') this.error('SUMLEN requires string arrays outside the compact integer subset', node);
            if (this.parser.hasContinuations)
                this.emit(`cb_line = ${node.variable.t.line}UL;`);
            this.emit(`if (!${array.name}_d) cb_fail("array not dimensioned");`);
            if (this.parser.hasContinuations)
                this.emit(`cb_line = ${node.kind === 'array-query' ? node.variable.endLine : node.endLine}UL;`);
            if (node.kind === 'array-query') {
                if (node.axis) {
                    const axis = this.expression(node.axis);
                    this.emit(`if (${axis} < 1 || ${axis} > ${array.bounds.length}L) cb_fail("array dimension out of range");`);
                    value = array.bounds.map((bound, dimension) =>
                        `${dimension + 1 < array.bounds.length ? `${axis} == ${dimension + 1}L ? ` : ''}${literal(BigInt(bound))}`)
                        .join(' : ');
                } else value = literal(BigInt(array.bounds.length));
                if (this.parser.hasContinuations) this.emit(`cb_line = ${node.endLine}UL;`);
            } else {
                const index = this.fresh('sumindex', 'unsigned int');
                this.emit(`${output} = 0;`);
                this.emit(`for (${index} = 0; ${index} < ${array.count}u; ++${index}) ${output} = cb_add(${output}, ${array.name}[${index}]);`);
                return output;
            }
        }
        else if (node.kind === 'unary') {
            const argument = this.expression(node.value);
            if (node.op === '+') value = argument;
            else if (node.op === '-') value = `cb_neg(${argument})`;
            else if (node.op === 'NOT') value = `cb_from_bits(~(cb_uint)${argument})`;
            else this.error(`unary operator ${node.op} is unsupported`, node);
        } else if (node.kind === 'binary') {
            const left = this.expression(node.left), right = this.expression(node.right);
            value = this.binary(node.op, left, right, node);
        } else if (node.kind === 'isqrt-call') {
            const argument = this.expression(node.args[0]);
            value = `(cb_int)cl_basic_isqrt(${argument})`;
        } else if (node.kind === 'bcd_decode-call') {
            const argument = this.expression(node.args[0]);
            value = `(cb_int)cl_basic_bcd_decode(${argument})`;
        } else if (node.kind === 'prng-next') {
            const state = this.expression(node.args[0]);
            value = `(cb_int)cl_basic_prng_next(${state})`;
        } else if (node.kind === 'crc8-byte' || node.kind === 'q8-mul' || node.kind === 'base64-call' || node.kind === 'base64_encode-call' || node.kind === 'hex_encode-call' || node.kind === 'ini-call' || node.kind === 'json-call' || node.kind === 'hex-pair' || node.kind === 'calendar-days' || node.kind === 'ceildiv-call' || node.kind === 'gcd-call' || node.kind === 'popcount16-call' || node.kind === 'search-scalar' || node.kind === 'sort-scalar') {
            const args = node.args.map(arg => this.expression(arg));
            const name = node.kind === 'crc8-byte' ? 'cl_basic_crc8' : node.kind === 'q8-mul' ? 'cl_basic_q8_mul' :
                node.kind === 'ini-call' ? 'cl_front_ini_' + node.name.slice('FNclini'.length) :
                node.kind === 'base64-call' ? 'cl_front_base64_' + node.name.slice('FNclb64'.length) :
                node.kind === 'base64_encode-call' ? 'cl_front_base64_encode_' + node.name.slice('FNclb64e'.length) :
                node.kind === 'hex_encode-call' ? 'cl_front_hex_encode_' + node.name.slice('FNclhexe'.length) :
                node.kind === 'json-call' ? 'cl_front_json_' + node.name.slice('FNcljson'.length) :
                node.kind === 'calendar-days' ? (node.name === 'FNcldatevalid' ? 'cl_basic_date_valid' : 'cl_basic_days_in_month') :
                node.kind === 'ceildiv-call' ? 'cl_basic_ceildiv' :
                node.kind === 'gcd-call' ? 'cl_basic_gcd' :
                node.kind === 'popcount16-call' ? 'cl_basic_popcount16' :
                node.kind === 'hex-pair' ? 'cl_basic_hex_pair' : node.kind === 'sort-scalar' ? 'cl_basic_sort_after' :
                node.name === 'FNclsearchmid' ? 'cl_basic_search_mid' : 'cl_basic_search_step';
            value = `(cb_int)${name}(${args.join(', ')})`;
        } else if (node.kind === 'circuit-named') {
            const numericArgs = [];
            const args = node.args.flatMap((arg, index) => {
                if (node.signature[index] === 's') {
                    if (arg.value.length > 32767 || /[^\u0000-\u00ff]/.test(arg.value))
                        this.error(`${node.name} requires at most 32767 single-byte characters`, arg);
                    return [cstring(arg.value), String(arg.value.length)];
                }
                const value = this.expression(arg);
                numericArgs.push(value);
                return [`(int)${value}`];
            });
            const call = `cl${node.name.slice('FNCircuit'.length).toLowerCase()}(${args.join(', ')})`;
            const outsideRange = numericArgs.map(arg => `${arg} < -32767L - 1 || ${arg} > 32767L`).join(' || ');
            value = outsideRange ? `(${outsideRange} ? (cb_int)-1 : (cb_int)${call})` : `(cb_int)${call}`;
        } else if (node.kind === 'circuit-call') {
            const args = node.args.map(arg => this.expression(arg));
            value = `(cb_int)cl_basic_circuit(${args.join(', ')})`;
        } else if (node.kind === 'crc16-byte') {
            const state = this.expression(node.args[0]), octet = this.expression(node.args[1]);
            value = `(cb_int)cl_basic_crc16(${state}, ${octet})`;
        } else if (node.kind === 'builtin') {
            if (node.args.length !== 1) this.error(`${node.name} requires one supported argument`, node);
            if (['LEN', 'ASC'].includes(node.name) && node.args[0].kind === 'string') {
                const string = node.args[0].value;
                value = literal(BigInt(node.name === 'LEN' ? string.length : string.length ? string.charCodeAt(0) : -1));
            } else if (['ABS', 'SGN', 'INT'].includes(node.name)) {
                const argument = this.expression(node.args[0]);
                value = node.name === 'ABS' ? `(${argument} < 0 ? cb_neg(${argument}) : ${argument})` :
                    node.name === 'SGN' ? `(${argument} < 0 ? (cb_int)-1 : ${argument} > 0 ? (cb_int)1 : (cb_int)0)` : argument;
            } else this.error(`function ${node.name} is outside the compact integer subset`, node);
        } else this.error(`${node.name || node.value || node.kind} is outside the compact integer subset`, node);
        if ((node.kind === 'builtin' || node.kind === 'circuit-call' || node.kind === 'circuit-named' || node.kind === 'crc16-byte' || node.kind === 'crc8-byte' || node.kind === 'q8-mul' || node.kind === 'base64-call' || node.kind === 'base64_encode-call' || node.kind === 'hex_encode-call' || node.kind === 'ini-call' || node.kind === 'json-call' || node.kind === 'hex-pair' || node.kind === 'calendar-days' || node.kind === 'ceildiv-call' || node.kind === 'gcd-call' || node.kind === 'popcount16-call' || node.kind === 'search-scalar' || node.kind === 'sort-scalar' || node.kind === 'prng-next' || node.kind === 'isqrt-call' || node.kind === 'bcd_decode-call') && this.parser.hasContinuations)
            this.emit(`cb_line = ${node.endLine}UL;`);
        this.emit(`${output} = ${value};`);
        return output;
    }
    emitLineLabel(lineEntry) {
        if (lineEntry !== undefined && this.usedLines.has(lineEntry)) this.emit(`cb_l${lineEntry}: ;`);
    }
    compactTargetLine(targetNode, deferCheck = false) {
        const value = this.constant(targetNode);
        if (value === null) this.error('dynamic GOTO/GOSUB targets require the full C99 profile', targetNode);
        const num = Number(BigInt.asIntN(32, value));
        if (this.parser.continuedBlockIfLines.has(num))
            this.error('cannot jump into a continued block-IF condition', targetNode, 'unsupported-jump');
        if (this.parser.continuedInlineIfLines.has(num))
            this.error('cannot jump into a continued inline-IF condition', targetNode, 'unsupported-jump');
        if (this.parser.continuedEntryGuards.has(num))
            this.error('cannot jump into ' + this.parser.continuedEntryGuards.get(num), targetNode, 'unsupported-jump');
        if (!deferCheck && !this.lineEntries.has(num)) this.error(`target BASIC line ${num} does not exist`, targetNode, 'no-such-line');
        return num;
    }
    emitCompactGosub(targetNode) {
        const num = this.compactTargetLine(targetNode);
        const id = this.gosubReturns.length + 1;
        const label = `cb_r${id}`;
        this.gosubReturns.push(label);
        this.emit('if (cb_gd >= 32u) cb_fail("GOSUB stack overflow");');
        this.emit(`cb_gs[cb_gd++] = ${id}u;`);
        this.emit(`goto cb_l${num};`);
        this.emit(`${label}: ;`);
    }
    block(statements) { for (const statement of statements) this.statement(statement); }
    statement(statement) {
        const s = statement;
        this.emitLineLabel(s.lineEntry);
        this.emit(`cb_line = ${s.t.line}UL;`);
        switch (s.kind) {
            case 'noop': return;
            // *LOWERCASE OFF leaves the flag as it is when nothing sets it.
            case 'lowercase':
                if (s.on) this.error('OS command *LOWERCASE ON is outside the compact integer subset (it has no VAL, INPUT parser or EVAL to read the flag)', s);
                return;
            case 'syntax-error': this.emit('cb_fail("Syntax error");'); return;
            case 'assign': {
                const pointer = this.pointer(s.variable);
                const value = this.expression(s.value);
                this.emit(`*(${pointer}) = ${s.op === '=' ? value : this.binary(s.op.slice(0, -1), `*(${pointer})`, value, s)};`);
                return;
            }
            case 'array-assign': {
                const array = this.arrays.get(s.variable.name);
                if (!array) this.error(`array ${s.variable.name} needs a static DIM declaration`, s.variable);
                this.emit(`if (!${array.name}_d) cb_fail("array not dimensioned");`);
                // Stage every fitting value before committing any element.
                // expression() already materializes nonconstant scalar reads
                // into independent C89 temporaries, without heap allocation.
                const values = s.values.slice(0, array.count).map(value => this.expression(value));
                if (s.values.length === 1) {
                    const index = this.fresh('fill', 'unsigned int');
                    this.emit(`for (${index} = 0; ${index} < ${array.count}u; ++${index}) ${array.name}[${index}] = ${values[0]};`);
                } else values.forEach((value, index) => this.emit(`${array.name}[${index}] = ${value};`));
                if (s.values.length > array.count) {
                    this.emit(`cb_line = ${s.commas[array.count - 1].line}UL;`);
                    this.emit('cb_fail("too many array initializers");');
                }
                return;
            }
            case 'array-expression-assign':
                this.error('whole-array copies, arithmetic and compound assignment require the C99 runtime', s, 'unsupported-array-expression');
                return;
            case 'dim':
                for (const variable of s.variables) {
                    const array = this.arrays.get(variable.name), index = this.fresh('clear', 'unsigned int');
                    this.emit(`if (!${array.name}_d) {`); ++this.indent;
                    this.emit(`for (${index} = 0; ${index} < ${array.count}u; ++${index}) ${array.name}[${index}] = 0;`);
                    this.emit(`${array.name}_d = 1;`);
                    --this.indent; this.emit('}');
                }
                return;
            case 'print': {
                let width = 10, hex = false;
                for (const item of s.items) {
                    if (item.kind === 'semicolon') { width = 0; hex = false; }
                    else if (item.kind === 'comma') { width = 10; hex = false; this.emit("while (cb_column % 10u) cb_put(' ');"); }
                    else if (item.kind === 'hex') hex = true;
                    else if (item.kind === 'newline') this.emit('cb_newline();');
                    else if (item.kind === 'spaces') this.emit(`cb_print_spaces(${this.expression(item.args[0])});`);
                    else if (item.kind === 'tab') {
                        const args = item.args.map(argument => this.expression(argument));
                        if (args.length === 1) this.emit(`cb_print_tab(${args[0]});`);
                        else this.emit(`cb_putchar(31); cb_putchar((unsigned char)${args[0]}); cb_putchar((unsigned char)${args[1]});`);
                    }
                    else if (item.kind === 'value' && item.value.kind === 'string') this.emit(`cb_text(${cstring(item.value.value)}, ${item.value.value.length}u);`);
                    else if (item.kind === 'value') this.emit(`cb_print_number(${this.expression(item.value)}, ${width}u, ${hex ? 1 : 0});`);
                    else this.error('unsupported PRINT item', s);
                }
                if (s.items.at(-1)?.kind !== 'semicolon') this.emit('cb_newline();');
                return;
            }
            case 'on-error':
            case 'on-error-off':
            case 'local-error':
            case 'restore-error':
            case 'report':
                this.error('ON ERROR handling requires the full C99 profile', s);
                return;
            case 'on-proc':
                this.error('computed PROC dispatch requires the full C99 profile', s);
                return;
            case 'goto':
                this.emit(`goto cb_l${this.compactTargetLine(s.target)};`); return;
            case 'gosub':
                this.emitCompactGosub(s.target); return;
            case 'gosub-return':
                this.emit('if (!cb_gd) cb_fail("Not in a subroutine");');
                if (s.target) { this.emit('--cb_gd;'); this.emit(`goto cb_l${this.compactTargetLine(s.target)};`); }
                else this.emit('goto cb_gret;');
                return;
            case 'on-jump': {
                const index = this.expression(s.selector);
                this.emit(`switch (${index}) {`); ++this.indent;
                s.targets.forEach((target, branch) => {
                    this.emit(`case ${branch + 1}:`); ++this.indent;
                    if (s.mode === 'goto') this.emit(`goto cb_l${this.compactTargetLine(target)};`);
                    else { this.emitCompactGosub(target); this.emit('break;'); }
                    --this.indent;
                });
                this.emit('default:'); ++this.indent;
                if (s.hasElse) this.emit(`goto ${this.inlineFalse};`);
                else this.emit('cb_fail("ON range");');
                --this.indent; --this.indent; this.emit('}');
                return;
            }
            case 'if': {
                const condition = this.expression(s.condition);
                this.emit(`if (${s.physicalEmptyThen ? '1' : condition}) {`); ++this.indent; this.block(s.yes); --this.indent;
                if (s.no.length) { this.emit('} else {'); ++this.indent; if (s._guardElse) this.emit(`${s._guardElse}: ;`); this.emitLineLabel(s.elseLineEntry); this.block(s.no); --this.indent; }
                this.emit('}'); this.emitLineLabel(s.endifLineEntry); return;
            }
            case 'inline-if': {
                const done = this.label('inline_end'), previous = this.inlineFalse;
                const labels = s.clauses.map((_, index) => index === s.clauses.length - 1 ? done : this.label('inline_next'));
                for (let index = 0; index < s.clauses.length; index++) {
                    if (index) this.emit(`${labels[index - 1]}: ;`);
                    this.inlineFalse = labels[index];
                    // IF a IF b THEN (block): a failed guard enters the block's ELSE.
                    const chained = s.clauses.length === 1 ? s.clauses[index].at(-1) : null;
                    if (chained?.kind === 'if' && chained.block && chained.no.length && !chained.physicalEmptyThen)
                        this.inlineFalse = chained._guardElse = this.label('chain_else');
                    this.block(s.clauses[index]);
                    if (index + 1 < s.clauses.length) this.emit(`goto ${done};`);
                }
                this.emit(`${done}: ;`); this.inlineFalse = previous; return;
            }
            case 'inline-if-guard':
                if (!this.inlineFalse) this.error('an inline IF guard has no enclosing line', s);
                this.emit(`if (!${this.expression(s.condition)}) goto ${this.inlineFalse};`); return;
            case 'for': {
                const variable = this.pointer(s.variable), start = this.expression(s.start);
                this.emit(`*(${variable}) = ${start};`);
                const end = this.fresh('for_end'), step = this.fresh('for_step');
                this.emit(`${end} = ${this.expression(s.end)};`); this.emit(`${step} = ${this.expression(s.step)};`);
                const loop = {kind: 'for', variable: s.variable.name, label: this.label('exit_for'), used: false};
                this.emit('for (;;) {'); ++this.indent; this.loops.push(loop); this.block(s.body); this.loops.pop();
                this.emitLineLabel(s.nextLineEntry);
                this.emit(`cb_line = ${s.nextLine}UL;`);
                this.emit(`*(${variable}) = cb_add(*(${variable}), ${step});`);
                this.emit(`if (${step} < 0 ? *(${variable}) < ${end} : *(${variable}) > ${end}) break;`);
                --this.indent; this.emit('}'); if (loop.used) this.emit(`${loop.label}: ;`); return;
            }
            case 'while':
            case 'repeat': {
                const loop = {kind: s.kind, label: this.label(`exit_${s.kind}`), used: false};
                this.emit('for (;;) {'); ++this.indent;
                if (s.kind === 'while') { this.emit(`cb_line = ${s.t.line}UL;`); this.emit(`if (!${this.expression(s.condition)}) break;`); }
                this.loops.push(loop); this.block(s.body); this.loops.pop();
                if (s.kind === 'repeat') { this.emitLineLabel(s.untilLineEntry); this.emit(`cb_line = ${s.untilLine}UL;`); this.emit(`if (${this.expression(s.condition)}) break;`); }
                else this.emitLineLabel(s.endwhileLineEntry);
                --this.indent; this.emit('}'); if (loop.used) this.emit(`${loop.label}: ;`); return;
            }
            case 'exit': {
                const loop = this.loops.findLast(item => item.kind === s.loop && (!s.variable || item.variable === s.variable.name));
                if (!loop) this.error(`EXIT ${s.loop.toUpperCase()} has no matching enclosing loop`, s, 'syntax');
                loop.used = true; this.emit(`goto ${loop.label};`); return;
            }
            case 'case': {
                const value = this.expression(s.value), matched = this.fresh('case_matched', 'int');
                this.emit(`${matched} = 0;`);
                for (const branch of s.branches) {
                    const hit = this.fresh('case_hit', 'int');
                    this.emit(`if (!${matched}) {`); ++this.indent; this.emit(`${hit} = 0;`);
                    // After a match the reference still evaluates the rest
                    // of the WHEN list (side effects and errors), unchecked.
                    branch.values.forEach((match, index) => {
                        if (index === 0) { this.emit(`${hit} = ${value} == ${this.expression(match)};`); return; }
                        const item = this.fresh('case_item');
                        this.emit(`${item} = ${this.expression(match)};`);
                        this.emit(`if (!${hit}) ${hit} = ${value} == ${item};`);
                    });
                    this.emit(`if (${hit}) {`); ++this.indent; this.emit(`${matched} = 1;`); this.block(branch.body);
                    --this.indent; this.emit('}'); --this.indent; this.emit('}');
                }
                if (s.otherwise.length) { this.emit(`if (!${matched}) {`); ++this.indent; this.block(s.otherwise); --this.indent; this.emit('}'); }
                this.emitLineLabel(s.endcaseLineEntry);
                return;
            }
            case 'vdu-bytes':
                for (const byte of s.bytes) this.emit(`cb_putchar(${byte});`);
                if (s.resetCol) this.emit('cb_column = 0;'); return;
            case 'end': this.emit('cb_exit(0); return;'); return;
            case 'quit': this.emit(`cb_exit((int)((cb_uint)${this.expression(s.value)} & 255u)); return;`); return;
            default: this.error(`statement ${s.kind} is outside the compact integer subset`, s);
        }
    }
    build() {
        if (this.parser.hasStructs) this.error('structures require the full C99 profile', this.main[0]);
        if (this.parser.definitions.length) this.error('user PROC/FN definitions require the full C99 profile', this.parser.definitions[0]);
        for (const node of this.main) this.discover(node);
        const staticBytes = this.variables.size * 4 + [...this.arrays.values()].reduce((sum, array) => sum + array.count * 4 + 1, 0);
        if (staticBytes > 32768) this.error('static variables and arrays exceed the 32768-byte portable address budget', this.main[0], 'target-capacity');
        this.block(this.main);
        if (this.hasGosub) {
            this.declarations.unshift('unsigned int cb_gs[32];', 'unsigned int cb_gd;');
            this.lines.unshift('    cb_gd = 0u;');
            this.emit('if (0) {'); ++this.indent;
            this.emit('cb_gret: ;');
            this.emit('if (!cb_gd) cb_fail("Not in a subroutine");');
            this.emit('switch (cb_gs[--cb_gd]) {'); ++this.indent;
            this.gosubReturns.forEach((label, index) => this.emit(`case ${index + 1}u: goto ${label};`));
            this.emit('default: cb_fail("Not in a subroutine");');
            --this.indent; this.emit('}'); --this.indent; this.emit('}');
        }
        const declarations = [...this.variables.values()].map(name => `static cb_int ${name};`);
        for (const array of this.arrays.values()) {
            declarations.push(`static cb_int ${array.name}[${array.count}];`, `static unsigned char ${array.name}_d;`);
        }
        return {c: `/* Generated by CrispBASIC's independent compact C89 compiler.\n * Profile: portable-integer, checked signed32; no heap, floating point or interpreter.\n * Source: ${this.prepared.filename.replace(/[\r\n*\/]/g, '_')}\n */\n` +
            prelude(this.target, this.prepared.lines.at(-1)?.line ?? 1) + compactPlatform(this.target) + runtime +
            (this.parser.hasCrispLibCRC8 ? '\n#include "bindings/basic/crc8-arguments.h"\n' : '') +
            (this.parser.hasCrispLibQ8 ? '\n#include "bindings/basic/q8-arguments.h"\n' : '') +
            (this.parser.hasCrispLibIni ? '\n#include "bindings/shared/ini-stage.h"\n' : '') +
            (this.parser.hasCrispLibBase64 ? '\n#include "bindings/shared/base64-stage.h"\n' : '') +
            (this.parser.hasCrispLibBase64Encode ? '\n#include "bindings/shared/base64_encode-stage.h"\n' : '') +
            (this.parser.hasCrispLibHexEncode ? '\n#include "bindings/shared/hex_encode-stage.h"\n' : '') +
            (this.parser.hasCrispLibJson ? '\n#include "bindings/shared/json-stage.h"\n' : '') +
            (this.parser.hasCrispLibHex ? '\n#include "bindings/basic/hex-arguments.h"\n' : '') +
            (this.parser.hasCrispLibPrng ? '\n#include "bindings/basic/prng-arguments.h"\n' : '') +
            (this.parser.hasCrispLibSort ? '\n#include "bindings/basic/sort-arguments.h"\n' : '') +
            (this.parser.hasCrispLibSearch ? '\n#include "bindings/basic/search-arguments.h"\n' : '') +
            (this.parser.hasCrispLibCalendar ? '\n#include "bindings/basic/calendar-arguments.h"\n' : '') +
            (this.parser.hasCrispLibCeildiv ? '\n#include "bindings/basic/ceildiv-arguments.h"\n' : '') +
            (this.parser.hasCrispLibGcd ? '\n#include "bindings/basic/gcd-arguments.h"\n' : '') +
            (this.parser.hasCrispLibIsqrt ? '\n#include "bindings/basic/isqrt-arguments.h"\n' : '') +
            (this.parser.hasCrispLibBcdDecode ? '\n#include "bindings/basic/bcd_decode-arguments.h"\n' : '') +
            (this.parser.hasCrispLibPopcount16 ? '\n#include "bindings/basic/popcount16-arguments.h"\n' : '') +
            (this.parser.hasCrispLibNamedCircuit ? '\n#include <crisp/circuit_api.h>\n' : '') +
            (this.parser.hasCrispLibCircuit ? '\n#include "bindings/basic/circuit-arguments.h"\n' : '') +
            (this.parser.hasCrispLibCRC16 ? '\n#include "bindings/basic/arguments.h"\n' : '') +
            '\n' + declarations.join('\n') + '\nstatic void cb_program(void) {\n' +
            this.declarations.map(declaration => `    ${declaration}`).join('\n') + '\n' + this.lines.join('\n') +
            '\n}\nint main(void) { cb_init(); cb_program(); cb_exit(0); return 0; }\n',
            sourceMap: this.prepared.sourceMap, diagnostics: [], metadata: {
                compiler: 'crispbasic-compact-c89', target: this.target, filename: this.prepared.filename,
                independentImplementation: true, interpreterEmbedded: false, numericProfile: 'portable-integer',
                variables: this.variables.size, arrays: this.arrays.size, procedures: 0, staticVariableBytes: staticBytes,
                arithmetic: 'checked-signed32', dynamicAllocation: false
            }};
    }
}

export function generateCompactC(options) { return new CompactGenerator(options).build(); }
