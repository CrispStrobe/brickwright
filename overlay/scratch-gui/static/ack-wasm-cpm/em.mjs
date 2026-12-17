/* Run an EM22 or EM44 load image in ACK's full checked EM interpreter (em_int), with a
 * fresh worker and interpreter instance for each run. The deadline and worker
 * termination bound every run; an optional instructionLimit is a deterministic
 * em_int instruction budget (em_int -n) that ends the run as INSTRUCTION_LIMIT.
 * An optional lineStop ends the run early, as a result, at a source line event
 * (em_int -E/-B/-S); runs are deterministic, so a debugger resumes by replay. */
export const EM_LIMITS = Object.freeze({
  artifactBytes: 16 * 1024 * 1024,
  stdinBytes: 1024 * 1024,
  fileBytes: 1024 * 1024,
  files: 128,
  defaultOutputBytes: 1024 * 1024,
  maximumOutputBytes: 4 * 1024 * 1024,
  defaultTimeoutMs: 30000,
  maximumTimeoutMs: 300000,
  maximumInstructions: 1e12,
  maximumClockMs: 2147483647999,
  breakpoints: 64,
  breakpointFileBytes: 240,
  frameLocalBytes: 64,
});

const STEP_MODES = Object.freeze({into: 'i', over: 'o', out: 'u'});

export const EM_FILE_NAME = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,63}$/;
// The assembler writes VERSION from local.h and em_int checks it in rd_header().
export const EM_LOAD_IMAGE_VERSION = 3;
const RESERVED = new Set(['program.out', 'int.mess']);

/** Word and pointer sizes from an EM load image header (magic 0x0EAD), else null. */
export function emLoadImageModel(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 16 || bytes[0] !== 0xad || bytes[1] !== 0x0e) return null;
  return {word: bytes[8] | bytes[9] << 8, pointer: bytes[10] | bytes[11] << 8};
}

function failure(name, code, message, details = {}) {
  return Object.assign(new Error(message), {name, code}, details);
}

function integer(value, maximum, label) {
  if (!Number.isSafeInteger(value) || value < 1 || value > maximum) {
    throw failure('RangeError', 'INVALID_REQUEST', `${label} must be an integer from 1 to ${maximum}`);
  }
  return value;
}

function normalizeBreakpoint(point) {
  if (typeof point === 'number') return integer(point, 0x7fffffff, 'breakpoint line');
  if (!point || typeof point !== 'object' || Array.isArray(point) ||
      !Object.hasOwn(point, 'line') || !Object.hasOwn(point, 'file') ||
      Object.keys(point).some(key => key !== 'line' && key !== 'file')) {
    throw failure('TypeError', 'INVALID_REQUEST', 'A breakpoint must be a line number or a {file, line} pair');
  }
  const line = integer(point.line, 0x7fffffff, 'breakpoint line');
  const file = point.file;
  if (typeof file !== 'string' || !file.length || file.length > EM_LIMITS.breakpointFileBytes ||
      /[^\x20-\x7e]/.test(file)) {
    throw failure('TypeError', 'INVALID_REQUEST',
      `breakpoint file must contain 1–${EM_LIMITS.breakpointFileBytes} printable ASCII characters`);
  }
  return {file, line};
}

function normalizeFrameLocals(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      !Object.hasOwn(value, 'offset') || !Object.hasOwn(value, 'length') ||
      Object.keys(value).some(key => key !== 'offset' && key !== 'length')) {
    throw failure('TypeError', 'INVALID_REQUEST', 'lineStop.locals must be an {offset, length} pair');
  }
  const {offset, length} = value;
  integer(length, EM_LIMITS.frameLocalBytes, 'lineStop.locals.length');
  if (!Number.isSafeInteger(offset) || offset < -0xffffffff || offset > -length) {
    throw failure('RangeError', 'INVALID_REQUEST', 'lineStop.locals requires a negative offset and a span below the frame base');
  }
  return {offset, length};
}

function normalizeFrameArguments(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== 3 ||
      !['offset', 'length', 'extent'].every(key => Object.hasOwn(value, key))) {
    throw failure('TypeError', 'INVALID_REQUEST', 'lineStop.arguments must be an {offset, length, extent} record');
  }
  const {offset, length, extent} = value;
  integer(length, EM_LIMITS.frameLocalBytes, 'lineStop.arguments.length');
  integer(extent, 0xffffffff, 'lineStop.arguments.extent');
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > extent - length) {
    throw failure('RangeError', 'INVALID_REQUEST', 'lineStop.arguments must lie within the declared argument extent');
  }
  return {offset, length, extent};
}

