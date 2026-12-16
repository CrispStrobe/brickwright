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

/** Open a trusted map against the current request and image before running guest code. */
export async function openPascalDebugReplay({runner, request, artifact, map, instructionLimit}) {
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
    return {
        spans,
        run(lineStop, options) {
            return runner.run({artifact: image, lineStop, instructionLimit}, options);
        }
    };
}
