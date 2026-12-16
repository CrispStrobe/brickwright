/* ACK hosted compiler facade. No compiler work runs on the UI thread. */
const DEFAULT_TIMEOUT_MS = 30000;
const MAX_INPUT_BYTES = 1024 * 1024;
const MAX_DEFINES = 64;
const MAX_DEFINE_BYTES = 16 * 1024;
const byteLengthOf = Object.getOwnPropertyDescriptor(
  Object.getPrototypeOf(Uint8Array.prototype), 'byteLength').get;
const SOURCE_LANGUAGES = new Map([
  ['.c', 'c'], ['.p', 'pascal'], ['.pas', 'pascal'],
  ['.mod', 'modula2'], ['.bas', 'basic'],
  ['.f', 'fortran'],
  ['.ocm', 'occam'],
  ['.8', 'algol68'], ['.a68', 'algol68'],
]);
const LANGUAGES = new Set(SOURCE_LANGUAGES.values());
// External EM ingress (doc/EXTERNAL-EM.md): readable or compact EM from another
// producer. The model and runtime are explicit request fields, never inferred.
export const EXTERNAL_EM = Object.freeze({
  suffixes: Object.freeze(['.e', '.k']),
  models: Object.freeze({
    em22: Object.freeze({word: 2, pointer: 2, targets: Object.freeze(['em22', 'cpm', 'pc86', 'msdos86'])}),
    em44: Object.freeze({word: 4, pointer: 4, targets: Object.freeze(['em44', 'linux386'])}),
  }),
  runtimes: Object.freeze(['c']),
  targets: Object.freeze(['em22', 'cpm', 'pc86', 'msdos86', 'em44', 'linux386']),
});
const emSuffix = path => typeof path === 'string' && EXTERNAL_EM.suffixes.includes(path.slice(path.lastIndexOf('.')));
const COMPACT_EM_MAGIC = [0xad, 0x00];

/** Return [word, pointer] from the leading `mes 2,W,P` of readable EM, else null. */
export function readableEmModel(bytes) {
  const text = new TextDecoder('latin1').decode(bytes.subarray(0, 4096));
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = /^mes[ \t]+2[ \t]*,[ \t]*(\d+)[ \t]*,[ \t]*(\d+)$/.exec(trimmed);
    return match ? [Number(match[1]), Number(match[2])] : null;
  }
  return null;
}

function normalizeExternalEm(request, files, entrypoints, target) {
  if (!Object.hasOwn(EXTERNAL_EM.models, request.model ?? '')) {
    throw failure('RangeError', 'UNSUPPORTED_OPTION',
      'External EM requires an explicit model: ' + Object.keys(EXTERNAL_EM.models).join(', '));
  }
  if (!EXTERNAL_EM.runtimes.includes(request.runtime ?? '')) {
    throw failure('RangeError', 'UNSUPPORTED_OPTION',
      'External EM requires an explicit runtime: ' + EXTERNAL_EM.runtimes.join(', '));
  }
  const {word, pointer, targets} = EXTERNAL_EM.models[request.model];
  if (!targets.includes(target)) {
    throw failure('RangeError', 'UNSUPPORTED_TARGET',
      `External ${request.model} EM is qualified only for ${targets.join(', ')}`);
  }
  if (request.defines !== undefined && Reflect.ownKeys(request.defines ?? {}).length) {
    throw failure('TypeError', 'UNSUPPORTED_OPTION', 'External EM is not preprocessed; defines are not accepted');
  }
  for (const path of entrypoints) {
    const bytes = files[path];
    if (!emSuffix(path)) continue;  // a C module linked with the EM
    if (path.endsWith('.e')) {
      const found = readableEmModel(bytes);
      if (!found) {
        throw failure('TypeError', 'INVALID_REQUEST', `${path} must start with 'mes 2,<word>,<pointer>'`);
      }
      if (found[0] !== word || found[1] !== pointer) {
        throw failure('TypeError', 'INVALID_REQUEST',
          `${path} declares word/pointer ${found[0]}/${found[1]} but ${request.model} requires ${word}/${pointer}`);
      }
    } else if (bytes.length < 2 || bytes[0] !== COMPACT_EM_MAGIC[0] || bytes[1] !== COMPACT_EM_MAGIC[1]) {
      throw failure('TypeError', 'INVALID_REQUEST', `${path} is not compact EM`);
    }
  }
}

