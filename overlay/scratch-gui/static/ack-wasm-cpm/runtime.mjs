/* Internal worker runtime. The ACK driver owns stage selection and flags. */
const MAX_DIAGNOSTIC_BYTES = 64 * 1024;
const MAX_ARTIFACT_BYTES = 64 * 1024;
const MAX_STAGES = 256;

async function readBytes(url) {
  if (url.protocol === 'file:') {
    const { readFile } = await import('node:fs/promises');
    return new Uint8Array(await readFile(url));
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Cannot load ${url.pathname}: HTTP ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

async function readJSON(url) {
  return JSON.parse(new TextDecoder().decode(await readBytes(url)));
}

function assetURL(name, baseURL) {
  if (typeof name !== 'string' || !/^[A-Za-z0-9_.-]+$/.test(name) || name.startsWith('.')) {
    throw new Error('Invalid asset name in compiler manifest');
  }
  return new URL(name, baseURL);
}

async function loadExecutable(description, baseURL) {
  const [module, wasm] = await Promise.all([
    import(assetURL(description.module, baseURL).href),
    readBytes(assetURL(description.wasm, baseURL)),
  ]);
  if (typeof module.default !== 'function') throw new Error('Compiler module has no factory');
  return { factory: module.default, wasm };
}

function instantiate(executable, options) {
  let initialized = false;
  const instance = {
    ...options,
    noInitialRun: true,
    wasmBinary: executable.wasm,
    onRuntimeInitialized() {
      initialized = true;
    },
  };
  // Emscripten 4.0.23 wraps ES module factories in an async function even with
  // WASM_ASYNC_COMPILATION=0. With supplied bytes and no asynchronous imports,
  // it initializes the supplied Module object before returning that Promise.
  // Use the documented readiness callback, and fail if the pinned behavior
  // changes. Its instantiateWasm hook is asynchronous in this SDK, so omit it.
  const completion = executable.factory(instance);
  if (!initialized) {
    // Suppress a rejected initialization promise before reporting the failure.
    // On success, avoid queuing a reaction that retains this stage's memory
    // until the complete synchronous driver invocation yields to microtasks.
    if (completion && typeof completion.catch === 'function') completion.catch(() => {});
    throw new Error('Compiler module did not initialize synchronously from its supplied Wasm bytes');
  }
  return instance;
}

function mkdirs(FS, path) {
  let current = '';
  for (const part of path.split('/').filter(Boolean)) {
    current += '/' + part;
    if (!FS.analyzePath(current).exists) FS.mkdir(current);
  }
}

function putFile(FS, path, data) {
  mkdirs(FS, path.slice(0, path.lastIndexOf('/')));
  FS.writeFile(path, data);
}

function decodeBase64(data) {
  const binary = atob(data);
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

function runMain(module, args) {
  try {
    const status = module.callMain(args);
    return Number.isInteger(status) ? status : 0;
  } catch (error) {
    // Some Emscripten exits are thrown rather than returned by callMain.
    if (error?.name === 'ExitStatus' && Number.isInteger(error.status)) return error.status;
    throw error;
  }
}

function waitStatus(exitCode) {
  return exitCode === 0 ? 0 : ((exitCode & 255) || 1) << 8;
}

export async function runCompilation(base, request, onProgress = () => {}) {
  const started = performance.now();
  const baseURL = new URL(base);
  const manifest = await readJSON(new URL('manifest.json', baseURL));
  if (manifest.schemaVersion !== 1 || !manifest.driver || !manifest.stages) {
    throw new Error('Unsupported compiler package manifest');
  }
  if (!Array.isArray(manifest.capabilities?.languages) ||
      !manifest.capabilities.languages.includes(request.language)) {
    throw Object.assign(new Error(`Compiler package does not support ${request.language}`),
      { name: 'CompileError', code: 'UNSUPPORTED_LANGUAGE', language: request.language });
  }
  const [driverExecutable, stagePairs, filesystem] = await Promise.all([
    loadExecutable(manifest.driver, baseURL),
    Promise.all(Object.entries(manifest.stages).map(async ([path, description]) =>
      [path, await loadExecutable(description, baseURL)])),
    readJSON(assetURL(manifest.filesystem, baseURL)),
  ]);
  if (filesystem.schemaVersion !== 1 || !Array.isArray(filesystem.files)) {
    throw new Error('Unsupported compiler filesystem bundle');
  }
  const executables = new Map(stagePairs);
  const stdout = [];
  const stderr = [];
  const stages = [];
  const hostErrors = [];
  let diagnosticBytes = 0;
  const capture = destination => byte => {
    if (byte === null || byte === undefined) return;
    if (++diagnosticBytes > MAX_DIAGNOSTIC_BYTES) {
      throw Object.assign(new Error('Compiler diagnostics exceeded 64 KiB'), { code: 'DIAGNOSTIC_LIMIT' });
    }
    destination.push(byte);
  };
  let driver;

  const dispatch = (program, argv) => {
    const record = { program, args: [...argv], exitCode: 127, durationMs: 0 };
    stages.push(record);
    const stageStarted = performance.now();
    onProgress({ event: 'start', stage: program, index: stages.length - 1 });
    try {
      if (stages.length > MAX_STAGES) throw new Error('Compiler stage budget exceeded');
      const executable = executables.get(program);
      if (!executable) throw new Error(`Compiler stage is outside this pilot: ${program}`);
      const parentFS = driver.FS;
      const byte = new Uint8Array(1);
      const forward = fd => value => {
        if (value === null || value === undefined) return;
        byte[0] = value;
        parentFS.write(parentFS.getStream(fd), byte, 0, 1);
      };
      const child = instantiate(executable, {
        thisProgram: argv[0] || program,
        stdin() {
          return parentFS.read(parentFS.getStream(0), byte, 0, 1) ? byte[0] : null;
        },
        stdout: forward(1),
        stderr: forward(2),
        preRun: [module => {
          // Emscripten 4.0.23 PROXYFS omits dup handling. freopen() duplicates
          // a proxy descriptor and closes its original; sharing the same nfd
          // would close the duplicate as well. Duplicate the backing stream,
          // retaining its shared position exactly as the native descriptor does.
          module.PROXYFS.stream_ops.dup = stream => {
            stream.nfd = stream.node.mount.opts.fs.dupStream(stream.nfd);
          };
          for (const root of ['/ack', '/work', '/tmp']) {
            mkdirs(module.FS, root);
            module.FS.mount(module.PROXYFS, { root, fs: parentFS }, root);
          }
          module.FS.chdir(parentFS.cwd());
          module.ENV.ACKDIR = '/ack';
          module.ENV.TMPDIR = '/tmp';
        }],
      });
      record.exitCode = runMain(child, argv.slice(1));
    } catch (error) {
      hostErrors.push(error.message || String(error));
      record.error = error.message || String(error);
    } finally {
      record.durationMs = performance.now() - stageStarted;
      onProgress({ event: 'end', stage: program, index: stages.length - 1, exitCode: record.exitCode });
    }
    return waitStatus(record.exitCode);
  };

  driver = instantiate(driverExecutable, {
    thisProgram: 'ack',
    ackRunStage: dispatch,
    stdin: () => null,
    stdout: capture(stdout),
    stderr: capture(stderr),
    preRun: [module => {
      mkdirs(module.FS, '/ack');
      mkdirs(module.FS, '/work');
      for (const file of filesystem.files) {
        if (!file.path.startsWith('/ack/') || file.path.split('/').some(part => part === '..')) {
          throw new Error('Invalid compiler filesystem path');
        }
        putFile(module.FS, file.path, decodeBase64(file.data));
      }
      for (const [path, bytes] of Object.entries(request.files)) {
        putFile(module.FS, '/work/' + path, bytes);
      }
      module.FS.chdir('/work');
      module.ENV.ACKDIR = '/ack';
      module.ENV.TMPDIR = '/tmp';
    }],
  });
  let exitCode = 1;
  try {
    // The driver already runs in /work. Keep the caller's logical filenames:
    // Pascal embeds its source name, and C's __FILE__ must match the same
    // relative invocation used by the native compiler oracle.
    exitCode = runMain(driver, ['-mcpm', '-O' + request.optimize,
      ...request.entrypoints, '-o', request.output]);
  } catch (error) {
    hostErrors.push(error.message || String(error));
  }
  const decode = bytes => new TextDecoder().decode(new Uint8Array(bytes));
  const result = {
    language: request.language, filename: request.output,
    exitCode, stdout: decode(stdout), stderr: decode(stderr),
    stages, elapsedMs: performance.now() - started,
  };
  result.diagnostics = result.stdout + result.stderr +
    (hostErrors.length ? '\n' + hostErrors.join('\n') + '\n' : '');
  if (exitCode !== 0 || hostErrors.length) {
    throw Object.assign(new Error(result.diagnostics || `ACK exited with status ${exitCode}`),
      result, { name: 'CompileError', code: 'COMPILE_FAILED' });
  }
  const output = '/work/' + request.output;
  if (!driver.FS.analyzePath(output).exists) {
    throw Object.assign(new Error('ACK returned success without producing the requested artifact'),
      result, { name: 'CompileError', code: 'MISSING_ARTIFACT' });
  }
  const artifact = driver.FS.readFile(output);
  if (!artifact.length || artifact.byteLength > MAX_ARTIFACT_BYTES) {
    throw Object.assign(new Error('CP/M artifact is empty or exceeds 64 KiB'),
      result, { name: 'CompileError', code: 'ARTIFACT_LIMIT' });
  }
  return { ...result, artifact };
}
