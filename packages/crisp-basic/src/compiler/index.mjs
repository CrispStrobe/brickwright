// SPDX-License-Identifier: BSD-3-Clause
// Original BASIC-to-C compiler. This frontend does not use the BBCSDL parser,
// evaluator or tokenizer, or any third-party BASIC compiler implementation.
import {classifyOSCommand, lowercaseLiteralRefusal, parseCInteger, parseKeyCommand, parseOnOff, resolveOSCommand, resolveOSCommandPrefix} from './os-command.mjs';
import {sysPointerParam, sysProvider, SYS_SETTABLE_VARIABLES, SYS_VARIABLES} from './sys-call.mjs';
import {chainRuntime, fileGetRuntime, hostStartupRuntime, hostValueRuntime, osPrelude, osRuntime} from './os-runtime.mjs';
import {prepareSource, SourceError} from '../source.mjs';
import {compilerPlatform} from './platform.mjs';
import runtime, {fileIORuntime, debugRuntime, memoryProfilePrelude, memoryProfileRuntime} from './runtime.mjs';
import {rawFileInput, rawMemoryRuntime, systemStringRuntime, rawUnaryOperators, admitRawMemory, parseRawUnary, parseRawInfix, parseAddressOf, parsePtr,
    parseRawStore, parseRawDim, parseArrayRepoint, rawArrayRepoint, rawExpression, rawStore, rawDim, rawLocal, rawStaticBindings, chainStatics} from './raw-memory.mjs';
import {generateCompactC} from './compact.mjs';
import {isVduVariable, resolveVduMember, VDU_STRUCTURES, vduStructureRuntime} from './vdu-variables.mjs';
import {isCompactTarget} from './compact-platforms.mjs';
import {parseIndirectCall, parseRoutineReference, isIndirectNode, collectRoutines, routineAddressExpression, indirectCall,
    routineTable, routineRuntime} from './routines.mjs';
import {evalPrelude, evalRuntime, readsEvalAccumulator} from './eval.mjs';
import {prepareAssembly, parseAssemblyItem, guestStatement, parseGuestMemory, parseGuestCall, guestInvocation, guestCall, guestRead, guestStore} from './assembly.mjs';
import {guestRuntime} from './guest-runtime.mjs';
import {guestVersions} from '../assembler/format.mjs';
import {hostRoutineRuntime} from './host-routines.mjs';
import {LIBRARY_LINE_BASE, libraryUnitOf, linkLibraries, selectSegments, LinkRetry, installKey, libraryFileName} from './linkage.mjs';

// The units of the program being compiled, so that a diagnostic at a linked
// library record names the library file and its physical line.
let linkContext = null;

