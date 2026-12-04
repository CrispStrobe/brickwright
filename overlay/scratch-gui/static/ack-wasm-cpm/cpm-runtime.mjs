/* Internal isolated worker host for ACK's native CP/M emulator sources. */
import {CPM_LIMITS} from './cpm.mjs';

const FILE_NAME = /^[a-z0-9_-]{1,8}(?:\.[a-z0-9_-]{1,3})?$/;

function failure(code, message, details = {}) {
  return Object.assign(new Error(message), {name: 'CpmHostError', code}, details);
}

export async function readBytes(url) {
  if (url.protocol === 'file:') {
    const {readFile} = await import('node:fs/promises');
    return new Uint8Array(await readFile(url));
  }
  const response = await fetch(url);
  if (!response.ok) throw failure('PACKAGE_ERROR', `Cannot load ${url.pathname}: HTTP ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

export async function sha256(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function assetURL(name, baseURL) {
  if (typeof name !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(name)) {
    throw failure('PACKAGE_ERROR', 'Invalid runner asset name');
  }
  return new URL(name, baseURL);
}

export async function verifiedAsset(name, manifest, baseURL) {
  const matches = manifest.files.filter(entry => entry.path === name);
  if (matches.length !== 1 || !Number.isSafeInteger(matches[0].bytes) ||
      matches[0].bytes < 1 || !/^[0-9a-f]{64}$/.test(matches[0].sha256)) {
    throw failure('PACKAGE_ERROR', `Runner asset is missing valid integrity metadata: ${name}`);
  }
  const bytes = await readBytes(assetURL(name, baseURL));
  if (bytes.length !== matches[0].bytes || await sha256(bytes) !== matches[0].sha256) {
    throw failure('PACKAGE_ERROR', `Runner asset failed its size/SHA-256 check: ${name}`);
  }
  return bytes;
}

export async function loadFactory(bytes) {
  // Execute the verified bytes themselves. Importing the package URL here would
  // perform a second, potentially different request after the integrity check.
  let url;
  let revoke = false;
  if (typeof process !== 'undefined' && process.versions?.node) {
    const {Buffer} = await import('node:buffer');
    url = 'data:text/javascript;base64,' + Buffer.from(bytes).toString('base64');
  } else {
    url = URL.createObjectURL(new Blob([bytes], {type: 'text/javascript'}));
    revoke = true;
  }
  try {
    const module = await import(url);
    if (typeof module.default !== 'function') throw failure('PACKAGE_ERROR', 'Runner module has no factory');
    return module.default;
  } finally {
    if (revoke) URL.revokeObjectURL(url);
  }
}

function guardFilesystem(FS) {
  const pathOf = value => typeof value === 'string' ? value : FS.getPath(value);
  const checkPath = value => {
    let path = pathOf(value);
    if (!path.startsWith('/')) path = FS.cwd() + '/' + path;
    // fileio's openat calls are resolved by Emscripten to an absolute path.
    // Reject traversal and unexpected device/directory names before they reach
    // MEMFS; the only guest disk is this invocation's flat drive A.
    if (path === '/work' || path === '/work/' || path === '/work/.') return '/work';
    const name = path.startsWith('/work/') ? path.slice(6) : '';
    if (!FILE_NAME.test(name)) throw failure('FILE_PATH', 'CP/M file access is outside the flat drive A');
    return path;
  };
  const inventory = () => FS.readdir('/work').filter(name => name !== '.' && name !== '..' && name !== 'program.com');
  const usage = () => inventory().reduce((total, name) => total + FS.stat('/work/' + name).size, 0);
  const checkSize = (path, size) => {
    path = checkPath(path);
    if (path === '/work/program.com') throw failure('FILE_PATH', 'The loaded program is read-only');
    if (!Number.isSafeInteger(size) || size < 0 || size > CPM_LIMITS.fileBytes) {
      throw failure('FILE_LIMIT', 'CP/M file storage exceeds 1 MiB');
    }
    const old = FS.analyzePath(path).exists ? FS.stat(path).size : 0;
    if (usage() - old + size > CPM_LIMITS.fileBytes) throw failure('FILE_LIMIT', 'CP/M file storage exceeds 1 MiB');
  };
  for (const name of ['open', 'unlink', 'rmdir']) {
    const original = FS[name].bind(FS);
    FS[name] = (path, ...args) => {
      if (checkPath(path) === '/work/program.com' && name !== 'open') {
        throw failure('FILE_PATH', 'The loaded program is read-only');
      }
      return original(path, ...args);
    };
  }
  const originalMknod = FS.mknod.bind(FS);
  FS.mknod = (path, mode, dev) => {
    checkPath(path);
    if (!FS.isFile(mode) || inventory().length >= CPM_LIMITS.files) {
      throw failure('FILE_LIMIT', 'CP/M drive A is limited to 128 regular files');
    }
    return originalMknod(path, mode, dev);
  };
  const originalWrite = FS.write.bind(FS);
  FS.write = (stream, buffer, offset, length, position, ...args) => {
    if (FS.isFile(stream.node.mode)) {
      const path = FS.getPath(stream.node);
      const end = (position === undefined ? stream.position : position) + length;
      checkSize(path, Math.max(FS.stat(path).size, end));
    }
    return originalWrite(stream, buffer, offset, length, position, ...args);
  };
  // In the pinned SDK both truncate() and ftruncate() reach doTruncate();
  // wrapping only the pathname helper would miss libc ftruncate calls.
  const originalTruncate = FS.doTruncate.bind(FS);
  FS.doTruncate = (stream, node, size) => {
    checkSize(node, size);
    return originalTruncate(stream, node, size);
  };
  const originalRename = FS.rename.bind(FS);
  FS.rename = (from, to) => {
    if (checkPath(from) === '/work/program.com' || checkPath(to) === '/work/program.com') {
      throw failure('FILE_PATH', 'The loaded program is read-only');
    }
    return originalRename(from, to);
  };
  return () => {
    const files = Object.create(null);
    for (const name of inventory().sort()) {
      checkPath('/work/' + name);
      files[name] = FS.readFile('/work/' + name);
    }
    if (Object.keys(files).length > CPM_LIMITS.files || usage() > CPM_LIMITS.fileBytes) {
      throw failure('FILE_LIMIT', 'CP/M drive snapshot exceeds its limit');
    }
    return files;
  };
}

export async function runCpm(base, request, onProgress = () => {}) {
  const started = performance.now();
  const baseURL = new URL(base);
  const manifestBytes = await readBytes(new URL('manifest.json', baseURL));
  let manifest;
  try { manifest = JSON.parse(new TextDecoder().decode(manifestBytes)); }
  catch { throw failure('PACKAGE_ERROR', 'Invalid runner package manifest'); }
  if (manifest.schemaVersion !== 1 || !manifest.runner || manifest.runner.cpu !== '8080' ||
      !Array.isArray(manifest.files)) throw failure('PACKAGE_ERROR', 'Package does not provide an 8080 CP/M runner');
  onProgress({event: 'loading', stage: 'cpmemu'});
  const [moduleBytes, wasmBinary, manifestSha256] = await Promise.all([
    verifiedAsset(manifest.runner.module, manifest, baseURL),
    verifiedAsset(manifest.runner.wasm, manifest, baseURL),
    sha256(manifestBytes),
  ]);
  const factory = await loadFactory(moduleBytes);
  const stdout = [];
  const stderr = [];
  let outputBytes = 0;
  let inputPosition = 0;
  let trapped = null;
  let module;
  const capture = destination => byte => {
    if (byte === undefined || byte === null) return;
    if (outputBytes === request.maxOutputBytes) {
      trapped = failure('OUTPUT_LIMIT', `CP/M console output exceeded ${request.maxOutputBytes} bytes`);
      // Emscripten's byte device deliberately converts callback exceptions to
      // EIO. Also stop the CPU at its next instruction so a guest that ignores
      // that write error cannot consume the full instruction/time budget.
      module?._cpm_request_stop();
      throw trapped;
    }
    outputBytes++;
    destination.push(byte & 255);
  };
  module = await factory({
    noInitialRun: true, wasmBinary,
    // The verified ES module is imported from a blob/data URL; asset paths are
    // still resolved against the original package, and supplied Wasm bytes make
    // this a no-network instantiation.
    locateFile: name => assetURL(name, baseURL).href,
    thisProgram: 'cpmemu',
    stdin: () => inputPosition < request.stdin.length ? request.stdin[inputPosition++] : null,
    stdout: capture(stdout), stderr: capture(stderr),
    cpmInputAvailable: () => inputPosition < request.stdin.length,
  });
  module.FS.mkdir('/work');
  module.FS.chdir('/work');
  module.FS.writeFile('/work/program.com', request.artifact);
  for (const [name, bytes] of Object.entries(request.files)) module.FS.writeFile('/work/' + name, bytes);
  const snapshot = guardFilesystem(module.FS);
  module._cpm_set_step_limit(request.maxSteps);
  let exitCode = 1;
  const details = () => ({stdout: Uint8Array.from(stdout), stderr: Uint8Array.from(stderr),
    steps: module._cpm_get_steps(), exitCode});
  onProgress({event: 'start', stage: 'cpmemu'});
  try {
    try {
      const status = module.callMain(['--', '/work/program.com', ...request.args]);
      exitCode = Number.isInteger(status) ? status : 0;
    } catch (error) {
      if (error?.name === 'ExitStatus' && Number.isInteger(error.status)) exitCode = error.status;
      else throw error;
    }
    if (trapped) throw trapped;
    if (module._cpm_limit_hit()) throw failure('STEP_LIMIT', `CP/M execution exceeded ${request.maxSteps} instructions`);
    const files = snapshot();
    onProgress({event: 'end', stage: 'cpmemu', exitCode, steps: module._cpm_get_steps()});
    return {...details(), files, elapsedMs: performance.now() - started,
      cpu: '8080', target: 'cpm', manifestSha256, source: manifest.source,
      runner: {moduleSha256: await sha256(moduleBytes), wasmSha256: await sha256(wasmBinary)}};
  } catch (error) {
    if (trapped) error = trapped;
    if (!error.code) error = failure(error instanceof WebAssembly.RuntimeError ? 'RUNTIME_TRAP' : 'HOST_ERROR', error.message || String(error));
    throw Object.assign(error, details());
  }
}
