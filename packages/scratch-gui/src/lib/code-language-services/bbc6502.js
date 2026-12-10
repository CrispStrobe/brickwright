// SPDX-License-Identifier: BSD-3-Clause
import {basic6502Cpu} from '../basic-6502-profiles.js';
import {assemblyContext, instructionHelp, scanAssembly}
    from '../../../../../packages/crisp-basic/src/assembler/editor.mjs';

// Cache only against the session's immutable snapshot. Duplicated labels in
// an unfinished program have no single destination, even on the same line.
const cache = new WeakMap();
const range = token => ({from: token.start, to: token.start + token.text.length});
const analyze = context => {
    if (context.source.length > 65536) return null;
    if (cache.has(context)) return cache.get(context);
    const cpu = basic6502Cpu(context.profile);
    if (!cpu) return null;
    const scan = scanAssembly(context.source, cpu);
    const symbols = new Map();
    const kind = cpu.assembler === 'z80' ? 'Z80' : '6502';
    for (const row of scan.rows) {
        for (const token of row.tokens) {
            if (token.kind !== 'label' || token.text.endsWith('$')) continue;
            const name = token.text.slice(1);
            symbols.set(name, symbols.has(name) ? null : {name, kind, ...range(token)});
        }
    }
    const analysis = {scan, symbols, cpu};
    cache.set(context, analysis);
    return analysis;
};

const tokenAt = (scan, position) => {
    const row = scan.rows.find(record => position <= record.offset + record.record.length);
    return row?.tokens.find(token => token.start <= position && position <= token.start + token.text.length &&
        ['name', 'label', 'opcode', 'register'].includes(token.kind));
};

const labelFor = (analysis, token) => {
    if (!token || token.kind === 'opcode' || token.kind === 'register') return null;
    const name = token.kind === 'label' ? token.text.slice(1) : token.text;
    return analysis.symbols.get(name) || null;
};

// The Z80 has over a hundred LD encodings. Pass just the current statement
// to the same parser as the worker, even in a line with labels and colons.
const instructionAt = (context, scan, token) => {
    const row = scan.rows.find(record => token.start <= record.offset + record.record.length);
    const stop = row.tokens.find(item => item.start > token.start &&
        (item.text === ':' || item.kind === 'bracket' || item.kind === 'comment'));
    return context.source.slice(token.start, stop?.start ?? row.offset + row.record.length).trimEnd();
};

const forms = (name, cpu, instruction) =>
    instructionHelp(name, {...cpu, instruction}).map(({syntax, opcode, encoding, cycles, guest}) => {
        const code = encoding ?? `&${opcode.toString(16).toUpperCase().padStart(2, '0')}`;
        const mnemonic = syntax === 'implied' ? name : `${name} ${syntax}`;
        return `${mnemonic}  ·  ${code}  ·  ${cycles} ${encoding ? 'T' : 'cycles'}` +
            (guest === false || name === 'BRK' ? '  ·  Cannot run in this guest' : '');
    }).join('\n');

export default Object.freeze({
    id: 'bbc6502',
    capabilities: Object.freeze(['completion', 'hover', 'outline', 'definition']),

    completion (context, {position, explicit}) {
        const analysis = analyze(context);
        if (!analysis) return null;
        const {scan, symbols} = analysis;
        const result = assemblyContext(scan, position);
        if (!result || (!explicit && result.start === position)) return null;
        const token = tokenAt(scan, position);
        if (token?.kind === 'label' || token?.kind === 'register') return null;
        // A whole or partial mnemonic may itself have timing help. Classify
        // the entry by its left edge, before any letters have been typed.
        const operand = assemblyContext(scan, result.start)?.opcode;
        const options = operand ?
            result.items.filter(name => symbols.get(name)).map(label =>
                ({label, type: 'variable', detail: `.${label} · ${scan.labels.get(label)}`})) :
            result.items.map(label => ({label, type: 'keyword', detail: analysis.cpu.label, info: forms(label, analysis.cpu)}));
        // Explicit completion at the first character replaces the whole
        // identifier, just like completion partway through the same word.
        const to = token?.start === position ? range(token).to : result.end;
        return options.length ? {from: result.start, to, options} : null;
    },

    hover (context, {position}) {
        const analysis = analyze(context);
        if (!analysis) return null;
        const token = tokenAt(analysis.scan, position);
        if (token?.kind === 'opcode') {
            const name = token.text.toUpperCase();
            const instruction = analysis.cpu.assembler === 'z80' ? instructionAt(context, analysis.scan, token) : undefined;
            const text = forms(name, analysis.cpu, instruction);
            return text ? {...range(token), signature: `${analysis.cpu.label} · ${name}`, text} : null;
        }
        const label = labelFor(analysis, token);
        return label ? {...range(token), signature: `.${label.name}`,
            text: `${analysis.cpu.label} · L${analysis.scan.labels.get(label.name)}`} : null;
    },

    outline (context) {
        const analysis = analyze(context);
        return analysis ? [...analysis.symbols.values()].filter(Boolean) : [];
    },

    definition (context, {position}) {
        const analysis = analyze(context);
        return analysis ? labelFor(analysis, tokenAt(analysis.scan, position)) : null;
    }
});