function sourceLanguage(path) {
  return typeof path === 'string' ? SOURCE_LANGUAGES.get(path.slice(path.lastIndexOf('.'))) : undefined;
}

function failure(name, code, message, details = {}) {
  const error = new Error(message);
  error.name = name;
  error.code = code;
  return Object.assign(error, details);
}

function relativePath(path) {
  return typeof path === 'string' && path.length > 0 && path.length <= 240 &&
    /^[A-Za-z0-9_.\/-]+$/.test(path) &&
    path.split('/').every(part => part && part !== '.' && part !== '..');
}

function normalizeDefines(value = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    throw failure('TypeError', 'INVALID_REQUEST', 'defines must be a plain record of scalar values');
  }
  const keys = Reflect.ownKeys(value);
  if (keys.length > MAX_DEFINES) {
    throw failure('RangeError', 'INPUT_LIMIT', 'Supply at most 64 preprocessor defines');
  }
  const defines = Object.create(null);
  let total = 0;
  for (const name of keys) {
    if (typeof name !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(name)) {
      throw failure('TypeError', 'INVALID_REQUEST', 'Define names must be C identifiers of at most 64 characters');
    }
    const descriptor = Object.getOwnPropertyDescriptor(value, name);
    if (!Object.hasOwn(descriptor, 'value')) {
      throw failure('TypeError', 'INVALID_REQUEST', 'Define values must be scalar properties');
    }
    const scalar = descriptor.value;
    if (scalar !== null && scalar !== undefined &&
        typeof scalar !== 'string' && typeof scalar !== 'boolean' &&
        !(typeof scalar === 'number' && Number.isFinite(scalar))) {
      throw failure('TypeError', 'INVALID_REQUEST', 'Define values must be text, finite numbers, booleans or null');
    }
    // Keep the legacy -D convention: true/null/undefined mean a bare -DNAME.
    // All other scalar values retain their literal token spelling, including false.
    const text = scalar === true || scalar == null ? null : String(scalar);
    if (text !== null && text.length > 256) {
      throw failure('RangeError', 'INPUT_LIMIT', 'Each define value is limited to 256 bytes');
    }
    if (text !== null && /[^\x20-\x7e]/.test(text)) {
      throw failure('TypeError', 'INVALID_REQUEST', 'Define values must contain printable ASCII without line breaks');
    }
    total += 2 + name.length + (text === null ? 0 : 1 + text.length);
    if (total > MAX_DEFINE_BYTES) {
      throw failure('RangeError', 'INPUT_LIMIT', 'Preprocessor defines exceed the 16 KiB argument limit');
    }
    defines[name] = text;
  }
  return defines;
}

// A Pascal main chooses the startup. Only named C source files from the
// provider namespace join it; headers remain ordinary virtual inputs.
function normalizePascalProvider(provider, language, target, files, mains) {
  if (!provider || typeof provider !== 'object' || Array.isArray(provider) ||
      Object.keys(provider).some(key => !['schemaVersion', 'id', 'model', 'sources'].includes(key)) ||
      provider.schemaVersion !== 1 || typeof provider.id !== 'string' ||
      !/^[a-z0-9][a-z0-9._-]{0,95}$/.test(provider.id)) {
    throw failure('TypeError', 'INVALID_REQUEST', 'Expected a version 1 Pascal provider with an ID, model and sources');
  }
  const model = target === 'cpm' ? 'em22' : target;
  if (language !== 'pascal' || mains.length !== 1 ||
      !['em22', 'em44'].includes(model) || provider.model !== model) {
    throw failure('TypeError', 'INVALID_REQUEST',
      'A Pascal C provider requires one Pascal main and matching EM22 or EM44 model (EM22 for CP/M)');
  }
  const sources = provider.sources;
  if (!Array.isArray(sources) || !sources.length || sources.length > 31) {
    throw failure('TypeError', 'INVALID_REQUEST', 'List between 1 and 31 C provider sources');
  }
  const paths = [];
  const count = sources.length;
  for (let i = 0; i < count; ++i) {
    const path = sources[i];
    if (!relativePath(path) || !path.startsWith('provider/') || sourceLanguage(path) !== 'c' ||
        !Object.hasOwn(files, path)) {
      throw failure('TypeError', 'INVALID_REQUEST', 'Provider sources must name supplied .c files under provider/');
    }
    paths.push(path);
  }
  return {schemaVersion: 1, id: provider.id, model: provider.model, sources: paths};
}

