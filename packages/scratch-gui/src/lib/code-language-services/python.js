// SPDX-License-Identifier: BSD-3-Clause
import {pythonLanguage} from '@codemirror/lang-python';

// A bounded, single-document lexical service for the packaged Skulpt console.
// A binding location is its first lexical binding, not a claim about a runtime
// value. Imports expose only their local name. Class bodies, comprehensions,
// lambdas and redirected/dynamic scopes do not acquire guessed definitions.
const MAX_SOURCE_LENGTH = 256 * 1024;
const MAX_NODES = 65536;
const MAX_DEPTH = 160;
const MAX_BINDINGS = 4096;
const cache = new WeakMap();
const validIdentifier = /^(?:_|\p{ID_Start})(?:_|\p{ID_Continue})*$/u;
const opaqueExpressions = new Set(['LambdaExpression', 'ComprehensionExpression',
    'ArrayComprehensionExpression', 'DictionaryComprehensionExpression', 'SetComprehensionExpression']);
const api = (name, parameters, text, label) => ({name,
    parameters,
    text,
    label: label || `${name}(${parameters.join(', ')})`});
// Deliberately small: these built-ins are exercised against the locked Skulpt
// runtime. No host, MicroPython, imported-module or inferred object API leaks
// into this catalogue.
const builtins = [
    api('print', ['*objects', "sep=' '", "end='\\n'"],
        'Write objects to this run’s console output, with optional separator and ending.'),
    api('input', ["prompt=''"], 'Read a string from this run’s console input.'),
    api('len', ['object'], 'Return the number of items in a supported sequence or collection.'),
    api('range', ['start', 'stop', 'step=1'],
        'Generate an integer range. With one argument it is the stop value; ' +
        'with two or three use start, stop and step.',
        'range(stop) / range(start, stop, step=1)'),
    api('abs', ['number'], 'Return the absolute value of a number.'),
    api('round', ['number', 'ndigits=None'], 'Round a number, optionally to a given number of decimal places.'),
    api('sum', ['iterable', 'start=0'], 'Add iterable values to an optional starting value.'),
    api('min', ['*values'], 'Return the smallest value from one iterable or two or more arguments.'),
    api('max', ['*values'], 'Return the largest value from one iterable or two or more arguments.'),
    api('str', ["object=''"], 'Return a string representation of an object.'),
    api('int', ['value=0', 'base=10'], 'Convert a number or a string to an integer; base applies to string input.'),
    api('float', ['value=0'], 'Convert a supported number or string to a floating-point number.'),
    api('bool', ['object=False'], 'Return the truth value of an object.'),
    api('list', ['iterable=()'], 'Create a list from an optional iterable.'),
    api('tuple', ['iterable=()'], 'Create a tuple from an optional iterable.'),
    api('enumerate', ['iterable', 'start=0'], 'Yield pairs of counter and item, starting at the optional counter.'),
    api('sorted', ['iterable', 'key=None', 'reverse=False'], 'Return a new sorted list from an iterable. ' +
        'Use key and reverse as keyword arguments.', 'sorted(iterable, *, key=None, reverse=False)')
];
const sourceName = (source, node) => {
    if (!node || node.name !== 'VariableName') return null;
    const name = source.slice(node.from, node.to);
    return validIdentifier.test(name) ? name : null;
};
const children = node => node.children.filter(child => child.name !== 'Comment');
const hasError = node => node.error || node.children.some(hasError);

