// SPDX-License-Identifier: BSD-3-Clause
import {assemblyContext, instructionHelp, scanAssembly}
    from '../../../../../packages/crisp-basic/src/assembler/editor.mjs';

// Cache only against the session's immutable snapshot. Duplicated labels in
// an unfinished program have no single destination, even on the same line.
const cache = new WeakMap();
const range = token => ({from: token.start, to: token.start + token.text.length});
const analyze = context => {
    if (context.source.length > 65536) return null;
    if (cache.has(context)) return cache.get(context);
    const scan = scanAssembly(context.source);
    const symbols = new Map();
    for (const row of scan.rows) {
        for (const token of row.tokens) {
            if (token.kind !== 'label' || token.text.endsWith('$')) continue;
            const name = token.text.slice(1);
            symbols.set(name, symbols.has(name) ? null : {name, kind: '6502', ...range(token)});
        }
    }
    const analysis = {scan, symbols};
    cache.set(context, analysis);
    return analysis;
};

const tokenAt = (scan, position) => {
    const row = scan.rows.find(record => position <= record.offset + record.record.length);
    return row?.tokens.find(token => token.start <= position && position <= token.start + token.text.length &&
        ['name', 'label', 'opcode'].includes(token.kind));
};

const labelFor = (analysis, token) => {
    if (!token || token.kind === 'opcode') return null;
    const name = token.kind === 'label' ? token.text.slice(1) : token.text;
    return analysis.symbols.get(name) || null;
};

const forms = name => instructionHelp(name).map(({syntax, opcode, cycles}) =>
    `${name} ${syntax}  ·  &${opcode.toString(16).toUpperCase().padStart(2, '0')}  ·  ${cycles} cycles`).join('\n');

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
        if (token?.kind === 'label') return null;
        // A whole or partial mnemonic may itself have timing help. Classify
        // the entry by its left edge, before any letters have been typed.
        const operand = assemblyContext(scan, result.start)?.opcode;
        const options = operand ?
            result.items.filter(name => symbols.get(name)).map(label =>
                ({label, type: 'variable', detail: `.${label} · ${scan.labels.get(label)}`})) :
            result.items.map(label => ({label, type: 'keyword', detail: '6502', info: forms(label)}));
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
            const text = forms(name);
            return text ? {...range(token), signature: `NMOS 6502 · ${name}`, text} : null;
        }
        const label = labelFor(analysis, token);
        return label ? {...range(token), signature: `.${label.name}`,
            text: `6502 · L${analysis.scan.labels.get(label.name)}`} : null;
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