/* {after, breakpoints, step, frame, locals}: stop at the first line event (one
 * executed LIN or LNI; an immediate repeat of the same line is not a new
 * event) after `after` events that is a breakpoint line or
 * satisfies the step: into any frame, over the same or an outer frame, out of
 * it. `frame` is the Local Base a previous stop reported. */
function lineStopOptions(value) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw failure('TypeError', 'INVALID_REQUEST', 'lineStop must be an object');
  }
  for (const key of Object.keys(value)) {
    if (!['after', 'breakpoints', 'step', 'frame', 'locals', 'arguments'].includes(key)) {
      throw failure('TypeError', 'UNSUPPORTED_OPTION', `Unsupported lineStop option: ${key}`);
    }
  }
  const after = value.after ?? 0;
  if (!Number.isSafeInteger(after) || after < 0 || after > EM_LIMITS.maximumInstructions) {
    throw failure('RangeError', 'INVALID_REQUEST', 'lineStop.after must be a non-negative integer');
  }
  const breakpoints = value.breakpoints ?? [];
  if (!Array.isArray(breakpoints) || breakpoints.length > EM_LIMITS.breakpoints) {
    throw failure('RangeError', 'INVALID_REQUEST', `Supply at most ${EM_LIMITS.breakpoints} breakpoints`);
  }
  const step = value.step ?? null;
  if (step !== null && !Object.hasOwn(STEP_MODES, step)) {
    throw failure('TypeError', 'INVALID_REQUEST', 'lineStop.step must be into, over or out');
  }
  const frame = value.frame ?? null;
  if ((step === 'over' || step === 'out') !== (frame !== null) ||
      frame !== null && (!Number.isSafeInteger(frame) || frame < 0 || frame > 0xffffffff)) {
    throw failure('TypeError', 'INVALID_REQUEST', 'lineStop.frame is required exactly for step over and out');
  }
  if (!step && !breakpoints.length) {
    throw failure('TypeError', 'INVALID_REQUEST', 'lineStop needs breakpoints or a step');
  }
  const points = [];
  for (let i = 0; i < breakpoints.length; i++) points.push(normalizeBreakpoint(breakpoints[i]));
  const locals = value.locals === undefined ? null : normalizeFrameLocals(value.locals);
  const args = value.arguments === undefined ? null : normalizeFrameArguments(value.arguments);
  return {after, breakpoints: points, step, frame, locals, ...(args ? {arguments: args} : {})};
}

/** em_int options for a normalized lineStop. */
export function lineStopArguments(lineStop) {
  if (!lineStop) return [];
  const {after, breakpoints, step, frame, locals, arguments: args} = lineStop;
  const points = breakpoints.map(point =>
    typeof point === 'number' ? '-B' + point : `-B${point.line}:${point.file}`);
  return ['-E' + after, ...new Set(points),
    ...(step ? ['-S' + STEP_MODES[step] + (frame ?? '')] : []),
    ...(locals ? [`-V${-locals.offset}:${locals.length}`] : []),
    ...(args ? [`-A${args.offset}:${args.length}:${args.extent}`] : [])];
}

function deadline(value) {
  if (!Number.isFinite(value) || value <= 0 || value > EM_LIMITS.maximumTimeoutMs) {
    throw failure('RangeError', 'INVALID_REQUEST', 'timeoutMs must be greater than zero and at most 300000');
  }
  return value;
}

