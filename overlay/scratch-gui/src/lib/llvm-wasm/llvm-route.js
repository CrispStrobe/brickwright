// SPDX-License-Identifier: BSD-3-Clause
// C → freestanding WebAssembly with the CrispLLVM pack (LLVM-04).
// Pure request/diagnostic helpers plus a Worker that runs ONE declared export.
// Compiling never runs the program; running needs a fresh, successful artifact.

export const LLVM_ROUTE_ID = 'llvm-wasm';
export const LLVM_PRODUCER = 'crispllvm-clang';
export const LLVM_FILENAME = 'editor.c';

/** The first run profile: freestanding C, no imports, one exported entry. */
export const LLVM_PROFILES = Object.freeze({
    'wasm32-freestanding': Object.freeze({
        id: 'wasm32-freestanding',
        route: 'llvm-wasm',
        kind: 'export',
        // The Code toolbar keys run choices by the Run button's test id.
        action: 'bw-run-c-llvm',
        target: 'wasm32-unknown-unknown',
        label: 'Clang · WebAssembly (freestanding)',
        entry: 'main',
        opt: '-O0',
        // A program that never returns is stopped, not waited for.
        runTimeoutMs: 10000
    }),
    // The Debug panel runs ARM ELF files. Analysis uses the same Clang target.
    'stm32f103-console': Object.freeze({
        id: 'stm32f103-console',
        route: 'llvm-stm32',
        kind: 'firmware',
        action: 'bw-run-c-llvm-stm32',
        target: 'stm32f103-console',
        entry: null,
        opt: '-O0'
    }),
    // LLVM-12: hosted C (stdio, malloc, math, setjmp) on the pack's WASI console,
    // run in its own Worker with streamed output.
    'wasm32-wasi-console': Object.freeze({
        id: 'wasm32-wasi-console',
        route: 'llvm-wasi',
        kind: 'wasi',
        action: 'bw-run-c-llvm-wasi',
        target: 'wasm32-wasi-console',
        label: 'Clang · C console (WASI, printf)',
        entry: null,
        opt: '-O2',
        runTimeoutMs: 30000
    })
});
export const llvmProfileForRoute = route => Object.values(LLVM_PROFILES).find(p => p.route === route) || null;
export const DEFAULT_LLVM_PROFILE = 'wasm32-freestanding';
export const llvmProfile = id => LLVM_PROFILES[id] || null;

export function llvmBuildRequest (source, {profile = DEFAULT_LLVM_PROFILE, packageIdentity = null, documentId = null,
    revision = null} = {}) {
    const selected = llvmProfile(profile);
    if (!selected) throw new Error(`Unknown LLVM profile ${profile}`);
    return {
        target: selected.target,
        opt: selected.opt,
        units: [LLVM_FILENAME],
        exports: selected.entry ? [selected.entry] : [],
        files: {[LLVM_FILENAME]: String(source)},
        ...(documentId != null ? {sources: {[LLVM_FILENAME]: {documentId: String(documentId), revision}}} : {}),
        ...(packageIdentity ? {package: {manifestSha256: packageIdentity.manifestSha256}} : {})
    };
}

/**
 * The value normalizeCodeProblems() reads for producer crispllvm-clang:
 * {diagnostics:[{severity, message, code, filename, line, column}]}. Link errors
 * carry no source location; a symbol is kept in the message.
 */
export function llvmProblemValue (result) {
    const diagnostics = (result?.diagnostics || [])
        .filter(d => d && (d.severity === 'error' || d.severity === 'warning'))
        .map(d => ({
            severity: d.severity,
            message: d.symbol && !String(d.message).includes(d.symbol) ? `${d.message} (${d.symbol})` : d.message,
            code: d.code,
            filename: d.file || (d.stage === 'link' ? 'link' : LLVM_FILENAME),
            line: Number.isSafeInteger(d.line) ? d.line : null,
            column: Number.isSafeInteger(d.column) ? d.column : null
        }));
    return {code: result?.ok ? undefined : result?.stage ? `LLVM_${String(result.stage).toUpperCase()}_FAILED` : 'LLVM_FAILED', diagnostics};
}

export function llvmBuildSummary (result, profile = llvmProfile(DEFAULT_LLVM_PROFILE)) {
    const bytes = result?.artifact?.byteLength ?? 0;
    return `Clang ${profile.opt} → ${profile.target}: ${bytes} bytes, sha256 ${String(result?.sha256 || '').slice(0, 12)}`;
}

// The run Worker accepts exactly one module and one export. It refuses imports,
// so a freestanding program cannot reach the page.
const RUN_WORKER = `self.onmessage = async ({data}) => {
  try {
    const module = await WebAssembly.compile(data.bytes);
    const imports = WebAssembly.Module.imports(module);
    if (imports.length) throw new Error('module requires undeclared imports: ' + imports.map(i => i.module + '.' + i.name).join(', '));
    const instance = await WebAssembly.instantiate(module, {});
    const fn = instance.exports[data.entry];
    if (typeof fn !== 'function') throw new Error('module does not export function ' + data.entry);
    self.postMessage({ok: true, value: fn()});
  } catch (error) {
    self.postMessage({ok: false, message: String(error && error.message || error)});
  }
};`;

/**
 * Run `entry` from a fresh artifact in its own Worker. Returns {result, stop}.
 * result resolves {value} or rejects (code 'stopped' | 'timeout' | 'failed').
 */
export function runLlvmExport (bytes, entry, {timeoutMs = 10000, createWorker} = {}) {
    if (!bytes || !bytes.byteLength) throw new Error('No compiled program: refusing to run.');
    const make = createWorker || (() => {
        const url = URL.createObjectURL(new Blob([RUN_WORKER], {type: 'text/javascript'}));
        try { return {worker: new Worker(url), release: () => URL.revokeObjectURL(url)}; } catch (error) {
            URL.revokeObjectURL(url);
            throw error;
        }
    });
    const {worker, release} = make();
    let settle = null;
    let done = false;
    const result = new Promise((resolve, reject) => { settle = {resolve, reject}; });
    const finish = (fn, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        worker.terminate();
        release?.();
        fn(value);
    };
    const fail = (code, message) => finish(settle.reject, Object.assign(new Error(message), {code}));
    const timer = setTimeout(() => fail('timeout', `${entry}() did not return within ${timeoutMs} ms`), timeoutMs);
    worker.onmessage = ({data}) => (data?.ok ? finish(settle.resolve, {value: data.value}) : fail('failed', data?.message));
    worker.onerror = event => { event.preventDefault?.(); fail('failed', event.message || 'run worker failed'); };
    const copy = bytes.slice();
    worker.postMessage({bytes: copy, entry}, [copy.buffer]);
    return {result, stop: () => fail('stopped', 'Stopped.')};
}
