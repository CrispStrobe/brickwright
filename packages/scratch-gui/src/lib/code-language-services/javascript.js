// SPDX-License-Identifier: BSD-3-Clause
import {javascriptLanguage} from '@codemirror/lang-javascript';

// This provider describes the packaged console and lexical declarations in one
// document. It never evaluates source or guesses the type of an arbitrary
// object. Destructuring bindings suppress outer names, but are not advertised
// as navigable declarations. Class constructs are held. Dynamic `with` and
// direct eval make analysis unavailable instead of inventing lexical bindings.
const MAX_SOURCE_LENGTH = 256 * 1024;
const MAX_NODES = 65536;
const MAX_DEPTH = 160;
const MAX_BINDINGS = 4096;
const cache = new WeakMap();
const functionNodes = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunction']);
const comments = new Set(['LineComment', 'BlockComment']);
const identifiers = new Set(['VariableName', 'VariableDefinition', 'PropertyName', 'PropertyDefinition']);
const validIdentifier = /^(?:[$_]|\p{ID_Start})(?:[$_]|\u200C|\u200D|\p{ID_Continue})*$/u;

const api = (name, parameters, text, type = 'function') => ({name,
    parameters,
    text,
    type,
    label: parameters ? `${name}(${parameters.join(', ')})` : name});
const globals = [
    api('console', null, 'Output for the current JavaScript console run.', 'namespace'),
    api('Math', null, 'JavaScript numeric constants and functions.', 'namespace'),
    api('input', ['question'], 'Returns a Promise for console input. ' +
        'Use await input(question) before the entry finishes.'),
    api('prompt', ['question'], 'Returns a console answer by replaying the program. Earlier code runs again. ' +
        'Cannot be mixed with codeRun tasks; prefer await input(question).'),
    api('codeRun', null, 'Owned console tasks, asynchronous input and sleep.', 'namespace')
];
const members = {
    console: ['log', 'error', 'warn', 'info', 'debug'].map(name =>
        api(`console.${name}`, ['...values'], 'Write values followed by a newline to this run’s console output.')),
    Math: [
        api('Math.abs', ['x'], 'Return the absolute value of x.'),
        api('Math.ceil', ['x'], 'Round upward to the nearest integer.'),
        api('Math.floor', ['x'], 'Round downward to the nearest integer.'),
        api('Math.round', ['x'], 'Round to the nearest integer; ties go toward positive infinity.'),
        api('Math.trunc', ['x'], 'Remove the fractional part of x.'),
        api('Math.sqrt', ['x'], 'Return the nonnegative square root, or NaN for a negative input.'),
        api('Math.pow', ['base', 'exponent'], 'Raise base to exponent.'),
        api('Math.min', ['...values'], 'Return the least numeric argument.'),
        api('Math.max', ['...values'], 'Return the greatest numeric argument.'),
        api('Math.random', [], 'Return a pseudo-random number from zero inclusive to one exclusive. ' +
            'Console prompt replays reuse recorded random values.'),
        api('Math.sin', ['radians'], 'Return the sine of an angle in radians.'),
        api('Math.cos', ['radians'], 'Return the cosine of an angle in radians.'),
        api('Math.tan', ['radians'], 'Return the tangent of an angle in radians.'),
        api('Math.asin', ['x'], 'Return the inverse sine in radians.'),
        api('Math.acos', ['x'], 'Return the inverse cosine in radians.'),
        api('Math.atan', ['x'], 'Return the inverse tangent in radians.'),
        api('Math.atan2', ['y', 'x'], 'Return the angle in radians from the positive x-axis to (x, y).'),
        api('Math.exp', ['x'], 'Return e raised to x.'),
        api('Math.log', ['x'], 'Return the natural logarithm of x.'),
        api('Math.log10', ['x'], 'Return the base-ten logarithm of x.'),
        api('Math.sign', ['x'], 'Return the sign of x, preserving zero and NaN.'),
        api('Math.hypot', ['...values'], 'Return the square root of the sum of squared arguments.'),
        api('Math.PI', null, 'The ratio of a circle’s circumference to its diameter.', 'constant'),
        api('Math.E', null, 'The base of the natural logarithm.', 'constant')
    ],
    codeRun: [
        api('codeRun.version', null, 'Owned console API version: 1.', 'constant'),
        api('codeRun.spawn', ['task'], 'Register a task and keep the run alive until it finishes. ' +
            'The callback receives its own task API; use that API for task input and sleep. ' +
            'Registration returns no join Promise.'),
        api('codeRun.input', ['question'], 'Returns a Promise for this owner’s input. ' +
            'Await it before requesting more input. A spawned task uses the API passed to its callback.'),
        api('codeRun.sleep', ['milliseconds'], 'Returns a Promise for an owned delay. ' +
            'Await it before this owner finishes. A spawned task uses the API passed to its callback.')
    ]
};