// Use the original language's startup and named C support sources.
function normalizeCircuitProvider(provider, language, target, files, mains) {
  if (!provider || typeof provider !== 'object' || Array.isArray(provider) ||
      Object.keys(provider).some(key => !['schemaVersion', 'id', 'model', 'sources'].includes(key)) ||
      provider.schemaVersion !== 1 || provider.id !== 'crisplib.circuit' || provider.model !== target ||
      !['em22', 'em44'].includes(target) || !['basic', 'pascal', 'c', 'em'].includes(language) ||
      mains.length !== 1 || !Array.isArray(provider.sources) ||
      provider.sources.length < 1 || provider.sources.length > 8) {
    throw failure('TypeError', 'INVALID_REQUEST', 'Invalid CrispLib Circuit provider, language, or EM model');
  }
  const sources = [...provider.sources];
  if (new Set(sources).size !== sources.length || sources.some(path =>
    !relativePath(path) || !path.startsWith('provider/') || sourceLanguage(path) !== 'c' ||
    !Object.hasOwn(files, path) || mains.includes(path))) {
    throw failure('TypeError', 'INVALID_REQUEST', 'Circuit provider sources must name distinct supplied C files under provider/');
  }
  return {schemaVersion: 1, id: provider.id, model: target, sources};
}