const readTree = source => {
    // The packaged grammar also accepts Python 2's `print` statement, even
    // for a Python 3 binding such as `print = custom`. Disable just that
    // lexical spelling in the parser input, preserving every UTF-16 offset.
    // Names, defaults and strings always come from the original source.
    const cursor = pythonLanguage.parser.parse(source.replace(/print/g, 'prInt')).cursor();
    const nodes = [];
    const read = parent => {
        const node = {name: cursor.name,
            from: cursor.from,
            to: cursor.to,
            error: cursor.type.isError,
            parent,
            depth: parent ? parent.depth + 1 : 0,
            children: []};
        if (nodes.length >= MAX_NODES || node.depth > MAX_DEPTH) throw new RangeError('Python parse limit');
        nodes.push(node);
        if (parent) parent.children.push(node);
        return node;
    };
    const root = read(null);
    let current = root;
    for (;;) {
        if (cursor.firstChild()) {
            current = read(current); continue;
        }
        while (!cursor.nextSibling()) {
            if (!cursor.parent()) return {root, nodes};
            current = current.parent;
        }
        current = read(current.parent);
    }
};
const splitParts = nodes => {
    const parts = [];
    let current = [];
    for (const node of nodes) {
        if (node.name === ',') {
            parts.push(current); current = [];
        } else current.push(node);
    }
    if (current.length) parts.push(current);
    return parts;
};
const parametersFor = (source, params) => {
    if (!params || hasError(params)) return null;
    const parts = splitParts(children(params).filter(node => !['(', ')'].includes(node.name)));
    const labels = [];
    for (const part of parts) {
        const name = part.find(node => node.name === 'VariableName');
        // Bare '*' and '/' are syntax separators, not arguments to highlight.
        if (part.length === 1 && ['*', '/'].includes(part[0].name)) continue;
        if (!name || !sourceName(source, name) ||
            !['VariableName', '*', '**'].includes(part[0].name)) return null;
        const label = source.slice(part[0].from, part.at(-1).to).trim();
        if (label.length > 120) return null;
        labels.push(label);
    }
    const display = source.slice(params.from + 1, params.to - 1).trim();
    return display.length <= 600 ? {parameters: labels, display} : null;
};
const indentation = text => {
    let columns = 0;
    for (const char of text) {
        if (char === ' ') columns++;
        else if (char === '\t') columns += 8 - (columns % 8);
        else break;
    }
    return columns;
};

