/* Compatibility API for the canonical ACK WebAssembly package.
 *
 *   const ack = await createCompiler({baseURL, timeoutMs: 30000});
 *   const result = await ack.compile({source, platform: 'stc12',
 *     language: 'c', defines: {DELAY: 100}, optimize: true}, {signal});
 *   ack.dispose();
 *
 * Compilation runs in the canonical facade's fresh worker. Compiler and input
 * failures retain the legacy {success, hex, base64, errors, log} response;
 * cancellation, deadlines, busy/disposed clients and progress-callback errors
 * retain the canonical promise rejection contract. No compiler stages run here.
 */
import {createCompiler as createCanonicalCompiler, getCompilerManifest, preloadCompiler} from './ack.mjs';

const PLATFORMS = ['stc12', 'stc15', 'stc15w', 'stc89', 'mcs51', 'z80bench'];
const EXTENSIONS = {c: ['.c'], pascal: ['.p', '.pas'], modula2: ['.mod'],
  basic: ['.bas'], fortran: ['.f'], occam: ['.ocm']};
const LIFECYCLE_ERRORS = new Set(['ABORTED', 'TIMEOUT', 'BUSY', 'DISPOSED']);
const REQUEST_KEYS = new Set(['source', 'language', 'platform', 'filename', 'defines', 'optimize']);

function invalid(code, message) {
  return Object.assign(new Error(message), {name: 'TypeError', code});
}

function snapshotRequest(request, captured) {
  if (!request || typeof request !== 'object' || Array.isArray(request)) return request;
  const properties = Object.getOwnPropertyDescriptors(request);
  for (const key of ['platform', 'language', 'filename', 'optimize', 'source', 'defines']) {
    let value = request[key];
    captured[key] = value;
    if (key === 'source' && value instanceof Uint8Array) value = Uint8Array.from(value);
    if (key === 'defines' && value && typeof value === 'object' && !Array.isArray(value)) {
      // Preserve descriptors and prototypes: invalid accessors, symbol keys and
      // object values must still reach canonical validation as invalid values.
      // structuredClone or property spreading would evaluate define accessors.
      value = Object.create(Object.getPrototypeOf(value), Object.getOwnPropertyDescriptors(value));
    }
    properties[key] = {value, enumerable: true, writable: true, configurable: true};
  }
  return Object.create(Object.getPrototypeOf(request), properties);
}

function encodeBase64(bytes) {
  if (typeof Buffer === 'function') return Buffer.from(bytes).toString('base64');
  let value = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    value += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(value);
}

/** Preserve source-located ACK diagnostics without modifying the input source. */
export function parseErrors(log, filename) {
  const errors = [];
  for (const line of log.split('\n')) {
    const match = /^"([^"]*)", line (\d+): (.*)$/.exec(line);
    if (match && !/^\(warning\)|^warning/i.test(match[3])) {
      errors.push({line: Number(match[2]), message: match[3].trim(), file: match[1]});
    }
  }
  if (!errors.length) {
    const first = log.split('\n').find(line => line.trim() && !line.startsWith('(warning)'));
    if (first) errors.push({line: 0, message: first.trim(), file: filename});
  }
  return errors;
}

function failedCompilation(error, {platform, language, filename, output, started}) {
  const log = error?.diagnostics || error?.message || String(error);
  return {
    success: false, hex: '', base64: '', filename: output, bytes: 0,
    errors: parseErrors(log, filename), log, diagnostics: log,
    stdout: error?.stdout || '', stderr: error?.stderr || '',
    toolchain: 'ack', platform, language, exitCode: error?.exitCode ?? null,
    code: error?.code || 'HOST_ERROR', name: error?.name || 'Error',
    stages: error?.stages || [], elapsedMs: performance.now() - started,
  };
}

