// SPDX-License-Identifier: BSD-3-Clause
// Original BASIC-to-C compiler. This frontend does not use the BBCSDL parser,
// evaluator or tokenizer, or any third-party BASIC compiler implementation.
import {prepareSource, SourceError} from '../source.mjs';
import {compilerPlatform} from './platform.mjs';
import runtime, {fileIORuntime, debugRuntime} from './runtime.mjs';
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
        'TIME$',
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
        'REPORT$',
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
            // In numeric DATA a leading point is a real literal even with no
            // digits. Consume its exponent and sign so READ resumes at the
            // original separator; string READ still uses the unmodified text.
            const numberPattern = dataExpression && ch === '.'
                ? /^\.\d*(?:E[+-]?\d*)?/
                : /^(?:\d+(?:\.\d*)?|\.\d+)(?:E[+-]?\d+)?/;
            const number = numberPattern.exec(text.slice(i));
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
            const op = /^(?:>>>|>>|<<|<=|=<|>=|=>|<>|><|==|\+=|-=|\*=|\/=|\^=|[+\-*/^=<>(),:;~'!?\[\]$|@#{}.])/.exec(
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
        'ERROR', 'LOCAL', 'DATA', 'READ', 'RESTORE', 'INPUT', 'ON', 'GOTO', 'GOSUB']);
    const flush = () => {
        const marker = group.find(t => t.kind === 'continuation');
        if (marker) {
            const exponent = group.find(t => t.incompleteExponent);
            if (exponent)
                throw new CompileError('a decimal exponent must be complete before a continuation boundary',
                    exponent, prepared.filename, 'unsupported-continuation');
            const control = group.find(t => t.kind === 'keyword' && controls.has(t.value));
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
                if (before?.kind === 'name' && after?.kind === 'operator' && ['(', '{'].includes(after.value))
                    throw new CompileError(`a name and its opening ${after.value === '(' ? 'parenthesis' : 'brace'} must be on the same physical line`,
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
    if (node.kind === 'string' || node.kind === 'report-string' || node.kind === 'time-string' || (node.kind === 'file-query' && node.op === 'GET$')) return STRING_RESULT;
    if (['number', 'constant', 'err-code', 'err-line', 'graphics-width', 'file-open', 'file-query'].includes(node.kind)) return NUMBER_RESULT;
    if (node.kind === 'array-query' || node.kind === 'struct-array-query') return NUMBER_RESULT;
    if (node.kind === 'array-reduce')
        return node.name === 'SUM' && node.variable.name.endsWith('$') ? STRING_RESULT : NUMBER_RESULT;
    if (['builtin', 'variable', 'struct-member', 'graphics-value'].includes(node.kind))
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
    constructor(prepared, {dataExpression = false, functionTypes = null, allowFileIO = false} = {}) {
        this.tokens = tokenize(prepared, {dataExpression});
        this.hasContinuations = this.tokens.some(t => t.continued);
        this.dataExpression = dataExpression;
        this.functionTypes = functionTypes;
        this.allowFileIO = allowFileIO;
        this.prepared = prepared;
        this.i = 0;
        this.filename = prepared.filename;
        this.definitions = [];
        this.dataEntries = [];
        this.numericDataRead = false;
        this.localizedArrays = new Set();
        this.parameterArrays = new Set();
        this.hasReturnParameters = false;
        this.hasReturnArrayParameters = false;
        this.hasPrivateBindings = false;
        this.hasArrayExpressions = false;
        this.hasGosub = false;
        this.hasErrorTrapping = false;
        this.hasStructs = false;
        this.maxStructArrayDimensions = 0;
        this.hasFileIO = false;
        this.timeStringToken = null;
        this.seenLines = new Set();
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
    claimLineEntry(tok) {
        if (tok && tok.basicLine !== undefined && !this.seenLines.has(tok.basicLine)) {
            this.seenLines.add(tok.basicLine);
            return tok.basicLine;
        }
        return undefined;
    }
    separators(out = null) {
        while (this.is(':') || this.is('\n')) {
            const tok = this.tokens[this.i++];
            if (tok.value === '\n' && out) {
                const entry = this.claimLineEntry(tok);
                if (entry !== undefined) out.push({kind: 'noop', lineEntry: entry, t: tok});
            }
        }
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
            const end = this.expect(')');
            query.endLine = end.line;
            query.endBasicLine = end.basicLine;
            return query;
        }
        if (this.token.kind === 'name' && this.tokens[this.i + 1]?.value === '{') {
            if (this.tokens[this.i + 2]?.value === '(' && this.tokens[this.i + 3]?.value === ')' &&
                this.tokens[this.i + 4]?.value === '}') {
                const nameTok = this.token;
                const close = this.tokens[this.i + 4];
                this.i += 5;
                this.hasStructs = true;
                let axis = null;
                // As with ordinary arrays, only an immediately adjacent comma
                // belongs to DIM; a separated comma remains a PRINT/list item.
                if (this.is(',') && this.token.line === close.line && this.token.column === close.column + 1) {
                    this.i++;
                    axis = this.expression();
                }
                const end = this.tokens[this.i - 1];
                return {kind: 'struct-array-query', name: nameTok.value, operand: nameTok, axis,
                    endLine: end.line, endBasicLine: end.basicLine, close, t};
            }
            this.error('DIM(struct{}) raw byte-size layout is unsupported', t, 'forbidden-feature');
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
            return {...variable, reductionWrapped: true};
        }
        return this.wholeArrayOperand();
    }
    parseStructFields() {
        const fields = [];
        if (!this.is('}')) {
            do {
                const ft = this.token;
                if (ft.kind !== 'name' || /^(PROC|FN)/.test(ft.value))
                    this.error('expected a structure member name', ft, 'syntax');
                this.i++;
                if (this.take('{')) {
                    if (this.take('}')) {
                        this.expect('=');
                        fields.push({kind: 'substruct', name: ft.value, fields: null,
                            proto: this.checkStructLayoutCalls(this.parseStructRef()), t: ft});
                    } else {
                        fields.push({kind: 'substruct', name: ft.value, fields: this.parseStructFields(), proto: null, t: ft});
                    }
                } else if (this.take('(')) {
                    const bounds = this.list(')', () => this.checkStructLayoutCalls(this.expression()));
                    if (!bounds.length) this.error('structure array members require dimension bounds', ft, 'syntax');
                    fields.push({kind: 'array', name: ft.value, varKind: variableKind(ft.value), bounds, t: ft});
                } else {
                    fields.push({kind: 'scalar', name: ft.value, varKind: variableKind(ft.value), t: ft});
                }
            } while (this.take(','));
        }
        this.expect('}');
        return fields;
    }
    checkStructLayoutCalls(node) {
        // BBCSDL constructs member metadata while evaluating these expressions.
        // Even a constant FN can disturb that construction state. Keep this
        // boundary local to member bounds and nested prototype indices: outer
        // structure-array bounds and top-level prototype indices remain valid.
        const visit = value => {
            if (!value || typeof value !== 'object') return;
            if (value.kind === 'call')
                this.error('FN calls inside structure member declarations are outside the compiled subset; compute the bound or prototype index before DIM',
                    value.t, 'unsupported-structure-layout-call');
            for (const [key, child] of Object.entries(value)) if (key !== 't') visit(child);
        };
        visit(node);
        return node;
    }
    parseStructRef() {
        const t = this.token;
        if (t.kind !== 'name' || /^(PROC|FN)/.test(t.value))
            this.error('expected a structure reference', t, 'syntax');
        this.i++;
        const node = this.parseStructAccess(t);
        if (node.kind !== 'struct-ref')
            this.error('expected a structure reference ending with {}', t, 'syntax');
        return node;
    }
    parseStructAccess(nameTok) {
        this.hasStructs = true;
        let baseIndices = null;
        if (this.take('{')) {
            if (this.take('(')) {
                if (this.take(')')) {
                    this.expect('}');
                    if (!this.is('.'))
                        return {kind: 'struct-array-ref', base: nameTok.value, t: nameTok};
                    this.error('structure array subscript cannot be empty', nameTok, 'syntax');
                }
                baseIndices = this.list(')', () => this.expression());
                if (!baseIndices.length) this.error('structure array subscript cannot be empty', nameTok, 'syntax');
            }
            this.expect('}');
            if (!this.is('.'))
                return {kind: 'struct-ref', base: nameTok.value, baseIndices, path: [], t: nameTok};
        }
        const path = [];
        while (this.take('.')) {
            const ft = this.token;
            if (ft.kind !== 'name' || /^(PROC|FN)/.test(ft.value))
                this.error('expected a structure member name after .', ft, 'syntax');
            this.i++;
            if (this.take('{')) {
                this.expect('}');
                path.push(ft.value);
                if (!this.is('.'))
                    return {kind: 'struct-ref', base: nameTok.value, baseIndices, path, t: nameTok};
            } else if (this.is('.')) {
                path.push(ft.value);
            } else {
                const indices = this.take('(') ? this.list(')', () => this.expression()) : null;
                if (indices?.length === 0)
                    this.error('whole-array structure member expressions are outside the compiled subset', ft, 'unsupported-array-expression');
                return {kind: 'struct-member', base: nameTok.value, baseIndices, path, field: ft.value, indices, name: ft.value, t: ft};
            }
        }
        this.error('incomplete structure member reference', nameTok, 'syntax');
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
        if (t.kind === 'name' && !/^(PROC|FN)/.test(t.value) &&
            open?.kind === 'operator' && (open.value === '{' || open.value === '.')) {
            const saved = this.i;
            this.i++;
            const node = this.parseStructAccess(t);
            if ((node.kind === 'struct-ref' || node.kind === 'struct-array-ref') && (this.is(',') || this.is(')'))) return node;
            this.i = saved;
        }
        const argument = this.expression();
        // RETURN actuals are writable names (possibly subscripted), not
        // arbitrary expressions that happen to reduce to a variable node.
        return {...argument, callLvalue: (argument.kind === 'variable' || argument.kind === 'struct-member') && argument.t === t,
            callEndLine: this.tokens[this.i - 1].line};
    }
    graphics(t) {
        this.graphicsToken ??= t;
    }
    arrayAssignment(variable, op, t) {
        // Array operands are staged in destination storage type from left to
        // right. Scalar operands retain their normal precedence above the
        // preceding array operator, so b()+2*3 and b()+c()*3 differ.
        const operations = [], strings = variable.name.endsWith('$');
        const arrayAt = index => {
            const name = this.tokens[index], open = this.tokens[index + 1], close = this.tokens[index + 2];
            return name?.kind === 'name' && !/^(PROC|FN)/.test(name.value) &&
                open?.value === '(' && close?.value === ')';
        };
        let operation = '=';
        for (;;) {
            const at = this.token, negate = operation === '=' && this.is('-') && arrayAt(this.i + 1);
            if (arrayAt(this.i) || negate) {
                if (negate) this.i++;
                const array = this.wholeArrayOperand();
                if (!negate && operation === '=' && this.take('.')) {
                    if (!arrayAt(this.i))
                        this.error('matrix dot product requires a named whole-array right operand', this.token, 'unsupported-array-expression');
                    const rhs = this.wholeArrayOperand();
                    operations.push({op: '.', left: array, right: rhs, t: at, endLine: this.token.line});
                } else {
                    operations.push({op: negate ? '-' : operation, array, t: at, endLine: this.token.line});
                }
            } else {
                let value = strings ? this.primary(true)
                    : ['OR', 'EOR'].includes(operation) ? this.expr1(true)
                    : operation === 'AND' ? this.expr3(true)
                    : ['+', '-'].includes(operation) ? this.expr4(true) : this.expr5(true);
                if (this.token.continuedBefore) value = {...value, afterLine: this.token.line};
                operations.push({op: operation, value, firstOnly: this.is(','), t: at, endLine: this.token.line});
            }
            if (!['+', '-', '*', '/', '^', 'AND', 'DIV', 'EOR', 'MOD', 'OR'].some(value => this.is(value))) break;
            operation = this.tokens[this.i++].value;
        }
        if (!this.endStatement() && !this.is(','))
            this.error('array expressions support named arrays and scalar operands; matrix products and array comparisons are outside the compiled subset',
                this.token, 'unsupported-array-expression');
        const values = [], commas = [];
        let comma;
        while ((comma = this.take(','))) { commas.push(comma); values.push(this.expression()); }
        if (op === '=' && operations.length === 1 && operations[0].op === '=' && operations[0].value)
            return {kind: 'array-assign', variable, values: [operations[0].value, ...values], commas, t};
        this.hasArrayExpressions = true;
        return {kind: 'array-expression-assign', variable, op, operations, values, commas, t};
    }
    primary(arrayInitializer = false) {
        const t = this.token;
        if (this.is('SPC') || this.is('TAB'))
            this.error('SPC and TAB are supported only as PRINT formatting items', t, 'unsupported-print-format');
        if (t.kind === 'keyword' && fileIOKeywords.has(t.value) && !this.allowFileIO)
            this.error(fileIODiagnostic, t, 'unsupported-file-io');
        if (this.allowFileIO && (this.take('OPENIN') || this.take('OPENOUT') || this.take('OPENUP'))) {
            this.hasFileIO = true;
            const mode = t.value === 'OPENIN' ? 0 : t.value === 'OPENOUT' ? 1 : 2;
            const path = this.primary();
            return {kind: 'file-open', mode, path, t};
        }
        if (this.allowFileIO && (this.take('BGET') || this.take('EOF') || this.take('EXT') || this.take('PTR'))) {
            this.hasFileIO = true;
            this.expect('#');
            return {kind: 'file-query', op: t.value, ch: this.primary(), t};
        }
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
            if (this.dataExpression && !this.is(')'))
                return {kind: 'data-error', message: 'Missing )', before: [inner], t: this.token};
            this.expect(')');
            return inner;
        }
        if (t.kind === 'number' || t.kind === 'string') {
            this.i++;
            return {kind: t.kind, value: t.value, t};
        }
        if (t.kind === 'keyword' && t.value === 'TIME$') {
            this.i++;
            this.timeStringToken ??= t;
            return {kind: 'time-string', t};
        }
        if (t.kind === 'keyword' && ['TRUE', 'FALSE', 'PI', 'TIME', 'COUNT'].includes(t.value)) {
            this.i++;
            return {kind: 'constant', value: t.value, t};
        }
        if (this.take('ERR')) { this.hasErrorTrapping = true; return {kind: 'err-code', t}; }
        if (this.take('ERL')) { this.hasErrorTrapping = true; return {kind: 'err-line', t}; }
        if (this.take('REPORT$')) { this.hasErrorTrapping = true; return {kind: 'report-string', t}; }
        if (this.take('WIDTH')) {
            if (this.take('(')) {
                this.graphics(t);
                const text = this.expression();
                const end = this.expect(')');
                return {kind: 'graphics-width', text, endLine: end.line, t};
            }
            return {kind: 'constant', value: 'WIDTH', t};
        }
        if (this.take('POS') || this.take('VPOS')) {
            this.graphics(t);
            return {kind: 'graphics-value', name: t.value, operation: t.value === 'POS' ? 13 : 14,
                args: [], endLine: t.line, t};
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
            if (this.allowFileIO && t.value === 'GET$' && this.take('#')) {
                this.hasFileIO = true;
                return {kind: 'file-query', op: 'GET$', ch: this.primary(), t};
            }
            this.graphics(t);
            if (this.is('#'))
                this.error('compiled GET and GET$ support keyboard and screen queries only; file forms are outside this interface', t,
                    'unsupported-graphics-form');
            if (this.take('(')) {
                const x = this.expression();
                this.expect(',');
                const y = this.expression();
                const end = this.expect(')');
                return {kind: 'graphics-value', name: t.value, operation: 15,
                    args: [x, y], endLine: end.line, t};
            }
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
        if (this.take('MOD')) {
            const variable = this.arrayReductionOperand();
            return {kind: 'array-reduce', name: 'MOD', variable, endLine: this.tokens[this.i - 1].line, t};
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
            if (!this.dataExpression && !t.value.startsWith('FN') && (this.is('{') || this.is('.'))) {
                const node = this.parseStructAccess(t);
                if (node.kind === 'struct-ref')
                    this.error('structure raw memory addresses are unsupported', t, 'forbidden-feature');
                if (node.kind === 'struct-array-ref')
                    this.error('whole structure-array values require a parameter or DIM query', t, 'forbidden-feature');
                return node;
            }
            const hasArgs = !!this.take('('),
                indexStartLine = hasArgs ? this.token.line : undefined,
                args = hasArgs ? this.list(')', () => !this.dataExpression && t.value.startsWith('FN')
                    ? this.callArgument() : this.expression()) : [];
            if (!this.dataExpression && t.value.startsWith('FN'))
                return {kind: 'call', name: t.value, args, endLine: this.tokens[this.i - 1].line, t};
            return {kind: 'variable', name: t.value, indices: hasArgs ? args : null, indexStartLine, t};
        }
        // Numeric DATA is interpreted only when READ executes. Keep a
        // malformed primary in the expression so earlier reads/arithmetic
        // retain their observable failures before this syntax error.
        if (this.dataExpression) return {kind: 'data-error', message: 'Syntax error', before: [], t};
        this.error(`unsupported expression ${t.value}`, t);
    }
    checkExpressionBoundary(left) {
        if (this.functionTypes && expressionTypes(left, this.functionTypes) === (NUMBER_RESULT | STRING_RESULT))
            this.error('FN result may be a number or string here; use an explicitly typed variable or the interpreter',
                this.token, 'ambiguous-function-boundary');
    }
    expr5(arrayInitializer = false) {
        let left = this.primary(arrayInitializer);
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
    expr4(arrayInitializer = false) {
        let left = this.expr5(arrayInitializer);
        if (isStringExpr(left, this.functionTypes)) return left;
        while (this.is('*') || this.is('/') || this.is('MOD') || this.is('DIV')) {
            this.checkExpressionBoundary(left);
            const t = this.tokens[this.i++];
            left = {kind: 'binary', op: t.value, left, right: this.expr5(), t};
        }
        return left;
    }
    expr3(arrayInitializer = false) {
        let left = this.expr4(arrayInitializer);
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
    expr2(arrayInitializer = false) {
        const left = this.expr3(arrayInitializer);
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
    expr1(arrayInitializer = false) {
        let left = this.expr2(arrayInitializer);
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
    variable(allowTime = false, localArray = false, allowStruct = false, allowStructArray = false) {
        const t = this.token;
        if (allowTime && this.take('TIME')) return {kind: 'time', t};
        if (t.kind !== 'name' || /^(PROC|FN)/.test(t.value)) this.error('expected a static variable name', t);
        this.i++;
        if (this.is('{') || this.is('.')) {
            const node = this.parseStructAccess(t);
            if (node.kind === 'struct-ref' && !allowStruct)
                this.error('structure reference is not valid here', t, 'syntax');
            if (node.kind === 'struct-array-ref' && !allowStructArray)
                this.error('whole structure-array reference is not valid here', t, 'syntax');
            return node;
        }
        let indices = null, indexStartLine;
        if (this.take('(')) {
            indexStartLine = this.token.line;
            indices = this.list(')', () => this.expression());
        }
        if (indices?.length === 0 && !localArray)
            this.error('whole-array and dynamic-variable operations are unsupported', t, 'forbidden-feature');
        return {kind: 'variable', name: t.value, indices, indexStartLine, t};
    }
    sequence(stops = []) {
        const out = [];
        this.separators(out);
        while (this.token.kind !== 'eof' && !stops.includes(this.token.value) && !this.pendingNext?.length) {
            const entryLine = this.claimLineEntry(this.token);
            const statement = this.statement();
            if (entryLine !== undefined) statement.lineEntry = entryLine;
            out.push(statement);
            if (statement.kind !== 'noop' && !this.endStatement() && !stops.includes(this.token.value))
                this.error(`unexpected ${this.token.value} after statement`, this.token, 'syntax');
            if (this.pendingNext?.length) break;
            this.separators(out);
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
        const record = this.prepared.lines.find(line => line.line === t.line);
        if (record.text.slice(0, t.column - 1).trim())
            this.error('DEF must start its physical line so BBC BASIC can discover the definition', t,
                'definition-placement');
        const name = this.token;
        if (name.kind !== 'name' || !/^(PROC|FN)/.test(name.value))
            this.error('DEF requires a PROC or FN name', name, 'syntax');
        this.i++;
        const params = this.take('(') ? this.list(')', () => {
            const returnToken = this.take('RETURN');
            const start = this.i;
            const parameter = this.variable(false, true, true, true);
            if (parameter.kind === 'struct-ref') {
                if (returnToken || parameter.baseIndices || parameter.path.length)
                    this.error('structure parameters must be plain name{}', parameter.t, 'syntax');
                return {kind: 'variable', name: parameter.base, indices: null, struct: true, t: parameter.t};
            }
            if (parameter.kind === 'struct-array-ref') {
                if (returnToken)
                    this.error('structure array parameters must be plain name{()}', parameter.t, 'syntax');
                return {kind: 'variable', name: parameter.base, indices: null, structArray: true, t: parameter.t};
            }
            if (parameter.kind === 'struct-member')
                this.error('structure members cannot be formal parameters', parameter.t, 'syntax');
            if (returnToken) {
                parameter.returnParameter = true;
                this.hasReturnParameters = true;
                if (parameter.indices !== null)
                    this.hasReturnArrayParameters = true;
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
        if (new Set(params.map((p) => p.name + (p.array ? '()' : p.struct ? '{}' : p.structArray ? '{()}' : ''))).size !== params.length)
            this.error('duplicate parameter', name, 'syntax');
        // Executing DEF skips its physical record. Only a function whose
        // complete result is on that record is safe to pass through; a
        // multiline definition would execute its body outside a call frame.
        const reachable = !this.mainTerminated;
        if (reachable && (this.statementLevel !== 1 || !name.value.startsWith('FN') || !this.is('=')))
            this.error('reachable DEF requires a single-line FN result; multiline definitions must follow an unconditional top-level END, QUIT or ERROR',
                t, 'definition-fallthrough');
        const def = {kind: 'definition', name: name.value, params, body: [], t};
        this.context = def;
        let isSingleLineDef = false;
        if (this.take('=')) {
            if (name.value.startsWith('PROC')) this.error('a PROC cannot return a value', name, 'type');
            def.body = [{kind: 'return', value: this.expression(), t}];
            isSingleLineDef = this.tokens[this.i - 1].line === t.line && ['eol', 'eof'].includes(this.token.kind);
            if (reachable && !isSingleLineDef)
                this.error('a reachable single-line DEF FN result must end its physical line', t,
                    'definition-fallthrough');
        } else {
            this.separators();
            def.body = this.sequence(name.value.startsWith('PROC') ? ['ENDPROC'] : ['DEF']);
            if (name.value.startsWith('PROC')) {
                const endTok = this.expect('ENDPROC');
                def.endLine = endTok.line;
                def.endLineEntry = this.claimLineEntry(endTok);
            }
        }
        this.context = null;
        if (this.definitions.some((d) => d.name === def.name))
            this.error(`duplicate definition ${def.name}`, t, 'syntax');
        this.definitions.push(def);
        return {kind: 'noop', multilineDef: !isSingleLineDef, t};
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
        if (this.is('SPC') || this.is('TAB'))
            this.error('SPC and TAB are supported only as PRINT formatting items', t, 'unsupported-print-format');
        if (t.continued && !(t.kind === 'name' || (t.kind === 'keyword' && ['PRINT', 'LET', 'TIME', 'DIM'].includes(t.value))))
            this.error('continued statements are limited to assignments, PRINT, DIM and PROC calls', t, 'unsupported-continuation');
        if (t.kind === 'keyword' && fileIOKeywords.has(t.value) && !this.allowFileIO)
            this.error(fileIODiagnostic, t, 'unsupported-file-io');
        if (this.allowFileIO && this.take('CLOSE')) {
            this.hasFileIO = true;
            this.expect('#');
            return {kind: 'file-close', ch: this.primary(), t};
        }
        if (this.allowFileIO && this.take('BPUT')) {
            this.hasFileIO = true;
            this.expect('#');
            const ch = this.primary();
            this.expect(',');
            const value = this.expression();
            const noNewline = !!this.take(';');
            return {kind: 'file-bput', ch, value, noNewline, t};
        }
        if (this.allowFileIO && this.take('PTR')) {
            this.hasFileIO = true;
            this.expect('#');
            const ch = this.primary();
            this.expect('=');
            const pos = this.expression();
            return {kind: 'file-ptr-set', ch, pos, t};
        }
        if (forbidden.has(t.value)) this.error(forbidden.get(t.value), t, 'forbidden-feature');
        if (['[', ']', '!', '?', '$', '|', '*', '@'].includes(t.value))
            this.error(
                'assembler, indirection, dynamic variables and OS commands are forbidden',
                t,
                'forbidden-feature'
            );
        if (this.take('DEF')) {
            return this.definition(t);
        }
        if (this.take('PRINT')) {
            if (this.take('#')) {
                if (!this.allowFileIO) this.error(fileIODiagnostic, t, 'unsupported-file-io');
                this.hasFileIO = true;
                const ch = this.primary(), items = [];
                while (this.take(',')) items.push(this.expression());
                return {kind: 'file-print', ch, items, t};
            }
            const items = [];
            while (!this.endStatement()) {
                if (this.take(';')) items.push({kind: 'semicolon'});
                else if (this.take(',')) items.push({kind: 'comma'});
                else if (this.take("'")) items.push({kind: 'newline'});
                else if (this.take('~')) items.push({kind: 'hex'});
                else if (this.is('SPC')) {
                    const format = this.tokens[this.i++];
                    // SPC consumes a primary, not a complete expression. For
                    // example SPC n+1 prints n spaces followed by the value +1.
                    items.push({kind: 'spaces', args: [this.primary()], t: format});
                } else if (this.is('TAB')) {
                    const format = this.tokens[this.i++];
                    this.expect('(');
                    const args = [this.expression()];
                    if (this.take(',')) args.push(this.expression());
                    this.expect(')');
                    items.push({kind: 'tab', args, t: format});
                }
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
            if (this.take('ERROR')) {
                this.hasErrorTrapping = true;
                return {kind: 'restore-error', t};
            }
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
        if (this.take('ON')) {
            if (this.take('ERROR')) {
                this.hasErrorTrapping = true;
                if (this.take('OFF')) return {kind: 'on-error-off', t};
                const isLocal = !!this.take('LOCAL');
                if (isLocal && !this.context)
                    this.error('ON ERROR LOCAL is only valid inside PROC or FN', t, 'syntax');
                const handler = [];
                while (this.token.kind !== 'eol' && this.token.kind !== 'eof') {
                    if (this.take(':')) continue;
                    const stmt = this.statement();
                    handler.push(stmt);
                    if (!this.take(':')) {
                        if (stmt.kind !== 'noop' && !this.endStatement())
                            this.error(`unexpected ${this.token.value} after statement`, this.token, 'syntax');
                        break;
                    }
                }
                return {kind: 'on-error', isLocal, handler, t};
            }
            if (this.endStatement())
                return {kind: 'vdu-bytes', bytes: [23, 1, 1, 0, 0, 0, 0, 0, 0, 0], t};
            const selector = this.expression();
            if (this.take('GOTO') || this.take('GOSUB')) {
                const mode = this.tokens[this.i - 1].value === 'GOTO' ? 'goto' : 'gosub';
                if (mode === 'gosub') this.hasGosub = true;
                const targets = [];
                do {
                    targets.push(this.expression());
                } while (this.take(','));
                const statement = {kind: 'on-jump', mode, selector, targets, hasElse: this.is('ELSE'), t};
                if (!statement.hasElse || this.inInlineIf) return statement;
                const clauses = [[statement]];
                while (this.take('ELSE')) clauses.push(this.inlineClause(true));
                return {kind: 'inline-if', clauses, t};
            }
            const calls = [];
            do {
                const name = this.token;
                if (name.kind !== 'name' || !name.value.startsWith('PROC'))
                    this.error('computed ON supports GOTO, GOSUB or a list of statically named PROC calls; events remain outside the compiled subset', t);
                this.i++;
                const open = this.take('(');
                if (open && (open.column !== name.column + name.value.length || this.is(')')))
                    this.error('computed PROC arguments require adjacent nonempty parentheses; omit parentheses for a zero-argument call', open,
                        'unsupported-on-proc-form');
                const args = open ? this.list(')', () => this.callArgument()) : [];
                calls.push({kind: 'procedure', name: name.value, args, endLine: this.tokens[this.i - 1].line, t: name});
            } while (this.take(','));
            const statement = {kind: 'on-proc', selector, calls, hasElse: this.is('ELSE'), t};
            if (!statement.hasElse || this.inInlineIf) return statement;
            // BBC's ELSE belongs to the physical line. Share the existing
            // clause dispatcher so an enclosing IF or an IF inside the
            // fallback observes the same first-ELSE and chained-ELSE rules.
            const clauses = [[statement]];
            while (this.take('ELSE')) clauses.push(this.inlineClause(true));
            return {kind: 'inline-if', clauses, t};
        }
        if (this.take('GOTO') || this.take('GOSUB')) {
            const kind = t.value === 'GOTO' ? 'goto' : 'gosub';
            if (kind === 'gosub') this.hasGosub = true;
            return {kind, target: this.expression(), t};
        }
        if (this.take('RETURN')) {
            this.hasGosub = true;
            return {kind: 'gosub-return', target: this.endStatement() ? null : this.expression(), t};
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
            const left = this.variable(false, true, true);
            this.expect(',');
            const right = this.variable(false, true, true);
            if (left.kind === 'struct-ref' || right.kind === 'struct-ref') {
                if (left.kind !== 'struct-ref' || right.kind !== 'struct-ref')
                    this.error('SWAP requires matching structure references', t, 'type');
                return {kind: 'swap-struct', left, right, t};
            }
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
            if (this.take('#')) {
                if (!this.allowFileIO) this.error(fileIODiagnostic, t, 'unsupported-file-io');
                this.hasFileIO = true;
                const ch = this.primary(), variables = [];
                while (this.take(',')) variables.push(this.variable());
                return {kind: 'file-input', ch, variables, t};
            }
            const lineMode = !!this.take('LINE');
            const items = [];
            const variables = [];
            let question = true;
            let needVar = true;
            while (!this.endStatement()) {
                if (this.is('SPC') || this.is('TAB'))
                    this.error('SPC and TAB are supported only as PRINT formatting items', this.token, 'unsupported-print-format');
                if (this.take("'")) {
                    items.push({kind: 'newline'});
                    question = false;
                    if (this.take(',') || this.take(';')) question = true;
                    continue;
                }
                if (this.token.kind === 'string') {
                    items.push({kind: 'prompt', value: this.primary()});
                    question = false;
                    if (this.take(',') || this.take(';')) question = true;
                    continue;
                }
                const v = this.variable();
                variables.push(v);
                items.push({kind: 'variable', variable: v, question});
                needVar = false;
                if (this.take(',')) {
                    needVar = true;
                    continue;
                }
                if (this.take(';')) {
                    // A variable separator preserves the current question
                    // mode. Only a delimiter immediately after a prompt or
                    // newline item restores BBCSDL's question mark.
                    needVar = true;
                    continue;
                }
                if (this.is("'") || this.token.kind === 'string') continue;
                break;
            }
            if (needVar || !variables.length)
                this.error('expected a variable in INPUT', this.token, 'syntax');
            if (lineMode && variables.some((v) => !v.name.endsWith('$')))
                this.error('INPUT LINE requires string variables', t, 'type');
            return {kind: 'input', variables, items, lineMode, t};
        }
        if (this.take('DIM')) {
            const variables = [];
            do {
                const nt = this.token;
                if (nt.kind === 'name' && !/^(PROC|FN)/.test(nt.value) && this.tokens[this.i + 1]?.value === '{') {
                    this.hasStructs = true;
                    this.i += 2;
                    let indices = null;
                    if (this.take('(')) {
                        indices = this.list(')', () => this.expression());
                        if (!indices.length) this.error('structure array DIM requires dimension bounds', nt, 'syntax');
                        this.maxStructArrayDimensions = Math.max(this.maxStructArrayDimensions, indices.length);
                    }
                    if (this.take('}')) {
                        this.expect('=');
                        const proto = this.parseStructRef();
                        variables.push({kind: 'struct-dim', name: nt.value, indices, fields: null, proto, t: nt});
                    } else {
                        const fields = this.parseStructFields();
                        variables.push({kind: 'struct-dim', name: nt.value, indices, fields, proto: null, t: nt});
                    }
                    continue;
                }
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
        if (this.take('REPORT')) {
            this.hasErrorTrapping = true;
            return {kind: 'report', t};
        }
        if (this.take('LOCAL') || this.take('PRIVATE')) {
            const isPrivate = t.value === 'PRIVATE';
            if (!this.context) this.error(`${t.value} is only valid inside PROC or FN`, t, 'syntax');
            if (!isPrivate && this.take('ERROR')) {
                this.hasErrorTrapping = true;
                return {kind: 'local-error', t};
            }
            const variables = [];
            do {
                const v = this.variable(false, true, true, true);
                if (v.kind === 'struct-ref') {
                    if (v.baseIndices || v.path.length)
                        this.error(`${t.value} structure declarations must use plain name{}`, v.t, 'syntax');
                    variables.push({kind: 'struct-var', name: v.base, indices: null, t: v.t});
                } else if (v.kind === 'struct-array-ref') {
                    if (isPrivate)
                        this.error('PRIVATE structure arrays are outside the compiled subset', v.t, 'syntax');
                    variables.push({kind: 'struct-array-var', name: v.base, indices: null, t: v.t});
                } else {
                    if (v.kind === 'struct-member')
                        this.error(`${t.value} cannot bind a structure member`, v.t, 'syntax');
                    variables.push(v);
                }
            } while (this.take(','));
            if (variables.some((v) => v.indices?.length))
                this.error(`${t.value} array declarations must use empty (); array-element bindings are outside the compiled subset`, t, 'syntax');
            for (const variable of variables)
                if (variable.indices !== null) this.localizedArrays.add(variable.name);
            if (isPrivate) this.hasPrivateBindings = true;
            return {kind: isPrivate ? 'private' : 'local', variables, t};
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
                    const elseTok = this.take('ELSE');
                    const elseLineEntry = this.claimLineEntry(elseTok);
                    const no = elseTok ? this.sequence(['ENDIF']) : [];
                    const endifTok = this.expect('ENDIF');
                    const endifLineEntry = this.claimLineEntry(endifTok);
                    // A literal space or tab after THEN means an empty
                    // single-line clause in BBCSDL. The next record executes
                    // regardless of the condition; an eventual ELSE skips to
                    // the paired ENDIF. Retain our structural pairing while
                    // preserving this physical-record distinction.
                    return {kind: 'if', condition, yes, no, physicalEmptyThen, elseLineEntry, endifLineEntry, t};
                } finally {
                    this.inInlineIf = prevInline;
                    this.blockIfDepth--;
                }
            }
            if (!hasThen && ['eol', 'eof'].includes(this.token.kind))
                return {kind: 'if', condition, yes: [], no: [], t};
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
                nextLine,
                nextLineEntry;
            if (this.pendingNext?.length) {
                next = this.pendingNext.shift();
                nextLine = next.t.line;
            } else {
                const nextToken = this.expect('NEXT');
                nextLine = nextToken.line;
                nextLineEntry = this.claimLineEntry(nextToken);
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
            return {kind: 'for', variable, start, end, step, nextLine, nextLineEntry, body, t};
        }
        if (this.take('WHILE')) {
            const condition = this.expression(),
                body = this.sequence(['ENDWHILE']);
            const endwhileTok = this.expect('ENDWHILE');
            return {kind: 'while', condition, body, endwhileLineEntry: this.claimLineEntry(endwhileTok), t};
        }
        if (this.take('REPEAT')) {
            const body = this.sequence(['UNTIL']);
            const until = this.expect('UNTIL');
            return {kind: 'repeat', condition: this.expression(), untilLine: until.line, untilLineEntry: this.claimLineEntry(until), body, t};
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
            const endcaseTok = this.expect('ENDCASE');
            return {kind: 'case', value, branches, otherwise, endcaseLineEntry: this.claimLineEntry(endcaseTok), t};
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
            if (!this.context && this.statementLevel === 1) this.mainTerminated = true;
            return {kind: 'error', code, value: this.expression(), t};
        }
        if (t.kind === 'name' && t.value.startsWith('PROC')) {
            this.i++;
            const args = this.take('(') ? this.list(')', () => this.callArgument()) : [];
            return {kind: 'procedure', name: t.value, args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (this.inInlineIf && t.kind === 'number' && /^\d+$/.test(t.value)) {
            this.i++;
            return {kind: 'goto', target: {kind: 'number', value: t.value, t}, t};
        }
        this.take('LET');
        if (this.token.kind === 'name' || this.is('TIME')) {
            const variable = this.variable(true, true, true);
            if (variable.kind === 'struct-ref') {
                this.expect('=');
                const source = this.parseStructRef();
                return {kind: 'struct-assign', target: variable, source, t};
            }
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
                return this.arrayAssignment(variable, op, t);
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

// A deferred DATA parse error has no result. Preserve earlier evaluation,
// releasing each finished value before the inevitable error instead of
// retaining a string in an abandoned C expression frame.
function dataErrorOrder(node) {
    if (node.kind === 'data-error') {
        const before = [];
        for (const expression of node.before) {
            const value = dataErrorOrder(expression);
            if (value.kind === 'data-error') return {...value, before: [...before, ...value.before]};
            before.push(value);
        }
        return {...node, before};
    }
    if (node.kind === 'variable' && node.indices)
        return {...node, indices: node.indices.map(dataErrorOrder)};
    if (node.kind === 'unary') {
        const value = dataErrorOrder(node.value);
        return value.kind === 'data-error' ? value : {...node, value};
    }
    if (node.kind === 'binary') {
        const left = dataErrorOrder(node.left);
        if (left.kind === 'data-error') return left;
        const right = dataErrorOrder(node.right);
        if (right.kind === 'data-error') return {...right, before: [left, ...right.before]};
        return {...node, left, right};
    }
    return node;
}

function hasDeferredDataError(node) {
    if (!node || typeof node !== 'object') return false;
    if (node.kind === 'data-error') return true;
    return Object.entries(node).some(([key, value]) => key !== 't' && hasDeferredDataError(value));
}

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
            state.expression = dataErrorOrder(expressionParser.expression());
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
    constructor(prepared, parser, target, numericProfile, {debug = false} = {}) {
        this.prepared = prepared;
        this.parser = parser;
        this.basicLines = new Map(prepared.lines.map(({line, basicLine}) => [line, basicLine]));
        this.target = target;
        this.numericProfile = numericProfile;
        this.debug = debug;
        this.variables = new Map();
        this.arrays = new Map();
        this.structs = new Map();
        this.structArrays = new Map();
        this.privateSites = [];
        this.serial = 0;
        this.lines = [];
        this.indent = 0;
        this.loops = [];
        this.caseValues = [];
        this.definition = null;
        this.frameInfo = null;
    }
    error(message, t, code = 'unsupported-syntax') {
        throw new CompileError(message, t, this.prepared.filename, code);
    }
    emit(line = '') {
        this.lines.push('    '.repeat(this.indent) + line);
    }
    sourceLine(line, condition = null) {
        const prefix = condition === null ? '' : `if (${condition}) `;
        this.emit(`${prefix}cb_line = ${line};`);
        // Expression lookahead and argument evaluation already select the
        // physical cursor. ERL must follow the same cursor in numbered source.
        if (this.parser.hasErrorTrapping)
            this.emit(`${prefix}cb_basic_line = ${this.basicLines.get(line)};`);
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
        const writes = ['assign', 'array-assign', 'array-expression-assign'].includes(node.kind) ? [node.variable]
            : node.kind === 'slice-assign' ? [node.target]
            : node.kind === 'swap' ? [node.left, node.right]
            : ['local', 'private', 'dim', 'read', 'input', 'file-input'].includes(node.kind) ? node.variables : [];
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
        const writes = ['assign', 'array-assign', 'array-expression-assign'].includes(node.kind) ? [node.variable]
            : node.kind === 'slice-assign' ? [node.target]
            : node.kind === 'swap' ? [node.left, node.right]
            : ['local', 'private', 'read', 'input', 'file-input', 'graphics-mouse'].includes(node.kind) ? node.variables : [];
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
    structName(name) {
        if (!this.structs.has(name)) this.structs.set(name, `cb_s_${this.structs.size}`);
        return this.structs.get(name);
    }
    structArrayName(name) {
        if (!this.structArrays.has(name)) this.structArrays.set(name, `cb_sa_${this.structArrays.size}`);
        return this.structArrays.get(name);
    }
    structSlotPtr(ref) {
        let slot;
        if (ref.baseIndices) {
            const sa = this.structArrayName(ref.base);
            const idxNames = ref.baseIndices.map(expr => {
                const v = this.expression(expr), n = this.fresh('sidx');
                this.emit(`int32_t ${n} = cb_as_int32(${v}); cb_release(${v});`);
                return n;
            });
            const arr = this.fresh('sidxs');
            this.emit(`int32_t ${arr}[] = {${idxNames.join(', ')}};`);
            slot = this.fresh('sslot');
            this.emit(`cb_struct **${slot} = cb_struct_array_at(${sa}.ptr, ${idxNames.length}u, ${arr});`);
        } else {
            const sn = this.structName(ref.base);
            slot = this.fresh('sslot');
            this.emit(`cb_struct **${slot} = &${sn}.ptr;`);
        }
        for (const step of ref.path) {
            const next = this.fresh('sslot');
            this.emit(`cb_struct **${next} = cb_struct_field_sub(*${slot}, ${cstring(step)});`);
            slot = next;
        }
        return slot;
    }
    emitStructBuild(fields, proto, register = null) {
        if (proto) {
            const pslot = this.structSlotPtr(proto);
            const out = this.fresh('struct');
            this.emit(`cb_struct *${out} = cb_struct_clone_zero(*${pslot});`);
            if (register) register(out);
            return out;
        }
        const out = this.fresh('struct');
        this.emit(`cb_struct *${out} = cb_struct_new(${fields.length}u);`);
        if (register) register(out);
        fields.forEach((f, idx) => {
            if (f.kind === 'scalar') {
                this.emit(`cb_struct_init_scalar(${out}, ${idx}u, ${cstring(f.name)}, ${f.varKind});`);
            } else if (f.kind === 'array') {
                const bnames = f.bounds.map(x => {
                    const v = this.expression(x), b = this.fresh('bound');
                    this.emit(`int32_t ${b} = cb_struct_dimension_bound(${v});`);
                    return b;
                });
                const bArr = this.fresh('bounds');
                this.emit(`int32_t ${bArr}[] = {${bnames.join(', ')}};`);
                this.emit(`cb_struct_init_array(${out}, ${idx}u, ${cstring(f.name)}, ${f.varKind}, ${bnames.length}u, ${bArr});`);
            } else if (f.kind === 'substruct') {
                this.emitStructBuild(f.fields, f.proto, sub =>
                    this.emit(`cb_struct_init_sub(${out}, ${idx}u, ${cstring(f.name)}, ${sub}, ${f.proto ? 1 : 0});`));
            }
        });
        return out;
    }
    markArrayName(name) {
        // Resolving a declaration or write creates the symbol before later
        // bounds/index failures. A null symbol survives the failed operation.
        this.emit(`if (!${name}.dimensions && ${name}.kind >= 0) ${name}.kind = -2;`);
    }
    checkArrayName(name, message = 'no such variable') {
        // A read must not create the null binding left by DIM, LOCAL or a
        // failed destination. The surrounding grammar determines which error
        // follows a lookup that consumed only the never-defined name.
        this.emit(`if (!${name}.dimensions && ${name}.kind >= 0) cb_fail(${cstring(message)});`);
    }
    arrayExpressionOperand(variable, destination, values, {presentNull = null} = {}) {
        const name = this.name(variable);
        if (this.parser.hasContinuations) this.sourceLine(variable.t.line);
        this.emit(`if (!${name}.dimensions) {`);
        this.indent++;
        // Earlier operands have already run. Release their staging values and
        // the retained destination without committing them when this operand
        // cannot be resolved; a caught error abandons the current C frame.
        this.emit(`for (size_t cb_i = 0; cb_i < ${destination}.count; cb_i++) cb_release(${values}[cb_i].value);`);
        this.emit(`free(${values}); cb_free_array(&${destination});`);
        if (this.parser.hasContinuations) {
            this.sourceLine(variable.endLine, `${name}.kind < 0`);
            if (presentNull) this.sourceLine(presentNull.line, `${name}.kind == -2`);
        }
        // A LOCAL marker (-1) is distinct from a present null binding (-2).
        // Its interpreter dot behavior is not covered by this correction.
        const nullError = presentNull
            ? `${name}.kind == -2 ? ${cstring(presentNull.message)} : "array not dimensioned"`
            : '"array not dimensioned"';
        this.emit(`cb_fail(${name}.kind >= 0 ? "no such variable" : ${nullError});`);
        this.indent--;
        this.emit('}');
        return name;
    }
    pointer(variable, {owners = null, onOwner = null, createArray = false, readArray = false,
        missingArrayError = 'no such variable'} = {}) {
        if (variable.kind === 'struct-member') {
            const slot = this.structSlotPtr(variable);
            if (variable.indices === null) {
                const p = this.fresh('sfield');
                this.emit(`cb_var *${p} = cb_struct_field_var(*${slot}, ${cstring(variable.field)});`);
                return p;
            }
            const arr = this.fresh('sarr'), index = this.fresh('index');
            this.emit(`cb_array *${arr} = cb_struct_field_array(*${slot}, ${cstring(variable.field)});`);
            this.emit(`size_t ${index} = 0;`);
            variable.indices.forEach((expression, dimension) => {
                this.emit(`cb_index_dimension(${arr}, ${dimension});`);
                const value = this.expression(expression);
                this.emit(`${index} = cb_index(${arr}, ${dimension}, ${index}, ${value});`);
            });
            const p = this.fresh('element');
            this.emit(`cb_var *${p} = cb_element(${arr}, ${variable.indices.length}, ${index});`);
            return p;
        }
        const name = this.name(variable);
        if (variable.indices === null) return `&${name}`;
        if (!variable.indices.length) this.error('whole-array value is unsupported', variable.t);
        if (this.parser.hasContinuations) this.sourceLine(variable.t.line);
        if (createArray) this.markArrayName(name);
        if (readArray) this.checkArrayName(name, missingArrayError);
        // Unknown reads fail at the name. A present null binding, including a
        // just-created destination, advances to the first subscript token but
        // fails before evaluating it. Grouping parentheses are tokens too.
        if (this.parser.hasContinuations)
            this.sourceLine(variable.indexStartLine ?? variable.indices[0].t.line);
        // Resolve the array before evaluating subscripts. An index FN may
        // SWAP global arrays; its caller still addresses the original storage.
        const arr = this.fresh('array'), index = this.fresh('index');
        this.emit(`cb_array ${arr} = cb_array_snapshot(&${name});`);
        if (owners) {
            this.emit(`${arr} = cb_copy_array(&${arr});`);
            owners.push(arr);
            onOwner?.(arr);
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
        this.sourceLine(this.parser.hasContinuations ? endLine : t.line);
        this.emit(`cb_platform_graphics_request(${operation}, ${args.length ? arguments_ : 'NULL'}, ${args.length}, ${resultCount ? results : 'NULL'}, ${resultCount});`);
        return results;
    }
    expression(e) {
        if (this.parser.hasContinuations) this.sourceLine(e.t.line);
        const value = this.expressionValue(e);
        if (e.afterLine !== undefined) this.sourceLine(e.afterLine);
        return value;
    }
    pendingExpressionValues(count) {
        if (!this.parser.hasErrorTrapping) return null;
        this.hasStagedStructCalls = true;
        const values = this.fresh('expression_values'), pending = this.fresh('expression_pending');
        // A later operand can transfer control before the operation consumes
        // earlier values. Keep their ownership on the same checkpoint chain
        // as staged calls; a nested LOCAL handler preserves that outer chain.
        this.emit(`cb_pending_argument ${values}[${count}] = {{0}};`);
        this.emit(`cb_pending_call ${pending} = {cb_pending_top, NULL, ${values}, ${count}u}; cb_pending_top = &${pending};`);
        return {values, pending};
    }
    stageExpressionValue(owner, index, value) {
        if (!owner) return;
        this.emit(`${owner.values}[${index}].value.scalar = ${value}; ${owner.values}[${index}].kind = 1;`);
    }
    consumedExpressionValues(owner) {
        if (owner) this.emit(`cb_pending_top = ${owner.pending}.prev;`);
    }
    expressionValue(e) {
        switch (e.kind) {
            case 'data-error':
                for (const expression of e.before) this.emit(`cb_release(${this.expression(expression)});`);
                this.emit(`cb_fail(${cstring(e.message)});`);
                return this.temp('cb_number_value(0)');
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
            case 'file-open':
                return this.temp(`cb_file_open(${this.expression(e.path)}, ${e.mode})`);
            case 'file-query': {
                const fn = {BGET: 'cb_file_bget', EOF: 'cb_file_eof', EXT: 'cb_file_ext', PTR: 'cb_file_ptr_get', 'GET$': 'cb_file_get_line'}[e.op];
                return this.temp(`${fn}(${this.expression(e.ch)})`);
            }
            case 'err-code':
                return this.temp('cb_integer_value(cb_err_code)');
            case 'err-line':
                return this.temp('cb_integer_value(cb_err_line)');
            case 'report-string':
                return this.temp('cb_report_string()');
            case 'time-string':
                return this.temp('cb_time_string()');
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
            case 'struct-member':
                return this.temp(`cb_get(${this.pointer(e)})`);
            case 'variable':
                // DATA's un-tokenized names use the ordinary read path. An
                // unknown name must fail before subscript evaluation without
                // creating the null symbol produced by a declaration/write.
                return this.temp(`cb_get(${this.pointer(e, {readArray: true})})`);
            case 'graphics-value': {
                const result = this.graphicsRequest(e.operation, e.args, 1, e.t, e.endLine);
                if (this.parser.hasContinuations) this.sourceLine(e.endLine);
                if (!e.name.endsWith('$')) return this.temp(`cb_integer_value(${result}[0])`);
                if (e.operation === 15) {
                    const buf = this.fresh('screen_bytes'), len = this.fresh('screen_len'), packed = this.fresh('screen_packed');
                    this.emit(`unsigned char ${buf}[4]; size_t ${len} = 0;`);
                    this.emit(`if (${result}[0] >= 0) { uint32_t ${packed} = (uint32_t)${result}[0]; while (${len} < 4u && (${packed} & 255u)) { ${buf}[${len}++] = (unsigned char)(${packed} & 255u); ${packed} >>= 8; } }`);
                    return this.temp(`cb_string_value(${buf}, ${len})`);
                }
                const byte = this.fresh('graphics_key');
                this.emit(`unsigned char ${byte} = (unsigned char)${result}[0];`);
                return this.temp(`cb_string_value(&${byte}, ${e.operation === 3 ? `${result}[0] == -1 ? 0u : 1u` : '1u'})`);
            }
            case 'graphics-width': {
                const value = this.expression(e.text);
                const text = this.fresh('width_text'), results = this.fresh('graphics_results');
                this.emit(`cb_string *${text} = cb_text(${value});`);
                this.emit(`if (${text}->length > 65536u) cb_fail("WIDTH string exceeds 65536-byte graphics host limit");`);
                this.emit(`int32_t ${results}[1] = {0};`);
                this.sourceLine(this.parser.hasContinuations ? e.endLine : e.t.line);
                this.emit(`cb_platform_graphics_request(16, (const int32_t *)(const void *)(${text}->length ? ${text}->data : (const unsigned char *)""), (int32_t)${text}->length, ${results}, 1);`);
                this.emit(`cb_release(${value});`);
                return this.temp(`cb_integer_value(${results}[0])`);
            }
            case 'struct-array-query': {
                const sa = this.structArrayName(e.name), snap = this.fresh('sa_shape');
                // Resolve the binding before evaluating the axis. Copy only its
                // shape into automatic storage: axis functions can localize the
                // array or throw, without leaving a retained array/string tree.
                this.emit(`cb_line = ${e.operand.line};`);
                if (this.parser.hasErrorTrapping) this.emit(`cb_basic_line = ${e.operand.basicLine};`);
                this.emit(`const cb_struct_array *${snap} = cb_struct_array_query_array(&${sa});`);
                const dimensions = this.fresh('sa_dimensions');
                this.emit(`size_t ${dimensions} = ${snap}->dimensions;`);
                if (!e.axis) return this.temp(`cb_integer_value((int64_t)${dimensions})`);
                const bounds = this.fresh('sa_bounds');
                // Every structure-array rank is syntactically fixed by a DIM
                // declaration in this translation unit. A constant-size shape
                // keeps GOTO into IF/WHILE bodies valid C99; no VLA scope is
                // crossed, and the frame uses only the source's maximum rank.
                const capacity = Math.max(1, this.parser.maxStructArrayDimensions);
                this.emit(`size_t ${bounds}[${capacity}];`);
                this.emit(`if (${dimensions} > ${capacity}u) cb_fail("invalid structure array query rank");`);
                this.emit(`memcpy(${bounds}, ${snap}->bounds, ${dimensions} * sizeof(size_t));`);
                const axis = this.expression(e.axis);
                this.emit(`cb_line = ${e.endLine};`);
                if (this.parser.hasErrorTrapping) this.emit(`cb_basic_line = ${e.endBasicLine};`);
                return this.temp(`cb_struct_array_query_bound(${dimensions}, ${bounds}, ${axis})`);
            }
            case 'array-query': {
                const array = this.fresh('array'), name = this.name(e.variable);
                if (this.parser.hasContinuations) this.sourceLine(e.variable.t.line);
                this.checkArrayName(name);
                if (this.parser.hasContinuations) this.sourceLine(e.variable.endLine);
                // Axis evaluation can SWAP global arrays or temporarily
                // localize the binding. Query the originally resolved shape.
                this.emit(`cb_array ${array} = cb_array_snapshot(&${name});`);
                const axis = e.axis && this.expression(e.axis);
                const result = this.temp(axis ? `cb_array_dimension(&${array}, ${axis})`
                    : `cb_integer_value((int64_t)${array}.dimensions)`);
                if (this.parser.hasContinuations) this.sourceLine(e.endLine);
                return result;
            }
            case 'array-reduce': {
                const array = this.fresh('array'), name = this.name(e.variable);
                if (this.parser.hasContinuations) this.sourceLine(e.variable.t.line);
                this.checkArrayName(name, e.variable.reductionWrapped ? 'Missing )'
                    : e.name === 'MOD' ? 'no such variable' : 'type mismatch');
                if (this.parser.hasContinuations) this.sourceLine(e.endLine);
                this.emit(`cb_array ${array} = cb_array_snapshot(&${name});`);
                return this.temp(e.name === 'MOD' ? `cb_array_norm(&${array})`
                    : `cb_array_sum(&${array}, ${e.name === 'SUMLEN' ? 1 : 0})`);
            }
            case 'unary': {
                const v = this.expression(e.value);
                if (this.deferredDataErrors)
                    this.emit(`if (${v}.string) { cb_release(${v}); cb_fail("type mismatch: number required"); }`);
                return this.temp(`cb_unary(${cstring(e.op)}, ${v})`);
            }
            case 'binary': {
                const left = this.expression(e.left);
                let pending, owner, expressionOwner;
                if (this.deferredDataErrors) {
                    // A later DATA primary can fail before cb_binary takes
                    // ownership. Register this unfinished left value with the
                    // existing error-checkpoint cleanup, including failures
                    // earlier than the deferred syntax error itself.
                    this.hasStagedStructCalls = true;
                    pending = this.fresh('data_pending');
                    owner = this.fresh('data_operand');
                    this.emit(`cb_pending_argument ${owner} = {0}; ${owner}.kind = 1; ${owner}.value.scalar = ${left};`);
                    this.emit(`cb_pending_call ${pending} = {cb_pending_top, NULL, &${owner}, 1u}; cb_pending_top = &${pending};`);
                } else if (expressionTypes(e.left, this.parser.functionTypes) !== NUMBER_RESULT ||
                    expressionTypes(e.right, this.parser.functionTypes) !== NUMBER_RESULT) {
                    // Reuse the parser's conservative FN result analysis.
                    // Only proven numeric operands cannot own strings; zero
                    // (unknown/no result) and mixed result masks stay guarded.
                    expressionOwner = this.pendingExpressionValues(2);
                    this.stageExpressionValue(expressionOwner, 0, left);
                }
                const right = this.expression(e.right);
                this.stageExpressionValue(expressionOwner, 1, right);
                if (pending) {
                    // Hand both values to cb_binary exactly once. Catchable
                    // string/type checks happen before that transfer so an
                    // abandoned operation cannot retain either argument.
                    const stringOperation = ['+', '=', '<>', '<', '>', '<=', '>='].includes(e.op);
                    const typeError = stringOperation ? `${left}.string != ${right}.string`
                        : `${left}.string || ${right}.string`;
                    this.emit(`${owner}.kind = 0; cb_pending_top = ${pending}.prev;`);
                    this.emit(`if (${typeError}) { cb_release(${left}); cb_release(${right}); cb_fail("type mismatch in DATA expression"); }`);
                    if (e.op === '+') {
                        this.emit(`if (${left}.string && (${left}.text->length + ${right}.text->length < ${left}.text->length || ${left}.text->length + ${right}.text->length > SIZE_MAX - sizeof(cb_string) - 1)) { cb_release(${left}); cb_release(${right}); cb_fail("string too long"); }`);
                    }
                }
                const result = this.temp(`cb_binary(${cstring(e.op)}, ${left}, ${right})`);
                // cb_binary consumes both inputs on success. Its catchable
                // failures occur before releasing a string input, so the
                // pending record also owns rejected type/length operands.
                this.consumedExpressionValues(expressionOwner);
                return result;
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
                // Single-argument consumers can fail while converting an
                // owned string too (including VAL overflow). SQR already
                // releases its rejected input in the runtime; never register
                // that same ownership here. Proven numeric inputs need no
                // string cleanup and preserve their existing generated body.
                const needsOwner = e.args.length > 1 || (e.args.length === 1 && e.name !== 'SQR' &&
                    expressionTypes(e.args[0], this.parser.functionTypes) !== NUMBER_RESULT);
                const expressionOwner = needsOwner ? this.pendingExpressionValues(e.args.length) : null;
                const values = e.args.map((argument, index) => {
                    const value = this.expression(argument);
                    this.stageExpressionValue(expressionOwner, index, value);
                    // BBCSDL validates each string-function argument before
                    // evaluating the next one. A later FN must not run after
                    // an earlier type or integer-conversion failure.
                    const check = argumentChecks[e.name]?.[index];
                    if (check && index + 1 < e.args.length) this.emit(`(void)${check}(${value});`);
                    return value;
                });
                if (this.parser.hasContinuations) this.sourceLine(e.endLine);
                const result = this.temp(
                    `cb_builtin(${cstring(e.name)}, ${e.args.length}, ${values[0] ?? 'cb_number_value(0)'}, ${values[1] ?? 'cb_number_value(0)'}, ${values[2] ?? 'cb_number_value(0)'}, ${e.hex ? 1 : 0})`
                );
                // Builtins consume these inputs at their successful return;
                // conversion failures still own them here.
                this.consumedExpressionValues(expressionOwner);
                return result;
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
        // Every parameter list captures saved bindings before evaluating its
        // actuals. Keep these snapshots and completed actual values on the
        // pending chain until reverse binding transfers ownership to the callee.
        // A zero-argument call owns neither captures nor actual values.
        const stagedCall = this.parser.hasErrorTrapping &&
            def?.params.length > 0;
        let scope, pending, argumentsOwner;
        if (def) {
            scope = this.fresh('parameters');
            this.emit(`cb_scope_record *${scope} = NULL;`);
            if (stagedCall) {
                this.hasStagedStructCalls = true;
                pending = this.fresh('pending_call');
                argumentsOwner = this.fresh('arguments');
                // Each actual owns at most one value and one RETURN-element
                // array snapshot. Stack storage is fixed by the source arity.
                this.emit(`cb_pending_argument ${argumentsOwner}[${count * 2}] = {{0}};`);
                this.emit(`cb_pending_call ${pending} = {cb_pending_top, &${scope}, ${argumentsOwner}, ${count * 2}u};`);
                this.emit(`cb_pending_top = &${pending};`);
            }
            for (const parameter of def.params) {
                if (parameter.struct) {
                    this.emit(`cb_capture_struct(&${scope}, &${this.structName(parameter.name)});`);
                    continue;
                }
                if (parameter.structArray) {
                    this.emit(`cb_capture_struct_array(&${scope}, &${this.structArrayName(parameter.name)});`);
                    continue;
                }
                const name = this.name(parameter);
                // Formal discovery creates scalar bindings before any actual
                // is resolved. This matters for previously undefined RETURN
                // destinations, including crossed actual/formal names.
                if (hasReturns && !parameter.array) this.emit(`cb_ensure(&${name});`);
                this.emit(`${parameter.array ? 'cb_capture_array' : 'cb_capture'}(&${scope}, &${name});`);
            }
        }
        const stage = (index, kind, member, value) => {
            if (!stagedCall) return;
            this.emit(`${argumentsOwner}[${index}].value.${member} = ${value};`);
            this.emit(`${argumentsOwner}[${index}].kind = ${kind};`);
        };
        const values = e.args.map((argument, index) => {
            const parameter = def?.params[index];
            if (parameter?.struct) {
                if (argument.kind !== 'struct-ref')
                    this.error('structure parameters require a structure reference argument', argument.t, 'type');
                const slot = this.structSlotPtr(argument);
                const value = this.fresh('argument');
                this.emit(`if (!*${slot}) cb_fail("Unknown structure");`);
                this.emit(`cb_struct *${value} = cb_struct_retain(*${slot});`);
                stage(index, 3, 'structure', value);
                return value;
            }
            if (argument.kind === 'struct-ref')
                this.error('structure arguments require a structure parameter', argument.t, 'type');
            if (parameter?.structArray) {
                if (argument.kind !== 'struct-array-ref')
                    this.error('structure array parameters require a structure array reference argument', argument.t, 'type');
                const sa = this.structArrayName(argument.base);
                const value = this.fresh('argument');
                this.emit(`if (!${sa}.ptr) cb_fail("array not dimensioned");`);
                this.emit(`cb_struct_array *${value} = cb_struct_array_retain(${sa}.ptr);`);
                stage(index, 4, 'structures', value);
                return value;
            }
            if (argument.kind === 'struct-array-ref')
                this.error('structure array arguments require a structure array parameter', argument.t, 'type');
            if (parameter?.array) {
                if (argument.kind !== 'array-ref')
                    this.error('array parameters require a named whole-array argument', argument.t, 'unsupported-array-argument');
                if (parameter.returnParameter && variableKind(parameter.name) !== variableKind(argument.name))
                    this.error('RETURN array parameters require exactly matching element types; raw descriptor reinterpretation is outside the compiled subset',
                        argument.t, 'unsupported-return-array-type');
                if (this.parser.hasContinuations) this.sourceLine(argument.t.line);
                const value = this.fresh('argument');
                if (parameter.returnParameter) {
                    const target = this.fresh('return_target');
                    this.emit(`cb_array *${target} = &${this.name(argument)};`);
                    this.emit(`cb_array ${value} = cb_return_array_argument(${target});`);
                    returned.set(index, target);
                } else this.emit(`cb_array ${value} = cb_array_argument(&${this.name(argument)});`);
                stage(index, 2, 'array', value);
                if (this.parser.hasContinuations) this.sourceLine(argument.endLine);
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
                if (this.parser.hasContinuations) this.sourceLine(argument.t.line);
                const pointer = this.pointer(argument, {owners, createArray: true,
                    onOwner: owner => stage(count + index, 2, 'array', owner)}),
                    target = this.fresh('return_target');
                this.emit(`cb_var *${target} = ${pointer};`);
                if (this.parser.hasContinuations) this.sourceLine(argument.callEndLine);
                this.emit(`cb_ensure(${target});`);
                value = this.temp(`cb_get(${target})`);
                returned.set(index, target);
            } else value = this.expression(argument);
            stage(index, 1, 'scalar', value);
            // The reference checks scalar argument types during evaluation,
            // before later array or scalar arguments can have side effects.
            if (parameter) this.emit(`(void)${parameter.name.endsWith('$') ? 'cb_text' : 'cb_number'}(${value});`);
            return value;
        });
        if (def && this.parser.hasContinuations) this.sourceLine(e.endLine);
        const arguments_ = values.flatMap((value, index) => returned.has(index) ? [value, returned.get(index)] : [value]);
        const call = `${def ? `cb_function_${this.parser.definitions.indexOf(def)}` : builtin[1]}(${(def ? [scope, ...arguments_] : values).join(', ')})`;
        if (e.kind === 'procedure') {
            this.emit(`${call};`);
            if (stagedCall) this.emit(`cb_pending_top = ${pending}.prev;`);
            for (const owner of owners) this.emit(`cb_free_array(&${owner});`);
            return null;
        }
        const result = this.temp(call);
        if (stagedCall) this.emit(`cb_pending_top = ${pending}.prev;`);
        for (const owner of owners) this.emit(`cb_free_array(&${owner});`);
        const callerLine = this.parser.hasContinuations ? e.endLine : e.t.line;
        // Conversion of a returned value happens at the caller, including a
        // continued closing argument. A failed call never reaches this reset.
        this.sourceLine(callerLine);
        return result;
    }
    analyzeFrame(body, def = null) {
        const frameId = ++this.serial;
        const lines = new Map(), hoisted = [], errFrames = [], jumps = [];
        let hasLineJumps = false, hasGosub = false, hasDynamicJump = false;
        const registerLine = (lineEntry, forStack, caseStack) => {
            if (lineEntry !== undefined && !lines.has(lineEntry))
                lines.set(lineEntry, {forStack: [...forStack], caseStack: [...caseStack]});
        };
        const walk = (nodes, forStack, caseStack) => {
            for (const s of nodes) {
                if (!s) continue;
                if (!s.multilineDef) registerLine(s.lineEntry, forStack, caseStack);
                if (s.kind === 'goto' || s.kind === 'gosub' || (s.kind === 'gosub-return' && s.target)) {
                    hasLineJumps = true;
                    if (s.kind !== 'goto') hasGosub = true;
                    jumps.push({target: s.target, forStack: [...forStack], caseStack: [...caseStack]});
                } else if (s.kind === 'gosub-return') {
                    hasLineJumps = true;
                    hasGosub = true;
                } else if (s.kind === 'on-error') {
                    s._errFrame = this.fresh('ef');
                    errFrames.push(s._errFrame);
                    walk(s.handler, forStack, caseStack);
                } else if (s.kind === 'on-jump') {
                    hasLineJumps = true;
                    if (s.mode === 'gosub') hasGosub = true;
                    for (const target of s.targets)
                        jumps.push({target, forStack: [...forStack], caseStack: [...caseStack]});
                } else if (s.kind === 'if') {
                    walk(s.yes, forStack, caseStack);
                    walk(s.no, forStack, caseStack);
                    registerLine(s.elseLineEntry, forStack, caseStack);
                    registerLine(s.endifLineEntry, forStack, caseStack);
                } else if (s.kind === 'inline-if') {
                    for (const clause of s.clauses) walk(clause, forStack, caseStack);
                } else if (s.kind === 'for') {
                    s._forId = ++this.serial;
                    s._forEnd = this.fresh('for_end');
                    s._forStep = this.fresh('for_step');
                    const innerFor = [...forStack, s._forId];
                    walk(s.body, innerFor, caseStack);
                    registerLine(s.nextLineEntry, innerFor, caseStack);
                    hoisted.push(`cb_value ${s._forEnd} = {0}, ${s._forStep} = {0};`);
                } else if (s.kind === 'while') {
                    walk(s.body, forStack, caseStack);
                    registerLine(s.endwhileLineEntry, forStack, caseStack);
                } else if (s.kind === 'repeat') {
                    walk(s.body, forStack, caseStack);
                    registerLine(s.untilLineEntry, forStack, caseStack);
                } else if (s.kind === 'case') {
                    s._caseId = ++this.serial;
                    s._caseSlot = this.fresh('case_val');
                    s._caseMatched = this.fresh('case_matched');
                    const innerCase = [...caseStack, {id: s._caseId, slot: s._caseSlot}];
                    for (const branch of s.branches) walk(branch.body, forStack, innerCase);
                    walk(s.otherwise, forStack, innerCase);
                    registerLine(s.endcaseLineEntry, forStack, innerCase);
                    hoisted.push(`cb_value ${s._caseSlot} = {0}; int ${s._caseMatched} = 0;`);
                }
            }
        };
        walk(body, [], []);
        if (def?.endLineEntry !== undefined) registerLine(def.endLineEntry, [], []);
        const targets = new Set(), dynamicTargets = [];
        if (hasLineJumps) {
            for (const jump of jumps) {
                const lit = literalInteger(jump.target);
                if (lit !== null) {
                    const num = Number(BigInt.asIntN(32, lit));
                    const dst = lines.get(num);
                    if (!dst) {
                        if (this.prepared.sourceMap[num] !== undefined)
                            this.error('cannot jump across PROC/FN boundaries or into the middle of a continued line', jump.target.t, 'unsupported-jump');
                        this.error(`target BASIC line ${num} does not exist`, jump.target.t, 'no-such-line');
                    }
                    if (dst.forStack.some(id => !jump.forStack.includes(id)) ||
                        dst.caseStack.some(item => !jump.caseStack.some(c => c.id === item.id)))
                        this.error('jumping into the interior of a FOR or CASE block is outside the compiled subset', jump.target.t, 'unsupported-jump');
                    targets.add(num);
                } else {
                    hasDynamicJump = true;
                }
            }
            if (hasDynamicJump) {
                for (const [lineNum, info] of lines.entries()) {
                    if (!info.forStack.length && !info.caseStack.length) {
                        targets.add(lineNum);
                        dynamicTargets.push(lineNum);
                    }
                }
            }
        }
        return {frameId, lines, targets, dynamicTargets, hasLineJumps, hasGosub, hasDynamicJump, hoisted, errFrames, gosubReturns: []};
    }
    emitLineLabel(lineEntry) {
        if (lineEntry !== undefined && this.frameInfo?.targets.has(lineEntry))
            this.emit(`cb_line_${this.frameInfo.frameId}_${lineEntry}:;`);
    }
    releaseExitedCases(keepIds = new Set()) {
        for (const item of this.caseValues) {
            if (item.id !== undefined && keepIds.has(item.id)) continue;
            this.emit(`cb_release(${item.name});`);
            if (item.hoisted) this.emit(`memset(&${item.name}, 0, sizeof ${item.name});`);
        }
    }
    emitJumpTo(targetExpr, preEvaluatedVar = null) {
        const lit = literalInteger(targetExpr);
        if (lit !== null) {
            const num = Number(BigInt.asIntN(32, lit));
            const dst = this.frameInfo.lines.get(num);
            const keep = new Set(dst.caseStack.map(c => c.id));
            this.releaseExitedCases(keep);
            this.emit(`goto cb_line_${this.frameInfo.frameId}_${num};`);
            return;
        }
        let lineVar = preEvaluatedVar;
        if (!lineVar) {
            const v = this.expression(targetExpr);
            lineVar = this.fresh('jump_line');
            this.emit(`int32_t ${lineVar} = cb_as_int32(${v}); cb_release(${v});`);
        }
        this.releaseExitedCases();
        this.emit(`cb_jump_target_${this.frameInfo.frameId} = ${lineVar};`);
        this.emit(`goto cb_jump_dispatch_${this.frameInfo.frameId};`);
    }
    emitGosubTo(targetExpr) {
        const lit = literalInteger(targetExpr);
        let lineVar = null;
        if (lit === null) {
            const v = this.expression(targetExpr);
            lineVar = this.fresh('jump_line');
            this.emit(`int32_t ${lineVar} = cb_as_int32(${v}); cb_release(${v});`);
        }
        const retId = this.frameInfo.gosubReturns.length + 1;
        const retLabel = `cb_gosub_ret_${this.frameInfo.frameId}_${retId}`;
        this.frameInfo.gosubReturns.push(retLabel);
        this.emit(`cb_gosub_push(&cb_gosubs, ${retId}u);`);
        this.emitJumpTo(targetExpr, lineVar);
        this.emit(`${retLabel}:;`);
    }
    emitFrameDispatchers() {
        const info = this.frameInfo;
        if (!info?.hasLineJumps) return;
        if (info.hasGosub) {
            this.emit('if (0) {');
            this.indent++;
            this.emit(`cb_gosub_dispatch_${info.frameId}:;`);
            this.emit('switch (cb_gosub_pop(&cb_gosubs)) {');
            this.indent++;
            info.gosubReturns.forEach((label, index) => this.emit(`case ${index + 1}u: goto ${label};`));
            this.emit('default: cb_fail("Not in a subroutine");');
            this.indent--;
            this.emit('}');
            this.indent--;
            this.emit('}');
        }
        if (info.hasDynamicJump) {
            this.emit('if (0) {');
            this.indent++;
            this.emit(`cb_jump_dispatch_${info.frameId}:;`);
            this.emit(`switch (cb_jump_target_${info.frameId}) {`);
            this.indent++;
            for (const num of info.dynamicTargets)
                this.emit(`case ${num}: goto cb_line_${info.frameId}_${num};`);
            this.emit('default: cb_fail("No such line");');
            this.indent--;
            this.emit('}');
            this.indent--;
            this.emit('}');
        }
    }
    restoreCall(returnValue = null) {
        const parameters = this.definition?.params ?? [];
        const returned = parameters.map((parameter, index) => ({parameter, index}))
            .filter(({parameter}) => parameter.returnParameter);
        const ownerCount = returned.length ? returned.length + (returnValue ? 1 : 0) : 0;
        let pending, owners;
        if (this.parser.hasErrorTrapping && ownerCount) {
            this.hasStagedStructCalls = true;
            pending = this.fresh('return_pending');
            owners = this.fresh('return_values');
            this.emit(`cb_pending_argument ${owners}[${ownerCount}] = {{0}};`);
            // Return temporaries have a separate lifetime from the caller's
            // pending arguments. A copyback error must release every value
            // that has not yet transferred to its caller destination.
            this.emit(`cb_pending_call ${pending} = {cb_pending_top, NULL, ${owners}, ${ownerCount}u}; cb_pending_top = &${pending};`);
            if (returnValue) {
                this.emit(`${owners}[${returned.length}].value.scalar = ${returnValue};`);
                this.emit(`${owners}[${returned.length}].kind = 1;`);
            }
        }
        if (returned.length) {
            // LOCALs declared by the body expire before RETURN values are
            // read. Stage every value before copyback so crossed names and
            // duplicate destinations cannot alter a later source value.
            this.emit('cb_restore_to(&cb_scope, cb_parameter_scope);');
            if (this.parser.hasErrorTrapping) {
                // Return expressions still run under the callee's handlers,
                // but copyback conversion failures belong to its caller.
                // Keep the call frame linked so an outer error can discard
                // the saved formals without undoing completed copybacks.
                this.emit('while (cb_err_top && cb_err_top->owner_call == &cb_cf) {');
                this.indent++;
                this.emit('cb_err_frame *cb_return_handler = cb_err_top;');
                this.emit('cb_err_top = cb_return_handler->prev;');
                this.emit('cb_return_handler->prev = NULL; cb_return_handler->active = 0;');
                this.indent--;
                this.emit('}');
            }
            const values = returned.map(({parameter, index}, slot) => {
                const name = this.name(parameter);
                let value;
                if (parameter.array) {
                    value = this.fresh('return_array');
                    this.emit(`cb_array ${value} = cb_copy_array(&${name});`);
                } else value = this.temp(`cb_get(&${name})`);
                if (pending) {
                    this.emit(`${owners}[${slot}].value.${parameter.array ? 'array' : 'scalar'} = ${value};`);
                    this.emit(`${owners}[${slot}].kind = ${parameter.array ? 2 : 1};`);
                }
                return {index, value, array: parameter.array, slot};
            });
            for (const {index, value, array, slot} of values.reverse()) {
                this.emit(`${array ? 'cb_bind_array' : 'cb_set'}(cb_return_${index}, ${value});`);
                if (pending) this.emit(`${owners}[${slot}].kind = 0;`);
            }
        }
        this.emit('cb_restore(&cb_scope);');
        if (this.debug) this.emit('cb_debug_depth = cb_debug_frame_depth - 1;');
        if (this.frameInfo?.hasGosub) this.emit('cb_gosub_free(&cb_gosubs);');
        if (this.parser.hasErrorTrapping) this.emit('cb_err_exit_call(&cb_cf);');
        if (pending) this.emit(`cb_pending_top = ${pending}.prev;`);
    }
    block(body) {
        for (const s of body) {
            if (s.kind === 'noop' && !(s.lineEntry !== undefined && this.frameInfo?.targets.has(s.lineEntry)))
                continue;
            // Reuse temporary storage between BASIC statements, especially on AVR.
            this.emit('{');
            this.indent++;
            this.statement(s);
            this.indent--;
            this.emit('}');
        }
    }
    statement(s) {
        this.emitLineLabel(s.lineEntry);
        this.emit(`cb_line = ${s.t.line};`);
        if (this.parser.hasErrorTrapping && s.t.basicLine !== undefined)
            this.emit(`cb_basic_line = ${s.t.basicLine};`);
        if (this.debug && s.kind !== 'noop')
            this.emit(`cb_debug_hook(${s.t.line}UL, ${s.t.basicLine ?? s.t.line}, cb_debug_frame_depth);`);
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
                    const pointer = this.pointer(variable, {createArray: true});
                    this.emit(`cb_set(${pointer}, cb_integer_value(${result}[${index}]));`);
                });
                break;
            }
            case 'assign': {
                const time = s.variable.kind === 'time';
                const p = time ? null : this.pointer(s.variable, {createArray: true});
                if (!time) this.emit(`cb_ensure(${p});`);
                let value = this.expression(s.value);
                let mayOwn = expressionTypes(s.value, this.parser.functionTypes) !== NUMBER_RESULT;
                if (s.op !== '=') {
                    mayOwn ||= !time && expressionTypes(s.variable, this.parser.functionTypes) !== NUMBER_RESULT;
                    const operands = mayOwn ? this.pendingExpressionValues(2) : null;
                    this.stageExpressionValue(operands, 0, value);
                    const old = this.temp(time ? 'cb_time_get()' : `cb_get(${p})`);
                    this.stageExpressionValue(operands, 1, old);
                    value = this.temp(`cb_binary(${cstring(s.op.slice(0, -1))}, ${old}, ${value})`);
                    this.consumedExpressionValues(operands);
                }
                // cb_set also receives staged call/RETURN values, whose
                // existing owners must remain responsible on failure. Guard
                // the ordinary assignment's result until this store consumes
                // it instead of changing that shared helper's contract.
                const stored = mayOwn ? this.pendingExpressionValues(1) : null;
                this.stageExpressionValue(stored, 0, value);
                this.emit(time ? `cb_time_set(${value});` : `cb_set(${p}, ${value});`);
                this.consumedExpressionValues(stored);
                break;
            }
            case 'array-assign': {
                this.markArrayName(this.name(s.variable));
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
                    s.commas.forEach((comma, index) => this.sourceLine(comma.line, `${array}.count == ${index + 1}u`));
                    this.emit('cb_fail("too many array initializers");');
                    this.indent--;
                    this.emit('}');
                }
                break;
            }
            case 'array-expression-assign': {
                this.markArrayName(this.name(s.variable));
                const array = this.fresh('array'), values = this.fresh('array_values');
                this.emit(`cb_array ${array} = cb_copy_array(&${this.name(s.variable)});`);
                this.emit(`cb_var *${values} = cb_array_expression_start(&${array});`);
                for (const operation of s.operations) {
                    if (operation.op === '.') {
                        const lhs = this.fresh('array_lhs'), rhs = this.fresh('array_rhs');
                        const left = this.arrayExpressionOperand(operation.left, array, values,
                            {presentNull: {message: 'Syntax error', line: operation.right.endLine}});
                        this.emit(`cb_array ${lhs} = cb_array_snapshot(&${left});`);
                        const right = this.arrayExpressionOperand(operation.right, array, values);
                        this.emit(`cb_array ${rhs} = cb_array_snapshot(&${right});`);
                        if (this.parser.hasContinuations) this.sourceLine(operation.endLine);
                        this.emit(`cb_array_expression_dot(&${array}, ${values}, &${lhs}, &${rhs});`);
                    } else if (operation.array) {
                        const rhs = this.fresh('array_rhs');
                        const name = this.arrayExpressionOperand(operation.array, array, values);
                        this.emit(`cb_array ${rhs} = cb_array_snapshot(&${name});`);
                        if (this.parser.hasContinuations) this.sourceLine(operation.endLine);
                        this.emit(`cb_array_expression_array(&${array}, ${values}, &${rhs}, ${cstring(operation.op)});`);
                    } else {
                        const value = this.expression(operation.value);
                        this.emit(`cb_array_expression_scalar(&${array}, ${values}, ${value}, ${cstring(operation.op)}, ${operation.firstOnly ? 1 : 0});`);
                    }
                }
                s.values.forEach((value, index) => {
                    this.emit(`if (${index + 1}u < ${array}.count) {`);
                    this.indent++;
                    this.emit(`cb_set(&${values}[${index + 1}], ${this.expression(value)});`);
                    this.indent--;
                    this.emit('}');
                });
                this.emit(`cb_array_expression_finish(&${array}, ${values}, ${s.commas.length ? `${s.values.length + 1}u` : `${array}.count`}, ${cstring(s.op.slice(0, -1) || '=')});`);
                if (s.commas.length) {
                    this.emit(`if (${array}.count < ${s.values.length + 1}u) {`);
                    this.indent++;
                    s.commas.forEach((comma, index) => this.sourceLine(comma.line, `${array}.count == ${index + 1}u`));
                    // Finish has committed the in-capacity values and released
                    // their staging buffer. Release the retained destination
                    // before a caught capacity error abandons this C frame.
                    this.emit(`cb_free_array(&${array});`);
                    this.emit('cb_fail("too many array initializers");');
                    this.indent--;
                    this.emit('}');
                }
                this.emit(`cb_free_array(&${array});`);
                break;
            }
            case 'read': {
                for (const v of s.variables) {
                    const p = this.pointer(v, {createArray: true});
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
                        this.error('whole-array SWAP of a LOCAL or PRIVATE array is outside the compiled subset', s.t, 'unsupported-array-swap');
                    if ([s.left, s.right].some(variable => this.parser.parameterArrays.has(variable.name)))
                        this.error('whole-array SWAP of an array parameter is outside the compiled subset', s.t, 'unsupported-array-swap');
                    this.checkArrayName(this.name(s.left), 'Missing ,');
                    this.checkArrayName(this.name(s.right));
                    this.emit(`cb_swap_array(&${this.name(s.left)}, &${this.name(s.right)}, ${variableKind(s.left.name)}, ${variableKind(s.right.name)});`);
                    break;
                }
                const p1 = this.pointer(s.left, {readArray: true, missingArrayError: 'Missing ,'}),
                    p2 = this.pointer(s.right, {readArray: true});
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
                const p = this.pointer(s.target, {readArray: true}), a = this.fresh('slice_a');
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
            case 'struct-assign': {
                const dst = this.structSlotPtr(s.target);
                const src = this.structSlotPtr(s.source);
                this.emit(`cb_struct_copy_values(*${dst}, *${src});`);
                break;
            }
            case 'swap-struct': {
                const left = this.structSlotPtr(s.left);
                const right = this.structSlotPtr(s.right);
                this.emit(`cb_struct_swap(${left}, ${right});`);
                break;
            }
            case 'dim':
                for (const v of s.variables) {
                    if (v.kind === 'struct-dim') {
                        let pending = null, owner = null;
                        if (this.parser.hasErrorTrapping) {
                            this.hasStagedStructCalls = true;
                            pending = this.fresh('struct_pending');
                            owner = this.fresh('struct_owner');
                            this.emit(`cb_pending_argument ${owner} = {0};`);
                            this.emit(`cb_pending_call ${pending} = {cb_pending_top, NULL, &${owner}, 1u};`);
                            this.emit(`cb_pending_top = &${pending};`);
                        }
                        const register = owner ? built =>
                            this.emit(`${owner}.kind = 3; ${owner}.value.structure = ${built};`) : null;
                        if (v.indices) {
                            const sa = this.structArrayName(v.name);
                            this.emit(`${sa}.declared = 1;`);
                            const dims = v.indices.map(x => {
                                const value = this.expression(x), bound = this.fresh('bound');
                                this.emit(`int32_t ${bound} = cb_struct_dimension_bound(${value});`);
                                return bound;
                            });
                            const b = this.fresh('bounds');
                            this.emit(`int32_t ${b}[] = {${dims.join(', ')}};`);
                            const proto = this.emitStructBuild(v.fields, v.proto, register);
                            this.emit(`cb_struct_array_dim(&${sa}, ${dims.length}u, ${b}, ${proto}, ${v.proto ? 1 : 0});`);
                            this.emit(`cb_struct_release(${proto});`);
                        } else {
                            const built = this.emitStructBuild(v.fields, v.proto, register);
                            const sn = this.structName(v.name);
                            this.emit(`cb_struct_dim(&${sn}, ${built}, ${v.proto ? 1 : 0});`);
                            this.emit(`cb_struct_release(${built});`);
                        }
                        if (pending) this.emit(`${owner}.kind = 0; cb_pending_top = ${pending}.prev;`);
                        continue;
                    }
                    const name = this.name(v);
                    this.markArrayName(name);
                    const dims = v.indices.map(x => {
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
                    if (v.kind === 'struct-var') {
                        this.emit(`cb_local_struct(&cb_scope, &${this.structName(v.name)});`);
                        continue;
                    }
                    if (v.kind === 'struct-array-var') {
                        this.emit(`cb_local_struct_array(&cb_scope, &${this.structArrayName(v.name)});`);
                        continue;
                    }
                    const n = this.name(v);
                    this.emit(
                        v.indices === null
                            ? `cb_local(&cb_scope, &${n});`
                            : `cb_local_array(&cb_scope, &${n});`
                    );
                }
                break;
            case 'private': {
                // BBC BASIC checks the active control-stack record before
                // testing the declaration's reentry guard. An active loop
                // hides the FN/PROC frame; a call made inside it does not.
                // CASE has already removed its selector before a branch runs.
                if (this.loops.length) {
                    this.emit('cb_fail("Not in a FN or PROC");');
                    break;
                }
                const site = this.fresh('private');
                const slots = s.variables.map(variable =>
                    variable.kind === 'struct-var'
                        ? {name: this.structName(variable.name), array: 2, kind: 0}
                        : {name: this.name(variable), array: variable.indices !== null ? 1 : 0, kind: variableKind(variable.name)}
                );
                this.privateSites.push({site, slots});
                this.emit(`cb_private_enter(&cb_scope, &${site});`);
                break;
            }
            case 'procedure':
                this.call(s);
                break;
            case 'on-error': {
                const scopeSlot = this.definition ? '&cb_scope' : 'NULL';
                const gosubArg = this.parser.hasGosub ? `, ${this.frameInfo?.hasGosub ? '&cb_gosubs' : 'NULL'}` : '';
                this.emit(`if (setjmp(${s._errFrame}.env) == 0) {`);
                this.indent++;
                this.emit(`cb_err_arm(&${s._errFrame}, &cb_cf, ${scopeSlot}${gosubArg}, ${s.isLocal ? 1 : 0});`);
                this.indent--;
                this.emit('} else {');
                this.indent++;
                this.block(s.handler);
                this.indent--;
                this.emit('}');
                break;
            }
            case 'on-error-off':
                this.emit('cb_err_off();');
                break;
            case 'local-error':
                break;
            case 'restore-error':
                this.emit('cb_err_restore();');
                break;
            case 'file-close':
                this.emit(`cb_file_close(${this.expression(s.ch)});`);
                break;
            case 'file-bput': {
                const channel = this.expression(s.ch), ch = this.fresh('file_channel');
                this.emit(`int64_t ${ch} = cb_file_channel(${channel});`);
                const val = this.expression(s.value);
                this.emit(`cb_file_bput(${ch}, ${val}, ${s.noNewline ? 1 : 0});`);
                break;
            }
            case 'file-ptr-set': {
                const channel = this.expression(s.ch), ch = this.fresh('file_channel');
                this.emit(`int64_t ${ch} = cb_file_channel(${channel});`);
                const pos = this.expression(s.pos);
                this.emit(`cb_file_ptr_set(${ch}, ${pos});`);
                break;
            }
            case 'file-print': {
                const channel = this.expression(s.ch), ch = this.fresh('file_channel');
                this.emit(`int64_t ${ch} = cb_file_channel(${channel});`);
                for (const item of s.items) {
                    const value = this.expression(item);
                    this.emit(`cb_file_print_item(${ch}, ${value});`);
                }
                break;
            }
            case 'file-input': {
                const channel = this.expression(s.ch), ch = this.fresh('file_channel');
                this.emit(`int64_t ${ch} = cb_file_channel(${channel});`);
                for (const variable of s.variables) {
                    const pointer = this.pointer(variable, {createArray: true});
                    this.emit(`cb_set(${pointer}, cb_file_input_item(${ch}, ${variableKind(variable.name)}));`);
                }
                break;
            }
            case 'report':
                this.emit('cb_report_print();');
                break;
            case 'on-jump': {
                const value = this.expression(s.selector), index = this.fresh('on_index');
                this.emit(`int32_t ${index} = cb_as_int32(${value});`);
                this.emit(`cb_release(${value});`);
                this.emit(`switch (${index}) {`);
                this.indent++;
                s.targets.forEach((target, branch) => {
                    this.emit(`case ${branch + 1}: {`);
                    this.indent++;
                    if (s.mode === 'goto') this.emitJumpTo(target);
                    else {
                        this.emitGosubTo(target);
                        this.emit('break;');
                    }
                    this.indent--;
                    this.emit('}');
                });
                this.emit('default:');
                if (s.hasElse) {
                    this.inlineUsedLabels.add(this.inlineFalseTarget);
                    this.emit(`goto ${this.inlineFalseTarget};`);
                } else {
                    this.emit('cb_basic_error(40, cb_string_value((const unsigned char *)"ON range", 8));');
                }
                this.indent--;
                this.emit('}');
                break;
            }
            case 'goto':
                this.emitJumpTo(s.target);
                break;
            case 'gosub':
                this.emitGosubTo(s.target);
                break;
            case 'gosub-return':
                if (s.target) {
                    this.emit('(void)cb_gosub_pop(&cb_gosubs);');
                    this.emitJumpTo(s.target);
                } else {
                    this.releaseExitedCases();
                    this.emit(`goto cb_gosub_dispatch_${this.frameInfo.frameId};`);
                }
                break;
            case 'on-proc': {
                const value = this.expression(s.selector), index = this.fresh('on_index');
                this.emit(`int32_t ${index} = cb_as_int32(${value});`);
                this.emit(`cb_release(${value});`);
                this.emit(`switch (${index}) {`);
                this.indent++;
                s.calls.forEach((call, branch) => {
                    this.emit(`case ${branch + 1}: {`);
                    this.indent++;
                    // Captures, arguments and RETURN copyback all live inside
                    // the selected arm; unselected calls have no side effects.
                    this.call(call);
                    this.emit('break;');
                    this.indent--;
                    this.emit('}');
                });
                this.emit('default:');
                if (s.hasElse) {
                    this.inlineUsedLabels.add(this.inlineFalseTarget);
                    this.emit(`goto ${this.inlineFalseTarget};`);
                } else {
                    this.emit(`cb_basic_error(40, cb_string_value((const unsigned char *)"ON range", 8));`);
                }
                this.indent--;
                this.emit('}');
                break;
            }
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
                    } else if (item.kind === 'spaces' || item.kind === 'tab') {
                        // Convert each argument before evaluating the next.
                        // TAB(x,y) emits nothing until both conversions pass.
                        const args = item.args.map(argument => {
                            const value = this.expression(argument), converted = this.fresh('print_arg');
                            this.emit(`int32_t ${converted} = cb_as_int32(${value});`);
                            this.emit(`cb_release(${value});`);
                            return converted;
                        });
                        if (item.kind === 'spaces') this.emit(`cb_print_spaces(${args[0]});`);
                        else if (args.length === 1) this.emit(`cb_print_tab(${args[0]});`);
                        else this.emit(`cb_raw(31); cb_raw((unsigned char)${args[0]}); cb_raw((unsigned char)${args[1]});`);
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
                this.emit(`cb_input_begin(cb_string_value((const unsigned char *)"", 0), 1, ${s.lineMode ? 1 : 0});`);
                for (const item of s.items) {
                    if (item.kind === 'newline') {
                        this.emit('cb_newline();');
                    } else if (item.kind === 'prompt') {
                        const pv = this.expression(item.value);
                        const ps = this.fresh('prompt');
                        this.emit(`cb_string *${ps} = cb_text(${pv}); cb_bytes(${ps}->data, ${ps}->length); cb_release(${pv});`);
                    } else {
                        const v = item.variable;
                        const p = this.pointer(v, {createArray: true});
                        this.emit(`cb_input_question = ${item.question ? 1 : 0};`);
                        this.emit(`cb_set(${p}, cb_input(${variableKind(v.name)}));`);
                    }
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
                    this.emitLineLabel(s.elseLineEntry);
                    this.block(s.no);
                    this.indent--;
                }
                this.emit('}');
                this.emitLineLabel(s.endifLineEntry);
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
                const p = this.pointer(s.variable, {createArray: true}),
                    start = this.expression(s.start);
                this.emit(`cb_set(${p}, ${start});`);
                const endRaw = this.expression(s.end);
                // BBCSDL checks TO before it parses/evaluates STEP. A STEP
                // function must not run after a TO type failure.
                this.emit(`(void)cb_number(${endRaw});`);
                const stepRaw = this.expression(s.step),
                    label = this.fresh('exit_for');
                this.emit(`cb_for_validate(${endRaw}, ${stepRaw});`);
                const hoisted = this.frameInfo?.hasLineJumps && s._forEnd;
                const end = hoisted ? s._forEnd : endRaw;
                const step = hoisted ? s._forStep : stepRaw;
                if (hoisted) {
                    this.emit(`${end} = ${endRaw};`);
                    this.emit(`${step} = ${stepRaw};`);
                }
                this.emit('{');
                this.indent++;
                this.emit('for (;;) {');
                this.indent++;
                this.loops.push({kind: 'for', variable: s.variable.name, label, depth: this.loops.length + 1});
                this.block(s.body);
                this.loops.pop();
                this.emitLineLabel(s.nextLineEntry);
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
                    this.emitLineLabel(s.untilLineEntry);
                    this.emit(`cb_line = ${s.untilLine};`);
                    const c = this.expression(s.condition);
                    this.emit(`if (cb_truth(${c})) break;`);
                } else {
                    this.emitLineLabel(s.endwhileLineEntry);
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
                    if (value.depth >= loop.depth) {
                        this.emit(`cb_release(${value.name});`);
                        if (value.hoisted) this.emit(`memset(&${value.name}, 0, sizeof ${value.name});`);
                    }
                this.emit(`goto ${loop.label};`);
                break;
            }
            case 'case': {
                const valueRaw = this.expression(s.value),
                    hoisted = this.frameInfo?.hasLineJumps && s._caseSlot,
                    value = hoisted ? s._caseSlot : valueRaw,
                    matched = hoisted ? s._caseMatched : this.fresh('matched');
                if (hoisted) {
                    this.emit(`${value} = ${valueRaw};`);
                    this.emit(`${matched} = 0;`);
                } else {
                    this.emit(`int ${matched} = 0;`);
                }
                this.caseValues.push({name: value, depth: this.loops.length, id: s._caseId, hoisted: !!hoisted});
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
                this.emitLineLabel(s.endcaseLineEntry);
                this.caseValues.pop();
                this.emit(`cb_release(${value});`);
                if (hoisted) this.emit(`memset(&${value}, 0, sizeof ${value});`);
                break;
            }
            case 'return': {
                const value = s.value ? this.expression(s.value) : null;
                for (const item of this.caseValues) this.emit(`cb_release(${item.name});`);
                this.restoreCall(value);
                this.emit(value ? `return ${value};` : 'return;');
                break;
            }
            case 'end':
                if (this.parser.hasFileIO) this.emit('cb_file_finish();');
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
        const mainInfo = this.analyzeFrame(main);
        this.frameInfo = mainInfo;
        this.emit('static void cb_program(void) {');
        this.indent++;
        if (this.debug) this.emit('const int cb_debug_frame_depth = 0;');
        if (mainInfo.hasLineJumps) {
            for (const decl of mainInfo.hoisted) this.emit(decl);
            if (mainInfo.hasDynamicJump) this.emit(`int32_t cb_jump_target_${mainInfo.frameId} = 0;`);
            if (mainInfo.hasGosub) this.emit('cb_gosub_stack cb_gosubs = {NULL, 0, 0};');
        }
        if (this.parser.hasErrorTrapping) {
            for (const ef of mainInfo.errFrames) this.emit(`cb_err_frame ${ef}; memset(&${ef}, 0, sizeof ${ef});`);
            this.emit(`cb_call_frame cb_cf = {cb_call_top, NULL${this.parser.hasGosub ? `, ${mainInfo.hasGosub ? '&cb_gosubs' : 'NULL'}` : ''}}; cb_call_top = &cb_cf;`);
        }
        this.block(main);
        this.emitFrameDispatchers();
        if (mainInfo.hasGosub) this.emit('cb_gosub_free(&cb_gosubs);');
        if (this.parser.hasErrorTrapping) this.emit('cb_err_exit_call(&cb_cf);');
        this.indent--;
        this.emit('}');
        for (let i = 0; i < this.parser.definitions.length; i++) {
            const def = this.parser.definitions[i];
            const defInfo = this.analyzeFrame(def.body, def);
            this.definition = def;
            this.frameInfo = defInfo;
            const isFn = def.name.startsWith('FN');
            const stagedCall = this.parser.hasErrorTrapping &&
                def.params.length > 0;
            this.emit(
                `static ${isFn ? 'cb_value' : 'void'} cb_function_${i}(${['cb_scope_record *cb_scope', ...def.params.flatMap((p, j) => [
                    `${p.struct ? 'cb_struct *' : p.structArray ? 'cb_struct_array *' : p.array ? 'cb_array' : 'cb_value'} cb_arg_${j}`,
                    ...(p.returnParameter ? [`${p.array ? 'cb_array' : 'cb_var'} *cb_return_${j}`] : [])
                ])].join(', ')}) {`
            );
            this.indent++;
            if (this.debug) this.emit('const int cb_debug_frame_depth = ++cb_debug_depth;');
            if (def.params.some(parameter => parameter.returnParameter))
                this.emit('cb_scope_record *cb_parameter_scope = cb_scope;');
            if (defInfo.hasLineJumps) {
                for (const decl of defInfo.hoisted) this.emit(decl);
                if (defInfo.hasDynamicJump) this.emit(`int32_t cb_jump_target_${defInfo.frameId} = 0;`);
                if (defInfo.hasGosub) this.emit('cb_gosub_stack cb_gosubs = {NULL, 0, 0};');
            }
            if (this.parser.hasErrorTrapping) {
                for (const ef of defInfo.errFrames) this.emit(`cb_err_frame ${ef}; memset(&${ef}, 0, sizeof ${ef});`);
                this.emit(`cb_call_frame cb_cf = {cb_call_top, ${stagedCall ? 'NULL' : '&cb_scope'}${this.parser.hasGosub ? `, ${defInfo.hasGosub ? '&cb_gosubs' : 'NULL'}` : ''}}; cb_call_top = &cb_cf;`);
            }
            if (stagedCall) {
                this.hasStagedStructCalls = true;
                // Failed reverse binding preserves the formals already set.
                // Pending ownership therefore keeps the original snapshots
                // until every binding succeeds; it discards without restoring.
                this.emit('cb_pending_call *cb_parameters = cb_pending_top;');
            }
            // Actual values are staged left-to-right, then transferred in the
            // reference's reverse order. Scalar and array names are distinct.
            for (let j = def.params.length - 1; j >= 0; j--) {
                const p = def.params[j];
                if (p.struct) {
                    const n = this.structName(p.name);
                    this.emit(`cb_struct_bind(&${n}, cb_arg_${j}); cb_struct_release(cb_arg_${j});`);
                    if (stagedCall) this.emit(`cb_parameters->arguments[${j}].kind = 0;`);
                    continue;
                }
                if (p.structArray) {
                    const n = this.structArrayName(p.name);
                    this.emit(`cb_struct_array_bind(&${n}, cb_arg_${j}); cb_struct_array_release(cb_arg_${j});`);
                    if (stagedCall) this.emit(`cb_parameters->arguments[${j}].kind = 0;`);
                    continue;
                }
                const n = this.name(p);
                this.emit(`${p.array ? 'cb_bind_array' : 'cb_set'}(&${n}, cb_arg_${j});`);
                if (stagedCall) this.emit(`cb_parameters->arguments[${j}].kind = 0;`);
            }
            if (stagedCall)
                this.emit('cb_parameters->scope_slot = NULL; cb_cf.scope_slot = &cb_scope;');
            def.params.forEach((parameter, index) => {
                if (parameter.returnParameter)
                    this.emit(`${parameter.array ? 'cb_preserve_return_array_target' : 'cb_preserve_return_target'}(cb_scope, cb_return_${index});`);
            });
            this.block(def.body);
            this.emitLineLabel(def.endLineEntry);
            if (def.endLine !== undefined && def.params.some(parameter => parameter.returnParameter))
                this.emit(`cb_line = ${def.endLine};`);
            this.restoreCall();
            this.emitFrameDispatchers();
            if (isFn) {
                this.emit('cb_fail("function reached its end without a result");');
                this.emit('return cb_number_value(0);');
            }
            this.indent--;
            this.emit('}');
        }
        this.frameInfo = null;
        const data = dataStates(this.parser);
        this.emit('static void cb_read_item(cb_var *target) {');
        this.indent++;
        this.emit('unsigned long saved_line = cb_line;');
        if (this.parser.hasErrorTrapping) this.emit('int32_t saved_basic_line = cb_basic_line;');
        this.emit('switch (cb_data_pos) {');
        this.indent++;
        data.states.forEach((state, i) => {
            const record = data.records[state.record];
            this.emit(`case ${i}: {`);
            this.indent++;
            this.sourceLine(record.line);
            if (state.invalid) this.emit('cb_fail("Syntax error");');
            else {
                this.emit('if (target->kind == 2) {');
                this.indent++;
                this.emit(`cb_set(target, cb_string_value((const unsigned char *)${cstring(state.string)}, ${state.string.length}u));`);
                this.emit(`cb_data_pos = ${state.stringNext < 0 ? 'SIZE_MAX' : state.stringNext};`);
                this.indent--;
                this.emit('} else {');
                this.indent++;
                if (state.expression) {
                    this.deferredDataErrors = this.parser.hasErrorTrapping && hasDeferredDataError(state.expression);
                    const value = this.expression(state.expression);
                    this.deferredDataErrors = false;
                    this.emit(`cb_set(target, ${value});`);
                    this.emit(`cb_data_pos = ${state.numericNext < 0 ? 'SIZE_MAX' : state.numericNext};`);
                } else this.emit('cb_fail("invalid numeric DATA expression");');
                this.indent--;
                this.emit('}');
            }
            this.emit('cb_line = saved_line;');
            if (this.parser.hasErrorTrapping) this.emit('cb_basic_line = saved_basic_line;');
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
            .concat([...this.arrays].map(([, c]) => `static cb_array ${c} = {0, 0, 0, NULL, NULL};`))
            .concat([...this.structs].map(([, c]) => `static cb_struct_var ${c} = {NULL};`))
            .concat([...this.structArrays].map(([, c]) => `static cb_struct_array_var ${c} = {NULL, 0};`));
        for (const {site, slots} of this.privateSites) {
            declarations.push(`static cb_private_slot ${site}_slots[] = {`,
                ...slots.map(slot => `    {${slot.array}, &${slot.name}, ` +
                    (slot.array === 2 ? '{.structure = NULL}}' : slot.array ? '{.vector = {-2, 0, 0, NULL, NULL}}}' :
                        `{.scalar = {${slot.kind}, 0, {0, 0, NULL, 1, 0}}}}`) + ','),
                '};', `static cb_private_site ${site} = {0, ${slots.length}, ${site}_slots};`);
        }
        declarations.push('static size_t cb_data_pos = 0;',
            'static void cb_read_item(cb_var *target);',
            'static void cb_restore_line(uint16_t target);');
        const prototypes = this.parser.definitions.map(
            (d, i) =>
                `static ${d.name.startsWith('FN') ? 'cb_value' : 'void'} cb_function_${i}(${['cb_scope_record *', ...d.params.flatMap(p => [
                    p.struct ? 'cb_struct *' : p.structArray ? 'cb_struct_array *' : p.array ? 'cb_array' : 'cb_value', ...(p.returnParameter ? [p.array ? 'cb_array *' : 'cb_var *'] : [])
                ])].join(', ')});`
        );
        if (this.debug) {
            const entries = [...this.variables].map(([name, c]) => `    {${cstring(name)}, &${c}},`);
            declarations.push('static const cb_debug_entry cb_debug_vars[] = {', ...entries, '    {NULL, NULL}', '};');
        }
        return [
            ...declarations,
            ...prototypes,
            ...this.lines,
            `int main(void) { cb_platform_init(); ${this.debug ? `cb_debug_init(cb_debug_vars, ${this.variables.size}u); ` : ''}cb_program(); return 0; }`,
            ''
        ].join('\n');
    }
}

/** Parse once for CrispBASIC's independent target code generators. */
export function parseCompilerSource(source, {filename = 'main.bas', allowFileIO = false} = {}) {
    if (typeof allowFileIO !== 'boolean') throw new TypeError('allowFileIO must be a boolean');
    const prepared = prepareSource(source, {filename});
    const discovery = new Parser(prepared, {allowFileIO});
    discovery.sequence();
    const functionTypes = inferFunctionTypes(discovery.definitions);
    const parser = new Parser(prepared, {functionTypes, allowFileIO}),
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
        numericProfile = isCompactTarget(target) ? 'portable-integer' : target === 'native' ? 'native-bbcsdl' : 'binary64',
        allowFileIO = false,
        allowNativeGraphics = false,
        debug = false
    } = {}
) {
    // The standard WASI and Brickwright hosts intentionally have no filesystem
    // ABI. Cross-target emission is not filesystem execution qualification.
    const hostedFileTarget = target === 'native';
    if (typeof allowFileIO !== 'boolean') throw new TypeError('allowFileIO must be a boolean');
    const enableFileIO = allowFileIO && hostedFileTarget && numericProfile !== 'portable-integer';
    if (typeof allowNativeGraphics !== 'boolean') throw new TypeError('allowNativeGraphics must be a boolean');
    if (allowNativeGraphics && (target !== 'native' || numericProfile === 'portable-integer'))
        throw new TypeError('allowNativeGraphics requires the native target with a C99 numeric profile');
    if (typeof debug !== 'boolean') throw new TypeError('debug must be a boolean');
    if (debug && (target !== 'native' || numericProfile === 'portable-integer'))
        throw new TypeError('debug requires the native target with a C99 numeric profile');
    if (debug && allowNativeGraphics)
        throw new TypeError('debug and native graphics require separate pipe hosts and cannot be combined');
    const enableNativeGraphics = allowNativeGraphics;
    if (numericProfile === 'portable-integer') {
        const parsed = parseCompilerSource(source, {filename, allowFileIO: false});
        if (parsed.parser.graphicsToken)
            parsed.parser.error('interactive graphics require a WASM application or an opted-in native C99 application and a graphics host',
                parsed.parser.graphicsToken, 'unsupported-graphics-target');
        return generateCompactC({...parsed, target, numericProfile});
    }
    if (isCompactTarget(target)) throw new TypeError(`${target} requires the explicitly bounded portable-integer numeric profile`);
    const platform = compilerPlatform(target);
    if (!['native-bbcsdl', 'binary64', 'extended'].includes(numericProfile))
        throw new TypeError(`unknown numeric profile ${numericProfile}`);
    if (target !== 'native' && numericProfile !== 'binary64')
        throw new TypeError('board targets require the binary64 numeric profile');
    const {prepared, parser, main} = parseCompilerSource(source, {filename, allowFileIO: enableFileIO});
    if (parser.timeStringToken && target !== 'native')
        parser.error('TIME$ requires a hosted native target with a wall clock', parser.timeStringToken, 'unsupported-syntax');
    if (parser.graphicsToken && !['wasm32-wasi', 'wasm32-brickwright'].includes(target) && !enableNativeGraphics)
        parser.error('interactive graphics require a WASM application or an opted-in native C99 application and a graphics host',
            parser.graphicsToken, 'unsupported-graphics-target');
    const generator = new Generator(prepared, parser, target, numericProfile, {debug}),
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
    // BASIC error trapping already unwinds its owned scopes explicitly. On
    // MinGW x64, use the supported plain-C jump mode rather than asking the
    // Windows CRT to unwind SEH frames supplied by compiler-specific headers.
    // This must precede every header and must not affect nontrapping programs.
    const mingwErrorTrapping = target === 'native' && parser.hasErrorTrapping ? [
        '#if defined(__MINGW32__) && defined(__x86_64__) && !defined(__arm64ec__)',
        '#ifndef __USE_MINGW_SETJMP_NON_SEH',
        '#define __USE_MINGW_SETJMP_NON_SEH 1',
        '#endif', '#endif', ''
    ].join('\n') : '';
    const prelude = `/* Generated by CrispBASIC's independent C99 compiler.\n * Source: ${filename.replace(/[\r\n*\/]/g, '_')}\n * The generated program does not contain or invoke a BASIC interpreter.\n */\n${mingwStdio}${mingwErrorTrapping}#include <stdint.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n#include <math.h>\n#include <float.h>\n#include <limits.h>\n#include <stddef.h>\n${parser.hasErrorTrapping ? '#include <setjmp.h>\n' : ''}${parser.timeStringToken ? '#include <time.h>\n' : ''}static unsigned long cb_line;\nstatic void cb_fail(const char *message);\n`;
    const numeric = `\n${parser.graphicsToken ? '#define CB_GRAPHICS_HOST 1\n' : ''}${parser.parameterArrays.size || parser.hasReturnParameters || parser.hasPrivateBindings || parser.hasArrayExpressions ? '#define CB_ARRAY_REFERENCES 1\n' : ''}${parser.hasPrivateBindings ? '#define CB_PRIVATE_BINDINGS 1\n' : ''}${parser.hasReturnArrayParameters ? '#define CB_RETURN_ARRAY_PARAMETERS 1\n' : ''}${parser.hasReturnParameters ? '#define CB_RETURN_PARAMETERS 1\n' : ''}${parser.hasGosub ? '#define CB_HAS_GOSUB 1\n' : ''}${parser.hasErrorTrapping ? '#define CB_HAS_ERROR_TRAPPING 1\n' : ''}${parser.hasStructs ? '#define CB_HAS_STRUCTS 1\n' : ''}${generator.hasStagedStructCalls ? '#define CB_STAGED_STRUCT_CALLS 1\n' : ''}${parser.hasFileIO ? '#define CB_HAS_FILE_IO 1\n' : ''}${parser.timeStringToken ? '#define CB_HAS_TIME_STRING 1\n' : ''}#define CB_FATAL_ERROR_CODE ${numericProfile === 'binary64' ? 255 : 512}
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
            (parser.hasFileIO ? '\n' + fileIORuntime.replace(/\blong double\b/g, 'cb_real') : '') +
            (debug ? '\n' + debugRuntime.replace(/\blong double\b/g, 'cb_real') : '') +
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
            ...(parser.graphicsToken ? {graphicsHostABI: 1, ...(enableNativeGraphics ? {graphicsTransport: 'native-pipe'} : {})} : {}),
            ...(debug ? {debugProtocol: 1} : {}),
            variables: generator.variables.size,
            arrays: generator.arrays.size,
            procedures: parser.definitions.length
        }
    };
}