const indexSource = source => {
    const {root, nodes} = readTree(source);
    const scopes = [];
    const symbols = [];
    const declarations = new Map();
    const ignored = new Set();
    let count = 0;
    const scopeFor = (node, parent, {opaque = false, definition = null, closed = false} = {}) => {
        const line = definition ? source.slice(source.lastIndexOf('\n', definition.from - 1) + 1,
            definition.from) : '';
        const scope = {from: node.from,
            to: node.to,
            parent,
            bindings: new Map(),
            depth: parent ? parent.depth + 1 : 0,
            opaque,
            closed,
            body: Boolean(definition),
            indent: indentation(line)};
        scopes.push(scope);
        return scope;
    };
    const rootScope = scopeFor(root, null);
    const add = (node, scope, kind, {parameters = null, signature = null, hidden = false, blocked = false} = {}) => {
        const name = sourceName(source, node);
        if (!name) return;
        if (++count > MAX_BINDINGS) throw new RangeError('Python binding limit');
        let symbol = scope.bindings.get(name);
        if (symbol) {
            // Reassignment is normal Python. Keep one lexical binding, while
            // withholding a stale callable signature after another write.
            symbol.parameters = null;
            symbol.signature = null;
            symbol.blocked = symbol.blocked || blocked;
            declarations.set(node, symbol);
            return;
        }
        symbol = {name, from: node.from, to: node.to, kind, parameters, signature, hidden, blocked, scope};
        scope.bindings.set(name, symbol);
        symbols.push(symbol);
        declarations.set(node, symbol);
    };
    const target = (node, scope, options = {}) => {
        if (node.name === 'VariableName') add(node, scope, 'variable', options);
        else if (['TupleExpression', 'ArrayExpression', 'ParenthesizedExpression'].includes(node.name)) {
            for (const child of children(node)) target(child, scope, options);
        }
        // Member/subscript targets read their receiver; they do not bind it.
    };
    const ignoreTree = node => {
        ignored.add(node); node.children.forEach(ignoreTree);
    };
    const importNames = (node, scope) => {
        ignoreTree(node);
        const parts = children(node).flatMap(child => (child.name === 'importList' ? children(child) : [child]));
        const start = parts.findLastIndex(child => child.name === 'import');
        if (start < 0 || parts.some(child => child.name === '*') || hasError(node)) {
            scope.opaque = true; return;
        }
        for (const group of splitParts(parts.slice(start + 1).filter(child => !['(', ')'].includes(child.name)))) {
            const alias = group.findIndex(child => child.name === 'as');
            const name = alias >= 0 ? group[alias + 1] : group.find(child => child.name === 'VariableName');
            if (name) add(name, scope, 'namespace');
        }
    };
    const walk = (node, scope) => {
        node.scope = scope;
        const parts = children(node);
        if (node.name === 'TypeDefinition' || node.name === 'MatchStatement' || node.name === 'TypeParamList' ||
            (node.name === 'AssignOp' && source.slice(node.from, node.to) === ':=')) {
            throw new RangeError('Unsupported Python binding syntax');
        }
        if (node.name === 'CallExpression' && parts[0]?.name === 'VariableName' &&
            ['exec', 'eval', 'globals', 'locals'].includes(sourceName(source, parts[0]))) {
            throw new RangeError('Dynamic Python scope');
        }
        if (node.name === 'ScopeStatement') {
            scope.opaque = true;
            return;
        }
        if (node.name === 'ImportStatement') {
            importNames(node, scope);
            return;
        }
        if (node.name === 'FunctionDefinition') {
            const name = parts.find(child => child.name === 'VariableName');
            const params = parts.find(child => child.name === 'ParamList');
            const body = parts.find(child => child.name === 'Body');
            const info = node.parent?.name === 'DecoratedStatement' ? null : parametersFor(source, params);
            if (name) {
                add(name, scope, 'function', {parameters: info?.parameters || null,
                    signature: info ? `${sourceName(source, name)}(${info.display})` : null});
            }
            if (body) {
                const inner = scopeFor(body, scope, {definition: node, opaque: !params || hasError(params)});
                for (const group of splitParts(children(params || {children: []})
                    .filter(child => !['(', ')'].includes(child.name)))) {
                    const param = ['*', '**'].includes(group[0]?.name) ? group[1] : group[0];
                    if (param?.name === 'VariableName') add(param, inner, 'parameter', {hidden: true});
                }
                // Defaults/annotations run in the enclosing environment.
                for (const child of parts) if (child !== body) walk(child, scope);
                walk(body, inner);
            }
            return;
        }
        if (node.name === 'ClassDefinition') {
            const name = parts.find(child => child.name === 'VariableName');
            if (name) add(name, scope, 'class');
            scopeFor(node, scope, {opaque: true, definition: node});
            return;
        }
        if (opaqueExpressions.has(node.name) ||
            (node.name === 'ArgList' && parts.some(child => child.name === 'for'))) {
            scopeFor(node, scope, {opaque: true, closed: [')', ']', '}'].includes(parts.at(-1)?.name)});
            return;
        }
        if (node.name === 'AssignStatement') {
            let segment = [];
            let assigned = false;
            for (const child of parts) {
                if (child.name === 'AssignOp') {
                    for (const item of segment) target(item, scope);
                    segment = []; assigned = true;
                } else segment.push(child);
            }
            if (!assigned) for (const item of segment) target(item, scope, {blocked: true});
        } else if (node.name === 'UpdateStatement' || node.name === 'DeleteStatement') {
            for (const child of parts) {
                if (child.name === 'UpdateOp') break;
                target(child, scope, {blocked: node.name === 'DeleteStatement'});
            }
        } else if (node.name === 'ForStatement') {
            for (const child of parts) {
                if (child.name === 'in') break;
                target(child, scope);
            }
        } else if (node.name === 'WithStatement' || node.name === 'TryStatement') {
            for (let i = 0; i < parts.length - 1; i++) {
                if (parts[i].name === 'as') target(parts[i + 1], scope);
            }
        }
        for (const child of parts) walk(child, scope);
    };
    // New binding syntax inside an opaque expression still affects its owner
    // (notably a comprehension's walrus target). Do not silently miss it.
    if (nodes.some(node => (node.name === 'AssignOp' && source.slice(node.from, node.to) === ':=') ||
        (node.name === 'CallExpression' && ['exec', 'eval', 'globals', 'locals'].includes(
            sourceName(source, children(node)[0]))))) {
        throw new RangeError('Dynamic or named Python expressions are not qualified');
    }
    for (const child of root.children) walk(child, rootScope);
    return {source, root, nodes, scopes, symbols, declarations, ignored};
};

const analysis = context => {
    if (!context || context.active === false || context.language !== 'python' || context.runtime !== 'skulpt' ||
        context.profile !== 'skulpt' || typeof context.source !== 'string' ||
        context.source.length > MAX_SOURCE_LENGTH) {
        return null;
    }
    const cached = cache.get(context);
    if (cached?.source === context.source) return cached.model;
    let model;
    try {
        model = indexSource(context.source);
    } catch (error) {
        model = null;
    }
    cache.set(context, {source: context.source, model});
    return model;
};
const validPosition = (model, position) => model && Number.isSafeInteger(position) &&
    position >= 0 && position <= model.source.length;
