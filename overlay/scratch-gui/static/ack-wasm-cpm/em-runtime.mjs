/* Internal isolated worker host for ACK's full checked EM interpreter. */
import {EM_FILE_NAME, EM_LIMITS, lineStopArguments} from './em.mjs';
import {assetURL, loadFactory, readBytes, sha256, verifiedAsset} from './cpm-runtime.mjs';

const INTERPRETER = '/ack/lib/ack/em_int';
const IMAGE = 'program.out';

function failure(code, message, details = {}) {
  return Object.assign(new Error(message), {name: 'EmHostError', code}, details);
}

function snapshotFiles(FS) {
  const files = Object.create(null);
  let total = 0;
  const names = FS.readdir('/work').filter(name => name !== '.' && name !== '..' && name !== IMAGE).sort();
  if (names.length > EM_LIMITS.files + 1) throw failure('FILE_LIMIT', 'EM working directory exceeds 128 files');
  for (const name of names) {
    const path = '/work/' + name;
    if (!FS.isFile(FS.stat(path).mode)) throw failure('FILE_PATH', 'EM program created a non-regular file');
    if (!EM_FILE_NAME.test(name)) throw failure('FILE_PATH', 'EM program created an unsupported filename');
    files[name] = FS.readFile(path);
    total += files[name].length;
    if (total > EM_LIMITS.fileBytes + EM_LIMITS.maximumOutputBytes) {
      throw failure('FILE_LIMIT', 'EM working directory exceeds its storage limit');
    }
  }
  return files;
}

/* onFatal reports a host limit immediately, so the parent can terminate the
 * worker even if the guest ignores the resulting write error. */