function normalizeRequest(request) {
  if (!request || !request.files || typeof request.files !== 'object' ||
      Array.isArray(request.files)) {
    throw failure('TypeError', 'INVALID_REQUEST', 'files must map relative paths to source text or bytes');
  }
  const supported = new Set(['files', 'entrypoints', 'language', 'target', 'output', 'optimize', 'defines',
    'model', 'runtime', 'pascalProvider', 'circuitProvider', 'lineNumbers', 'debugSymbols']);
  for (const key of Object.keys(request)) {
    if (!supported.has(key)) {
      throw failure('TypeError', 'UNSUPPORTED_OPTION', `Unsupported compiler option: ${key}`);
    }
  }
  const target = request.target ?? 'cpm';
  if (typeof target !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(target)) {
    throw failure('RangeError', 'UNSUPPORTED_OPTION', 'target must be an ACK platform identifier');
  }
  const files = Object.create(null);
  let total = 0;
  const encoder = new TextEncoder();
  const entries = Object.entries(request.files);
  if (!entries.length || entries.length > 128) {
    throw failure('RangeError', 'INPUT_LIMIT', 'Supply between 1 and 128 source/include files');
  }
  for (const [path, contents] of entries) {
    if (!relativePath(path) || path === '__proto__') {
      throw failure('TypeError', 'INVALID_REQUEST', `Invalid source path: ${path}`);
    }
    if (typeof contents !== 'string' && !(contents instanceof Uint8Array)) {
      throw failure('TypeError', 'INVALID_REQUEST', `Expected text or Uint8Array for ${path}`);
    }
    // UTF-16 length is a lower bound for UTF-8 bytes. Check it (or the real
    // typed-array byte length) before allocating so oversized caller input
    // cannot make unbounded copies on the UI thread. Recheck encoded text.
    const length = typeof contents === 'string' ? contents.length : byteLengthOf.call(contents);
    if (length > MAX_INPUT_BYTES - total) {
      throw failure('RangeError', 'INPUT_LIMIT', 'Source input exceeds the 1 MiB limit');
    }
    // The typed-array constructor copies elements directly; unlike from(),
    // it does not execute a subclass's potentially unbounded custom iterator.
    const bytes = typeof contents === 'string' ? encoder.encode(contents) : new Uint8Array(contents);
    total += bytes.byteLength;
    if (total > MAX_INPUT_BYTES) {
      throw failure('RangeError', 'INPUT_LIMIT', 'Source input exceeds the 1 MiB limit');
    }
    files[path] = bytes;
  }
  for (const path of Object.keys(files)) {
    const parts = path.split('/');
    while (parts.length > 1) {
      parts.pop();
      if (Object.hasOwn(files, parts.join('/'))) {
        throw failure('TypeError', 'INVALID_REQUEST', 'A source path cannot also be a directory');
      }
    }
  }
  let language = request.language;
  if (language !== undefined && language !== 'em' && !LANGUAGES.has(language)) {
    throw failure('RangeError', 'UNSUPPORTED_OPTION',
      'language must be c, pascal, modula2, basic, fortran, occam, algol68, or em');
  }
  const external = language === 'em';
  if (!external && (request.model !== undefined || request.runtime !== undefined)) {
    throw failure('TypeError', 'UNSUPPORTED_OPTION', 'model and runtime apply only to language em');
  }
  const admitted = external ? emSuffix : sourceLanguage;
  // External EM may name C modules too, linked with the EM under the same
  // model and runtime. They join only when listed explicitly.
  const entrypointAdmitted = external
    ? path => emSuffix(path) || sourceLanguage(path) === 'c' : sourceLanguage;
  // A Modula-2 definition module is an auxiliary input, like a C header. Only
  // implementation/program sources become driver arguments. Explicit ordering
  // is preserved because the native driver owns compilation and linking order.
  // Without language em, .e/.k files remain auxiliary inputs as before.
  let entrypoints = request.entrypoints ?? Object.keys(files).filter(path =>
    admitted(path) && (external || language === undefined || sourceLanguage(path) === language)).sort();
  if (!Array.isArray(entrypoints) || !entrypoints.length || entrypoints.length > 32 ||
      entrypoints.some(path => !relativePath(path) || !entrypointAdmitted(path) ||
        !Object.hasOwn(files, path)) || new Set(entrypoints).size !== entrypoints.length) {
    throw failure('TypeError', 'INVALID_REQUEST', external
      ? 'entrypoints must name 1–32 distinct supplied .e or .k EM files and optional .c modules'
      : 'entrypoints must name 1–32 distinct supplied .c, .p, .pas, .mod, .bas, .f, .ocm, .8, or .a68 source files');
  }
  if (external && !entrypoints.some(emSuffix)) {
    throw failure('TypeError', 'INVALID_REQUEST', 'External EM needs at least one .e or .k entrypoint');
  }
  language ??= sourceLanguage(entrypoints[0]);
  if (!external && entrypoints.some(path => sourceLanguage(path) !== language)) {
    throw failure('TypeError', 'INVALID_REQUEST',
      'entrypoints must use one language and match the requested language');
  }
  const provider = request.pascalProvider === undefined ? null :
    normalizePascalProvider(request.pascalProvider, language, target, files, entrypoints);
  if (provider) entrypoints = [...entrypoints, ...provider.sources];
  if (provider && request.circuitProvider !== undefined) {
    throw failure('TypeError', 'INVALID_REQUEST', 'Use only one linked C provider');
  }
  const circuitProvider = request.circuitProvider === undefined ? null :
    normalizeCircuitProvider(request.circuitProvider, language, target, files, entrypoints);
  if (circuitProvider) entrypoints = [...entrypoints, ...circuitProvider.sources];
  // ACK parses a leading '-' as a driver option. Even a nested source with
  // such a basename generates a root -name.o that the linker treats as flags.
  // Auxiliary include files and hyphens elsewhere in source paths remain valid.
  if (entrypoints.some(path => path.startsWith('-') || path.split('/').at(-1).startsWith('-'))) {
    throw failure('TypeError', 'INVALID_REQUEST',
      'Entrypoint paths and basenames must not begin with a hyphen');
  }
  // The native driver writes intermediate objects by basename in its cwd.
  // Reject collisions explicitly instead of silently overwriting user inputs
  // or linking the last of two identically named translation units twice.
  const collidesWithInput = name => Object.keys(files).some(path =>
    path === name || path.startsWith(name + '/'));
  const objects = entrypoints.map(path => {
    const basename = path.split('/').at(-1);
    return basename.slice(0, basename.lastIndexOf('.')) + (provider ? '.m' : '.o');
  });
  if (new Set(objects).size !== objects.length || objects.some(collidesWithInput)) {
    throw failure('TypeError', 'INVALID_REQUEST',
      'Entrypoints need unique basenames and must not overwrite supplied ' + (provider ? '.m' : '.o') + ' files or directories');
  }
  // The target's manifest supplies the default filename and required suffix.
  // Structural checks remain synchronous so source buffers are snapshotted
  // before worker creation yields to the caller.
  const output = request.output;
  if (output !== undefined && (!relativePath(output) || output.includes('/') ||
      collidesWithInput(output))) {
    throw failure('TypeError', 'INVALID_REQUEST', 'output must be a new filename');
  }
  const optimize = request.optimize ?? 0;
  if (optimize !== 0 && optimize !== 1) {
    throw failure('RangeError', 'UNSUPPORTED_OPTION', 'Supported optimization values are 0 and 1');
  }
  if (external) normalizeExternalEm(request, files, entrypoints, target);
  const defines = normalizeDefines(request.defines);
  // lineNumbers emits LIN/FIL line information (ack -NL), which em_int line
  // stops (EM runner lineStop) need. External EM carries its own lin.
  const lineNumbers = request.lineNumbers ?? false;
  if (typeof lineNumbers !== 'boolean' || (lineNumbers && external)) {
    throw failure('TypeError', 'UNSUPPORTED_OPTION', 'lineNumbers is a boolean for source languages');
  }
  const debugSymbols = request.debugSymbols ?? false;
  if (typeof debugSymbols !== 'boolean' || (debugSymbols &&
      (language !== 'pascal' || target !== 'em44' || !lineNumbers || optimize !== 0 ||
        entrypoints.filter(path => sourceLanguage(path) === 'pascal').length !== 1))) {
    throw failure('TypeError', 'UNSUPPORTED_OPTION',
      'debugSymbols requires one EM44 Pascal entrypoint with lineNumbers: true and optimize: 0');
  }
  if (debugSymbols && entrypoints.some(path =>
    collidesWithInput(path.split('/').at(-1).replace(/\.[^.]+$/, '.k')))) {
    throw failure('TypeError', 'INVALID_REQUEST', 'Debug compilation must not overwrite supplied compact EM');
  }
  return { files, entrypoints: [...entrypoints], language, target, output, optimize, defines,
    ...(lineNumbers ? { lineNumbers } : {}),
    ...(debugSymbols ? {debugSymbols} : {}),
    ...(external ? { model: request.model, runtime: request.runtime } : {}),
    ...(provider ? {pascalProvider: provider} : {}),
    ...(circuitProvider ? {circuitProvider} : {}) };
}

