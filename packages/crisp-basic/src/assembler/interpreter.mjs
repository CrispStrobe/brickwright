// SPDX-License-Identifier: BSD-3-Clause
// A separate, opt-in interpreter for the compiler's mixed BASIC/assembly AST.
// Execution only touches a fresh guest, BASIC bindings and bounded text buffers.
import {parseCompilerSource} from '../compiler/index.mjs';
import {createGuest6502, createGuestRuntime} from './guest.mjs';
import {createZ80Call} from './bw-board/z80-guest.js';
import {encodeZ80, Z80_FORMS} from './bw-board/z80-asm.js';
import {data} from './format.mjs';
import {prepareCall, CALL_TABLE} from './arguments.mjs';

export const ASSEMBLY_LIMITS = Object.freeze({
    source: 65536, input: 65536, output: 65536, arrayCells: 8192,
    defaultInstructions: 100000, defaultStatements: 100000,
    maxInstructions: 1000000, maxStatements: 1000000
});

function fail(message, code = 'asm-interpreter') {
    throw Object.assign(new Error(message), {code});
}
function unsupported(name) {
    fail(name + ' is outside the assembly source interpreter subset', 'asm-unsupported');
}
function integer(value) {
    if (!Number.isInteger(value) || value < -2147483648 || value > 2147483647)
        fail('Expected a signed 32-bit integer');
    return value || 0;
}
function string(value) {
    if (typeof value !== 'string' || value.length > 255) fail('Expected a string of at most 255 bytes');
    return value;
}
function scalar(v) {
    if (v.kind !== 'variable' || v.indices !== null || /(?:%%|#)$|^@/.test(v.name))
        unsupported('Storage other than numeric or string scalars');
    return v.name;
}
function cellType(v) {
    if (v.kind !== 'variable' || !/[%$&]$/.test(v.name) || /%%$|^@/.test(v.name))
        unsupported('Array or CALL parameter without a %, & or $ suffix');
    return v.name.endsWith('$') ? 129 : v.name.endsWith('&') ? 0 : 4;
}
function convert(name, value) {
    if (name.endsWith('$')) return string(value);
    return name.endsWith('&') ? integer(value) & 255 : integer(value);
}
function binary(op, a, b) {
    if (typeof a !== typeof b) fail('Type mismatch');
    switch (op) {
        case '=': return a === b ? -1 : 0;
        case '<>': return a !== b ? -1 : 0;
        case '<': return a < b ? -1 : 0;
        case '>': return a > b ? -1 : 0;
        case '<=': return a <= b ? -1 : 0;
        case '>=': return a >= b ? -1 : 0;
        case '+': return typeof a === 'string' ? string(a + b) : integer(a + b);
    }
    integer(a);
    integer(b);
    if ((op === 'DIV' || op === 'MOD') && !b) fail('Division by zero');
    switch (op) {
        case '-': return integer(a - b);
        case '*': return integer(a * b);
        case 'DIV': return integer(Math.trunc(a / b));
        case 'MOD': return integer(a % b);
        case 'AND': return a & b;
        case 'OR': return a | b;
        case 'EOR': return a ^ b;
        case '<<': case '>>': case '>>>':
            if (b < 0 || b > 31) fail('Expected a shift count from 0 to 31');
            if (!b) return a;
            return op === '<<' ? a << b : op === '>>' ? a >> b : a >>> b;
        default: unsupported(op);
    }
}
const hex = (n, width = 0) => (n >>> 0).toString(16).toUpperCase().padStart(width, '0');
// Default @% has nine significant figures. Only ten-digit integers need
// rounding here. Round ties to even as in the compiled binary64 formatter.
function decimal(n) {
    if (Math.abs(n) < 1e9) return String(n);
    const abs = Math.abs(n), last = abs % 10;
    let digits = Math.floor(abs / 10);
    if (last > 5 || (last === 5 && digits % 2)) digits++;
    const s = String(digits);
    return (n < 0 ? '-' : '') + (s[0] + '.' + s.slice(1)).replace(/\.?0+$/, '') + 'E9';
}

/** Suspend *before* each BASIC operation and *after* each retired instruction.
 * Consume events incrementally to pause, inspect, continue or discard a run.
 * The returned iterator owns all live state. Snapshots contain copies only.
 */
export function createAssemblyInterpreter(source, {
    assembler = 'nmos6502', input = '', onAssembly, maxInstructions = ASSEMBLY_LIMITS.defaultInstructions,
    maxStatements = ASSEMBLY_LIMITS.defaultStatements
} = {}) {
    for (const [name, n] of Object.entries({maxInstructions, maxStatements})) {
        if (!Number.isInteger(n) || n < 1 || n > ASSEMBLY_LIMITS[name])
            throw new RangeError(name + ' must be an integer from 1 to ' + ASSEMBLY_LIMITS[name]);
    }
    if (typeof source !== 'string' || source.length > ASSEMBLY_LIMITS.source)
        throw new RangeError('Expected BASIC source of at most 65536 bytes');
    if (typeof input !== 'string' || input.length > ASSEMBLY_LIMITS.input || /[^\x00-\xff]/.test(input))
        throw new RangeError('Expected Latin-1 input of at most 65536 bytes');

    if (!['nmos6502', 'w65c02', 'z80'].includes(assembler)) throw new TypeError('Unknown assembler profile');
    const z80 = assembler === 'z80';
    const {main, prepared, parser} = parseCompilerSource(source, {assembler});
    const options = {trace: true, maxInstructions, onAssembly};
    const guest = z80 ? createGuestRuntime({...options, startCPU: createZ80Call,
        instruction: (form, pc, opt, values) => encodeZ80({...form, pc, values})}) :
        createGuest6502({...options, assembler});
    const numbers = new Map(prepared.lines.map(row => [row.line, row.basicLine]));
    const procedures = new Map(parser.definitions.map(def => [def.name, def]));
    const variables = new Map(), phases = new Map(), arrays = new Map();
    let arrayCells = 0;
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    if (!lines.at(-1)) lines.pop();
    let cursor = 0, text = '', column = 0, opt = 3, deferred = false, depth = 0;
    let location = {line: 1, basicLine: 1, column: 1};
    const end = Symbol('END');

    function point({line, basicLine = numbers.get(line), column = 1}) {
        location = {line, basicLine, column};
        if (--maxStatements < 0) fail('BASIC statement limit reached', 'asm-statement-limit');
        return {kind: 'basic', ...location};
    }
    function write(s) {
        if (text.length + s.length > ASSEMBLY_LIMITS.output) fail('Output limit reached', 'asm-output-limit');
        text += s;
        for (const ch of s) {
            if (ch === '\r') column = 0;
            else if (ch >= ' ') column++;
        }
    }
    function get(name, operand = false) {
        if (variables.has(name)) return variables.get(name);
        if (/^[A-Z]%$/.test(name)) return 0;
        if (operand && !(opt & 2)) {
            deferred = true;
            return 0;
        }
        fail('No such variable: ' + name);
    }
    function set(name, value) {
        variables.set(name, convert(name, value));
    }
    function* dimension(v) {
        const type = cellType(v), bounds = [];
        let count = 1;
        for (const expression of v.indices) {
            const bound = integer(yield* expr(expression));
            if (bound < 0) fail('Bad array bound');
            bounds.push(bound);
            count *= bound + 1;
            if (count > ASSEMBLY_LIMITS.arrayCells) fail('Array cell limit reached');
        }
        const previous = arrays.get(v.name);
        if (previous) {
            if (previous.bounds.length !== bounds.length || bounds.some((b, i) => b !== previous.bounds[i]))
                fail('Bad DIM statement');
            return;
        }
        arrayCells += count;
        if (arrayCells > ASSEMBLY_LIMITS.arrayCells) fail('Array cell limit reached');
        arrays.set(v.name, {bounds, values: Array(count).fill(type === 129 ? '' : 0)});
    }
    function array(v) {
        cellType(v);
        const binding = arrays.get(v.name);
        if (!binding) fail('Array not dimensioned: ' + v.name);
        return binding;
    }
    function* element(v, whole = false) {
        const {values, bounds} = array(v);
        if (!v.indices.length && whole) return {values, index: 0};
        if (v.indices.length !== bounds.length) fail('Wrong number of array subscripts');
        let index = 0;
        for (let i = 0; i < bounds.length; ++i) {
            const n = integer(yield* expr(v.indices[i]));
            if (n < 0 || n > bounds[i]) fail('Array subscript out of range');
            index = index * (bounds[i] + 1) + n;
        }
        return {values, index};
    }

    function* parameters(list) {
        // Evaluate subscripts and direct addresses once, left to right. A USR
        // inside an expression must finish before we install the CALL table.
        const args = [], scalars = new Map();
        for (const v of list) {
            if (z80 && v.indices?.length === 0) unsupported('Whole-array Z80 CALL');
            if (v.kind === 'guest-peek') {
                args.push({address: yield* address(v), type: v.type === 1 ? 0 : v.type});
            } else if (v.indices === null) {
                const type = cellType(v);
                if (!variables.has(v.name) && !/^[A-Z]%$/.test(v.name))
                    fail('Undefined CALL parameter: ' + v.name);
                if (!scalars.has(v.name)) scalars.set(v.name, [get(v.name)]);
                args.push({type, values: scalars.get(v.name), index: 0});
            } else args.push({type: cellType(v), ...(yield* element(v, true))});
        }
        const finish = prepareCall(guest, args, {z80});
        return () => {
            finish();
            for (const [name, [value]] of scalars) set(name, value);
        };
    }

    function* call(e) {
        const entry = integer(yield* expr(e.target));
        let finish;
        if (e.parameters?.length) finish = yield* parameters(e.parameters);
        else if (e.parameters) guest.store(CALL_TABLE, 0, 1, 0);
        // BBCZ80 loads the low byte of each like-named integer. IX points
        // to the CALL descriptors and IY to the requested entry. The isolated
        // guest starts its shadow pairs at zero, without interpreter scratch.
        const pair = (hi, lo) => (get(hi) & 255) << 8 | (get(lo) & 255);
        const cpu = z80 ? guest.beginCall(entry, {
            af: pair('A%', 'F%'), bc: pair('B%', 'C%'), de: pair('D%', 'E%'), hl: pair('H%', 'L%'),
            ix: CALL_TABLE, iy: entry
        }, e.t.line) : guest.beginCall(entry, get('A%'), get('X%'), get('Y%'), get('C%'), e.t.line);
        for (;;) {
            const next = cpu.next();
            if (next.done) {
                finish?.();
                return next.value;
            }
            yield {kind: 'cpu', step: next.value};
        }
    }
    function* address(e, operand) {
        const base = e.base ? integer(yield* expr(e.base, operand)) : 0;
        return base + integer(yield* expr(e.address, operand));
    }
    function* expr(e, operand = false) {
        switch (e.kind) {
            case 'number': return integer(Number(e.value));
            case 'string': return string(e.value);
            case 'constant':
                if (e.value === 'TRUE' || e.value === 'FALSE') return e.value === 'TRUE' ? -1 : 0;
                unsupported(e.value);
                break;
            case 'variable': {
                if (e.indices === null) return get(scalar(e), operand);
                const {values, index} = yield* element(e);
                return values[index];
            }
            case 'array-query': {
                const {bounds} = array(e.variable);
                if (!e.axis) return bounds.length;
                const axis = integer(yield* expr(e.axis));
                if (axis < 1 || axis > bounds.length) fail('Array dimension out of range');
                return bounds[axis - 1];
            }
            case 'unary': {
                if (e.op === '-' && e.value.kind === 'number') return integer(-Number(e.value.value));
                const a = integer(yield* expr(e.value, operand));
                if (e.op === 'NOT') return ~a;
                if (e.op === '+') return a;
                if (e.op === '-') return integer(-a);
                unsupported(e.op);
                break;
            }
            case 'binary':
                return binary(e.op, yield* expr(e.left, operand), yield* expr(e.right, operand));
            case 'builtin': {
                if (!['LEN', 'ASC', 'CHR$', 'ABS', 'SGN'].includes(e.name)) unsupported(e.name);
                const a = yield* expr(e.args[0], operand);
                if (e.name === 'LEN') return string(a).length;
                if (e.name === 'ASC') return string(a).length ? a.charCodeAt(0) : -1;
                if (e.name === 'CHR$') return String.fromCharCode(integer(a) & 255);
                return e.name === 'ABS' ? integer(Math.abs(integer(a))) : Math.sign(integer(a));
            }
            case 'guest-call': return yield* call(e);
            case 'guest-peek': {
                const p = yield* address(e, operand);
                if (e.type !== 128) return guest.load(p, 0, e.type);
                let s = '';
                for (let i = 0; i < 256; i++) {
                    const byte = guest.load(p, i, 1);
                    if (byte === 13) return s;
                    s += String.fromCharCode(byte);
                }
                fail('Unterminated guest string');
                break;
            }
            default: unsupported(e.kind);
        }
    }

    function* assemble({t, value, branchTarget, operands}) {
        if (t.action === 'open') return;
        if (t.action === 'close') { opt = 3; return; }
        if (t.action === 'opt') {
            opt = integer(yield* expr(value));
            if (opt < 0 || opt > 7) fail('Expected OPT 0 to 7');
            return;
        }
        let pc = get('P%');
        if (pc < 0 || pc > 65535) fail('Assembly address outside guest memory');
        if (t.action === 'label') {
            if (opt & 2) {
                if (phases.has(t.label) && phases.get(t.label) !== pc) fail('Assembler label moved between passes');
                phases.delete(t.label);
            } else phases.set(t.label, pc);
            set(t.label, pc);
            return;
        }
        deferred = false;
        let v;
        if (t.z80) {
            const fields = Z80_FORMS[t.z80.mnemonic][t.z80.mode].fields;
            v = [];
            for (const [i, operand] of operands.entries()) {
                deferred = false;
                const n = integer(yield* expr(operand, true));
                // Only this field may defer. JR and DJNZ always have a
                // fixed width and use logical P%, even with offset assembly.
                v.push(!(opt & 2) && fields[i] === 'e' ? (pc + t.z80.size) & 65535 : deferred ? 0 : n);
            }
        } else v = value ? yield* expr(value, true) : 0;
        // A forward branch does not defer an already-known zero-page operand.
        const valueDeferred = deferred;
        const target = branchTarget ? integer(yield* expr(branchTarget, true)) : undefined;
        const isString = t.id === data.EQUS;
        const size = isString ? string(v).length : 1;
        let dest = opt & 4 ? get('O%') : pc;
        for (let i = 0; i < size; i++) {
            const width = guest.emit(isString ? data.EQUB : t.z80 ?? t.id, pc, dest, opt,
                isString ? v.charCodeAt(i) : t.z80 ? v : integer(v), valueDeferred, t.line, t.basicLine, t.column, target);
            if (opt & 1) {
                write(hex(pc, 4));
                for (let b = 0; b < width; b++) write(' ' + hex(guest.load(dest, b, 1), 2));
                write('\r\n');
            }
            pc += width;
            dest += width;
        }
        set('P%', pc);
        if (opt & 4) set('O%', dest);
    }
    function* print(items) {
        let width = 10, hexadecimal = false;
        for (const item of items) {
            if (item.kind === 'hex') hexadecimal = true;
            else if (item.kind === 'semicolon') { width = 0; hexadecimal = false; }
            else if (item.kind === 'comma') {
                width = 10;
                hexadecimal = false;
                write(' '.repeat((width - column % width) % width));
            } else if (item.kind === 'newline') write('\r\n');
            else if (['spaces', 'tab'].includes(item.kind) && item.args.length === 1) {
                let count = integer(yield* expr(item.args[0]));
                if (count > ASSEMBLY_LIMITS.output) fail('Output limit reached', 'asm-output-limit');
                if (item.kind === 'tab') {
                    if (count < 0) fail('Negative TAB column');
                    if (column > count) write('\r\n');
                    count -= column;
                }
                if (count > 0) write(' '.repeat(count));
            } else if (item.kind === 'value') {
                const value = yield* expr(item.value);
                write(typeof value === 'string' ? value : (hexadecimal ? hex(value) : decimal(value)).padStart(width));
            } else unsupported('PRINT ' + item.kind);
        }
        if (items.at(-1)?.kind !== 'semicolon') write('\r\n');
    }
    function* read(s) {
        if (s.variables.length !== 1 || s.lineMode) unsupported('Complex INPUT');
        for (const item of s.items) {
            if (item.kind === 'prompt') write(string(yield* expr(item.value)));
            else if (item.kind === 'newline') write('\r\n');
            else {
                const name = scalar(item.variable);
                if (name.endsWith('$')) unsupported('String INPUT');
                if (item.question) write('? ');
                const line = lines[cursor++];
                if (line === undefined) fail('End of input');
                if (line.length > 255 || !/^\s*[+-]?\d+\s*$/.test(line)) fail('Expected decimal integer input');
                write('\r\n');
                set(name, Number(line));
            }
        }
    }
    function* procedure(s) {
        const def = procedures.get(s.name);
        if (!def || def.params.length !== s.args.length) fail('Unknown procedure or wrong arguments: ' + s.name);
        if (++depth > 32) fail('Procedure depth limit reached');
        const names = def.params.map(scalar), saved = new Map(), values = [];
        if (def.params.some(p => p.returnParameter) || new Set(names).size !== names.length)
            unsupported('RETURN or repeated parameters');
        for (const arg of s.args) values.push(yield* expr(arg));
        names.forEach((name, i) => {
            saved.set(name, variables.get(name));
            set(name, values[i]);
        });
        try { yield* block(def.body); }
        finally {
            for (const [name, old] of saved) {
                if (old === undefined) variables.delete(name);
                else set(name, old);
            }
            depth--;
        }
    }

    function* block(statements) {
        for (const s of statements) {
            if (s.kind === 'noop') continue;
            if (s.kind === 'inline-if') {
                // The parser inserts guards into each clause. A false guard
                // skips to the next clause, a completed clause ends this IF.
                for (const clause of s.clauses) if (yield* block(clause)) break;
                continue;
            }
            yield point(s.t);
            switch (s.kind) {
                case 'end': throw end;
                case 'dim':
                    for (const d of s.variables) {
                        if (d.kind === 'guest-dim') set(scalar(d.variable), guest.alloc(integer(yield* expr(d.size))));
                        else if (d.kind === 'variable' && d.indices?.length) yield* dimension(d);
                        else unsupported('Structure DIM');
                    }
                    break;
                case 'array-assign': {
                    const {values} = array(s.variable), items = [];
                    for (const value of s.values.slice(0, values.length))
                        items.push(convert(s.variable.name, yield* expr(value)));
                    if (s.values.length === 1) values.fill(items[0]);
                    else items.forEach((item, i) => { values[i] = item; });
                    if (s.values.length > values.length) fail('Too many array initializers');
                    break;
                }
                case 'assign': {
                    const cell = s.variable.indices ? yield* element(s.variable) : null;
                    const name = cell ? s.variable.name : scalar(s.variable);
                    if (!['=', '+=', '-=', '*='].includes(s.op)) unsupported(s.op);
                    const current = s.op === '=' ? undefined : cell ? cell.values[cell.index] : get(name);
                    const rhs = yield* expr(s.value);
                    const value = s.op === '=' ? rhs : binary(s.op[0], current, rhs);
                    if (cell) cell.values[cell.index] = convert(name, value);
                    else set(name, value);
                    break;
                }
                case 'raw-store': {
                    if (s.target.kind !== 'guest-peek' || s.op !== '=') unsupported('Non-guest store or compound memory assignment');
                    const p = yield* address(s.target);
                    const v = yield* expr(s.value);
                    if (s.target.type !== 128) guest.store(p, 0, s.target.type, integer(v));
                    else {
                        if (p < 0 || p + string(v).length >= 65536) fail('Guest string exceeds memory');
                        for (let i = 0; i < v.length; i++) guest.store(p, i, 1, v.charCodeAt(i));
                        guest.store(p, v.length, 1, 13);
                    }
                    break;
                }
                case 'for': {
                    const name = scalar(s.variable);
                    set(name, integer(yield* expr(s.start)));
                    const limit = integer(yield* expr(s.end)), step = integer(yield* expr(s.step));
                    if (!step) fail('STEP cannot be zero');
                    for (;;) {
                        yield* block(s.body);
                        yield point({line: s.nextLine});
                        const n = get(name) + step;
                        set(name, n);
                        if (step < 0 ? n < limit : n > limit) break;
                    }
                    break;
                }
                case 'while':
                    while (integer(yield* expr(s.condition))) {
                        yield* block(s.body);
                        yield point(s.t);
                    }
                    break;
                case 'repeat':
                    do {
                        yield* block(s.body);
                        yield point({line: s.untilLine});
                    } while (!integer(yield* expr(s.condition)));
                    break;
                case 'inline-if-guard':
                    if (!integer(yield* expr(s.condition))) return false;
                    break;
                case 'if':
                    if (s.physicalEmptyThen || s.sharedEndif) unsupported('Non-standard block IF');
                    yield* block(integer(yield* expr(s.condition)) ? s.yes : s.no);
                    break;
                case 'guest-asm': yield* assemble(s); break;
                case 'guest-call': yield* call(s); break;
                case 'print': yield* print(s.items); break;
                case 'input': yield* read(s); break;
                case 'procedure': yield* procedure(s); break;
                default: unsupported(s.t.value || s.kind);
            }
        }
        return true;
    }
    function* run() {
        try { yield* block(main); }
        catch (error) {
            if (error === end) return;
            if (error.line === undefined) Object.assign(error, location);
            error.code ??= 'asm-interpreter';
            throw error;
        }
    }
    return {
        events: run(),
        snapshot: () => ({
            variables: Object.fromEntries(variables),
            arrays: Object.fromEntries(Array.from(arrays, ([name, {bounds, values}]) =>
                [name, {bounds: bounds.slice(), values: values.slice()}])),
            memory: guest.copyMemory(), text
        })
    };
}
