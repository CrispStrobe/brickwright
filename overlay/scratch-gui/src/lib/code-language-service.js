// SPDX-License-Identifier: BSD-3-Clause
// Language services inspect an immutable editor snapshot. They do not execute
// source or own the compiler/debugger. All offsets are UTF-16 document offsets.

import {basic6502Cpu} from './basic-6502-profiles.js';

export const CODE_LANGUAGE_OPERATIONS = Object.freeze([
    'completion', 'hover', 'signature', 'outline', 'definition'
]);
const NO_CAPABILITIES = Object.freeze([]);
const JAVASCRIPT_CONSOLE = Object.freeze({
    id: 'javascript-console',
    capabilities: CODE_LANGUAGE_OPERATIONS
});
const PYTHON_CONSOLE = Object.freeze({
    id: 'python-skulpt',
    capabilities: CODE_LANGUAGE_OPERATIONS
});

const BBC6502 = Object.freeze({
    id: 'bbc6502',
    capabilities: Object.freeze(['completion', 'hover', 'outline', 'definition'])
});

// LLVM-13: completion from the installed CrispLLVM pack's Clang, for C on a
// Clang route (the profile names the pack's target profile).
const CRISPLLVM_C = Object.freeze({
    id: 'crispllvm-c',
    capabilities: Object.freeze(['completion'])
});
const CRISPLLVM_SIGNATURE = Object.freeze({
    id: 'crispllvm-c',
    capabilities: Object.freeze(['completion', 'signature'])
});
const CRISPLLVM_NAVIGATION = Object.freeze({
    id: 'crispllvm-c',
    capabilities: Object.freeze(['completion', 'signature', 'hover', 'definition'])
});
const CRISPLLVM_PROFILES = ['wasm32-freestanding', 'wasm32-wasi-console', 'stm32f103-console',
    'wasm32-wasi-cxx', 'wasm32-wasi-libcxx'];

// The runtime is supplied by the run-route owner, not inferred from a language
// label. In particular DOjS, board shims and MakeCode do not share this API.
export const isBbc6502Context = context => context?.language === 'basic' &&
    context.runtime === context.profile && Boolean(basic6502Cpu(context.profile));

const descriptorFor = context => {
    if (!context || context.active === false) return null;
    if (isBbc6502Context(context)) return BBC6502;
    if (context.language === 'javascript' && context.runtime === 'javascript-console' &&
        ['classic', 'owned-console-v1'].includes(context.profile)) return JAVASCRIPT_CONSOLE;
    if (context.language === 'c' && context.runtime === 'crispllvm' && CRISPLLVM_PROFILES.includes(context.profile)) {
        if (context.llvmNavigation === true && context.llvmManifest) return CRISPLLVM_NAVIGATION;
        return context.llvmSignature === true ? CRISPLLVM_SIGNATURE : CRISPLLVM_C;
    }
    if (context.language === 'python' && context.runtime === 'skulpt' && context.profile === 'skulpt') {
        return PYTHON_CONSOLE;
    }
    return null;
};

export const codeLanguageCapabilities = context => descriptorFor(context)?.capabilities || NO_CAPABILITIES;

const providers = new Map();
export const loadCodeLanguageProvider = context => {
    const descriptor = descriptorFor(context);
    if (!descriptor) return Promise.resolve(null);
    if (!providers.has(descriptor)) {
        const loading = descriptor === BBC6502 ?
            import(/* webpackChunkName: "bw-code-language-bbc6502" */ './code-language-services/bbc6502.js') :
            descriptor.id === 'crispllvm-c' ?
                import(/* webpackChunkName: "bw-code-language-crispllvm-c" */ './code-language-services/crispllvm-c.js') :
            descriptor === PYTHON_CONSOLE ?
                import(/* webpackChunkName: "bw-code-language-python" */ './code-language-services/python.js') :
                import(/* webpackChunkName: "bw-code-language-javascript" */ './code-language-services/javascript.js');
        providers.set(descriptor, loading.then(module => module.default).catch(error => {
            // A failed optional chunk must not disable later retries.
            providers.delete(descriptor);
            throw error;
        }));
    }
    return providers.get(descriptor);
};

const snapshot = context => Object.freeze({
    sourceIdentity: context?.sourceIdentity ?? null,
    revision: context?.revision ?? null,
    language: context?.language || '',
    runtime: context?.runtime || '',
    llvmSignature: context?.llvmSignature,
    llvmNavigation: context?.llvmNavigation,
    llvmManifest: context?.llvmManifest,
    inspectionFiles: context?.inspectionFiles,
    profile: context?.profile || '',
    environment: context?.environment || '',
    source: typeof context?.source === 'string' ? context.source : '',
    active: context?.active !== false
});

export const sameCodeLanguageContext = (left, right) => Boolean(left && right &&
    Object.keys(snapshot(null)).every(key => left[key] === right[key]));

const validRange = (value, length) => Boolean(value && Number.isSafeInteger(value.from) &&
    Number.isSafeInteger(value.to) && value.from >= 0 && value.to >= value.from && value.to <= length);
const boundedString = value => (typeof value === 'string' ? value.slice(0, 8192) : '');

