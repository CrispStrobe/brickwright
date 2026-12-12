// SPDX-License-Identifier: BSD-3-Clause
// A separate, opt-in interpreter for the compiler's mixed BASIC/assembly AST.
// Execution only touches a fresh guest, BASIC bindings and bounded text buffers.
import {parseCompilerSource} from '../compiler/index.mjs';
import {createGuest6502, createGuestRuntime} from './guest.mjs';
import {assemblyMachine} from './electron-vdu.mjs';
import {createBBCMos} from './mos.mjs';
import {createZ80Call} from './bw-board/z80-guest.js';
import {encodeZ80, Z80_FORMS} from './bw-board/z80-asm.js';
import {data, instructionId} from './format.mjs';
import {GRAPHICS_OPERATIONS as ops} from '../graphics-protocol.mjs';
import {observeElectron} from './electron-monitor.mjs';
import {prepareCall, CALL_TABLE} from './arguments.mjs';

export const ASSEMBLY_LIMITS = Object.freeze({
    source: 65536, input: 65536, output: 65536, arrayCells: 8192, electronArrayCells: 16384,
    defaultInstructions: 100000, defaultStatements: 100000,
    maxInstructions: 1000000, maxStatements: 1000000
});

function fail(message, code = 'asm-interpreter') {
    throw Object.assign(new Error(message), {code});
}
function unsupported(name) {
    fail(name + ' is outside the assembly source interpreter subset', 'asm-unsupported');
}
function number(value) {
    if (!Number.isFinite(value)) fail('Expected a finite number');
    return value || 0;
}
function integer(value) {
    const n = Math.trunc(number(value));
    if (n < -2147483648 || n > 2147483647)
        fail('Expected a signed 32-bit integer');
    return n || 0;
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
    if (!['variable', 'array-ref'].includes(v.kind) || /(?:%%|#)$|^@/.test(v.name))
        unsupported('Array or CALL parameter type');
    return v.name.endsWith('$') ? 129 : v.name.endsWith('&') ? 0 : v.name.endsWith('%') ? 4 : 5;
}
function convert(name, value) {
    if (name.endsWith('$')) return string(value);
    return name.endsWith('&') ? integer(value) & 255 : name.endsWith('%') ? integer(value) : number(value);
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
        case '+': return typeof a === 'string' ? string(a + b) : number(a + b);
    }
    number(a);
    number(b);
    switch (op) {
        case '-': return number(a - b);
        case '*': return number(a * b);
        case '/':
            if (!b) fail('Division by zero');
            return number(a / b);
        case '^': return number(a ** b);
    }
    a = integer(a);
    b = integer(b);
    if ((op === 'DIV' || op === 'MOD') && !b) fail('Division by zero');
    switch (op) {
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
const hex = (n, width = 0) => (integer(n) >>> 0).toString(16).toUpperCase().padStart(width, '0');
// Default @% uses nine significant figures. Match the compiled formatter's
// exponent thresholds and round exact halfway ten-digit integers to even.
function decimal(n) {
    if (Number.isInteger(n) && Math.abs(n) < 1e9) return String(n);
    if (Math.abs(n) < 1e10 && Math.abs(n) % 20 === 5) n -= 5 * Math.sign(n);
    const [digits, exponent] = n.toExponential(8).split('e');
    const power = Number(exponent);
    if (power < -4 || power >= 9) return digits.replace(/\.?0+$/, '') + 'E' + power;
    return String(Number(digits + 'e' + exponent));
}
const maths = new Map([
    ['ABS', Math.abs], ['SGN', Math.sign], ['INT', Math.floor], ['SQR', Math.sqrt],
    ['SIN', Math.sin], ['COS', Math.cos], ['TAN', Math.tan], ['ASN', Math.asin],
    ['ACS', Math.acos], ['ATN', Math.atan], ['EXP', Math.exp], ['LN', Math.log],
    ['LOG', Math.log10], ['RAD', x => x * (Math.PI / 180)], ['DEG', x => x * (180 / Math.PI)]
]);
function builtin({name, hex: hexadecimal}, [a, b, c]) {
    if (maths.has(name)) return number(maths.get(name)(number(a)));
    switch (name) {
        case 'LEN': return string(a).length;
        case 'ASC': return string(a).length ? a.charCodeAt(0) : -1;
        case 'CHR$': return String.fromCharCode(integer(a) & 255);
        case 'STR$': return hexadecimal ? hex(a) : decimal(number(a));
        case 'VAL': {
            const match = /^ *[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:E[+-]?\d+)?/.exec(string(a));
            return match ? number(Number(match[0])) : 0;
        }
        case 'LEFT$': case 'RIGHT$': case 'MID$': {
            const s = string(a);
            if (name === 'MID$') {
                const start = Math.max(0, integer(b) - 1);
                const count = c === undefined ? -1 : integer(c);
                return s.slice(start, count < 0 ? undefined : start + count);
            }
            const count = b === undefined ? (name === 'LEFT$' ? s.length - 1 : 1) : integer(b);
            if (count < 0 || count >= s.length) return s;
            return name === 'LEFT$' ? s.slice(0, count) : s.slice(s.length - count);
        }
        case 'INSTR': {
            const s = string(a), needle = string(b);
            const start = c === undefined ? 0 : Math.max(0, integer(c) - 1);
            return needle ? s.indexOf(needle, start) + 1 : 0;
        }
        case 'STRING$': {
            const count = integer(a), s = string(b);
            if (count <= 0 || !s) return '';
            if (count * s.length > 255) fail('Expected a string of at most 255 bytes');
            return s.repeat(count);
        }
        default: unsupported(name);
    }
}

/** Suspend *before* each BASIC operation and *after* each retired instruction.
 * Consume events incrementally to pause, inspect, continue or discard a run.
 * The returned iterator owns all live state. Snapshots contain copies only.
 */
export function createAssemblyInterpreter(source, {
    assembler = 'nmos6502', machine, keys: heldKeys, input = '', live = false, starterVisits, starterData, onAssembly, maxInstructions = ASSEMBLY_LIMITS.defaultInstructions,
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
    if (starterData !== undefined && (!live || machine !== 'electron'))
        throw new TypeError('Starter data requires a live Electron');
    const electron = assemblyMachine(assembler, machine, heldKeys, starterData);
    if (typeof live !== 'boolean' || (live && !electron)) throw new TypeError('Live input requires Electron');
    const monitor = live && observeElectron(electron);
    const patches = new Map();
    const z80 = assembler === 'z80';
    const {main, prepared, parser} = parseCompilerSource(source, {assembler});
    const options = {trace: true, maxInstructions, onAssembly};
    let keys = input.replace(/\r\n?|\n/g, '\r');
    let cursor = 0;
    const mos = z80 ? undefined : createBBCMos({electron, output: write,
        pendingInput: live && (line => line ? keys.indexOf('\r', cursor) >= 0 || keys.indexOf('\x1b', cursor) >= 0 :
            cursor < keys.length), readKey: () =>
        cursor < keys.length ? keys.charCodeAt(cursor++) : undefined});
    const guest = z80 ? createGuestRuntime({...options, startCPU: createZ80Call,
        instruction: (form, pc, opt, values) => encodeZ80({...form, pc, values})}) :
        createGuest6502({...options, assembler, mos, machine: electron});
    const numbers = new Map(prepared.lines.map(row => [row.line, row.basicLine]));
    const procedures = new Map(parser.definitions.map(def => [def.key ?? def.name, def]));
    const variables = new Map(), phases = new Map(), arrays = new Map();
    if (starterVisits !== undefined) {
        if (!live || !Number.isInteger(starterVisits) || starterVisits < 0 || starterVisits >= 2 ** 17)
            throw new TypeError('Invalid live Starter visit mask');
        variables.set('Z%', 0x454c53);
        variables.set('S%', starterVisits);
    }
    let arrayCells = 0;
    let text = '', column = 0, opt = 3, deferred = false, depth = 0;
    let location = {line: 1, basicLine: 1, column: 1};
    const end = Symbol('END'), returned = Symbol('return');
    const frames = [], privateSites = new Map();
    const cellLimit = electron ? ASSEMBLY_LIMITS.electronArrayCells : ASSEMBLY_LIMITS.arrayCells;

    const statementBudget = maxStatements;
    function feed({input = '', elapsedCs = 0, keys: held} = {}) {
        if (typeof input !== 'string' || /[^\x00-\xff]/.test(input) ||
            keys.length - cursor + input.length > ASSEMBLY_LIMITS.input)
            throw new RangeError('Expected at most 64 KiB of queued Latin-1 input');
        if (!Number.isInteger(elapsedCs) || elapsedCs < 0 || elapsedCs > 32767)
            throw new RangeError('Expected 0 to 32767 elapsed centiseconds');
        if (held !== undefined) electron.setKeys(held);
        if (input) {
            keys = keys.slice(cursor) + input.replace(/\r\n?|\n/g, '\r');
            cursor = 0;
        }
        electron.advance(elapsedCs * 20000);
        maxStatements = statementBudget;
        guest.renew();
    }
    // Never execute edited BASIC on a suspended call stack. Accept only a
    // literal operand on an otherwise identical standalone immediate line.
    function patch(next) {
        if (typeof next !== 'string' || next.length > ASSEMBLY_LIMITS.source) fail('Invalid patch source');
        const previous = source.split('\n'), lines = next.split('\n'), changes = [];
        if (lines.length !== previous.length) fail('Keep the original lines when patching');
        const literal = /^(\s*(?:\d+\s*)?(?:\.\w+\s+)?([A-Z]{3})\s*#\s*)(&[0-9a-fA-F]+|[0-9]+)(\s*(?:;.*)?)$/;
        const byte = s => Number(s.replace('&', '0x'));
        for (let i = 0; i < lines.length; i++) {
            if (lines[i] === previous[i]) continue;
            const a = previous[i].match(literal), b = lines[i].match(literal);
            if (!a || !b || a[1] !== b[1] || a[4] !== b[4] || byte(b[3]) > 255)
                fail('Only change a #0 to #255 or #&00 to #&FF literal on its own instruction line (line ' + (i + 1) + ')');
            changes.push({line: i + 1, id: instructionId({mnemonic: a[2], mode: 'imm'}),
                before: byte(a[3]), value: byte(b[3])});
        }
        if (!changes.length) fail('No immediate operand has changed');
        guest.patchImmediates(changes);
        for (const change of changes) patches.set(change.line, change.value);
        source = next;
    }
    function point({line, basicLine = numbers.get(line), column = 1}) {
        location = {line, basicLine, column};
        if (--maxStatements < 0) fail('BASIC statement limit reached', 'asm-statement-limit');
        return {kind: 'basic', ...location};
    }
    function write(s) {
        if (!live && text.length + s.length > ASSEMBLY_LIMITS.output) fail('Output limit reached', 'asm-output-limit');
        text += s;
        if (text.length > ASSEMBLY_LIMITS.output) text = text.slice(-ASSEMBLY_LIMITS.output);
        mos?.observe(s);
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
            if (count > cellLimit) fail('Array cell limit reached');
        }
        const previous = arrays.get(v.name);
        if (previous) {
            if (previous.bounds.length !== bounds.length || bounds.some((b, i) => b !== previous.bounds[i]))
                fail('Bad DIM statement');
            return;
        }
        arrayCells += count;
        if (arrayCells > cellLimit) fail('Array cell limit reached');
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
        if (!v.indices.length && whole) return {values, bounds, index: 0};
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
        // A later subscript may invoke a function which changes a scalar.
        for (const [name, cell] of scalars) cell[0] = get(name);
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
            if (next.value.kind === 'input') yield {...next.value, ...location};
            else {
                if (live) monitor.retire(next.value);
                yield {kind: 'cpu', step: next.value};
            }
        }
    }
    function* address(e, operand) {
        const base = e.base ? integer(yield* expr(e.base, operand)) : 0;
        return base + integer(yield* expr(e.address, operand));
    }
    // Same 33-bit generator as compiler/runtime.mjs. The machine clock
    // supplies the default seed and the state belongs to one interpreter.
    let randomWord, randomBit;
    function random(argument) {
        const n = argument === undefined ? undefined : integer(argument);
        if (n < 0) {
            randomWord = n >>> 0;
            randomBit = Number(!(n & 0x80000));
            return n;
        }
        if (randomWord === undefined) {
            randomWord = mos.time() >>> 0;
            randomBit = Number(!randomWord);
        }
        if (n !== 0) {
            const mixed = ((randomWord >>> 1) | (randomBit << 31)) ^ (randomWord << 12);
            randomBit = randomWord & 1;
            randomWord = (mixed ^ (mixed >>> 20)) >>> 0;
        }
        if (n === 0 || n === 1) return (((randomWord << 16) | (randomWord >>> 16)) >>> 0) / 4294967296;
        return n === undefined ? randomWord | 0 : randomWord % n + 1;
    }
    function* expr(e, operand = false) {
        switch (e.kind) {
            case 'number': return number(Number(e.value));
            case 'string': return string(e.value);
            case 'constant':
                if (e.value === 'TRUE' || e.value === 'FALSE') return e.value === 'TRUE' ? -1 : 0;
                if (electron && e.value === 'TIME') return mos.time() | 0;
                if (e.value === 'PI') return Math.PI;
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
                const a = number(yield* expr(e.value, operand));
                if (e.op === 'NOT') return ~integer(a);
                if (e.op === '+') return a;
                if (e.op === '-') return number(-a);
                unsupported(e.op);
                break;
            }
            case 'binary':
                return binary(e.op, yield* expr(e.left, operand), yield* expr(e.right, operand));
            case 'builtin': {
                const args = [];
                for (const arg of e.args) args.push(yield* expr(arg, operand));
                if (electron && e.name === 'RND') return random(args[0]);
                return builtin(e, args);
            }
            case 'call': return yield* invoke(e, operand);
            case 'graphics-value': {
                if (!electron) unsupported(e.name);
                const args = [];
                for (const arg of e.args) args.push(integer(yield* expr(arg, operand)));
                if (live && (e.operation === ops.GET || e.operation === ops.INKEY))
                    for (const wait of mos.waitInput(args[0])) yield {...wait, ...location};
                const [n] = mos.graphics(e.operation, args);
                return e.name.endsWith('$') ? (n < 0 ? '' : String.fromCharCode(n)) : n;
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
        if (patches.has(t.line)) v = patches.get(t.line);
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
            else if (electron && item.kind === 'tab' && item.args.length === 2) {
                const x = integer(yield* expr(item.args[0])), y = integer(yield* expr(item.args[1]));
                vdu(31, x, y);
            } else if (['spaces', 'tab'].includes(item.kind) && item.args.length === 1) {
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
        if (s.variables.length !== 1) unsupported('Complex INPUT');
        for (const item of s.items) {
            if (item.kind === 'prompt') write(string(yield* expr(item.value)));
            else if (item.kind === 'newline') write('\r\n');
            else {
                const name = scalar(item.variable);
                if (s.lineMode && !name.endsWith('$')) unsupported('Numeric INPUT LINE');
                if (item.question) write('? ');
                let line = '';
                if (live) {
                    for (;;) {
                        if (cursor >= keys.length) { yield {kind: 'input', mode: 'line', ...location}; continue; }
                        const c = keys.charCodeAt(cursor++);
                        if (c === 13) break;
                        if (c === 127 || c === 8 || c === 21) {
                            const n = c === 21 ? line.length : Math.min(line.length, 1);
                            write('\x7f'.repeat(n));
                            line = line.slice(0, line.length - n);
                        } else if (c >= 32 && line.length < 255) {
                            line += String.fromCharCode(c);
                            write(String.fromCharCode(c));
                        }
                    }
                } else {
                    if (cursor >= keys.length) fail('End of input');
                    const end = keys.indexOf('\r', cursor);
                    line = keys.slice(cursor, end < 0 ? keys.length : end);
                    cursor += line.length + (end >= 0 ? 1 : 0);
                }
                if (line.length > 255) fail('Input line exceeds 255 bytes');
                if (!s.lineMode) {
                    line = line.replace(/^ +/, '');
                    const quoted = /^"((?:[^"]|"")*)/.exec(line);
                    line = quoted ? quoted[1].replaceAll('""', '"') : line.split(',', 1)[0];
                }
                if (/[%&]$/.test(name)) {
                    if (!/^\s*[+-]?\d+\s*$/.test(line)) fail('Expected decimal integer input');
                } else if (!name.endsWith('$') && !/^\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:E[+-]?\d+)?\s*$/.test(line))
                    fail('Expected real input');
                write('\r\n');
                set(name, name.endsWith('$') ? line : Number(line));
            }
        }
    }
    function* invoke(s, operand = false) {
        const def = procedures.get(s.key ?? s.name);
        const isFunction = s.kind === 'call';
        if (!def || def.params.length !== s.args.length)
            fail('Unknown ' + (isFunction ? 'function' : 'procedure') + ' or wrong arguments: ' + s.name);
        if (++depth > 32) fail('Procedure or function depth limit reached');
        const saved = new Map(), vectors = new Map(), values = [], caller = location;
        const names = new Set();
        // Bind only after every argument has been evaluated in the caller.
        for (const [i, param] of def.params.entries()) {
            const arg = s.args[i], key = param.name + (param.array ? '()' : '');
            if (param.returnParameter || names.has(key)) unsupported('RETURN or repeated parameters');
            names.add(key);
            if (param.array) {
                if (arg.kind !== 'array-ref' || cellType(param) !== cellType(arg)) fail('Expected matching array argument');
                values.push(array(arg));
            } else values.push(convert(scalar(param), yield* expr(arg, operand)));
        }
        def.params.forEach(({name, array}, i) => {
            const env = array ? arrays : variables;
            (array ? vectors : saved).set(name, env.get(name));
            env.set(name, values[i]);
        });
        const sites = [];
        frames.push({saved, sites});
        try {
            yield* block(def.body);
            if (isFunction) fail('Missing function result: ' + s.name);
        } catch (error) {
            if (error?.kind !== returned) throw error;
            if (isFunction !== (error.value !== undefined)) fail('Wrong return type for ' + s.name);
            location = caller;
            return error.value;
        } finally {
            // A PRIVATE scalar survives successive calls to the declaration,
            // while the caller's own binding is reinstated on return.
            for (const site of sites) {
                for (const name of site.values.keys()) site.values.set(name, get(name));
                site.active = false;
            }
            for (const [env, bindings] of [[variables, saved], [arrays, vectors]]) {
                for (const [name, old] of bindings) {
                    if (old === undefined) env.delete(name);
                    else env.set(name, old);
                }
            }
            frames.pop();
            depth--;
        }
        location = caller;
    }

    function vdu(...bytes) {
        write(String.fromCharCode(...bytes.map(b => b & 255)));
        column = mos.position().x;
    }
    function* display(s) {
        if (s.kind === 'vdu') {
            for (const item of s.items) {
                const n = integer(yield* expr(item.expr));
                if (item.kind === 'word') vdu(n, n >> 8);
                else if (item.kind === 'pad') vdu(n, 0, 0, 0, 0, 0, 0, 0, 0, 0);
                else vdu(n);
            }
            return;
        }
        const args = [];
        for (const arg of s.args ?? []) args.push(integer(yield* expr(arg)));
        switch (s.kind) {
            case 'vdu-mode': return vdu(22, integer(yield* expr(s.mode)));
            case 'vdu-bytes': return vdu(...s.bytes);
            case 'vdu-colour':
                if (args.length > 2) unsupported('RGB colours');
                return args.length === 1 ? vdu(17, args[0]) : vdu(19, ...args, 0, 0, 0);
            case 'vdu-gcol': return vdu(18, args.length === 1 ? 0 : args[0], args.at(-1));
            case 'vdu-ellipse': case 'vdu-circle': case 'vdu-rectangle': case 'vdu-line': {
                if (s.dx) unsupported('Moving a rectangle');
                const plot = (k, x, y) => vdu(25, k, x, x >> 8, y, y >> 8);
                const x = integer(yield* expr(s.x ?? s.x1)), y = integer(yield* expr(s.y ?? s.y1));
                if (s.kind === 'vdu-circle') {
                    const r = integer(yield* expr(s.r));
                    plot(4, x, y);
                    plot(s.fill ? 153 : 145, r, 0);
                } else if (s.kind === 'vdu-ellipse') {
                    const a = integer(yield* expr(s.a)), b = integer(yield* expr(s.b));
                    plot(4, x, y);
                    plot(0, a, 0);
                    plot(s.fill ? 201 : 193, 0, b);
                } else if (s.kind === 'vdu-line') {
                    const x2 = integer(yield* expr(s.x2)), y2 = integer(yield* expr(s.y2));
                    plot(4, x, y);
                    plot(5, x2, y2);
                } else {
                    const w = integer(yield* expr(s.w)), h = s.h ? integer(yield* expr(s.h)) : w;
                    plot(4, x, y);
                    if (s.mode === 'FILL') plot(97, w, h);
                    else { plot(9, w, 0); plot(9, 0, h); plot(9, -w, 0); plot(9, 0, -h); }
                }
                return;
            }
            case 'vdu-origin': case 'vdu-plot': {
                const k = s.k && integer(yield* expr(s.k));
                const x = integer(yield* expr(s.x)), y = integer(yield* expr(s.y));
                if (s.k) vdu(25, k, x, x >> 8, y, y >> 8);
                else vdu(29, x, x >> 8, y, y >> 8);
                return;
            }
            default: unsupported(s.kind);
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
            if (electron && s.kind.startsWith('vdu')) {
                yield* display(s);
                continue;
            }
            switch (s.kind) {
                case 'graphics-command': {
                    if (!electron) unsupported(s.t.value);
                    const args = [];
                    for (const arg of s.args) args.push(integer(yield* expr(arg)));
                    if (s.operation === ops.WAIT) {
                        const delay = Math.max(0, args[0]);
                        if (delay > 32767) fail('Expected WAIT up to 32767 centiseconds');
                        const until = electron.cycles + delay * 20000;
                        if (!live) electron.advance(delay * 20000);
                        while (electron.cycles < until) yield {kind: 'input', mode: 'wait',
                            remainingCs: Math.ceil((until - electron.cycles) / 20000), ...location};
                    } else {
                        if (live && s.operation === ops.SOUND && args[0] === 1) {
                            const delay = electron.music.waitForSlot(1);
                            if (Number.isFinite(delay) && delay > 0) {
                                const until = electron.cycles + Math.ceil(delay * 2000) + 1;
                                while (electron.cycles < until) yield {kind: 'input', mode: 'wait',
                                    remainingCs: Math.ceil((until - electron.cycles) / 20000), ...location};
                            }
                        }
                        mos.graphics(s.operation, args);
                    }
                    break;
                }
                case 'end': throw end;
                case 'return':
                    if (!frames.length) unsupported('Return outside a procedure or function');
                    throw {kind: returned, value: s.value ? yield* expr(s.value) : undefined};
                case 'private': {
                    if (!frames.length) unsupported('PRIVATE outside a procedure or function');
                    let site = privateSites.get(s);
                    if (site?.active) break;
                    if (!site) {
                        site = {values: new Map()};
                        for (const v of s.variables) {
                            const name = scalar(v);
                            site.values.set(name, name.endsWith('$') ? '' : 0);
                        }
                        privateSites.set(s, site);
                    }
                    const {saved, sites} = frames.at(-1);
                    for (const [name, value] of site.values) {
                        if (saved.has(name)) unsupported('PRIVATE shadowing a local binding');
                        saved.set(name, variables.get(name));
                        set(name, value);
                    }
                    site.active = true;
                    sites.push(site);
                    break;
                }
                case 'local':
                    if (!frames.length) unsupported('LOCAL outside a procedure or function');
                    for (const v of s.variables) {
                        const name = scalar(v), saved = frames.at(-1).saved;
                        if (!saved.has(name)) saved.set(name, variables.get(name));
                        set(name, name.endsWith('$') ? '' : 0);
                    }
                    break;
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
                case 'swap': {
                    const {left, right} = s;
                    if (cellType(left) !== cellType(right)) fail('Type mismatch in SWAP');
                    if (left.indices?.length === 0 && right.indices?.length === 0) {
                        const a = array(left), b = array(right);
                        arrays.set(left.name, b);
                        arrays.set(right.name, a);
                    } else {
                        const a = scalar(left), b = scalar(right), value = get(a);
                        set(a, get(b));
                        set(b, value);
                    }
                    break;
                }
                case 'assign': {
                    if (electron && s.variable.kind === 'time' && s.op === '=') {
                        mos.setTime(integer(yield* expr(s.value)));
                        break;
                    }
                    const cell = s.variable.indices ? yield* element(s.variable) : null;
                    const name = cell ? s.variable.name : scalar(s.variable);
                    if (!['=', '+=', '-=', '*=', '/='].includes(s.op)) unsupported(s.op);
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
                    set(name, number(yield* expr(s.start)));
                    const limit = number(yield* expr(s.end)), step = number(yield* expr(s.step));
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
                case 'case': {
                    const selector = yield* expr(s.value);
                    let body = s.otherwise;
                    for (const branch of s.branches) {
                        let hit = false;
                        for (const item of branch.values) {
                            // Evaluate the whole WHEN list, even after a match.
                            const value = yield* expr(item);
                            if (!hit && binary('=', selector, value)) hit = true;
                        }
                        if (hit) { body = branch.body; break; }
                    }
                    yield* block(body);
                    break;
                }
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
                case 'procedure': yield* invoke(s); break;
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
        ...(live && {feed, patch}),
        ...(electron && {setKeys: values => electron.setKeys(values)}),
        snapshot: () => ({
            variables: Object.fromEntries(variables),
            arrays: Object.fromEntries(Array.from(arrays, ([name, {bounds, values}]) =>
                [name, {bounds: bounds.slice(), values: values.slice()}])),
            ...(electron && {electron: live ? monitor.snapshot() : electron.snapshot()}),
            memory: guest.copyMemory(), text, ...(mos && {screen: mos.snapshot()})
        })
    };
}
