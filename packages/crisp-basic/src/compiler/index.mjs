// SPDX-License-Identifier: BSD-3-Clause
// Original BASIC-to-C compiler. This frontend does not use the BBCSDL parser,
// evaluator or tokenizer, or any third-party BASIC compiler implementation.
import {prepareSource, SourceError} from '../source.mjs';
import {compilerPlatform} from './platform.mjs';
import runtime from './runtime.mjs';
import {generateCompactC} from './compact.mjs';
import {isCompactTarget} from './compact-platforms.mjs';

export class CompileError extends SourceError {
    constructor(message, token, filename, code = 'unsupported-syntax') {
        super(message, {filename, line: token?.line ?? 1, column: token?.column ?? 1, code});
        this.name = 'CompileError';
        this.basicLine = token?.basicLine ?? this.line;
        this.diagnostics = [
            {
                severity: 'error',
                code,
                message,
                filename,
                line: this.line,
                column: this.column,
                basicLine: this.basicLine
            }
        ];
    }
}

const functions = new Set([
    'ABS',
    'ACS',
    'ASN',
    'ATN',
    'COS',
    'DEG',
    'EXP',
    'INT',
    'LN',
    'LOG',
    'RAD',
    'RND',
    'SGN',
    'SIN',
    'SQR',
    'TAN',
    'LEN',
    'ASC',
    'CHR$',
    'LEFT$',
    'RIGHT$',
    'MID$',
    'STRING$',
    'INSTR',
    'STR$',
    'VAL'
]);
const fileIOKeywords = new Set(['OPENIN', 'OPENOUT', 'OPENUP', 'BGET', 'BPUT', 'CLOSE', 'EOF', 'EXT', 'PTR']);
const fileIODiagnostic = 'file I/O is outside the compiled subset; use the interpreter or bundle';
const forbidden = new Map([
    ['EVAL', 'EVAL requires run-time parsing'],
    ['SYS', 'OS calls are not portable'],
    ['OSCLI', 'OS calls are not portable'],
    ['CALL', 'native calls are not portable'],
    ['USR', 'native calls are not portable'],
    ['DIMDIM', 'dynamic variables are unsupported'],
    ['HIMEM', 'direct interpreter memory access is unsupported'],
    ['LOMEM', 'direct interpreter memory access is unsupported'],
    ['PAGE', 'direct interpreter memory access is unsupported'],
    ['TOP', 'direct interpreter memory access is unsupported'],
    ['LIBRARY', 'dynamic library loading is unsupported'],
    ['INSTALL', 'dynamic library loading is unsupported'],
    ['CHAIN', 'dynamic program loading is unsupported'],
    ['RUN', 'dynamic program loading is unsupported']
]);
// Reserved words must remain tokens even when their feature is outside the
// compiled subset. Otherwise e.g. CLS=1 silently becomes a variable assignment.
// Vocabulary and delimiter behavior follow the pinned BBCSDL language surface;
// recognition below is independent of its tokenizer and token representation.
const unsupportedKeywords = [
    'ADVAL', 'COLOUR', 'COLOR', 'CLEAR',
    'ENVELOPE', 'ERL', 'ERR',
    'MOUSE', 'PRIVATE', 'POINT', 'POS',
    'REPORT', 'SPC', 'SOUND', 'TAB', 'TINT',
    'TRACE', 'VPOS', 'WAIT'
];
const delimitedKeywords = new Set([
    'BGET', 'BPUT', 'BY', 'CLEAR', 'CLOSE', 'CLG', 'CLS', 'COUNT', 'ENDPROC',
    'ENDWHILE', 'ENDCASE', 'ENDIF', 'END', 'ERL', 'EOF', 'ERR', 'EXIT', 'EXT',
    'FALSE', 'HIMEM', 'LOMEM', 'OFF', 'OF', 'PAGE', 'PTR', 'PI', 'POS',
    'QUIT', 'RETURN', 'REPORT', 'RUN', 'RND', 'STOP', 'TIME', 'TRUE', 'VPOS', 'WAIT'
]);
const parenthesizedKeywords = new Set(['INSTR', 'LEFT$', 'MID$', 'POINT', 'RIGHT$', 'STRING$', 'TAB']);
const keywords = [
    ...new Set([
        ...functions,
        ...fileIOKeywords,
        ...forbidden.keys(),
        ...unsupportedKeywords,
        'BY',
        'CIRCLE',
        'ELLIPSE',
        'FILL',
        'ORIGIN',
        'RECTANGLE',
        'SWAP',
        'PRINT',
        'INPUT',
        'LINE',
        'DIM',
        'SUM',
        'LOCAL',
        'DEF',
        'ENDPROC',
        'PROC',
        'FN',
        'FOR',
        'TO',
        'STEP',
        'NEXT',
        'WHILE',
        'ENDWHILE',
        'REPEAT',
        'UNTIL',
        'IF',
        'THEN',
        'ELSE',
        'ENDIF',
        'CASE',
        'OF',
        'WHEN',
        'OTHERWISE',
        'ENDCASE',
        'END',
        'STOP',
        'QUIT',
        'LET',
        'REM',
        'TIME',
        'TRUE',
        'FALSE',
        'PI',
        'AND',
        'OR',
        'EOR',
        'NOT',
        'DIV',
        'MOD',
        'EXIT',
        'ERROR',
        'DATA',
        'READ',
        'RESTORE',
        'GOTO',
        'GOSUB',
        'RETURN',
        'ON',
        'VDU',
        'RND',
        'GET',
        'GET$',
        'INKEY',
        'INKEY$',
        'BGET',
        'BPUT',
        'CLG',
        'CLOSE',
        'CLS',
        'COUNT',
        'COLOR',
        'COLOUR',
        'DRAW',
        'EOF',
        'EXT',
        'GCOL',
        'MODE',
        'MOVE',
        'OFF',
        'PLOT',
        'PTR',
        'WIDTH'
    ])
].sort((a, b) => b.length - a.length);