// Keep the boundary small and serializable: provider replies cannot install
// editor callbacks or evaluate source. Future worker/native providers can use
// the same shapes. Invalid locations remain unavailable, never clamped.
const normalizeValue = (operation, value, context) => {
    if (value === null || typeof value === 'undefined') return null;
    const foreign = operation === 'definition' && value.file !== undefined;
    if (foreign && (context.runtime !== 'crispllvm' || !context.llvmNavigation ||
        typeof value.file !== 'string' || !Object.hasOwn(context.inspectionFiles || {}, value.file) ||
        typeof context.inspectionFiles[value.file] !== 'string')) return null;
    const length = foreign ? context.inspectionFiles[value.file].length : context.source.length;
    if (operation === 'outline') {
        if (!Array.isArray(value)) return null;
        return Object.freeze(value.filter(row => validRange(row, length) && typeof row.name === 'string')
            .slice(0, 1024)
            .map(row => Object.freeze({
                name: boundedString(row.name),
                kind: boundedString(row.kind),
                from: row.from,
                to: row.to,
                detail: boundedString(row.detail),
                depth: Number.isSafeInteger(row.depth) && row.depth >= 0 ? Math.min(row.depth, 32) : 0
            })));
    }
    if (!validRange(value, length)) return null;
    const range = {from: value.from, to: value.to};
    if (operation === 'completion') {
        if (!Array.isArray(value.options)) return null;
        const options = value.options.filter(option => option && typeof option.label === 'string' && option.label)
            .slice(0, 256)
            .map(option => Object.freeze({
                label: boundedString(option.label),
                type: boundedString(option.type),
                detail: boundedString(option.detail),
                info: boundedString(option.info),
                ...(typeof option.apply === 'string' ? {apply: boundedString(option.apply)} : {})
            }));
        return Object.freeze({...range, options: Object.freeze(options)});
    }
    if (operation === 'hover') {
        return Object.freeze({...range,
            signature: boundedString(value.signature),
            text: boundedString(value.text)});
    }
    if (operation === 'signature') {
        if (typeof value.label !== 'string' || !Array.isArray(value.parameters)) return null;
        const label = boundedString(value.label);
        const span = value.activeRange;
        const highlight = validRange(span, label.length) && span.to > span.from;
        return Object.freeze({...range, label,
            ...(highlight ? {activeRange: Object.freeze({from: span.from, to: span.to})} : {}),
            parameters: Object.freeze(value.parameters.slice(0, 128).map(boundedString)),
            activeParameter: Number.isSafeInteger(value.activeParameter) && value.activeParameter >= 0 ?
                value.activeParameter : 0,
            text: boundedString(value.text)});
    }
    if (operation === 'definition') {
        return Object.freeze({...range, ...(foreign ? {file: value.file} : {}),
            name: boundedString(value.name),
            kind: boundedString(value.kind)});
    }
    return null;
};

/**
 * One session belongs to one editor. update() must run before publishing an
 * edit to the parent; increment revision for every edit, including undo.
 * A reply remains usable only while isCurrent(reply) is true. Each operation
 * has its own request sequence so hovering does not invalidate the outline.
 */
export class CodeLanguageServiceSession {
    constructor ({loadProvider = loadCodeLanguageProvider, onError = () => {}} = {}) {
        this._loadProvider = loadProvider;
        this._onError = onError;
        this._context = null;
        this._epoch = 0;
        this._sequences = new Map();
        this._pending = new Map();
        this._replies = new WeakMap();
        this._disposed = false;
    }

    update (context) {
        if (this._disposed) return false;
        const next = snapshot(context);
        if (sameCodeLanguageContext(next, this._context)) return false;
        this.invalidate();
        this._context = next;
        return true;
    }

    invalidate () {
        this._epoch++;
        for (const controller of this._pending.values()) controller.abort();
        this._pending.clear();
    }

    dispose () {
        this.invalidate();
        this._disposed = true;
        this._context = null;
    }

    async request (operation, options = {}) {
        const context = this._context;
        if (this._disposed || !context || !context.active || context.sourceIdentity === null ||
            !CODE_LANGUAGE_OPERATIONS.includes(operation)) return null;
        this._pending.get(operation)?.abort();
        const sequence = (this._sequences.get(operation) || 0) + 1;
        this._sequences.set(operation, sequence);
        const epoch = this._epoch;
        const controller = new AbortController();
        this._pending.set(operation, controller);
        const current = () => !this._disposed && !controller.signal.aborted && this._epoch === epoch &&
            this._context === context && this._sequences.get(operation) === sequence;
        try {
            if (operation !== 'outline' && (!Number.isSafeInteger(options.position) ||
                options.position < 0 || options.position > context.source.length)) return null;
            const provider = await this._loadProvider(context);
            if (!current() || !provider || !Array.isArray(provider.capabilities) ||
                !provider.capabilities.includes(operation) || typeof provider[operation] !== 'function') return null;
            const raw = await provider[operation](context, {...options, signal: controller.signal});
            if (!current()) return null;
            const value = normalizeValue(operation, raw, context);
            if (value === null) return null;
            const reply = Object.freeze({value, operation, context, providerId: provider.id});
            this._replies.set(reply, {epoch, sequence});
            return reply;
        } catch (error) {
            if (current()) this._onError(error, operation);
            return null;
        } finally {
            if (this._pending.get(operation) === controller) this._pending.delete(operation);
        }
    }

    isCurrent (reply) {
        const ticket = reply && this._replies.get(reply);
        return Boolean(ticket && !this._disposed && this._context?.active &&
            ticket.epoch === this._epoch && reply.context === this._context &&
            ticket.sequence === this._sequences.get(reply.operation));
    }
}
