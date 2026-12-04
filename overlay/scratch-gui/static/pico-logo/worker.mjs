// Copyright 2026 CrispStrobe contributors. MIT; see LICENSE.
import {PROTOCOL, normalizeLimits, byteLength, RunChannel} from './protocol.mjs';

let state = 'new';
let generation = 0;
let limits;
let module;
let current = null;
let lastRequestId = 0;
const encoder = new TextEncoder();
const pin = {version: '4.0.23', revision: '7a5d93b50f6a3a35e85a0d2fc9e667b8498e6aed'};

async function readLocal(path, limit) {
  const response = await fetch(new URL(path, import.meta.url), {cache: 'no-cache'});
  if (!response.ok) throw new Error(path + ' is missing (HTTP ' + response.status + ')');
  const chunks = [];
  let size = 0;
  const reader = response.body.getReader();
  try {
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) throw new Error(path + ' exceeds its package size limit');
      chunks.push(value);
    }
  } catch (error) { await reader.cancel(); throw error; }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes;
}
async function checkHash(bytes, record) {
  if (!record || record.size !== bytes.byteLength || !/^[0-9a-f]{64}$/.test(record.sha256)) {
    throw new Error('Invalid local runtime inventory');
  }
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const hex = [...digest].map(n => n.toString(16).padStart(2, '0')).join('');
  if (hex !== record.sha256) throw new Error(record.path + ' does not match the pinned build receipt');
}
function write(nativeRunId, kind, bytes) {
  if (!current || current.channel.identity.nativeRunId !== nativeRunId ||
    !['stdout', 'stderr'].includes(kind)) return false;
  const text = current.decoders[kind].decode(bytes, {stream: true});
  return appendText(kind, text);
}
function appendText(kind, text) {
  // Leave room for JSON escaping and envelope overhead, including tiny test batches.
  const length = Math.max(16, Math.floor((limits.batchBytes - 256) / 8));
  for (let offset = 0; offset < text.length;) {
    let end = Math.min(text.length, offset + length);
    // Keep a surrogate pair in one event so UTF-8 accounting is independent.
    if (end < text.length && /[\uD800-\uDBFF]/.test(text[end - 1])) end--;
    const part = text.slice(offset, end);
    if (!current.channel.append({kind, text: part, bytes: byteLength(part)})) return false;
    offset = end;
  }
  return true;
}
async function initialize(message) {
  state = 'loading';
  generation = message.generation;
  try {
    limits = normalizeLimits(message.limits);
    const build = JSON.parse(new TextDecoder().decode(await readLocal('./runtime/build.json', 2097152)));
    if (build.schema !== 'pico-logo-wasm-build-v1' || build.toolchain?.version !== pin.version ||
      build.toolchain?.revision !== pin.revision || !Array.isArray(build.outputs) || build.outputs.length !== 2) {
      throw new Error('Unsupported or unpinned local WASM package');
    }
    const loader = await readLocal('./runtime/pico-logo.mjs', 2097152);
    const wasm = await readLocal('./runtime/pico-logo.wasm', 16777216);
    await checkHash(loader, build.outputs.find(x => x.path === 'pico-logo.mjs'));
    await checkHash(wasm, build.outputs.find(x => x.path === 'pico-logo.wasm'));
    // Package verification authenticates files against an external archive hash.
    // These local checks detect missing/partial updates; they are not server authentication.
    const factory = (await import('./runtime/pico-logo.mjs')).default;
    module = await factory({
      wasmBinary: wasm,
      logoBegin(nativeRunId) {
        if (!current) throw new Error('Native run has no request owner');
        current.channel.begin(nativeRunId);
      },
      logoWrite: write,
      logoTurtle(nativeRunId, event) {
        return !!current && current.channel.identity.nativeRunId === nativeRunId &&
          current.channel.append({kind: 'turtle', event});
      },
      logoEnd(result) {
        if (!current || current.channel.identity.nativeRunId !== result.nativeRunId) throw new Error('Native result identity mismatch');
        current.result = result;
      },
      print() { throw new Error('Unexpected untagged stdout'); },
      printErr() { /* Emscripten exceptions become the explicit failure below. */ },
    });
    if (!module._logo_wasm_create(limits.outputBytes, limits.maxPolls, limits.maxElapsedMs, limits.turtleEvents)) {
      throw new Error('Could not allocate the native Logo session');
    }
    state = 'ready';
    self.postMessage({protocol: PROTOCOL, type: 'ready', generation, requestId: 0, nativeRunId: null});
  } catch (error) {
    state = 'failed';
    self.postMessage({protocol: PROTOCOL, type: 'fatal', generation, requestId: 0, nativeRunId: null,
      message: ('Local Logo package could not load: ' + String(error.message)).slice(0, 512)});
  }
}
function allocate(text) {
  const bytes = encoder.encode(text);
  const pointer = module._malloc(bytes.length + 1);
  if (!pointer) throw new Error('WASM memory allocation failed');
  module.HEAPU8.set(bytes, pointer);
  module.HEAPU8[pointer + bytes.length] = 0;
  return {pointer, length: bytes.length};
}
function execute(message) {
  state = 'busy';
  lastRequestId = message.requestId;
  current = {
    channel: new RunChannel(limits, {generation, requestId: message.requestId, nativeRunId: null}, value => self.postMessage(value)),
    decoders: {stdout: new TextDecoder(), stderr: new TextDecoder()}, result: null,
  };
  let source, input;
  try {
    if (typeof message.source !== 'string' || typeof message.input !== 'string' ||
      message.source.length > limits.sourceBytes || byteLength(message.source) > limits.sourceBytes ||
      message.input.length > limits.inputBytes || byteLength(message.input) > limits.inputBytes ||
      message.source.includes('\0') || message.input.includes('\0')) throw new Error('Invalid or oversized source/input');
    source = allocate(message.source);
    input = allocate(message.input);
    const nativeStatus = module._logo_wasm_eval(source.pointer, source.length, input.pointer, input.length);
    if (!current.result || current.result.status !== nativeStatus) throw new Error('Missing native result');
    for (const kind of ['stdout', 'stderr']) appendText(kind, current.decoders[kind].decode());
    const result = current.result;
    let status = ['ok', 'error', 'cancelled', 'limit', 'error', 'error', 'error'][nativeStatus] || 'error';
    if (result.turtleLimit || result.inputLimit) status = 'limit';
    current.channel.finish({status, nativeStatus, polls: result.polls, outputBytes: result.outputBytes,
      turtleEvents: result.turtleEvents, reason: result.inputLimit ? 'input-line' : result.turtleLimit ? 'turtle-events' : status === 'limit' ? 'native-budget' : undefined});
    state = 'ready';
  } catch (error) {
    state = 'failed';
    const messageText = String(error.message).slice(0, 512);
    if (current.channel.identity.nativeRunId) {
      current.channel.finish({status: 'error', reason: 'worker-exception', message: messageText, retireWorker: true});
    } else {
      self.postMessage({protocol: PROTOCOL, type: 'failure', generation, requestId: message.requestId,
        nativeRunId: null, message: messageText});
    }
  } finally {
    if (source) module._free(source.pointer);
    if (input) module._free(input.pointer);
    current = null;
  }
}
self.addEventListener('message', event => {
  const message = event.data;
  if (!message || message.protocol !== PROTOCOL) return;
  if (state === 'new' && message.type === 'init' && Number.isSafeInteger(message.generation) && message.generation > 0) {
    void initialize(message);
  } else if (state === 'ready' && message.type === 'run' && message.generation === generation &&
    Number.isSafeInteger(message.requestId) && message.requestId > lastRequestId) {
    execute(message);
  }
});
