// SPDX-License-Identifier: BSD-3-Clause
import {parse6502Instruction, parseW65C02Instruction} from '../assembler/bw-board/m6502-asm.js';
import {parseZ80Instruction, isZ80Reserved} from '../assembler/bw-board/z80-asm.js';
import {instructionId, z80InstructionId, data} from '../assembler/format.mjs';

// Preserve the compiler's own tokenization of BASIC expressions. Each
// assembler statement is a distinct, executable source position, even
// when several statements share the same numbered BASIC record.
export function prepareAssembly(prepared, tokenize, CompileError, assembler) {
    const cmos = assembler === 'w65c02';
    const z80 = assembler === 'z80';
    const parse = z80 ? parseZ80Instruction : cmos ? parseW65C02Instruction : parse6502Instruction;
    let open = null;
    const labels = new Set();
    for (const record of prepared.lines) {
        const {text, line, basicLine} = record;
        if (!open && !text.includes('[') && !text.includes(']')) continue;
        const tokens = [];
        const at = start => ({line, basicLine, column: start + 1});
        const fail = (message, start, code = 'unsupported-assembler') => {
            throw new CompileError(message, at(start), prepared.filename, code);
        };
        const lex = (fragment, start) => tokenize({filename: prepared.filename,
            lines: [{line, basicLine, text: ' '.repeat(start) + fragment}]}).slice(0, -2);
        const item = (action, start, fields = {}) => {
            if (tokens.length && tokens.at(-1).value !== ':')
                tokens.push({...at(start), kind: 'operator', value: ':'});
            tokens.push({...at(start), kind: 'guest-asm', value: '<assembly>', action, ...fields});
        };
        const segment = (start, end) => {
            let fragment = text.slice(start, end).trim();
            if (!fragment) return;
            start = text.indexOf(fragment, start);
            if (!open) {
                if (tokens.length && tokens.at(-1).value !== ':')
                    tokens.push({...at(start), kind: 'operator', value: ':'});
                tokens.push(...lex(fragment, start));
                return;
            }
            if (fragment.startsWith('.')) {
                const label = /^\.([A-Za-z_][A-Za-z0-9_]*%?)(?=\s|$)/.exec(fragment)?.[1];
                if (!label || labels.has(label)) fail('Missing or duplicate assembler label', start, 'asm-label');
                if (z80 && isZ80Reserved(label)) fail('Z80 register or condition used as a label', start, 'asm-label');
                const name = lex(label, start + 1);
                if (name.length !== 1 || name[0].kind !== 'name' || /^(FN|PROC)/.test(label))
                    fail('Expected a numeric BASIC variable for the label', start, 'asm-label');
                labels.add(label);
                item('label', start, {label});
                fragment = fragment.slice(label.length + 1).trimStart();
                if (!fragment) return;
                start = text.indexOf(fragment, start + label.length + 1);
            }
            const directive = /^(OPT|EQUB|EQUW|EQUD|EQUS)\b/i.exec(fragment)?.[1].toUpperCase();
            let expression, id, targetExpression, prefix;
            if (directive) {
                expression = fragment.slice(directive.length).trim();
                if (!expression) fail('Missing ' + directive + ' expression', start, 'asm-operand');
                id = data[directive];
            } else {
                let form;
                try { form = parse(fragment, at(start)); }
                catch (error) { fail(error.message, start, error.code); }
                if (z80) {
                    // Literal registers and conditions belong to the CPU codec.
                    // Evaluate only its fields as BASIC, including both operands
                    // of LD (IX+d),n and BIT bit,(IY+d).
                    item('emit', start, {z80: form});
                    // The first operand can itself contain commas. Split
                    // at its outer edge before locating an implicit (IX) zero
                    // or a displacement with spaces after the minus sign.
                    let comma = -1;
                    if (form.expressions.length === 2) {
                        let depth = 0, quoted = false;
                        for (let i = form.mnemonic.length; i < fragment.length; ++i) {
                            const ch = fragment[i];
                            if (ch === '"') quoted = !quoted;
                            if (quoted) continue;
                            if (ch === '(') depth++;
                            if (ch === ')') depth--;
                            if (ch === ',' && !depth) { comma = i; break; }
                        }
                    }
                    for (const [i, expression] of form.expressions.entries()) {
                        if (i) tokens.push({...at(start + comma), kind: 'operator', value: ','});
                        const from = i ? comma + 1 : form.mnemonic.length;
                        const part = fragment.slice(from, !i && comma >= 0 ? comma : undefined);
                        const index = part.indexOf(expression);
                        const column = start + from + (index >= 0 ? index :
                            expression === '0' ? part.indexOf('(') + 1 : part.indexOf('-'));
                        const fields = lex(expression, column);
                        if (!fields.length) fail('Expected a BASIC expression', column, 'asm-operand');
                        tokens.push(...fields);
                    }
                    return;
                }
                expression = form.expression;
                prefix = form.mnemonic.length;
                id = instructionId(form, cmos);
                targetExpression = form.targetExpression;
            }
            item(directive === 'OPT' ? 'opt' : 'emit', start, {id, operand: !!expression,
                ...(cmos && {cmos, bitBranch: !!targetExpression})});
            if (expression) {
                const column = start + fragment.indexOf(expression, directive?.length ?? prefix);
                const operand = lex(expression, column);
                if (!operand.length || operand.some(t => t.kind === 'operator' && t.value === ':'))
                    fail('Expected a BASIC expression', column, 'asm-operand');
                tokens.push(...operand);
                if (targetExpression) {
                    const targetStart = start + fragment.lastIndexOf(targetExpression);
                    const comma = text.lastIndexOf(',', targetStart - 1);
                    tokens.push({...at(comma), kind: 'operator', value: ','}, ...lex(targetExpression, targetStart));
                }
            }
        };
        let start = 0, quoted = false, mixed = !!open;
        for (let i = 0; i < text.length; ++i) {
            const ch = text[i];
            if (ch === '"') quoted = !quoted;
            if (quoted) continue;
            if (!open && text.startsWith('REM', i) && !text.slice(start, i).trim()) break;
            if (open && ch === ';') { segment(start, i); start = text.length; break; }
            if (ch === ':') {
                segment(start, i);
                start = i + 1;
            } else if (ch === '[') {
                if (open) fail('Nested assembly block', i);
                if (text.slice(start, i).trim()) fail('Start an assembly block at a statement boundary', i);
                mixed = true;
                open = at(i);
                item('open', i);
                start = i + 1;
            } else if (ch === ']') {
                if (!open) fail('Unexpected ]', i);
                segment(start, i);
                open = null;
                item('close', i);
                start = i + 1;
                if (!/^\s*(?::|$)/.test(text.slice(start))) fail('Expected : after ]', start);
            }
        }
        if (mixed) {
            segment(start, text.length);
            record.assemblyTokens = tokens;
        }
    }
    if (open) throw new CompileError('Missing ]', open, prepared.filename, 'asm-block');
    prepared.assemblyLabels = labels;
    prepared.assembler = assembler;
}