const allowedApi = (context, name) => name !== 'codeRun' || context.profile === 'owned-console-v1';
const sourceName = (source, node) => {
    if (!node) return null;
    // Escaped identifiers have the same binding as their decoded spelling.
    const raw = source.slice(node.from, node.to);
    let name;
    try {
        name = raw.replace(/\\u(?:\{([\da-fA-F]+)\}|([\da-fA-F]{4}))/g,
            (_match, wide, narrow) => String.fromCodePoint(parseInt(wide || narrow, 16)));
    } catch (error) {
        return null;
    }
    return validIdentifier.test(name) ? name : null;
};
const children = node => node.children.filter(child => !comments.has(child.name));
const hasError = node => node.error || node.children.some(hasError);

// Retain the actual grammar's nodes and UTF-16 ranges. The bounded walk also
// avoids recursive descent on arbitrarily deeply nested user text.
const readTree = source => {
    const cursor = javascriptLanguage.parser.parse(source).cursor();
    const nodes = [];
    const read = parent => {
        const node = {name: cursor.name,
            from: cursor.from,
            to: cursor.to,
            error: cursor.type.isError,
            parent,
            depth: parent ? parent.depth + 1 : 0,
            children: []};
        if (nodes.length >= MAX_NODES || node.depth > MAX_DEPTH) throw new RangeError('Language service parse limit');
        // The current grammar recovers an escaped identifier as an error plus
        // an ordinary name. It cannot safely establish that name's binding.
        if (node.error && source.slice(node.from, node.to).includes('\\')) {
            throw new RangeError('Escaped identifier recovery is not supported');
        }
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

const parameterParts = (source, node) => {
    const params = node.children.find(child => child.name === 'ParamList');
    if (!params || hasError(params)) return null;
    const parts = [];
    let part = [];
    for (const child of children(params)) {
        if (child.name === '(' || child.name === ')') continue;
        if (child.name === ',') {
            parts.push(part); part = [];
        } else part.push(child);
    }
    if (part.length) parts.push(part);
    const result = [];
    for (const entry of parts) {
        const offset = entry[0]?.name === 'Spread' ? 1 : 0;
        if (entry[offset]?.name !== 'VariableDefinition' || !sourceName(source, entry[offset]) ||
            (entry.length > offset + 1 && (entry[offset + 1].name !== 'Equals' || entry.length !== offset + 3))) {
            return null;
        }
        const label = source.slice(entry[0].from, entry[entry.length - 1].to).trim()
            .replace(/\s+/g, ' ');
        if (label.length > 120) return null;
        result.push(label);
    }
    return result.join(', ').length <= 600 ? result : null;
};

const indexSource = source => {
    const {root, nodes} = readTree(source);
    const scopes = [];
    const symbols = [];
    let bindings = 0;
    const lastToken = node => {
        const parts = children(node);
        return parts.length ? lastToken(parts[parts.length - 1]) : node;
    };
    const makeScope = (node, parent, kind, opaque = false) => {
        const last = lastToken(node);
        const scope = {from: node.from,
            to: node.to,
            parent,
            kind,
            bindings: new Map(),
            depth: parent ? parent.depth + 1 : 0,
            outlineDepth: parent ? parent.outlineDepth + (kind === 'function' ? 1 : 0) : 0,
            openEnd: node === root || (node.to === source.length && last?.name !== '}'),
            opaque: opaque || Boolean(parent?.opaque)};
        scopes.push(scope);
        return scope;
    };
    const rootScope = makeScope(root, null, 'function');
    const functionScope = scope => (['function', 'function-body'].includes(scope.kind) || !scope.parent ?
        scope : functionScope(scope.parent));
    const add = (node, scope, kind, callable = null, hidden = false, blocked = false) => {
        const name = sourceName(source, node);
        if (!name) return;
        if (++bindings > MAX_BINDINGS) throw new RangeError('Language service binding limit');
        const symbol = blocked ? null : {name,
            kind,
            from: node.from,
            to: node.to,
            scope,
            parameters: callable ? parameterParts(source, callable) : null,
            hidden};
        const existing = scope.bindings.get(name) || [];
        existing.push(symbol);
        scope.bindings.set(name, existing);
        if (symbol) symbols.push(symbol);
    };
    const blockPattern = (node, scope) => {
        if (node.name === 'VariableDefinition') add(node, scope, 'variable', null, true, true);
        else if (node.name === 'PatternProperty' && !node.children.some(child => child.name === ':')) {
            const shorthand = node.children.find(child => child.name === 'PropertyName');
            if (shorthand) add(shorthand, scope, 'variable', null, true, true);
        }
        // A default expression is not part of the binding pattern.
        for (const child of node.children) {
            if (child.name === 'Equals') break;
            blockPattern(child, scope);
        }
    };
    const addParameters = (node, scope) => {
        const params = node.children.find(child => child.name === 'ParamList');
        if (!params) return;
        for (const child of children(params)) {
            if (child.name === 'VariableDefinition') add(child, scope, 'parameter', null, true);
            else if (child.name === 'ObjectPattern' || child.name === 'ArrayPattern') blockPattern(child, scope);
        }
    };
    const walk = (node, outer) => {
        let scope = outer;
        // The console executes an AsyncFunction body, not an ES module. Do
        // not lose import bindings or imply that these programs can run here.
        if (node.name === 'ImportDeclaration' || node.name === 'ExportDeclaration') {
            throw new RangeError('Module declarations are not supported by the console language service');
        } else if (functionNodes.has(node.name)) {
            const name = node.children.find(child => child.name === 'VariableDefinition');
            if (node.name === 'FunctionDeclaration' && name) add(name, outer, 'function', node);
            scope = makeScope(node, outer, 'function');
            if (node.name === 'FunctionExpression' && name) add(name, scope, 'function', node, true);
            addParameters(node, scope);
        } else if (node.name === 'ClassDeclaration' || node.name === 'ClassExpression') {
            const name = node.children.find(child => child.name === 'VariableDefinition');
            if (node.name === 'ClassDeclaration' && name) add(name, outer, 'class');
            scope = makeScope(node, outer, 'block', true);
            if (node.name === 'ClassExpression' && name) add(name, scope, 'class', null, true);
            return; // Heritage closures, static blocks and methods remain opaque.
        } else if (node.name === 'WithStatement') {
            throw new RangeError('Dynamic scope is not supported by this language service');
        } else if (node.name === 'Block' || node.name === 'SwitchBody' || node.name === 'ForStatement') {
            // Body var declarations do not exist in default parameter
            // initializers. Keep the two environments distinct.
            const body = node.name === 'Block' && (functionNodes.has(node.parent?.name) ||
                node.parent?.name === 'MethodDeclaration' ||
                (node.parent?.name === 'Property' && node.parent.children.some(child => child.name === 'ParamList')));
            scope = makeScope(node, outer, body ? 'function-body' : 'block');
        } else if (node.name === 'CatchClause') {
            scope = makeScope(node, outer, 'block');
            for (const child of children(node)) {
                if (child.name === 'VariableDefinition') add(child, scope, 'parameter', null, true);
                else if (child.name === 'ObjectPattern' || child.name === 'ArrayPattern') blockPattern(child, scope);
            }
        } else if (node.name === 'MethodDeclaration' ||
            (node.name === 'Property' && node.children.some(child => child.name === 'ParamList'))) {
            scope = makeScope(node, outer, 'function');
            addParameters(node, scope);
        }
        if (node.name === 'CallExpression' && children(node)[0]?.name === 'VariableName' &&
            sourceName(source, children(node)[0]) === 'eval') {
            throw new RangeError('Dynamic evaluation is not supported by this language service');
        }
        if (node.name === 'VariableDeclaration' || node.name === 'ForInSpec' || node.name === 'ForOfSpec') {
            const parts = children(node);
            const declarationIndex = parts.findIndex(child => ['const', 'let', 'var'].includes(child.name));
            const declaration = parts[declarationIndex]?.name;
            const owner = declaration === 'var' ? functionScope(scope) : scope;
            for (let i = declaration ? declarationIndex + 1 : parts.length; i < parts.length; i++) {
                const child = parts[i];
                if (child.name === 'VariableDefinition') {
                    const value = parts[i + 1]?.name === 'Equals' ? parts[i + 2] : null;
                    const callable = value && functionNodes.has(value.name) ? value : null;
                    const kind = callable ? 'function' : declaration === 'const' ? 'constant' : 'variable';
                    add(child, owner, kind, callable);
                } else if (child.name === 'ObjectPattern' || child.name === 'ArrayPattern') blockPattern(child, owner);
            }
        }
        for (const child of node.children) walk(child, scope);
    };
    for (const child of root.children) walk(child, rootScope);
    return {source, root, nodes, scopes, symbols};
};

const analysis = context => {
    if (!context || context.active === false || context.language !== 'javascript' ||
        context.runtime !== 'javascript-console' || !['classic', 'owned-console-v1'].includes(context.profile) ||
        typeof context.source !== 'string' || context.source.length > MAX_SOURCE_LENGTH) return null;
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
const validPosition = (model, position) => model && Number.isInteger(position) &&
    position >= 0 && position <= model.source.length;
const scopeAt = (model, position) => {
    let result = model.scopes[0];
    for (const scope of model.scopes) {
        if (scope.from <= position && (position < scope.to || (scope.openEnd && position === scope.to)) &&
            scope.depth > result.depth) result = scope;
    }
    return result;
};
const binding = (scope, name) => {
    for (let current = scope; current; current = current.parent) {
        if (current.bindings.has(name)) {
            const found = current.bindings.get(name);
            return {shadowed: true, symbol: found.length === 1 ? found[0] : null};
        }
    }
    return {shadowed: false, symbol: null};
};
const tokenAt = (model, position) => model.nodes.find(node => identifiers.has(node.name) &&
    node.from <= position && position < node.to) || model.nodes.find(node => identifiers.has(node.name) &&
    node.from < position && position === node.to);
const inNonCode = (model, position) => model.nodes.some(node => {
    if (node.from > position || node.to < position) return false;
    if (comments.has(node.name)) {
        return position < node.to || node.name === 'LineComment' ||
        model.source.slice(node.to - 2, node.to) !== '*/';
    }
    if (node.name === 'String') {
        return position < node.to ||
        model.source[node.from] !== model.source[node.to - 1];
    }
    if (node.name === 'RegExp') return position < node.to;
    if (node.name === 'TemplateString') {
        return !node.children.some(child =>
            child.name === 'Interpolation' && child.from + 2 <= position && position < child.to - 1) &&
        (position < node.to || model.source[node.to - 1] !== '`');
    }
    return false;
});
const memberParts = (model, node) => {
    if (!node || node.name !== 'MemberExpression') return null;
    const parts = children(node);
    if (parts[0]?.name !== 'VariableName' || !['.', '?.'].includes(parts[1]?.name) ||
        (parts[2] && parts[2].name !== 'PropertyName' && !parts[2].error) || parts.length > 3) return null;
    return {root: sourceName(model.source, parts[0]),
        owner: parts[0],
        dot: parts[1],
        property: parts[2]?.name === 'PropertyName' ? parts[2] : null,
        node};
};
const qualifiedMembers = (model, context, member) => (member && Object.hasOwn(members, member.root) &&
    allowedApi(context, member.root) && !binding(scopeAt(model, member.owner.from), member.root).shadowed ?
    members[member.root] : null);
const localSignature = symbol => (symbol.parameters ? `${symbol.name}(${symbol.parameters.join(', ')})` : null);
const localInfo = symbol => ({label: symbol.name,
    type: symbol.kind === 'parameter' ? 'variable' : symbol.kind,
    detail: localSignature(symbol) || `Local ${symbol.kind}`,
    info: `Local ${symbol.kind} in this document.`});
const apiInfo = (entry, label = entry.name) => ({label, type: entry.type, detail: entry.label, info: entry.text});
const apiForName = (context, name) => (allowedApi(context, name) ? globals.find(entry => entry.name === name) : null);

const completion = (context, {position, explicit = false} = {}) => {
    const model = analysis(context);
    if (!validPosition(model, position) || inNonCode(model, position)) return null;
    const token = tokenAt(model, position);
    const scope = scopeAt(model, token?.from ?? position);
    if (scope.opaque) return null;
    const member = model.nodes.filter(node => node.name === 'MemberExpression' &&
        node.from <= position && position <= node.to).map(node => memberParts(model, node))
        .find(parts => parts && parts.dot.to <= position && (!parts.property || parts.property.from <= position));
    if (member) {
        const entries = qualifiedMembers(model, context, member);
        if (!entries) return null;
        const from = member.property?.from ?? position;
        const to = member.property?.to ?? position;
        const prefix = model.source.slice(from, position);
        return {from,
            to,
            options: entries.filter(entry => entry.name.split('.').at(-1)
                .startsWith(prefix))
                .map(entry => apiInfo(entry, entry.name.split('.').at(-1)))};
    }
    // Property names, declaration sites and unknown receiver members do not
    // inherit unrelated global/local suggestions.
    if (token && token.name !== 'VariableName') return null;
    if (token?.parent?.name === 'MemberExpression' && children(token.parent)[0] !== token) return null;
    if (!token && !explicit) return null;
    if (!token && /[.\w$]$/u.test(model.source.slice(0, position))) return null;
    const from = token?.from ?? position;
    const to = token?.to ?? position;
    const prefix = model.source.slice(from, position);
    const options = [];
    const seen = new Set();
    for (let current = scope; current; current = current.parent) {
        for (const [name, declarations] of current.bindings) {
            if (seen.has(name)) continue;
            seen.add(name);
            if (declarations.length === 1 && declarations[0] && name.startsWith(prefix)) {
                options.push(localInfo(declarations[0]));
            }
        }
    }
    for (const entry of globals) {
        if (!seen.has(entry.name) && allowedApi(context, entry.name) &&
        entry.name.startsWith(prefix)) options.push(apiInfo(entry));
    }
    return {from, to, options};
};

const hover = (context, {position} = {}) => {
    const model = analysis(context);
    if (!validPosition(model, position) || inNonCode(model, position)) return null;
    const token = tokenAt(model, position);
    if (!token || scopeAt(model, token.from).opaque) return null;
    if (token.name === 'PropertyName') {
        const member = memberParts(model, token.parent);
        const entry = qualifiedMembers(model, context, member)?.find(candidate =>
            candidate.name === `${member.root}.${sourceName(model.source, token)}`);
        return entry ? {from: member.node.from, to: member.node.to, signature: entry.label, text: entry.text} : null;
    }
    if (!['VariableName', 'VariableDefinition'].includes(token.name)) return null;
    const name = sourceName(model.source, token);
    const local = token.name === 'VariableDefinition' ? {shadowed: true,
        symbol: model.symbols.find(symbol => symbol.from === token.from && symbol.to === token.to)} :
        binding(scopeAt(model, token.from), name);
    if (local.shadowed) {
        return local.symbol ? {from: token.from,
            to: token.to,
            signature: localSignature(local.symbol) || `${local.symbol.kind} ${name}`,
            text: `Local ${local.symbol.kind} declared in this document.`} : null;
    }
    const entry = apiForName(context, name);
    return entry ? {from: token.from, to: token.to, signature: entry.label, text: entry.text} : null;
};

const definition = (context, {position} = {}) => {
    const model = analysis(context);
    if (!validPosition(model, position) || inNonCode(model, position)) return null;
    const token = tokenAt(model, position);
    if (!token || !['VariableName', 'VariableDefinition'].includes(token.name)) return null;
    const scope = scopeAt(model, token.from);
    if (scope.opaque) return null;
    const symbol = token.name === 'VariableDefinition' ?
        model.symbols.find(candidate => candidate.from === token.from && candidate.to === token.to) :
        binding(scope, sourceName(model.source, token)).symbol;
    return symbol ? {from: symbol.from, to: symbol.to, name: symbol.name, kind: symbol.kind} : null;
};

const signature = (context, {position} = {}) => {
    const model = analysis(context);
    if (!validPosition(model, position) || inNonCode(model, position) || scopeAt(model, position).opaque) return null;
    const args = model.nodes.filter(node => node.name === 'ArgList' && node.from < position && position <= node.to &&
        !(children(node).at(-1)?.name === ')' && position > children(node).at(-1).from))
        .sort((left, right) => right.depth - left.depth)[0];
    if (!args || args.parent?.name !== 'CallExpression') return null;
    const callee = children(args.parent)[0];
    let entry;
    if (callee.name === 'VariableName') {
        const name = sourceName(model.source, callee);
        const local = binding(scopeAt(model, callee.from), name);
        entry = local.shadowed ? local.symbol && {label: localSignature(local.symbol),
            parameters: local.symbol.parameters,
            text: 'Local function in this document.'} : apiForName(context, name);
    } else {
        const member = memberParts(model, callee);
        entry = qualifiedMembers(model, context, member)?.find(candidate =>
            candidate.name === `${member.root}.${sourceName(model.source, member.property)}`);
    }
    if (!entry?.parameters || !entry.label) return null;
    const commas = children(args).filter(child => child.name === ',' && child.to <= position).length;
    return {from: callee.from,
        to: callee.to,
        label: entry.label,
        parameters: [...entry.parameters],
        activeParameter: Math.min(commas, Math.max(0, entry.parameters.length - 1)),
        text: entry.text};
};

const outline = context => {
    const model = analysis(context);
    return model ? model.symbols.filter(symbol => !symbol.hidden && !symbol.scope.opaque)
        .sort((left, right) => left.from - right.from)
        .map(symbol => ({name: symbol.name,
            kind: symbol.kind,
            from: symbol.from,
            to: symbol.to,
            detail: localSignature(symbol) || symbol.kind,
            depth: symbol.scope.outlineDepth})) : [];
};

export default Object.freeze({id: 'javascript-console',
    capabilities: Object.freeze(['completion', 'hover', 'signature', 'outline', 'definition']),
    completion,
    hover,
    signature,
    outline,
    definition});