/**
 * Create an ACK compiler for targets advertised by the selected package. Each compilation owns a fresh worker; its
 * termination is also the cancellation boundary for synchronous Wasm code.
 * Source buffers are copied and never detached. One job may run per facade.
 */
export function createCompiler({ baseURL = new URL('./', import.meta.url), timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const packageURL = new URL(baseURL, import.meta.url);
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0 || timeoutMs > 300000) {
    throw failure('RangeError', 'INVALID_REQUEST', 'timeoutMs must be between 0 and 300000');
  }
  let active = null;
  let disposed = false;

  return {
    async compile(request, options = {}) {
      if (disposed) throw failure('Error', 'DISPOSED', 'Compiler has been disposed');
      if (active) throw failure('Error', 'BUSY', 'This compiler already has an active job');
      const normalized = normalizeRequest(request);
      const deadline = options.timeoutMs ?? timeoutMs;
      if (!Number.isFinite(deadline) || deadline <= 0 || deadline > 300000) {
        throw failure('RangeError', 'INVALID_REQUEST', 'timeoutMs must be between 0 and 300000');
      }
      const signal = options.signal;
      if (signal != null && (typeof signal.aborted !== 'boolean' ||
          typeof signal.addEventListener !== 'function' || typeof signal.removeEventListener !== 'function')) {
        throw failure('TypeError', 'INVALID_REQUEST', 'signal must be an AbortSignal');
      }
      if (signal?.aborted) throw failure('AbortError', 'ABORTED', 'Compilation cancelled');

      return await new Promise((resolve, reject) => {
        let worker = null;
        let settled = false;
        let timer;
        const cleanup = () => {
          clearTimeout(timer);
          signal?.removeEventListener('abort', abort);
          if (worker) void worker.terminate();
          active = null;
        };
        const finish = (error, result) => {
          if (settled) return;
          settled = true;
          cleanup();
          if (error) reject(error);
          else resolve(result);
        };
        const abort = () => finish(failure('AbortError', 'ABORTED', 'Compilation cancelled'));
        active = { abort };
        signal?.addEventListener('abort', abort, { once: true });
        timer = setTimeout(() => finish(failure('TimeoutError', 'TIMEOUT',
          `Compilation exceeded ${deadline} ms`)), deadline);
        const receive = message => {
          if (settled) return;
          if (message.type === 'progress') {
            if (typeof options.onProgress === 'function') {
              try { options.onProgress(message.progress); }
              catch (error) { finish(error); }
            }
          } else if (message.type === 'result') {
            finish(null, message.result);
          } else if (message.type === 'error') {
            const { name, code, message: text, ...details } = message.error;
            finish(failure(name, code, text, details));
          }
        };
        const start = async () => {
          try {
            const workerURL = new URL('worker.mjs', packageURL);
            if (typeof globalThis.Worker === 'function') {
              worker = new globalThis.Worker(workerURL, { type: 'module' });
              worker.addEventListener('message', event => receive(event.data));
              worker.addEventListener('error', event => finish(failure('Error', 'WORKER_ERROR',
                event.message || 'Compiler worker failed to start or load')));
              worker.addEventListener('messageerror', () => finish(failure('Error', 'WORKER_ERROR', 'Invalid worker message')));
            } else {
              const { Worker } = await import('node:worker_threads');
              if (settled) return;
              worker = new Worker(workerURL, { type: 'module', execArgv: [] });
              worker.on('message', receive);
              worker.on('error', error => finish(failure('Error', 'WORKER_ERROR', error.message)));
              worker.on('exit', code => {
                if (!settled) finish(failure('Error', 'WORKER_ERROR', `Compiler worker exited before returning a result (${code})`));
              });
            }
            if (settled) { void worker.terminate(); return; }
            worker.postMessage({ type: 'compile', request: normalized, baseURL: packageURL.href });
          } catch (error) {
            finish(failure('Error', 'WORKER_ERROR', error.message));
          }
        };
        void start();
      });
    },
    dispose() {
      disposed = true;
      active?.abort();
    },
  };
}

