import { runCompilation } from './runtime.mjs';

let send;
let listen;
if (typeof globalThis.postMessage === 'function') {
  send = (message, transfer = []) => globalThis.postMessage(message, transfer);
  listen = handler => globalThis.addEventListener('message', event => handler(event.data));
} else {
  const { parentPort } = await import('node:worker_threads');
  send = (message, transfer = []) => parentPort.postMessage(message, transfer);
  listen = handler => parentPort.on('message', handler);
}

let started = false;
listen(async message => {
  if (started || message.type !== 'compile') return;
  started = true;
  try {
    const result = await runCompilation(message.baseURL, message.request,
      progress => send({ type: 'progress', progress }));
    const transfer = [result.artifact.buffer];
    if (result.debugSymbols) transfer.push(result.debugSymbols.compactEm.buffer);
    send({ type: 'result', result }, transfer);
  } catch (error) {
    send({ type: 'error', error: {
      name: error.name || 'Error', code: error.code || 'HOST_ERROR',
      message: error.message || String(error), exitCode: error.exitCode,
      language: error.language ?? message.request.language,
      target: error.target ?? message.request.target,
      stdout: error.stdout || '', stderr: error.stderr || '',
      diagnostics: error.diagnostics || '', stages: error.stages || [],
    } });
  }
});
