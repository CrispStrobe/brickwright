/* ACK hosted compiler facade. No compiler work runs on the UI thread. */
const DEFAULT_TIMEOUT_MS = 30000;
const MAX_INPUT_BYTES = 1024 * 1024;
const SOURCE_LANGUAGES = new Map([
  ['.c', 'c'], ['.p', 'pascal'], ['.pas', 'pascal'],
  ['.mod', 'modula2'], ['.bas', 'basic'],
]);
const LANGUAGES = new Set(SOURCE_LANGUAGES.values());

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

function normalizeRequest(request) {
  if (!request || !request.files || typeof request.files !== 'object' ||
      Array.isArray(request.files)) {
    throw failure('TypeError', 'INVALID_REQUEST', 'files must map relative paths to source text or bytes');
  }
  const supported = new Set(['files', 'entrypoints', 'language', 'target', 'output', 'optimize']);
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
    const bytes = typeof contents === 'string' ? encoder.encode(contents) : Uint8Array.from(contents);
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
  if (language !== undefined && !LANGUAGES.has(language)) {
    throw failure('RangeError', 'UNSUPPORTED_OPTION',
      'language must be c, pascal, modula2, or basic');
  }
  // A Modula-2 definition module is an auxiliary input, like a C header. Only
  // implementation/program sources become driver arguments. Explicit ordering
  // is preserved because the native driver owns compilation and linking order.
  const entrypoints = request.entrypoints ?? Object.keys(files).filter(path =>
    sourceLanguage(path) && (language === undefined || sourceLanguage(path) === language)).sort();
  if (!Array.isArray(entrypoints) || !entrypoints.length || entrypoints.length > 32 ||
      entrypoints.some(path => !relativePath(path) || !sourceLanguage(path) ||
        !Object.hasOwn(files, path)) || new Set(entrypoints).size !== entrypoints.length) {
    throw failure('TypeError', 'INVALID_REQUEST',
      'entrypoints must name 1–32 distinct supplied .c, .p, .pas, .mod, or .bas source files');
  }
  language ??= sourceLanguage(entrypoints[0]);
  if (entrypoints.some(path => sourceLanguage(path) !== language)) {
    throw failure('TypeError', 'INVALID_REQUEST',
      'entrypoints must use one language and match the requested language');
  }
  // The native driver writes intermediate objects by basename in its cwd.
  // Reject collisions explicitly instead of silently overwriting user inputs
  // or linking the last of two identically named translation units twice.
  const collidesWithInput = name => Object.keys(files).some(path =>
    path === name || path.startsWith(name + '/'));
  const objects = entrypoints.map(path => {
    const basename = path.split('/').at(-1);
    return basename.slice(0, basename.lastIndexOf('.')) + '.o';
  });
  if (new Set(objects).size !== objects.length || objects.some(collidesWithInput)) {
    throw failure('TypeError', 'INVALID_REQUEST',
      'Entrypoints need unique basenames and must not overwrite supplied .o files or directories');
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
  return { files, entrypoints: [...entrypoints], language, target, output, optimize };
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
              worker.addEventListener('error', event => finish(failure('Error', 'WORKER_ERROR', event.message)));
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
