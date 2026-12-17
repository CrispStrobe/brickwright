/* A versioned line map for the unoptimized EM44 Pascal replay pilot. */

function failure(code, message) {
    return Object.assign(new Error(message), {code});
}

async function sha256(bytes) {
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

function orderedOptions(value) {
    if (Array.isArray(value)) return value.map(orderedOptions);
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.keys(value).sort().map(key => [key, orderedOptions(value[key])]));
    }
    return value;
}

async function identity(request, artifact) {
    const {files, ...options} = structuredClone(request);
    if (options.language !== 'pascal' || options.target !== 'em44' ||
        options.optimize !== 0 || options.lineNumbers !== true) {
        throw failure('UNSUPPORTED_DEBUG_BUILD', 'Use EM44 Pascal with optimize: 0 and lineNumbers: true');
    }

    const encoder = new TextEncoder();
    const sources = await Promise.all(Object.keys(files).sort().map(async file => {
        const source = files[file];
        const bytes = typeof source === 'string' ? encoder.encode(source) : new Uint8Array(source);
        return {file, sha256: await sha256(bytes)};
    }));
    return {options: orderedOptions(options), sources, imageSha256: await sha256(artifact)};
}

/** Call with the exact compile request and returned image. Spans use one-based lines. */
export async function makePascalDebugMap(request, artifact, spans) {
    const locations = structuredClone(spans);
    for (const {file, line} of Object.values(locations)) {
        const source = request.files[file];
        const text = typeof source === 'string' ? source :
            source instanceof Uint8Array ? new TextDecoder().decode(source) : '';
        if (!Object.hasOwn(request.files, file) || !Number.isSafeInteger(line) ||
            line < 1 || line > text.split(/\r\n|\n|\r/).length || !text.length) {
            throw failure('INVALID_DEBUG_SPAN', 'Each line must belong to a supplied source file');
        }
    }
    return {schemaVersion: 1, ...await identity(request, new Uint8Array(artifact)), spans: locations};
}

const LOCAL_TYPES = new Set(['int32', 'boolean', 'char']);

async function bindScalarSymbols(image, identity, debugSymbols) {
    const invalid = () => failure('INVALID_DEBUG_SYMBOLS', 'Expected bounded EM44 Pascal scalar-local metadata');
    if (identity.options.debugSymbols !== true || debugSymbols?.schemaVersion !== 1 ||
        !(debugSymbols.compactEm instanceof Uint8Array) || debugSymbols.compactEm.length > 1024 * 1024 ||
        !Array.isArray(debugSymbols.procedures) || debugSymbols.procedures.length > 16384) throw invalid();
    const {source, imageSha256, compactEm, compactEmSha256, procedures} = debugSymbols;
    if (!identity.sources.some(entry => entry.file === source) ||
        (identity.options.entrypoints && source !== identity.options.entrypoints[0]) || imageSha256 !== identity.imageSha256) {
        throw failure('STALE_DEBUG_SYMBOLS', 'The Pascal debug source or linked image changed');
    }
    const view = new DataView(image.buffer, image.byteOffset, image.byteLength);
    if (image.length < 48 || view.getUint16(0, true) !== 0x0ead || view.getUint16(4, true) ||
        view.getUint16(6, true) !== 3 || view.getUint16(8, true) !== 4 || view.getUint16(10, true) !== 4) throw invalid();
    const textLength = view.getUint32(16, true);
    const count = view.getUint32(24, true);
    const table = image.length - count * 8;
    if (count > 16384 || table < 48 + textLength) throw invalid();
    const starts = [...new Set(Array.from({length: count}, (_, i) => view.getUint32(table + i * 8 + 4, true)))];
    starts.sort((a, b) => a - b);
    const ends = new Map(starts.map((pc, i) => [pc, starts[i + 1] ?? textLength]));
    if (starts.at(-1) > textLength) throw invalid();
    let previousEnd = 0;
    let localCount = 0;
    const seen = new Set();
    const bound = [];
    for (const procedure of procedures) {
        if (!procedure || typeof procedure !== 'object') throw invalid();
        const {startPC, endPC, procedureIndex, frameBytes, locals, parameterBytes, parameters} = procedure;
        if (!Array.isArray(locals)) {
            throw failure('UNSUPPORTED_DEBUG_SYMBOLS', 'This compiler package does not decode Pascal locals');
        }
        const hasParameters = parameterBytes !== undefined || parameters !== undefined;
        if (hasParameters && (!Array.isArray(parameters) || !Number.isInteger(parameterBytes) ||
            parameterBytes < 0 || parameterBytes > 0xffffffff || parameterBytes % 4)) throw invalid();
        localCount += locals.length + (parameters?.length ?? 0);
        if (!Number.isInteger(procedureIndex) || procedureIndex < 0 || procedureIndex >= count || seen.has(procedureIndex) ||
            view.getUint32(table + procedureIndex * 8, true) !== frameBytes ||
            view.getUint32(table + procedureIndex * 8 + 4, true) !== startPC || startPC < previousEnd ||
            (endPC !== startPC && endPC !== ends.get(startPC)) || localCount > 65536) throw invalid();
        const names = new Set();
        const validate = (entry, lower, upper) => {
            if (!entry || typeof entry !== 'object') throw invalid();
            const {name, offset, type} = entry;
            if (typeof name !== 'string' || !/^[a-z_][a-z0-9_]*$/.test(name) || names.has(name) ||
                !LOCAL_TYPES.has(type) || !Number.isInteger(offset) || offset % 4 || offset < lower || offset > upper - 4) throw invalid();
            names.add(name);
            return {name, offset, type};
        };
        seen.add(procedureIndex);
        previousEnd = endPC;
        bound.push({startPC, endPC, parameterBytes,
            locals: locals.map(entry => validate(entry, -frameBytes, 0)),
            parameters: parameters?.map(entry => validate(entry, 0, parameterBytes)) ?? []});
    }
    if (compactEmSha256 !== await sha256(Uint8Array.from(compactEm))) {
        throw failure('STALE_DEBUG_SYMBOLS', 'The Pascal debug compact EM changed');
    }
    return bound;
}