export async function createCompiler({baseURL = new URL('./', import.meta.url), timeoutMs = 30000, signal} = {}) {
  const base = new URL(baseURL, import.meta.url);
  const compiler = createCanonicalCompiler({baseURL: base, timeoutMs});
  let manifest;
  try {
    manifest = await getCompilerManifest({baseURL: base, timeoutMs, signal});
  } catch (error) {
    compiler.dispose();
    throw error;
  }
  const capabilities = manifest.capabilities;
  const platforms = Object.freeze(PLATFORMS.filter(platform => capabilities.targets.includes(platform)));
  const details = new Map(platforms.map(platform => [platform, {
    extension: capabilities.targetDetails[platform].extension,
    languages: [...capabilities.targetDetails[platform].languages],
  }]));
  const languages = Object.freeze(capabilities.languages.filter(language =>
    Object.hasOwn(EXTENSIONS, language) && platforms.some(platform => details.get(platform).languages.includes(language))));
  let disposed = false;
  const preloads = new Set();

  function checkDisposed() {
    if (disposed) throw Object.assign(new Error('Compiler has been disposed'), {code: 'DISPOSED'});
  }

  async function compile(request, options = {}) {
    checkDisposed();
    const started = performance.now();
    let platform = 'stc12', language = 'c', filename = 'main.c', output = 'main.ihx';
    let callbackError;
    try {
      if (!request || typeof request !== 'object' || Array.isArray(request)) {
        throw invalid('INVALID_REQUEST', 'A compiler request is required');
      }
      for (const key of Object.keys(request)) {
        if (!REQUEST_KEYS.has(key)) throw invalid('UNSUPPORTED_OPTION', `Unsupported compiler option: ${key}`);
      }
      platform = request.platform ?? 'stc12';
      language = request.language ?? 'c';
      if (!details.has(platform)) throw invalid('UNSUPPORTED_TARGET', `Unsupported platform: ${platform}`);
      if (!Object.hasOwn(EXTENSIONS, language) || !details.get(platform).languages.includes(language)) {
        throw invalid('UNSUPPORTED_LANGUAGE', `Unsupported language on ${platform}: ${language}`);
      }
      filename = request.filename ?? 'main' + EXTENSIONS[language][0];
      if (typeof filename !== 'string' || filename.length > 240 ||
          !/^[A-Za-z0-9_-]+\.[a-z]+$/.test(filename) ||
          !EXTENSIONS[language].some(extension => filename.endsWith(extension))) {
        throw invalid('INVALID_REQUEST', 'filename must be a plain name ending in ' + EXTENSIONS[language].join(' or '));
      }
      output = filename.slice(0, filename.lastIndexOf('.')) + details.get(platform).extension;
      if (typeof request.source !== 'string' && !(request.source instanceof Uint8Array)) {
        throw invalid('INVALID_REQUEST', 'source must be text or Uint8Array');
      }
      const optimize = request.optimize ?? true;
      if (![true, false, 0, 1].includes(optimize)) {
        throw invalid('UNSUPPORTED_OPTION', 'optimize must be a boolean or 0 or 1');
      }
      if (!options || typeof options !== 'object' || Array.isArray(options)) {
        throw invalid('INVALID_REQUEST', 'Compile options must be an object');
      }
      for (const key of Object.keys(options)) {
        if (!['signal', 'timeoutMs', 'onProgress'].includes(key)) {
          throw invalid('UNSUPPORTED_OPTION', `Unsupported compile option: ${key}`);
        }
      }
      const forwarded = {...options};
      if (typeof options.onProgress === 'function') {
        forwarded.onProgress = event => {
          try { options.onProgress(event); }
          catch (error) { callbackError = error; throw error; }
        };
      }
      // Call the canonical facade before yielding: its normalization snapshots
      // source bytes and defines before the caller can mutate either object.
      const result = await compiler.compile({
        files: {[filename]: request.source}, entrypoints: [filename],
        language, target: platform, output, optimize: Number(optimize), defines: request.defines,
      }, forwarded);
      return {
        success: true,
        hex: details.get(platform).extension === '.ihx' ? new TextDecoder().decode(result.artifact) : '',
        base64: encodeBase64(result.artifact), filename: result.filename, bytes: result.artifact.length,
        errors: [], log: result.diagnostics, diagnostics: result.diagnostics,
        stdout: result.stdout, stderr: result.stderr,
        toolchain: 'ack', platform, language, exitCode: result.exitCode,
        stages: result.stages, elapsedMs: performance.now() - started,
      };
    } catch (error) {
      if (LIFECYCLE_ERRORS.has(error?.code) || (callbackError !== undefined && error === callbackError)) throw error;
      return failedCompilation(error, {platform, language, filename, output, started});
    }
  }

  async function preload(platform) {
    checkDisposed();
    if (!details.has(platform)) throw invalid('UNSUPPORTED_TARGET', `Unsupported platform: ${platform}`);
    const controller = new AbortController();
    preloads.add(controller);
    try {
      return await preloadCompiler({baseURL: base, target: platform, timeoutMs, signal: controller.signal});
    } finally {
      preloads.delete(controller);
    }
  }

  function dispose() {
    disposed = true;
    compiler.dispose();
    for (const controller of preloads) controller.abort();
  }

  return {compile, preload, dispose, get manifest() { return structuredClone(manifest); }, platforms, languages};
}

/** One-shot convenience with an independent, disposed canonical facade. */
export async function compile(request, {baseURL, timeoutMs, signal, onProgress} = {}) {
  const started = performance.now();
  const captured = Object.create(null);
  let snapshot, snapshotError, snapshotFailed = false;
  try { snapshot = snapshotRequest(request, captured); }
  catch (error) { snapshotError = error; snapshotFailed = true; }
  const deadline = timeoutMs === undefined ? 30000 : timeoutMs;
  const compiler = await createCompiler({baseURL, timeoutMs: deadline, signal});
  try {
    const remaining = deadline - (performance.now() - started);
    if (remaining <= 0) {
      throw Object.assign(new Error(`Compilation exceeded ${deadline} ms`),
        {name: 'TimeoutError', code: 'TIMEOUT'});
    }
    if (snapshotFailed) {
      const platform = captured.platform ?? 'stc12', language = captured.language ?? 'c';
      const suffix = typeof language === 'string' ? EXTENSIONS[language]?.[0] : undefined;
      const filename = typeof captured.filename === 'string' ? captured.filename : 'main' + (suffix ?? '.c');
      const detail = typeof platform === 'string' ? compiler.manifest.capabilities.targetDetails?.[platform] : undefined;
      const output = filename.slice(0, filename.lastIndexOf('.')) + (detail?.extension ?? '.ihx');
      return failedCompilation(snapshotError, {platform, language, filename, output, started});
    }
    return await compiler.compile(snapshot, {timeoutMs: remaining, signal, onProgress});
  } finally { compiler.dispose(); }
}
