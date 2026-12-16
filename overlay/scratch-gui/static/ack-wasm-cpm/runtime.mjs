/* Internal worker runtime. The ACK driver owns stage selection and flags. */
import {EXTERNAL_EM} from './ack.mjs';

const MAX_DIAGNOSTIC_BYTES = 64 * 1024;
const MAX_ARTIFACT_BYTES = 16 * 1024 * 1024;
const MAX_STAGES = 256;
const MAX_DEBUG_COMPACT_BYTES = 1024 * 1024;
const MAX_DEBUG_LISTING_BYTES = 256 * 1024;
const MAX_DEBUG_DECODE_BYTES = 8 * 1024 * 1024;
const EM_DECODE = '/ack/lib/ack/em_decode';

async function readBytes(url, options = {}) {
  if (url.protocol === 'file:') {
    const { readFile } = await import('node:fs/promises');
    return new Uint8Array(await readFile(url, options));
  }
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`Cannot load ${url.pathname}: HTTP ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

async function readJSON(url, options) {
  return JSON.parse(new TextDecoder().decode(await readBytes(url, options)));
}

function manifestError(message) {
  return Object.assign(new Error(message), { name: 'PackageError', code: 'INVALID_PACKAGE' });
}

function exactKeys(value, keys) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

function canonicalFilesystemEntries(entries) {
  if (!Array.isArray(entries)) throw manifestError('Missing compiler filesystem entries');
  const paths = new Set();
  for (const entry of entries) {
    const path = entry?.path;
    if (typeof path !== 'string' || !path.startsWith('/ack/') || /[\\\0]/.test(path) ||
        path.split('/').slice(1).some(part => part === '' || part === '.' || part === '..') || paths.has(path)) {
      throw manifestError('Noncanonical or duplicate compiler filesystem path');
    }
    paths.add(path);
  }
}

// Web Crypto is unavailable on ordinary HTTP LAN origins. Compilation has
// always supported those hosts, so descriptor integrity cannot depend on a
// secure context. This SHA-256 fallback also checks the bounded MINIX runtime
// archive without adding a network or package dependency.
function sha256Fallback(bytes) {
  const constants = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const state = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const padded = new Uint8Array(Math.ceil((bytes.length + 9) / 64) * 64);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor(bytes.length / 0x20000000), false);
  view.setUint32(padded.length - 4, (bytes.length * 8) >>> 0, false);
  const words = new Uint32Array(64);
  const rotate = (value, bits) => (value >>> bits) | (value << (32 - bits));
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i++) words[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const a = words[i - 15], b = words[i - 2];
      const s0 = rotate(a, 7) ^ rotate(a, 18) ^ (a >>> 3);
      const s1 = rotate(b, 17) ^ rotate(b, 19) ^ (b >>> 10);
      words[i] = (words[i - 16] + s0 + words[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = state;
    for (let i = 0; i < 64; i++) {
      const s1 = rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25);
      const choice = (e & f) ^ (~e & g);
      const t1 = (h + s1 + choice + constants[i] + words[i]) >>> 0;
      const s0 = rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (s0 + majority) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    const updated = [a, b, c, d, e, f, g, h];
    for (let i = 0; i < state.length; i++) state[i] = (state[i] + updated[i]) >>> 0;
  }
  return [...state].map(value => value.toString(16).padStart(8, '0')).join('');
}

const MINIX_SOFT_FLOAT_ARCHIVE = '/ack/share/ack/minix68k/libem-softfloat.a';
const MINIX_SOFT_FLOAT_PROFILE = 'm68000-soft-float-v1';

/** Validate actual source-bound descriptor payloads before installing them. */
export async function verifyDataModelFiles(filesystem, model) {
  if (filesystem?.schemaVersion !== 1) throw manifestError('Unsupported compiler filesystem bundle');
  canonicalFilesystemEntries(filesystem.files);
  if (!model) return; // Existing packages have no declared-layout extension.
  for (const [field, path] of [
    ['descriptor', '/ack/share/ack/descr/' + model.profile.slice(4, -8)],
    ['frontend', '/ack/share/ack/descr/fe'],
  ]) {
    const entry = filesystem.files.find(item => item.path === path);
    if (!entry || typeof entry.data !== 'string') throw manifestError('Missing declared data model descriptor');
    let bytes;
    try { bytes = decodeBase64(entry.data); }
    catch { throw manifestError('Invalid declared data model descriptor encoding'); }
    const hex = globalThis.crypto?.subtle
      ? [...new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes))]
        .map(byte => byte.toString(16).padStart(2, '0')).join('')
      : sha256Fallback(bytes);
    if (hex !== model[field].sha256) throw manifestError('Declared data model descriptor bytes differ from metadata');
  }
}

/** Declared default C layout. This is not a runtime or arithmetic-support claim. */
function dataModelContract(model, target, inventory) {
  const invalid = () => { throw manifestError('Invalid declared data model: ' + target); };
  const architectures = ['em22', 'em24', 'em44', 'i386', 'i51', 'i80', 'i86',
    'm68020', 'm68k2', 'm68k4', 'mips', 'mos6500', 'pdp', 'powerpc', 'vc4', 'z80'];
  const typeWidths = {short: [2], int: [2, 4], long: [4], longLong: [8], pointer: [2, 4],
    float: [4], double: [4, 8], longDouble: [4, 8]};
  if (!exactKeys(model, ['schemaVersion', 'profile', 'architecture', 'em', 'c', 'descriptor', 'frontend']) ||
      model.schemaVersion !== 1 || model.profile !== 'ack-' + target + '-default' ||
      !architectures.includes(model.architecture) ||
      !exactKeys(model.em, ['wordBytes', 'pointerBytes']) ||
      ![2, 4].includes(model.em.wordBytes) || ![2, 4].includes(model.em.pointerBytes) ||
      model.em.pointerBytes < model.em.wordBytes || !exactKeys(model.c, Object.keys(typeWidths))) invalid();
  const emModel = {em22: [2, 2], em24: [2, 4], em44: [4, 4]}[model.architecture];
  if (emModel && (model.em.wordBytes !== emModel[0] || model.em.pointerBytes !== emModel[1])) invalid();
  const c = {};
  for (const [type, widths] of Object.entries(typeWidths)) {
    const layout = model.c[type];
    if (type === 'longLong' && layout === null) { c[type] = null; continue; }
    if (!exactKeys(layout, ['bytes', 'alignmentBytes']) || !widths.includes(layout.bytes) ||
        ![1, 2, 4, 8].includes(layout.alignmentBytes) || layout.alignmentBytes > layout.bytes ||
        layout.bytes % layout.alignmentBytes !== 0) invalid();
    c[type] = {bytes: layout.bytes, alignmentBytes: layout.alignmentBytes};
  }
  if (c.int.bytes !== model.em.wordBytes || c.pointer.bytes !== model.em.pointerBytes ||
      c.longDouble.bytes < c.double.bytes) invalid();
  const references = {};
  for (const [key, sourcePath, packagePath] of [
    ['descriptor', 'plat/' + target + '/descr', '/ack/share/ack/descr/' + target],
    ['frontend', 'lib/descr/fe', '/ack/share/ack/descr/fe'],
  ]) {
    const ref = model[key];
    if (!exactKeys(ref, ['path', 'sha256']) || ref.path !== sourcePath ||
        typeof ref.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(ref.sha256)) invalid();
    // The exported descriptors are unchanged source bytes. The manifest's
    // source identity separately binds the frontend table compiled into ack.
    const entries = inventory.filter(entry => entry?.path === packagePath);
    if (entries.length !== 1 || entries[0].sha256 !== ref.sha256 ||
        entries[0].nativeSha256 !== ref.sha256) invalid();
    references[key] = {path: ref.path, sha256: ref.sha256};
  }
  return {schemaVersion: 1, profile: model.profile, architecture: model.architecture,
    em: {...model.em}, c, ...references};
}

/** Validate package declarations without compiling or instantiating any stage. */
export function compilerCapabilities(manifest) {
  const caps = manifest?.capabilities;
  const externalOnly = caps?.profile === 'external-em';
  if (manifest?.schemaVersion !== 1 || !manifest.driver || !manifest.stages ||
      typeof manifest.stages !== 'object' || Array.isArray(manifest.stages) ||
      !Array.isArray(caps?.languages) || !caps.languages.length ||
      (externalOnly ? (caps.languages.length !== 1 || caps.languages[0] !== 'em') :
        caps.languages.some(language => !['c', 'pascal', 'modula2', 'basic', 'fortran', 'occam', 'algol68'].includes(language))) ||
      new Set(caps.languages).size !== caps.languages.length ||
      !Array.isArray(caps.targets) || !caps.targets.length || caps.targets.length > 128 ||
      caps.targets.some(target => typeof target !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(target)) ||
      new Set(caps.targets).size !== caps.targets.length ||
      !Array.isArray(caps.optimization) || !caps.optimization.length ||
      caps.optimization.some(level => level !== 0 && level !== 1)) {
    throw manifestError('Unsupported compiler package capabilities');
  }
  // Existing CP/M packages remain readable. Additional targets always need
  // explicit output, resource and language declarations; no permissive default.
  const legacy = caps.targetDetails === undefined && caps.targets.length === 1 && caps.targets[0] === 'cpm';
  if (!legacy && (!caps.targetDetails || typeof caps.targetDetails !== 'object' ||
      Array.isArray(caps.targetDetails) ||
      Object.keys(caps.targetDetails).length !== caps.targets.length)) {
    throw manifestError('Compiler package omits target details');
  }
  const targetDetails = Object.create(null);
  const hasDataModels = Object.hasOwn(caps, 'dataModelSchemaVersion');
  if (hasDataModels && (caps.dataModelSchemaVersion !== 1 || legacy ||
      !Array.isArray(manifest.filesystemInventory))) {
    throw manifestError('Unsupported declared data model schema');
  }
  if (hasDataModels) canonicalFilesystemEntries(manifest.filesystemInventory);
  for (const target of caps.targets) {
    const detail = legacy ? {label: 'CP/M (Intel 8080)', languages: caps.languages,
      extension: '.com', optimization: caps.optimization, maxArtifactBytes: 64 * 1024,
      runner: manifest.runner?.target === 'cpm' ? 'cpm' : null,
      stages: Object.keys(manifest.stages)} : caps.targetDetails[target];
    if (!detail || typeof detail.label !== 'string' || !detail.label.length || detail.label.length > 120 ||
        !Array.isArray(detail.languages) || !detail.languages.length ||
        detail.languages.some(language => !caps.languages.includes(language)) ||
        new Set(detail.languages).size !== detail.languages.length ||
        typeof detail.extension !== 'string' || !/^\.[a-z0-9]{1,8}$/.test(detail.extension) ||
        !Array.isArray(detail.optimization) || !detail.optimization.length ||
        detail.optimization.some(level => !caps.optimization.includes(level)) ||
        !Number.isSafeInteger(detail.maxArtifactBytes) || detail.maxArtifactBytes <= 0 ||
        detail.maxArtifactBytes > MAX_ARTIFACT_BYTES ||
        !(detail.runner === null || (detail.runner === 'cpm' && target === 'cpm' && manifest.runner?.target === 'cpm') ||
          (detail.runner === 'em' && (target === 'em22' || target === 'em44') &&
            Array.isArray(detail.stages) && detail.stages.includes('/ack/lib/ack/em_int'))) ||
        (detail.note !== undefined && (typeof detail.note !== 'string' || detail.note.length > 1024)) ||
        (detail.languageProfiles !== undefined && (!detail.languageProfiles ||
          typeof detail.languageProfiles !== 'object' || Array.isArray(detail.languageProfiles) ||
          Object.entries(detail.languageProfiles).some(([language, profile]) =>
            !detail.languages.includes(language) ||
            !(profile === 'console' || (['c', 'pascal', 'modula2', 'basic', 'fortran', 'occam'].includes(language) && profile === 'integer') ||
              (language === 'pascal' && profile === 'compact-console'))))) ||
        !Array.isArray(detail.stages) || !detail.stages.length ||
        new Set(detail.stages).size !== detail.stages.length ||
        detail.stages.some(path => typeof path !== 'string' || !path.startsWith('/ack/') ||
          path.split('/').some(part => part === '..') || !Object.hasOwn(manifest.stages, path))) {
      throw manifestError('Invalid compiler target details: ' + target);
    }
    const hasPascalProfile = Object.hasOwn(detail, 'pascalConsoleProfile');
    const pascalExecution = detail.runner === 'em' && detail.extension === '.out' &&
      detail.optimization.includes(1) && detail.languages.includes('pascal') &&
      ['/ack/lib/ack/em_pc', '/ack/lib/ack/em_opt', '/ack/lib/ack/em_ass'].every(path =>
        detail.stages.includes(path));
    if (hasPascalProfile && (detail.pascalConsoleProfile !== 'classical-console-v1' ||
        target !== 'em44' || !pascalExecution)) {
      throw manifestError('Invalid Pascal console profile for ' + target);
    }
    if (Object.hasOwn(detail, 'dataModel') !== hasDataModels) {
      throw manifestError('Compiler package omits or mixes declared data models');
    }
    const dataModel = hasDataModels ? dataModelContract(detail.dataModel, target, manifest.filesystemInventory) : null;
    const cpmPascalExecution = target === 'cpm' && detail.runner === 'cpm' && detail.extension === '.com' &&
      detail.optimization.includes(1) && detail.languages.includes('pascal') &&
      dataModel?.architecture === 'i80' && dataModel.em.wordBytes === 2 && dataModel.em.pointerBytes === 2 &&
      ['/ack/lib/ack/em_pc', '/ack/lib/ack/em_opt', '/ack/lib/ack/cpm/ncg', '/ack/lib/ack/cpm/as',
        '/ack/lib/ack/em_led', '/ack/bin/aslod'].every(path => detail.stages.includes(path));
    const hasProvider = Object.hasOwn(detail, 'pascalCProviderVersion');
    if (hasProvider && (detail.pascalCProviderVersion !== 1 ||
        !(cpmPascalExecution || (pascalExecution && (target === 'em22' || hasPascalProfile))) ||
        !detail.languages.includes('c') || !detail.stages.includes('/ack/lib/ack/cpp.ansi') ||
        !detail.stages.includes('/ack/lib/ack/em_cemcom.ansi'))) {
      throw manifestError('Invalid Pascal C provider declaration for ' + target);
    }
    const hasAlgolRuntime = Object.hasOwn(detail, 'algolRuntimeProfile');
    if (hasAlgolRuntime && (target !== 'minix68k' ||
        detail.algolRuntimeProfile !== MINIX_SOFT_FLOAT_PROFILE ||
        !detail.languages.includes('algol68') ||
        !['/ack/lib/ack/em_a68s24', '/ack/lib/ack/em_led', '/ack/lib/ack/minix68k/cv']
          .every(path => detail.stages.includes(path)) ||
        !Array.isArray(manifest.filesystemInventory) ||
        !manifest.filesystemInventory.some(entry => entry?.path === MINIX_SOFT_FLOAT_ARCHIVE &&
          Number.isSafeInteger(entry.bytes) && entry.bytes > 0 &&
          typeof entry.sha256 === 'string' && /^[a-f0-9]{64}$/.test(entry.sha256)))) {
      throw manifestError('Invalid Algol runtime profile for ' + target);
    }
    targetDetails[target] = {
      label: detail.label, languages: [...detail.languages], extension: detail.extension,
      optimization: [...detail.optimization], maxArtifactBytes: detail.maxArtifactBytes,
      runner: detail.runner, stages: [...detail.stages],
      ...(hasProvider ? {pascalCProviderVersion: 1} : {}),
      ...(hasPascalProfile ? {pascalConsoleProfile: detail.pascalConsoleProfile} : {}),
      ...(hasAlgolRuntime ? {algolRuntimeProfile: MINIX_SOFT_FLOAT_PROFILE} : {}),
      note: detail.note ?? '', languageProfiles: {...(detail.languageProfiles ?? {})},
      ...(dataModel ? {dataModel} : {}),
    };
  }
  const defaultTarget = caps.defaultTarget ?? (caps.targets.includes('cpm') ? 'cpm' : caps.targets[0]);
  if (!caps.targets.includes(defaultTarget)) throw manifestError('Invalid default compiler target');
  // Optional external-EM ingress declaration (doc/EXTERNAL-EM.md).
  let externalEm = null;
  if (caps.externalEm !== undefined) {
    const em = caps.externalEm;
    if (!em || typeof em !== 'object' || Array.isArray(em) || !em.models ||
        typeof em.models !== 'object' || Array.isArray(em.models) || !Object.keys(em.models).length ||
        JSON.stringify(em.runtimes) !== '["c"]' ||
        !Array.isArray(em.targets) || !em.targets.length ||
        new Set(em.targets).size !== em.targets.length ||
        !Object.hasOwn(manifest.stages, '/ack/lib/ack/em_encode')) {
      throw manifestError('Invalid external EM capability');
    }
    const models = {};
    for (const [model, detail] of Object.entries(em.models)) {
      const qualified = Object.hasOwn(EXTERNAL_EM.models, model) && EXTERNAL_EM.models[model];
      // Older packages advertise only EM44 and put its targets at the top level.
      const targets = detail?.targets ?? (model === 'em44' && Object.keys(em.models).length === 1 ? em.targets : null);
      if (!qualified || detail?.word !== qualified.word || detail.pointer !== qualified.pointer ||
          !Array.isArray(targets) || !targets.length || new Set(targets).size !== targets.length ||
          targets.some(target => !qualified.targets.includes(target) ||
            !targetDetails[target]?.stages.includes('/ack/lib/ack/em_encode'))) {
        throw manifestError('Invalid external EM model: ' + model);
      }
      if (hasDataModels && targets.some(target =>
        targetDetails[target].dataModel.em.wordBytes !== detail.word ||
        targetDetails[target].dataModel.em.pointerBytes !== detail.pointer)) {
        throw manifestError('External EM capability conflicts with declared data model: ' + model);
      }
      models[model] = {word: detail.word, pointer: detail.pointer, targets: [...targets]};
    }
    const targets = new Set(Object.values(models).flatMap(model => model.targets));
    if (targets.size !== em.targets.length || em.targets.some(target => !targets.has(target))) {
      throw manifestError('Invalid external EM target list');
    }
    externalEm = {models, runtimes: ['c'], targets: [...em.targets]};
  }
  if (externalOnly && (!hasDataModels || !externalEm || externalEm.targets.length !== caps.targets.length)) {
    throw manifestError('External EM compiler profile requires target models and external EM on every target');
  }
  return {...(externalOnly ? {profile: 'external-em'} : {}),
    ...(hasDataModels ? {dataModelSchemaVersion: 1} : {}), languages: [...caps.languages], targets: [...caps.targets],
    optimization: [...caps.optimization], defaultTarget, targetDetails, externalEm};
}

export async function readCompilerCapabilities(base) {
  return compilerCapabilities(await readJSON(new URL('manifest.json', base)));
}

export async function readCompilerManifest(base, options) {
  const manifest = await readJSON(new URL('manifest.json', base), options);
  compilerCapabilities(manifest);
  return manifest;
}

export async function preloadCompilerResources(base, target, options) {
  const manifest = await readCompilerManifest(base, options);
  const capabilities = compilerCapabilities(manifest);
  if (!Object.hasOwn(capabilities.targetDetails, target)) {
    throw Object.assign(new Error('Compiler package does not support target ' + target),
      {name: 'CompileError', code: 'UNSUPPORTED_TARGET', target});
  }
  const detail = capabilities.targetDetails[target];
  const executables = [manifest.driver, ...detail.stages.map(path => manifest.stages[path])];
  const assets = new Set([manifest.filesystem,
    ...executables.flatMap(executable => [executable.module, executable.wasm])]);
  await Promise.all([...assets].map(async name => {
    // A preload warms the host's resource cache. Every compilation still owns
    // fresh worker/module state, and downloaded buffers need not be retained here.
    await readBytes(assetURL(name, base), options);
  }));
  return detail;
}

function compilationTarget(manifest, request) {
  const capabilities = compilerCapabilities(manifest);
  const target = request.target ?? 'cpm';
  if (!Object.hasOwn(capabilities.targetDetails, target)) {
    throw Object.assign(new Error('Compiler package does not support target ' + target),
      {name: 'CompileError', code: 'UNSUPPORTED_TARGET', target, language: request.language});
  }
  const detail = capabilities.targetDetails[target];
  if (request.pascalProvider && detail.pascalCProviderVersion !== 1) {
    throw Object.assign(new Error('Package does not support version 1 Pascal C providers on ' + target),
      {name: 'CompileError', code: 'UNSUPPORTED_LANGUAGE', target, language: request.language});
  }
  if (request.language === 'em') {
    const em = capabilities.externalEm;
    if (!em || !em.models[request.model]?.targets?.includes(target) ||
        !em.runtimes.includes(request.runtime)) {
      throw Object.assign(new Error('Compiler package does not support external ' + request.model +
        ' EM with the ' + request.runtime + ' runtime on ' + target),
        {name: 'CompileError', code: 'UNSUPPORTED_LANGUAGE', target, language: request.language});
    }
    if (request.entrypoints.some(path => path.endsWith('.c')) && !detail.languages.includes('c')) {
      throw Object.assign(new Error('Compiler package does not support C modules on ' + target),
        {name: 'CompileError', code: 'UNSUPPORTED_LANGUAGE', target, language: request.language});
    }
  } else if (!detail.languages.includes(request.language)) {
    throw Object.assign(new Error('Compiler package does not support ' + request.language + ' on ' + target),
      {name: 'CompileError', code: 'UNSUPPORTED_LANGUAGE', target, language: request.language});
  }
  if (!detail.optimization.includes(request.optimize)) {
    throw Object.assign(new Error('Compiler package does not support optimization ' + request.optimize + ' on ' + target),
      {name: 'CompileError', code: 'UNSUPPORTED_OPTION', target, language: request.language});
  }
  const output = request.output ?? 'program' + detail.extension;
  if (typeof output !== 'string' || !/^[A-Za-z0-9_.-]+$/.test(output) || output.length > 240 ||
      !output.endsWith(detail.extension) ||
      Object.keys(request.files).some(path => path === output || path.startsWith(output + '/'))) {
    throw Object.assign(new Error('output must be a new ' + detail.extension + ' filename for ' + target),
      {name: 'TypeError', code: 'INVALID_REQUEST', target, language: request.language});
  }
  return {target, detail, output};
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

export function decodeBase64(data) {
  if (typeof Uint8Array.fromBase64 === 'function') return Uint8Array.fromBase64(data);
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return bytes;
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

async function pascalProcedureRanges(artifact, listing, object) {
  const {EM_LOAD_IMAGE_VERSION, emLoadImageModel} = await import('./em.mjs');
  const sizes = emLoadImageModel(artifact);
  const view = new DataView(artifact.buffer, artifact.byteOffset, artifact.byteLength);
  const invalid = () => Object.assign(new Error('Pascal procedure listing does not match the linked EM44 image'),
    {code: 'INVALID_DEBUG_SYMBOLS'});
  if (artifact.length < 48 || sizes?.word !== 4 || sizes.pointer !== 4 ||
      view.getUint16(4, true) !== 0 || view.getUint16(6, true) !== EM_LOAD_IMAGE_VERSION) throw invalid();
  // The EM44 header gives the text length and procedure count. The image
  // ends with one (local bytes, entry PC) pair per procedure index.
  const textBytes = view.getUint32(16, true);
  const count = view.getUint32(24, true);
  const table = artifact.length - count * 8;
  if (table < 48 + textBytes) throw invalid();

  const rows = new TextDecoder().decode(Uint8Array.from(listing)).trimEnd().split('\n');
  if (rows.length !== count) throw invalid();
  const seen = new Set();
  const procedures = [];
  let endPC = textBytes;
  // Include runtime and provider rows when determining each range's end.
  for (const row of rows.reverse()) {
    const fields = /^ *(\d+)\t *[0-7]+\t *(\d+)\t([^\t]+)\t(.+)$/.exec(row);
    if (!fields) throw invalid();
    const [, start, index, name, input] = fields;
    const startPC = Number(start);
    const procedureIndex = Number(index);
    if (procedureIndex >= count || seen.has(procedureIndex) || startPC > endPC ||
        view.getUint32(table + 8 * procedureIndex + 4, true) !== startPC) throw invalid();
    seen.add(procedureIndex);
    if (input === object) procedures.push({emName: name.trim(), procedureIndex, startPC, endPC,
      frameBytes: view.getUint32(table + 8 * procedureIndex, true)});
    endPC = startPC;
  }
  if (!procedures.length) throw invalid();
  return procedures.reverse();
}

function pascalScalarSymbols(executable, compact, procedures) {
  const invalid = message => Object.assign(new Error(message), {code: 'INVALID_DEBUG_SYMBOLS'});
  const decoder = instantiate(executable, {
    thisProgram: 'em_decode',
    preRun: [module => module.FS.writeFile('/pascal.k', compact)],
  });
  // Use the ACK decoder so instruction operands and embedded strings cannot
  // be mistaken for STB records. Its memory is bounded by the stage limit.
  if (runMain(decoder, ['/pascal.k', '/pascal.e']) !== 0 ||
      !decoder.FS.analyzePath('/pascal.e').exists || decoder.FS.stat('/pascal.e').size > MAX_DEBUG_DECODE_BYTES) {
    throw invalid('Pascal debug decoding failed or exceeded 8 MiB');
  }
  const text = new TextDecoder().decode(decoder.FS.readFile('/pascal.e'));
  const typeDefinitions = new Map();
  const builtinTypes = new Map();
  let predeclared = true;
  const scopes = [];
  const byName = new Map(procedures.map(procedure => [procedure.emName, {locals: [], parameters: []}]));
  for (const line of text.split('\n')) {
    // ACK Pascal STB names and the scalar records supported here use ASCII.
    const record = /^ mes 12,'([A-Za-z_][A-Za-z0-9_]*):([^'\\]*)\\000',(\d+),(-?\d+),(\$\w+|-?\d+)$/.exec(line);
    if (!record) continue;
    const [, name, description, kind, size, value] = record;
    if (kind === '36') { // N_FUN
      predeclared = false;
      const scope = /^[MQ](\d+);/.exec(description);
      if (scope && value.startsWith('$')) scopes.push({id: scope[1], symbols: byName.get(value.slice(1))});
    } else if (kind === '196') { // N_SCOPE
      const end = /^E(\d+);$/.exec(description);
      if (end && scopes.pop()?.id !== end[1]) throw invalid('Unmatched Pascal debug scope');
    } else if (kind === '128') { // N_LSYM
      const declaration = /^t(\d+)(?:=(.*))?;$/.exec(description);
      if (declaration && size === '4' && value === '0') {
        const [, id, definition] = declaration;
        if (definition) typeDefinitions.set(id, definition);
        if (predeclared && (name === 'boolean' || name === 'char')) builtinTypes.set(name, id);
      }
      const reference = /^(\d+);$/.exec(description);
      const offset = Number(value);
      if (reference && size === '0' && offset <= -4 && offset % 4 === 0) {
        scopes.at(-1)?.symbols?.locals.push({name, offset, typeId: reference[1]});
      }
    } else if (kind === '160') { // N_PSYM
      // p marks a by-value parameter. v and i describe references and arrays.
      const reference = /^p(\d+);$/.exec(description);
      const offset = Number(value);
      if (reference && size === '0' && offset >= 0 && offset % 4 === 0) {
        scopes.at(-1)?.symbols?.parameters.push({name, offset, typeId: reference[1]});
      }
    }
  }
  if (scopes.length) throw invalid('Unclosed Pascal debug scope');
  const scalarTypes = new Map();
  for (const [id, definition] of typeDefinitions) {
    if (/^r\d+;-2147483648;2147483647$/.test(definition)) scalarTypes.set(id, 'int32');
  }
  // Subranges can use the same ordinal limits as char. Use the compiler's
  // predefined type identities to distinguish them from char and Boolean.
  const charId = builtinTypes.get('char');
  if (/^r\d+;0;255$/.test(typeDefinitions.get(charId))) scalarTypes.set(charId, 'char');
  const booleanId = builtinTypes.get('boolean');
  if (typeDefinitions.get(booleanId) === 'efalse:0,true:1,;') scalarTypes.set(booleanId, 'boolean');
  // Pascal emits ms_par immediately after the generated PRO. Use its name
  // here because a nested procedure's body precedes its enclosing PRO.
  const argumentSizes = new Map(Array.from(text.matchAll(/^ pro \$(\w+),[^\n]+\n mes 9,(\d+)$/gm),
    ([, name, size]) => [name, Number(size)]));
  const typed = ({name, offset, typeId}) => ({name, offset, type: scalarTypes.get(typeId)});
  for (const procedure of procedures) {
    const {locals, parameters} = byName.get(procedure.emName);
    procedure.locals = locals
      .filter(({offset, typeId}) => offset >= -procedure.frameBytes && scalarTypes.has(typeId))
      .map(typed);
    const size = argumentSizes.get(procedure.emName);
    if (Number.isSafeInteger(size) && size <= 0xffffffff && size % 4 === 0) {
      procedure.parameterBytes = size;
      procedure.parameters = parameters
        .filter(({offset, typeId}) => offset + 4 <= size && scalarTypes.has(typeId))
        .map(typed);
    }
  }
}

export async function runCompilation(base, request, onProgress = () => {}) {
  const started = performance.now();
  const baseURL = new URL(base);
  const manifest = await readJSON(new URL('manifest.json', baseURL));
  const {target, detail, output: outputName} = compilationTarget(manifest, request);
  const [driverExecutable, stagePairs, filesystem, debugDecoder] = await Promise.all([
    loadExecutable(manifest.driver, baseURL),
    Promise.all(detail.stages.map(async path =>
      [path, await loadExecutable(manifest.stages[path], baseURL)])),
    readJSON(assetURL(manifest.filesystem, baseURL)),
    request.debugSymbols && manifest.stages[EM_DECODE] ? loadExecutable(manifest.stages[EM_DECODE], baseURL) : null,
  ]);
  await verifyDataModelFiles(filesystem, detail.dataModel);
  const minixSoftFloat = request.language === 'algol68' &&
    detail.algolRuntimeProfile === MINIX_SOFT_FLOAT_PROFILE;
  if (minixSoftFloat) {
    const archived = filesystem.files.find(entry => entry.path === MINIX_SOFT_FLOAT_ARCHIVE);
    const expected = manifest.filesystemInventory.find(entry => entry.path === MINIX_SOFT_FLOAT_ARCHIVE);
    let bytes;
    try { if (typeof archived?.data === 'string') bytes = decodeBase64(archived.data); }
    catch { throw manifestError('Invalid MINIX68K software floating-point archive encoding'); }
    if (!bytes || bytes.byteLength !== expected.bytes || sha256Fallback(bytes) !== expected.sha256) {
      throw manifestError('MINIX68K software floating-point archive differs from the manifest');
    }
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
  let debugObject;
  let debugCompact;
  const procedureListing = [];

  const dispatch = (program, driverArgs) => {
    const pascalDebug = request.debugSymbols && program === '/ack/lib/ack/em_pc';
    const debugLink = request.debugSymbols && program === '/ack/lib/ack/em_ass';
    const argv = pascalDebug || debugLink ?
      [driverArgs[0], pascalDebug ? '-g' : '-p', ...driverArgs.slice(1)] : driverArgs;
    const record = { program, args: [...argv], exitCode: 127, durationMs: 0 };
    stages.push(record);
    const stageStarted = performance.now();
    onProgress({ event: 'start', stage: program, index: stages.length - 1 });
    try {
      if (stages.length > MAX_STAGES) throw new Error('Compiler stage budget exceeded');
      const executable = executables.get(program);
      if (!executable) throw new Error(`Compiler stage is outside the selected target: ${program}`);
      const parentFS = driver.FS;
      if (debugLink) {
        if (!debugObject || debugCompact || !driverArgs.includes(debugObject)) {
          throw new Error('Expected the Pascal compact EM in a single link stage');
        }
        if (parentFS.stat(debugObject).size > MAX_DEBUG_COMPACT_BYTES) {
          throw new Error('Pascal debug compact EM exceeds 1 MiB');
        }
        debugCompact = parentFS.readFile(debugObject);
        if (debugCompact[0] !== 0xad || debugCompact[1] !== 0) {
          throw new Error('Invalid Pascal debug compact EM');
        }
      }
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
        stdout: debugLink ? value => {
          if (value === null || value === undefined) return;
          if (procedureListing.length >= MAX_DEBUG_LISTING_BYTES) {
            throw new Error('Pascal debug procedure listing exceeds 256 KiB');
          }
          procedureListing.push(value);
        } : forward(1),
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
      if (pascalDebug && record.exitCode === 0) {
        if (debugObject || argv.at(-1) !== request.entrypoints[0] ||
            !/^[A-Za-z0-9_.-]*\.k$/.test(argv.at(-2))) {
          throw new Error('Unexpected EM44 Pascal debug stage output');
        }
        debugObject = argv.at(-2);
      }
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
    // External EM names its runtime explicitly: ACK otherwise selects startup
    // code and libraries only from a source-language suffix.
    exitCode = runMain(driver, ['-m' + target, '-O' + request.optimize,
      ...(minixSoftFloat ? ['-soft-float'] : []),
      ...(request.lineNumbers ? ['-NL'] : []),
      ...(request.language === 'em' ? ['-.' + request.runtime] : []),
      ...(request.pascalProvider ? ['-.p', '-Iprovider/include'] : []),
      ...(request.circuitProvider ? ['-Iprovider/include',
        ...({basic: ['-.bas'], pascal: ['-.p']}[request.language] || [])] : []),
      ...Object.entries(request.defines ?? {}).map(([name, value]) =>
        '-D' + name + (value === null ? '' : '=' + value)),
      ...request.entrypoints, '-o', outputName]);
  } catch (error) {
    hostErrors.push(error.message || String(error));
  }
  const decode = bytes => new TextDecoder().decode(new Uint8Array(bytes));
  const result = {
    target, language: request.language, filename: outputName,
    ...(request.pascalProvider ? {pascalProvider: request.pascalProvider} : {}),
    ...(request.circuitProvider ? {circuitProvider: request.circuitProvider} : {}),
    exitCode, stdout: decode(stdout), stderr: decode(stderr),
    stages, elapsedMs: performance.now() - started,
  };
  result.diagnostics = result.stdout + result.stderr +
    (hostErrors.length ? '\n' + hostErrors.join('\n') + '\n' : '');
  if (exitCode !== 0 || hostErrors.length) {
    throw Object.assign(new Error(result.diagnostics || `ACK exited with status ${exitCode}`),
      result, { name: 'CompileError', code: 'COMPILE_FAILED' });
  }
  const output = '/work/' + outputName;
  if (!driver.FS.analyzePath(output).exists) {
    throw Object.assign(new Error('ACK returned success without producing the requested artifact'),
      result, { name: 'CompileError', code: 'MISSING_ARTIFACT' });
  }
  const artifact = driver.FS.readFile(output);
  if (!artifact.length || artifact.byteLength > detail.maxArtifactBytes) {
    throw Object.assign(new Error(`${target} artifact is empty or exceeds ${detail.maxArtifactBytes} bytes`),
      result, { name: 'CompileError', code: 'ARTIFACT_LIMIT' });
  }
  if (request.debugSymbols) {
    if (!debugCompact) throw Object.assign(new Error('Missing Pascal debug object'), {code: 'INVALID_DEBUG_SYMBOLS'});
    const procedures = await pascalProcedureRanges(artifact, procedureListing, debugObject);
    if (debugDecoder) pascalScalarSymbols(debugDecoder, debugCompact, procedures);
    const debugSymbols = {schemaVersion: 1, imageSha256: sha256Fallback(artifact),
      source: request.entrypoints[0], compactEm: debugCompact, compactEmSha256: sha256Fallback(debugCompact), procedures};
    return {...result, artifact, debugSymbols};
  }
  return { ...result, artifact };
}