export function parseAssemblyItem(parser) {
    const t = parser.tokens[parser.i++];
    if (t.z80) {
        const operands = t.z80.expressions.map((_, i) => {
            if (i && !parser.take(',')) parser.error('Expected another Z80 operand', parser.token, 'asm-operand');
            return parser.expression();
        });
        if (!parser.endStatement()) parser.error('Unexpected Z80 operand', parser.token, 'asm-operand');
        return {kind: 'guest-asm', operands, t};
    }
    const value = t.operand ? parser.expression() : null;
    let branchTarget;
    if (t.bitBranch) {
        if (!parser.take(',')) parser.error('Expected bit branch destination', parser.token, 'asm-operand');
        branchTarget = parser.expression();
    }
    if (!parser.endStatement()) parser.error('Unexpected assembler operand', parser.token, 'asm-operand');
    return {kind: 'guest-asm', value, t, ...(t.bitBranch && {branchTarget})};
}

// Only guest forms enter these helpers. Raw host memory stays on the
// existing compiler path, including all of its target checks.
export function parseGuestMemory(parser, base = null) {
    const t = parser.tokens[parser.i++];
    const type = {'?': 1, '!': 4, '$': 128}[t.value];
    if (!type) parser.error('Expected a guest byte, word or string', t, 'asm-memory');
    const address = parser.primary();
    return {kind: 'guest-peek', type, base, address, t};
}