const scopeAt = (model, position) => {
    let result = model.scopes[0];
    const lineStart = model.source.lastIndexOf('\n', position - 1) + 1;
    const prefix = model.source.slice(lineStart, position);
    for (const scope of model.scopes) {
        if (scope.depth <= result.depth || position < scope.from) continue;
        if (position > scope.to && (!scope.body || !/^\s*$/.test(model.source.slice(scope.to, position)))) continue;
        // A trailing dedented blank line belongs to the enclosing scope, even
        // when the recovering parser ends the previous Body at EOF.
        if (scope.body && /^\s*$/.test(prefix) && indentation(prefix) <= scope.indent) continue;
        if (position === scope.to && (scope.closed || scope.to < model.source.length)) continue;
        result = scope;
    }
    return result;
};
const opaque = scope => Boolean(scope && (scope.opaque || opaque(scope.parent)));
const binding = (scope, name) => {
    for (let current = scope; current; current = current.parent) {
        if (current.bindings.has(name)) return current.bindings.get(name);
    }
    return null;
};
const tokenAt = (model, position) => model.nodes.find(node => node.name === 'VariableName' &&
    node.from <= position && position < node.to) || model.nodes.find(node => node.name === 'VariableName' &&
    node.from < position && position === node.to);
const inNonCode = (model, position) => model.nodes.some(node => {
    if (node.from > position || node.to < position) return false;
    if (node.name === 'Comment') return true;
    if (node.name === 'String' || node.name === 'FormatString') {
        return position < node.to || hasError(node);
    }
    return false;
});
const isReference = (model, token) => {
    if (!token) return false;
    if (model.declarations.has(token)) return true;
    if (model.ignored.has(token)) return false;
    if (token.parent?.name === 'ArgList') {
        const parts = children(token.parent);
        if (parts[parts.indexOf(token) + 1]?.name === 'AssignOp') return false;
    }
    return true;
};
const localSignature = symbol => (symbol.parameters ? symbol.signature : null);
const builtinFor = name => builtins.find(entry => entry.name === name);
const localInfo = symbol => ({label: symbol.name,
    type: symbol.kind === 'parameter' ? 'variable' : symbol.kind,
    detail: localSignature(symbol) || (symbol.kind === 'namespace' ? 'Imported binding' : `Local ${symbol.kind}`),
    info: symbol.kind === 'namespace' ? 'Local import binding. Module contents are not resolved.' :
        'First lexical binding in this document; no runtime value or assignment-flow inference.'});
const completion = (context, {position, explicit = false} = {}) => {
    const model = analysis(context);
    if (!validPosition(model, position) || inNonCode(model, position)) return null;
    const token = tokenAt(model, position);
    const scope = scopeAt(model, token?.from ?? position);
    if (opaque(scope) || (token && (!isReference(model, token) || model.declarations.has(token)))) return null;
    // The grammar separates attribute properties from VariableName tokens.
    // Without a qualified receiver type, neither attribute form gets globals.
    if (model.nodes.some(node => node.name === 'PropertyName' && node.from <= position && position <= node.to) ||
        /\.\s*$/u.test(model.source.slice(0, token?.from ?? position))) return null;
    if (!token && (!explicit || /[\p{ID_Continue}.]$/u.test(model.source.slice(0, position)))) return null;
    if (!token && /\b(?:def|class|from|import|as|global|nonlocal)\s*$/u
        .test(model.source.slice(0, position))) return null;
    const from = token?.from ?? position;
    const to = token?.to ?? position;
    const prefix = model.source.slice(from, position);
    const options = [];
    const seen = new Set();
    for (let current = scope; current; current = current.parent) {
        for (const [name, symbol] of current.bindings) {
            if (seen.has(name)) continue;
            seen.add(name);
            if (!symbol.blocked && name.startsWith(prefix)) options.push(localInfo(symbol));
        }
    }
    for (const entry of builtins) {
        if (!seen.has(entry.name) && entry.name.startsWith(prefix)) {
            options.push({label: entry.name, type: 'function', detail: entry.label, info: entry.text});
        }
    }
    return {from, to, options};
};
const symbolAt = (model, token) => model.declarations.get(token) ||
    binding(scopeAt(model, token.from), sourceName(model.source, token));
