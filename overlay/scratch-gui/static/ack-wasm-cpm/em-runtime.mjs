/* Internal isolated worker host for ACK's full checked EM interpreter. */
import {EM_FILE_NAME, EM_LIMITS, EM_LOAD_IMAGE_VERSION, lineStopArguments} from './em.mjs';
import {assetURL, loadFactory, readBytes, sha256, verifiedAsset} from './cpm-runtime.mjs';

const INTERPRETER = '/ack/lib/ack/em_int';
const IMAGE = 'program.out';
const STANDALONE_KIND = 'ack-full-em-runner-wasm';
const FILE_STORAGE_LIMIT = EM_LIMITS.fileBytes + EM_LIMITS.maximumOutputBytes;

function failure(code, message, details = {}) {
  return Object.assign(new Error(message), {name: 'EmHostError', code}, details);
}

export function snapshotFiles(FS) {
  const names = FS.readdir('/work').filter(name => name !== '.' && name !== '..' && name !== IMAGE).sort();
  if (names.length - Number(names.includes('int.mess')) > EM_LIMITS.files) {
    throw failure('FILE_LIMIT', 'EM working directory exceeds 128 files');
  }
  // Validate the entire inventory before copying file data out of guest storage.
  let total = 0;
  for (const name of names) {
    if (!EM_FILE_NAME.test(name)) throw failure('FILE_PATH', 'EM program created an unsupported filename');
    const {mode, size} = FS.lstat('/work/' + name);
    if (!FS.isFile(mode)) throw failure('FILE_PATH', 'EM program created a non-regular file');
    if (!Number.isSafeInteger(size) || size < 0 || size > FILE_STORAGE_LIMIT - total) {
      throw failure('FILE_LIMIT', 'EM working directory exceeds its storage limit');
    }
    total += size;
  }
  const files = Object.create(null);
  for (const name of names) files[name] = FS.readFile('/work/' + name);
  return files;
}

function guardFileStorage(FS, names, stopHost) {
  const workingDirectory = FS.lookupPath('/work').node;
  const image = FS.lookupPath('/work/' + IMAGE).node;
  const files = new Set();
  const isLinked = node => node.parent.contents?.[node.name] === node;
  const isDiagnostic = node => node.parent === workingDirectory && node.name === 'int.mess' && isLinked(node);
  const sizeOf = node => node.node_ops.getattr(node).size;

  function liveFiles() {
    // An unlinked file still owns storage until its last descriptor closes.
    const open = new Set(FS.streams.filter(Boolean).map(stream => stream.node));
    for (const node of files) {
      if (!isLinked(node) && !open.has(node)) files.delete(node);
    }
    return files;
  }

  function checkResize(node, size) {
    if (node === image) stopHost('FILE_PATH', 'The loaded EM image is read-only');
    const growth = size - sizeOf(node);
    if (growth <= 0) return;
    let available = FILE_STORAGE_LIMIT;
    for (const file of liveFiles()) available -= sizeOf(file);
    if (growth > available) stopHost('FILE_LIMIT', 'EM working directory exceeds its storage limit');
  }

  function guardWrites(node) {
    const operations = node.stream_ops;
    node.stream_ops = {...operations, write(stream, buffer, offset, length, position, canOwn) {
      // MEMFS sees the actual offset after Emscripten resolves append writes.
      if (length) checkResize(node, position + length);
      return operations.write(stream, buffer, offset, length, position, canOwn);
    }};
  }

  guardWrites(image);
  for (const name of names) {
    const node = FS.lookupPath('/work/' + name).node;
    files.add(node);
    guardWrites(node);
  }

  const create = FS.mknod.bind(FS);
  FS.mknod = (path, mode, dev) => {
    if (!FS.isFile(mode)) return create(path, mode, dev);
    const parent = FS.lookupPath(path, {parent: true}).node;
    const diagnostic = parent === workingDirectory && path.split('/').at(-1) === 'int.mess';
    const live = liveFiles();
    const regularCount = [...live].filter(node => !isDiagnostic(node)).length;
    if (live.size >= EM_LIMITS.files + 1 || (!diagnostic && regularCount >= EM_LIMITS.files)) {
      stopHost('FILE_LIMIT', 'EM working directory exceeds 128 files');
    }
    const node = create(path, mode, dev);
    files.add(node);
    guardWrites(node);
    return node;
  };

  const truncate = FS.doTruncate.bind(FS);
  FS.doTruncate = (stream, node, size) => {
    if (files.has(node) || node === image) checkResize(node, size);
    return truncate(stream, node, size);
  };
}