// BBC Micro CALL takes writable variables. A whole array is the portable
// profile's shorthand for passing the address of its first cell.
export function parseGuestCall(parser, t) {
    const target = parser.expression(), parameters = [];
    const fail = (message, at = parser.token) => parser.error(message, at, 'asm-parameters');
    const cpu = parser.prepared.assembler === 'z80' ? 'Z80' : '6502';
    while (parser.take(',')) {
        if (parameters.length === 85) fail(cpu + ' CALL parameter block exceeds one page');
        let v;
        if (parser.is('?') || parser.is('!') || parser.is('$')) v = parseGuestMemory(parser);
        else {
            if (parser.token.kind !== 'name' || /^(PROC|FN)/.test(parser.token.value))
                fail('Expected a writable ' + cpu + ' CALL parameter');
            v = parser.variable(false, true);
            if (v.kind !== 'variable' || /(?:%%|#)$/.test(v.name))
                fail('Unsupported ' + cpu + ' CALL variable type', v.t);
            if (parser.is('?') || parser.is('!')) {
                if (v.indices?.length === 0) fail('Expected a scalar base address', v.t);
                v = parseGuestMemory(parser, v);
            } else if (v.indices !== null) parser.hasGuestArrayArguments = true;
        }
        if (!parser.is(',') && !parser.endStatement()) fail('Expected a writable ' + cpu + ' CALL parameter');
        parameters.push(v);
    }
    return {kind: 'guest-call', target, parameters, t};
}

export function guestCall(gen, node, target = gen.expression(node.target)) {
    const reg = name => 'cb_as_int32(cb_get(&' + gen.name({name, indices: null}) + '))';
    // Shift only unsigned byte-sized values, including for negative BASIC inputs.
    const registers = gen.prepared.assembler === 'z80' ?
        ['AF', 'BC', 'DE', 'HL'].map(([hi, lo]) =>
            '((' + reg(hi + '%') + ' & 255) << 8) | (' + reg(lo + '%') + ' & 255)') :
        ['A%', 'X%', 'Y%', 'C%'].map(reg);
    return 'cb_guest_call(cb_guest_int(' + target + '), ' + registers.join(', ') + ', ' + node.t.line + ')';
}

export function guestInvocation(gen, node) {
    const target = gen.expression(node.target), count = node.parameters.length;
    if (!count) {
        gen.emit('cb_guest_store(0x600, 0, 1, 0);');
        gen.emit('(void)' + guestCall(gen, node, target) + ';');
        return;
    }
    // Resolve every subscript and guest address once, in source order. Retain
    // array storage while later parameters can still run BASIC functions.
    const args = gen.fresh('guest_args'), owners = [];
    gen.emit(`cb_guest_arg ${args}[${count}] = {0};`);
    node.parameters.forEach((v, i) => {
        const slot = `${args}[${i}]`;
        if (v.kind === 'guest-peek') {
            const address = guestAddress(gen, v);
            gen.emit(`${slot}.address = cb_guest_address(${address});`);
            gen.emit(`${slot}.type = ${v.type === 1 ? 0 : v.type};`);
        } else if (v.indices === null) {
            gen.emit(`${slot}.items = ${gen.pointer(v)};`);
            gen.emit(`${slot}.count = 1;`);
        } else {
            const info = {};
            if (v.indices.length) {
                const p = gen.pointer(v, {owners, arrayOut: info, readArray: true});
                gen.emit(`${slot}.index = (size_t)(${p} - ${info.array}.items);`);
            } else {
                info.array = gen.fresh('array');
                gen.emit(`cb_array ${info.array} = cb_array_snapshot(&${gen.name(v)});`);
                gen.emit(`${info.array} = cb_copy_array(&${info.array});`);
                if (gen.prepared.assembler === 'z80') gen.emit(`${slot}.whole = &${info.array};`);
                owners.push(info.array);
            }
            gen.emit(`${slot}.items = ${info.array}.items;`);
            gen.emit(`${slot}.count = ${info.array}.count;`);
        }
    });
    gen.emit(`cb_guest_prepare(${args}, ${count});`);
    gen.emit('(void)' + guestCall(gen, node, target) + ';');
    gen.emit(`cb_guest_finish(${args}, ${count});`);
    for (const owner of owners) gen.emit(`cb_free_array(&${owner});`);
}

function guestAddress(gen, target) {
    const base = target.base && gen.expression(target.base);
    const operand = gen.expression(target.address);
    const number = v => 'cb_guest_int(' + v + ')';
    return base ? number(base) + ', ' + number(operand) : number(operand) + ', 0';
}
export function guestRead(gen, e) {
    if (e.type === 128) return gen.temp('cb_guest_read_string(cb_guest_int(' + gen.expression(e.address) + '))');
    return gen.temp('cb_integer_value(cb_guest_load(' + guestAddress(gen, e) + ', ' + e.type + '))');
}
export function guestStore(gen, s) {
    if (s.op !== '=') gen.error('Guest memory stores require =', s.t, 'asm-memory');
    if (s.target.type === 128) {
        const address = gen.expression(s.target.address);
        gen.emit('cb_guest_write_string(cb_guest_int(' + address + '), ' + gen.expression(s.value) + ');');
    } else {
        const address = guestAddress(gen, s.target);
        gen.emit('cb_guest_store(' + address + ', ' + s.target.type + ', cb_guest_int(' + gen.expression(s.value) + '));');
    }
}
export function guestStatement(gen, {t, value, branchTarget, operands}) {
    const pc = '&' + gen.name({name: 'P%', indices: null});
    switch (t.action) {
        case 'open': break;
        case 'close': gen.emit('cb_guest_opt = 3;'); break;
        case 'opt': gen.emit('cb_guest_option(' + gen.expression(value) + ');'); break;
        case 'label': {
            // Compare the first checked definition to the last layout pass
            // at this site. A subsequent independent OPT 2 block can relocate.
            const phase = gen.fresh('phase');
            gen.emit('static int32_t ' + phase + ' = -1;');
            gen.emit('cb_guest_label(&' + gen.name({name: t.label, indices: null}) + ', ' + pc + ', &' + phase + ');');
            break;
        }
        case 'emit': {
            const offset = '&' + gen.name({name: 'O%', indices: null});
            gen.assemblyOperand = true;
            if (t.z80) {
                // Resolve both fields once in source order. A forward label
                // in one field must never mask an invalid value in the other.
                const fields = operands.map(expression => {
                    gen.emit('cb_guest_deferred = 0;');
                    const n = gen.expression(expression), field = gen.fresh('z80_field');
                    gen.emit('int32_t ' + field + ' = cb_guest_int(' + n + ');');
                    gen.emit('if (cb_guest_deferred) ' + field + ' = 0;');
                    return field;
                });
                gen.assemblyOperand = false;
                const args = [pc, offset, z80InstructionId(t.z80), 'cb_integer_value(' + (fields[0] ?? '0') + ')',
                    t.line, t.basicLine, t.column, fields[1] ?? '0'];
                gen.emit('cb_guest_bytecode(' + args.join(', ') + ');');
                break;
            }
            gen.emit('cb_guest_deferred = 0;');
            const operand = value ? gen.expression(value) : 'cb_integer_value(0)';
            const args = [pc, offset, t.id, operand, t.line, t.basicLine, t.column];
            if (branchTarget) {
                // A forward destination must not suppress range checking on
                // the zero-page byte. Only the first expression can defer it.
                const saved = gen.fresh('deferred');
                gen.emit('int32_t ' + saved + ' = cb_guest_deferred;');
                const target = gen.expression(branchTarget);
                gen.emit('cb_guest_deferred = ' + saved + ';');
                args.push('cb_guest_int(' + target + ')');
            } else if (t.cmos || gen.prepared.assembler === 'z80') args.push('0');
            gen.assemblyOperand = false;
            gen.emit('cb_guest_bytecode(' + args.join(', ') + ');');
            break;
        }
    }
}