function normalize(request) {
  if (!request || typeof request !== 'object' || Array.isArray(request)) {
    throw failure('TypeError', 'INVALID_REQUEST', 'Supply an EM run request');
  }
  const supported = new Set(['artifact', 'stdin', 'args', 'files', 'maxOutputBytes', 'instructionLimit', 'lineStop', 'clockMs']);
  for (const key of Object.keys(request)) {
    if (!supported.has(key)) throw failure('TypeError', 'UNSUPPORTED_OPTION', `Unsupported runner option: ${key}`);
  }
  const source = request.artifact;
  if (!(source instanceof Uint8Array)) {
    throw failure('TypeError', 'INVALID_REQUEST', 'artifact must be a Uint8Array');
  }
  if (!source.length || source.length > EM_LIMITS.artifactBytes) {
    throw failure('RangeError', 'INPUT_LIMIT', `EM load image must contain 1–${EM_LIMITS.artifactBytes} bytes`);
  }
  // Validate the exact bytes that will be sent to the worker. Buffer.slice()
  // aliases its input, and the caller can supply a shared backing store.
  const artifact = Uint8Array.from(source);
  const sizes = emLoadImageModel(artifact);
  if (!sizes) throw failure('TypeError', 'INVALID_REQUEST', 'artifact is not an EM load image');
  const header = new DataView(artifact.buffer);
  if (header.getUint16(4, true) !== 0) {
    throw failure('TypeError', 'INVALID_REQUEST', 'EM load image contains unresolved references');
  }
  const version = header.getUint16(6, true);
  if (version !== EM_LOAD_IMAGE_VERSION) {
    throw failure('RangeError', 'UNSUPPORTED_IMAGE_VERSION',
      `EM load image version ${version} is unsupported; expected ${EM_LOAD_IMAGE_VERSION}`);
  }
  const {word, pointer} = sizes;
  if (word !== pointer || (word !== 2 && word !== 4)) {
    throw failure('RangeError', 'UNSUPPORTED_OPTION',
      `EM load image is ${word}/${pointer}; this runner supports EM22 (2/2) and EM44 (4/4)`);
  }
  const lineStop = lineStopOptions(request.lineStop);
  if (lineStop?.arguments && word !== 4) {
    throw failure('RangeError', 'UNSUPPORTED_OPTION', 'Argument inspection requires an EM44 image');
  }
  // rd_header() reads eight 16-bit fields and eight pointer-sized fields.
  if (artifact.length < 16 + 8 * pointer) {
    throw failure('TypeError', 'INVALID_REQUEST', 'EM load image header is truncated');
  }
  const input = request.stdin ?? new Uint8Array();
  if (typeof input !== 'string' && !(input instanceof Uint8Array)) {
    throw failure('TypeError', 'INVALID_REQUEST', 'stdin must be text or a Uint8Array');
  }
  // Reject oversized inputs before allocating a copy. UTF-8 may use more than
  // one byte per code unit, so encoded text also needs the byte-length check.
  if (input.length > EM_LIMITS.stdinBytes) throw failure('RangeError', 'INPUT_LIMIT', 'stdin exceeds 1 MiB');
  const stdin = typeof input === 'string' ? new TextEncoder().encode(input) : Uint8Array.from(input);
  if (stdin.length > EM_LIMITS.stdinBytes) throw failure('RangeError', 'INPUT_LIMIT', 'stdin exceeds 1 MiB');
  const args = request.args ?? [];
  if (!Array.isArray(args) || args.length > 32 || args.some(value =>
    typeof value !== 'string' || !/^[\x20-\x7e]*$/.test(value)) || args.join(' ').length > 4096) {
    throw failure('TypeError', 'INVALID_REQUEST', 'args must be at most 32 printable ASCII strings of 4096 bytes in total');
  }
  const suppliedFiles = request.files ?? {};
  if (typeof suppliedFiles !== 'object' || suppliedFiles === null || Array.isArray(suppliedFiles)) {
    throw failure('TypeError', 'INVALID_REQUEST', 'files must map flat filenames to Uint8Array values');
  }
  const entries = Object.entries(suppliedFiles);
  if (entries.length > EM_LIMITS.files) throw failure('RangeError', 'INPUT_LIMIT', 'Too many input files');
  const files = Object.create(null);
  let fileBytes = 0;
  for (const [name, contents] of entries) {
    const normalized = name;
    if (!EM_FILE_NAME.test(name) || RESERVED.has(name) || Object.hasOwn(files, normalized)) {
      throw failure('TypeError', 'INVALID_REQUEST', 'Use distinct flat filenames; program.out and int.mess are reserved');
    }
    if (!(contents instanceof Uint8Array)) throw failure('TypeError', 'INVALID_REQUEST', `Expected Uint8Array for ${name}`);
    fileBytes += contents.length;
    if (fileBytes > EM_LIMITS.fileBytes) throw failure('RangeError', 'INPUT_LIMIT', 'Input files exceed 1 MiB');
    files[normalized] = Uint8Array.from(contents);
  }
  const {clockMs} = request;
  if (clockMs !== undefined && (!Number.isSafeInteger(clockMs) || clockMs < 0 || clockMs > EM_LIMITS.maximumClockMs)) {
    throw failure('RangeError', 'INVALID_REQUEST',
      `clockMs must be a whole number of UTC milliseconds from 0 to ${EM_LIMITS.maximumClockMs}`);
  }
  return {
    artifact, model: `em${word}${pointer}`, stdin, args: [...args], files, clockMs,
    maxOutputBytes: integer(request.maxOutputBytes ?? EM_LIMITS.defaultOutputBytes,
      EM_LIMITS.maximumOutputBytes, 'maxOutputBytes'),
    instructionLimit: request.instructionLimit === undefined ? null
      : integer(request.instructionLimit, EM_LIMITS.maximumInstructions, 'instructionLimit'),
    lineStop,
  };
}