const tokenScope = (model, token) => model.declarations.get(token)?.scope || scopeAt(model, token.from);
const hover = (context, {position} = {}) => {
    const model = analysis(context);
    if (!validPosition(model, position) || inNonCode(model, position)) return null;
    const token = tokenAt(model, position);
    if (!isReference(model, token) || opaque(tokenScope(model, token))) return null;
    const symbol = symbolAt(model, token);
    if (symbol) {
        return symbol.blocked ? null : {from: token.from,
            to: token.to,
            signature: localSignature(symbol) || `${symbol.kind} ${symbol.name}`,
            text: localInfo(symbol).info};
    }
    const entry = builtinFor(sourceName(model.source, token));
    return entry ? {from: token.from, to: token.to, signature: entry.label, text: entry.text} : null;
};
const definition = (context, {position} = {}) => {
    const model = analysis(context);
    if (!validPosition(model, position) || inNonCode(model, position)) return null;
    const token = tokenAt(model, position);
    if (!isReference(model, token) || opaque(tokenScope(model, token))) return null;
    const symbol = symbolAt(model, token);
    return symbol && !symbol.blocked ? {from: symbol.from, to: symbol.to, name: symbol.name, kind: symbol.kind} : null;
};
const parameterName = label => label.replace(/^\*{1,2}/, '').match(/^([\p{ID_Start}_][\p{ID_Continue}_]*)/u)?.[1];
const signature = (context, {position} = {}) => {
    const model = analysis(context);
    if (!validPosition(model, position) || inNonCode(model, position) || opaque(scopeAt(model, position))) return null;
    const args = model.nodes.filter(node => node.name === 'ArgList' && node.from < position && position <= node.to &&
        !(children(node).at(-1)?.name === ')' && position > children(node).at(-1).from))
        .sort((left, right) => right.depth - left.depth)[0];
    if (!args || args.parent?.name !== 'CallExpression') return null;
    const callee = children(args.parent)[0];
    if (callee?.name !== 'VariableName') return null;
    const name = sourceName(model.source, callee);
    const local = binding(scopeAt(model, callee.from), name);
    let entry = local ? (!local.blocked && local.parameters ? {label: localSignature(local),
        parameters: local.parameters,
        text: 'Lexically declared function in this document.'} : null) : builtinFor(name);
    if (!entry) return null;
    if (!local && name === 'range') {
        const all = children(args);
        const closed = all.at(-1)?.name === ')';
        const slots = splitParts(all.filter(child => !['(', ')'].includes(child.name) && !child.error));
        const multiple = slots.filter(slot => slot.length).length > 1 ||
            (!closed && all.some(child => child.name === ','));
        entry = {...entry,
            parameters: multiple ? ['start', 'stop', 'step=1'] : ['stop'],
            label: multiple ? 'range(start, stop, step=1)' : 'range(stop)'};
    }
    const parts = children(args).filter(node => node.from < position && node.name !== '(');
    const commas = parts.filter(node => node.name === ',' && node.to <= position).length;
    const active = parts.slice(parts.findLastIndex(node => node.name === ',') + 1);
    let index = commas;
    if (active[0]?.name === 'VariableName' && active[1]?.name === 'AssignOp') {
        const keyword = sourceName(model.source, active[0]);
        index = entry.parameters.findIndex(parameter => parameterName(parameter) === keyword);
        if (index < 0) index = entry.parameters.findIndex(parameter => parameter.startsWith('**'));
        if (index < 0) return null;
    } else {
        // An expanded iterable may consume any number of positional slots.
        // A named argument can still identify its parameter independently.
        if (splitParts(parts).some(part => ['*', '**'].includes(part[0]?.name))) return null;
        const rest = entry.parameters.findIndex(parameter => parameter.startsWith('*') && !parameter.startsWith('**'));
        if (rest >= 0 && index >= rest) index = rest;
    }
    return {from: callee.from,
        to: callee.to,
        label: entry.label,
        parameters: [...entry.parameters],
        activeParameter: Math.min(index, Math.max(0, entry.parameters.length - 1)),
        text: entry.text};
};
const outline = context => {
    const model = analysis(context);
    return model ? model.symbols.filter(symbol => !symbol.hidden && !symbol.blocked && !opaque(symbol.scope))
        .sort((left, right) => left.from - right.from)
        .map(symbol => ({name: symbol.name,
            kind: symbol.kind,
            from: symbol.from,
            to: symbol.to,
            detail: localSignature(symbol) || symbol.kind,
            depth: symbol.scope.depth})) : [];
};

export default Object.freeze({id: 'python-skulpt',
    capabilities: Object.freeze(['completion', 'hover', 'signature', 'outline', 'definition']),
    completion,
    hover,
    signature,
    outline,
    definition});