function readScalar(type, hex) {
    if (!/^[0-9a-f]{8}$/.test(hex)) return null;
    const bytes = Uint8Array.from(hex.match(/../g), byte => parseInt(byte, 16));
    const value = new DataView(bytes.buffer).getInt32(0, true);
    if (type === 'int32') return value;
    if (value < 0 || value > (type === 'boolean' ? 1 : 255)) {
        throw failure('INVALID_DEBUG_LOCAL_VALUE', 'The Pascal frame word is outside the declared scalar range');
    }
    return type === 'boolean' ? value === 1 : String.fromCharCode(value);
}

/** Open a trusted map against the current request and image before running guest code. */
export async function openPascalDebugReplay({runner, request, artifact, map, instructionLimit, debugSymbols, clockMs}) {
    const image = new Uint8Array(artifact);
    const {schemaVersion, spans, ...expected} = structuredClone(map);
    if (schemaVersion !== 1) {
        throw failure('UNSUPPORTED_DEBUG_MAP', 'Expected a version 1 Pascal line map');
    }
    const actual = await identity(request, image);
    if (JSON.stringify(actual.options) !== JSON.stringify(orderedOptions(expected.options)) ||
        JSON.stringify(actual.sources) !== JSON.stringify(expected.sources) ||
        actual.imageSha256 !== expected.imageSha256) {
        throw failure('STALE_DEBUG_MAP', 'The compile inputs or linked image changed');
    }
    const procedures = debugSymbols === undefined ? null : await bindScalarSymbols(image, actual, debugSymbols);
    const runInputs = {artifact: image, instructionLimit, ...(clockMs === undefined ? {} : {clockMs})};
    const stops = new WeakMap();
    const readSymbol = async (stop, name, options, parameter) => {
        const original = stops.get(stop);
        if (!original) throw failure('INVALID_DEBUG_STOP', 'Use a line stop from this Pascal replay');
        const scope = procedures.find(({startPC, endPC}) => startPC <= original.nextPC && original.nextPC < endPC);
        const symbols = parameter ? scope?.parameters : scope?.locals;
        const symbol = typeof name === 'string' && symbols?.find(item => item.name === name.toLowerCase());
        if (!symbol) throw parameter ? failure('UNKNOWN_DEBUG_PARAMETER', 'The current procedure has no supported value parameter by that name') :
            failure('UNKNOWN_DEBUG_LOCAL', 'The current procedure has no supported local by that name');
        const {file, line, events, frame, nextPC, instructionsExecuted} = original;
        const window = {offset: symbol.offset, length: 4};
        const match = await runner.run({...runInputs, lineStop: {
            after: events - 1, breakpoints: [file ? {file, line} : line],
            ...(parameter ? {arguments: {...window, extent: scope.parameterBytes}} : {locals: window})
        }}, options);
        const reached = match.lineStop;
        const bytes = parameter ? reached?.arguments : reached?.locals;
        if (!reached || reached.events !== events || reached.frame !== frame || reached.nextPC !== nextPC ||
            reached.instructionsExecuted !== instructionsExecuted || reached.line !== line || reached.file !== file ||
            bytes?.offset !== window.offset || bytes?.length !== window.length) {
            throw failure('STALE_DEBUG_STOP', 'Replay did not reach the same Pascal frame');
        }
        if (parameter && bytes.hex === null) {
            throw failure('UNAVAILABLE_DEBUG_PARAMETER', 'The current call has no verified argument window');
        }
        return {name: symbol.name, type: symbol.type, value: readScalar(symbol.type, bytes.hex)};
    };
    return {
        spans,
        async run(lineStop, options) {
            const result = await runner.run({...runInputs, lineStop}, options);
            if (procedures && result.lineStop) stops.set(result.lineStop, {...result.lineStop});
            return result;
        },
        ...(procedures && {
            readLocal: (stop, name, options) => readSymbol(stop, name, options, false),
            readParameter: (stop, name, options) => readSymbol(stop, name, options, true)
        })
    };
}
