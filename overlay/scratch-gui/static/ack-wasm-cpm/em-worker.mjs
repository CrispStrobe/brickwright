import {runEm} from './em-runtime.mjs';

let send;
let listen;
if (typeof globalThis.postMessage === 'function') {
  send = (message, transfer = []) => globalThis.postMessage(message, transfer);
  listen = handler => globalThis.addEventListener('message', event => handler(event.data));
} else {
  const {parentPort} = await import('node:worker_threads');
  send = (message, transfer = []) => parentPort.postMessage(message, transfer);
  listen = handler => parentPort.on('message', handler);
}

let started = false;
listen(async message => {
  if (started || message.type !== 'run') return;
  started = true;
  try {
    const result = await runEm(message.baseURL, message.request,
      progress => send({type: 'progress', progress}),
      // A host limit ends the run at once; the parent then terminates this worker.
      error => send({type: 'error', error: {name: error.name, code: error.code, message: error.message}}),
      message.streamStdout ? bytes => send({type: 'stdout', bytes}, [bytes.buffer]) : undefined);
    const transfer = [result.stdout.buffer, result.stderr.buffer,
      ...Object.values(result.files).map(bytes => bytes.buffer)];
    send({type: 'result', result}, transfer);
  } catch (error) {
    const stop = error.instructionsExecuted === undefined ? {} :
      {instructionsExecuted: error.instructionsExecuted, nextPC: error.nextPC};
    send({type: 'error', error: {
      ...stop, name: error.name || 'Error', code: error.code || 'HOST_ERROR',
      message: error.message || String(error),
      stdout: error.stdout, stderr: error.stderr,
      exitCode: error.exitCode,
    }});
  }
});