/** Read the selected package's target/language combinations without loading Wasm. */
export async function getCompilerCapabilities({ baseURL = new URL('./', import.meta.url) } = {}) {
  const { readCompilerCapabilities } = await import('./runtime.mjs');
  return readCompilerCapabilities(new URL(baseURL, import.meta.url).href);
}

async function loadPackage(baseURL, options, load) {
  const deadline = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  if (!Number.isFinite(deadline) || deadline <= 0 || deadline > 300000) {
    throw failure('RangeError', 'INVALID_REQUEST', 'timeoutMs must be between 0 and 300000');
  }
  const signal = options.signal;
  if (signal != null && (typeof signal.aborted !== 'boolean' ||
      typeof signal.addEventListener !== 'function' || typeof signal.removeEventListener !== 'function')) {
    throw failure('TypeError', 'INVALID_REQUEST', 'signal must be an AbortSignal');
  }
  if (signal?.aborted) throw failure('AbortError', 'ABORTED', 'Package loading cancelled');
  const controller = new AbortController();
  let stop;
  const cancelled = new Promise((resolve, reject) => {
    stop = error => { controller.abort(); reject(error); };
  });
  const abort = () => stop(failure('AbortError', 'ABORTED', 'Package loading cancelled'));
  signal?.addEventListener('abort', abort, {once: true});
  const timer = setTimeout(() => stop(failure('TimeoutError', 'TIMEOUT',
    `Package loading exceeded ${deadline} ms`)), deadline);
  try {
    return await Promise.race([
      load(new URL(baseURL, import.meta.url), {signal: controller.signal}), cancelled,
    ]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
    controller.abort();
  }
}

/** Read the validated canonical manifest, including package identity and assets. */
export async function getCompilerManifest({baseURL = new URL('./', import.meta.url), ...options} = {}) {
  return loadPackage(baseURL, options, async (base, io) => {
    const {readCompilerManifest} = await import('./runtime.mjs');
    return readCompilerManifest(base, io);
  });
}

/** Warm a target's package resources without instantiating or running compiler stages. */
export async function preloadCompiler({baseURL = new URL('./', import.meta.url), target, ...options} = {}) {
  return loadPackage(baseURL, options, async (base, io) => {
    const {preloadCompilerResources} = await import('./runtime.mjs');
    return preloadCompilerResources(base, target, io);
  });
}
