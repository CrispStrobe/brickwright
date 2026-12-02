/* Legacy {id, request} worker messages delegate to the canonical facade.
 * Optional messages: {type:'cancel', id}, {type:'dispose', id}.
 * Compile messages accept options:{timeoutMs} and progress:true. Lifecycle
 * failures have both a structured error and the legacy unsuccessful result.
 */
import {createCompiler} from './ack-i51.mjs';

let send, listen;
if (typeof globalThis.postMessage === 'function') {
  send = message => globalThis.postMessage(message);
  listen = handler => globalThis.addEventListener('message', event => handler(event.data));
} else {
  const {parentPort} = await import('node:worker_threads');
  send = message => parentPort.postMessage(message);
  listen = handler => parentPort.on('message', handler);
}

let pendingCompiler;
let disposed = false;
const active = new Map();
const failure = (name, code, message) => Object.assign(new Error(message), {name, code});
function getCompiler() {
  pendingCompiler ??= createCompiler({baseURL: new URL('./', import.meta.url)}).then(compiler => {
    if (disposed) compiler.dispose();
    return compiler;
  });
  return pendingCompiler;
}

function failed(id, error, request = {}) {
  const message = error?.message || String(error);
  const detail = {name: error?.name || 'Error', code: error?.code || 'HOST_ERROR', message};
  const platform = request?.platform ?? 'stc12';
  send({id, error: detail, result: {
    success: false, hex: '', base64: '', bytes: 0, filename: '',
    errors: [{line: 0, message}], log: message, diagnostics: message,
    toolchain: 'ack', platform, language: request?.language ?? 'c',
    stages: [], elapsedMs: 0, exitCode: null, ...detail,
  }});
}

async function ready(signal) {
  if (signal.aborted) throw signal.reason;
  let abort;
  const cancelled = new Promise((resolve, reject) => {
    abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, {once: true});
  });
  try { return await Promise.race([getCompiler(), cancelled]); }
  finally { signal.removeEventListener('abort', abort); }
}

listen(async message => {
  const {id, request} = message ?? {};
  const type = message?.type ?? 'compile';
  if (type === 'cancel') {
    active.get(id)?.abort(failure('AbortError', 'ABORTED', 'Compilation cancelled'));
    return;
  }
  if (type === 'dispose') {
    disposed = true;
    for (const controller of active.values()) {
      controller.abort(failure('AbortError', 'ABORTED', 'Compilation cancelled'));
    }
    if (pendingCompiler) void pendingCompiler.then(compiler => compiler.dispose(), () => {});
    send({id, type: 'disposed'});
    return;
  }
  if (type !== 'compile') {
    failed(id, failure('TypeError', 'INVALID_REQUEST', 'Unknown worker message type'), request);
    return;
  }
  if (disposed || active.has(id)) {
    failed(id, failure('Error', disposed ? 'DISPOSED' : 'BUSY',
      disposed ? 'Compiler has been disposed' : 'Request id is already active'), request);
    return;
  }
  const options = message?.options ?? {};
  const deadline = options.timeoutMs ?? 30000;
  if (!options || typeof options !== 'object' || Array.isArray(options) ||
      Object.keys(options).some(key => key !== 'timeoutMs') ||
      !Number.isFinite(deadline) || deadline <= 0 || deadline > 300000) {
    failed(id, failure('TypeError', 'INVALID_REQUEST', 'Worker options accept timeoutMs between 0 and 300000'), request);
    return;
  }
  const controller = new AbortController();
  active.set(id, controller);
  const started = performance.now();
  const timer = setTimeout(() => controller.abort(failure('TimeoutError', 'TIMEOUT',
    `Compilation exceeded ${deadline} ms`)), deadline);
  try {
    const compiler = await ready(controller.signal);
    const result = await compiler.compile(request, {
      signal: controller.signal,
      timeoutMs: Math.max(1, deadline - (performance.now() - started)),
      ...(message.progress === true ? {onProgress: progress => send({id, type: 'progress', progress})} : {}),
    });
    send({id, result});
  } catch (error) {
    failed(id, controller.signal.aborted ? controller.signal.reason : error, request);
  } finally {
    clearTimeout(timer);
    active.delete(id);
  }
});