/** Buffered console input/output and an ephemeral flat working directory. No
 * host directories or environment are exposed. Guest nonzero exits are results,
 * and so is a requested line stop (result.lineStop; null when the program ended
 * first, exitCode null when it stopped);
 * host limits (including INSTRUCTION_LIMIT when request.instructionLimit EM
 * instructions have run), interpreter failures and cancellation are errors. Error
 * stdout/stderr, when present, are Uint8Array values like result streams.
 */
export function createEmRunner({
  baseURL = new URL('./', import.meta.url), timeoutMs = EM_LIMITS.defaultTimeoutMs, expectedManifestSha256,
} = {}) {
  const packageURL = new URL(baseURL, import.meta.url);
  deadline(timeoutMs);
  if (expectedManifestSha256 !== undefined && (typeof expectedManifestSha256 !== 'string' ||
      !/^[0-9a-f]{64}$/.test(expectedManifestSha256))) {
    throw failure('TypeError', 'INVALID_REQUEST', 'expectedManifestSha256 must be a lowercase SHA-256 digest');
  }
  let active = null;
  let disposed = false;
  return {
    async run(request, options = {}) {
      if (disposed) throw failure('Error', 'DISPOSED', 'EM runner has been disposed');
      if (active) throw failure('Error', 'BUSY', 'This runner already has an active job');
      const normalized = normalize(request);
      const timeout = deadline(options.timeoutMs ?? timeoutMs);
      const onStdout = options.onStdout;
      if (onStdout != null && typeof onStdout !== 'function') {
        throw failure('TypeError', 'INVALID_REQUEST', 'onStdout must be a function');
      }
      const signal = options.signal;
      if (signal != null && (typeof signal.aborted !== 'boolean' ||
          typeof signal.addEventListener !== 'function' || typeof signal.removeEventListener !== 'function')) {
        throw failure('TypeError', 'INVALID_REQUEST', 'signal must be an AbortSignal');
      }
      if (signal?.aborted) throw failure('AbortError', 'ABORTED', 'EM execution cancelled');
      return await new Promise((resolve, reject) => {
        let worker = null;
        let settled = false;
        let timer;
        const finish = (error, result) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          signal?.removeEventListener('abort', abort);
          if (worker) void worker.terminate();
          active = null;
          if (error) reject(error);
          else resolve(result);
        };
        const abort = () => finish(failure('AbortError', 'ABORTED', 'EM execution cancelled'));
        active = {abort};
        signal?.addEventListener('abort', abort, {once: true});
        timer = setTimeout(() => finish(failure('TimeoutError', 'TIMEOUT', `EM execution exceeded ${timeout} ms`)), timeout);
        const receive = message => {
          if (settled) return;
          if (message.type === 'progress') {
            if (typeof options.onProgress === 'function') {
              try { options.onProgress(message.progress); }
              catch (error) { finish(error); }
            }
          } else if (message.type === 'stdout' && onStdout) {
            try { onStdout(message.bytes); }
            catch (error) { finish(error); }
          } else if (message.type === 'result') finish(null, message.result);
          else if (message.type === 'error') {
            const {name, code, message: text, ...details} = message.error;
            finish(failure(name, code, text, details));
          }
        };
        const start = async () => {
          try {
            const workerURL = new URL('em-worker.mjs', packageURL);
            if (typeof globalThis.Worker === 'function') {
              worker = new globalThis.Worker(workerURL, {type: 'module'});
              worker.addEventListener('message', event => receive(event.data));
              worker.addEventListener('error', event => finish(failure('Error', 'WORKER_ERROR', event.message)));
              worker.addEventListener('messageerror', () => finish(failure('Error', 'WORKER_ERROR', 'Invalid worker message')));
            } else {
              const {Worker} = await import('node:worker_threads');
              if (settled) return;
              worker = new Worker(workerURL, {type: 'module', execArgv: []});
              worker.on('message', receive);
              worker.on('error', error => finish(failure('Error', 'WORKER_ERROR', error.message)));
              worker.on('exit', code => {
                if (!settled) finish(failure('Error', 'WORKER_ERROR', `EM worker exited before returning a result (${code})`));
              });
            }
            if (settled) { void worker.terminate(); return; }
            worker.postMessage({type: 'run', request: {...normalized, expectedManifestSha256},
              baseURL: packageURL.href, streamStdout: Boolean(onStdout)});
          } catch (error) { finish(failure('Error', 'WORKER_ERROR', error.message)); }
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