function tokenize(prepared, {dataExpression = false} = {}) {
    const result = [];
    let pendingContinuation = null;
    for (let recordIndex = 0; recordIndex < prepared.lines.length; recordIndex++) {
        const record = prepared.lines[recordIndex];
        const {text, line, basicLine} = record;
        let i = 0;
        const add = (kind, value, column) => result.push({kind, value, line, basicLine, column: column + 1});
        const continued = pendingContinuation !== null;
        if (continued) {
            const prefix = /^[ \t]*\\/.exec(text);
            if (!prefix)
                throw new CompileError('a continued line must begin with a matching backslash',
                    pendingContinuation, prepared.filename, 'unsupported-continuation');
            i = prefix[0].length;
            pendingContinuation = null;
        }
        while (i < text.length) {
            if (/\s/.test(text[i])) {
                i++;
                continue;
            }
            const start = i,
                ch = text[i];
            if (ch === '\\' && !dataExpression) {
                const t = {line, basicLine, column: start + 1};
                if (!text.slice(0, start).trim() && !continued)
                    throw new CompileError('a leading backslash requires a preceding paired continuation',
                        t, prepared.filename, 'unsupported-continuation');
                if (start + 1 !== text.length)
                    throw new CompileError('a continuation backslash must be the final character; trailing text and spaces have control-flow-dependent behavior',
                        t, prepared.filename, 'unsupported-continuation');
                if (!/^[ \t]*\\/.test(prepared.lines[recordIndex + 1]?.text ?? ''))
                    throw new CompileError('a continued line must begin with a matching backslash',
                        t, prepared.filename, 'unsupported-continuation');
                add('continuation', '\\', start);
                pendingContinuation = t;
                break;
            }
            if (ch === '"') {
                let value = '';
                i++;
                for (;;) {
                    if (i === text.length) {
                        if (dataExpression) {
                            add('invalid', 'unterminated string', start);
                            value = null;
                            break;
                        }
                        throw new CompileError(
                            'unterminated string',
                            {line, basicLine, column: start + 1},
                            prepared.filename,
                            'syntax'
                        );
                    }
                    if (text[i] === '"') {
                        if (text[i + 1] === '"') {
                            value += '"';
                            i += 2;
                            continue;
                        }
                        i++;
                        break;
                    }
                    value += text[i++];
                }
                if (value !== null) add('string', value, start);
                continue;
            }
            const number = /^(?:\d+(?:\.\d*)?|\.\d+)(?:E[+-]?\d+)?/.exec(text.slice(i));
            if (number) {
                i += number[0].length;
                add('number', number[0], start);
                if (!dataExpression && text[i] === 'E') result.at(-1).incompleteExponent = true;
                continue;
            }
            if (ch === '&' || (ch === '%' && /[01]/.test(text[i + 1] ?? ''))) {
                const m = (ch === '&' ? /^&[\da-fA-F]+/ : /^%[01]+/).exec(text.slice(i));
                if (!m)
                    throw new CompileError(
                        'invalid numeric literal',
                        {line, basicLine, column: start + 1},
                        prepared.filename,
                        'syntax'
                    );
                const value = BigInt((ch === '&' ? '0x' : '0b') + m[0].slice(1));
                if (value > 0xffffffffffffffffn)
                    throw new CompileError(
                        'numeric literal exceeds 64 bits',
                        {line, basicLine, column: start + 1},
                        prepared.filename,
                        'numeric-range'
                    );
                add('number', BigInt.asIntN(value <= 0xffffffffn ? 32 : 64, value).toString(), start);
                i += m[0].length;
                continue;
            }
            if (ch === '@' && text[i + 1] === '%') {
                add('name', '@%', start);
                i += 2;
                continue;
            }
            if (/[A-Za-z_`]/.test(ch)) {
                const fn = !dataExpression && /^(PROC|FN)([A-Za-z_0-9`]+(?:\$|%%|%|#|&)?)/.exec(text.slice(i));
                if (fn) {
                    add('name', fn[0], start);
                    i += fn[0].length;
                    continue;
                }
                const kw = !dataExpression && keywords.find((word) => {
                    if (!text.startsWith(word, i)) return false;
                    const next = text[i + word.length] ?? '';
                    if (parenthesizedKeywords.has(word)) return next === '(';
                    return !delimitedKeywords.has(word) || !/[A-Za-z_0-9@`]/.test(next);
                });
                if (kw) {
                    if (kw === 'REM') {
                        if (continued)
                            throw new CompileError('REM on a continued line has physical-line semantics outside the compiled continuation subset',
                                {line, basicLine, column: start + 1}, prepared.filename, 'unsupported-continuation');
                        i = text.length;
                        break;
                    }
                    add('keyword', kw, start);
                    i += kw.length;
                    if (kw === 'DATA') {
                        let quoted = false;
                        for (let j = i; j < text.length; j++) {
                            const dataCh = text[j];
                            if (dataCh === '"') quoted = !quoted;
                            if (!quoted && (dataCh === '\t' || dataCh.charCodeAt(0) >= 128))
                                throw new CompileError('unquoted DATA requires ASCII text without tabs; quote string data',
                                    {line, basicLine, column: j + 1}, prepared.filename);
                        }
                        add('data', text.slice(i), i);
                        i = text.length;
                        break;
                    }
                    continue;
                }
                const name = /^[A-Za-z_`][A-Za-z_0-9`]*(?:\$|%%|%|#|&)?/.exec(text.slice(i))[0];
                add('name', name, start);
                i += name.length;
                continue;
            }
            const op = /^(?:>>>|>>|<<|<=|=<|>=|=>|<>|><|==|\+=|-=|\*=|\/=|\^=|[+\-*/^=<>(),:;~'!?\[\]$|@#])/.exec(
                text.slice(i)
            );
            if (!op && dataExpression) {
                add('invalid', ch, start);
                i++;
                continue;
            }
            if (!op)
                throw new CompileError(
                    `unsupported source character ${JSON.stringify(ch)}`,
                    {line, basicLine, column: start + 1},
                    prepared.filename
                );
            add('operator', op[0], start);
            i += op[0].length;
        }
        if (!pendingContinuation) add('eol', '\n', text.length);
    }
    result.push({
        kind: 'eof',
        value: '<eof>',
        line: prepared.lines.at(-1)?.line ?? 1,
        basicLine: prepared.lines.at(-1)?.basicLine ?? 1,
        column: 1
    });
    if (dataExpression) return result;
    // Keep each token's original physical position. Only conventional paired
    // continuations are joined, and never the structural forms whose skipped
    // branches BBC BASIC scans by physical record rather than with nxt().
    const tokens = [], group = [];
    const controls = new Set(['IF', 'THEN', 'ELSE', 'ENDIF', 'CASE', 'OF', 'WHEN',
        'OTHERWISE', 'ENDCASE', 'FOR', 'TO', 'STEP', 'NEXT', 'WHILE', 'ENDWHILE',
        'REPEAT', 'UNTIL', 'EXIT', 'DEF', 'ENDPROC', 'RETURN', 'END', 'QUIT',
        'ERROR', 'LOCAL', 'DATA', 'READ', 'RESTORE', 'DIM', 'INPUT', 'ON', 'GOTO', 'GOSUB']);
    const flush = () => {
        const marker = group.find(t => t.kind === 'continuation');
        if (marker) {
            const exponent = group.find(t => t.incompleteExponent);
            if (exponent)
                throw new CompileError('a decimal exponent must be complete before a continuation boundary',
                    exponent, prepared.filename, 'unsupported-continuation');
            const control = group.find((t, index) => {
                if (t.kind !== 'keyword' || !controls.has(t.value)) return false;
                if (t.value !== 'DIM') return true;
                // DIM at a statement boundary retains the declaration
                // restriction; its array metadata expression uses nxt().
                const previous = group.slice(0, index).findLast(t => t.kind !== 'continuation');
                return !previous || (previous.kind === 'operator' && previous.value === ':');
            });
            if (control)
                throw new CompileError(`${control.value} on a continued logical line is outside the compiled continuation subset`,
                    marker, prepared.filename, 'unsupported-continuation');
            for (let index = 0; index < group.length; index++) {
                const t = group[index];
                t.continued = true;
                if (t.kind !== 'continuation') continue;
                const before = group.slice(0, index).findLast(t => t.kind !== 'continuation');
                const after = group.slice(index + 1).find(t => t.kind !== 'continuation');
                if (before?.kind === 'keyword' && before.value === 'LET')
                    throw new CompileError('LET and its assignment target must begin on the same physical line',
                        t, prepared.filename, 'unsupported-continuation');
                if (before?.kind === 'name' && after?.kind === 'operator' && after.value === '(')
                    throw new CompileError('a name and its opening parenthesis must be on the same physical line',
                        t, prepared.filename, 'unsupported-continuation');
                if ((before?.kind === 'operator' || (before?.kind === 'keyword' && ['AND', 'DIV', 'EOR', 'MOD', 'OR'].includes(before.value))) &&
                    after?.kind === 'operator' &&
                    /^(?:>>>|>>|<<|<=|=<|>=|=>|<>|><|==|\+=|-=|\*=|\/=|\^=|AND=|DIV=|EOR=|MOD=|OR=)$/.test(before.value + after.value))
                    throw new CompileError('the parts of a compound operator must be on the same physical line',
                        t, prepared.filename, 'unsupported-continuation');
                if (after) after.continuedBefore = true;
            }
        }
        for (const t of group) if (t.kind !== 'continuation') tokens.push(t);
        group.length = 0;
    };
    for (const t of result) {
        group.push(t);
        if (t.kind === 'eol' || t.kind === 'eof') flush();
    }
    return tokens;
}

const NUMBER_RESULT = 1, STRING_RESULT = 2;
const pinFns = {FNdigitalRead: [1, 'cb_pin_read'], FNmillis: [0, 'cb_millis']};

// Possible types of a successfully returned value. Zero is the recursive
// bottom (no result established), not a guess that an FN returns a number.
function expressionTypes(node, functionTypes = null) {
    if (node.kind === 'string') return STRING_RESULT;
    if (['number', 'constant'].includes(node.kind)) return NUMBER_RESULT;
    if (node.kind === 'array-query') return NUMBER_RESULT;
    if (node.kind === 'array-reduce')
        return node.name === 'SUM' && node.variable.name.endsWith('$') ? STRING_RESULT : NUMBER_RESULT;
    if (['builtin', 'variable', 'graphics-value'].includes(node.kind))
        return node.name.endsWith('$') ? STRING_RESULT : NUMBER_RESULT;
    if (node.kind === 'call') {
        if (functionTypes?.has(node.name)) return functionTypes.get(node.name);
        if (Object.hasOwn(pinFns, node.name)) return NUMBER_RESULT;
        // The discovery parse leaves calls unknown. In the final parse an
        // undefined FN retains the generator's existing undefined diagnostic.
        return functionTypes ? 0 : NUMBER_RESULT | STRING_RESULT;
    }
    if (node.kind === 'unary') return expressionTypes(node.value, functionTypes) & NUMBER_RESULT;
    if (node.kind === 'binary') {
        const compatible = expressionTypes(node.left, functionTypes) & expressionTypes(node.right, functionTypes);
        if (node.op === '+') return compatible;
        if (['=', '<>', '<', '>', '<=', '>='].includes(node.op)) return compatible ? NUMBER_RESULT : 0;
        return compatible & NUMBER_RESULT;
    }
    return 0;
}

function inferFunctionTypes(definitions) {
    const returns = new Map();
    const collect = (node, values) => {
        if (!node || typeof node !== 'object') return;
        if (node.kind === 'return') { if (node.value) values.push(node.value); return; }
        for (const [key, value] of Object.entries(node)) if (key !== 't') collect(value, values);
    };
    for (const def of definitions.filter(def => def.name.startsWith('FN'))) {
        const values = [];
        collect(def.body, values);
        returns.set(def.name, values);
    }
    const types = new Map([...returns.keys()].map(name => [name, 0]));
    let changed;
    do {
        changed = false;
        for (const [name, values] of returns) {
            const next = values.reduce((result, value) => result | expressionTypes(value, types), 0);
            if (next !== types.get(name)) { types.set(name, next); changed = true; }
        }
    } while (changed);
    return types;
}

function isStringExpr(node, functionTypes) {
    return expressionTypes(node, functionTypes) === STRING_RESULT;
}

const relops = {
    '=': '=',
    '==': '=',
    '<>': '<>',
    '><': '<>',
    '<': '<',
    '>': '>',
    '<=': '<=',
    '=<': '<=',
    '>=': '>=',
    '=>': '>=',
    '<<': '<<',
    '>>': '>>',
    '>>>': '>>>'
};

class Parser {
    constructor(prepared, {dataExpression = false, functionTypes = null} = {}) {
        this.tokens = tokenize(prepared, {dataExpression});
        this.hasContinuations = this.tokens.some(t => t.continued);
        this.dataExpression = dataExpression;
        this.functionTypes = functionTypes;
        this.prepared = prepared;
        this.i = 0;
        this.filename = prepared.filename;
        this.definitions = [];
        this.dataEntries = [];
        this.numericDataRead = false;
        this.localizedArrays = new Set();
        this.parameterArrays = new Set();
        this.hasReturnParameters = false;
        this.graphicsToken = null;
        this.context = null;
        this.statementLevel = 0;
        this.inInlineIf = false;
        this.inInlineElse = false;
        this.blockIfDepth = 0;
    }
    get token() {
        return this.tokens[this.i];
    }
    is(value) {
        return !['string', 'number', 'name', 'data'].includes(this.token.kind) && this.token.value === value;
    }
    take(value) {
        if (this.is(value)) return this.tokens[this.i++];
        return null;
    }
    error(message, token = this.token, code = 'unsupported-syntax') {
        throw new CompileError(message, token, this.filename, code);
    }
    expect(value) {
        const t = this.take(value);
        if (!t) this.error(`expected ${value}, found ${this.token.value}`, this.token, 'syntax');
        return t;
    }
    endStatement() {
        return this.token.kind === 'eof' || this.token.kind === 'eol' || this.is(':') || this.is('ELSE');
    }
    separators() {
        while (this.take(':') || this.take('\n')) {}
    }
    list(end, parse) {
        const out = [];
        if (!this.is(end)) {
            do {
                out.push(parse());
            } while (this.take(','));
        }
        this.expect(end);
        return out;
    }
    wholeArrayOperand() {
        const t = this.token;
        if (t.kind !== 'name' || /^(PROC|FN)/.test(t.value))
            this.error('array queries and reductions require a static whole-array operand', t, 'unsupported-array-query');
        this.i++;
        const open = this.token;
        if (!this.take('(') || open.line !== t.line || open.column !== t.column + t.value.length)
            this.error('array queries and reductions require adjacent name()', t, 'unsupported-array-query');
        if (!this.is(')'))
            this.error('array queries and reductions require empty array parentheses', this.token, 'unsupported-array-query');
        const close = this.expect(')');
        return {kind: 'variable', name: t.value, indices: [], endLine: close.line, close, t};
    }
    arrayDimension(t) {
        // DIM's parentheses enclose the complete metadata query, including
        // its optional axis. They are not ordinary expression parentheses.
        if (this.take('(')) {
            const query = this.arrayDimension(t);
            query.endLine = this.expect(')').line;
            return query;
        }
        const variable = this.wholeArrayOperand();
        let axis = null;
        // The reference checks the raw character immediately following ().
        // A separated comma instead belongs to the containing PRINT/list.
        if (this.is(',') && this.token.line === variable.close.line &&
            this.token.column === variable.close.column + 1) {
            this.i++;
            axis = this.expression();
        }
        return {kind: 'array-query', variable, axis, endLine: this.tokens[this.i - 1].line, t};
    }
    arrayReductionOperand() {
        if (this.take('(')) {
            const variable = this.arrayReductionOperand();
            this.expect(')');
            return variable;
        }
        return this.wholeArrayOperand();
    }
    callArgument() {
        const t = this.token, open = this.tokens[this.i + 1], close = this.tokens[this.i + 2];
        if (t.kind === 'name' && !/^(PROC|FN)/.test(t.value) &&
            open?.kind === 'operator' && open.value === '(' && close?.kind === 'operator' && close.value === ')') {
            if (open.line !== t.line || open.column !== t.column + t.value.length)
                this.error('array arguments require adjacent name()', t, 'unsupported-array-argument');
            this.i += 3;
            return {kind: 'array-ref', name: t.value, indices: [], endLine: close.line, t};
        }
        const argument = this.expression();
        // RETURN actuals are writable names (possibly subscripted), not
        // arbitrary expressions that happen to reduce to a variable node.
        return {...argument, callLvalue: argument.kind === 'variable' && argument.t === t,
            callEndLine: this.tokens[this.i - 1].line};
    }
    graphics(t) {
        this.graphicsToken ??= t;
    }
    primary(arrayInitializer = false) {
        const t = this.token;
        if (t.kind === 'keyword' && fileIOKeywords.has(t.value))
            this.error(fileIODiagnostic, t, 'unsupported-file-io');
        if (t.kind === 'keyword' && forbidden.has(t.value))
            this.error(forbidden.get(t.value), t, 'forbidden-feature');
        if (t.kind === 'operator' && ['!', '?', '$', '|', '[', ']', '@'].includes(t.value))
            this.error(
                'indirection, assembler and dynamic variables are not supported by the compiler',
                t,
                'forbidden-feature'
            );
        if (this.take('+') || this.take('-') || this.take('NOT'))
            return {kind: 'unary', op: t.value, value: this.primary(arrayInitializer), t};
        if (this.take('(')) {
            const inner = this.expression();
            this.expect(')');
            return inner;
        }
        if (t.kind === 'number' || t.kind === 'string') {
            this.i++;
            return {kind: t.kind, value: t.value, t};
        }
        if (t.kind === 'keyword' && ['TRUE', 'FALSE', 'PI', 'TIME', 'COUNT'].includes(t.value)) {
            this.i++;
            return {kind: 'constant', value: t.value, t};
        }
        if (this.take('WIDTH')) {
            if (this.is('(')) this.error('WIDTH(string$) requires graphics and is outside the compiled subset', t);
            return {kind: 'constant', value: 'WIDTH', t};
        }
        if (this.take('POINT') || this.take('TINT')) {
            this.graphics(t);
            this.expect('(');
            const x = this.expression();
            this.expect(',');
            const y = this.expression();
            const end = this.expect(')');
            return {kind: 'graphics-value', name: t.value, operation: t.value === 'POINT' ? 1 : 2,
                args: [x, y], endLine: end.line, t};
        }
        if (this.take('GET') || this.take('GET$')) {
            this.graphics(t);
            if (this.is('(') || this.is('#'))
                this.error('compiled GET and GET$ support keyboard input only; screen and file forms are outside this interface', t,
                    'unsupported-graphics-form');
            return {kind: 'graphics-value', name: t.value, operation: 4, args: [], endLine: t.line, t};
        }
        if (this.take('INKEY') || this.take('INKEY$')) {
            this.graphics(t);
            const argument = this.primary();
            return {kind: 'graphics-value', name: t.value, operation: 3, args: [argument],
                endLine: this.tokens[this.i - 1].line, t};
        }
        if (this.take('DIM')) return this.arrayDimension(t);
        if (this.take('SUM')) {
            const name = this.take('LEN') ? 'SUMLEN' : 'SUM';
            const variable = this.arrayReductionOperand();
            return {kind: 'array-reduce', name, variable, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'keyword' && functions.has(t.value)) {
            this.i++;
            let args = [];
            let hex = false;
            if (t.value === 'STR$') hex = !!this.take('~');
            if (this.take('(')) args = this.list(')', () => this.expression());
            else if (t.value !== 'RND') args = [this.primary()];
            return {kind: 'builtin', name: t.value, args, hex, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name') {
            this.i++;
            if (!this.dataExpression && t.value.startsWith('PROC')) this.error('a PROC call is not an expression', t, 'syntax');
            if (arrayInitializer && t.value.startsWith('FN'))
                this.error('the first array initializer requires parentheses around a user function call', t, 'unsupported-array-initializer');
            const hasArgs = !!this.take('('),
                args = hasArgs ? this.list(')', () => !this.dataExpression && t.value.startsWith('FN')
                    ? this.callArgument() : this.expression()) : [];
            if (!this.dataExpression && t.value.startsWith('FN'))
                return {kind: 'call', name: t.value, args, endLine: this.tokens[this.i - 1].line, t};
            return {kind: 'variable', name: t.value, indices: hasArgs ? args : null, t};
        }
        this.error(`unsupported expression ${t.value}`, t);
    }
    checkExpressionBoundary(left) {
        if (this.functionTypes && expressionTypes(left, this.functionTypes) === (NUMBER_RESULT | STRING_RESULT))
            this.error('FN result may be a number or string here; use an explicitly typed variable or the interpreter',
                this.token, 'ambiguous-function-boundary');
    }
    expr5() {
        let left = this.primary();
        // BBC BASIC advances across a continuation when looking for ^, after
        // the primary has evaluated. A failing primary keeps its old line;
        // a later DIV or assignment conversion sees the advanced cursor.
        if (this.token.continuedBefore) left = {...left, afterLine: this.token.line};
        if (isStringExpr(left, this.functionTypes)) return left;
        while (this.is('^')) {
            this.checkExpressionBoundary(left);
            const t = this.tokens[this.i++];
            left = {kind: 'binary', op: '^', left, right: this.primary(), t};
            if (this.token.continuedBefore) left = {...left, afterLine: this.token.line};
        }
        return left;
    }
    expr4() {
        let left = this.expr5();
        if (isStringExpr(left, this.functionTypes)) return left;
        while (this.is('*') || this.is('/') || this.is('MOD') || this.is('DIV')) {
            this.checkExpressionBoundary(left);
            const t = this.tokens[this.i++];
            left = {kind: 'binary', op: t.value, left, right: this.expr5(), t};
        }
        return left;
    }
    expr3() {
        let left = this.expr4();
        while (this.is('+') || this.is('-')) {
            if (this.is('-')) {
                if (isStringExpr(left, this.functionTypes)) break;
                this.checkExpressionBoundary(left);
            }
            const t = this.tokens[this.i++];
            left = {kind: 'binary', op: t.value, left, right: this.expr4(), t};
        }
        return left;
    }
    expr2() {
        const left = this.expr3();
        if (this.token.kind === 'operator' && Object.hasOwn(relops, this.token.value)) {
            const t = this.tokens[this.i++],
                op = relops[t.value],
                strLeft = isStringExpr(left, this.functionTypes),
                right = this.expr3();
            if (strLeft && ['<<', '>>', '>>>'].includes(op) && isStringExpr(right, this.functionTypes))
                this.error('shift operators do not apply to strings', t, 'syntax');
            return {kind: 'binary', op, left, right, t};
        }
        return left;
    }
    expr1() {
        let left = this.expr2();
        if (isStringExpr(left, this.functionTypes)) return left;
        while (this.is('AND')) {
            this.checkExpressionBoundary(left);
            const t = this.tokens[this.i++];
            left = {kind: 'binary', op: 'AND', left, right: this.expr2(), t};
        }
        return left;
    }
    expression() {
        let left = this.expr1();
        if (isStringExpr(left, this.functionTypes)) return left;
        while (this.is('OR') || this.is('EOR')) {
            this.checkExpressionBoundary(left);
            const t = this.tokens[this.i++];
            left = {kind: 'binary', op: t.value, left, right: this.expr1(), t};
        }
        return left;
    }
    variable(allowTime = false, localArray = false) {
        const t = this.token;
        if (allowTime && this.take('TIME')) return {kind: 'time', t};
        if (t.kind !== 'name' || /^(PROC|FN)/.test(t.value)) this.error('expected a static variable name', t);
        this.i++;
        let indices = null;
        if (this.take('(')) indices = this.list(')', () => this.expression());
        if (indices?.length === 0 && !localArray)
            this.error('whole-array and dynamic-variable operations are unsupported', t, 'forbidden-feature');
        return {kind: 'variable', name: t.value, indices, t};
    }
    sequence(stops = []) {
        const out = [];
        this.separators();
        while (this.token.kind !== 'eof' && !stops.includes(this.token.value) && !this.pendingNext?.length) {
            const statement = this.statement();
            out.push(statement);
            if (statement.kind !== 'noop' && !this.endStatement() && !stops.includes(this.token.value))
                this.error(`unexpected ${this.token.value} after statement`, this.token, 'syntax');
            if (this.pendingNext?.length) break;
            this.separators();
        }
        return out;
    }
    inlineClause(inElse = false) {
        const out = [],
            prevInline = this.inInlineIf,
            prevElse = this.inInlineElse;
        this.inInlineIf = true;
        this.inInlineElse = inElse;
        try {
            while (this.token.kind !== 'eol' && this.token.kind !== 'eof' && !this.is('ELSE')) {
                if (this.take(':')) continue;
                const stmt = this.statement();
                out.push(stmt);
                if (stmt.kind === 'inline-if-guard') continue;
                if (!this.take(':')) {
                    if (stmt.kind !== 'noop' && !this.endStatement())
                        this.error(`unexpected ${this.token.value} after statement`, this.token, 'syntax');
                    break;
                }
            }
        } finally {
            this.inInlineIf = prevInline;
            this.inInlineElse = prevElse;
        }
        return out;
    }
    definition(t) {
        if (this.context) this.error('nested definitions are unsupported', t);
        const name = this.token;
        if (name.kind !== 'name' || !/^(PROC|FN)/.test(name.value))
            this.error('DEF requires a PROC or FN name', name, 'syntax');
        this.i++;
        const params = this.take('(') ? this.list(')', () => {
            const returnToken = this.take('RETURN');
            const start = this.i;
            const parameter = this.variable(false, true);
            if (returnToken) {
                parameter.returnParameter = true;
                this.hasReturnParameters = true;
                if (parameter.indices !== null)
                    this.error('RETURN array parameters are outside the compiled subset', returnToken,
                        'unsupported-return-array-parameter');
            }
            if (parameter.indices?.length)
                this.error('array parameters require empty ()', parameter.t, 'unsupported-array-parameter');
            if (parameter.indices !== null) {
                const open = this.tokens[start + 1];
                if (open.line !== parameter.t.line || open.column !== parameter.t.column + parameter.name.length)
                    this.error('array parameters require adjacent name()', parameter.t, 'unsupported-array-parameter');
                parameter.array = true;
                this.parameterArrays.add(parameter.name);
            }
            return parameter;
        }) : [];
        if (new Set(params.map((p) => p.name + (p.array ? '()' : ''))).size !== params.length)
            this.error('duplicate parameter', name, 'syntax');
        const def = {kind: 'definition', name: name.value, params, body: [], t};
        this.context = def;
        if (this.take('=')) {
            if (name.value.startsWith('PROC')) this.error('a PROC cannot return a value', name, 'type');
            def.body = [{kind: 'return', value: this.expression(), t}];
        } else {
            this.separators();
            def.body = this.sequence(name.value.startsWith('PROC') ? ['ENDPROC'] : ['DEF']);
            if (name.value.startsWith('PROC')) def.endLine = this.expect('ENDPROC').line;
        }
        this.context = null;
        if (this.definitions.some((d) => d.name === def.name))
            this.error(`duplicate definition ${def.name}`, t, 'syntax');
        this.definitions.push(def);
        return {kind: 'noop', t};
    }
    statement() {
        this.statementLevel++;
        try {
            return this.parseStatement();
        } finally {
            this.statementLevel--;
        }
    }
    parseStatement() {
        const t = this.token;
        if (t.continued && !(t.kind === 'name' || (t.kind === 'keyword' && ['PRINT', 'LET', 'TIME'].includes(t.value))))
            this.error('continued statements are limited to assignments, PRINT and PROC calls', t, 'unsupported-continuation');
        if (t.kind === 'keyword' && fileIOKeywords.has(t.value))
            this.error(fileIODiagnostic, t, 'unsupported-file-io');
        if (forbidden.has(t.value)) this.error(forbidden.get(t.value), t, 'forbidden-feature');
        if (['[', ']', '!', '?', '$', '|', '*', '@'].includes(t.value))
            this.error(
                'assembler, indirection, dynamic variables and OS commands are forbidden',
                t,
                'forbidden-feature'
            );
        if (this.take('DEF')) {
            if (!this.context && !this.mainTerminated)
                this.error(
                    'DEF may only follow an unconditional top-level END or QUIT; execution into a definition is unsupported',
                    t,
                    'definition-fallthrough'
                );
            return this.definition(t);
        }
        if (this.take('PRINT')) {
            if (this.take('#')) this.error(fileIODiagnostic, t, 'unsupported-file-io');
            const items = [];
            while (!this.endStatement()) {
                if (this.take(';')) items.push({kind: 'semicolon'});
                else if (this.take(',')) items.push({kind: 'comma'});
                else if (this.take("'")) items.push({kind: 'newline'});
                else if (this.take('~')) items.push({kind: 'hex'});
                else items.push({kind: 'value', value: this.expression()});
            }
            return {kind: 'print', items, t};
        }
        if (this.take('DATA')) {
            const raw = this.tokens[this.i++];
            if (raw.kind !== 'data') this.error('missing DATA source', t, 'syntax');
            // BBCSDL searches DATA only at the start of a BASIC line. DATA
            // encountered elsewhere still skips the rest of its source line.
            const line = this.prepared.lines.find(record => record.line === t.line);
            if (!line.text.slice(0, t.column - 1).trim()) this.dataEntries.push({...raw, t});
            return {kind: 'noop', t};
        }
        if (this.take('READ')) {
            const variables = [];
            do {
                variables.push(this.variable());
            } while (this.take(','));
            if (variables.some(variable => !variable.name.endsWith('$'))) this.numericDataRead = true;
            return {kind: 'read', variables, t};
        }
        if (this.take('RESTORE')) {
            if (this.is('+'))
                this.error('relative RESTORE is outside the compiled subset; use an absolute line expression', this.token);
            const first = this.token;
            const source = this.prepared.lines.find(record => record.line === first.line)?.text.slice(first.column - 1) ?? '';
            if (/^-?\d+(?:\.\d*|E[+-]?\d+)/.test(source))
                this.error('fractional or exponent RESTORE literals require parentheses', first);
            if ((first.kind === 'number' && /^0+$/.test(first.value) && /^0/.test(source)) ||
                (this.is('-') && /^-0/.test(source) && this.tokens[this.i + 1]?.kind === 'number' && /^0+$/.test(this.tokens[this.i + 1].value))) {
                this.i += this.is('-') ? 2 : 1;
                if (!this.endStatement())
                    this.error('RESTORE expressions beginning with literal zero require parentheses', first);
                return {kind: 'restore', line: null, t};
            }
            const line = this.endStatement() ? null : this.expression();
            return {kind: 'restore', line, t};
        }
        if (this.take('WAIT')) {
            this.graphics(t);
            const argument = this.endStatement() ? {kind: 'number', value: '-1', t} : this.expression();
            return {kind: 'graphics-command', operation: 6, args: [argument], t};
        }
        if (this.take('SOUND') || this.take('ENVELOPE')) {
            this.graphics(t);
            if (t.value === 'SOUND' && this.take('OFF'))
                return {kind: 'graphics-command', operation: 9, args: [], t};
            const count = t.value === 'SOUND' ? 4 : 14, args = [];
            for (let i = 0; i < count; ++i) {
                if (i) this.expect(',');
                args.push(this.expression());
            }
            return {kind: 'graphics-command', operation: t.value === 'SOUND' ? 7 : 8, args, t};
        }
        if (this.take('MOUSE')) {
            this.graphics(t);
            if (this.take('ON')) {
                const argument = this.endStatement() ? {kind: 'number', value: '0', t} : this.expression();
                return {kind: 'graphics-command', operation: 10, args: [argument], t};
            }
            if (this.take('OFF')) return {kind: 'graphics-command', operation: 11, args: [], t};
            if (this.take('TO')) {
                const x = this.expression();
                this.expect(',');
                const y = this.expression();
                return {kind: 'graphics-command', operation: 12, args: [x, y], t};
            }
            const variables = [];
            for (let i = 0; i < 3; ++i) {
                if (i) this.expect(',');
                const variable = this.variable();
                if (variable.name.endsWith('$'))
                    this.error('MOUSE destinations must be numeric variables or array elements', variable.t, 'type');
                variables.push(variable);
            }
            return {kind: 'graphics-mouse', variables, t};
        }
        if (this.take('CLS')) return {kind: 'vdu-bytes', bytes: [12], resetCol: true, t};
        if (this.take('CLG')) return {kind: 'vdu-bytes', bytes: [16], t};
        if (this.take('OFF')) return {kind: 'vdu-bytes', bytes: [23, 1, 0, 0, 0, 0, 0, 0, 0, 0], t};
        if (this.take('MODE')) return {kind: 'vdu-mode', mode: this.expression(), t};
        if (this.take('WIDTH')) return {kind: 'vdu-width', width: this.expression(), t};
        if (this.take('COLOUR') || this.take('COLOR')) {
            const args = [this.expression()];
            while (this.take(',')) args.push(this.expression());
            if (![1, 2, 4].includes(args.length))
                this.error('COLOUR accepts one, two or four arguments in the compiled subset', t, 'arity');
            return {kind: 'vdu-colour', args, t};
        }
        if (this.take('GCOL')) {
            const args = [this.expression()];
            while (this.take(',')) args.push(this.expression());
            if (args.length > 2) this.error('GCOL accepts one or two arguments in the compiled subset', t, 'arity');
            return {kind: 'vdu-gcol', args, t};
        }
        if (this.take('MOVE') || this.take('DRAW') || this.take('FILL')) {
            const base = t.value === 'FILL' ? 133 : t.value === 'DRAW' ? 5 : 4;
            const rel = !!this.take('BY');
            const x = this.expression();
            this.expect(',');
            const y = this.expression();
            return {kind: 'vdu-plot', k: {kind: 'number', value: String(base - (rel ? 4 : 0)), t}, x, y, t};
        }
        if (this.take('LINE')) {
            const x1 = this.expression();
            this.expect(',');
            const y1 = this.expression();
            this.expect(',');
            const x2 = this.expression();
            this.expect(',');
            const y2 = this.expression();
            return {kind: 'vdu-line', x1, y1, x2, y2, t};
        }
        if (this.take('ORIGIN')) {
            const x = this.expression();
            this.expect(',');
            const y = this.expression();
            return {kind: 'vdu-origin', x, y, t};
        }
        if (this.take('PLOT')) {
            if (this.take('BY')) {
                const x = this.expression();
                this.expect(',');
                const y = this.expression();
                return {kind: 'vdu-plot', k: {kind: 'number', value: '65', t}, x, y, t};
            }
            const first = this.expression();
            this.expect(',');
            const second = this.expression();
            if (this.take(',')) {
                const y = this.expression();
                return {kind: 'vdu-plot', k: first, x: second, y, t};
            }
            return {kind: 'vdu-plot', k: {kind: 'number', value: '69', t}, x: first, y: second, t};
        }
        if (this.take('CIRCLE')) {
            const fill = !!this.take('FILL');
            const x = this.expression();
            this.expect(',');
            const y = this.expression();
            this.expect(',');
            const r = this.expression();
            return {kind: 'vdu-circle', fill, x, y, r, t};
        }
        if (this.take('ELLIPSE')) {
            const fill = !!this.take('FILL');
            const x = this.expression();
            this.expect(',');
            const y = this.expression();
            this.expect(',');
            const a = this.expression();
            this.expect(',');
            const b = this.expression();
            return {kind: 'vdu-ellipse', fill, x, y, a, b, t};
        }
        if (this.take('RECTANGLE')) {
            const mode = this.take('FILL') ? 'FILL' : this.take('SWAP') ? 'SWAP' : null;
            const x = this.expression();
            this.expect(',');
            const y = this.expression();
            this.expect(',');
            const w = this.expression();
            const h = this.take(',') ? this.expression() : null;
            let dx = null,
                dy = null;
            if (this.take('TO')) {
                dx = this.expression();
                this.expect(',');
                dy = this.expression();
            } else if (mode === 'SWAP') {
                this.error('RECTANGLE SWAP requires TO', t, 'syntax');
            }
            return {kind: 'vdu-rectangle', mode, x, y, w, h, dx, dy, t};
        }
        if (this.take('VDU')) {
            const items = [];
            do {
                const expr = this.expression();
                if (this.take(';')) items.push({expr, kind: 'word'});
                else if (this.take('|')) items.push({expr, kind: 'pad'});
                else { this.take(','); items.push({expr, kind: 'byte'}); }
            } while (!this.endStatement());
            return {kind: 'vdu', items, t};
        }
        if (this.take('SWAP')) {
            const left = this.variable(false, true);
            this.expect(',');
            const right = this.variable(false, true);
            return {kind: 'swap', left, right, t};
        }
        if (this.take('LEFT$') || this.take('MID$') || this.take('RIGHT$')) {
            const mode = t.value === 'LEFT$' ? 0 : t.value === 'MID$' ? 1 : 2;
            this.expect('(');
            const target = this.variable();
            let a;
            if (mode === 1) {
                this.expect(',');
                a = this.expression();
            } else a = this.take(',') ? this.expression() : {kind: 'number', value: mode === 0 ? '-1' : '1', t};
            const b = mode === 1 && this.take(',') ? this.expression() : null;
            this.expect(')');
            this.expect('=');
            const value = this.expression();
            return {kind: 'slice-assign', mode, target, a, b, value, t};
        }
        if (this.take('INPUT')) {
            if (this.take('#')) this.error(fileIODiagnostic, t, 'unsupported-file-io');
            const lineMode = !!this.take('LINE');
            let prompt = null,
                question = true;
            if (this.token.kind === 'string') {
                prompt = this.primary();
                question = false;
                if (this.take(',') || this.take(';')) question = true;
            }
            const variables = [];
            do {
                variables.push(this.variable());
            } while (this.take(','));
            if (lineMode && variables.some((v) => !v.name.endsWith('$')))
                this.error('INPUT LINE requires string variables', t, 'type');
            return {kind: 'input', variables, prompt, question, lineMode, t};
        }
        if (this.take('DIM')) {
            const variables = [];
            do {
                const v = this.variable();
                if (!v.indices)
                    this.error(
                        'DIM raw memory and dynamic variables are forbidden',
                        v.t,
                        'forbidden-feature'
                    );
                variables.push(v);
            } while (this.take(','));
            return {kind: 'dim', variables, t};
        }
        if (this.take('LOCAL')) {
            if (!this.context) this.error('LOCAL is only valid inside PROC or FN', t, 'syntax');
            const variables = [];
            do {
                variables.push(this.variable(false, true));
            } while (this.take(','));
            if (variables.some((v) => v.indices?.length))
                this.error('LOCAL array declarations must use empty ()', t, 'syntax');
            for (const variable of variables)
                if (variable.indices !== null) this.localizedArrays.add(variable.name);
            return {kind: 'local', variables, t};
        }
        if (this.take('IF')) {
            const condition = this.expression();
            const hasThen = this.take('THEN');
            if (hasThen && this.token.kind === 'eol') {
                if (this.inInlineElse)
                    this.error('multiline IF ... THEN after single-line ELSE is outside the compiled subset', t);
                const record = this.prepared.lines.find(line => line.line === hasThen.line);
                const physicalEmptyThen = record.text.length > hasThen.column - 1 + hasThen.value.length;
                if (physicalEmptyThen && (this.blockIfDepth || this.inInlineIf))
                    this.error('THEN with trailing whitespace inside another IF has physical branch-scanning semantics outside the compiled subset', hasThen, 'unsupported-physical-if');
                const prevInline = this.inInlineIf;
                this.inInlineIf = false;
                this.blockIfDepth++;
                try {
                    const yes = this.sequence(['ELSE', 'ENDIF']);
                    const no = this.take('ELSE') ? this.sequence(['ENDIF']) : [];
                    this.expect('ENDIF');
                    // A literal space or tab after THEN means an empty
                    // single-line clause in BBCSDL. The next record executes
                    // regardless of the condition; an eventual ELSE skips to
                    // the paired ENDIF. Retain our structural pairing while
                    // preserving this physical-record distinction.
                    return {kind: 'if', condition, yes, no, physicalEmptyThen, t};
                } finally {
                    this.inInlineIf = prevInline;
                    this.blockIfDepth--;
                }
            }
            if (!hasThen && this.token.kind === 'eol') this.expect('THEN');
            if (this.inInlineIf) return {kind: 'inline-if-guard', condition, t};
            const clauses = [[{kind: 'inline-if-guard', condition, t}, ...this.inlineClause(false)]];
            while (this.take('ELSE')) clauses.push(this.inlineClause(true));
            return {kind: 'inline-if', clauses, t};
        }
        if (this.take('FOR')) {
            const variable = this.variable();
            if (variable.indices || variable.name.endsWith('$'))
                this.error('FOR requires a numeric scalar', t, 'type');
            this.expect('=');
            const start = this.expression();
            this.expect('TO');
            const end = this.expression();
            const step = this.take('STEP') ? this.expression() : {kind: 'number', value: '1', t};
            const body = this.sequence(['NEXT']);
            let next,
                nextLine;
            if (this.pendingNext?.length) {
                next = this.pendingNext.shift();
                nextLine = next.t.line;
            } else {
                const nextToken = this.expect('NEXT');
                nextLine = nextToken.line;
                if (this.token.kind === 'name') {
                    const names = [];
                    do {
                        names.push(this.variable());
                    } while (this.take(','));
                    next = names.shift();
                    this.pendingNext = names;
                }
            }
            if (next && (next.name !== variable.name || next.indices))
                this.error(`NEXT must match ${variable.name}`, next.t, 'syntax');
            return {kind: 'for', variable, start, end, step, nextLine, body, t};
        }
        if (this.take('WHILE')) {
            const condition = this.expression(),
                body = this.sequence(['ENDWHILE']);
            this.expect('ENDWHILE');
            return {kind: 'while', condition, body, t};
        }
        if (this.take('REPEAT')) {
            const body = this.sequence(['UNTIL']);
            const until = this.expect('UNTIL');
            return {kind: 'repeat', condition: this.expression(), untilLine: until.line, body, t};
        }
        if (this.take('CASE')) {
            const value = this.expression();
            this.expect('OF');
            this.separators();
            const branches = [];
            let otherwise = [];
            while (this.take('WHEN')) {
                const values = [];
                do {
                    values.push(this.expression());
                } while (this.take(','));
                const body = this.sequence(['WHEN', 'OTHERWISE', 'ENDCASE']);
                branches.push({values, body});
            }
            if (this.take('OTHERWISE')) otherwise = this.sequence(['ENDCASE']);
            this.expect('ENDCASE');
            return {kind: 'case', value, branches, otherwise, t};
        }
        if (this.take('EXIT')) {
            const loop = this.token.value;
            if (!['FOR', 'WHILE', 'REPEAT'].includes(loop))
                this.error('EXIT must specify FOR, WHILE or REPEAT', t);
            this.i++;
            const variable = loop === 'FOR' && !this.endStatement() ? this.variable() : null;
            if (variable?.indices) this.error('EXIT FOR requires a scalar control variable', variable.t, 'type');
            return {kind: 'exit', loop: loop.toLowerCase(), variable, t};
        }
        if (this.take('ENDPROC')) {
            if (!this.context?.name.startsWith('PROC')) this.error('ENDPROC outside PROC', t, 'syntax');
            return {kind: 'return', value: null, t};
        }
        if (this.take('=')) {
            if (!this.context?.name.startsWith('FN')) this.error('function result outside FN', t, 'syntax');
            return {kind: 'return', value: this.expression(), t};
        }
        if (this.take('END')) {
            if (!this.context && this.statementLevel === 1) this.mainTerminated = true;
            return {kind: 'end', t};
        }
        if (this.take('STOP'))
            this.error('STOP has interpreter-specific diagnostic output; use END for a compiled program', t);
        if (this.take('QUIT')) {
            if (!this.context && this.statementLevel === 1) this.mainTerminated = true;
            return {
                kind: 'quit',
                value: this.endStatement() ? {kind: 'number', value: '0', t} : this.expression(),
                t
            };
        }
        if (this.take('ERROR')) {
            const code = this.expression();
            this.expect(',');
            return {kind: 'error', code, value: this.expression(), t};
        }
        if (t.kind === 'name' && t.value.startsWith('PROC')) {
            this.i++;
            const args = this.take('(') ? this.list(')', () => this.callArgument()) : [];
            return {kind: 'procedure', name: t.value, args, endLine: this.tokens[this.i - 1].line, t};
        }
        this.take('LET');
        if (this.token.kind === 'name' || this.is('TIME')) {
            const variable = this.variable(true, true);
            let op = null;
            if (variable.kind === 'time') {
                if (!this.take('=')) this.error('expected an assignment operator', this.token, 'syntax');
                op = '=';
            } else if (['=', '+=', '-=', '*=', '/=', '^='].includes(this.token.value)) {
                op = this.tokens[this.i++].value;
            } else if (['AND', 'DIV', 'EOR', 'MOD', 'OR'].includes(this.token.value) && this.tokens[this.i + 1]?.value === '=') {
                op = this.tokens[this.i].value + '=';
                this.i += 2;
            } else {
                this.error('expected an assignment operator', this.token, 'syntax');
            }
            if (variable.name?.endsWith('$') && op !== '=' && op !== '+=')
                this.error('only = and += are valid for string assignment', t, 'type');
            if (variable.indices?.length === 0) {
                if (op !== '=')
                    this.error('whole-array compound assignment is outside the compiled subset', t, 'unsupported-array-initializer');
                // BBC's first item has array-expression grammar: evaluating
                // it as a normal scalar expression changes integer rounding
                // and bare FN lookup. Accept one primary, with full scalar
                // expressions available inside parentheses. Later comma
                // items have ordinary scalar expression grammar.
                let first = this.primary(true);
                if (this.token.continuedBefore) first = {...first, afterLine: this.token.line};
                if (!this.endStatement() && !this.is(','))
                    this.error('parenthesize the first scalar array initializer expression; array arithmetic is outside the compiled subset', this.token, 'unsupported-array-initializer');
                const values = [first], commas = [];
                let comma;
                while ((comma = this.take(','))) {
                    commas.push(comma);
                    values.push(this.expression());
                }
                return {kind: 'array-assign', variable, values, commas, t};
            }
            return {kind: 'assign', variable, op, value: this.expression(), t};
        }
        this.error(`statement ${this.token.value} is outside the compiled subset`, t);
    }
}

function cstring(value) {
    return (
        '"' + Array.from(value, (ch) => `\\${ch.charCodeAt(0).toString(8).padStart(3, '0')}`).join('') + '"'
    );
}
function literalInteger(expression) {
    if (expression?.kind === 'number' && /^-?\d+$/.test(expression.value))
        return BigInt(expression.value);
    if (expression?.kind === 'unary' && ['+', '-'].includes(expression.op)) {
        const value = literalInteger(expression.value);
        return value === null ? null : expression.op === '-' ? -value : value;
    }
    return null;
}
const variableKind = (name) =>
    name.endsWith('$') ? 2 : name.endsWith('%%') ? 4 : name.endsWith('%') ? 1 : name.endsWith('#') ? 3 : name.endsWith('&') ? 5 : 0;

// DATA is text until a READ chooses its interpretation. Build the possible
// source cursor transitions now; generated C never parses BASIC at run time.
function dataStates(parser) {
    const records = parser.dataEntries, states = [], indices = new Map();
    const at = (record, offset = 0, invalid = false) => {
        if (record >= records.length) return -1;
        const key = `${record}:${offset}:${invalid}`;
        if (!indices.has(key)) {
            indices.set(key, states.length);
            states.push({record, offset, invalid});
        }
        return indices.get(key);
    };
    const starts = records.map((_, i) => at(i));
    const after = (record, offset) => {
        const text = records[record].value;
        while (text[offset] === ' ') offset++;
        if (offset === text.length || text[offset] === ':') return at(record + 1);
        if (text[offset] === ',') return at(record, offset + 1);
        return at(record, offset, true);
    };
    for (let i = 0; i < states.length; i++) {
        const state = states[i], record = records[state.record], text = record.value;
        if (state.invalid) continue;
        let cursor = state.offset;
        while (text[cursor] === ' ') cursor++;
        if (text[cursor] === '"') {
            state.string = '';
            cursor++;
            for (;;) {
                if (cursor === text.length)
                    parser.error('unterminated DATA string', record, 'syntax');
                const ch = text[cursor++];
                if (ch !== '"') { state.string += ch; continue; }
                if (text[cursor] === '"') { state.string += '"'; cursor++; continue; }
                break;
            }
            let next = cursor;
            while (text[next] === ' ') next++;
            if (text[next] === '\\')
                parser.error('DATA line continuation after a quoted field is outside the compiled subset',
                    {...record, column: record.column + next});
            state.stringNext = after(state.record, cursor);
        } else {
            const end = text.indexOf(',', cursor);
            state.string = text.slice(cursor, end < 0 ? text.length : end);
            state.stringNext = end < 0 ? at(state.record + 1) : at(state.record, end + 1);
        }
        const column = record.column + state.offset;
        const expressionParser = new Parser({filename: parser.filename, lines: [{
            line: record.line, basicLine: record.basicLine,
            text: ' '.repeat(column - 1) + text.slice(state.offset)
        }]}, {dataExpression: true});
        try {
            state.expression = expressionParser.expression();
            state.numericNext = after(state.record, expressionParser.token.column - record.column);
        } catch (error) {
            if (!(error instanceof CompileError) || error.code === 'forbidden-feature') throw error;
            state.expression = null;
        }
        if (parser.numericDataRead && expressionParser.token.value === '\\')
            parser.error('numeric DATA line continuation is outside the compiled subset; quote literal string data', expressionParser.token);
    }
    return {records, states, starts};
}

class Generator {
    constructor(prepared, parser, target, numericProfile) {
        this.prepared = prepared;
        this.parser = parser;
        this.target = target;
        this.numericProfile = numericProfile;
        this.variables = new Map();
        this.arrays = new Map();
        this.serial = 0;
        this.lines = [];
        this.indent = 0;
        this.loops = [];
        this.caseValues = [];
        this.definition = null;
    }
    error(message, t, code = 'unsupported-syntax') {
        throw new CompileError(message, t, this.prepared.filename, code);
    }
    emit(line = '') {
        this.lines.push('    '.repeat(this.indent) + line);
    }
    fresh(prefix = 't') {
        return `cb_${prefix}_${++this.serial}`;
    }
    name(variable) {
        if (variable.name === '@%') {
            if (variable.indices !== null)
                this.error('@% is the scalar numeric formatting control, not an array', variable.t);
            return 'cb_format_control';
        }
        if (this.numericProfile === 'binary64' && variable.name.endsWith('%%'))
            this.error(
                '64-bit integer variables are not yet supported by the binary64 target profile',
                variable.t,
                'target-precision'
            );
        const table = variable.indices === null ? this.variables : this.arrays;
        if (!table.has(variable.name))
            table.set(variable.name, `cb_${variable.indices === null ? 'v' : 'a'}_${table.size}`);
        return table.get(variable.name);
    }
    temp(code) {
        const name = this.fresh();
        this.emit(`cb_value ${name} = ${code};`);
        return name;
    }
    mayInput(node, seen = new Set()) {
        if (!node || typeof node !== 'object') return false;
        if (Array.isArray(node)) return node.some((value) => this.mayInput(value, seen));
        if (node.kind === 'input') return true;
        if (['call', 'procedure'].includes(node.kind) && !seen.has(node.name)) {
            const definition = this.parser.definitions.find((d) => d.name === node.name);
            if (definition) {
                const next = new Set(seen);
                next.add(node.name);
                if (this.mayInput(definition.body, next)) return true;
            }
        }
        return Object.entries(node).some(([key, value]) => key !== 't' && this.mayInput(value, seen));
    }
    mayWriteString(node, seen = new Set()) {
        if (!node || typeof node !== 'object') return false;
        if (Array.isArray(node)) return node.some(value => this.mayWriteString(value, seen));
        const writes = ['assign', 'array-assign'].includes(node.kind) ? [node.variable]
            : node.kind === 'slice-assign' ? [node.target]
            : node.kind === 'swap' ? [node.left, node.right]
            : ['local', 'dim', 'read', 'input'].includes(node.kind) ? node.variables : [];
        if (writes.some(variable => variable?.name?.endsWith('$'))) return true;
        if (['call', 'procedure'].includes(node.kind) && !seen.has(node.name)) {
            const definition = this.parser.definitions.find(def => def.name === node.name);
            if (definition) {
                // Parameter binding is itself a dynamically scoped write.
                if (definition.params.some(parameter => parameter.name.endsWith('$'))) return true;
                const next = new Set(seen);
                next.add(node.name);
                if (this.mayWriteString(definition.body, next)) return true;
            }
        }
        return Object.entries(node).some(([key, value]) => key !== 't' && this.mayWriteString(value, seen));
    }
    mayWriteScalar(node, name, seen = new Set()) {
        if (!node || typeof node !== 'object') return false;
        if (Array.isArray(node)) return node.some(value => this.mayWriteScalar(value, name, seen));
        const same = variable => variable?.name === name && variable.indices === null;
        const writes = ['assign', 'array-assign'].includes(node.kind) ? [node.variable]
            : node.kind === 'slice-assign' ? [node.target]
            : node.kind === 'swap' ? [node.left, node.right]
            : ['local', 'read', 'input', 'graphics-mouse'].includes(node.kind) ? node.variables : [];
        if (writes.some(same)) return true;
        if (['call', 'procedure'].includes(node.kind) && !seen.has(node.name)) {
            const definition = this.parser.definitions.find(def => def.name === node.name);
            if (definition) {
                // Binding and RETURN copyback can also change a dynamically
                // visible name. Follow known helper calls conservatively.
                if (definition.params.some((parameter, index) => same(parameter) ||
                    (parameter.returnParameter && same(node.args[index])))) return true;
                const next = new Set(seen);
                next.add(node.name);
                if (this.mayWriteScalar(definition.body, name, next)) return true;
            }
        }
        return Object.entries(node).some(([key, value]) => key !== 't' && this.mayWriteScalar(value, name, seen));
    }
    numeric(value) {
        const v = this.expression(value);
        const n = this.fresh('n');
        this.emit(`long double ${n} = cb_number(${v});`);
        this.emit(`cb_release(${v});`);
        return n;
    }
    pointer(variable, owners = null) {
        const name = this.name(variable);
        if (variable.indices === null) return `&${name}`;
        if (!variable.indices.length) this.error('whole-array value is unsupported', variable.t);
        // Resolve the array before evaluating subscripts. An index FN may
        // SWAP global arrays; its caller still addresses the original storage.
        const arr = this.fresh('array'), index = this.fresh('index');
        this.emit(`cb_array ${arr} = cb_array_snapshot(&${name});`);
        if (owners) {
            this.emit(`${arr} = cb_copy_array(&${arr});`);
            owners.push(arr);
        }
        this.emit(`size_t ${index} = 0;`);
        variable.indices.forEach((expression, dimension) => {
            // The interpreter stops before evaluating an extra dimension or
            // any later expression following a bad earlier subscript.
            this.emit(`cb_index_dimension(&${arr}, ${dimension});`);
            const value = this.expression(expression);
            this.emit(`${index} = cb_index(&${arr}, ${dimension}, ${index}, ${value});`);
        });
        const p = this.fresh('element');
        this.emit(`cb_var *${p} = cb_element(&${arr}, ${variable.indices.length}, ${index});`);
        return p;
    }
    graphicsRequest(operation, args, resultCount, t, endLine = t.line) {
        // Each expression is evaluated and converted before the following
        // expression. The request starts only after all conversions succeed.
        const arguments_ = this.fresh('graphics_args'), results = this.fresh('graphics_results');
        if (args.length) this.emit(`int32_t ${arguments_}[${args.length}];`);
        if (resultCount) this.emit(`int32_t ${results}[${resultCount}] = {0};`);
        args.forEach((argument, index) => {
            const value = this.expression(argument), converted = this.fresh('graphics_arg');
            this.emit(`int32_t ${converted} = cb_as_int32(${value});`);
            this.emit(`cb_release(${value});`);
            // SOUND and ENVELOPE store narrowed values during their original
            // left-to-right argument walk. Keep signed conversions defined.
            if (operation === 7 && index === 0)
                this.emit(`${converted} = (int32_t)((uint32_t)${converted} & 65535u); if (${converted} > 32767) ${converted} -= 65536;`);
            else if (operation === 8 || (operation === 7 && index === 1))
                this.emit(`${converted} = (int32_t)((uint32_t)${converted} & 255u); if (${converted} > 127) ${converted} -= 256;`);
            else if (operation === 7)
                this.emit(`${converted} = (int32_t)((uint32_t)${converted} & 255u);`);
            this.emit(`${arguments_}[${index}] = ${converted};`);
        });
        this.emit(`cb_line = ${this.parser.hasContinuations ? endLine : t.line};`);
        this.emit(`cb_platform_graphics_request(${operation}, ${args.length ? arguments_ : 'NULL'}, ${args.length}, ${resultCount ? results : 'NULL'}, ${resultCount});`);
        return results;
    }
    expression(e) {
        if (this.parser.hasContinuations) this.emit(`cb_line = ${e.t.line};`);
        const value = this.expressionValue(e);
        if (e.afterLine !== undefined) this.emit(`cb_line = ${e.afterLine};`);
        return value;
    }
    expressionValue(e) {
        switch (e.kind) {
            case 'number': {
                if (/[.Ee]/.test(e.value)) return this.temp(`cb_numeric_text(${cstring(e.value)})`);
                const value = BigInt(e.value);
                if (value >= -9223372036854775808n && value <= 9223372036854775807n)
                    return this.temp(
                        `cb_integer_value(${value === -9223372036854775808n ? 'INT64_MIN' : `INT64_C(${value})`})`
                    );
                return this.temp(`cb_numeric_text(${cstring(e.value)})`);
            }
            case 'string':
                return this.temp(
                    `cb_string_value((const unsigned char *)${cstring(e.value)}, ${e.value.length})`
                );
            case 'constant':
                return this.temp(
                    e.value === 'TIME'
                        ? 'cb_time_get()'
                        : e.value === 'COUNT'
                          ? 'cb_integer_value(cb_column)'
                          : e.value === 'WIDTH'
                            ? 'cb_integer_value(cb_width)'
                        : e.value === 'PI'
                          ? 'cb_number_value(3.141592653589793238462643383279502884L)'
                          : `cb_integer_value(${e.value === 'TRUE' ? '-1' : '0'})`
                );
            case 'variable':
                return this.temp(`cb_get(${this.pointer(e)})`);
            case 'graphics-value': {
                const result = this.graphicsRequest(e.operation, e.args, 1, e.t, e.endLine);
                if (this.parser.hasContinuations) this.emit(`cb_line = ${e.endLine};`);
                if (!e.name.endsWith('$')) return this.temp(`cb_integer_value(${result}[0])`);
                const byte = this.fresh('graphics_key');
                this.emit(`unsigned char ${byte} = (unsigned char)${result}[0];`);
                return this.temp(`cb_string_value(&${byte}, ${e.operation === 3 ? `${result}[0] == -1 ? 0u : 1u` : '1u'})`);
            }
            case 'array-query': {
                const array = this.fresh('array'), name = this.name(e.variable);
                if (this.parser.hasContinuations) {
                    this.emit(`cb_line = ${e.variable.t.line};`);
                    this.emit(`if (!${name}.dimensions && ${name}.kind >= 0) cb_fail("array not dimensioned");`);
                    this.emit(`cb_line = ${e.variable.endLine};`);
                }
                // Axis evaluation can SWAP global arrays or temporarily
                // localize the binding. Query the originally resolved shape.
                this.emit(`cb_array ${array} = cb_array_snapshot(&${name});`);
                const axis = e.axis && this.expression(e.axis);
                const result = this.temp(axis ? `cb_array_dimension(&${array}, ${axis})`
                    : `cb_integer_value((int64_t)${array}.dimensions)`);
                if (this.parser.hasContinuations) this.emit(`cb_line = ${e.endLine};`);
                return result;
            }
            case 'array-reduce': {
                const array = this.fresh('array'), name = this.name(e.variable);
                if (this.parser.hasContinuations) {
                    this.emit(`cb_line = ${e.variable.t.line};`);
                    this.emit(`if (!${name}.dimensions && ${name}.kind >= 0) cb_fail("array not dimensioned");`);
                    this.emit(`cb_line = ${e.endLine};`);
                }
                this.emit(`cb_array ${array} = cb_array_snapshot(&${name});`);
                return this.temp(`cb_array_sum(&${array}, ${e.name === 'SUMLEN' ? 1 : 0})`);
            }
            case 'unary': {
                const v = this.expression(e.value);
                return this.temp(`cb_unary(${cstring(e.op)}, ${v})`);
            }
            case 'binary': {
                const left = this.expression(e.left),
                    right = this.expression(e.right);
                return this.temp(`cb_binary(${cstring(e.op)}, ${left}, ${right})`);
            }
            case 'builtin': {
                const arities = {
                    LEFT$: [1, 2],
                    RIGHT$: [1, 2],
                    MID$: [2, 3],
                    STRING$: [2],
                    INSTR: [2, 3],
                    RND: [0, 1]
                };
                if (!(arities[e.name] ?? [1]).includes(e.args.length))
                    this.error(`wrong number of arguments to ${e.name}`, e.t, 'arity');
                const argumentChecks = {
                    LEFT$: ['cb_text'],
                    RIGHT$: ['cb_text'],
                    MID$: ['cb_text', 'cb_as_int32'],
                    STRING$: ['cb_as_int64'],
                    INSTR: ['cb_text', 'cb_text']
                };
                const values = e.args.map((argument, index) => {
                    const value = this.expression(argument);
                    // BBCSDL validates each string-function argument before
                    // evaluating the next one. A later FN must not run after
                    // an earlier type or integer-conversion failure.
                    const check = argumentChecks[e.name]?.[index];
                    if (check && index + 1 < e.args.length) this.emit(`(void)${check}(${value});`);
                    return value;
                });
                if (this.parser.hasContinuations) this.emit(`cb_line = ${e.endLine};`);
                return this.temp(
                    `cb_builtin(${cstring(e.name)}, ${e.args.length}, ${values[0] ?? 'cb_number_value(0)'}, ${values[1] ?? 'cb_number_value(0)'}, ${values[2] ?? 'cb_number_value(0)'}, ${e.hex ? 1 : 0})`
                );
            }
            case 'call':
                return this.call(e);
            default:
                throw new Error(`unknown expression node ${e.kind}`);
        }
    }
    call(e) {
        const pinProcs = {
            PROCpinMode: [2, 'cb_pin_mode'],
            PROCdigitalWrite: [2, 'cb_pin_write'],
            PROCdigitalToggle: [1, 'cb_pin_toggle'],
            PROCdelay: [1, 'cb_delay']
        };
        const builtin = (e.kind === 'procedure' ? pinProcs : pinFns)[e.name];
        const def = this.parser.definitions.find((d) => d.name === e.name);
        if (!def && !builtin) this.error(`undefined ${e.name}`, e.t, 'undefined-procedure');
        const count = def ? def.params.length : builtin[0];
        if (e.args.length !== count) this.error(`${e.name} expects ${count} argument(s)`, e.t, 'arity');
        const hasReturns = def?.params.some(parameter => parameter.returnParameter);
        if (hasReturns) {
            // BBCSDL diagnoses moved formal strings but preserves in-place
            // edits of their saved allocation. Value-owned compiled strings
            // cannot reproduce that pointer-sensitive distinction. Refuse
            // these calls explicitly, while allowing side effects on other
            // strings (including the already captured actual destination).
            const strings = def.params.filter(parameter => !parameter.array && parameter.name.endsWith('$'));
            for (const argument of e.args) if (strings.some(parameter => this.mayWriteScalar(argument, parameter.name)))
                this.error('argument-side mutation of a scalar string formal in a RETURN call is outside the compiled subset',
                    argument.t, 'unsupported-return-string-side-effect');
        }
        const returned = new Map(), owners = [];
        let scope;
        if (def) {
            scope = this.fresh('parameters');
            this.emit(`cb_scope_record *${scope} = NULL;`);
            for (const parameter of def.params) {
                const name = this.name(parameter);
                // Formal discovery creates scalar bindings before any actual
                // is resolved. This matters for previously undefined RETURN
                // destinations, including crossed actual/formal names.
                if (hasReturns && !parameter.array) this.emit(`cb_ensure(&${name});`);
                this.emit(`${parameter.array ? 'cb_capture_array' : 'cb_capture'}(&${scope}, &${name});`);
            }
        }
        const values = e.args.map((argument, index) => {
            const parameter = def?.params[index];
            if (parameter?.array) {
                if (argument.kind !== 'array-ref')
                    this.error('array parameters require a named whole-array argument', argument.t, 'unsupported-array-argument');
                if (this.parser.hasContinuations) this.emit(`cb_line = ${argument.t.line};`);
                const value = this.fresh('argument');
                this.emit(`cb_array ${value} = cb_array_argument(&${this.name(argument)});`);
                if (this.parser.hasContinuations) this.emit(`cb_line = ${argument.endLine};`);
                if (variableKind(parameter.name) !== variableKind(argument.name))
                    this.emit('cb_fail("type mismatch in array argument");');
                return value;
            }
            if (argument.kind === 'array-ref')
                this.error('whole arrays require an array parameter', argument.t, 'unsupported-array-argument');
            let value;
            if (parameter?.returnParameter) {
                if (argument.kind !== 'variable' || !argument.callLvalue)
                    this.error('RETURN parameters require an unparenthesized scalar variable or array element',
                        argument.t, 'unsupported-return-argument');
                if (this.parser.hasContinuations) this.emit(`cb_line = ${argument.t.line};`);
                const pointer = this.pointer(argument, owners), target = this.fresh('return_target');
                this.emit(`cb_var *${target} = ${pointer};`);
                if (this.parser.hasContinuations) this.emit(`cb_line = ${argument.callEndLine};`);
                this.emit(`cb_ensure(${target});`);
                value = this.temp(`cb_get(${target})`);
                returned.set(index, target);
            } else value = this.expression(argument);
            // The reference checks scalar argument types during evaluation,
            // before later array or scalar arguments can have side effects.
            if (parameter) this.emit(`(void)${parameter.name.endsWith('$') ? 'cb_text' : 'cb_number'}(${value});`);
            return value;
        });
        if (def && this.parser.hasContinuations) this.emit(`cb_line = ${e.endLine};`);
        const arguments_ = values.flatMap((value, index) => returned.has(index) ? [value, returned.get(index)] : [value]);
        const call = `${def ? `cb_function_${this.parser.definitions.indexOf(def)}` : builtin[1]}(${(def ? [scope, ...arguments_] : values).join(', ')})`;
        if (e.kind === 'procedure') {
            this.emit(`${call};`);
            for (const owner of owners) this.emit(`cb_free_array(&${owner});`);
            return null;
        }
        const result = this.temp(call);
        for (const owner of owners) this.emit(`cb_free_array(&${owner});`);
        this.emit(`cb_line = ${this.parser.hasContinuations ? e.endLine : e.t.line};`);
        return result;
    }
    restoreCall() {
        const parameters = this.definition?.params ?? [];
        const returned = parameters.map((parameter, index) => ({parameter, index}))
            .filter(({parameter}) => parameter.returnParameter);
        if (returned.length) {
            // LOCALs declared by the body expire before RETURN values are
            // read. Stage every value before copyback so crossed names and
            // duplicate destinations cannot alter a later source value.
            this.emit('cb_restore_to(&cb_scope, cb_parameter_scope);');
            const values = returned.map(({parameter, index}) => ({index,
                value: this.temp(`cb_get(&${this.name(parameter)})`)}));
            for (const {index, value} of values.reverse()) this.emit(`cb_set(cb_return_${index}, ${value});`);
        }
        this.emit('cb_restore(&cb_scope);');
    }
    block(body) {
        for (const s of body) {
            // Reuse temporary storage between BASIC statements, especially on AVR.
            this.emit('{');
            this.indent++;
            this.statement(s);
            this.indent--;
            this.emit('}');
        }
    }
    statement(s) {
        this.emit(`cb_line = ${s.t.line};`);
        switch (s.kind) {
            case 'noop':
                break;
            case 'graphics-command':
                this.graphicsRequest(s.operation, s.args, 0, s.t);
                break;
            case 'graphics-mouse': {
                // The pinned host samples before resolving the first target.
                // Assign sequentially: an earlier destination may be an index
                // used when the following destination is resolved.
                const result = this.graphicsRequest(5, [], 3, s.t);
                s.variables.forEach((variable, index) => {
                    const pointer = this.pointer(variable);
                    this.emit(`cb_set(${pointer}, cb_integer_value(${result}[${index}]));`);
                });
                break;
            }
            case 'assign': {
                const time = s.variable.kind === 'time';
                const p = time ? null : this.pointer(s.variable);
                if (!time) this.emit(`cb_ensure(${p});`);
                let value = this.expression(s.value);
                if (s.op !== '=') {
                    const old = this.temp(time ? 'cb_time_get()' : `cb_get(${p})`);
                    value = this.temp(`cb_binary(${cstring(s.op.slice(0, -1))}, ${old}, ${value})`);
                }
                this.emit(time ? `cb_time_set(${value});` : `cb_set(${p}, ${value});`);
                break;
            }
            case 'array-assign': {
                const array = this.fresh('array'), values = this.fresh('initializers');
                this.emit(`cb_array ${array} = cb_array_snapshot(&${this.name(s.variable)});`);
                this.emit(`cb_var *${values} = cb_array_initializers(&${array}, ${s.values.length}u);`);
                s.values.forEach((value, index) => {
                    this.emit(`if (${index}u < ${array}.count) {`);
                    this.indent++;
                    this.emit(`cb_set(&${values}[${index}], ${this.expression(value)});`);
                    this.indent--;
                    this.emit('}');
                });
                this.emit(`cb_initialize_array(&${array}, ${values}, ${s.values.length}u);`);
                if (s.commas.length) {
                    this.emit(`if (${array}.count < ${s.values.length}u) {`);
                    this.indent++;
                    s.commas.forEach((comma, index) => this.emit(`if (${array}.count == ${index + 1}u) cb_line = ${comma.line};`));
                    this.emit('cb_fail("too many array initializers");');
                    this.indent--;
                    this.emit('}');
                }
                break;
            }
            case 'read': {
                for (const v of s.variables) {
                    const p = this.pointer(v);
                    this.emit(`cb_read_item(${p});`);
                }
                break;
            }
            case 'restore': {
                if (s.line) this.emit(`cb_restore_line((uint16_t)cb_as_int64(${this.expression(s.line)}));`);
                else this.emit('cb_data_pos = 0;');
                break;
            }
            case 'vdu-bytes':
                for (const b of s.bytes) this.emit(`cb_raw(${b});`);
                if (s.resetCol) this.emit('cb_column = 0;');
                break;
            case 'vdu-mode': {
                const mode = this.fresh('mode');
                this.emit(`int64_t ${mode} = cb_as_int64(${this.expression(s.mode)});`);
                this.emit(`cb_raw(22); cb_raw((unsigned char)${mode}); cb_column = 0;`);
                break;
            }
            case 'vdu-width':
                this.emit(`cb_width = (unsigned char)cb_as_int64(${this.expression(s.width)});`);
                break;
            case 'vdu-colour': {
                // The interpreter converts every expression before emitting a
                // complete colour command. Function output and failures must
                // not appear inside its byte sequence.
                const args = s.args.map(argument => {
                    const value = this.fresh('colour');
                    this.emit(`int64_t ${value} = cb_as_int64(${this.expression(argument)});`);
                    return value;
                });
                const bytes = args.length === 1 ? [17, args[0]] : args.length === 2
                    ? [19, args[0], args[1], 0, 0, 0]
                    : [19, args[0], 16, ...args.slice(1)];
                for (const byte of bytes) this.emit(`cb_raw((unsigned char)${byte});`);
                break;
            }
            case 'vdu-gcol': {
                // BBCSDL evaluates and converts all arguments before issuing
                // any command bytes. Preserve function output and failures.
                const args = s.args.map(argument => {
                    const value = this.fresh('gcol');
                    this.emit(`int64_t ${value} = cb_as_int64(${this.expression(argument)});`);
                    return value;
                });
                this.emit(`cb_raw(18); cb_raw((unsigned char)${args.length === 1 ? '0' : args[0]}); cb_raw((unsigned char)${args.at(-1)});`);
                break;
            }
            case 'vdu-origin': {
                const [x, y] = [s.x, s.y].map(argument => {
                    const value = this.fresh('origin');
                    this.emit(`int64_t ${value} = cb_as_int64(${this.expression(argument)});`);
                    return value;
                });
                this.emit(`cb_raw(29); cb_vdu_16(${x}); cb_vdu_16(${y});`);
                break;
            }
            case 'vdu-plot': {
                const args = [s.k, s.x, s.y].map(argument => {
                    const value = this.fresh('plot');
                    this.emit(`int64_t ${value} = cb_as_int64(${this.expression(argument)});`);
                    return value;
                });
                this.emit(`cb_plot((unsigned char)${args[0]}, ${args[1]}, ${args[2]});`);
                break;
            }
            case 'vdu-line': {
                const [x1, y1, x2, y2] = [s.x1, s.y1, s.x2, s.y2].map(argument => {
                    const value = this.fresh('line');
                    this.emit(`int64_t ${value} = cb_as_int64(${this.expression(argument)});`);
                    return value;
                });
                this.emit(`cb_plot(4, ${x1}, ${y1}); cb_plot(5, ${x2}, ${y2});`);
                break;
            }
            case 'vdu-circle': {
                const [x, y, r] = [s.x, s.y, s.r].map(argument => {
                    const value = this.fresh('circle');
                    this.emit(`int64_t ${value} = cb_as_int64(${this.expression(argument)});`);
                    return value;
                });
                this.emit(`cb_plot(4, ${x}, ${y}); cb_plot(${s.fill ? 153 : 145}, ${r}, 0);`);
                break;
            }
            case 'vdu-ellipse': {
                const [x, y, a, b] = [s.x, s.y, s.a, s.b].map(argument => {
                    const value = this.fresh('ellipse');
                    this.emit(`int64_t ${value} = cb_as_int64(${this.expression(argument)});`);
                    return value;
                });
                this.emit(`cb_plot(4, ${x}, ${y}); cb_plot(0, ${a}, 0); cb_plot(${s.fill ? 201 : 193}, 0, ${b});`);
                break;
            }
            case 'vdu-rectangle': {
                const [x, y, w] = [s.x, s.y, s.w].map(argument => {
                    const value = this.fresh('rect');
                    this.emit(`int64_t ${value} = cb_as_int64(${this.expression(argument)});`);
                    return value;
                });
                let h = w;
                if (s.h) {
                    h = this.fresh('rect');
                    this.emit(`int64_t ${h} = cb_as_int64(${this.expression(s.h)});`);
                }
                if (s.dx) {
                    this.emit(`cb_plot(4, ${x}, ${y}); cb_plot(0, ${w}, ${h});`);
                    const [dx, dy] = [s.dx, s.dy].map(argument => {
                        const value = this.fresh('rect');
                        this.emit(`int64_t ${value} = cb_as_int64(${this.expression(argument)});`);
                        return value;
                    });
                    this.emit(`cb_plot(${s.mode === 'FILL' ? 189 : s.mode === 'SWAP' ? 253 : 191}, ${dx}, ${dy});`);
                } else if (s.mode === 'FILL') {
                    this.emit(`cb_plot(4, ${x}, ${y}); cb_plot(97, ${w}, ${h});`);
                } else {
                    this.emit(`cb_plot(4, ${x}, ${y}); cb_plot(9, ${w}, 0); cb_plot(9, 0, ${h}); cb_plot(9, (int64_t)(UINT64_C(0) - (uint64_t)${w}), 0); cb_plot(9, 0, (int64_t)(UINT64_C(0) - (uint64_t)${h}));`);
                }
                break;
            }
            case 'vdu':
                for (const it of s.items) {
                    const val = `cb_as_int64(${this.expression(it.expr)})`;
                    if (it.kind === 'word') this.emit(`cb_vdu_16(${val});`);
                    else if (it.kind === 'pad') this.emit(`cb_raw((unsigned char)${val}); for (int cb_i = 0; cb_i < 9; cb_i++) cb_raw(0);`);
                    else this.emit(`cb_raw((unsigned char)${val});`);
                }
                break;
            case 'swap': {
                const leftWhole = s.left.indices?.length === 0;
                const rightWhole = s.right.indices?.length === 0;
                if (leftWhole || rightWhole) {
                    if (leftWhole !== rightWhole)
                        this.error('SWAP cannot mix whole arrays with scalar or element operands', s.t, 'type');
                    if ([s.left, s.right].some(variable => this.parser.localizedArrays.has(variable.name)))
                        this.error('whole-array SWAP of a LOCAL array is outside the compiled subset', s.t, 'unsupported-array-swap');
                    if ([s.left, s.right].some(variable => this.parser.parameterArrays.has(variable.name)))
                        this.error('whole-array SWAP of an array parameter is outside the compiled subset', s.t, 'unsupported-array-swap');
                    this.emit(`cb_swap_array(&${this.name(s.left)}, &${this.name(s.right)});`);
                    break;
                }
                const p1 = this.pointer(s.left),
                    p2 = this.pointer(s.right);
                this.emit(`cb_swap(${p1}, ${p2});`);
                break;
            }
            case 'slice-assign': {
                if (this.mayWriteString(s.value))
                    this.error('slice RHS functions that can bind or modify string storage are outside the compiled subset',
                        s.value.t, 'reentrant-slice');
                const count = s.mode === 1 ? s.b : s.a,
                    constant = literalInteger(count);
                if (constant !== null && constant >= -9223372036854775808n &&
                    constant <= 9223372036854775807n && BigInt.asIntN(32, constant) < -1n)
                    this.error('slice lengths below -1 are outside the compiled subset',
                        count.t, 'unsupported-slice-bound');
                const p = this.pointer(s.target), a = this.fresh('slice_a');
                // BBCSDL resolves and checks the target before evaluating any
                // count expressions, then loads its string before the RHS.
                this.emit(`cb_slice_target(${p});`);
                this.emit(`int32_t ${a} = cb_slice_parameter(${this.expression(s.a)});`);
                let b = '0';
                if (s.b) {
                    b = this.fresh('slice_b');
                    this.emit(`int32_t ${b} = cb_slice_parameter(${this.expression(s.b)});`);
                }
                const rhs = this.expression(s.value);
                this.emit(`cb_slice_assign(${p}, ${s.mode}, ${a}, ${b}, ${s.b ? 1 : 0}, ${rhs});`);
                break;
            }
            case 'dim':
                for (const v of s.variables) {
                    const name = this.name(v),
                        dims = v.indices.map(x => {
                            const value = this.expression(x), bound = this.fresh('bound');
                            this.emit(`int32_t ${bound} = cb_dimension_bound(${value});`);
                            return bound;
                        });
                    const b = this.fresh('bounds');
                    this.emit(`int32_t ${b}[] = {${dims.join(', ')}};`);
                    this.emit(`${this.definition ? 'cb_dimension_scoped(&cb_scope, ' : 'cb_dimension('}&${name}, ${variableKind(v.name)}, ${dims.length}, ${b});`);
                }
                break;
            case 'local':
                for (const v of s.variables) {
                    const n = this.name(v);
                    this.emit(
                        v.indices === null
                            ? `cb_local(&cb_scope, &${n});`
                            : `cb_local_array(&cb_scope, &${n});`
                    );
                }
                break;
            case 'procedure':
                this.call(s);
                break;
            case 'print': {
                const savedWidth = this.fresh('print_width');
                this.emit(`unsigned int ${savedWidth} = cb_print_width;`);
                this.emit('cb_print_begin();');
                let hex = false;
                for (const item of s.items) {
                    if (item.kind === 'hex') hex = true;
                    else if (item.kind === 'value') {
                        const v = this.expression(item.value);
                        this.emit(`cb_print(${v}, ${hex ? 1 : 0});`);
                    } else {
                        if (['semicolon', 'comma'].includes(item.kind)) hex = false;
                        this.emit(`cb_print_${item.kind}();`);
                    }
                }
                if (s.items.at(-1)?.kind !== 'semicolon') this.emit('cb_newline();');
                this.emit(`cb_print_width = ${savedWidth};`);
                break;
            }
            case 'input': {
                if (s.variables.some((variable) => this.mayInput(variable.indices)))
                    this.error(
                        'INPUT invoked by a subscript function would re-enter the interpreter input buffer; evaluate the index in a preceding statement',
                        s.t,
                        'reentrant-input'
                    );
                const prompt = s.prompt
                    ? this.expression(s.prompt)
                    : 'cb_string_value((const unsigned char *)"",0)';
                this.emit(`cb_input_begin(${prompt}, ${s.question ? 1 : 0}, ${s.lineMode ? 1 : 0});`);
                for (const v of s.variables) {
                    const p = this.pointer(v);
                    this.emit(`cb_set(${p}, cb_input(${variableKind(v.name)}));`);
                }
                this.emit('cb_input_end();');
                break;
            }
            case 'if': {
                const v = this.expression(s.condition);
                if (s.physicalEmptyThen) this.emit(`(void)cb_truth(${v});`);
                this.emit(`if (${s.physicalEmptyThen ? '1' : `cb_truth(${v})`}) {`);
                this.indent++;
                this.block(s.yes);
                this.indent--;
                if (s.no.length) {
                    this.emit('} else {');
                    this.indent++;
                    this.block(s.no);
                    this.indent--;
                }
                this.emit('}');
                break;
            }
            case 'inline-if': {
                const endLabel = this.fresh('endif_line'),
                    nextLabels = s.clauses.map((_, i) => (i + 1 < s.clauses.length ? this.fresh('else_line') : endLabel)),
                    used = new Set(),
                    prevTarget = this.inlineFalseTarget,
                    prevUsed = this.inlineUsedLabels;
                this.inlineUsedLabels = used;
                try {
                    for (let i = 0; i < s.clauses.length; i++) {
                        const reachable = i === 0 || used.has(nextLabels[i - 1]);
                        if (i > 0 && reachable) this.emit(`${nextLabels[i - 1]}:;`);
                        if (!reachable) {
                            this.emit('if (0) {');
                            this.indent++;
                        }
                        this.inlineFalseTarget = nextLabels[i];
                        this.block(s.clauses[i]);
                        if (i + 1 < s.clauses.length) {
                            this.emit(`goto ${endLabel};`);
                            if (reachable) used.add(endLabel);
                        }
                        if (!reachable) {
                            this.indent--;
                            this.emit('}');
                        }
                    }
                    if (used.has(endLabel)) this.emit(`${endLabel}:;`);
                } finally {
                    this.inlineFalseTarget = prevTarget;
                    this.inlineUsedLabels = prevUsed;
                }
                break;
            }
            case 'inline-if-guard': {
                const v = this.expression(s.condition);
                this.inlineUsedLabels.add(this.inlineFalseTarget);
                this.emit(`if (!cb_truth(${v})) goto ${this.inlineFalseTarget};`);
                break;
            }
            case 'for': {
                const p = this.pointer(s.variable),
                    start = this.expression(s.start);
                this.emit(`cb_set(${p}, ${start});`);
                const end = this.expression(s.end);
                // BBCSDL checks TO before it parses/evaluates STEP. A STEP
                // function must not run after a TO type failure.
                this.emit(`(void)cb_number(${end});`);
                const step = this.expression(s.step),
                    label = this.fresh('exit_for');
                this.emit(`cb_for_validate(${end}, ${step});`);
                this.emit('{');
                this.indent++;
                this.emit('for (;;) {');
                this.indent++;
                this.loops.push({kind: 'for', variable: s.variable.name, label, depth: this.loops.length + 1});
                this.block(s.body);
                this.loops.pop();
                this.emit(`cb_line = ${s.nextLine};`);
                this.emit(`if (!cb_for_next(${p}, ${end}, ${step})) break;`);
                this.indent--;
                this.emit('}');
                this.indent--;
                this.emit('}');
                this.emit(`${label}:;`);
                break;
            }
            case 'while':
            case 'repeat': {
                const label = this.fresh(`exit_${s.kind}`);
                this.emit('for (;;) {');
                this.indent++;
                if (s.kind === 'while') {
                    this.emit(`cb_line = ${s.t.line};`);
                    const c = this.expression(s.condition);
                    this.emit(`if (!cb_truth(${c})) break;`);
                }
                this.loops.push({kind: s.kind, label, depth: this.loops.length + 1});
                this.block(s.body);
                this.loops.pop();
                if (s.kind === 'repeat') {
                    this.emit(`cb_line = ${s.untilLine};`);
                    const c = this.expression(s.condition);
                    this.emit(`if (cb_truth(${c})) break;`);
                }
                this.indent--;
                this.emit('}');
                this.emit(`${label}:;`);
                break;
            }
            case 'exit': {
                const loop = this.loops.findLast((l) => l.kind === s.loop && (!s.variable || l.variable === s.variable.name));
                if (!loop) this.error(`EXIT ${s.loop.toUpperCase()} outside that loop`, s.t, 'syntax');
                for (const value of this.caseValues)
                    if (value.depth >= loop.depth) this.emit(`cb_release(${value.name});`);
                this.emit(`goto ${loop.label};`);
                break;
            }
            case 'case': {
                const value = this.expression(s.value),
                    matched = this.fresh('matched');
                this.emit(`int ${matched} = 0;`);
                this.caseValues.push({name: value, depth: this.loops.length});
                for (const branch of s.branches) {
                    this.emit(`if (!${matched}) {`);
                    this.indent++;
                    const hit = this.fresh('hit');
                    this.emit(`int ${hit} = 0;`);
                    for (const match of branch.values) {
                        this.emit(`if (!${hit}) {`);
                        this.indent++;
                        const v = this.expression(match);
                        this.emit(`${hit} = cb_equal(${value}, ${v});`);
                        this.emit(`cb_release(${v});`);
                        this.indent--;
                        this.emit('}');
                    }
                    this.emit(`if (${hit}) {`);
                    this.indent++;
                    this.emit(`${matched} = 1;`);
                    this.block(branch.body);
                    this.indent--;
                    this.emit('}');
                    this.indent--;
                    this.emit('}');
                }
                if (s.otherwise.length) {
                    this.emit(`if (!${matched}) {`);
                    this.indent++;
                    this.block(s.otherwise);
                    this.indent--;
                    this.emit('}');
                }
                this.caseValues.pop();
                this.emit(`cb_release(${value});`);
                break;
            }
            case 'return': {
                const value = s.value ? this.expression(s.value) : null;
                for (const item of this.caseValues) this.emit(`cb_release(${item.name});`);
                this.restoreCall();
                this.emit(value ? `return ${value};` : 'return;');
                break;
            }
            case 'end':
                this.emit('exit(0);');
                break;
            case 'quit': {
                const constant = literalInteger(s.value);
                if (constant !== null && constant >= -9223372036854775808n &&
                    constant <= 9223372036854775807n && BigInt.asIntN(32, constant) < -257n)
                    this.error('QUIT statuses below -257 after signed-32 conversion use interpreter internals and are outside the compiled subset',
                        s.value.t, 'unsupported-quit-code');
                const v = this.expression(s.value);
                this.emit(`cb_quit(${v});`);
                break;
            }
            case 'error': {
                const constant = literalInteger(s.code);
                if (constant !== null && constant >= -9223372036854775808n &&
                    constant <= 9223372036854775807n && BigInt.asIntN(32, constant) > 256n)
                    this.error('positive ERROR codes above 256 use interpreter internals and are outside the compiled subset',
                        s.code.t, 'unsupported-error-code');
                const code = this.fresh('error_code');
                // Keep integer values exact on binary64 targets, and perform
                // the checked conversion before any message FN side effects.
                this.emit(`int32_t ${code} = cb_as_int32(${this.expression(s.code)});`);
                this.emit(`if (${code} > 256) cb_fail("positive ERROR codes above 256 are outside the compiled subset");`);
                const value = this.expression(s.value);
                this.emit(`cb_basic_error(${code}, ${value});`);
                break;
            }
            default:
                throw new Error(`unknown statement node ${s.kind}`);
        }
    }
    build(main) {
        this.emit('static void cb_program(void) {');
        this.indent++;
        this.block(main);
        this.indent--;
        this.emit('}');
        for (let i = 0; i < this.parser.definitions.length; i++) {
            const def = this.parser.definitions[i];
            this.definition = def;
            const isFn = def.name.startsWith('FN');
            this.emit(
                `static ${isFn ? 'cb_value' : 'void'} cb_function_${i}(${['cb_scope_record *cb_scope', ...def.params.flatMap((p, j) => [
                    `${p.array ? 'cb_array' : 'cb_value'} cb_arg_${j}`,
                    ...(p.returnParameter ? [`cb_var *cb_return_${j}`] : [])
                ])].join(', ')}) {`
            );
            this.indent++;
            if (def.params.some(parameter => parameter.returnParameter))
                this.emit('cb_scope_record *cb_parameter_scope = cb_scope;');
            // Actual values are staged left-to-right, then transferred in the
            // reference's reverse order. Scalar and array names are distinct.
            for (let j = def.params.length - 1; j >= 0; j--) {
                const p = def.params[j];
                const n = this.name(p);
                this.emit(`${p.array ? 'cb_bind_array' : 'cb_set'}(&${n}, cb_arg_${j});`);
            }
            def.params.forEach((parameter, index) => {
                if (parameter.returnParameter)
                    this.emit(`cb_preserve_return_target(cb_scope, cb_return_${index});`);
            });
            this.block(def.body);
            if (def.endLine !== undefined && def.params.some(parameter => parameter.returnParameter))
                this.emit(`cb_line = ${def.endLine};`);
            this.restoreCall();
            if (isFn) {
                this.emit('cb_fail("function reached its end without a result");');
                this.emit('return cb_number_value(0);');
            }
            this.indent--;
            this.emit('}');
        }
        const data = dataStates(this.parser);
        this.emit('static void cb_read_item(cb_var *target) {');
        this.indent++;
        this.emit('unsigned long saved_line = cb_line;');
        this.emit('switch (cb_data_pos) {');
        this.indent++;
        data.states.forEach((state, i) => {
            const record = data.records[state.record];
            this.emit(`case ${i}: {`);
            this.indent++;
            this.emit(`cb_line = ${record.line};`);
            if (state.invalid) this.emit('cb_fail("invalid DATA separator");');
            else {
                this.emit('if (target->kind == 2) {');
                this.indent++;
                this.emit(`cb_set(target, cb_string_value((const unsigned char *)${cstring(state.string)}, ${state.string.length}u));`);
                this.emit(`cb_data_pos = ${state.stringNext < 0 ? 'SIZE_MAX' : state.stringNext};`);
                this.indent--;
                this.emit('} else {');
                this.indent++;
                if (state.expression) {
                    const value = this.expression(state.expression);
                    this.emit(`cb_set(target, ${value});`);
                    this.emit(`cb_data_pos = ${state.numericNext < 0 ? 'SIZE_MAX' : state.numericNext};`);
                } else this.emit('cb_fail("invalid numeric DATA expression");');
                this.indent--;
                this.emit('}');
            }
            this.emit('cb_line = saved_line;');
            this.emit('return;');
            this.indent--;
            this.emit('}');
        });
        this.emit('default: cb_fail("out of DATA");');
        this.indent--;
        this.emit('}');
        this.indent--;
        this.emit('}');
        this.emit('static void cb_restore_line(uint16_t target) {');
        this.indent++;
        this.emit('switch (target) {');
        this.indent++;
        for (const line of this.prepared.lines) {
            const next = data.records.findIndex(record => record.basicLine >= line.basicLine);
            this.emit(`case ${line.basicLine}: cb_data_pos = ${next < 0 ? 'SIZE_MAX' : data.starts[next]}; return;`);
        }
        this.emit('default: cb_fail("no such line");');
        this.indent--;
        this.emit('}');
        this.indent--;
        this.emit('}');
        const declarations = [...this.variables]
            .map(
                ([name, c]) =>
                    `static cb_var ${c} = {${variableKind(name)}, ${/^(?:[A-Z]|@)%$/.test(name) ? 1 : 0}, {0, 0, NULL, ${[1, 4, 5].includes(variableKind(name)) ? 1 : 0}, 0}};`
            )
            .concat([...this.arrays].map(([, c]) => `static cb_array ${c} = {0, 0, 0, NULL, NULL};`));
        declarations.push('static size_t cb_data_pos = 0;',
            'static void cb_read_item(cb_var *target);',
            'static void cb_restore_line(uint16_t target);');
        const prototypes = this.parser.definitions.map(
            (d, i) =>
                `static ${d.name.startsWith('FN') ? 'cb_value' : 'void'} cb_function_${i}(${['cb_scope_record *', ...d.params.flatMap(p => [
                    p.array ? 'cb_array' : 'cb_value', ...(p.returnParameter ? ['cb_var *'] : [])
                ])].join(', ')});`
        );
        return [
            ...declarations,
            ...prototypes,
            ...this.lines,
            'int main(void) { cb_platform_init(); cb_program(); return 0; }',
            ''
        ].join('\n');
    }
}

/** Parse once for CrispBASIC's independent target code generators. */
export function parseCompilerSource(source, {filename = 'main.bas'} = {}) {
    const prepared = prepareSource(source, {filename});
    const discovery = new Parser(prepared);
    discovery.sequence();
    const functionTypes = inferFunctionTypes(discovery.definitions);
    const parser = new Parser(prepared, {functionTypes}),
        main = parser.sequence();
    if (parser.pendingNext?.length)
        parser.error(
            'NEXT contains variables without enclosing FOR loops',
            parser.pendingNext[0].t,
            'syntax'
        );
    if (parser.token.kind !== 'eof') parser.error(`unexpected ${parser.token.value}`, parser.token, 'syntax');
    const checkedTypes = inferFunctionTypes(parser.definitions);
    for (const def of parser.definitions)
        if (checkedTypes.get(def.name) !== functionTypes.get(def.name))
            parser.error('FN return type changes with expression boundaries; use an explicitly typed variable or the interpreter',
                def.t, 'ambiguous-function-boundary');
    return {prepared, parser, main};
}

/** Compile without invoking a C toolchain. The returned C99 translation unit
 * contains generated statements and a small independent support runtime. */
export function compileSource(
    source,
    {
        filename = 'main.bas',
        target = 'native',
        numericProfile = isCompactTarget(target) ? 'portable-integer' : target === 'native' ? 'native-bbcsdl' : 'binary64'
    } = {}
) {
    if (numericProfile === 'portable-integer') {
        const parsed = parseCompilerSource(source, {filename});
        if (parsed.parser.graphicsToken)
            parsed.parser.error('interactive graphics require a wasm32-wasi or wasm32-brickwright application and a graphics host',
                parsed.parser.graphicsToken, 'unsupported-graphics-target');
        return generateCompactC({...parsed, target, numericProfile});
    }
    if (isCompactTarget(target)) throw new TypeError(`${target} requires the explicitly bounded portable-integer numeric profile`);
    const platform = compilerPlatform(target);
    if (!['native-bbcsdl', 'binary64', 'extended'].includes(numericProfile))
        throw new TypeError(`unknown numeric profile ${numericProfile}`);
    if (target !== 'native' && numericProfile !== 'binary64')
        throw new TypeError('board targets require the binary64 numeric profile');
    const {prepared, parser, main} = parseCompilerSource(source, {filename});
    if (parser.graphicsToken && !['wasm32-wasi', 'wasm32-brickwright'].includes(target))
        parser.error('interactive graphics require a wasm32-wasi or wasm32-brickwright application and a graphics host',
            parser.graphicsToken, 'unsupported-graphics-target');
    const generator = new Generator(prepared, parser, target, numericProfile),
        body = generator.build(main);
    // MinGW can default to UCRT stdio even with -std=c99. The profiles that
    // pass real long doubles must select its matching formatter before headers.
    // Explicit binary64 retains its existing stdio contract.
    const mingwStdio = numericProfile === 'binary64' ? '' : [
        '#if defined(__MINGW32__)' + (numericProfile === 'native-bbcsdl'
            ? ' && !defined(__arm__) && !defined(__aarch64__) && !defined(__EMSCRIPTEN__)' : ''),
        '#ifndef __USE_MINGW_ANSI_STDIO',
        '#define __USE_MINGW_ANSI_STDIO 1',
        '#elif (__USE_MINGW_ANSI_STDIO + 0) == 0',
        '#error "CrispBASIC long double profiles require MinGW ANSI stdio; do not disable __USE_MINGW_ANSI_STDIO"',
        '#endif', '#endif', ''
    ].join('\n');
    const prelude = `/* Generated by CrispBASIC's independent C99 compiler.\n * Source: ${filename.replace(/[\r\n*\/]/g, '_')}\n * The generated program does not contain or invoke a BASIC interpreter.\n */\n${mingwStdio}#include <stdint.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n#include <math.h>\n#include <float.h>\n#include <limits.h>\n#include <stddef.h>\nstatic unsigned long cb_line;\nstatic void cb_fail(const char *message);\n`;
    const numeric = `\n${parser.graphicsToken ? '#define CB_GRAPHICS_HOST 1\n' : ''}${parser.parameterArrays.size || parser.hasReturnParameters ? '#define CB_ARRAY_REFERENCES 1\n' : ''}${parser.hasReturnParameters ? '#define CB_RETURN_PARAMETERS 1\n' : ''}#define CB_FATAL_ERROR_CODE ${numericProfile === 'binary64' ? 255 : 512}
${numericProfile === 'binary64' ? '#define CB_REAL_BINARY64 1' : numericProfile === 'native-bbcsdl' ? '#if defined(__arm__) || defined(__aarch64__) || defined(__EMSCRIPTEN__)\n#define CB_REAL_BINARY64 1\n#endif\n#if defined(__aarch64__)\n#define CB_NATIVE_AARCH64 1\n#elif defined(__arm__)\n#define CB_NATIVE_ARMV7 1\n#endif' : ''}
#ifdef CB_REAL_BINARY64
#if FLT_RADIX != 2 || DBL_MANT_DIG != 53 || DBL_MIN_EXP != -1021 || DBL_MAX_EXP != 1024
#error "CrispBASIC binary64 profile requires IEEE binary64 double; AVR builds need -mdouble=64 -mlong-double=64 and matching avr-libc"
#endif
typedef char cb_binary64_requires_8_byte_double[(sizeof(double) == 8) ? 1 : -1];
typedef double cb_real;
#else
typedef long double cb_real;
#endif
`;
    return {
        c:
            prelude +
            numeric +
            platform +
            '\n' +
            runtime.replace(/\blong double\b/g, 'cb_real') +
            '\n' +
            body.replace(/\blong double\b/g, 'cb_real'),
        sourceMap: prepared.sourceMap,
        diagnostics: [],
        metadata: {
            compiler: 'crispbasic-c99',
            target,
            filename,
            independentImplementation: true,
            interpreterEmbedded: false,
            numericProfile,
            ...(parser.graphicsToken ? {graphicsHostABI: 1} : {}),
            variables: generator.variables.size,
            arrays: generator.arrays.size,
            procedures: parser.definitions.length
        }
    };
}