/* onFatal reports a host limit immediately, so the parent can terminate the
 * worker even if the guest ignores the resulting write error. */
export async function runEm(base, request, onProgress = () => {}, onFatal = () => {}, onStdout) {
  const started = performance.now();
  const baseURL = new URL(base);
  const manifestBytes = await readBytes(new URL('manifest.json', baseURL));
  const manifestSha256 = await sha256(manifestBytes);
  if (request.expectedManifestSha256 !== undefined && manifestSha256 !== request.expectedManifestSha256) {
    throw failure('PACKAGE_MISMATCH', 'The EM runner manifest does not match the requested SHA-256');
  }
  let manifest;
  try { manifest = JSON.parse(new TextDecoder().decode(manifestBytes)); }
  catch { throw failure('PACKAGE_ERROR', 'Invalid runner package manifest'); }
  const stage = manifest?.stages?.[INTERPRETER];
  if (manifest?.schemaVersion !== 1 || !stage || !Array.isArray(manifest.files)) {
    throw failure('PACKAGE_ERROR', 'Package does not provide the full EM interpreter');
  }
  if (manifest.kind !== undefined || Object.hasOwn(manifest, 'parentManifestSha256') ||
      Object.hasOwn(manifest, 'parentArchiveSha256')) {
    const profile = manifest.runner;
    if (manifest.kind !== STANDALONE_KIND || profile?.runtimeVersion !== 1 ||
        profile.apiVersion !== 1 || profile.profileVersion !== 1 ||
        profile.imageVersion !== EM_LOAD_IMAGE_VERSION || !Array.isArray(profile.models) ||
        !profile.models.includes(request.model)) {
      throw failure('UNSUPPORTED_RUNNER_PROFILE', 'The standalone EM runner does not declare a compatible profile');
    }
  }
  onProgress({event: 'loading', stage: 'em_int'});
  const [moduleBytes, wasmBinary] = await Promise.all([
    verifiedAsset(stage.module, manifest, baseURL),
    verifiedAsset(stage.wasm, manifest, baseURL),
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
  const stopHost = (code, message) => {
    if (!trapped) {
      trapped = failure(code, message);
      flushStdout();
      onFatal(trapped);
    }
    throw trapped;
  };
  const capture = destination => byte => {
    if (byte === undefined || byte === null) return;
    if (outputBytes === request.maxOutputBytes) {
      stopHost('OUTPUT_LIMIT', `EM console output exceeded ${request.maxOutputBytes} bytes`);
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
        file: stop.file, frame: stop.frame, nextPC: stop.nextPC,
        ...(stop.locals ? {locals: stop.locals} : {}),
        ...(stop.arguments ? {arguments: stop.arguments} : {})};
    },
    preRun: [instance => {
      // Do not expose host environment values to the guest program.
      for (const key of Object.keys(instance.ENV)) instance.ENV[key] = undefined;
      Object.assign(instance.ENV, {PATH: '/', HOME: '/work', LANG: 'C'});
    }],
  });
  if (!initialized) throw failure('PACKAGE_ERROR', 'EM interpreter did not initialize');
  if (request.lineStop?.locals && module._em_frame_local_inspection?.() !== 1) {
    throw failure('UNSUPPORTED_OPTION', 'The EM interpreter does not support frame local inspection');
  }
  if (request.lineStop?.arguments && module._em_frame_argument_inspection?.() !== 1) {
    throw failure('UNSUPPORTED_OPTION', 'The EM interpreter does not support frame argument inspection');
  }
  if (request.clockMs !== undefined && module._em_fixed_clock_supported?.() !== 1) {
    throw failure('UNSUPPORTED_OPTION', 'The EM interpreter does not support a fixed guest clock');
  }
  module.FS.mkdir('/work');
  module.FS.chdir('/work');
  module.FS.writeFile('/work/' + IMAGE, request.artifact);
  for (const [name, bytes] of Object.entries(request.files)) module.FS.writeFile('/work/' + name, bytes);
  guardFileStorage(module.FS, Object.keys(request.files), stopHost);
  let exitCode = 1;
  const details = () => ({stdout: Uint8Array.from(stdout), stderr: Uint8Array.from(stderr), exitCode});
  onProgress({event: 'start', stage: 'em_int'});
  try {
    try {
      const budget = request.instructionLimit ? ['-n' + request.instructionLimit] : [];
      const lines = lineStopArguments(request.lineStop);
      const clock = request.clockMs === undefined ? [] : ['-T' + request.clockMs];
      const status = module.callMain([...budget, ...lines, ...clock, IMAGE, ...request.args]);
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