export async function runEm(base, request, onProgress = () => {}, onFatal = () => {}, onStdout) {
  const started = performance.now();
  const baseURL = new URL(base);
  const manifestBytes = await readBytes(new URL('manifest.json', baseURL));
  let manifest;
  try { manifest = JSON.parse(new TextDecoder().decode(manifestBytes)); }
  catch { throw failure('PACKAGE_ERROR', 'Invalid runner package manifest'); }
  const stage = manifest?.stages?.[INTERPRETER];
  if (manifest?.schemaVersion !== 1 || !stage || !Array.isArray(manifest.files)) {
    throw failure('PACKAGE_ERROR', 'Package does not provide the full EM interpreter');
  }
  onProgress({event: 'loading', stage: 'em_int'});
  const [moduleBytes, wasmBinary, manifestSha256] = await Promise.all([
    verifiedAsset(stage.module, manifest, baseURL),
    verifiedAsset(stage.wasm, manifest, baseURL),
    sha256(manifestBytes),
  ]);
  const factory = await loadFactory(moduleBytes);
  const stdout = [];
  const stderr = [];
  // The interpreter runs synchronously. Send directly from its stdout writes
  // so a line remains observable even if the guest then spins indefinitely.
  let delivered = 0;
  let shortLines = 0;
  let nextLineFlush = 0;
  const flushStdout = () => {
    if (onStdout && delivered < stdout.length) {
      const bytes = Uint8Array.from(stdout.slice(delivered));
      delivered = stdout.length;
      onStdout(bytes);
    }
  };
  let outputBytes = 0;
  let inputPosition = 0;
  let trapped = null;
  let instructionStop = null;
  let lineStop = null;
  const capture = destination => byte => {
    if (byte === undefined || byte === null) return;
    if (outputBytes === request.maxOutputBytes) {
      if (!trapped) {
        trapped = failure('OUTPUT_LIMIT', `EM console output exceeded ${request.maxOutputBytes} bytes`);
        flushStdout();
        onFatal(trapped);
      }
      throw trapped;
    }
    outputBytes++;
    destination.push(byte & 255);
    if (destination === stdout && onStdout) {
      if (stdout.length - delivered >= 4096) flushStdout();
      else if (byte === 10 && (shortLines < 16 || performance.now() >= nextLineFlush)) {
        shortLines++;
        nextLineFlush = performance.now() + 32;
        flushStdout();
      }
    }
  };
  let initialized = false;
  const module = await factory({
    noInitialRun: true, wasmBinary,
    locateFile: name => assetURL(name, baseURL).href,
    thisProgram: 'em_int',
    // New interpreter builds poll from their dispatch loop. The worker cannot
    // run JS timers while a guest spins inside the synchronous Wasm call.
    onStdoutPoll: onStdout && (() => {
      if (delivered === stdout.length) return;
      const now = performance.now();
      if (now >= nextLineFlush) {
        nextLineFlush = now + 32;
        flushStdout();
      }
    }),
    stdin: () => inputPosition < request.stdin.length ? request.stdin[inputPosition++] : null,
    stdout: capture(stdout), stderr: capture(stderr),
    onRuntimeInitialized() { initialized = true; },
    // Called by em_int itself (never by the guest) when its -n budget is spent.
    onInstructionLimit(instructionsExecuted, nextPC) {
      // Older interpreter modules signal the stop without supplying details.
      instructionStop = instructionsExecuted === undefined ? {} : {instructionsExecuted, nextPC};
    },
    // Called by em_int itself (never by the guest) at a requested -E/-B/-S stop.
    onLineStop(stop) {
      lineStop = {events: stop.events, instructionsExecuted: stop.instructionsExecuted, line: stop.line,
        file: stop.file, frame: stop.frame, nextPC: stop.nextPC};
    },
    preRun: [instance => {
      // Do not expose host environment values to the guest program.
      for (const key of Object.keys(instance.ENV)) instance.ENV[key] = undefined;
      Object.assign(instance.ENV, {PATH: '/', HOME: '/work', LANG: 'C'});
    }],
  });
  if (!initialized) throw failure('PACKAGE_ERROR', 'EM interpreter did not initialize');
  module.FS.mkdir('/work');
  module.FS.chdir('/work');
  module.FS.writeFile('/work/' + IMAGE, request.artifact);
  for (const [name, bytes] of Object.entries(request.files)) module.FS.writeFile('/work/' + name, bytes);
  let exitCode = 1;
  const details = () => ({stdout: Uint8Array.from(stdout), stderr: Uint8Array.from(stderr), exitCode});
  onProgress({event: 'start', stage: 'em_int'});
  try {
    try {
      const budget = request.instructionLimit ? ['-n' + request.instructionLimit] : [];
      const lines = lineStopArguments(request.lineStop);
      const status = module.callMain([...budget, ...lines, IMAGE, ...request.args]);
      exitCode = Number.isInteger(status) ? status : 0;
    } catch (error) {
      if (error?.name === 'ExitStatus' && Number.isInteger(error.status)) exitCode = error.status;
      else throw error;
    } finally {
      flushStdout();
    }
    if (trapped) throw trapped;
    if (instructionStop) {
      throw failure('INSTRUCTION_LIMIT',
        `EM execution exceeded its limit of ${request.instructionLimit} instructions`, instructionStop);
    }
    if (lineStop) exitCode = null;
    const files = snapshotFiles(module.FS);
    const messages = files['int.mess'] ?? new Uint8Array();
    delete files['int.mess'];
    onProgress({event: 'end', stage: 'em_int', exitCode});
    return {...details(), files, messages, ...(request.lineStop ? {lineStop} : {}), elapsedMs: performance.now() - started,
      model: request.model, target: request.model, manifestSha256, source: manifest.source,
      runner: {moduleSha256: await sha256(moduleBytes), wasmSha256: await sha256(wasmBinary)}};
  } catch (error) {
    if (trapped) error = trapped;
    if (!error.code) {
      error = failure(error instanceof WebAssembly.RuntimeError ? 'RUNTIME_TRAP' : 'HOST_ERROR',
        error.message || String(error));
    }
    throw Object.assign(error, details());
  }
}