export class CompileError extends SourceError {
    constructor(message, token, filename, code = 'unsupported-syntax') {
        const unit = linkContext && token?.line >= LIBRARY_LINE_BASE ? linkContext.units[libraryUnitOf(token.line)] : null;
        if (unit) filename = unit.filename;
        super(message, {filename, line: unit ? token.line % LIBRARY_LINE_BASE : token?.line ?? 1, column: token?.column ?? 1, code});
        this.name = 'CompileError';
        // Library records have line number 0 in the reference (ERL 0).
        this.basicLine = unit ? 0 : token?.basicLine ?? this.line;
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
// PAGE and HIMEM exist only in hosted memory profile 1: the native target
// with exact 64-bit integers. Every other route names why it refuses them.
// Inventory tooling only: collectCompilerDiagnostics() sets this sink so the
// parser and generator record refusals and continue. Compilation never sets it.
let recoverySink = null;
const defaultMemoryRefusal = 'PAGE and HIMEM need hosted memory profile 1 (native target, native-bbcsdl numbers)';
function memoryRefusalFor(target, numericProfile) {
    if (numericProfile === 'portable-integer')
        return 'PAGE and HIMEM need hosted memory profile 1; compact targets have no interpreter memory image';
    if (target !== 'native')
        return `PAGE and HIMEM need hosted memory profile 1; ${target} has no reserved native address range`;
    if (numericProfile !== 'native-bbcsdl')
        return `PAGE and HIMEM need hosted memory profile 1; ${numericProfile} numbers are not an exact address contract`;
    return null;
}
// CHAIN/RUN name$ hands the run to the native SDL renderer (graphics ABI
// revision 5, operation 80), so it needs the native graphics pipe.
const defaultChainRefusal = 'it needs the native graphics pipe (native target, allowNativeGraphics)';
function chainRefusalFor(target, nativeGraphics) {
    if (target !== 'native') return `${target} has no such renderer`;
    return nativeGraphics ? null : 'it needs the native graphics pipe (allowNativeGraphics)';
}
// SYS executes in the native SDL renderer (graphics ABI revision 5,
// operation 22): the native target, exact 64-bit integers for addresses,
// and the opted-in native graphics pipe that reaches the renderer.
const defaultSysRefusal = 'SYS needs the native SDL provider (native target, native-bbcsdl numbers, native graphics)';
function sysRefusalFor(target, numericProfile, nativeGraphics) {
    if (numericProfile === 'portable-integer')
        return 'SYS needs the native SDL provider; compact targets have no native calls';
    if (target !== 'native')
        return `SYS needs the native SDL provider; ${target} has no SYS provider`;
    if (numericProfile !== 'native-bbcsdl')
        return `SYS needs the native SDL provider; ${numericProfile} numbers cannot hold 64-bit native addresses exactly`;
    if (!nativeGraphics)
        return 'SYS executes in the native SDL renderer; it needs the native graphics pipe (allowNativeGraphics)';
    return null;
}
// Binary64 %% storage keeps the reference interpreter's int64 variant: the
// WASM BBCSDL build stores the same tagged int64 as its native siblings, and
// only real-to-integer range checks differ (checked, not saturating). The
// hosted native and both WASM routes are qualified against that reference;
// firmware/board routes keep an explicit refusal until they are qualified.
const wideIntegerBinary64Targets = new Set(['native', 'wasm32-wasi', 'wasm32-brickwright']);
function wideIntegerRefusalFor(target, numericProfile) {
    if (numericProfile !== 'binary64' || wideIntegerBinary64Targets.has(target)) return null;
    return `64-bit integer variables are not yet qualified on the ${target} binary64 route`;
}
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

function keywordAt(text, index) {
    return keywords.find(word => {
        if (!text.startsWith(word, index)) return false;
        const next = text[index + word.length] ?? '';
        if (parenthesizedKeywords.has(word)) return next === '(';
        return !delimitedKeywords.has(word) || !/[A-Za-z_0-9@`]/.test(next);
    });
}

// Tokens after which the pinned tokenizer re-enters statement-start mode.
// Spaces keep that mode; the previous record's end also starts a statement.
// Event and error registrations whose handler text may continue after ELSE.
const elseTailEvents = new Set(['ERROR', 'CLOSE', 'TIME', 'MOVE', 'MOUSE', 'SYS']);
const starCommandKeywords = new Set(['THEN', 'ELSE', 'REPEAT', 'ERROR', 'CLOSE', 'MOUSE', 'MOVE', 'SYS']);
function starCommandPosition(previous) {
    return !previous || previous.kind === 'eol' || (previous.kind === 'operator' && previous.value === ':') ||
        (previous.kind === 'keyword' && starCommandKeywords.has(previous.value));
}
// lowercase: lex as with *LOWERCASE ON (liston bit 3), where bbeval.c con()
// also takes a lowercase e as the exponent. Only DATA expressions are lexed
// so; program text records the literals whose reading the flag would change.
function tokenize(prepared, {dataExpression = false, lowercase = false} = {}) {
    const result = [], delimiters = [];
    // In DATA, READ evaluates the text with con(), which takes the exponent
    // letter and its sign even without digits (1E is 1.0).
    const numberPattern = new RegExp(`^(?:\\d+(?:\\.\\d*)?|\\.\\d${dataExpression ? '*' : '+'})(?:${lowercase ? '[Ee]' : 'E'}[+-]?\\d${dataExpression ? '*' : '+'})?`);
    let pendingContinuation = null;
    for (let recordIndex = 0; recordIndex < prepared.lines.length; recordIndex++) {
        const record = prepared.lines[recordIndex];
        const {text, line, basicLine} = record;
        if (record.assemblyTokens) {
            if (pendingContinuation) throw new CompileError('Continuation into assembler', pendingContinuation, prepared.filename);
            result.push(...record.assemblyTokens, {kind: 'eol', value: '\n', line, basicLine, column: text.length + 1});
            continue;
        }
        let i = 0;
        const add = (kind, value, column) => {
            result.push({kind, value, line, basicLine, column: column + 1});
            if (kind === 'operator') {
                if (value === '(' || value === '{') delimiters.push(value);
                else if (value === ')' && delimiters.at(-1) === '(') delimiters.pop();
                else if (value === '}' && delimiters.at(-1) === '{') delimiters.pop();
            } else if (kind === 'eol') delimiters.length = 0;
        };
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
            // In a structure declaration or after an adjacent member dot,
            // digits are part of a name, not a numeric literal. Keep its exact
            // spelling (0%, 00%, 1E2 and 1e2 are different members). Parentheses
            // still contain ordinary dimension/subscript expressions.
            const previous = result.at(-1);
            const adjacent = previous?.line === line &&
                previous.column + previous.value.length === start + 1;
            if (!dataExpression && ch === '.' && /[0-9]/.test(text[i + 1] ?? '') &&
                adjacent && ((previous.kind === 'name' && !/^(PROC|FN)/.test(previous.value) &&
                    !/[%$#&]$/.test(previous.value)) ||
                    (previous.kind === 'operator' && previous.value === '}'))) {
                add('operator', '.', start);
                result.at(-1).numericMemberDot = true;
                i++;
                continue;
            }
            if (!dataExpression && (delimiters.at(-1) === '{' ||
                (previous?.numericMemberDot && adjacent))) {
                const member = /^[0-9][A-Za-z_0-9`]*(?:\$|%%|%|#|&)?/.exec(text.slice(i));
                if (member) {
                    const tail = i + /^[0-9]+/.exec(member[0])[0].length;
                    // The reference still tokenizes a keyword after the
                    // leading digits: 0PI is invalid while 0PIx is a name.
                    // Reuse ordinary keyword delimiters rather than accepting
                    // tokenized keywords or PROC/FN names as member text.
                    if (!keywordAt(text, tail)) {
                        add('name', member[0], start);
                        result.at(-1).numericMember = true;
                        i += member[0].length;
                        continue;
                    }
                }
            }
            const number = numberPattern.exec(text.slice(i));
            if (number) {
                i += number[0].length;
                add('number', number[0].replace('e', 'E'), start);
                if (!dataExpression && text[i] === 'E') result.at(-1).incompleteExponent = true;
                // bbeval.c con(): with *LOWERCASE ON this e is the exponent.
                if (!lowercase && text[i] === 'e') result.at(-1).lowercaseExponent = true;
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
                // bbeval.c accumulates the digits in 64 bits (higher bits shift
                // out) and, unless *HEX 64 is on, keeps the low 32 bits sign-
                // extended. *HEX is refused, so the default always applies.
                const value = BigInt((ch === '&' ? '0x' : '0b') + m[0].slice(1));
                add('number', BigInt.asIntN(32, value).toString(), start);
                i += m[0].length;
                continue;
            }
            if (ch === '@' && text[i + 1] === '%') {
                add('name', '@%', start);
                i += 2;
                continue;
            }
            // Named system variables are a separate namespace, never ordinary
            // variables. Structure forms such as @vdu.hf% start with @vdu.
            const systemVariable = !dataExpression && ch === '@' && /^@[A-Za-z_][A-Za-z0-9_]*[%$&#]?/.exec(text.slice(i));
            if (systemVariable) {
                add('sysvar', systemVariable[0], start);
                i += systemVariable[0].length;
                continue;
            }
            if (/[A-Za-z_`]/.test(ch)) {
                // '@' is a name character after the first (bbmain.c range1), so
                // FN_listbox@dlg is one routine name, as libraries use it.
                const fn = !dataExpression && /^(PROC|FN)([A-Za-z_0-9`@]+(?:\$|%%|%|#|&)?)/.exec(text.slice(i));
                if (fn) {
                    add('name', fn[0], start);
                    i += fn[0].length;
                    continue;
                }
                const kw = !dataExpression && keywordAt(text, i);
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
            // The reference stops tokenizing after '*' in statement-start
            // ("left") mode: the rest of the physical line, including colons,
            // quotes and keywords, is literal star-command text.
            if (ch === '*' && !dataExpression && starCommandPosition(result.at(-1))) {
                const t = {line, basicLine, column: start + 1};
                if (continued)
                    throw new CompileError('a star command on a continued line is outside the compiled continuation subset',
                        t, prepared.filename, 'unsupported-continuation');
                const command = text.slice(i + 1);
                if (command.endsWith('\\'))
                    throw new CompileError('a star command consumes a trailing backslash; continued star commands are outside the compiled subset',
                        t, prepared.filename, 'unsupported-continuation');
                add('oscommand', '*' + command, start);
                result.at(-1).command = command;
                i = text.length;
                break;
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
    // Keep each token's original physical position. Conventional paired
    // expression continuations may also form a complete block-IF header or
    // an inline IF whose condition consumes every join. A chain ending in
    // ENDPROC may also join two guard lists immediately before an IF.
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
            const first = group[0], last = group.at(-2);
            const blockIf = first.kind === 'keyword' && first.value === 'IF' &&
                last?.kind === 'keyword' && last.value === 'THEN' &&
                group.at(-1)?.kind === 'eol' &&
                prepared.lines.find(record => record.line === last.line).text.length ===
                    last.column - 1 + last.value.length &&
                !group.some(t => t.kind === 'operator' && t.value === ':') &&
                !group.some(t => t.kind === 'keyword' && controls.has(t.value) &&
                    t !== first && t !== last);
            const startsWithIf = first.kind === 'keyword' && first.value === 'IF';
            const afterMarker = group[group.indexOf(marker) + 1];
            const endprocChain = startsWithIf && last?.kind === 'keyword' && last.value === 'ENDPROC' &&
                afterMarker.kind === 'keyword' && afterMarker.value === 'IF' &&
                !group.some(t => (t.kind === 'continuation' && t !== marker) ||
                    (t.kind === 'operator' && t.value === ':') ||
                    (t.kind === 'keyword' && controls.has(t.value) && t.value !== 'IF' && t !== last));
            const inlineIf = !blockIf && startsWithIf &&
                group.at(-1)?.kind === 'eol' &&
                !group.some(t => t.kind === 'keyword' && controls.has(t.value) && t !== first &&
                    !(['THEN', 'ELSE'].includes(t.value) && t.line === group.at(-1).line));
            // An ELSE-tail join: every marker directly follows ELSE, so each
            // later record begins a new statement of the ELSE clause. The
            // reference IF scans only its own record for ELSE, which here
            // always holds one; ELSE and event/error registration skip to the
            // record's CR, and the statement loop then skips every record
            // that begins with the paired backslash. Joining is therefore
            // exact for the admitted statements below.
            const markers = group.filter(t => t.kind === 'continuation');
            const elseTail = !blockIf && !inlineIf && !endprocChain && markers.every(m => {
                const before = group[group.indexOf(m) - 1];
                return before?.kind === 'keyword' && before.value === 'ELSE';
            });
            const elseTailControl = (t, index) => {
                const previous = group[index - 1], next = group[index + 1];
                switch (t.value) {
                case 'IF': case 'ELSE': case 'ERROR': case 'QUIT': case 'END': case 'RETURN':
                case 'ENDPROC': case 'RESTORE': case 'EXIT':
                    return true;
                // THEN closing the final record would open a block IF.
                case 'THEN': return next?.kind !== 'eol' && next?.kind !== 'eof';
                case 'ON': return next?.kind === 'keyword' && elseTailEvents.has(next.value);
                case 'LOCAL': return previous?.kind === 'keyword' && (previous.value === 'RESTORE' ||
                    (elseTailEvents.has(previous.value) && group[index - 2]?.value === 'ON'));
                case 'REPEAT': case 'WHILE': case 'FOR':
                    return previous?.kind === 'keyword' && previous.value === 'EXIT';
                default: return false;
                }
            };
            // A WHEN list may join before its first colon. A failed WHEN
            // resumes the reference search at the next physical record, which
            // begins with the paired backslash and is never a WHEN; a match
            // finishes the list through nxt(), which joins records.
            const colon = group.findIndex(t => t.kind === 'operator' && t.value === ':');
            const whenList = !elseTail && first.kind === 'keyword' && first.value === 'WHEN' &&
                markers.every(m => colon < 0 || group.indexOf(m) < colon);
            // A SYS call's arguments and TO join through nxt(). Every SYS is
            // refused by name, so admitting the join only reports that name.
            const sysCall = !elseTail && !whenList && first.kind === 'keyword' && first.value === 'SYS' &&
                colon < 0 && group.filter(t => t.kind === 'keyword' && controls.has(t.value)).length <= 1;
            // UNTIL evaluates its condition through nxt(), which joins
            // records; the loop decision follows the complete condition.
            const untilJoin = !elseTail && !whenList && first.kind === 'keyword' && first.value === 'UNTIL' &&
                group.filter(t => t.kind === 'keyword' && controls.has(t.value)).length === 1;
            // OSCLI and graphics statements read their operands through
            // nxt() as well. Entering a later record directly differs.
            const operandJoin = !elseTail && first.kind === 'keyword' &&
                ['OSCLI', 'MOVE', 'DRAW', 'RECTANGLE', 'CIRCLE'].includes(first.value);
            const control = group.find((t, index) => t.kind === 'keyword' && controls.has(t.value) &&
                !(whenList && t === first) && !(sysCall && t.value === 'TO') && !(untilJoin && t === first) &&
                !(blockIf && (t === first || t === last)) &&
                !(inlineIf && (t === first || ['THEN', 'ELSE'].includes(t.value))) &&
                !(endprocChain && (t.value === 'IF' || t === last)) &&
                !(elseTail && elseTailControl(t, index)));
            if (control)
                throw new CompileError(`${control.value} on a continued logical line is outside the compiled continuation subset`,
                    marker, prepared.filename, 'unsupported-continuation');
            if (blockIf) {
                first.continuedBlockIf = true;
                first.continuedBlockIfLines = [...new Set(group.filter(t => t.line !== first.line)
                    .map(t => t.basicLine))];
            }
            if (inlineIf || endprocChain) {
                first.continuedInlineIf = inlineIf;
                first.continuedInlineIfEndLine = group.at(-1).line;
                first.continuedInlineIfMarker = marker;
                first.continuedInlineIfLines = [...new Set(group.filter(t => t.line !== first.line)
                    .map(t => t.basicLine))];
            }
            if (elseTail || whenList || sysCall || untilJoin || operandJoin)
                first.continuedEntryGuards = [...new Set(group.filter(t => t.line !== first.line)
                    .map(t => t.basicLine))].map(basicLine => [basicLine, elseTail ? 'a continued ELSE clause'
                        : whenList ? 'a continued WHEN list' : untilJoin ? 'a continued UNTIL condition'
                            : operandJoin ? `a continued ${first.value} statement` : 'a continued SYS statement']);
            for (let index = 0; index < group.length; index++) {
                const t = group[index];
                t.continued = true;
                if (elseTail) t.continuedElseTail = true;
                if ((elseTail || whenList || sysCall || untilJoin || operandJoin) && t.line !== first.line) t.continuedRecordPart = true;
                if (sysCall && t === first) t.continuedSys = true;
                if (blockIf && t.line !== first.line) t.continuedBlockIfPart = true;
                if ((inlineIf || endprocChain) && t.line !== first.line) t.continuedInlineIfPart = true;
                if (endprocChain && t.kind === 'keyword' && (t.value === 'IF' || t === last))
                    t.continuedEndprocChain = marker;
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

// Statement kinds whose meaning in library code depends on program line
// numbers or the program's DATA chain.
const libraryRefusedStatements = new Set(['goto', 'gosub', 'on-jump']);
const NUMBER_RESULT = 1, STRING_RESULT = 2;
// Operation 41 selectors for the host strings; @platform% is selector 6.
const hostStringSelectors = Object.freeze({'@lib$': 1, '@dir$': 2, '@usr$': 3, '@tmp$': 4, '@cmd$': 5});
// The leading literal bytes of a string expression: {text, complete}.
function stringPrefix(node) {
    if (node.kind === 'string') return {text: node.value, complete: true};
    if (node.kind !== 'binary' || node.op !== '+') return null;
    const left = stringPrefix(node.left);
    if (!left?.complete) return left;
    const right = stringPrefix(node.right);
    return right ? {text: left.text + right.text, complete: right.complete} : {text: left.text, complete: false};
}
const pinFns = {FNdigitalRead: [1, 'cb_pin_read'], FNmillis: [0, 'cb_millis']};

// INPUT# into an indirection writes raw memory like a raw store.
const isRawFileInput = node => node.kind === 'file-input' && node.variables.some(variable => variable.kind === 'raw-peek');
// Possible types of a successfully returned value. Zero is the recursive
// bottom (no result established), not a guess that an FN returns a number.
function expressionTypes(node, functionTypes = null) {
    // EVAL's result type is the evaluated text's, known only at run time.
    if (node.kind === 'eval') return NUMBER_RESULT | STRING_RESULT;
    if (node.kind === 'string' || node.kind === 'report-string' || node.kind === 'time-string' || (node.kind === 'file-query' && node.op === 'GET$')) return STRING_RESULT;
    if (['number', 'constant', 'err-code', 'err-line', 'crc16-byte', 'circuit-call', 'circuit-named', 'calendar-days', 'ceildiv-call', 'gcd-call', 'bcd_decode-call', 'isqrt-call', 'popcount16-call', 'search-scalar', 'sort-scalar', 'crc8-byte', 'q8-mul', 'base64-call', 'base64_encode-call', 'hex_encode-call', 'ini-call', 'json-call', 'hex-pair', 'prng-next',
        'graphics-width', 'file-open', 'file-query', 'memory-value',
        'sys-address', 'sys-variable', 'vdu-pointer', 'vdu-address', 'struct-size', 'struct-value', 'struct-offset', 'struct-member-address'].includes(node.kind)) return NUMBER_RESULT;
    if (node.kind === 'array-query' || node.kind === 'struct-array-query') return NUMBER_RESULT;
    if (node.kind === 'guest-call') return NUMBER_RESULT;
    if (node.kind === 'raw-peek' || node.kind === 'guest-peek') return node.type >= 128 ? STRING_RESULT : NUMBER_RESULT;
    if (node.kind === 'raw-address' || node.kind === 'raw-ptr') return NUMBER_RESULT;
    if (node.kind === 'routine-address' || node.kind === 'indirect-call') return NUMBER_RESULT;
    if (node.kind === 'array-reduce')
        return node.name === 'SUM' && node.variable.name.endsWith('$') ? STRING_RESULT : NUMBER_RESULT;
    if (['builtin', 'variable', 'struct-member', 'graphics-value', 'host-value'].includes(node.kind))
        return node.name.endsWith('$') ? STRING_RESULT : NUMBER_RESULT;
    if (node.kind === 'call') {
        if (functionTypes?.has(routineKey(node))) return functionTypes.get(routineKey(node));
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

// The reference stores a PROC/FN name including an opening parenthesis, so
// PROCa and PROCa(...) are distinct routines. Hidden shared bodies carry a key.
function routineKey(node) {
    return node.key ?? node.name + (node.paren ?? (node.kind === 'definition' ? node.params.length > 0 : node.args?.length > 0) ? '(' : '');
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
        returns.set(routineKey(def), values);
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

// A failed inline IF guard enters the next ELSE clause. On the last
// clause it can leave the entire record, even when its last statement returns.
function endsInlineStatement(statement, terminalKinds) {
    if (!statement) return false;
    if (terminalKinds.includes(statement.kind)) return true;
    if (statement.kind !== 'inline-if' || statement.clauses.length < 2) return false;
    return !statement.clauses.at(-1).some(s => s.kind === 'inline-if-guard') &&
        statement.clauses.every(clause => endsInlineStatement(clause.findLast(s => s.kind !== 'noop'), terminalKinds));
}

class Parser {
    constructor(prepared, {dataExpression = false, functionTypes = null, allowFileIO = false, allowCrispLibCRC16 = false, allowCrispLibCircuit = false, circuitApi = null, allowCrispLibSearch = false, allowCrispLibCalendar = false, allowCrispLibCeildiv = false, allowCrispLibGcd = false, allowCrispLibIsqrt = false, allowCrispLibBcdDecode = false, allowCrispLibPopcount16 = false, allowCrispLibSort = false,
        allowCrispLibPrng = false, allowCrispLibHex = false, allowCrispLibJson = false, allowCrispLibIni = false, allowCrispLibBase64 = false, allowCrispLibBase64Encode = false, allowCrispLibHexEncode = false, allowCrispLibQ8 = false, allowCrispLibCRC8 = false,
        rejectDataStructures = false, memoryRefusal = defaultMemoryRefusal, sysRefusal = defaultSysRefusal, nativeHost = false,
        chainRefusal = defaultChainRefusal, link = null, lowercase = false} = {}) {
        // A linked program's tokens: the program's, then each library unit's,
        // each stream ending in its own eof token.
        this.tokens = link ? [tokenize(prepared, {dataExpression}),
            ...link.units.map(unit => tokenize({...prepared, filename: unit.filename, lines: unit.records}))].flat()
            : tokenize(prepared, {dataExpression, lowercase});
        this.link = link;
        // Index of the library unit being parsed, or null in the program.
        this.linkUnit = null;
        this.hasLibraries = !!link;
        this.shadowedDefinitions = 0;
        if (link) prepared = {...prepared, lines: [...prepared.lines, ...link.units.flatMap(unit => unit.records)]};
        this.hasContinuations = this.tokens.some(t => t.continued);
        this.continuedBlockIfLines = new Set(this.tokens.flatMap(t => t.continuedBlockIfLines ?? []));
        this.continuedInlineIfLines = new Set(this.tokens.flatMap(t => t.continuedInlineIfLines ?? []));
        // BASIC line -> description for later records of ELSE-tail and WHEN
        // joins. Entering one directly makes the reference join forward.
        this.continuedEntryGuards = new Map(this.tokens.flatMap(t => t.continuedEntryGuards ?? []));
        this.guest = !!prepared.assemblyLabels;
        this.dataExpression = dataExpression;
        this.hasUnclosedDataArray = false;
        this.recover = dataExpression ? null : recoverySink;
        this.rejectDataStructures = rejectDataStructures;
        this.functionTypes = functionTypes;
        this.allowFileIO = allowFileIO;
        this.allowCrispLibCRC16 = allowCrispLibCRC16;
        this.allowCrispLibCircuit = allowCrispLibCircuit;
        this.circuitApi = circuitApi;
        this.allowCrispLibSearch = allowCrispLibSearch;
        this.allowCrispLibCalendar = allowCrispLibCalendar;
        this.allowCrispLibCeildiv = allowCrispLibCeildiv;
        this.allowCrispLibGcd = allowCrispLibGcd;
        this.allowCrispLibIsqrt = allowCrispLibIsqrt;
        this.allowCrispLibBcdDecode = allowCrispLibBcdDecode;
        this.allowCrispLibPopcount16 = allowCrispLibPopcount16;
        this.allowCrispLibSort = allowCrispLibSort;
        this.allowCrispLibPrng = allowCrispLibPrng;
        this.allowCrispLibHex = allowCrispLibHex;
        this.allowCrispLibJson = allowCrispLibJson;
        this.allowCrispLibCRC8 = allowCrispLibCRC8;
        this.allowCrispLibQ8 = allowCrispLibQ8;
        this.allowCrispLibIni = allowCrispLibIni;
        this.allowCrispLibBase64 = allowCrispLibBase64;
        this.allowCrispLibBase64Encode = allowCrispLibBase64Encode;
        this.allowCrispLibHexEncode = allowCrispLibHexEncode;
        // Native programs compute host values themselves and run admitted
        // filesystem commands with hosted file I/O; other targets need the
        // graphics host for both.
        this.nativeHost = nativeHost;
        this.hasOSCommands = false;
        // *LOWERCASE (liston bit 3): the first constant *LOWERCASE ON, and the
        // first run-time OSCLI string that may select the command.
        this.lowercaseCommand = null;
        this.lowercaseOSCLI = null;
        this.hasHostValues = false;
        this.hasEval = false;
        this.hasHostRoutines = false;
        this.readsUserDirectory = false;
        // P20-C5: CHAIN/RUN name$ and PTR()/^ of the host strings.
        this.hasChain = false;
        this.chainToken = null;
        this.hasSystemStrings = false;
        // null admits PAGE/HIMEM through hosted memory profile 1; otherwise
        // the route's exact reason for refusing them.
        this.memoryRefusal = memoryRefusal;
        this.memoryToken = null;
        // null admits SYS through the native SDL provider; otherwise the
        // route's exact reason for refusing it.
        this.sysRefusal = sysRefusal;
        // Why CHAIN/RUN name$ cannot run on this route, or null on the native
        // SDL route. A statement refusal, so recovery continues past it.
        this.chainRefusal = chainRefusal;
        this.hasSys = false;
        this.rawMemoryToken = null;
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
        this.hasArrayRepoint = false;
        this.hasGosub = false;
        this.hasErrorTrapping = false;
        // Revision 5 event handlers: ON CLOSE/TIME/MOVE/MOUSE/SYS bodies.
        this.eventHandlers = [];
        this.hasEvents = false;
        this.inEventHandler = false;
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
        // Statement levels of the ELSE branches being parsed, innermost last.
        this.sharedElseLevels = [];
    }
    get token() {
        return this.tokens[this.i];
    }
    is(value) {
        return !['string', 'number', 'name', 'data', 'oscommand', 'sysvar'].includes(this.token.kind) && this.token.value === value;
    }
    take(value) {
        if (this.is(value)) return this.tokens[this.i++];
        return null;
    }
    error(message, token = this.token, code = 'unsupported-syntax') {
        throw new CompileError(message, token, this.filename, code);
    }
    memoryProfile(t) {
        if (this.memoryRefusal !== null) this.error(this.memoryRefusal, t, 'unsupported-memory-profile');
        this.memoryToken ??= t;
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
        // The end of a continued IF header belongs to its condition. It is
        // not an independently executable empty record at the body's entry.
        if (tok?.continuedBlockIfPart || tok?.continuedInlineIfPart || tok?.continuedRecordPart) return undefined;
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
    listItems(end, parse) {
        const out = [];
        if (!this.is(end)) {
            do {
                out.push(parse());
            } while (this.take(','));
        }
        return out;
    }
    list(end, parse) {
        const out = this.listItems(end, parse);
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
            // DIM(s{}): the byte length of the structure's format (bbeval.c
            // dimfunc), laid out as hosted memory profile 1 lays it out.
            admitRawMemory(this, t, 'DIM(struct{})');
            const ref = this.parseStructRef();
            return {kind: 'struct-size', ref, endLine: this.tokens[this.i - 1].line, t};
        }
        if (this.token.kind === 'sysvar' && Object.hasOwn(VDU_STRUCTURES, this.token.value)) {
            const ref = this.parseStructRef();
            return {kind: 'number', value: String(VDU_STRUCTURES[ref.name].size), t};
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
                this.checkNumericMemberAdjacency(ft);
                if (ft.numericMember && /(?:\$|%|#|&)$/.test(ft.value) && this.is('{'))
                    this.error('a nested structure member cannot have a scalar type suffix', ft, 'syntax');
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
    checkNumericMemberAdjacency(member) {
        if (!member.numericMember || !['(', '{', '.'].some(value => this.is(value))) return;
        const delimiter = this.token;
        if (delimiter.line !== member.line || delimiter.column !== member.column + member.value.length)
            this.error('a numeric member name and its following delimiter must be adjacent', delimiter, 'syntax');
        if (delimiter.value === '.') {
            const next = this.tokens[this.i + 1];
            if (next.line !== delimiter.line || next.column !== delimiter.column + 1)
                this.error('a numeric member path must continue immediately after its dot', delimiter, 'syntax');
        }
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
    // A structure as a value (bbeval.c): its data pointer; a nested member
    // a.b{} gives its offset in the parent's data. Structures then become
    // views of raw memory (raw-memory.mjs, struct views).
    structValue(node, t) {
        admitRawMemory(this, t, 'a structure used as a value');
        this.hasStructViews = true;
        if (node.baseIndices)
            this.error('an element of a structure array used as a value is outside the compiled subset', t, 'unsupported-raw-memory');
        if (node.path.length)
            return {kind: 'struct-offset', ref: {...node, path: node.path.slice(0, -1)}, member: node.path.at(-1), t};
        return {kind: 'struct-value', ref: node, t};
    }
    parseStructRef() {
        const t = this.token;
        if (t.kind === 'sysvar' && Object.hasOwn(VDU_STRUCTURES, t.value)) {
            const node = this.vduVariable(t);
            if (node.kind !== 'sys-struct-ref') this.error('expected a structure reference ending with {}', t, 'syntax');
            return node;
        }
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
        const pairs = [];
        let baseIndices = null, previous = nameTok, numericPath = false;
        const finish = node => {
            // A numeric member can occur after alphabetic prefixes or optional
            // {} markers. Validate the entire newly admitted path, including
            // both sides of each dot, rather than only the numeric token.
            if (numericPath) for (const [left, right] of pairs) {
                if (right.line !== left.line || right.column !== left.column + left.value.length)
                    this.error('numeric structure paths require adjacent names, dots and delimiters', right, 'syntax');
            }
            return node;
        };
        const baseOpen = this.take('{');
        if (baseOpen) {
            pairs.push([nameTok, baseOpen]);
            const arrayOpen = this.take('(');
            if (arrayOpen) {
                pairs.push([baseOpen, arrayOpen]);
                if (this.take(')')) {
                    this.expect('}');
                    if (!this.is('.'))
                        return {kind: 'struct-array-ref', base: nameTok.value, t: nameTok};
                    this.error('structure array subscript cannot be empty', nameTok, 'syntax');
                }
                baseIndices = this.list(')', () => this.expression());
                if (!baseIndices.length) this.error('structure array subscript cannot be empty', nameTok, 'syntax');
            }
            const beforeClose = arrayOpen ? this.tokens[this.i - 1] : baseOpen;
            previous = this.expect('}');
            pairs.push([beforeClose, previous]);
            if (!this.is('.'))
                return {kind: 'struct-ref', base: nameTok.value, baseIndices, path: [], t: nameTok};
        }
        const path = [];
        while (this.is('.')) {
            const dot = this.take('.');
            const ft = this.token;
            if (ft.kind !== 'name' || /^(PROC|FN)/.test(ft.value))
                this.error('expected a structure member name after .', ft, 'syntax');
            this.i++;
            numericPath ||= !!ft.numericMember;
            pairs.push([previous, dot], [dot, ft]);
            if (/(?:\$|%|#|&)$/.test(ft.value) && (this.is('{') || this.is('.')))
                this.error('a nested structure member cannot have a scalar type suffix', ft, 'syntax');
            const open = this.take('{');
            if (open) {
                previous = this.expect('}');
                pairs.push([ft, open], [open, previous]);
                path.push(ft.value);
                if (!this.is('.'))
                    return finish({kind: 'struct-ref', base: nameTok.value, baseIndices, path, t: nameTok});
            } else if (this.is('.')) {
                previous = ft;
                path.push(ft.value);
            } else {
                const arrayOpen = this.take('(');
                if (arrayOpen) pairs.push([ft, arrayOpen]);
                const indices = arrayOpen ? this.list(')', () => this.expression()) : null;
                if (indices?.length === 0)
                    this.error('whole-array structure member expressions are outside the compiled subset', ft, 'unsupported-array-expression');
                return finish({kind: 'struct-member', base: nameTok.value, baseIndices, path, field: ft.value, indices, name: ft.value, t: ft});
            }
        }
        this.error('incomplete structure member reference', nameTok, 'syntax');
    }
    callArgument() {
        const routine = parseRoutineReference(this);
        if (routine) return routine;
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
        return {...argument, callLvalue: argument.kind === 'variable' ? argument.t === t :
            argument.kind === 'struct-member' && t.kind === 'name' && t.value === argument.base,
            callEndLine: this.tokens[this.i - 1].line};
    }
    graphics(t) {
        this.graphicsToken ??= t;
    }
    // CHAIN name$ and RUN name$ (bbexec.c TCHAIN; RUN with an argument is
    // CHAIN). The native SDL renderer is the pinned BBCSDL interpreter: it
    // loads and runs the file in the same window, with the state the
    // reference keeps (graphics ABI revision 5, operation 80). Bare RUN
    // restarts this program and stays refused. The route is checked after
    // parsing (compileLinkedSource).
    chain(t) {
        if (t.value === 'RUN' && this.endStatement())
            this.error('RUN restarts the program with its variables cleared; that is outside the compiled subset', t, 'forbidden-feature');
        if (this.chainRefusal !== null)
            this.error(`${t.value} runs the chained program in the native SDL renderer's BBCSDL interpreter; ${this.chainRefusal}`, t, 'unsupported-chain');
        this.chainToken ??= t;
        this.graphics(t);
        this.hasChain = true;
        this.hasOSCommands = true;
        this.hasHostValues = true;
        return {kind: 'chain', value: this.expression(), t};
    }
    // ON CLOSE/TIME/MOVE/MOUSE/SYS [LOCAL] (OFF | handler). As in bbexec.c,
    // LOCAL saves the previous trap for restoration at the routine's exit,
    // OFF clears it and continues the record, and a handler is the rest of
    // the logical line, skipped at registration.
    eventTrap(t, event) {
        this.graphics(t);
        this.hasEvents = true;
        const kind = EVENT_KINDS[event.value];
        const isLocal = !!this.take('LOCAL');
        if (isLocal && !this.context)
            this.error(`ON ${event.value} LOCAL is only valid inside PROC or FN`, t, 'syntax');
        if (this.take('OFF')) return {kind: 'event-trap', event: kind, isLocal, id: 0, t};
        if (this.inEventHandler)
            this.error('an event handler that registers another handler is outside the compiled subset', event,
                'unsupported-event-handler');
        if (this.inInlineIf)
            this.error(`ON ${event.value} inside a single-line IF makes ELSE part of the handler; this form is outside the compiled subset`,
                event, 'unsupported-event-handler');
        const handler = [];
        this.inEventHandler = true;
        try {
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
        } finally {
            this.inEventHandler = false;
        }
        this.checkEventHandler(handler, event);
        const id = this.eventHandlers.length + 1;
        this.eventHandlers.push({id, event: kind, body: handler, context: this.context, t});
        return {kind: 'event-trap', event: kind, isLocal, id, t};
    }
    // A handler runs in whatever dynamic scope is current, so it may use
    // only statements that do not name the registering frame's control
    // flow. Every path must end with RETURN, QUIT, END or ERROR: in the
    // reference, a path that leaves the line continues with the program
    // after the registration, which no compiled handler reproduces.
    checkEventHandler(body, event) {
        const walk = list => {
            for (const s of list) {
                if (s.kind === 'inline-if') { s.clauses.forEach(walk); continue; }
                if (s.kind === 'event-trap' && s.id === 0 && !s.isLocal) continue;
                if (!EVENT_HANDLER_STATEMENTS.has(s.kind))
                    this.error(`${s.t.value ?? s.kind} inside an ON ${event.value} handler is outside the compiled subset`,
                        s.t, 'unsupported-event-handler');
            }
        };
        walk(body);
        if (!endsInlineStatement(body.findLast(s => s.kind !== 'noop'), ['event-return', 'quit', 'end', 'error']))
            this.error(`an ON ${event.value} handler path can continue past its line; end every path with RETURN, QUIT, END or ERROR`,
                event, 'unsupported-event-handler');
    }
    // RESTORE LOCAL unwinds the routine's own stack records up to its
    // PROC/FN frame: LOCALs, formals, local arrays, LOCAL event traps and
    // ON ERROR LOCAL handlers. Loop records are discarded too, so the only
    // compiled form never continues the routine: the rest of its statement
    // list is simple statements ending in ERROR (checked by the generator).
    restoreLocal(t) {
        this.take('LOCAL');
        if (!this.context)
            this.error('RESTORE LOCAL is only valid inside PROC or FN', t, 'syntax');
        this.hasErrorTrapping = true;
        this.context.restoresLocal = true;
        return {kind: 'restore-local', t};
    }
    // A static star command, or an OSCLI whose whole string is a literal:
    // the reference's own classification of the text selects the compiled
    // form (os-command.mjs). *ESC, *SYS and *KEY keep their dedicated host
    // operations; every other admitted command runs through the run-time
    // dispatcher, which executes the same text. Refused commands are refused
    // by their resolved name, including the RUN fallback for unmatched words.
    osCommand(t, text = t.command) {
        const resolved = resolveOSCommand(text);
        if (resolved.kind === 'empty') return {kind: 'noop', t};
        if (resolved.name === 'esc') {
            const state = parseOnOff(text.slice(resolved.argumentOffset));
            if (!state)
                this.error('*ESC arguments with more than eight significant hexadecimal digits have host-library-dependent values',
                    t, 'unsupported-os-command');
            this.graphics(t);
            return {kind: 'graphics-command', operation: 17,
                args: [{kind: 'number', value: state.on ? '0' : '1', t}], t};
        }
        if (resolved.name === 'sys') {
            // The host stores the %i value in its char-sized *SYS flag byte.
            const flags = parseCInteger(text.slice(resolved.argumentOffset));
            if (!flags)
                this.error('*SYS arguments of magnitude 2^31 or more have host-library-dependent values',
                    t, 'unsupported-os-command');
            this.graphics(t);
            return {kind: 'graphics-command', operation: 18,
                args: [{kind: 'number', value: String(flags.value & 255), t}], t};
        }
        if (resolved.name === 'key') {
            const definition = parseKeyCommand(text.slice(resolved.argumentOffset));
            if (definition.error)
                this.error({
                    'bad-key': '*KEY requires a key number from 1 to 24; the reference raises error 251 (Bad key)',
                    'bad-string': '*KEY has an unterminated quoted string; the reference raises error 253 (Bad string)',
                    'escape-past-end': '*KEY ends inside a | escape, which reads past the reference line buffer'
                }[definition.error], t, 'unsupported-os-command');
            this.graphics(t);
            return {kind: 'graphics-bytes', operation: 20, bytes: [definition.key, ...definition.bytes], t};
        }
        const decision = this.osCommandDecision(resolved.name, text.slice(resolved.argumentOffset), t);
        if (decision === 'noop') return {kind: 'noop', t};
        // bbccli.c LOWERCASE: liston bit 3 on or off.
        if (decision.action === 'lowercase') return {kind: 'lowercase', on: decision.on, t};
        return {kind: 'os-command', text, t};
    }
    // The compile-time part of a command whose name is known: refuse it, or
    // record what the run-time dispatcher needs (graphics host, file I/O).
    osCommandDecision(name, argument, t) {
        const decision = classifyOSCommand(name, argument);
        if (decision.action === 'refuse') this.error(decision.reason, t, 'unsupported-os-command');
        if (decision.action === 'noop') return 'noop';
        if (decision.action === 'lowercase') {
            if (decision.on) this.lowercaseCommand ??= t;
            return decision;
        }
        this.hasOSCommands = true;
        if (decision.family === 'host') this.graphics(t);
        else if (decision.family === 'process') {
            // *RUN: the reference's system(), on a native POSIX host only.
            if (!this.nativeHost)
                this.error('OS command *RUN launches a host process; only the native target runs one', t, 'unsupported-os-command');
            if (!this.allowFileIO)
                this.error('OS command *RUN launches a host process; enable file I/O for the native target', t, 'unsupported-os-command');
        } else if (decision.family === 'catalogue') {
            // *DIR formats with COUNT and WIDTH, which this program owns:
            // run the port here, never in a graphics host.
            if (!this.nativeHost || !this.allowFileIO)
                this.error('OS command *DIR prints a directory listing laid out by the interpreter\'s own COUNT and WIDTH; ' +
                    'only the native target with file I/O enabled runs it', t, 'unsupported-os-command');
        } else if (decision.family === 'files') {
            if (!this.nativeHost) {
                if (this.allowFileIO && ['del', 'delete', 'era', 'erase'].includes(name)) this.hasFileIO = true;
                else this.graphics(t);
            } else if (!this.allowFileIO)
                this.error(`OS command *${name.toUpperCase()} needs hosted file I/O; enable file I/O for the native target`,
                    t, 'unsupported-os-command');
        }
        return 'run';
    }
    // OSCLI: a literal string is a static command. A string whose literal
    // prefix decides the reference lookup is checked by that name; any other
    // string reaches the run-time dispatcher, which refuses an unsupported
    // command with its resolved name when it executes.
    osCli(t) {
        const value = this.expression();
        const prefix = stringPrefix(value);
        if (prefix?.complete && !prefix.text.includes('\0')) {
            const cr = prefix.text.indexOf('\r');
            return this.osCommand(t, cr < 0 ? prefix.text : prefix.text.slice(0, cr));
        }
        this.hasOSCommands = true;
        const resolved = prefix && resolveOSCommandPrefix(prefix.text);
        // A run-time string that may select *LOWERCASE may set the flag.
        if (resolved?.kind !== 'empty' && !(resolved?.kind === 'command' && resolved.name !== 'lowercase'))
            this.lowercaseOSCLI ??= t;
        if (resolved?.kind === 'command' && !['esc', 'sys', 'key'].includes(resolved.name))
            this.osCommandDecision(resolved.name, undefined, t);
        else if (resolved?.kind === 'command') this.graphics(t);
        return {kind: 'oscli', value, t};
    }
    // SYS (graphics ABI revision 5, operation 22). The call executes in
    // the native SDL renderer. See src/compiler/sys-call.mjs for the
    // provider table and what each class reproduces.
    // W1b: @vdu%, @vdu{}, @char{} and @size{} live in the native SDL
    // renderer. Members become indirections at renderer addresses (the raw
    // memory runtime carries them there); @vdu% is the renderer's vduvar.
    vduVariable(t) {
        this.i++;
        this.sysRoute(t, 'unsupported-system-variable');
        admitRawMemory(this, t, `the VDU variable ${t.value}`);
        this.hasVduVariables = true;
        const adjacentTo = (left, right) => right.line === left.line && right.column === left.column + String(left.value).length;
        if (t.value === '@vdu%') {
            const pointer = {kind: 'vdu-pointer', t, endLine: t.line};
            const op = this.token;
            if ((this.is('!') || this.is('?')) && adjacentTo(t, op)) {
                this.i++;
                return {kind: 'raw-peek', type: op.value === '?' ? 1 : 4, address: null, base: pointer, offset: this.primary(), t: op};
            }
            return pointer;
        }
        const layout = VDU_STRUCTURES[t.value];
        if (this.is('{')) {
            if (!adjacentTo(t, this.token)) this.error('a structure name and its opening brace must be adjacent', this.token, 'syntax');
            this.i++;
            this.expect('}');
            if (!this.is('.')) return {kind: 'sys-struct-ref', name: t.value, index: layout.index, t, endLine: t.line};
        }
        const path = [];
        let previous = this.tokens[this.i - 1];
        while (this.is('.') && adjacentTo(previous, this.token)) {
            const dot = this.tokens[this.i++], ft = this.token;
            if (ft.kind !== 'name' || /^(PROC|FN)/.test(ft.value) || !adjacentTo(dot, ft))
                this.error('expected a structure member name after .', ft, 'syntax');
            this.i++;
            path.push(ft.value);
            previous = ft;
            if (this.is('{')) {
                this.i++;
                previous = this.expect('}');
            }
        }
        if (!path.length) this.error(`system variable ${t.value} needs a member or {}`, t, 'unsupported-system-variable');
        if (this.is('(') && adjacentTo(previous, this.token))
            this.error(`${t.value}{} has no array members`, this.token, 'unsupported-system-variable');
        const member = resolveVduMember(t.value, path);
        if (member.error) this.error(member.error, t, 'unsupported-system-variable');
        return {kind: 'raw-peek', type: member.type, address: {kind: 'vdu-address', offset: member.offset, t},
            base: null, offset: null, t, vdu: `${t.value}.${path.join('.')}`, endLine: previous.line};
    }
    // A renderer handle followed directly by ! or ? (@hpal%!n): an
    // indirection at a renderer address.
    sysVariableInfix(node) {
        const op = this.token, t = node.t;
        if (!(this.is('!') || this.is('?')) || op.line !== t.line || op.column !== t.column + t.value.length) return node;
        admitRawMemory(this, op, 'indirection');
        this.i++;
        return {kind: 'raw-peek', type: op.value === '?' ? 1 : 4, address: null, base: node, offset: this.primary(), t: op};
    }
    sysRoute(t, code = 'unsupported-sys-call') {
        if (this.sysRefusal !== null) this.error(this.sysRefusal, t, code);
        this.hasSys = true;
        this.graphics(t);
    }
    sysNameEnd(token) {
        return token.kind === 'eof' || token.kind === 'eol' ||
            (!['string', 'number', 'name', 'data', 'oscommand', 'sysvar'].includes(token.kind) &&
                [',', ':', 'ELSE', 'TO'].includes(token.value));
    }
    sysEntry(name, t, functionForm = false) {
        const entry = sysProvider(name);
        if (!entry)
            this.error(`SYS "${name}" is not in the native SDL provider table`, t, 'unsupported-sys-call');
        if (entry.kind === 'refused')
            this.error(`SYS "${name}" is refused: ${entry.reason}`, t, 'unsupported-sys-call');
        if (functionForm && entry.kind !== 'call' && entry.kind !== 'absent')
            this.error(`SYS("${name}") is not in the native SDL provider table`, t, 'unsupported-sys-call');
        // A shell runs in the program's directory: every SYS call first
        // gives the renderer this program's directory (operation 42).
        if (entry.shell) this.hasOSCommands = true;
        return entry;
    }
    // A function name may be a string literal only: the table is checked
    // here. A numeric expression is an address that the renderer returned.
    sysStatement(t) {
        this.sysRoute(t);
        const first = this.token;
        if (first.kind === 'string' && this.sysNameEnd(this.tokens[this.i + 1])) {
            this.i++;
            const name = first.value, entry = this.sysEntry(name, first);
            if (entry.kind === 'absent') {
                // Missing in the renderer: error 51 before any argument is
                // evaluated, so the reference never reads the rest. Present:
                // refused before the arguments as well.
                this.skipSysTail();
                return {kind: 'sys-call', name, absent: entry.platform, args: [], variables: [], t,
                    endLine: this.tokens[this.i - 1].line};
            }
            const args = this.sysArguments(name, entry);
            const variables = this.sysDestination(name);
            return {kind: 'sys-call', name, entry, args, variables, t, endLine: this.tokens[this.i - 1].line};
        }
        if (first.kind === 'string')
            this.error('SYS with a computed function name is outside the native SDL provider table; name the function with a string literal',
                first, 'unsupported-sys-call');
        const address = this.expression();
        const type = expressionTypes(address, this.functionTypes);
        if (this.functionTypes && type !== NUMBER_RESULT)
            this.error('SYS with a computed function name is outside the native SDL provider table; name the function with a string literal',
                first, 'unsupported-sys-call');
        const args = this.sysArguments(null, null);
        const variables = this.sysDestination(null);
        return {kind: 'sys-call', address, args, variables, t, endLine: this.tokens[this.i - 1].line};
    }
    sysArguments(name, entry) {
        const args = [], label = name === null ? 'SYS by address' : `SYS "${name}"`;
        while (this.take(',')) {
            const at = this.token, index = args.length + 1;
            // A pointer parameter (sys-call.mjs, 'ptr4' and 'rect') copies
            // the bytes an address in this program names into the renderer
            // around the call; any other parameter would receive the address.
            const pointer = entry ? sysPointerParam(entry.params[args.length]) : null;
            if (this.is('^') && !pointer)
                this.error(`${label} argument ${index} passes an address in the compiled program's memory (^), which the renderer process cannot use`,
                    at, 'unsupported-sys-call');
            if (this.is('^')) {
                const argument = this.expression();
                if (argument.kind !== 'raw-address' && argument.kind !== 'struct-member-address' && argument.kind !== 'vdu-address')
                    this.error(`${label} argument ${index} must be ^variable alone; the provider copies the ${pointer.bytes} bytes it names`,
                        at, 'unsupported-sys-call');
                args.push({kind: 'sys-pointer-arg', value: argument, bytes: pointer.bytes, write: pointer.write, t: at});
                continue;
            }
            if (at.kind === 'keyword' && at.value === 'PTR' && this.tokens[this.i + 1]?.value === '(')
                this.error(`${label} argument ${index} passes PTR(), an address in the compiled program's memory`,
                    at, 'unsupported-sys-call');
            if (at.kind === 'name' && ['{', '.'].includes(this.tokens[this.i + 1]?.value) &&
                this.tokens[this.i + 1]?.kind === 'operator') {
                const saved = this.i;
                this.i++;
                const node = this.parseStructAccess(at);
                // BBCSDL passes a structure's data address. Its bytes are
                // copied into renderer memory for the call and back after it.
                if (node.kind === 'struct-ref' && (this.is(',') || this.is('TO') || this.endStatement())) {
                    admitRawMemory(this, at, 'a structure argument');
                    args.push({kind: 'sys-struct-arg', ref: node, t: at});
                    continue;
                }
                this.i = saved;
                if (node.kind === 'struct-ref' || node.kind === 'struct-array-ref')
                    this.error(`${label} argument ${index} passes the structure ${at.value}{} inside an expression; only a whole structure argument is copied to the renderer`,
                        at, 'unsupported-sys-call');
            }
            const argument = this.expression();
            if (entry && (entry.params[args.length] === 'int' || pointer) &&
                expressionTypes(argument, this.functionTypes) === STRING_RESULT)
                this.error(`${label} argument ${index} is a string where the function takes an integer or pointer`,
                    at, 'unsupported-sys-call');
            // A computed pointer may still name this program's memory; the
            // run time decides (cb_sys_pointer_in).
            args.push(pointer ? {kind: 'sys-pointer-arg', value: argument, bytes: pointer.bytes, write: pointer.write, t: at} : argument);
        }
        if (entry && args.length < entry.params.length)
            this.error(`${label} needs ${entry.params.length} argument${entry.params.length === 1 ? '' : 's'}; with fewer it reads registers the reference leaves undefined`,
                this.token, 'unsupported-sys-call');
        if (args.length > 255) this.error(`${label} has more than 255 arguments`, this.token, 'unsupported-sys-call');
        return args;
    }
    // TO stores the result as BBCSDL does for 32-bit (%) and 64-bit (%%)
    // integer variables. Other destinations change the call (a real
    // destination uses the floating-point return register on ARM).
    sysDestination(name) {
        const to = this.take('TO');
        if (!to) return [];
        const label = name === null ? 'SYS by address' : `SYS "${name}"`, at = this.token;
        const variable = this.variable();
        if (variable.kind !== 'variable' || variable.indices !== null || !/[A-Za-z0-9_`@]%%?$/.test(variable.name))
            this.error(`${label} TO needs a scalar integer variable (% or %%); other destinations change how BBCSDL calls the function`,
                at, 'unsupported-sys-call');
        return [variable];
    }
    // The argument text of a call that cannot happen is never interpreted.
    skipSysTail() {
        let depth = 0;
        for (;;) {
            const token = this.token;
            if (token.kind === 'eof' || token.kind === 'eol') return;
            const operator = !['string', 'number', 'name', 'data', 'oscommand', 'sysvar'].includes(token.kind);
            if (depth <= 0 && operator && (token.value === ':' || token.value === 'ELSE')) return;
            if (operator && ['(', '[', '{'].includes(token.value)) depth++;
            if (operator && [')', ']', '}'].includes(token.value)) depth--;
            this.i++;
        }
    }
    // SYS(name$) or SYS name$ in an expression: the renderer's sysadr().
    sysFunction(t) {
        this.sysRoute(t);
        const open = this.take('(');
        const literal = this.token;
        if (literal.kind !== 'string' || (open ? this.tokens[this.i + 1]?.value !== ')' : false))
            this.error('SYS() with a computed function name is outside the native SDL provider table; name the function with a string literal',
                literal, 'unsupported-sys-call');
        this.i++;
        if (open) this.expect(')');
        this.sysEntry(literal.value, literal, true);
        return {kind: 'sys-address', name: literal.value, t, endLine: this.tokens[this.i - 1].line};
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
        if (!this.dataExpression && t.kind === 'keyword' && t.value === 'PTR' && this.tokens[this.i + 1]?.value === '(')
            return parsePtr(this);
        if (this.guest && this.take('USR')) return {kind: 'guest-call', target: this.primary(), t};
        if (!this.dataExpression && t.kind === 'operator' && rawUnaryOperators.has(t.value))
            return this.guest ? parseGuestMemory(this) : parseRawUnary(this);
        if (!this.dataExpression && t.kind === 'operator' && t.value === '^' && this.tokens[this.i + 1]?.kind === 'sysvar' &&
            Object.hasOwn(VDU_STRUCTURES, this.tokens[this.i + 1].value)) {
            // ^@vdu.l.x%: the member's renderer address.
            this.i++;
            const node = this.vduVariable(this.token);
            if (node.kind !== 'raw-peek')
                this.error(`^ of a whole system structure is the address of its descriptor in the interpreter's variable list`, t, 'unsupported-system-variable');
            return {...node.address, t};
        }
        if (!this.dataExpression && t.kind === 'operator' && t.value === '^') return parseAddressOf(this);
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
        if (t.kind === 'keyword' && (t.value === 'PAGE' || t.value === 'HIMEM')) {
            this.memoryProfile(t);
            this.i++;
            return {kind: 'memory-value', name: t.value, t};
        }
        if (t.kind === 'keyword' && t.value === 'SYS') {
            this.i++;
            return this.sysFunction(t);
        }
        if (t.kind === 'keyword' && t.value === 'EVAL' && !this.dataExpression) {
            // Run-time EVAL (src/compiler/eval.mjs): the operand is an item.
            if (!this.nativeHost)
                this.error('EVAL needs the native target: its run-time evaluator reads the program\'s variables by name and the host\'s @ values', t, 'unsupported-eval');
            this.i++;
            const value = this.primary();
            this.hasEval = true;
            // EVAL may name @lib$ @dir$ @usr$ @tmp$ @cmd$ @platform%.
            this.hasHostValues = true;
            this.hasOSCommands = true;
            this.readsUserDirectory = true;
            return {kind: 'eval', value, t, endLine: this.tokens[this.i - 1].line};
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
                // GET$#ch, GET$#ch BY count, GET$#ch TO terminator: each
                // operand is an item, as the reference's itemi() reads it.
                const ch = this.primary();
                const mode = this.take('BY') ? 1 : this.take('TO') ? 2 : 0;
                return {kind: 'file-query', op: 'GET$', ch, mode, ...(mode ? {operand: this.primary()} : {}), t};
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
        if (t.kind === 'sysvar' && isVduVariable(t.value)) {
            const node = this.vduVariable(t);
            // A structure as a value is its data address (bbeval.c).
            if (node.kind === 'sys-struct-ref')
                return {kind: 'vdu-address', offset: VDU_STRUCTURES[node.name].base, t, endLine: t.line};
            return node;
        }
        if (t.kind === 'sysvar') {
            this.i++;
            const eventValue = EVENT_VALUES.indexOf(t.value);
            if (eventValue >= 0) {
                // Set by each delivered event, like getevt's iMsg/wParam/lParam.
                this.graphics(t);
                this.hasEvents = true;
                return {kind: 'event-value', index: eventValue, t};
            }
            if (Object.hasOwn(SYS_VARIABLES, t.value)) {
                // A renderer handle: meaningful only as a value passed back
                // to the renderer's SYS, or compared.
                this.sysRoute(t, 'unsupported-system-variable');
                return this.sysVariableInfix({kind: 'sys-variable', name: t.value, variable: SYS_VARIABLES[t.value], t, endLine: t.line});
            }
            const selector = hostStringSelectors[t.value];
            if (selector || t.value === '@platform%') {
                // W1a: the host's directories, command line and platform.
                this.hasHostValues = true;
                this.hasOSCommands = true;
                if (t.value === '@usr$') this.readsUserDirectory = true;
                if (!this.nativeHost) this.graphics(t);
                return {kind: 'host-value', name: t.value, selector: selector ?? 6, endLine: t.line, t};
            }
            if (t.value === '@fn%') {
                // fnarr: the interpreter's entry points (host-routines.mjs).
                admitRawMemory(this, t, '@fn%()');
                this.hasHostRoutines = true;
                this.expect('(');
                const index = this.expression();
                this.expect(')');
                return {kind: 'fn-entry', index, endLine: this.tokens[this.i - 1].line, t};
            }
            if (t.value !== '@flags%')
                this.error(`system variable ${t.value} is outside the compiled subset`, t, 'unsupported-system-variable');
            // The host owns *TEMPO, *SYS, *REFRESH and the interpreter flag
            // byte; read the whole little-endian word from it each time.
            this.graphics(t);
            return {kind: 'graphics-value', name: t.value, operation: 19, args: [], endLine: t.line, t};
        }
        if (this.take('INKEY') || this.take('INKEY$')) {
            // INKEY(-256) identifies the interpreter: bbccon.c answers 's'
            // without a window, so a native program without graphics keeps it.
            const values = this.tokens.slice(this.i, this.i + 4).map(token => token?.value);
            if (this.nativeHost && ((values[0] === '(' && values[1] === '-' && values[2] === '256' && values[3] === ')') ||
                (values[0] === '-' && values[1] === '256' && !['(', '.'].includes(values[2])))) {
                const argument = this.primary();
                return {kind: 'graphics-value', name: t.value, operation: 3, args: [argument], identity: true,
                    endLine: this.tokens[this.i - 1].line, t};
            }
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
        if (t.kind === 'keyword' && t.value === 'FN' && !this.dataExpression) return parseIndirectCall(this);
        if (t.kind === 'keyword' && functions.has(t.value)) {
            this.i++;
            let args = [];
            let hex = false;
            if (t.value === 'STR$') hex = !!this.take('~');
            if (this.take('(')) args = this.list(')', () => this.expression());
            else if (t.value !== 'RND') args = [this.primary()];
            return {kind: 'builtin', name: t.value, args, hex, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && this.allowCrispLibIni && !this.dataExpression &&
            (['FNcliniput', 'FNclinifield'].includes(t.value))) {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            if (args.length !== 2) this.error(t.value + ' expects two arguments', t, 'arity');
            this.hasCrispLibIni = true;
            return {kind: 'ini-call', name: t.value, args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && this.allowCrispLibBase64 && !this.dataExpression &&
            (['FNclb64put', 'FNclb64read'].includes(t.value))) {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            if (args.length !== 2) this.error(t.value + ' expects two arguments', t, 'arity');
            this.hasCrispLibBase64 = true;
            return {kind: 'base64-call', name: t.value, args, endLine: this.tokens[this.i - 1].line, t};
        }
        const base64Encoder = this.allowCrispLibBase64Encode && ['FNclb64eput', 'FNclb64eread'].includes(t.value);
        const hexEncoder = this.allowCrispLibHexEncode && ['FNclhexeput', 'FNclhexeread'].includes(t.value);
        if (t.kind === 'name' && !this.dataExpression && (base64Encoder || hexEncoder)) {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            if (args.length !== 2) this.error(t.value + ' expects two arguments', t, 'arity');
            if (hexEncoder) this.hasCrispLibHexEncode = true;
            else this.hasCrispLibBase64Encode = true;
            return {kind: hexEncoder ? 'hex_encode-call' : 'base64_encode-call', name: t.value, args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && this.allowCrispLibJson && !this.dataExpression &&
            (['FNcljsonput', 'FNcljsontokens', 'FNcljsonfield'].includes(t.value))) {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            if (args.length !== 2) this.error(t.value + ' expects two arguments', t, 'arity');
            this.hasCrispLibJson = true;
            return {kind: 'json-call', name: t.value, args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && this.allowCrispLibCRC8 && !this.dataExpression && t.value === 'FNclcrc8') {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            if (args.length !== 2) this.error('FNclcrc8 expects two arguments', t, 'arity');
            this.hasCrispLibCRC8 = true;
            return {kind: 'crc8-byte', args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && this.allowCrispLibCalendar && !this.dataExpression &&
            (t.value === 'FNcldaysinmonth' || t.value === 'FNcldatevalid')) {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            const validate = t.value === 'FNcldatevalid';
            if (args.length !== (validate ? 3 : 2))
                this.error(t.value + (validate ? ' expects three arguments' : ' expects two arguments'), t, 'arity');
            this.hasCrispLibCalendar = true;
            return {kind: 'calendar-days', name: t.value, args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && this.allowCrispLibCeildiv && !this.dataExpression && t.value === 'FNclceildiv') {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            if (args.length !== 2) this.error('FNclceildiv expects two arguments', t, 'arity');
            this.hasCrispLibCeildiv = true;
            return {kind: 'ceildiv-call', args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && this.allowCrispLibGcd && !this.dataExpression && t.value === 'FNclgcd') {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            if (args.length !== 2) this.error('FNclgcd expects two arguments', t, 'arity');
            this.hasCrispLibGcd = true;
            return {kind: 'gcd-call', args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && this.allowCrispLibIsqrt && !this.dataExpression && t.value === 'FNclisqrt') {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            if (args.length !== 1) this.error('FNclisqrt expects one argument', t, 'arity');
            this.hasCrispLibIsqrt = true;
            return {kind: 'isqrt-call', args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && this.allowCrispLibBcdDecode && !this.dataExpression && t.value === 'FNclbcddecode') {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            if (args.length !== 1) this.error('FNclbcddecode expects one argument', t, 'arity');
            this.hasCrispLibBcdDecode = true;
            return {kind: 'bcd_decode-call', args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && this.allowCrispLibPopcount16 && !this.dataExpression && t.value === 'FNclpopcount16') {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            if (args.length !== 2) this.error('FNclpopcount16 expects two arguments', t, 'arity');
            this.hasCrispLibPopcount16 = true;
            return {kind: 'popcount16-call', args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && this.allowCrispLibQ8 && !this.dataExpression && t.value === 'FNclq8mul') {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            if (args.length !== 2) this.error('FNclq8mul expects two arguments', t, 'arity');
            this.hasCrispLibQ8 = true;
            return {kind: 'q8-mul', args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && this.allowCrispLibHex && !this.dataExpression && t.value === 'FNclhexpair') {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            if (args.length !== 2) this.error('FNclhexpair expects two arguments', t, 'arity');
            this.hasCrispLibHex = true;
            return {kind: 'hex-pair', args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && this.allowCrispLibPrng && !this.dataExpression && t.value === 'FNclprngnext') {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            if (args.length !== 1) this.error('FNclprngnext expects one argument', t, 'arity');
            this.hasCrispLibPrng = true;
            return {kind: 'prng-next', args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && this.allowCrispLibSort && !this.dataExpression && t.value === 'FNclsortafter') {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            if (args.length !== 2) this.error('FNclsortafter expects two arguments', t, 'arity');
            this.hasCrispLibSort = true;
            return {kind: 'sort-scalar', args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && this.allowCrispLibSearch && !this.dataExpression &&
            (t.value === 'FNclsearchmid' || t.value === 'FNclsearchstep')) {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            const arity = t.value === 'FNclsearchmid' ? 2 : 4;
            if (args.length !== arity) this.error(`${t.value} expects ${arity} arguments`, t, 'arity');
            this.hasCrispLibSearch = true;
            return {kind: 'search-scalar', name: t.value, args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && !this.dataExpression && this.circuitApi?.has(t.value)) {
            const signature = this.circuitApi.get(t.value);
            this.i++;
            const args = this.take('(') ? this.list(')', () => this.expression()) : [];
            if (args.length !== signature.length)
                this.error(`${t.value} expects ${signature.length} argument(s)`, t, 'arity');
            if (signature.endsWith('s') && args.at(-1).kind !== 'string')
                this.error(`${t.value} requires a text literal in the compact profile`, args.at(-1).t, 'type');
            this.hasCrispLibNamedCircuit = true;
            return {kind: 'circuit-named', name: t.value, signature, args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && t.value === 'FNclcircuit' && this.allowCrispLibCircuit && !this.dataExpression) {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            if (args.length !== 5) this.error('FNclcircuit expects five arguments', t, 'arity');
            this.hasCrispLibCircuit = true;
            return {kind: 'circuit-call', args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name' && t.value === 'FNclcrc16' && this.allowCrispLibCRC16 && !this.dataExpression) {
            this.i++;
            this.expect('(');
            const args = this.list(')', () => this.expression());
            if (args.length !== 2) this.error('FNclcrc16 expects state and octet', t, 'arity');
            this.hasCrispLibCRC16 = true;
            return {kind: 'crc16-byte', args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (t.kind === 'name') {
            this.i++;
            if (this.dataExpression && this.rejectDataStructures && !/[%$#&]$/.test(t.value) &&
                this.token.line === t.line && this.token.column === t.column + t.value.length &&
                (this.is('{') || this.is('.') || (this.token.kind === 'number' && this.token.value.startsWith('.'))))
                this.error('numeric DATA structure references are outside the compiled subset; use an ordinary value before READ',
                    t, 'forbidden-feature');
            if (!this.dataExpression && t.value.startsWith('PROC')) this.error('a PROC call is not an expression', t, 'syntax');
            // The reference first tries the initializer as an array name
            // (getvar), which raises No such FN/PROC until its DEF scan has
            // run, at the first PROC/FN call. Inside a routine it has run.
            // The WASM reference refuses that function-pointer lookup (255),
            // so only the hosted native route (memory profile 1) admits it.
            if (arrayInitializer && t.value.startsWith('FN') && (!this.context || this.memoryRefusal !== null))
                this.error('the first array initializer requires parentheses around a user function call', t, 'unsupported-array-initializer');
            if (!this.dataExpression && !t.value.startsWith('FN') && (this.is('{') || this.is('.'))) {
                const node = this.parseStructAccess(t);
                if (node.kind === 'struct-ref') return this.structValue(node, t);
                if (node.kind === 'struct-array-ref')
                    this.error('whole structure-array values require a parameter or DIM query', t, 'forbidden-feature');
                return node;
            }
            const hasArgs = !!this.take('(');
            const indexStartLine = hasArgs ? this.token.line : undefined;
            if (this.dataExpression) {
                const indices = hasArgs ? this.listItems(')', () => this.expression()) : null;
                // Numeric READ resolves the array and checks each subscript before
                // it expects a close, including when another token follows the index.
                const dataMissingClose = hasArgs && !this.take(')');
                if (dataMissingClose) this.hasUnclosedDataArray = true;
                return {kind: 'variable', name: t.value, indices, indexStartLine, dataMissingClose, t};
            }
            const isCall = t.value.startsWith('FN');
            const args = hasArgs ? this.list(')', () => isCall ? this.callArgument() : this.expression()) : [];
            if (isCall)
                return {kind: 'call', name: t.value, paren: hasArgs, args, endLine: this.tokens[this.i - 1].line, t};
            const variable = {kind: 'variable', name: t.value, indices: hasArgs ? args : null, indexStartLine, t};
            if (this.guest && (this.is('?') || this.is('!'))) return parseGuestMemory(this, variable);
            return parseRawInfix(this, variable);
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
        if (this.recover && !this.inRecoverableExpression) {
            // Inventory recovery: replace a refused outermost expression by 0.
            const start = this.i;
            this.inRecoverableExpression = true;
            try {
                return this.expression();
            } catch (error) {
                if (!(error instanceof CompileError)) throw error;
                this.recover.push({stage: 'parse', error});
                this.i = start;
                this.skipExpression();
                return {kind: 'number', value: '0', t: this.tokens[start]};
            } finally {
                this.inRecoverableExpression = false;
            }
        }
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
    adjacentStatement(statement) {
        // Assignments and ON ERROR OFF do not test for a statement
        // terminator in the reference (assign/assigns, TON TOFF); the
        // statement loop then executes whatever follows the completed
        // expression. Admit a following assignment, PROC call or IF.
        if (!(['assign', 'on-error-off'].includes(statement.kind) || statement.off) || this.endStatement()) return false;
        return this.token.kind === 'name' ||
            (this.token.kind === 'keyword' && ['IF', 'PRINT', 'ENDPROC', 'END', 'QUIT', 'ERROR'].includes(this.token.value));
    }
    sequence(stops = []) {
        const out = [];
        this.separators(out);
        while (this.token.kind !== 'eof' && !stops.includes(this.token.value) && !this.pendingNext?.length) {
            const entryLine = this.claimLineEntry(this.token);
            const statement = this.statement();
            if (entryLine !== undefined) statement.lineEntry = entryLine;
            out.push(statement);
            if (this.adjacentStatement(statement)) continue;
            if (statement.kind !== 'noop' && !this.endStatement() && !stops.includes(this.token.value))
                this.softError(`unexpected ${this.token.value} after statement`, this.token, 'syntax');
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
                // A block IF ends the clause at its ENDIF. Statements after
                // ENDIF execute on both paths of the reference's guard scan.
                if (stmt.block) break;
                if (this.adjacentStatement(stmt)) continue;
                if (!this.take(':')) {
                    if (stmt.kind !== 'noop' && !this.endStatement())
                        this.softError(`unexpected ${this.token.value} after statement`, this.token, 'syntax');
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
        const record = this.prepared.lines.find(line => line.line === t.line);
        // A DEF that names no PROC or FN (a section marker such as
        // DEF __Menu_Handlers__) is never found by the reference's DEF scan.
        // Executing any DEF skips the rest of its record, so a marker at the
        // start of its record is an empty statement wherever it appears.
        if ((this.token.kind !== 'name' || !/^(PROC|FN)/.test(this.token.value)) &&
            !record.text.slice(0, t.column - 1).trim()) {
            while (!['eol', 'eof'].includes(this.token.kind)) this.i++;
            return {kind: 'noop', t};
        }
        if (this.context) this.error('nested definitions are unsupported', t);
        if (record.text.slice(0, t.column - 1).trim())
            this.error('DEF must start its physical line so BBC BASIC can discover the definition', t,
                'definition-placement');
        const name = this.token;
        if (name.kind !== 'name' || !/^(PROC|FN)/.test(name.value))
            this.error('DEF requires a PROC or FN name', name, 'syntax');
        this.i++;
        const open = this.take('(');
        if (open && this.is(')'))
            this.error('an empty DEF parameter list raises Syntax error when the reference calls it', open, 'syntax');
        const params = open ? this.list(')', () => {
            const returnToken = this.take('RETURN');
            const start = this.i;
            const parameter = this.variable(false, true, true, true);
            if (parameter.kind === 'struct-ref') {
                if (parameter.baseIndices || parameter.path.length)
                    this.error('structure parameters must be plain name{}', parameter.t, 'syntax');
                if (returnToken) this.hasReturnParameters = true;
                return {kind: 'variable', name: parameter.base, indices: null, struct: true,
                    ...(returnToken ? {returnParameter: true} : {}), t: parameter.t};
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
        // The reference keys a routine by its name including any '(':
        // DEF PROCa and DEF PROCa(x) are different routines.
        const def = {kind: 'definition', name: name.value, paren: !!open, params, body: [], t};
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
            if (name.value.startsWith('PROC')) {
                def.body = this.procedureBody();
                if (this.is('DEF')) this.fallIntoDefinition(def);
                else {
                    const endTok = this.expect('ENDPROC');
                    def.endTok = endTok;
                    def.endLine = endTok.line;
                    def.endLineEntry = this.claimLineEntry(endTok);
                }
            } else {
                def.body = this.sequence(['DEF']);
                // Reaching the next DEF skips its header and shares the later
                // records (e.g. dlglib FN_getproc).
                if (this.is('DEF') && this.tokens[this.i + 1]?.kind === 'name' &&
                    this.tokens[this.i + 1].value.startsWith('FN') && !this.fnReturnsBeforeDefinition(def)) {
                    this.fallIntoDefinition(def);
                }
            }
        }
        this.context = null;
        const existing = this.definitions.find(d => routineKey(d) === routineKey(def));
        if (existing) {
            // Every DEF scan (bbexec.c defscan) overwrites an entry it finds,
            // and the program is scanned after the library chain: within one
            // file the last DEF of a name wins, and the program's DEF wins
            // over any library's. The loser stays compiled but unreachable.
            const mine = libraryUnitOf(def.t.line), theirs = libraryUnitOf(existing.t.line);
            if (mine === theirs || mine === -1) this.shadow(existing);
            else if (theirs === -1) this.shadow(def);
            else this.error(`${def.name} is defined by both ${this.link.units[theirs].filename} and ${this.link.units[mine].filename}; ` +
                'a call reaches the one INSTALLed last at run time, which the compiled linkage does not select', t, 'library-collision');
        }
        this.definitions.push(def);
        return {kind: 'noop', multilineDef: !isSingleLineDef, definition: def, t};
    }
    shadow(def) {
        def.key = `${routineKey(def)}\u0000shadowed${++this.shadowedDefinitions}`;
        def.shadowed = true;
    }
    procedureBody() {
        // A DEF section marker inside the body is an empty statement.
        const body = this.sequence(['ENDPROC', 'DEF']);
        while (this.is('DEF') && !/^(PROC|FN)/.test(this.tokens[this.i + 1]?.kind === 'name' ? this.tokens[this.i + 1].value : '')) {
            const entry = this.claimLineEntry(this.token);
            const marker = this.statement();
            if (entry !== undefined) marker.lineEntry = entry;
            body.push(marker);
            this.separators(body);
            body.push(...this.sequence(['ENDPROC', 'DEF']));
        }
        return body;
    }
    fnReturnsBeforeDefinition(def) {
        const result = def.body.findLast(statement => endsInlineStatement(statement, ['return']));
        if (!result) return false;
        if (!def.jumpLines) return true;
        // A numbered record after the result remains enterable by a jump,
        // including a blank or REM that simply falls into the shared body.
        // A computed destination can name any such record.
        return !this.prepared.lines.some(({line, basicLine}) => line > result.t.line && line < this.token.line &&
            (def.jumpLines.has(null) || def.jumpLines.has(basicLine)));
    }
    fallIntoDefinition(def) {
        // A PROC body without ENDPROC runs into the next DEF line, which the
        // reference skips (case TDEF), and continues with that routine's
        // later records: a shared body. Each routine of the chain keeps its
        // own parameters and its own DEF-line statements. The shared records
        // become a hidden parameterless PROC that every entry calls last, so
        // they are emitted once; ENDPROC there returns through each caller.
        const defTok = this.token, nameTok = this.tokens[this.i + 1];
        // A linked PROC that runs into a library DEF the link did not
        // select: relink with that definition and parse again.
        if (this.linkUnit !== null && !this.link.selection.has(defTok.line)) throw new LinkRetry(defTok.line);
        if (!nameTok.value.startsWith(def.name.startsWith('FN') ? 'FN' : 'PROC'))
            this.error(def.name.startsWith('FN') ? 'an FN body that runs into DEF PROC is outside the compiled subset' :
                'a PROC body that runs into DEF FN is outside the compiled subset', defTok, 'definition-fallthrough');
        this.claimLineEntry(defTok);
        this.i++;
        this.context = null;
        const next = this.definition(defTok).definition;
        this.context = def;
        const call = this.sharedBody(next);
        // An FN entry returns the shared records' result.
        def.body.push(def.name.startsWith('FN') ? {kind: 'return', value: {...call, kind: 'call'}, t: call.t} : call);
    }
    sharedBody(target) {
        let hidden = target.sharedBody;
        if (!hidden) {
            const own = [], rest = [];
            for (const statement of target.body) (statement.t.line === target.t.line && !rest.length ? own : rest).push(statement);
            // The DEF record must hold only complete statements: entering
            // through the chain skips that record and nothing else.
            const defIndex = this.tokens.indexOf(target.t);
            let eol = defIndex;
            while (this.tokens[eol].kind !== 'eol' && this.tokens[eol].kind !== 'eof') eol++;
            const first = rest.length ? this.tokens.indexOf(rest[0].t) : this.tokens.indexOf(target.endTok);
            if (this.tokens[eol].line !== target.t.line || first < eol ||
                this.tokens.slice(eol, first).some(token => token.kind !== 'eol' && !(token.kind === 'operator' && token.value === ':')))
                this.error('a shared PROC or FN body requires its DEF record to end before the shared records begin', target.t, 'definition-fallthrough');
            if (target.endTok?.line === target.t.line)
                this.error('a PROC body that runs into a single-record definition continues past its ENDPROC; this is outside the compiled subset', target.t, 'definition-fallthrough');
            if (this.definitions.some(d => d.key === `${routineKey(target)}\u0000shared`))
                this.error('two definitions of one name both continue a shared PROC body; this is outside the compiled subset', target.t, 'definition-fallthrough');
            hidden = {kind: 'definition', name: target.name, key: `${routineKey(target)}\u0000shared`, paren: false, params: [],
                body: rest, t: target.t, endTok: target.endTok, endLine: target.endLine, endLineEntry: target.endLineEntry, sharedRoutine: true};
            target.sharedBody = hidden;
            const entry = {kind: target.name.startsWith('FN') ? 'call' : 'procedure', name: target.name, key: hidden.key, paren: false, args: [],
                endLine: target.t.line, t: target.t};
            target.body = [...own, target.name.startsWith('FN') ? {kind: 'return', value: entry, t: target.t} : entry];
            target.endLine = undefined;
            target.endLineEntry = undefined;
            this.definitions.push(hidden);
        }
        return {kind: 'procedure', name: target.name, key: hidden.key, paren: false, args: [], endLine: target.t.line, t: target.t};
    }
    statement() {
        this.statementLevel++;
        const start = this.i, context = this.context, blockIfDepth = this.blockIfDepth;
        try {
            const node = this.parseStatement();
            // Preserve possible side entries into records after an FN result.
            // Use the same signed BASIC line conversion as frame validation.
            if (context?.name.startsWith('FN') && (node.kind === 'on-jump' ||
                (node.target && ['goto', 'gosub', 'gosub-return'].includes(node.kind)))) {
                context.jumpLines ??= new Set();
                for (const target of node.targets ?? [node.target]) {
                    const literal = literalInteger(target);
                    context.jumpLines.add(literal === null ? null : Number(BigInt.asIntN(32, literal)));
                }
            }
            if (this.linkUnit !== null && libraryRefusedStatements.has(node.kind))
                this.error('line-number jumps in library code are outside the compiled library subset ' +
                    '(the reference resolves line numbers in the program, not the library)', this.tokens[start], 'unsupported-library-form');
            return node;
        } catch (error) {
            if (!this.recover || !(error instanceof CompileError)) throw error;
            // Inventory recovery: record, skip to the statement boundary.
            this.recover.push({stage: 'parse', error});
            this.context = context;
            this.blockIfDepth = blockIfDepth;
            this.skipStatement(start);
            return {kind: 'noop', t: this.tokens[start]};
        } finally {
            this.statementLevel--;
        }
    }
    skipStatement(start = this.i) {
        while (this.token.kind !== 'eof' && this.token.kind !== 'eol' && !this.is(':') && !this.is('ELSE')) this.i++;
        if (this.i === start && this.token.kind !== 'eof') this.i++;
    }
    skipExpression() {
        // Lexical operand (operator operand)* skip for inventory recovery.
        const stop = () => ['eof', 'eol'].includes(this.token.kind) || [':', ',', ')', ';', '}'].some(v => this.is(v));
        const group = () => {
            let depth = 0;
            do {
                if (this.is('(') || this.is('{')) depth++;
                else if (this.is(')') || this.is('}')) depth--;
                this.i++;
            } while (depth > 0 && !['eof', 'eol'].includes(this.token.kind));
        };
        const operator = () => (this.token.kind === 'operator' && !stop() && !this.is('(') && !this.is('{')) ||
            ['AND', 'OR', 'EOR', 'MOD', 'DIV'].some(v => this.is(v));
        for (;;) {
            while (!stop() && (this.is('NOT') || (this.token.kind === 'operator' && !this.is('(') && !this.is('{')))) this.i++;
            if (stop()) return;
            if (this.is('(') || this.is('{')) group();
            else {
                const keyword = this.token.kind === 'keyword';
                this.i++;
                // A function keyword applied without parentheses (ASC"x", STR$n).
                if (keyword && !stop() && !operator() && !this.is('(') &&
                    !['THEN', 'ELSE', 'TO', 'STEP', 'OF', 'BY'].some(v => this.is(v))) continue;
            }
            while (!stop() && (this.is('(') || this.is('{') || this.is('.'))) {
                if (this.is('.')) this.i += 2;
                else group();
            }
            if (!operator()) return;
            this.i++;
        }
    }
    install(t) {
        // INSTALL is linked statically: the path must be a literal or
        // @lib$ + a literal that the caller's hash-locked table resolves.
        const first = this.token, plus = this.tokens[this.i + 1], literal = this.tokens[this.i + 2];
        const form = first.kind === 'sysvar' && first.value === '@lib$' && plus?.kind === 'operator' && plus.value === '+' &&
            literal?.kind === 'string' ? 'lib' : first.kind === 'string' ? 'path' : null;
        const computed = () => this.error('INSTALL with a computed path loads whatever that path names at run time; ' +
            'compiled programs link only libraries named by a string literal or @lib$ + a string literal', t, 'unsupported-install');
        if (form === null) computed();
        const path = this.expression();
        if (!this.endStatement()) computed();
        const text = (form === 'lib' ? literal : first).value;
        const spelling = form === 'lib' ? `@lib$ + ${JSON.stringify(text)}` : JSON.stringify(text);
        if (this.linkUnit !== null)
            this.error('INSTALL inside a library is outside the compiled library subset', t, 'unsupported-install');
        const key = installKey(form, text);
        if (key === null)
            this.error(`INSTALL ${spelling}: only plain file names (letters, digits, _ . -) can be resolved at compile time`, t, 'unsupported-install');
        const unit = this.link ? this.link.units.findIndex(candidate => candidate.keys.includes(key)) : -1;
        if (unit < 0)
            this.error(`INSTALL ${spelling}: ${form === 'lib' ? '@lib$' : 'the current directory'}'s ${libraryFileName(text)} is not in the ` +
                'locked library set supplied to the compiler', t, 'unsupported-install');
        if (this.link.units[unit].numbered)
            this.error(`INSTALL ${spelling}: a library with line numbers is outside the compiled library subset`, t, 'unsupported-install');
        return {kind: 'install', unit, path, t};
    }
    parseProgram(strict = true) {
        const main = this.sequence();
        if (strict && this.pendingNext?.length)
            this.error('NEXT contains variables without enclosing FOR loops', this.pendingNext[0].t, 'syntax');
        if (this.token.kind !== 'eof') {
            if (strict) this.error(`unexpected ${this.token.value}`, this.token, 'syntax');
            return main;
        }
        if (this.link) for (let unit = 0; unit < this.link.units.length; unit++) {
            this.i++;
            this.parseUnit(unit);
        }
        this.linkUnit = null;
        this.checkLowercaseLiterals();
        return main;
    }
    // A program that sets *LOWERCASE ON must not contain a literal whose
    // reading the flag changes (os-command.mjs lowercaseLiteralRefusal).
    // When only a run-time OSCLI could set it, the flag stays unsupported and
    // that OSCLI refuses *LOWERCASE ON when it runs.
    checkLowercaseLiterals() {
        const literal = this.tokens.find(t => t.lowercaseExponent && !t.unlinked);
        if (this.lowercaseCommand && literal)
            this.error(lowercaseLiteralRefusal, literal, 'unsupported-os-command');
        this.hasLowercase = !literal && !!(this.lowercaseCommand || this.lowercaseOSCLI);
    }
    parseUnit(unit) {
        // The reference never executes a library's top-level records: only
        // the definitions selected by the link are parsed.
        this.linkUnit = unit;
        this.mainTerminated = true;
        this.context = null;
        // A library's DATA records, linked or not, are data for RESTORE +n
        // in its linked code (bbexec.c TRESTOR searches the library text).
        this.unitData = [];
        this.unitRestores = false;
        const records = this.link.units[unit].recordMap;
        while (this.token.kind !== 'eof') {
            const t = this.token, previous = this.tokens[this.i - 1];
            const recordStart = ['eol', 'eof'].includes(previous.kind) &&
                !records.get(t.line).text.slice(0, t.column - 1).trim();
            if (recordStart && t.kind === 'keyword' && t.value === 'DEF' && this.link.selection.has(t.line)) {
                this.statement();
                continue;
            }
            if (t.kind === 'eol') { this.i++; continue; }
            if (recordStart && t.kind === 'keyword' && t.value === 'DATA' && this.tokens[this.i + 1]?.kind === 'data')
                this.unitData.push({...this.tokens[this.i + 1], t});
            // Unlinked records take no part in route-level token checks.
            while (!['eol', 'eof'].includes(this.token.kind)) this.token.unlinked = true, this.i++;
        }
        // Only RESTORE +n in the library's linked code can reach them.
        if (this.unitRestores) this.dataEntries.push(...this.unitData);
        this.unitData = [];
    }
    // bbexec.c TCALL: CALL address {, variable}. Each parameter is what
    // getvar() accepts as a variable; the compiled forms are scalars and
    // array elements (host-routines.mjs).
    callStatement(t) {
        admitRawMemory(this, t, 'CALL');
        this.hasHostRoutines = true;
        const target = this.expression(), parameters = [];
        while (this.take(',')) {
            if (this.token.kind === 'name' && this.tokens[this.i + 1]?.value === '(' && this.tokens[this.i + 2]?.value === ')')
                this.error('CALL parameters are compiled for scalar variables and array elements', this.token, 'unsupported-call');
            const v = this.variable();
            if (v.kind !== 'variable' || v.indices?.length === 0)
                this.error('CALL parameters are compiled for scalar variables and array elements', v.t, 'unsupported-call');
            parameters.push(v);
        }
        return {kind: 'call-statement', target, parameters, t};
    }
    // The inline assembler: one record, OPT and NOP (host-routines.mjs).
    assembler(t) {
        admitRawMemory(this, t, 'the inline assembler');
        this.hasHostRoutines = true;
        const items = [];
        for (;;) {
            const token = this.token;
            if (token.kind === 'operator' && token.value === ']' && token.line === t.line) {
                this.i++;
                break;
            }
            if (token.line !== t.line || ['eol', 'eof'].includes(token.kind))
                this.error('assembler code that continues past its record is outside the compiled subset', t, 'unsupported-assembler');
            if (token.kind === 'operator' && token.value === ':') {
                this.i++;
                items.push({kind: 'separator'});
                continue;
            }
            const mnemonic = (token.kind === 'name' || token.kind === 'keyword') ? token.value.toUpperCase() : '';
            if (mnemonic === 'OPT') {
                this.i++;
                items.push({kind: 'opt', value: this.expression(), t: token});
            } else if (mnemonic === 'NOP') {
                this.i++;
                items.push({kind: 'nop', t: token});
            } else this.error(`assembler ${mnemonic || token.value} is outside the compiled subset (OPT and NOP are compiled)`,
                token, 'unsupported-assembler');
            if (!(this.is(':') || this.is(']')))
                this.error('assembler operands are outside the compiled subset', this.token, 'unsupported-assembler');
        }
        return {kind: 'assembler', items, t};
    }
    softError(message, token, code) {
        if (!this.recover) this.error(message, token, code);
        this.recover.push({stage: 'parse', error: new CompileError(message, token, this.filename, code)});
        this.skipStatement();
    }
    parseStatement() {
        const t = this.token;
        if (t.kind === 'guest-asm') return parseAssemblyItem(this);
        if (this.guest && this.take('CALL')) return parseGuestCall(this, t);
        if (this.guest && t.kind === 'operator' && rawUnaryOperators.has(t.value))
            return parseRawStore(this, parseGuestMemory(this), t);
        if (this.is('SPC') || this.is('TAB'))
            this.error('SPC and TAB are supported only as PRINT formatting items', t, 'unsupported-print-format');
        if (t.continued && !(t.continuedBlockIf || t.continuedInlineIf || t.continuedEndprocChain || t.continuedElseTail || t.continuedSys || t.kind === 'name' ||
            (t.kind === 'keyword' && ['PRINT', 'LET', 'TIME', 'DIM', 'OSCLI', 'MOVE', 'DRAW', 'RECTANGLE', 'CIRCLE'].includes(t.value))))
            this.error('continued statements are limited to assignments, PRINT, DIM, PROC calls and supported IF conditions',
                t, 'unsupported-continuation');
        if (t.kind === 'keyword' && t.value === 'PTR' && this.tokens[this.i + 1]?.value === '(') {
            admitRawMemory(this, t, 'PTR() assignment');
            const name = this.tokens[this.i + 2], after = this.tokens[this.i + 3];
            if (name?.kind === 'name' && !/^(PROC|FN)/.test(name.value) && after?.kind === 'operator' && after.value === '{') {
                this.i += 3;
                const ref = this.parseStructAccess(name);
                if (ref.kind !== 'struct-ref' || ref.baseIndices || ref.path.length)
                    this.error('PTR() = re-points a whole named structure; members and structure-array elements are outside the compiled subset',
                        name, 'unsupported-raw-memory');
                this.expect(')');
                this.expect('=');
                this.hasStructViews = true;
                return {kind: 'struct-repoint', ref, value: this.expression(), t};
            }
            if (name?.kind === 'name' && !/^(PROC|FN)/.test(name.value) && after?.kind === 'operator' && after.value === '(') {
                this.i += 2;
                return parseArrayRepoint(this, t);
            }
            this.error('PTR() = re-points an array or structure; scalars and strings are outside the compiled subset',
                t, 'unsupported-raw-memory');
        }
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
        if (t.kind === 'oscommand') {
            this.i++;
            return this.osCommand(t);
        }
        if (t.kind === 'sysvar' && SYS_SETTABLE_VARIABLES.has(t.value) && this.tokens[this.i + 1]?.value === '=') {
            // The renderer's audio device handle (W1c) and display origin,
            // zoom and pan: 32-bit variables in the renderer.
            this.sysRoute(t, 'unsupported-system-variable');
            this.i += 2;
            return {kind: 'sys-variable-set', variable: SYS_VARIABLES[t.value], value: this.expression(), t};
        }
        if (t.kind === 'keyword' && t.value === 'OSCLI') {
            this.i++;
            return this.osCli(t);
        }
        if (t.kind === 'sysvar' && (isVduVariable(t.value) || Object.hasOwn(SYS_VARIABLES, t.value))) {
            let target;
            if (isVduVariable(t.value)) target = this.vduVariable(t);
            else {
                this.i++;
                this.sysRoute(t, 'unsupported-system-variable');
                target = this.sysVariableInfix({kind: 'sys-variable', name: t.value, variable: SYS_VARIABLES[t.value], t, endLine: t.line});
            }
            if (target.kind === 'raw-peek') return parseRawStore(this, target, t);
            if (target.kind === 'sys-struct-ref') {
                this.expect('=');
                return {kind: 'struct-assign', target, source: this.parseStructRef(), t};
            }
            this.error(`assignment to system variable ${t.value} is outside the compiled subset`, t, 'unsupported-system-variable');
        }
        if (t.kind === 'sysvar')
            this.error(`assignment to system variable ${t.value} is outside the compiled subset`, t, 'unsupported-system-variable');
        if (t.kind === 'keyword' && t.value === 'HIMEM') {
            this.memoryProfile(t);
            this.i++;
            this.expect('=');
            return {kind: 'himem-set', value: this.expression(), t};
        }
        if (t.kind === 'keyword' && t.value === 'PAGE')
            this.error(this.memoryRefusal ?? 'PAGE assignment relocates the interpreter\'s program; hosted memory profile 1 keeps PAGE fixed',
                t, 'unsupported-memory-profile');
        if (t.kind === 'keyword' && t.value === 'SYS') {
            this.i++;
            return this.sysStatement(t);
        }
        if (t.kind === 'keyword' && t.value === 'INSTALL') {
            this.i++;
            return this.install(t);
        }
        if (t.kind === 'keyword' && t.value === 'CALL') {
            this.i++;
            return this.callStatement(t);
        }
        if (t.kind === 'operator' && t.value === '[') {
            this.i++;
            return this.assembler(t);
        }
        if (t.kind === 'keyword' && (t.value === 'CHAIN' || t.value === 'RUN')) {
            this.i++;
            return this.chain(t);
        }
        if (forbidden.has(t.value)) this.error(forbidden.get(t.value), t, 'forbidden-feature');
        if (t.kind === 'operator' && rawUnaryOperators.has(t.value)) return parseRawStore(this, parseRawUnary(this), t);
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
            if (!line.text.slice(0, t.column - 1).trim()) (this.linkUnit !== null ? this.unitData : this.dataEntries).push({...raw, t});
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
            if (this.is('LOCAL')) return this.restoreLocal(t);
            // RESTORE +n: the first DATA record at or after the n-th record
            // following this one (n <= 0 counts as 1; bbexec.c TRESTOR).
            if (this.take('+')) {
                // In a library, RESTORE +n names the library's own records.
                if (this.linkUnit !== null) this.unitRestores = true;
                return {kind: 'restore-relative', count: this.expression(), t};
            }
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
                // ON ERROR LOCAL needs no PROC or FN: the reference pushes the
                // previous handler on whatever stack is current, and RESTORE
                // ERROR pops it (bbexec.c TON, TRESTOR).
                const isLocal = !!this.take('LOCAL');
                // ON ERROR LOCAL OFF saves the handler and leaves none active.
                if (isLocal && this.take('OFF')) return {kind: 'on-error', isLocal, off: true, handler: [], t};
                const handler = [];
                let blockTail = null;
                while (this.token.kind !== 'eol' && this.token.kind !== 'eof') {
                    if (this.take(':')) continue;
                    const stmt = this.statement();
                    handler.push(stmt);
                    // Registration skips to the end of the ON ERROR record,
                    // so the lines of a block IF that ends the handler record
                    // also run in normal flow (its first branch); a trapped
                    // error evaluates the condition and selects a branch.
                    if (stmt.block) {
                        blockTail = stmt;
                        break;
                    }
                    if (stmt.kind === 'inline-if' && stmt.clauses.some(clause => clause.some(item => item.block)))
                        this.error('an ON ERROR handler whose inline IF chain opens a block IF is outside the compiled subset',
                            stmt.t, 'unsupported-physical-if');
                    if (this.adjacentStatement(stmt)) continue;
                    if (!this.take(':')) {
                        if (stmt.kind !== 'noop' && !this.endStatement())
                            this.error(`unexpected ${this.token.value} after statement`, this.token, 'syntax');
                        break;
                    }
                }
                if (blockTail?.sharedEndif)
                    this.error('an ON ERROR handler ending in a shared THEN; block is outside the compiled subset', blockTail.t, 'unsupported-physical-if');
                return {kind: 'on-error', isLocal, handler, blockTail, t};
            }
            if (this.endStatement())
                return {kind: 'vdu-bytes', bytes: [23, 1, 1, 0, 0, 0, 0, 0, 0, 0], t};
            // The reference stores the handler's text address and runs it as
            // an implicit GOSUB at a later statement boundary when its host
            // queues the event (graphics ABI revision 5, operations 23/24).
            const event = this.token;
            if (event.kind === 'keyword' && Object.hasOwn(EVENT_KINDS, event.value)) {
                this.i++;
                return this.eventTrap(t, event);
            }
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
                calls.push({kind: 'procedure', name: name.value, paren: !!open, args, endLine: this.tokens[this.i - 1].line, t: name});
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
            // A bare RETURN on the handler's own line resumes the interrupted
            // statement sequence; the handler compiles as a C function.
            if (this.inEventHandler && this.endStatement()) return {kind: 'event-return', t};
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
                while (this.take(',')) {
                    // An indirection target ($^b&(0) at SDLIDE 1671): the
                    // address is taken before the item is read (getput).
                    if (this.token.kind === 'operator' && rawUnaryOperators.has(this.token.value)) {
                        variables.push(parseRawUnary(this));
                        continue;
                    }
                    variables.push(parseRawInfix(this, this.variable()));
                }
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
                    const open = this.tokens[this.i + 1];
                    if (/(?:\$|%|#|&)$/.test(nt.value))
                        this.error('a structure declaration name cannot have a scalar type suffix', nt, 'syntax');
                    if (open.line !== nt.line || open.column !== nt.column + nt.value.length)
                        this.error('a structure declaration name and its opening brace must be adjacent', open, 'syntax');
                    this.i += 2;
                    let indices = null;
                    const arrayOpen = this.take('(');
                    if (arrayOpen) {
                        if (arrayOpen.line !== open.line || arrayOpen.column !== open.column + 1)
                            this.error('a structure array declaration requires adjacent {(', arrayOpen, 'syntax');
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
                if (!v.indices && !this.endStatement() && !this.is(',')) {
                    if (this.guest) {
                        if (v.kind !== 'variable' || /[$&]$/.test(v.name) || this.is('LOCAL'))
                            this.error('Guest DIM needs a numeric scalar and a size', v.t, 'asm-dim');
                        variables.push({kind: 'guest-dim', variable: v, size: this.expression(), t: v.t});
                    } else variables.push(parseRawDim(this, v));
                    continue;
                }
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
            if (!isPrivate && this.is('DATA')) {
                // bbexec.c LOCAL DATA: an LDCHK record saves datptr.
                const dt = this.tokens[this.i++], raw = this.token;
                if (raw.kind === 'data') {
                    if (raw.value.trim()) this.error('LOCAL DATA followed by more text is outside the compiled subset', raw, 'syntax');
                    this.i++;
                }
                return {kind: 'local', variables: [{kind: 'local-data', t: dt}], t};
            }
            do {
                if (!isPrivate && this.token.kind === 'operator' && rawUnaryOperators.has(this.token.value)) {
                    variables.push({kind: 'raw-local', target: parseRawUnary(this), t: this.token});
                    continue;
                }
                if (!isPrivate && this.token.kind === 'sysvar' && isVduVariable(this.token.value)) {
                    const lt = this.token, target = this.vduVariable(lt);
                    if (target.kind !== 'raw-peek')
                        this.error(`LOCAL ${lt.value} needs a member or an indirection`, lt, 'unsupported-system-variable');
                    variables.push({kind: 'raw-local', target, t: lt});
                    continue;
                }
                const v = this.variable(false, true, true, true);
                if (!isPrivate && v.kind === 'variable') {
                    const infix = parseRawInfix(this, v);
                    if (infix !== v) {
                        variables.push({kind: 'raw-local', target: infix, t: v.t});
                        continue;
                    }
                }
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
            if (variables.some((v) => v.kind !== 'raw-local' && v.indices?.length))
                this.error(`${t.value} array declarations must use empty (); array-element bindings are outside the compiled subset`, t, 'syntax');
            for (const variable of variables)
                if (variable.kind !== 'raw-local' && variable.indices !== null) this.localizedArrays.add(variable.name);
            if (isPrivate) this.hasPrivateBindings = true;
            return {kind: isPrivate ? 'private' : 'local', variables, t};
        }
        if (this.take('IF')) {
            if (t.continuedEndprocChain && (this.is('IF') || this.is('ENDPROC')))
                this.error('each guard in a continued IF chain requires a condition',
                    t.continuedEndprocChain, 'unsupported-continuation');
            const condition = this.expression();
            const hasThen = this.take('THEN');
            // BBCSDL skips ';' bytes immediately after THEN (bbexec.c TIF),
            // on both the true and the ELSE-scanning path. A THEN; header
            // ends in ';', so the block search (nsurch) does not count it as
            // a nesting level.
            let thenSemicolon = null;
            if (hasThen) {
                let next = hasThen.column + hasThen.value.length;
                while (this.is(';') && this.token.line === hasThen.line && this.token.column === next) {
                    thenSemicolon = this.tokens[this.i++];
                    next++;
                }
            }
            if (t.continuedEndprocChain && !(this.is('IF') || this.is('ENDPROC')))
                this.error('each guard in a continued IF chain must be followed by IF or the final ENDPROC',
                    t.continuedEndprocChain, 'unsupported-continuation');
            // A continued IF with neither THEN nor a body only evaluates its
            // condition: both reference paths continue at the next record.
            const conditionOnly = !hasThen && ['eol', 'eof'].includes(this.token.kind) &&
                this.tokens[this.i - 1].line === t.continuedInlineIfEndLine;
            if (t.continuedInlineIf && !conditionOnly && (this.token.line !== t.continuedInlineIfEndLine ||
                ['eol', 'eof'].includes(this.token.kind)))
                this.error('a continued inline IF requires its complete nonempty body on the final physical record',
                    t.continuedInlineIfMarker, 'unsupported-continuation');
            if (hasThen && this.token.kind === 'eol') {
                if (this.inInlineElse)
                    this.error('multiline IF ... THEN after single-line ELSE is outside the compiled subset', t);
                const record = this.prepared.lines.find(line => line.line === hasThen.line);
                const last = thenSemicolon ?? hasThen;
                const physicalEmptyThen = record.text.length > last.column - 1 + last.value.length;
                if (physicalEmptyThen && thenSemicolon)
                    this.error('THEN; with trailing whitespace has physical branch-scanning semantics outside the compiled subset', thenSemicolon, 'unsupported-physical-if');
                if (physicalEmptyThen && (this.blockIfDepth || this.inInlineIf))
                    this.error('THEN with trailing whitespace inside another IF has physical branch-scanning semantics outside the compiled subset', hasThen, 'unsupported-physical-if');
                // Inside another block IF, a THEN; block shares the enclosing
                // ENDIF: the reference's ELSE/ENDIF searches do not count it.
                // That pairing is structural only when the block is the tail
                // of the enclosing IF's ELSE branch (the ELSE IF ... THEN;
                // chain); elsewhere a search would stop at a different ENDIF.
                const sharedEndif = !!thenSemicolon && this.blockIfDepth > 0;
                if (sharedEndif && this.sharedElseLevels.at(-1) !== this.statementLevel)
                    this.error('a nested IF ... THEN; block is admitted only as the final statement of an enclosing ELSE branch (ELSE IF ... THEN;); elsewhere the reference pairs it with a different ENDIF',
                        thenSemicolon, 'unsupported-physical-if');
                const prevInline = this.inInlineIf;
                this.inInlineIf = false;
                this.blockIfDepth++;
                try {
                    const yes = this.sequence(['ELSE', 'ENDIF']);
                    const elseTok = this.take('ELSE');
                    const elseLineEntry = this.claimLineEntry(elseTok);
                    this.sharedElseLevels.push(this.statementLevel + 1);
                    let no;
                    try {
                        no = elseTok ? this.sequence(['ENDIF']) : [];
                    } finally {
                        this.sharedElseLevels.pop();
                    }
                    if (sharedEndif) {
                        if (!this.is('ENDIF')) this.expect('ENDIF');
                        return {kind: 'if', condition, yes, no, physicalEmptyThen, elseLineEntry, sharedEndif, block: true, t};
                    }
                    const endifTok = this.expect('ENDIF');
                    const endifLineEntry = this.claimLineEntry(endifTok);
                    // A literal space or tab after THEN means an empty
                    // single-line clause in BBCSDL. The next record executes
                    // regardless of the condition; an eventual ELSE skips to
                    // the paired ENDIF. Retain our structural pairing while
                    // preserving this physical-record distinction.
                    return {kind: 'if', condition, yes, no, physicalEmptyThen, elseLineEntry, endifLineEntry, block: true, t};
                } finally {
                    this.inInlineIf = prevInline;
                    this.blockIfDepth--;
                }
            }
            if (!hasThen && ['eol', 'eof'].includes(this.token.kind))
                return {kind: 'if', condition, yes: [], no: [], t};
            if (this.inInlineIf) return {kind: 'inline-if-guard', condition, t};
            // An ELSE IF a IF b THEN; chain: the guards precede the block
            // that shares the enclosing ENDIF.
            const sharedTail = this.sharedElseLevels.at(-1) === this.statementLevel;
            if (sharedTail) this.sharedElseLevels.push(this.statementLevel + 1);
            let body;
            try {
                body = this.inlineClause(false);
            } finally {
                if (sharedTail) this.sharedElseLevels.pop();
            }
            if (t.continuedInlineIf && !body.length)
                this.error('a continued inline IF requires its complete nonempty body on the final physical record',
                    t.continuedInlineIfMarker, 'unsupported-continuation');
            const clauses = [[{kind: 'inline-if-guard', condition, t}, ...body]];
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
            // In a PROC the reference evaluates the value, unwinds the
            // routine's LOCAL and ON ERROR LOCAL records looking for an FN
            // frame, and stops at the PROC frame with Not in a function (7).
            if (this.context?.name.startsWith('PROC')) return {kind: 'proc-result', value: this.expression(), t};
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
        if (t.kind === 'keyword' && t.value === 'PROC') return parseIndirectCall(this);
        if (t.kind === 'name' && t.value.startsWith('PROC')) {
            this.i++;
            const paren = !!this.take('(');
            const args = paren ? this.list(')', () => this.callArgument()) : [];
            return {kind: 'procedure', name: t.value, paren, args, endLine: this.tokens[this.i - 1].line, t};
        }
        if (this.inInlineIf && t.kind === 'number' && /^\d+$/.test(t.value)) {
            this.i++;
            return {kind: 'goto', target: {kind: 'number', value: t.value, t}, t};
        }
        if (this.is('TRACE') && this.tokens[this.i + 1]?.kind === 'keyword' && this.tokens[this.i + 1].value === 'OFF') {
            // TRACE OFF clears the trace limit. Every other TRACE form is
            // refused, so tracing is never on in a compiled program.
            this.i += 2;
            return {kind: 'noop', t};
        }
        if (this.is(';')) {
            // BBCSDL has no ';' statement: its LET fallback raises Syntax
            // error (16) when the statement is reached. The rest of the
            // statement is never executed.
            while (!this.endStatement()) this.i++;
            return {kind: 'syntax-error', t};
        }
        this.take('LET');
        if (this.token.kind === 'name' || this.is('TIME')) {
            const variable = this.variable(true, true, true);
            if (variable.kind === 'variable') {
                if (this.guest && (this.is('?') || this.is('!')))
                    return parseRawStore(this, parseGuestMemory(this, variable), t);
                const infix = parseRawInfix(this, variable);
                if (infix !== variable) return parseRawStore(this, infix, t);
            }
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
// Trap slots in stavar order (timtrp, clotrp, siztrp, systrp, moutrp).
const EVENT_KINDS = Object.freeze({TIME: 1, CLOSE: 2, MOVE: 3, SYS: 4, MOUSE: 5});
const EVENT_VALUES = ['@msg%', '@wparam%', '@lparam%'];
const EVENT_HANDLER_STATEMENTS = new Set(['noop', 'assign', 'array-assign', 'array-expression-assign', 'slice-assign',
    'struct-assign', 'swap', 'swap-struct', 'procedure', 'on-proc', 'print', 'vdu', 'vdu-bytes', 'vdu-circle', 'vdu-colour',
    'vdu-ellipse', 'vdu-gcol', 'vdu-line', 'vdu-mode', 'vdu-origin', 'vdu-plot', 'vdu-rectangle', 'vdu-width',
    'graphics-command', 'graphics-bytes', 'graphics-mouse', 'quit', 'end', 'error', 'report', 'inline-if',
    'inline-if-guard', 'event-return',
    // Straight-line statements of the other revision-5 and memory work
    // items: SYS calls and @hwo% assignment, star commands and OSCLI, and
    // indirection stores. None names the registering frame's control flow.
    'sys-call', 'sys-variable-set', 'os-command', 'oscli', 'raw-store', 'lowercase']);
// Statements that may run between RESTORE LOCAL and its ERROR: none of
// them reads a loop, CASE or subroutine record that RESTORE LOCAL discarded.
const RESTORE_LOCAL_FOLLOWERS = new Set(['assign', 'array-assign', 'slice-assign', 'struct-assign', 'swap', 'procedure',
    'print', 'vdu', 'vdu-bytes', 'graphics-command', 'graphics-bytes', 'report', 'os-command', 'oscli', 'lowercase']);
const variableKind = (name) =>
    name.endsWith('$') ? 2 : name.endsWith('%%') ? 4 : name.endsWith('%') ? 1 : name.endsWith('#') ? 3 : name.endsWith('&') ? 5 : 0;

// A deferred DATA parse error has no result. Preserve earlier evaluation,
// releasing each finished value before the inevitable error instead of
// retaining a string in an abandoned C expression frame.
function dataErrorOrder(node, hasUnclosedArray) {
    if (node.kind === 'data-error') {
        const before = [];
        for (const expression of node.before) {
            const value = dataErrorOrder(expression, hasUnclosedArray);
            if (value.kind === 'data-error') return {...value, before: [...before, ...value.before]};
            before.push(value);
        }
        return {...node, before};
    }
    if (node.kind === 'variable' && node.indices) {
        // Anywhere in a malformed field, a whole array fails only if READ
        // reaches it as a scalar. String READ still takes the literal.
        if (hasUnclosedArray && !node.indices.length)
            return {kind: 'data-error', arrayLookup: node, before: [], message: 'Bad use of array', t: node.t};
        return {...node, indices: node.indices.map(index => dataErrorOrder(index, hasUnclosedArray))};
    }
    if (node.kind === 'unary') {
        const value = dataErrorOrder(node.value, hasUnclosedArray);
        return value.kind === 'data-error' ? value : {...node, value};
    }
    if (node.kind === 'binary') {
        const left = dataErrorOrder(node.left, hasUnclosedArray);
        if (left.kind === 'data-error') return left;
        const right = dataErrorOrder(node.right, hasUnclosedArray);
        if (right.kind === 'data-error') return {...right, before: [left, ...right.before]};
        return {...node, left, right};
    }
    return node;
}

function hasDeferredDataError(node) {
    if (!node || typeof node !== 'object') return false;
    if (node.kind === 'data-error' || node.dataMissingClose) return true;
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
    // The next record is searched in the same text only: the program and
    // each library end with their own terminator.
    const unitOf = record => libraryUnitOf(records[record].line);
    const next = record => record + 1 < records.length && unitOf(record + 1) === unitOf(record) ? at(record + 1) : -1;
    const starts = records.map((_, i) => at(i));
    const after = (record, offset) => {
        const text = records[record].value;
        while (text[offset] === ' ') offset++;
        if (offset === text.length || text[offset] === ':') return next(record);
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
            state.stringNext = end < 0 ? next(state.record) : at(state.record, end + 1);
        }
        const column = record.column + state.offset;
        // READ evaluates the item with exprn() each time; while *LOWERCASE ON
        // is in effect con() also reads a lowercase e exponent. When that
        // changes the item, the state has a second reading for the flag.
        const read = lowercase => {
            const expressionParser = new Parser({filename: parser.filename, lines: [{
                line: record.line, basicLine: record.basicLine,
                text: ' '.repeat(column - 1) + text.slice(state.offset)
            }]}, {dataExpression: true, rejectDataStructures: parser.numericDataRead, lowercase});
            let expression = null, numericNext;
            try {
                const parsed = expressionParser.expression();
                expression = dataErrorOrder(parsed, expressionParser.hasUnclosedDataArray);
                numericNext = after(state.record, expressionParser.token.column - record.column);
            } catch (error) {
                if (!(error instanceof CompileError) || error.code === 'forbidden-feature') throw error;
            }
            if (parser.numericDataRead && expressionParser.token.value === '\\')
                parser.error('numeric DATA line continuation is outside the compiled subset; quote literal string data', expressionParser.token);
            return {expression, numericNext, differs: expressionParser.tokens.some(t => t.lowercaseExponent)};
        };
        const plain = read(false);
        state.expression = plain.expression;
        state.numericNext = plain.numericNext;
        if (parser.hasLowercase && plain.differs) {
            const lower = read(true);
            state.lowercase = {expression: lower.expression, numericNext: lower.numericNext};
        }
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
        this.usesPower = false;
        this.privateSites = [];
        this.serial = 0;
        this.lines = [];
        this.indent = 0;
        this.loops = [];
        this.caseValues = [];
        this.definition = null;
        this.frameInfo = null;
        // Routines whose list entry or DEF pointer the program can obtain.
        this.routines = [];
    }
    routineKeyOf(def) { return routineKey(def); }
    routineUnit(def) { return libraryUnitOf(def.t.line); }
    isCompileError(error) { return error instanceof CompileError; }
    error(message, t, code = 'unsupported-syntax') {
        throw new CompileError(message, t, this.prepared.filename, code);
    }
    emit(line = '') {
        // Library records have line number 0 in the reference; the encoded
        // record number stays in cb_basic_line for ERL and REPORT$.
        if (this.parser.hasLibraries)
            line = line.replace(/\bcb_line = (\d+);/g, (match, number) => Number(number) >= LIBRARY_LINE_BASE ? 'cb_line = 0;' : match);
        this.lines.push('    '.repeat(this.indent) + line);
    }
    binaryOperator(op) {
        if (op === '^') this.usesPower = true;
        return cstring(op);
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
        if (variable.name.endsWith('%%') && wideIntegerRefusalFor(this.target, this.numericProfile))
            this.error(wideIntegerRefusalFor(this.target, this.numericProfile), variable.t, 'target-precision');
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
        if (node.kind === 'input' || isIndirectNode(node)) return true;
        if (['call', 'procedure'].includes(node.kind) && !seen.has(routineKey(node))) {
            const definition = this.parser.definitions.find((d) => routineKey(d) === routineKey(node));
            if (definition) {
                const next = new Set(seen);
                next.add(routineKey(node));
                if (this.mayInput(definition.body, next)) return true;
            }
        }
        return Object.entries(node).some(([key, value]) => key !== 't' && this.mayInput(value, seen));
    }
    mayWriteString(node, seen = new Set()) {
        if (!node || typeof node !== 'object') return false;
        if (Array.isArray(node)) return node.some(value => this.mayWriteString(value, seen));
        // A raw store can decode into any variable whose address was taken.
        if (['raw-store', 'raw-local', 'raw-dim'].includes(node.kind) || isRawFileInput(node)) return true;
        const writes = ['assign', 'array-assign', 'array-expression-assign'].includes(node.kind) ? [node.variable]
            : node.kind === 'slice-assign' ? [node.target]
            : node.kind === 'swap' ? [node.left, node.right]
            : ['local', 'private', 'dim', 'read', 'input', 'file-input'].includes(node.kind) ? node.variables : [];
        if (writes.some(variable => variable?.name?.endsWith('$')) || isIndirectNode(node)) return true;
        if (['call', 'procedure'].includes(node.kind) && !seen.has(routineKey(node))) {
            const definition = this.parser.definitions.find(def => routineKey(def) === routineKey(node));
            if (definition) {
                // Parameter binding is itself a dynamically scoped write.
                if (definition.params.some(parameter => parameter.name.endsWith('$'))) return true;
                const next = new Set(seen);
                next.add(routineKey(node));
                if (this.mayWriteString(definition.body, next)) return true;
            }
        }
        return Object.entries(node).some(([key, value]) => key !== 't' && this.mayWriteString(value, seen));
    }
    callsRoutine(node) {
        if (!node || typeof node !== 'object') return false;
        if (Array.isArray(node)) return node.some(value => this.callsRoutine(value));
        if (isIndirectNode(node)) return true;
        if (['call', 'procedure'].includes(node.kind) &&
            this.parser.definitions.some(def => routineKey(def) === routineKey(node))) return true;
        return Object.entries(node).some(([key, value]) => key !== 't' && this.callsRoutine(value));
    }
    mayTouchMemory(node, seen = new Set(), programOnly = false) {
        // Raw memory writes (indirection, SYS, CALL) could reach any string's
        // storage. Follow user calls conservatively. programOnly: stores and
        // LOCALs of a VDU member (@vdu.l.x%) write renderer memory, never this
        // program's strings.
        if (!node || typeof node !== 'object') return false;
        if (Array.isArray(node)) return node.some(value => this.mayTouchMemory(value, seen, programOnly));
        if (programOnly && ['raw-store', 'raw-local'].includes(node.kind) && node.target?.kind === 'raw-peek' &&
            !node.target.base && node.target.address?.kind === 'vdu-address')
            return this.mayTouchMemory(node.kind === 'raw-store' ? node.value : null, seen, programOnly);
        if (typeof node.kind === 'string' && /indirect|poke|^sys|machine|memory-(?:store|write|assign)/.test(node.kind)) return true;
        // Hosted memory profile 1: indirection stores (? ! | ] $ $$ and op=),
        // LOCAL of an indirection (restored by byte copy at ENDPROC/ENDFN or
        // unwind) and DIM blocks (DIM LOCAL release, heap growth) all write
        // raw bytes that decode back into any variable whose image they touch.
        if (['raw-store', 'raw-local', 'raw-dim'].includes(node.kind) || isRawFileInput(node)) return true;
        if (['call', 'procedure'].includes(node.kind) && !seen.has(routineKey(node))) {
            const definition = this.parser.definitions.find(def => routineKey(def) === routineKey(node));
            if (definition) {
                const next = new Set(seen);
                next.add(routineKey(node));
                if (this.mayTouchMemory(definition.body, next, programOnly)) return true;
            }
        }
        return Object.entries(node).some(([key, value]) => key !== 't' && this.mayTouchMemory(value, seen, programOnly));
    }
    // restoredFormals: a call whose routine has its own value formal of this
    // name leaves the variable as it found it when it returns. Binding saves
    // the caller's string descriptor and orphans it; every write in the body
    // (and in what the body calls) goes to the routine's binding; returning
    // frees that binding and restores the saved pointer and length
    // (bbexec.c argue, resloc). Used where only the variable's state after
    // the call matters (RETURN calls' string formals).
    mayWriteScalar(node, name, seen = new Set(), restoredFormals = false) {
        if (!node || typeof node !== 'object') return false;
        if (Array.isArray(node)) return node.some(value => this.mayWriteScalar(value, name, seen, restoredFormals));
        if (['raw-store', 'raw-local', 'raw-dim'].includes(node.kind) || isRawFileInput(node)) return true;
        const same = variable => variable?.name === name && variable.indices === null;
        const writes = ['assign', 'array-assign', 'array-expression-assign'].includes(node.kind) ? [node.variable]
            : node.kind === 'slice-assign' ? [node.target]
            : node.kind === 'swap' ? [node.left, node.right]
            : ['local', 'private', 'read', 'input', 'file-input', 'graphics-mouse', 'sys-call'].includes(node.kind) ? node.variables : [];
        if (writes.some(same) || isIndirectNode(node)) return true;
        if (['call', 'procedure'].includes(node.kind) && !seen.has(routineKey(node))) {
            const definition = this.parser.definitions.find(def => routineKey(def) === routineKey(node));
            if (definition) {
                // Binding and RETURN copyback can also change a dynamically
                // visible name. Follow known helper calls conservatively.
                const restores = restoredFormals && definition.params.some(parameter =>
                    same(parameter) && !parameter.returnParameter && !parameter.array && !parameter.struct && !parameter.structArray);
                if (definition.params.some((parameter, index) => (same(parameter) && !restores) ||
                    (parameter.returnParameter && same(node.args[index])))) return true;
                const next = new Set(seen);
                next.add(routineKey(node));
                if (!restores && this.mayWriteScalar(definition.body, name, next, restoredFormals)) return true;
                // Raw memory could still edit the saved string's bytes in place.
                if (restores && this.mayTouchMemory(definition.body, next, true)) return true;
            }
        }
        return Object.entries(node).some(([key, value]) => key !== 't' && this.mayWriteScalar(value, name, seen, restoredFormals));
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
    structSlotPtr(ref, prototype = false) {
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
            this.emit(`cb_struct **${slot} = cb_struct_resolve(&${sn}, ${prototype && ref.path.length === 0 ? 1 : 0});`);
        }
        for (const step of ref.path) {
            const next = this.fresh('sslot');
            this.emit(`cb_struct **${next} = cb_struct_field_sub(*${slot}, ${cstring(step)});`);
            slot = next;
        }
        return slot;
    }
    emitStructBuild(fields, proto, register = null) {
        if (proto?.kind === 'sys-struct-ref') {
            const out = this.fresh('struct');
            this.emit(`cb_struct *${out} = cb_struct_clone_zero(cb_vdu_template(${proto.index}));`);
            if (register) register(out);
            return out;
        }
        if (proto) {
            const pslot = this.structSlotPtr(proto, true);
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
        missingArrayError = 'no such variable', arrayOut = null} = {}) {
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
        if (arrayOut) arrayOut.array = arr;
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
        // The array must have every required subscript before numeric DATA
        // can report a missing closing delimiter.
        if (variable.dataMissingClose) this.emit('cb_fail("Missing )");');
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
                if (e.arrayLookup) this.checkArrayName(this.name(e.arrayLookup));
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
                if (e.op === 'GET$') {
                    // Channel conversion precedes the BY/TO item, as in the reference.
                    const channel = this.fresh('file_channel'), operand = this.fresh('file_operand');
                    this.emit(`int64_t ${channel} = cb_file_channel(${this.expression(e.ch)});`);
                    this.emit(`int32_t ${operand} = 0;`);
                    if (e.operand) {
                        const value = this.expression(e.operand);
                        this.emit(`${operand} = cb_as_int32(${value});`);
                        this.emit(`cb_release(${value});`);
                    }
                    return this.temp(`cb_file_get_bytes(${channel}, ${e.mode}, ${operand})`);
                }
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
            case 'refused-value':
                this.emit(`cb_raw_refuse(${cstring(e.reason)}, 0);`);
                return this.temp('cb_integer_value(0)');
            case 'fn-entry':
                return this.temp(`cb_integer_value(cb_fn_entry(${this.expression(e.index)}))`);
            case 'guest-call':
                return this.temp('cb_integer_value(' + guestCall(this, e) + ')');
            case 'guest-peek':
                return guestRead(this, e);
            case 'variable':
                if (this.assemblyOperand && e.indices === null && this.prepared.assemblyLabels.has(e.name))
                    return this.temp('cb_guest_symbol(&' + this.name(e) + ')');
                // DATA's un-tokenized names use the ordinary read path. An
                // unknown name must fail before subscript evaluation without
                // creating the null symbol produced by a declaration/write.
                return this.temp(`cb_get(${this.pointer(e, {readArray: true})})`);
            case 'memory-value':
                return this.temp(`cb_integer_value(${e.name === 'PAGE' ? 'cb_memory_page()' : 'cb_memory_himem_value()'})`);
            case 'sys-address':
                // SYS(name$): the renderer's sysadr(), 0 when it is missing.
                if (this.parser.hasContinuations) this.sourceLine(e.endLine);
                return this.temp(`cb_integer_value(cb_sys_resolve(${cstring(e.name)}, ${e.name.length}u))`);
            case 'sys-variable':
                return this.temp(`cb_integer_value(cb_sys_variable(${e.variable}))`);
            case 'vdu-pointer':
                return this.temp('cb_integer_value(cb_vdu_pointer())');
            case 'struct-size': {
                // bbeval.c dimfunc(): a null format is 'Bad use of structure',
                // LOCAL markers included.
                if (!e.ref.baseIndices && !e.ref.path.length)
                    return this.temp(`cb_integer_value((int64_t)cb_struct_dim_size(${this.structName(e.ref.base)}.ptr))`);
                const slot = this.structSlotPtr(e.ref);
                return this.temp(`cb_integer_value((int64_t)cb_struct_dim_size(*${slot}))`);
            }
            case 'vdu-address':
                return this.temp(`cb_integer_value(cb_vdu_pointer() + (${e.offset}))`);
            case 'struct-value': {
                const slot = this.structSlotPtr(e.ref);
                return this.temp(`cb_integer_value(cb_struct_data(*${slot}))`);
            }
            case 'struct-member-address': {
                const slot = this.structSlotPtr(e.ref);
                return this.temp(`cb_integer_value(cb_struct_member_address(*${slot}, ${cstring(e.field)}))`);
            }
            case 'struct-offset': {
                const slot = this.structSlotPtr(e.ref);
                return this.temp(`cb_integer_value(cb_struct_sub_offset(*${slot}, ${cstring(e.member)}))`);
            }
            case 'raw-peek':
            case 'raw-address':
            case 'raw-ptr':
                return rawExpression(this, e);
            case 'routine-address':
                return routineAddressExpression(this, e);
            case 'indirect-call':
                return indirectCall(this, e);
            case 'eval':
                return this.temp(`cb_eval(${this.expression(e.value)})`);
            case 'host-value':
                this.sourceLine(this.parser.hasContinuations ? e.endLine : e.t.line);
                return this.temp(e.name === '@platform%' ? 'cb_host_platform()' : `cb_host_string(${e.selector})`);
            case 'event-value':
                return this.temp(`cb_integer_value(cb_event_values[${e.index}])`);
            case 'graphics-value': {
                if (e.identity && !this.parser.graphicsToken) {
                    this.emit(`cb_release(${this.expression(e.args[0])});`);
                    return this.temp(e.name.endsWith('$') ? 'cb_string_value((const unsigned char *)"s", 1)' : 'cb_integer_value(115)');
                }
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
                const result = this.temp(`cb_binary(${this.binaryOperator(e.op)}, ${left}, ${right})`);
                // cb_binary consumes both inputs on success. Its catchable
                // failures occur before releasing a string input, so the
                // pending record also owns rejected type/length operands.
                this.consumedExpressionValues(expressionOwner);
                return result;
            }
            case 'prng-next': {
                const state = this.expression(e.args[0]);
                if (this.parser.hasContinuations) this.sourceLine(e.endLine);
                return this.temp(`cb_integer_value(cl_basic_prng_value(${state}))`);
            }
            case 'isqrt-call': {
                const value = this.expression(e.args[0]);
                if (this.parser.hasContinuations) this.sourceLine(e.endLine);
                return this.temp(`cb_integer_value(cl_basic_isqrt_value(${value}))`);
            }
            case 'bcd_decode-call': {
                const value = this.expression(e.args[0]);
                if (this.parser.hasContinuations) this.sourceLine(e.endLine);
                return this.temp(`cb_integer_value(cl_basic_bcd_decode_value(${value}))`);
            }
            case 'crc8-byte':
            case 'q8-mul':
            case 'ini-call':
            case 'base64-call':
            case 'base64_encode-call':
            case 'hex_encode-call':
            case 'json-call':
            case 'hex-pair':
            case 'sort-scalar':
            case 'popcount16-call':
            case 'ceildiv-call':
            case 'gcd-call':
            case 'calendar-days':
            case 'search-scalar': {
                const module = e.kind === 'crc8-byte' ? 'crc8' : e.kind === 'q8-mul' ? 'q8' : e.kind === 'base64-call' ? 'base64' : e.kind === 'base64_encode-call' ? 'base64_encode' : e.kind === 'hex_encode-call' ? 'hex_encode' : e.kind === 'ini-call' ? 'ini' : e.kind === 'json-call' ? 'json' : e.kind === 'calendar-days' ? 'calendar' : e.kind === 'ceildiv-call' ? 'ceildiv' : e.kind === 'gcd-call' ? 'gcd' : e.kind === 'popcount16-call' ? 'popcount16' : e.kind === 'hex-pair' ? 'hex' : e.kind === 'sort-scalar' ? 'sort' : 'search';
                const args = e.args.map(argument => {
                    const value = this.expression(argument);
                    const checked = this.fresh(module + '_argument');
                    this.emit(`long ${checked} = cl_basic_${module}_integer(${value});`);
                    return checked;
                });
                if (this.parser.hasContinuations) this.sourceLine(e.endLine);
                const name = e.kind === 'crc8-byte' ? 'cl_basic_crc8' : e.kind === 'q8-mul' ? 'cl_basic_q8_mul' :
                    e.kind === 'ini-call' ? 'cl_front_ini_' + e.name.slice('FNclini'.length) :
                    e.kind === 'base64-call' ? 'cl_front_base64_' + e.name.slice('FNclb64'.length) :
                    e.kind === 'base64_encode-call' ? 'cl_front_base64_encode_' + e.name.slice('FNclb64e'.length) :
                    e.kind === 'hex_encode-call' ? 'cl_front_hex_encode_' + e.name.slice('FNclhexe'.length) :
                    e.kind === 'json-call' ? 'cl_front_json_' + e.name.slice('FNcljson'.length) :
                    e.kind === 'calendar-days' ? (e.name === 'FNcldatevalid' ? 'cl_basic_date_valid' : 'cl_basic_days_in_month') :
                    e.kind === 'ceildiv-call' ? 'cl_basic_ceildiv' :
                    e.kind === 'gcd-call' ? 'cl_basic_gcd' :
                    e.kind === 'popcount16-call' ? 'cl_basic_popcount16' :
                    e.kind === 'hex-pair' ? 'cl_basic_hex_pair' : e.kind === 'sort-scalar' ? 'cl_basic_sort_after' :
                    e.name === 'FNclsearchmid' ? 'cl_basic_search_mid' : 'cl_basic_search_step';
                return this.temp(`cb_integer_value(${name}(${args.join(', ')}))`);
            }
            case 'crc16-byte': {
                const args = e.args.map((argument, index) => {
                    const value = this.expression(argument);
                    const checked = this.fresh('crc16_argument');
                    this.emit(`long ${checked} = cl_basic_argument(${value}, ${index === 0 ? '65535L' : '255L'});`);
                    return checked;
                });
                if (this.parser.hasContinuations) this.sourceLine(e.endLine);
                return this.temp(`cb_integer_value(cl_basic_crc16(${args.join(', ')}))`);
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
        const matrixProcs = this.target === 'microbit-v2' ? {
            PROCmatrixPlot: [3, 'cb_matrix_plot'],
            PROCmatrixClear: [0, 'crispbasic_microbit_matrix_clear']
        } : {};
        const builtin = (e.kind === 'procedure' ? {...pinProcs, ...matrixProcs} : pinFns)[e.name];
        const def = this.parser.definitions.find((d) => routineKey(d) === routineKey(e));
        // The same name with the other parenthesis form is a different
        // routine in the reference (No such FN/PROC); keep the arity refusal.
        const sibling = def ? null : this.parser.definitions.find(d => d.name === e.name && !d.key);
        if (sibling) this.error(`${e.name} expects ${sibling.params.length} argument(s)`, e.t, 'arity');
        if (!def && !builtin) this.error(`undefined ${e.name}`, e.t, 'undefined-procedure');
        const count = def ? def.params.length : builtin[0];
        if (e.args.length !== count) this.error(`${e.name} expects ${count} argument(s)`, e.t, 'arity');
        // A library routine exists only once its INSTALL has run (procfn:
        // No such FN/PROC, raised before any argument is evaluated).
        // procfn(): the first call of any routine runs the DEF scan.
        if (def && this.parser.hasRoutines) this.emit('cb_routine_scanned = 1;');
        const library = def ? libraryUnitOf(def.t.line) : -1;
        if (library >= 0 && library !== (this.definition ? libraryUnitOf(this.definition.t.line) : -1))
            this.emit(`cb_library_require(${library});`);
        const hasReturns = def?.params.some(parameter => parameter.returnParameter);
        if (hasReturns) {
            // BBCSDL diagnoses moved formal strings but preserves in-place
            // edits of their saved allocation. Value-owned compiled strings
            // cannot reproduce that pointer-sensitive distinction. Refuse
            // these calls explicitly, while allowing side effects on other
            // strings (including the already captured actual destination).
            const strings = def.params.filter(parameter => !parameter.array && parameter.name.endsWith('$'));
            for (const argument of e.args) if (strings.some(parameter => this.mayWriteScalar(argument, parameter.name, new Set(), true)))
                this.error('argument-side mutation of a scalar string formal in a RETURN call is outside the compiled subset',
                    argument.t, 'unsupported-return-string-side-effect');
        }
        const returned = new Map(), owners = [], arrayPointers = [], routineCells = [], memberReturns = [];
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
                if (parameter.returnParameter && (argument.baseIndices || argument.path.length))
                    this.error('a RETURN structure parameter requires a plain name{} argument', argument.t, 'unsupported-return-argument');
                const slot = this.structSlotPtr(argument);
                const value = this.fresh('argument');
                if (parameter.returnParameter) returned.set(index, `&${this.structName(argument.base)}`);
                this.emit(`if (!*${slot}) cb_fail("no such variable");`);
                this.emit(`cb_struct *${value} = cb_struct_retain(*${slot});`);
                stage(index, 3, 'structure', value);
                return value;
            }
            if (argument.kind === 'struct-ref' && parameter && !parameter.structArray && !parameter.array && !parameter.returnParameter &&
                this.parser.memoryRefusal === null) {
                // A structure passed to a scalar parameter is its data pointer.
                this.parser.rawMemoryToken ??= argument.t;
                this.parser.memoryToken ??= argument.t;
                this.parser.hasStructViews = true;
                argument = argument.baseIndices || argument.path.length
                    ? this.parser.structValue(argument, argument.t) : {kind: 'struct-value', ref: argument, t: argument.t};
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
            if (argument.kind === 'array-ref' && parameter?.returnParameter && !parameter.array && this.parser.memoryRefusal === null) {
                // procfn(): a whole array given to a RETURN scalar loads its
                // pointer slot (ATYPE); copyback stores the pointer back,
                // re-pointing the array (dlglib PROC_setlistboxarray).
                this.parser.rawMemoryToken ??= argument.t;
                this.parser.memoryToken ??= argument.t;
                this.parser.hasArrayRepoint = true;
                const array = this.name(argument), target = this.fresh('return_target'), cell = this.fresh('pointer_cell');
                if (parameter.name.endsWith('$')) this.emit('cb_raw_error(6, "Type mismatch");');
                this.emit(`cb_var ${cell}; ${cell}.kind = CB_RAW_POINTER_BYTES == 8 ? 4 : 1; ${cell}.defined = 1;`);
                this.emit(`${cell}.value = cb_integer_value(cb_raw_array_argument_pointer(&${array}));`);
                this.emit(`cb_var *${target} = &${cell};`);
                returned.set(index, target);
                arrayPointers.push({array, cell, kind: variableKind(argument.name)});
                const value = this.temp(`cb_get(${target})`);
                stage(index, 1, 'scalar', value);
                return value;
            }
            if (argument.kind === 'array-ref')
                this.error('whole arrays require an array parameter', argument.t, 'unsupported-array-argument');
            if (argument.kind === 'routine-ref') {
                // argue(): FNname() / PROCname() given to a RETURN formal
                // loads the routine's list entry as a pointer; copyback
                // stores the formal into the entry.
                if (!parameter?.returnParameter || parameter.array)
                    this.error(`${argument.name}() is a routine reference; only a RETURN scalar parameter can receive it`,
                        argument.t, 'unsupported-return-argument');
                admitRawMemory(this.parser, argument.t, 'a routine reference');
                const routine = this.routines.indexOf(this.parser.definitions.find(d => routineKey(d) === argument.name + '('));
                if (routine < 0) this.error(`${argument.name}() names no routine with parameters (No such FN/PROC)`, argument.t, 'undefined-procedure');
                const cell = this.fresh('routine_cell'), target = this.fresh('return_target'), loaded = this.fresh('routine_loaded');
                this.emit(`int64_t ${loaded} = cb_routine_value(${routine});`);
                if (parameter.name.endsWith('$')) this.emit('cb_raw_error(6, "Type mismatch");');
                this.emit(`cb_var ${cell}; ${cell}.kind = 4; ${cell}.defined = 1; ${cell}.value = cb_integer_value(${loaded});`);
                this.emit(`cb_var *${target} = &${cell};`);
                returned.set(index, target);
                routineCells.push({routine, cell, loaded});
                const value = this.temp(`cb_get(${target})`);
                stage(index, 1, 'scalar', value);
                return value;
            }
            let value;
            if (parameter?.returnParameter && argument.kind === 'struct-member' && argument.indices === null && argument.callLvalue) {
                // argue(): getput() on s.m yields the member's address when
                // the call starts; unret() stores the formal there.
                if (this.parser.hasContinuations) this.sourceLine(argument.t.line);
                const slot = this.structSlotPtr(argument), target = this.fresh('return_target'), member = this.fresh('member');
                this.emit(`cb_member_return ${member};`);
                this.emit(`cb_var *${target} = cb_struct_return_member(*${slot}, ${cstring(argument.field)}, &${member});`);
                // Error unwinding drops the store; the callee's copyback
                // (cb_member_return_commit) performs it.
                stage(count + index, 5, 'member', `&${member}`);
                if (this.parser.hasContinuations) this.sourceLine(argument.callEndLine);
                value = this.temp(`cb_get(${target})`);
                returned.set(index, target);
                memberReturns.push(member);
                stage(index, 1, 'scalar', value);
                this.emit(`(void)${parameter.name.endsWith('$') ? 'cb_text' : 'cb_number'}(${value});`);
                return value;
            }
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
        const repoint = () => {
            for (const {array, cell, kind} of arrayPointers)
                this.emit(`cb_raw_array_repoint(&${array}, ${kind}, cb_get(&${cell})); cb_release(${cell}.value);`);
            for (const {routine, cell, loaded} of routineCells)
                this.emit(`cb_routine_written(${routine}, ${loaded}, cb_get(&${cell})); cb_release(${cell}.value);`);
            for (const member of memberReturns) this.emit(`cb_member_return_finish(&${member}, 1);`);
        };
        if (e.kind === 'procedure') {
            this.emit(`${call};`);
            if (stagedCall) this.emit(`cb_pending_top = ${pending}.prev;`);
            for (const owner of owners) this.emit(`cb_free_array(&${owner});`);
            repoint();
            return null;
        }
        const result = this.temp(call);
        if (stagedCall) this.emit(`cb_pending_top = ${pending}.prev;`);
        for (const owner of owners) this.emit(`cb_free_array(&${owner});`);
        repoint();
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
        this.emit(`cb_gosub_push(&cb_gosubs, ${retId}u, ${this.definition ? 'cb_scope' : 'NULL'});`);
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
            this.emit(`switch (cb_gosub_pop(&cb_gosubs, ${this.definition ? '&cb_scope' : 'NULL'})) {`);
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
            // Entering a paired continuation directly executes a different
            // physical-record scan in BBC BASIC. Keep that unimplemented
            // operation terminal, rather than fabricating a catchable
            // No-such-line error for a record that exists in the source.
            for (const num of this.parser.continuedBlockIfLines)
                this.emit(`case ${num}: fprintf(stderr, "BASIC line %lu: unsupported-jump: cannot enter a continued block-IF condition\\n", cb_line); exit(1);`);
            for (const num of this.parser.continuedInlineIfLines)
                this.emit(`case ${num}: fprintf(stderr, "BASIC line %lu: unsupported-jump: cannot enter a continued inline-IF condition\\n", cb_line); exit(1);`);
            for (const [num, what] of this.parser.continuedEntryGuards)
                this.emit(`case ${num}: fprintf(stderr, "BASIC line %lu: unsupported-jump: cannot enter ${what}\\n", cb_line); exit(1);`);
            this.emit('default: cb_fail("No such line");');
            this.indent--;
            this.emit('}');
            this.indent--;
            this.emit('}');
        }
    }
    // Each handler is a C function entered by cb_event_point at a statement
    // boundary of whatever routine is running, as xtrap's implicit GOSUB is.
    // Variables are global storage with LOCAL save/restore, so the handler
    // sees the interrupted dynamic scope. A bare RETURN returns from it.
    buildEventHandlers() {
        for (const handler of this.parser.eventHandlers) {
            this.frameInfo = this.analyzeFrame(handler.body);
            this.emit(`static void cb_event_handler_${handler.id}(void) {`);
            this.indent++;
            if (this.debug) this.emit('const int cb_debug_frame_depth = cb_debug_depth;');
            // No call frame: the handler owns no LOCALs or error handlers, so
            // an error unwinds through it exactly as through a GOSUB.
            this.block(handler.body, true);
            this.indent--;
            this.emit('}');
        }
        this.frameInfo = null;
        const timers = this.parser.eventHandlers.filter(handler => handler.event === 1);
        this.emit('static int cb_event_is_timer(int32_t id) {');
        this.indent++;
        this.emit(timers.length ? `return ${timers.map(handler => `id == ${handler.id}`).join(' || ')};` : '(void)id; return 0;');
        this.indent--;
        this.emit('}');
        this.emit('static void cb_event_dispatch(int32_t id) {');
        this.indent++;
        this.emit('switch (id) {');
        for (const handler of this.parser.eventHandlers)
            this.emit(`case ${handler.id}: cb_event_handler_${handler.id}(); break;`);
        this.emit('default: cb_fail("graphics host delivered an unknown event handler");');
        this.emit('}');
        this.indent--;
        this.emit('}');
    }
    checkRoutineReturn(value) {
        if (!this.frameInfo.hasGosub) return;
        this.emit('if (cb_gosubs.depth) {');
        this.indent++;
        if (value) this.emit(`cb_release(${value});`);
        this.releaseExitedCases();
        this.emit('(void)cb_gosub_pop(&cb_gosubs, &cb_scope);');
        this.emit(`cb_fail("Not in a ${value ? 'function' : 'procedure'}");`);
        this.indent--;
        this.emit('}');
    }
    // unret(): stage every formal's value, then assign the caller's actuals
    // in the reference's reverse order.
    copyBackReturns(returned, pending, owners) {
        const values = returned.map(({parameter, index}, slot) => {
            if (parameter.struct) {
                // unret: the caller's descriptor takes the formal's
                // {format, data}, including a PTR() = re-point.
                const value = this.fresh('return_struct');
                this.emit(`cb_struct *${value} = cb_struct_retain(${this.structName(parameter.name)}.ptr);`);
                if (pending) {
                    this.emit(`${owners}[${slot}].value.structure = ${value};`);
                    this.emit(`${owners}[${slot}].kind = 3;`);
                }
                return {index, value, struct: true, slot};
            }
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
        for (const {index, value, array, struct, slot} of values.reverse()) {
            if (struct) this.emit(`cb_struct_bind(cb_return_${index}, ${value}); cb_struct_release(${value});`);
            else this.emit(`${array ? 'cb_bind_array' : 'cb_set'}(cb_return_${index}, ${value});`);
            if (!struct && !array && this.parser.hasErrorTrapping) {
                // A structure member's cell stores as unret() does.
                this.emit('#if defined(CB_STAGED_STRUCT_CALLS) && defined(CB_HAS_STRUCTS)');
                this.emit(`cb_member_return_commit(cb_return_${index});`);
                this.emit('#endif');
            }
            if (pending) this.emit(`${owners}[${slot}].kind = 0;`);
        }
    }
    // The program's first DATA state: library records follow the program's
    // and are never reached by RESTORE or the start of the program.
    programDataStart() {
        const first = this.parser.dataEntries[0];
        return first && libraryUnitOf(first.line) < 0 ? '0' : 'SIZE_MAX';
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
            this.copyBackReturns(returned, pending, owners);
        }
        this.emit('cb_restore(&cb_scope);');
        if (this.parser.hasEvents) this.emit('cb_event_sync();');
        if (this.debug) this.emit('cb_debug_depth = cb_debug_frame_depth - 1;');
        if (this.frameInfo?.hasGosub) this.emit('cb_gosub_free(&cb_gosubs);');
        if (this.parser.hasErrorTrapping) this.emit('cb_err_exit_call(&cb_cf);');
        if (pending) this.emit(`cb_pending_top = ${pending}.prev;`);
    }
    // inline: the list continues a statement already being executed (an IF
    // clause or a handler entry). The reference's statement loop reaches its
    // first statement, and any statement after a true IF guard, through
    // xeq1 without checking for events; every other statement follows a
    // completed statement and is an event point.
    block(body, inline = false) {
        let previous = inline ? null : undefined;
        const restore = body.findIndex(s => s.kind === 'restore-local');
        if (restore >= 0) {
            const rest = body.slice(restore + 1).filter(s => s.kind !== 'noop');
            if (rest.at(-1)?.kind !== 'error' || rest.slice(0, -1).some(s => !RESTORE_LOCAL_FOLLOWERS.has(s.kind)))
                this.error('RESTORE LOCAL is compiled only when simple statements ending in ERROR follow it in its statement list',
                    body[restore].t, 'unsupported-restore-local');
        }
        for (const s of body) {
            if (s.kind === 'noop' && !(s.lineEntry !== undefined && this.frameInfo?.targets.has(s.lineEntry)))
                continue;
            const eventPoint = previous !== null && previous?.kind !== 'inline-if-guard';
            previous = s;
            // Reuse temporary storage between BASIC statements, especially on AVR.
            this.emit('{');
            this.indent++;
            if (this.parser.recover) {
                // Inventory recovery: record a generator refusal and drop the statement.
                const mark = this.lines.length, indent = this.indent;
                try {
                    this.statement(s, eventPoint);
                } catch (error) {
                    if (!(error instanceof CompileError)) throw error;
                    this.parser.recover.push({stage: 'generate', error});
                    this.lines.length = mark;
                    this.indent = indent;
                }
            } else this.statement(s, eventPoint);
            if (s._evalWindow) this.emit('cb_eval_window = 0;');
            this.indent--;
            this.emit('}');
        }
    }
    eventPoint() {
        if (this.parser.hasEvents) this.emit('cb_event_point();');
    }
    statement(s, eventPoint = true) {
        this.emitLineLabel(s.lineEntry);
        if (eventPoint) this.eventPoint();
        this.emit(`cb_line = ${s.t.line};`);
        if (this.parser.hasErrorTrapping && s.t.basicLine !== undefined)
            this.emit(`cb_basic_line = ${s.t.basicLine};`);
        if (this.parser.hasStructViews && s.kind !== 'noop') this.emit('cb_view_flush();');
        if (this.debug && s.kind !== 'noop')
            this.emit(`cb_debug_hook(${s.t.line}UL, ${s.t.basicLine ?? s.t.line}, cb_debug_frame_depth);`);
        // IF EVAL(...) v$ = $(address): open the accumulator window unless
        // another EVAL (an event handler's) ran since the guard's.
        if (s._evalWindow) this.emit('cb_eval_window = cb_eval_serial == cb_eval_guard;');
        switch (s.kind) {
            case 'noop':
                break;
            case 'syntax-error':
                this.emit('cb_fail("Syntax error");');
                break;
            case 'proc-result': {
                // RETURN copyback (unret) and GOSUB records stop or alter the
                // reference's unwinding; a shared body's caller frame holds
                // further records of the same reference frame.
                if (this.definition.params.some(parameter => parameter.returnParameter) || this.frameInfo?.hasGosub ||
                    this.definition.sharedRoutine)
                    this.error('= in a PROC with RETURN parameters, GOSUB or a shared body is outside the compiled subset', s.t, 'unsupported-syntax');
                this.emit(`cb_release(${this.expression(s.value)});`);
                this.emit('cb_restore(&cb_scope);');
                if (this.parser.hasErrorTrapping)
                    this.emit('while (cb_err_top && cb_err_top->owner_call == &cb_cf) { cb_err_frame *cb_local_handler = cb_err_top; cb_err_top = cb_local_handler->prev; cb_local_handler->prev = NULL; cb_local_handler->active = 0; }');
                this.emit('cb_fail("Not in a function");');
                break;
            }
            case 'graphics-command':
                this.graphicsRequest(s.operation, s.args, 0, s.t);
                break;
            case 'os-command': {
                // The literal command text, executed by the run-time dispatcher.
                const bytes = this.fresh('os_text');
                this.emit(`static const unsigned char ${bytes}[${Math.max(1, s.text.length)}] = {${s.text.length ? Array.from(s.text, ch => ch.charCodeAt(0)).join(', ') : '0'}};`);
                this.sourceLine(s.t.line);
                this.emit(`cb_os_command_bytes(${bytes}, ${s.text.length});`);
                break;
            }
            case 'lowercase':
                // bbccli.c LOWERCASE sets or clears liston bit 3. Without a
                // possible ON the flag is constant and OFF changes nothing.
                if (this.parser.hasLowercase) this.emit(`cb_lowercase = ${s.on ? 1 : 0};`);
                break;
            case 'oscli': {
                const value = this.expression(s.value);
                this.sourceLine(s.t.line);
                this.emit(`cb_os_command(${value});`);
                break;
            }
            case 'chain': {
                const value = this.expression(s.value);
                this.sourceLine(s.t.line);
                this.emit(`cb_chain(${value});`);
                break;
            }
            case 'graphics-bytes': {
                // A constant payload from the literal command text.
                const bytes = this.fresh('graphics_bytes');
                this.emit(`static const unsigned char ${bytes}[${s.bytes.length}] = {${s.bytes.join(', ')}};`);
                this.sourceLine(s.t.line);
                this.emit(`cb_platform_graphics_request(${s.operation}, (const int32_t *)(const void *)${bytes}, ${s.bytes.length}, NULL, 0);`);
                break;
            }
            case 'sys-variable-set': {
                // The interpreter's own integer assignment check (error 20
                // beyond 32 bits), then the renderer stores the value.
                const value = this.expression(s.value), holder = this.fresh('sys_holder');
                this.emit(`cb_var ${holder} = {1, 0, {0}};`);
                this.emit(`cb_set(&${holder}, ${value});`);
                this.sourceLine(s.t.line);
                this.emit(`cb_sys_set_variable(${s.variable}, (int32_t)${holder}.value.whole);`);
                break;
            }
            case 'sys-call': {
                // Revision 5, operation 22. Order follows bbexec.c: resolve
                // the name (error 51 before any argument), check the address
                // (error 8), evaluate arguments left to right (error 31 past
                // 16 integer/string or 8 real arguments), locate the TO
                // variable, call in the renderer, then store the result.
                const address = this.fresh('sys_address');
                if (s.name !== undefined) {
                    this.sourceLine(s.t.line);
                    this.emit(`int64_t ${address} = cb_sys_resolve(${cstring(s.name)}, ${s.name.length}u);`);
                    this.emit(`if (${address} == 0) cb_sys_error(51, "No such system call");`);
                    if (s.absent) {
                        this.emit(`cb_sys_refuse(${cstring(`SYS "${s.name}" exists in this renderer, but the provider table lists it as a ${s.absent} name that is not called on this host`)});`);
                        break;
                    }
                    this.emit(`if ((uint64_t)${address} < UINT64_C(65536)) cb_sys_error(8, "Address out of range");`);
                } else {
                    const value = this.expression(s.address);
                    this.emit(`int64_t ${address} = cb_sys_address(${value});`);
                }
                const count = s.args.length, values = this.fresh('sys_values'), counts = this.fresh('sys_counts');
                if (count) this.emit(`cb_value ${values}[${count}]; int ${counts}[2] = {0, 0};`);
                const owner = count ? this.pendingExpressionValues(count) : null;
                const structures = [], pointers = [];
                s.args.forEach((argument, index) => {
                    if (argument.kind === 'sys-pointer-arg') {
                        // Evaluated in order like any integer; copied after
                        // every argument (cb_sys_pointer_in), when this
                        // program has memory of its own to copy from.
                        const value = this.expression(argument.value);
                        this.stageExpressionValue(owner, index, value);
                        this.emit(`${values}[${index}] = ${value};`);
                        this.emit(`cb_sys_count(${counts}, ${value});`);
                        if (this.parser.rawMemoryToken)
                            pointers.push({index, bytes: argument.bytes, write: argument.write,
                                local: this.fresh('sys_local'), block: this.fresh('sys_block')});
                        return;
                    }
                    if (argument.kind === 'sys-struct-arg') {
                        // Its data address, counted as an integer argument.
                        const slot = this.structSlotPtr(argument.ref), structure = this.fresh('sys_struct');
                        this.emit(`cb_struct *${structure} = *${slot};`);
                        this.emit(`${values}[${index}] = cb_integer_value(0);`);
                        this.emit(`cb_sys_count(${counts}, ${values}[${index}]);`);
                        structures.push({index, structure, scratch: this.fresh('sys_scratch'), length: this.fresh('sys_length')});
                        return;
                    }
                    const value = this.expression(argument);
                    this.stageExpressionValue(owner, index, value);
                    this.emit(`${values}[${index}] = ${value};`);
                    this.emit(`cb_sys_count(${counts}, ${value});`);
                });
                // After every argument, as the callee would see the bytes.
                for (const {index, structure, scratch, length} of structures) {
                    this.emit(`size_t ${length}; int64_t ${scratch} = cb_sys_struct_in(${structure}, &${length});`);
                    this.emit(`${values}[${index}] = cb_integer_value(${scratch});`);
                }
                for (const {index, bytes, local, block} of pointers)
                    this.emit(`int64_t ${local}; int64_t ${block} = cb_sys_pointer_in(&${values}[${index}], ${bytes}u, &${local});`);
                pointers.forEach((a, i) => {
                    for (const b of pointers.slice(i + 1))
                        this.emit(`cb_sys_pointer_disjoint(${a.local}, ${a.bytes}u, ${b.local}, ${b.bytes}u);`);
                    for (const {structure} of structures)
                        this.emit(`cb_sys_pointer_struct_disjoint(${a.local}, ${a.bytes}u, ${structure});`);
                });
                const pointer = s.variables.length ? this.pointer(s.variables[0], {createArray: true}) : null;
                this.sourceLine(this.parser.hasContinuations ? s.endLine : s.t.line);
                const result = this.fresh('sys_result');
                this.emit(`int64_t ${result} = cb_sys_call(${address}, ${count ? values : 'NULL'}, ${count});`);
                for (const {structure, scratch, length} of structures)
                    this.emit(`cb_sys_struct_out(${structure}, ${scratch}, ${length});`);
                for (const {bytes, write, local, block} of pointers)
                    this.emit(`cb_sys_pointer_out(${local}, ${block}, ${bytes}u, ${write ? 1 : 0});`);
                this.consumedExpressionValues(owner);
                for (let index = 0; index < count; index++) this.emit(`cb_release(${values}[${index}]);`);
                if (pointer)
                    this.emit(`cb_set(${pointer}, cb_integer_value(${s.variables[0].name.endsWith('%%') ? result : `cb_sys_int(${result})`}));`);
                if (!pointer) this.emit(`(void)${result};`);
                break;
            }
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
                    value = this.temp(`cb_binary(${this.binaryOperator(s.op.slice(0, -1))}, ${old}, ${value})`);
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
                        this.emit(`cb_array_expression_array(&${array}, ${values}, &${rhs}, ${this.binaryOperator(operation.op)});`);
                    } else {
                        const value = this.expression(operation.value);
                        this.emit(`cb_array_expression_scalar(&${array}, ${values}, ${value}, ${this.binaryOperator(operation.op)}, ${operation.firstOnly ? 1 : 0});`);
                    }
                }
                s.values.forEach((value, index) => {
                    this.emit(`if (${index + 1}u < ${array}.count) {`);
                    this.indent++;
                    this.emit(`cb_set(&${values}[${index + 1}], ${this.expression(value)});`);
                    this.indent--;
                    this.emit('}');
                });
                this.emit(`cb_array_expression_finish(&${array}, ${values}, ${s.commas.length ? `${s.values.length + 1}u` : `${array}.count`}, ${this.binaryOperator(s.op.slice(0, -1) || '=')});`);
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
            case 'restore-relative': {
                const n = this.fresh('restore_count'), data = dataStates(this.parser);
                const here = this.prepared.lines.findIndex(record => record.line === s.t.line);
                this.emit(`int32_t ${n} = cb_integer_operand(${this.expression(s.count)});`);
                this.emit(`if (${n} <= 0) ${n} = 1;`);
                // Each DATA record after this one serves every count that
                // reaches a record at or before it; later counts are out of
                // DATA. Records are physical lines, as in the reference.
                // The search stays in the text holding this statement: the
                // program's records or one library's.
                let branch = 'if';
                const unit = libraryUnitOf(s.t.line);
                const own = data.records.map((record, index) => ({record, index}))
                    .filter(({record}) => libraryUnitOf(record.line) === unit);
                own.forEach(({record, index}, k) => {
                    const at = this.prepared.lines.findIndex(line => line.line === record.line);
                    const previous = k ? this.prepared.lines.findIndex(line => line.line === own[k - 1].record.line) : -1;
                    if (at <= here || (previous > here && previous === at)) return;
                    this.emit(`${branch} (${n} <= ${at - here}) cb_data_pos = ${data.starts[index]};`);
                    branch = 'else if';
                });
                this.emit(`${branch === 'if' ? '' : 'else '}cb_data_pos = SIZE_MAX;`);
                break;
            }
            case 'restore': {
                if (s.line) this.emit(`cb_restore_line((uint16_t)cb_as_int64(${this.expression(s.line)}));`);
                else this.emit(`cb_data_pos = ${this.programDataStart()};`);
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
                    const operand = this.expression(argument);
                    // cb_as_int64 borrows its input. A caught type error
                    // abandons this statement while it still owns the string.
                    const owner = expressionTypes(argument, this.parser.functionTypes) === NUMBER_RESULT
                        ? null : this.pendingExpressionValues(1);
                    this.stageExpressionValue(owner, 0, operand);
                    this.emit(`int64_t ${value} = cb_as_int64(${operand});`);
                    this.consumedExpressionValues(owner);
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
            case 'call-statement': {
                // TCALL: the address, then each parameter's getvar(), then
                // the call with C% (stavar[3]) as the count.
                const target = this.expression(s.target), parameters = this.fresh('call_parameters');
                const items = s.parameters.map(v => {
                    const type = variableKind(v.name);
                    if (v.indices === null) {
                        // getvar() type 0: error 26.
                        this.emit(`if (!${this.name(v)}.defined) cb_fail("no such variable");`);
                        return `{&${this.name(v)}, NULL, 0, cb_call_type(${type})}`;
                    }
                    const element = this.pointer(v, {readArray: true}), name = this.name(v);
                    return `{NULL, &${name}, (size_t)(${element} - ${name}.items), cb_call_type(${type})}`;
                });
                if (items.length) this.emit(`cb_call_parameter ${parameters}[${items.length}] = {${items.join(', ')}};`);
                this.emit(`cb_call(${target}, ${items.length ? parameters : 'NULL'}, ${items.length}u, cb_as_int32(cb_raw_current(&${this.name({name: 'C%', indices: null})})));`);
                break;
            }
            case 'guest-asm':
                guestStatement(this, s);
                break;
            case 'guest-call':
                guestInvocation(this, s);
                break;
            case 'assembler': {
                const pc = this.name({name: 'P%', indices: null}), high = this.name({name: 'Q%', indices: null});
                for (const item of s.items) {
                    this.emit('cb_asm_check();');
                    if (item.kind === 'separator') this.emit('cb_asm_end_statement();');
                    else if (item.kind === 'opt') this.emit(`cb_asm_opt(${this.expression(item.value)});`);
                    else this.emit(`cb_asm_nop(&${pc}, &${high});`);
                }
                this.emit('cb_asm_close();');
                break;
            }
            case 'swap': {
                const leftWhole = s.left.indices?.length === 0;
                const rightWhole = s.right.indices?.length === 0;
                if (leftWhole || rightWhole) {
                    if (leftWhole !== rightWhole)
                        this.error('SWAP cannot mix whole arrays with scalar or element operands', s.t, 'type');
                    // In the main program no routine frame is live (no GOSUB
                    // can enter it from a routine, and an error trapped there
                    // discards the abandoned frames), so a name that some
                    // routine localizes still names its global array here.
                    const gosubIn = node => !!node && typeof node === 'object' && (Array.isArray(node) ? node.some(gosubIn) :
                        node.kind === 'gosub' || (node.kind === 'on-jump' && node.mode === 'gosub') ||
                        Object.entries(node).some(([key, value]) => key !== 't' && gosubIn(value)));
                    this.routineGosub ??= this.parser.definitions.some(def => gosubIn(def.body));
                    const routineFramesLive = !!this.definition || this.routineGosub;
                    if (routineFramesLive && [s.left, s.right].some(variable => this.parser.localizedArrays.has(variable.name)))
                        this.error('whole-array SWAP of a LOCAL or PRIVATE array is outside the compiled subset', s.t, 'unsupported-array-swap');
                    if (routineFramesLive && [s.left, s.right].some(variable => this.parser.parameterArrays.has(variable.name)))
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
                // The reference loads the target's length and storage before
                // the RHS and writes into that storage after it. Only a write
                // to the target itself during the RHS can tell the two orders
                // apart; other string variables have their own storage.
                const plain = s.target.kind === 'variable' && s.target.indices === null && !s.target.struct;
                // A user routine called by the RHS reaches statement
                // boundaries, where queued event handlers run (revision 5):
                // their bodies are part of what the RHS can execute.
                const reach = this.parser.hasEvents && this.callsRoutine(s.value)
                    ? [s.value, ...this.parser.eventHandlers.map(handler => handler.body)] : s.value;
                if (plain ? this.mayWriteScalar(reach, s.target.name) || this.mayTouchMemory(reach) : this.mayWriteString(reach))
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
            case 'array-repoint':
                rawArrayRepoint(this, s);
                break;
            case 'struct-repoint': {
                const value = this.expression(s.value);
                this.emit(`cb_struct_repoint(&${this.structName(s.ref.base)}, ${value});`);
                break;
            }
            case 'struct-assign': {
                // A system structure (@vdu{}, @char{}, @size{}) is bytes in
                // the renderer; bbexec.c copies whole structures by length.
                if (s.target.kind === 'sys-struct-ref' || s.source.kind === 'sys-struct-ref') {
                    if (s.target.kind === 'sys-struct-ref' && s.source.kind === 'sys-struct-ref')
                        this.emit(`cb_vdu_struct_copy(${s.target.index}, ${s.source.index});`);
                    else if (s.target.kind === 'sys-struct-ref')
                        this.emit(`cb_vdu_struct_store(${s.target.index}, *${this.structSlotPtr(s.source)});`);
                    else this.emit(`cb_vdu_struct_load(${s.source.index}, *${this.structSlotPtr(s.target)});`);
                    break;
                }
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
                            this.emit(`${this.definition ? 'cb_struct_dim_scoped(&cb_scope, ' : 'cb_struct_dim('}&${sn}, ${built}, ${v.proto ? 1 : 0});`);
                            this.emit(`cb_struct_release(${built});`);
                        }
                        if (pending) this.emit(`${owner}.kind = 0; cb_pending_top = ${pending}.prev;`);
                        continue;
                    }
                    if (v.kind === 'guest-dim') {
                        const p = this.pointer(v.variable);
                        this.emit('cb_set(' + p + ', cb_integer_value(cb_guest_alloc(cb_guest_int(' +
                            this.expression(v.size) + '))));');
                        continue;
                    }
                    if (v.kind === 'raw-dim') {
                        rawDim(this, v);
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
                if (this.frameInfo.hasGosub) this.emit('cb_gosub_check_local(&cb_gosubs, cb_scope);');
                for (const v of s.variables) {
                    if (v.kind === 'local-data') {
                        this.emit('cb_local_size(&cb_scope, &cb_data_pos);');
                        continue;
                    }
                    if (v.kind === 'raw-local') {
                        rawLocal(this, v);
                        continue;
                    }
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
                if (this.frameInfo.hasGosub) this.emit('cb_gosub_check_local(&cb_gosubs, cb_scope);');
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
            case 'indirect-procedure':
                indirectCall(this, s);
                break;
            case 'on-error': {
                const scopeSlot = this.definition ? '&cb_scope' : 'NULL';
                const gosubArg = this.parser.hasGosub ? `, ${this.frameInfo?.hasGosub ? '&cb_gosubs' : 'NULL'}` : '';
                const tail = s.blockTail;
                const taken = tail ? this.fresh('handler_branch') : null;
                if (tail) this.emit(`volatile int ${taken} = 1;`);
                this.emit(`if (setjmp(${s._errFrame}.env) == 0) {`);
                this.indent++;
                this.emit(`cb_err_arm(&${s._errFrame}, &cb_cf, ${scopeSlot}${gosubArg}, ${s.isLocal ? 1 : 0});`);
                if (s.off) this.emit(`${s._errFrame}.disabled = 1;`);
                this.indent--;
                this.emit('} else {');
                this.indent++;
                if (tail) {
                    // The handler's statements before its block IF, then the
                    // condition. Normal flow enters the first branch.
                    this.block(s.handler.slice(0, -1));
                    this.emit(`cb_line = ${tail.t.line};`);
                    if (this.parser.hasErrorTrapping && tail.t.basicLine !== undefined)
                        this.emit(`cb_basic_line = ${tail.t.basicLine};`);
                    const v = this.expression(tail.condition);
                    this.emit(tail.physicalEmptyThen ? `(void)cb_truth(${v});` : `${taken} = cb_truth(${v});`);
                } else this.block(s.handler);
                this.indent--;
                this.emit('}');
                if (tail) {
                    this.emit(`if (${tail.physicalEmptyThen ? '1' : taken}) {`);
                    this.indent++;
                    this.block(tail.yes);
                    this.indent--;
                    if (tail.no.length) {
                        this.emit('} else {');
                        this.indent++;
                        this.emitLineLabel(tail.elseLineEntry);
                        this.block(tail.no);
                        this.indent--;
                    }
                    this.emit('}');
                    this.emitLineLabel(tail.endifLineEntry);
                }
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
            case 'restore-local': {
                // Restore every record of this call, formals included, and
                // the ON ERROR LOCAL handlers it installed (the following
                // ERROR then reaches the previous handler). The reference
                // pops the body's LOCAL and ON ERROR LOCAL records, then the
                // RETCHK record (unret: RETURN formals are copied to the
                // caller's actuals), then the formals' own records.
                const returned = (this.definition?.params ?? []).map((parameter, index) => ({parameter, index}))
                    .filter(({parameter}) => parameter.returnParameter);
                if (returned.length) {
                    this.hasStagedStructCalls = true;
                    const pending = this.fresh('return_pending'), owners = this.fresh('return_values');
                    this.emit('cb_restore_to(&cb_scope, cb_parameter_scope);');
                    this.emit('cb_err_restore_local(&cb_cf);');
                    this.emit(`cb_pending_argument ${owners}[${returned.length}] = {{0}};`);
                    this.emit(`cb_pending_call ${pending} = {cb_pending_top, NULL, ${owners}, ${returned.length}u}; cb_pending_top = &${pending};`);
                    this.copyBackReturns(returned, pending, owners);
                    this.emit(`cb_pending_top = ${pending}.prev;`);
                }
                this.emit('cb_restore(&cb_scope);');
                this.emit('cb_err_restore_local(&cb_cf);');
                if (this.parser.hasEvents) this.emit('cb_event_sync();');
                break;
            }
            case 'event-trap': {
                if (s.isLocal) {
                    // isloc(): a loop or subroutine record above the routine's
                    // own records makes LOCAL an error, as for PRIVATE.
                    if (this.loops.length) {
                        this.emit('cb_fail("Not in a FN or PROC");');
                        break;
                    }
                    if (this.frameInfo.hasGosub) this.emit('cb_gosub_check_local(&cb_gosubs, cb_scope);');
                    this.emit(`cb_local(&cb_scope, &cb_event_traps[${s.event - 1}]);`);
                }
                this.emit(`cb_event_set(${s.event}, ${s.id});`);
                break;
            }
            case 'event-return':
                this.emit('return;');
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
            case 'raw-store':
                if (s.target.kind === 'guest-peek') guestStore(this, s);
                else rawStore(this, s);
                break;
            case 'install': {
                const path = this.expression(s.path);
                this.emit(`cb_library_install(${s.unit}, ${path});`);
                break;
            }
            case 'himem-set': {
                const value = this.expression(s.value);
                this.emit(`cb_memory_set_himem(cb_as_int64(${value}));`);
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
                    if (variable.kind === 'raw-peek') {
                        rawFileInput(this, variable, ch);
                        continue;
                    }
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
                    // Native BBCSDL and the WASM reference reach the target
                    // with different surviving call and subroutine frames.
                    if (this.numericProfile !== 'binary64') {
                        if (this.definition)
                            this.error('targeted RETURN in a PROC or FN requires the binary64 profile',
                                s.t, 'unsupported-jump');
                        this.emit('if (cb_gosubs.depth > 1) { fprintf(stderr, "BASIC line %lu: unsupported-jump: targeted RETURN from nested GOSUB requires the binary64 profile\\n", cb_line); exit(1); }');
                    }
                    this.emit(`(void)cb_gosub_pop(&cb_gosubs, ${this.definition ? '&cb_scope' : 'NULL'});`);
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
                if (!s.physicalEmptyThen && readsEvalAccumulator(s.condition, s.yes.find(x => x.kind !== 'noop'))) {
                    this.emit('cb_eval_guard = cb_eval_serial;');
                    s.yes.find(x => x.kind !== 'noop')._evalWindow = true;
                }
                this.block(s.yes);
                this.indent--;
                if (s.no.length) {
                    this.emit('} else {');
                    this.indent++;
                    if (s._guardElse) this.emit(`${s._guardElse}:;`);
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
                        const [guard, guarded] = s.clauses[i];
                        if (guard?.kind === 'inline-if-guard' && readsEvalAccumulator(guard.condition, guarded)) {
                            guard._evalGuard = true;
                            guarded._evalWindow = true;
                        }
                        // IF a IF b THEN (block): a failed guard reaches the
                        // reference's THEN-at-CR scan, which searches for the
                        // block's own ELSE. Enter that branch directly.
                        const chained = s.clauses.length === 1 ? s.clauses[i].at(-1) : null;
                        if (chained?.kind === 'if' && chained.block && chained.no.length && !chained.physicalEmptyThen) {
                            chained._guardElse = this.fresh('chain_else');
                            this.inlineFalseTarget = chained._guardElse;
                        }
                        this.block(s.clauses[i], true);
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
                if (s._evalGuard) this.emit('cb_eval_guard = cb_eval_serial;');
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
                this.eventPoint();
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
                    this.eventPoint();
                    this.emit(`cb_line = ${s.untilLine};`);
                    const c = this.expression(s.condition);
                    this.emit(`if (cb_truth(${c})) break;`);
                } else {
                    this.emitLineLabel(s.endwhileLineEntry);
                    this.eventPoint();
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
                    // After a match the reference still evaluates the rest of
                    // the WHEN list with expr(): side effects and errors stay,
                    // but those items are never compared (no type check).
                    for (const match of branch.values) {
                        this.emit('{');
                        this.indent++;
                        const v = this.expression(match);
                        this.emit(`if (!${hit}) ${hit} = cb_equal(${value}, ${v});`);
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
                this.checkRoutineReturn(value);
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
        if (this.parser.hasRoutines) collectRoutines(this, [main, this.parser.definitions]);
        // EVAL can name every static integer variable, mentioned or not.
        if (this.parser.hasEval)
            for (let i = 0; i <= 26; i++) if (i) this.name({name: String.fromCharCode(64 + i) + '%', indices: null});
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
                    ...(p.returnParameter ? [`${p.struct ? 'cb_struct_var' : p.array ? 'cb_array' : 'cb_var'} *cb_return_${j}`] : [])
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
                if (parameter.returnParameter && parameter.struct)
                    this.emit(`cb_preserve_return_struct(cb_scope, cb_return_${index});`);
                else if (parameter.returnParameter)
                    this.emit(`${parameter.array ? 'cb_preserve_return_array_target' : 'cb_preserve_return_target'}(cb_scope, cb_return_${index});`);
            });
            this.block(def.body);
            this.emitLineLabel(def.endLineEntry);
            // ENDPROC is itself a statement after the body's last one.
            if (def.endLineEntry !== undefined || def.endLine !== undefined) this.eventPoint();
            if (def.endLine !== undefined && (defInfo.hasGosub || def.params.some(parameter => parameter.returnParameter)))
                this.sourceLine(def.endLine);
            if (!isFn) this.checkRoutineReturn(null);
            this.restoreCall();
            this.emitFrameDispatchers();
            if (isFn) {
                this.emit('cb_fail("function reached its end without a result");');
                this.emit('return cb_number_value(0);');
            }
            this.indent--;
            this.emit('}');
        }
        this.definition = null;
        this.frameInfo = null;
        if (this.parser.hasEvents) this.buildEventHandlers();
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
                const numeric = ({expression, numericNext}) => {
                    if (!expression) { this.emit('cb_fail("invalid numeric DATA expression");'); return; }
                    this.deferredDataErrors = this.parser.hasErrorTrapping && hasDeferredDataError(expression);
                    const value = this.expression(expression);
                    this.deferredDataErrors = false;
                    this.emit(`cb_set(target, ${value});`);
                    this.emit(`cb_data_pos = ${numericNext < 0 ? 'SIZE_MAX' : numericNext};`);
                };
                if (state.lowercase) {
                    // The item reads differently while *LOWERCASE ON is in effect.
                    this.emit('if (cb_lowercase) {');
                    this.indent++;
                    numeric(state.lowercase);
                    this.indent--;
                    this.emit('} else {');
                    this.indent++;
                    numeric(state);
                    this.indent--;
                    this.emit('}');
                } else numeric(state);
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
            if (line.line >= LIBRARY_LINE_BASE) continue;
            const next = data.records.findIndex(record => libraryUnitOf(record.line) < 0 && record.basicLine >= line.basicLine);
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
            .concat([...this.structs].map(([, c]) => `static cb_struct_var ${c} = {NULL, 0};`))
            .concat([...this.structArrays].map(([, c]) => `static cb_struct_array_var ${c} = {NULL, 0};`));
        for (const {site, slots} of this.privateSites) {
            declarations.push(`static cb_private_slot ${site}_slots[] = {`,
                ...slots.map(slot => `    {${slot.array}, &${slot.name}, ` +
                    (slot.array === 2 ? '{.structure = NULL}}' : slot.array ? '{.vector = {-2, 0, 0, NULL, NULL}}}' :
                        `{.scalar = {${slot.kind}, 0, {0, 0, NULL, 1, 0}}}}`) + ','),
                '};', `static cb_private_site ${site} = {0, ${slots.length}, ${site}_slots};`);
        }
        if (this.parser.rawMemoryToken) declarations.push(rawStaticBindings(this));
        if (this.parser.hasChain) declarations.push(chainStatics(this));
        if (this.parser.hasEval) {
            const strip = name => name.replace(/[({]$/, '');
            declarations.push(evalRuntime([['@%', 'cb_format_control', 0],
                ...[...this.variables].map(([name, c]) => [name, c, 0]),
                ...[...this.arrays].map(([name, c]) => [strip(name) + '(', c, 1]),
                ...[...this.structs.keys()].map(name => [strip(name) + '{', null, 2])],
            {hostValues: this.parser.hasHostValues}));
        }
        declarations.push(`static size_t cb_data_pos = ${this.programDataStart()};`,
            'static void cb_read_item(cb_var *target);',
            'static void cb_restore_line(uint16_t target);');
        const prototypes = this.parser.definitions.map(
            (d, i) =>
                `static ${d.name.startsWith('FN') ? 'cb_value' : 'void'} cb_function_${i}(${['cb_scope_record *', ...d.params.flatMap(p => [
                    p.struct ? 'cb_struct *' : p.structArray ? 'cb_struct_array *' : p.array ? 'cb_array' : 'cb_value', ...(p.returnParameter ? [p.struct ? 'cb_struct_var *' : p.array ? 'cb_array *' : 'cb_var *'] : [])
                ])].join(', ')});`
        );
        let debugSetup = '';
        if (this.debug) {
            const entries = [...this.variables].map(([name, c]) => `    {${cstring(name)}, &${c}},`);
            const arrayEntries = [...this.arrays.keys()].sort().map(name => `    {${cstring(name)}, &${this.arrays.get(name)}},`);
            declarations.push('static const cb_debug_entry cb_debug_vars[] = {', ...entries, '    {NULL, NULL}', '};',
                'static const cb_debug_array_entry cb_debug_arrays[] = {', ...arrayEntries, '    {NULL, NULL}', '};');
            if (this.parser.hasStructs) {
                const structs = [...this.structs].map(([name, c]) => `    {${cstring(name)}, &${c}},`);
                declarations.push('static const cb_debug_struct_entry cb_debug_structs[] = {', ...structs, '    {NULL, NULL}', '};');
                debugSetup = 'cb_dbg_structs = cb_debug_structs; ';
            }
            debugSetup += 'cb_debug_init(cb_debug_vars, cb_debug_arrays); ';
        }
        // A MOS guest and BASIC share the same host streams. Never let libc
        // read ahead past an INPUT or buffer PRINT behind a direct OSWRCH.
        const ioSetup = this.parser.guest && this.prepared.assembler !== 'z80'
            ? 'setvbuf(stdin, NULL, _IONBF, 0); setvbuf(stdout, NULL, _IONBF, 0); ' : '';
        return [
            ...declarations,
            ...prototypes,
            ...this.lines,
            this.parser.hasHostValues
                ? `int main(int argc, char **argv) { cb_os_argc = argc; cb_os_argv = argv; ${ioSetup}cb_platform_init(); ${this.parser.readsUserDirectory ? 'cb_host_startup(); ' : ''}${debugSetup}cb_program(); return 0; }`
                : `int main(void) { ${ioSetup}cb_platform_init(); ${debugSetup}cb_program(); return 0; }`,
            ''
        ].join('\n');
    }
}

function circuitApiSignatures(api, enabled) {
    if (api === null) return null;
    if (!enabled) throw new TypeError('circuitApi requires allowCrispLibCircuit');
    if (api.schemaVersion !== 1 || typeof api.functions !== 'object' ||
        api.functions === null || Array.isArray(api.functions))
        throw new TypeError('Invalid CrispLib Circuit API manifest');
    const functions = new Map(Object.entries(api.functions));
    for (const [name, signature] of functions) {
        if (!/^FNCircuit[A-Z][A-Za-z0-9]*$/.test(name) ||
            typeof signature !== 'string' || !/^i{0,6}s?$/.test(signature))
            throw new TypeError(`Invalid CrispLib Circuit API signature for ${name}`);
    }
    return functions;
}

/** Parse once for CrispBASIC's independent target code generators.
 * `libraries` (optional) resolves literal INSTALL paths for static linkage:
 * an object keyed by '@lib$/<file>' (INSTALL @lib$ + "<name>") or '<file>'
 * (INSTALL "<name>"), after the reference's ".bbc" extension rule, whose
 * values are {filename, source, sha256} with the SHA-256 of the file bytes
 * the source was decoded from.
 * With `allowCrispLibCircuit`, `circuitApi` accepts the SDK's versioned
 * manifest for integer calls and counted text literals in compact output. */
export function parseCompilerSource(source, {filename = 'main.bas', allowFileIO = false, allowCrispLibCRC16 = false, allowCrispLibCircuit = false, circuitApi = null, allowCrispLibSearch = false, allowCrispLibCalendar = false, allowCrispLibCeildiv = false, allowCrispLibGcd = false, allowCrispLibIsqrt = false, allowCrispLibBcdDecode = false, allowCrispLibPopcount16 = false, allowCrispLibSort = false,
    allowCrispLibPrng = false, allowCrispLibHex = false, allowCrispLibJson = false, allowCrispLibIni = false, allowCrispLibBase64 = false, allowCrispLibBase64Encode = false, allowCrispLibHexEncode = false, allowCrispLibQ8 = false, allowCrispLibCRC8 = false,
    memoryRefusal = defaultMemoryRefusal, sysRefusal = defaultSysRefusal, chainRefusal = defaultChainRefusal, nativeHost = false,
    libraries = null, assembler = null} = {}) {
    if (typeof allowFileIO !== 'boolean') throw new TypeError('allowFileIO must be a boolean');
    if (typeof allowCrispLibCircuit !== 'boolean') throw new TypeError('allowCrispLibCircuit must be a boolean');
    if (typeof allowCrispLibCRC16 !== 'boolean') throw new TypeError('allowCrispLibCRC16 must be a boolean');
    if (typeof allowCrispLibCRC8 !== 'boolean') throw new TypeError('allowCrispLibCRC8 must be a boolean');
    if (typeof allowCrispLibQ8 !== 'boolean') throw new TypeError('allowCrispLibQ8 must be a boolean');
    if (typeof allowCrispLibIni !== 'boolean') throw new TypeError('allowCrispLibIni must be a boolean');
    if (typeof allowCrispLibBase64 !== 'boolean') throw new TypeError('allowCrispLibBase64 must be a boolean');
    if (typeof allowCrispLibBase64Encode !== 'boolean') throw new TypeError('allowCrispLibBase64Encode must be a boolean');
    if (typeof allowCrispLibHexEncode !== 'boolean') throw new TypeError('allowCrispLibHexEncode must be a boolean');
    if (typeof allowCrispLibJson !== 'boolean') throw new TypeError('allowCrispLibJson must be a boolean');
    if (typeof allowCrispLibHex !== 'boolean') throw new TypeError('allowCrispLibHex must be a boolean');
    if (typeof allowCrispLibPrng !== 'boolean') throw new TypeError('allowCrispLibPrng must be a boolean');
    if (typeof allowCrispLibSort !== 'boolean') throw new TypeError('allowCrispLibSort must be a boolean');
    if (typeof allowCrispLibSearch !== 'boolean') throw new TypeError('allowCrispLibSearch must be a boolean');
    if (typeof allowCrispLibCalendar !== 'boolean') throw new TypeError('allowCrispLibCalendar must be a boolean');
    if (typeof allowCrispLibCeildiv !== 'boolean') throw new TypeError('allowCrispLibCeildiv must be a boolean');
    if (typeof allowCrispLibGcd !== 'boolean') throw new TypeError('allowCrispLibGcd must be a boolean');
    if (typeof allowCrispLibIsqrt !== 'boolean') throw new TypeError('allowCrispLibIsqrt must be a boolean');
    if (typeof allowCrispLibBcdDecode !== 'boolean') throw new TypeError('allowCrispLibBcdDecode must be a boolean');
    if (typeof allowCrispLibPopcount16 !== 'boolean') throw new TypeError('allowCrispLibPopcount16 must be a boolean');
    const prepared = prepareSource(source, {filename});
    if (assembler !== null) {
        if (!['nmos6502', 'w65c02', 'z80'].includes(assembler)) throw new TypeError('Unknown assembler profile');
        if (libraries !== null) throw new TypeError('Guest assembly does not support linked libraries');
        prepareAssembly(prepared, tokenize, CompileError, assembler);
    }
    const link = linkLibraries(prepared, libraries, tokenize);
    linkContext = link;
    const parserOptions = {allowFileIO, allowCrispLibCRC16, allowCrispLibCircuit,
        circuitApi: circuitApiSignatures(circuitApi, allowCrispLibCircuit), allowCrispLibSearch, allowCrispLibCalendar, allowCrispLibCeildiv, allowCrispLibGcd, allowCrispLibIsqrt, allowCrispLibBcdDecode, allowCrispLibPopcount16, allowCrispLibSort,
        allowCrispLibPrng, allowCrispLibHex, allowCrispLibJson, allowCrispLibIni, allowCrispLibBase64, allowCrispLibBase64Encode, allowCrispLibHexEncode, allowCrispLibQ8, allowCrispLibCRC8, memoryRefusal, sysRefusal, chainRefusal, nativeHost, link};
    const forced = new Set();
    for (;;) {
        try {
            const discovery = new Parser(prepared, parserOptions);
            discovery.parseProgram(false);
            const reserved = discovery.definitions.find(def =>
                (allowCrispLibCRC16 && def.name === 'FNclcrc16') ||
                (allowCrispLibCircuit && def.name === 'FNclcircuit') ||
                parserOptions.circuitApi?.has(def.name) ||
                (allowCrispLibPrng && def.name === 'FNclprngnext') ||
                (allowCrispLibCRC8 && def.name === 'FNclcrc8') ||
                (allowCrispLibCalendar && ['FNcldaysinmonth', 'FNcldatevalid'].includes(def.name)) ||
                (allowCrispLibCeildiv && def.name === 'FNclceildiv') ||
                (allowCrispLibGcd && def.name === 'FNclgcd') ||
                (allowCrispLibIsqrt && def.name === 'FNclisqrt') ||
                (allowCrispLibBcdDecode && def.name === 'FNclbcddecode') ||
                (allowCrispLibPopcount16 && def.name === 'FNclpopcount16') ||
                (allowCrispLibQ8 && def.name === 'FNclq8mul') ||
                (allowCrispLibHex && def.name === 'FNclhexpair') ||
                (allowCrispLibJson && ['FNcljsonput', 'FNcljsontokens', 'FNcljsonfield'].includes(def.name)) ||
                (allowCrispLibIni && ['FNcliniput', 'FNclinifield'].includes(def.name)) ||
                (allowCrispLibBase64 && ['FNclb64put', 'FNclb64read'].includes(def.name)) ||
                (allowCrispLibBase64Encode && ['FNclb64eput', 'FNclb64eread'].includes(def.name)) ||
                (allowCrispLibHexEncode && ['FNclhexeput', 'FNclhexeread'].includes(def.name)) ||
                (allowCrispLibSort && def.name === 'FNclsortafter') ||
                (allowCrispLibSearch && (def.name === 'FNclsearchmid' || def.name === 'FNclsearchstep')));
            if (reserved) discovery.error(`${reserved.name} is supplied by CrispLib`, reserved.t, 'duplicate-definition');
            const functionTypes = inferFunctionTypes(discovery.definitions);
            const parser = new Parser(prepared, {...parserOptions, functionTypes}),
                main = parser.parseProgram();
            const checkedTypes = inferFunctionTypes(parser.definitions);
            for (const def of parser.definitions)
                if (checkedTypes.get(routineKey(def)) !== functionTypes.get(routineKey(def)))
                    parser.error('FN return type changes with expression boundaries; use an explicitly typed variable or the interpreter',
                        def.t, 'ambiguous-function-boundary');
            return {prepared: parser.prepared, parser, main, link};
        } catch (error) {
            if (!(error instanceof LinkRetry) || forced.has(error.line)) throw error;
            forced.add(error.line);
            link.selection = selectSegments(link.units, link.programKeys, link.mainTokens, forced);
        }
    }
}

/** Compile without invoking a C toolchain. The returned C99 translation unit
 * contains generated statements and a small independent support runtime. */
export function compileSource(source, options = {}) {
    try {
        return compileLinkedSource(source, options);
    } finally {
        linkContext = null;
    }
}
// The refusal names the construct, why the route cannot run it and where it
// does run, instead of a bare "file:line:col: interactive graphics" message.
function graphicsRefusal(token, target) {
    const word = typeof token?.value === 'string' && /^[A-Za-z*]/.test(token.value) ? token.value.toUpperCase().replace(/\($/, '') : 'this statement';
    const what = /^(INKEY|GET)/.test(word) ? 'reads the keyboard while the program runs' :
        /^(SOUND|ENVELOPE)/.test(word) ? 'plays sound' : 'uses the graphics screen or window';
    const route = target === 'native' ? 'the native C99 target without allowNativeGraphics' : `the ${target} target`;
    return `${word} ${what}; interactive graphics require a WASM application or an opted-in native C99 application ` +
        `and a graphics host, and ${route} compiles to a text console. Compile for wasm32-wasi or wasm32-brickwright, ` +
        'opt in with allowNativeGraphics on native, or run the source in the BBCSDL interpreter (crispbasic bundle)';
}
function compileLinkedSource(
    source,
    {
        filename = 'main.bas',
        target = 'native',
        numericProfile = isCompactTarget(target) ? 'portable-integer' : target === 'native' ? 'native-bbcsdl' : 'binary64',
        allowFileIO = false,
        allowNativeGraphics = false,
        allowCrispLibCRC16 = false,
        allowCrispLibCircuit = false,
        circuitApi = null,
        allowCrispLibSearch = false, allowCrispLibCalendar = false, allowCrispLibCeildiv = false, allowCrispLibGcd = false, allowCrispLibIsqrt = false, allowCrispLibBcdDecode = false, allowCrispLibPopcount16 = false,
        allowCrispLibSort = false,
        allowCrispLibPrng = false,
        allowCrispLibHex = false,
        allowCrispLibJson = false,
        allowCrispLibIni = false, allowCrispLibBase64 = false, allowCrispLibBase64Encode = false, allowCrispLibHexEncode = false, allowCrispLibQ8 = false, allowCrispLibCRC8 = false,
        debug = false,
        assembler = null,
        libraries = null
    } = {}
) {
    // The standard WASI and Brickwright hosts intentionally have no filesystem
    // ABI. Cross-target emission is not filesystem execution qualification.
    const wasmTarget = target === 'wasm32-wasi' || target === 'wasm32-brickwright';
    if (assembler !== null && (!['nmos6502', 'w65c02', 'z80'].includes(assembler) || !wasmTarget || numericProfile !== 'binary64'))
        throw new TypeError('Guest assembly requires nmos6502, w65c02 or z80 and a compiled WASM binary64 target');
    const hostedTarget = target === 'native' || wasmTarget;
    if (typeof allowFileIO !== 'boolean') throw new TypeError('allowFileIO must be a boolean');
    const enableFileIO = allowFileIO && hostedTarget && numericProfile !== 'portable-integer';
    if (typeof allowNativeGraphics !== 'boolean') throw new TypeError('allowNativeGraphics must be a boolean');
    if (allowNativeGraphics && (target !== 'native' || numericProfile === 'portable-integer'))
        throw new TypeError('allowNativeGraphics requires the native target with a C99 numeric profile');
    if (typeof debug !== 'boolean') throw new TypeError('debug must be a boolean');
    if (debug && (!hostedTarget || numericProfile === 'portable-integer'))
        throw new TypeError('debug requires native, wasm32-wasi or wasm32-brickwright with a C99 numeric profile');
    if (debug && allowNativeGraphics)
        throw new TypeError('debug and native graphics require separate pipe hosts and cannot be combined');
    if (typeof allowCrispLibCircuit !== 'boolean') throw new TypeError('allowCrispLibCircuit must be a boolean');
    if (circuitApi !== null && !allowCrispLibCircuit) throw new TypeError('circuitApi requires allowCrispLibCircuit');
    if (allowCrispLibCircuit && numericProfile !== 'portable-integer')
        throw new TypeError('allowCrispLibCircuit requires the portable-integer numeric profile');
    const enableNativeGraphics = allowNativeGraphics;
    if (numericProfile === 'portable-integer') {
        const parsed = parseCompilerSource(source, {filename, allowFileIO: false, allowCrispLibCRC16, allowCrispLibCircuit, circuitApi, allowCrispLibSearch, allowCrispLibCalendar, allowCrispLibCeildiv, allowCrispLibGcd, allowCrispLibIsqrt, allowCrispLibBcdDecode, allowCrispLibPopcount16, allowCrispLibSort,
            allowCrispLibPrng, allowCrispLibHex, allowCrispLibJson, allowCrispLibIni, allowCrispLibBase64, allowCrispLibBase64Encode, allowCrispLibHexEncode, allowCrispLibQ8, allowCrispLibCRC8,
            memoryRefusal: memoryRefusalFor(target, numericProfile),
            sysRefusal: sysRefusalFor(target, numericProfile, false), chainRefusal: chainRefusalFor(target, false)});
        if (parsed.parser.graphicsToken)
            parsed.parser.error(graphicsRefusal(parsed.parser.graphicsToken, target), parsed.parser.graphicsToken, 'unsupported-graphics-target');
        return generateCompactC({...parsed, target, numericProfile});
    }
    if (isCompactTarget(target)) throw new TypeError(`${target} requires the explicitly bounded portable-integer numeric profile`);
    if (!['native-bbcsdl', 'binary64', 'extended'].includes(numericProfile))
        throw new TypeError(`unknown numeric profile ${numericProfile}`);
    if (target !== 'native' && numericProfile !== 'binary64')
        throw new TypeError('board targets require the binary64 numeric profile');
    const {prepared, parser, main, link} = parseCompilerSource(source, {filename, allowFileIO: enableFileIO, allowCrispLibCRC16, allowCrispLibSearch, allowCrispLibCalendar, allowCrispLibCeildiv, allowCrispLibGcd, allowCrispLibIsqrt, allowCrispLibBcdDecode, allowCrispLibPopcount16, allowCrispLibSort,
        allowCrispLibPrng, allowCrispLibHex, allowCrispLibJson, allowCrispLibIni, allowCrispLibBase64, allowCrispLibBase64Encode, allowCrispLibHexEncode, allowCrispLibQ8, allowCrispLibCRC8,
        memoryRefusal: memoryRefusalFor(target, numericProfile), nativeHost: target === 'native',
        sysRefusal: sysRefusalFor(target, numericProfile, enableNativeGraphics),
        chainRefusal: chainRefusalFor(target, enableNativeGraphics), libraries, assembler});
    const platform = compilerPlatform(target, {graphicsEvents: Boolean(enableNativeGraphics && parser.graphicsToken && parser.hasEvents)});
    if (debug && parser.hasLibraries)
        parser.error('debug sessions do not cover linked libraries', main.find(statement => statement.kind === 'install')?.t ?? parser.tokens[0],
            'unsupported-install');
    const wideRefusal = wideIntegerRefusalFor(target, numericProfile),
        wideNumericMember = wideRefusal && parser.tokens.find(token => !token.unlinked && token.numericMember && token.value.endsWith('%%'));
    if (wideNumericMember) parser.error(wideRefusal, wideNumericMember, 'target-precision');
    if (parser.timeStringToken && target !== 'native')
        parser.error('TIME$ requires a hosted native target with a wall clock', parser.timeStringToken, 'unsupported-syntax');
    if (parser.graphicsToken && !wasmTarget && !enableNativeGraphics)
        parser.error(graphicsRefusal(parser.graphicsToken, target), parser.graphicsToken, 'unsupported-graphics-target');
    if (debug && wasmTarget && parser.graphicsToken && assembler !== 'nmos6502')
        parser.error('debugging interactive graphics requires the nmos6502 assembler and a live Electron host', parser.graphicsToken, 'unsupported-graphics-target');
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
    const prelude = `/* Generated by CrispBASIC's independent C99 compiler.\n * Source: ${filename.replace(/[\r\n*\/]/g, '_')}\n * The generated program does not contain or invoke a BASIC interpreter.\n */\n${mingwStdio}${mingwErrorTrapping}${parser.memoryToken ? memoryProfilePrelude : parser.hasOSCommands && target === 'native' ? osPrelude : ''}#include <stdint.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n#include <math.h>\n#include <float.h>\n#include <limits.h>\n#include <stddef.h>\n${parser.hasErrorTrapping ? '#include <setjmp.h>\n' : ''}${parser.timeStringToken ? '#include <time.h>\n' : ''}static unsigned long cb_line;\nstatic void cb_fail(const char *message);\n`;
    const numeric = `\n${parser.graphicsToken ? '#define CB_GRAPHICS_HOST 1\n' : ''}${parser.parameterArrays.size || parser.hasReturnParameters || parser.hasPrivateBindings || parser.hasArrayExpressions || parser.hasArrayRepoint || parser.hasGuestArrayArguments ? '#define CB_ARRAY_REFERENCES 1\n' : ''}${parser.hasPrivateBindings ? '#define CB_PRIVATE_BINDINGS 1\n' : ''}${parser.hasReturnArrayParameters ? '#define CB_RETURN_ARRAY_PARAMETERS 1\n' : ''}${parser.hasReturnParameters ? '#define CB_RETURN_PARAMETERS 1\n' : ''}${parser.hasGosub ? '#define CB_HAS_GOSUB 1\n' : ''}${parser.hasErrorTrapping ? '#define CB_HAS_ERROR_TRAPPING 1\n' : ''}${parser.hasEvents ? '#define CB_HAS_EVENTS 1\n' : ''}${parser.hasStructs ? '#define CB_HAS_STRUCTS 1\n' : ''}${generator.hasStagedStructCalls ? '#define CB_STAGED_STRUCT_CALLS 1\n' : ''}${parser.hasFileIO ? '#define CB_HAS_FILE_IO 1\n' : ''}${parser.hasOSCommands && target === 'native' ? '#define CB_OS_NATIVE 1\n' : ''}${parser.hasFileIO && wasmTarget ? '#define CB_WASM_FILE_IO 1\n' : ''}${parser.hasOSCommands && enableFileIO && target === 'native' ? '#define CB_OS_FS_LOCAL 1\n' : ''}${parser.memoryToken ? '#define CB_HAS_MEMORY_PROFILE 1\n' : ''}${parser.rawMemoryToken ? '#define CB_HAS_RAW_MEMORY 1\n' : ''}${parser.rawMemoryToken && parser.hasSys ? '#define CB_HAS_REMOTE_MEMORY 1\n' : ''}${parser.hasSys ? '#define CB_HAS_SYS 1\n' : ''}${parser.hasLibraries ? `#define CB_HAS_LIBRARIES 1\n#define CB_LIBRARY_COUNT ${link.units.length}\n` : ''}${parser.hasRoutines && parser.rawMemoryToken ? routineTable(generator) : ''}${parser.timeStringToken ? '#define CB_HAS_TIME_STRING 1\n' : ''}${parser.hasEval ? '#define CB_HAS_EVAL 1\n' : ''}${parser.hasLowercase ? '#define CB_HAS_LOWERCASE 1\n' : ''}${parser.hasSystemStrings ? '#define CB_HAS_SYSSTR 1\n' : ''}${parser.hasChain ? '#define CB_HAS_CHAIN 1\n' : ''}#define CB_FATAL_ERROR_CODE ${numericProfile === 'binary64' ? 255 : 512}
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
            (generator.usesPower ? '#define CB_PROGRAM_USES_POWER 1\n' : '') +
            platform +
            '\n' +
            (parser.hasEval ? evalPrelude : '') +
            runtime.replace(/\blong double\b/g, 'cb_real') +
            (parser.hasCrispLibCRC8 ? '\n#include "bindings/basic/crc8-rich.h"\n' : '') +
            (parser.hasCrispLibQ8 ? '\n#include "bindings/basic/q8-rich.h"\n' : '') +
            (parser.hasCrispLibIni ? '\n#include "bindings/basic/ini-rich.h"\n' : '') +
            (parser.hasCrispLibBase64 ? '\n#include "bindings/basic/base64-rich.h"\n' : '') +
            (parser.hasCrispLibBase64Encode ? '\n#include "bindings/basic/base64_encode-rich.h"\n' : '') +
            (parser.hasCrispLibHexEncode ? '\n#include "bindings/basic/hex_encode-rich.h"\n' : '') +
            (parser.hasCrispLibJson ? '\n#include "bindings/basic/json-rich.h"\n' : '') +
            (parser.hasCrispLibHex ? '\n#include "bindings/basic/hex-rich.h"\n' : '') +
            (parser.hasCrispLibPrng ? '\n#include "bindings/basic/prng-rich.h"\n' : '') +
            (parser.hasCrispLibSort ? '\n#include "bindings/basic/sort-rich.h"\n' : '') +
            (parser.hasCrispLibSearch ? '\n#include "bindings/basic/search-rich.h"\n' : '') +
            (parser.hasCrispLibCalendar ? '\n#include "bindings/basic/calendar-rich.h"\n' : '') +
            (parser.hasCrispLibCeildiv ? '\n#include "bindings/basic/ceildiv-rich.h"\n' : '') +
            (parser.hasCrispLibGcd ? '\n#include "bindings/basic/gcd-rich.h"\n' : '') +
            (parser.hasCrispLibIsqrt ? '\n#include "bindings/basic/isqrt-rich.h"\n' : '') +
            (parser.hasCrispLibBcdDecode ? '\n#include "bindings/basic/bcd_decode-rich.h"\n' : '') +
            (parser.hasCrispLibPopcount16 ? '\n#include "bindings/basic/popcount16-rich.h"\n' : '') +
            (parser.hasCrispLibCRC16 ? '\n#include "bindings/basic/rich.h"\n' : '') +
            (parser.hasFileIO ? '\n' + fileIORuntime.replace(/\blong double\b/g, 'cb_real') + fileGetRuntime : '') +
            (parser.memoryToken ? '\n' + memoryProfileRuntime : '') +
            (parser.rawMemoryToken ? '\n' + rawMemoryRuntime.replace(/\blong double\b/g, 'cb_real') : '') +
            (parser.hasRoutines && parser.rawMemoryToken ? '\n' + routineRuntime : '') +
            (parser.hasHostRoutines ? '\n' + hostRoutineRuntime : '') +
            (parser.guest ? '\n' + guestRuntime(assembler) : '') +
            (parser.hasVduVariables && parser.hasStructs ? '\n' + vduStructureRuntime : '') +
            (parser.hasOSCommands ? '\n' + osRuntime : '') +
            (parser.hasHostValues ? '\n' + hostValueRuntime + (parser.readsUserDirectory ? hostStartupRuntime : '') : '') +
            (parser.hasSystemStrings ? '\n' + systemStringRuntime : '') +
            (parser.hasChain ? '\n' + chainRuntime : '') +
            (debug ? '\n' + debugRuntime(target, assembler).replace(/\blong double\b/g, 'cb_real') : '') +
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
            ...(parser.guest ? {assembler, assemblerABI: guestVersions[assembler]} : {}),
            ...(parser.memoryToken ? {memoryProfile: 1} : {}),
            ...(parser.hasSys ? {sysProvider: 'native-sdl', graphicsRevision: 5} : {}),
            ...(parser.rawMemoryToken ? {rawMemory: true} : {}),
            ...(parser.hasLibraries ? {libraries: link.units.map(unit => ({install: unit.keys, filename: unit.filename, sha256: unit.sha256,
                definitions: parser.definitions.filter(def => libraryUnitOf(def.t.line) === link.units.indexOf(unit) && !def.key)
                    .map(def => routineKey(def))}))} : {}),
            variables: generator.variables.size,
            arrays: generator.arrays.size,
            procedures: parser.definitions.length
        }
    };
}

/** Inventory tooling only, never compilation: attempt compileSource with
 * parser and generator recovery and return every refusal recorded on the way.
 * A refused statement is skipped to its boundary and a refused outermost
 * expression becomes 0, so later refusals in the same statement or expression
 * are hidden and some diagnostics may be consequences of earlier recovery.
 * Whole-file passes (source preparation, tokenizing) and route-level checks
 * after parsing still stop at their first refusal, reported as `fatal`. */
export function collectCompilerDiagnostics(source, options = {}) {
    const records = [];
    let fatal = null;
    if (recoverySink) throw new Error('collectCompilerDiagnostics is not reentrant');
    recoverySink = records;
    try {
        compileSource(source, options);
    } catch (error) {
        if (!(error instanceof SourceError)) throw error;
        fatal = error;
    } finally {
        recoverySink = null;
    }
    const describe = (error, stage) => ({stage, code: error.code, message: error.message, filename: error.filename, line: error.line,
        column: error.column, ...(error.basicLine !== undefined ? {basicLine: error.basicLine} : {})});
    const seen = new Set(), diagnostics = [];
    for (const {stage, error} of records) {
        const key = `${error.filename}:${error.line}:${error.column}:${error.code}:${error.message}`;
        if (seen.has(key)) continue;
        seen.add(key);
        diagnostics.push(describe(error, stage));
    }
    diagnostics.sort((a, b) => (a.filename === b.filename ? 0 : a.filename === (options.filename ?? 'main.bas') ? -1 : b.filename === (options.filename ?? 'main.bas') ? 1 :
        a.filename < b.filename ? -1 : 1) || a.line - b.line || a.column - b.column);
    return {diagnostics, fatal: fatal ? describe(fatal, 'fatal') : null};
}
