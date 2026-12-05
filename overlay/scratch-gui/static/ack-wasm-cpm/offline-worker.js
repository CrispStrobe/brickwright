/* Optional ACK package cache. This worker never stores compiler requests/results. */
'use strict';

const baseURL = new URL('./', self.location.href);
const version = new URL(self.location.href).searchParams.get('version');
const prefix = 'ack-cpm-offline-v1:' + encodeURIComponent(baseURL.href) + ':';
const cacheName = prefix + version;
const manifestURL = new URL('manifest.json', baseURL).href;
const MAX_PACKAGE_BYTES = 128 * 1024 * 1024;
let manifestPromise;
let repairPromise;

function require(value, message) {
  if (!value) throw new Error(message);
}

async function digest(bytes) {
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

function parseManifest(bytes) {
  const manifest = JSON.parse(new TextDecoder().decode(bytes));
  require(manifest.schemaVersion === 1 && Array.isArray(manifest.files)
    && manifest.files.length > 0 && manifest.files.length <= 512,
  'Unsupported offline compiler manifest');
  const names = new Set();
  let total = bytes.byteLength;
  for (const file of manifest.files) {
    require(typeof file.path === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(file.path)
      && file.path !== 'manifest.json' && !names.has(file.path)
      && Number.isSafeInteger(file.bytes) && file.bytes >= 0
      && /^[0-9a-f]{64}$/.test(file.sha256), 'Invalid offline package file');
    names.add(file.path);
    total += file.bytes;
  }
  require(total <= MAX_PACKAGE_BYTES, 'Offline compiler package exceeds 128 MiB');
  const required = ['index.html', 'editor.mjs', 'offline.mjs', 'offline-worker.js',
    'ack.mjs', 'worker.mjs', 'runtime.mjs', manifest.filesystem,
    manifest.driver?.module, manifest.driver?.wasm];
  require(manifest.stages && typeof manifest.stages === 'object', 'Missing compiler stages');
  for (const stage of Object.values(manifest.stages)) required.push(stage?.module, stage?.wasm);
  // Compiler-only packages predate the optional execution worker. A package
  // that declares or advertises it must retain the entire runner dependency
  // chain, even when its selected compiler target is not CP/M.
  const runners = new Set();
  for (const [target, detail] of Object.entries(manifest.capabilities?.targetDetails || {})) {
    const runner = detail?.runner;
    if (runner == null) continue;
    require((runner === 'cpm' && target === 'cpm')
      || (runner === 'em' && (target === 'em22' || target === 'em44')), 'Unsupported offline runner');
    runners.add(runner);
  }
  if (runners.has('em')) {
    require(manifest.stages['/ack/lib/ack/em_int'], 'Missing full EM interpreter stage');
    required.push('em.mjs', 'em-worker.mjs', 'em-runtime.mjs', 'cpm-runtime.mjs', 'cpm.mjs');
  }
  if (manifest.runner != null || runners.has('cpm')) {
    require(manifest.runner && !Array.isArray(manifest.runner)
      && manifest.runner.target === 'cpm' && manifest.runner.cpu === '8080'
      && manifest.runner.apiVersion === 1, 'Unsupported or missing offline runner declaration');
    required.push('cpm.mjs', 'cpm-worker.mjs', 'cpm-runtime.mjs',
      manifest.runner.module, manifest.runner.wasm);
  }
  require(required.every(name => names.has(name)), 'Offline manifest omits a required compiler asset');
  return {manifest, total};
}

async function checkedBytes(response, expected, name) {
  require(response && response.ok && response.type !== 'opaque', 'Cannot read offline asset: ' + name);
  const bytes = await response.arrayBuffer();
  require(bytes.byteLength === expected.bytes && await digest(bytes) === expected.sha256,
    'Offline asset integrity check failed: ' + name);
  return bytes;
}

function responseFor(bytes, original) {
  const headers = new Headers(original.headers);
  // arrayBuffer() contains decoded bytes. Do not retain transport encoding or
  // lengths that belong to compressed network data.
  headers.delete('Content-Encoding');
  headers.delete('Content-Length');
  headers.set('Cache-Control', 'no-store');
  return new Response(bytes, {status: 200, headers});
}

async function notify(message) {
  for (const client of await self.clients.matchAll({type: 'window', includeUncontrolled: true})) {
    if (client.url.startsWith(baseURL.href)) client.postMessage({type: 'ack-offline-progress', version, ...message});
  }
}

async function populate(cleanupOnFailure) {
  require(/^[0-9a-f]{64}$/.test(version || ''), 'Missing offline manifest identity');
  let opened = false;
  let existing = false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);
  try {
    const response = await fetch(manifestURL, {cache: 'no-store', credentials: 'same-origin',
      redirect: 'error', signal: controller.signal});
    require(response.ok, 'Cannot download offline compiler manifest');
    const bytes = await response.arrayBuffer();
    require(bytes.byteLength <= 1024 * 1024 && await digest(bytes) === version,
      'Compiler package changed during offline installation; retry');
    const {manifest} = parseManifest(bytes);
    existing = await caches.has(cacheName);
    const cache = await caches.open(cacheName);
    opened = true;
    let completed = 0;
    let loaded = bytes.byteLength;
    await notify({phase: 'saving', completed, total: manifest.files.length, bytes: loaded});
    // Each write contains only independently verified bytes. A same-version
    // repair may run while a client exists; it never inserts a different build.
    for (const file of manifest.files) {
      const url = new URL(file.path, baseURL).href;
      const asset = await fetch(url, {cache: 'no-store', credentials: 'same-origin',
        redirect: 'error', signal: controller.signal});
      const data = await checkedBytes(asset, file, file.path);
      await cache.put(url, responseFor(data, asset));
      loaded += data.byteLength;
      await notify({phase: 'saving', completed: ++completed, total: manifest.files.length, bytes: loaded});
    }
    // The manifest is the completion record and is committed only after every
    // required file has passed its length/hash checks and its cache write.
    await cache.put(manifestURL, responseFor(bytes, response));
    // A resolved write is not enough: reopen the named cache and verify its
    // completion record and all bytes before installation or repair succeeds.
    // Keep this await inside the try so failed readback follows the same cleanup.
    return await status();
  } catch (error) {
    // A browser may notice a changed worker script before the server's
    // manifest is updated. That failed install can share the active version's
    // cache; its verified writes are harmless, but deleting that cache is not.
    if (opened && cleanupOnFailure && !existing) await caches.delete(cacheName);
    manifestPromise = undefined;
    await notify({phase: 'failed', message: error.message});
    throw error;
  } finally { clearTimeout(timer); }
}

function cachedManifest() {
  if (!manifestPromise) {
    manifestPromise = (async () => {
      const cache = await caches.open(cacheName);
      const response = await cache.match(manifestURL);
      require(response, 'Offline compiler cache is incomplete');
      const bytes = await response.arrayBuffer();
      require(await digest(bytes) === version, 'Offline compiler manifest is damaged');
      return parseManifest(bytes);
    })().catch(error => { manifestPromise = undefined; throw error; });
  }
  return manifestPromise;
}

async function status() {
  // Re-read the completion record as well as every asset: storage may have
  // been evicted or changed since this service worker last ran.
  manifestPromise = undefined;
  const {manifest, total} = await cachedManifest();
  const cache = await caches.open(cacheName);
  for (const file of manifest.files) {
    await checkedBytes(await cache.match(new URL(file.path, baseURL).href), file, file.path);
  }
  return {state: 'ready', manifestSha256: version, files: manifest.files.length + 1,
    bytes: total, scope: baseURL.href};
}

self.addEventListener('install', event => {
  // Do not skipWaiting: updates must not replace assets while an existing
  // page/worker is compiling with the previous package.
  event.waitUntil(populate(true));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await status();
    // Natural activation waits for previous clients to close. Only this
    // package's obsolete caches can be removed; other applications are intact.
    for (const name of await caches.keys()) {
      if (name !== cacheName && name.startsWith(prefix)
          && /^[0-9a-f]{64}$/.test(name.slice(prefix.length))) await caches.delete(name);
    }
    // Do not claim uncontrolled pages either: their loaded editor/compiler
    // modules may predate this package. The next navigation acquires control.
  })());
});

self.addEventListener('message', event => {
  if (!event.ports[0] || event.data?.version !== version
      || !['ack-offline-status', 'ack-offline-repair'].includes(event.data?.type)) return;
  const operation = event.data.type === 'ack-offline-repair'
    ? (repairPromise ??= populate(false).finally(() => { repairPromise = undefined; })) : status();
  event.waitUntil(operation.then(value => event.ports[0].postMessage({ok: true, ...value}),
    error => event.ports[0].postMessage({ok: false, message: error.message})));
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== baseURL.origin || !url.pathname.startsWith(baseURL.pathname)) return;
  // An explicit update request must reach the server even when this page is
  // controlled by an older package. It is never written to the offline cache.
  if (url.href === manifestURL + '?ack-offline-refresh=1') return;
  // Browser service-worker update checks have their own cache policy. Do not
  // substitute an older cached script for an explicit version registration.
  if (url.pathname === new URL('offline-worker.js', baseURL).pathname && url.search) return;
  event.respondWith((async () => {
    try {
      require(event.request.method === 'GET' && !url.search, 'Only package asset reads are available offline');
      const name = url.pathname === baseURL.pathname ? 'index.html' : url.pathname.slice(baseURL.pathname.length);
      const {manifest} = await cachedManifest();
      const file = name === 'manifest.json' ? null : manifest.files.find(item => item.path === name);
      require(name === 'manifest.json' || file, 'Asset is outside this offline compiler package');
      const cache = await caches.open(cacheName);
      const response = await cache.match(new URL(name, baseURL).href);
      require(response, 'Offline compiler asset is missing: ' + name);
      const bytes = file ? await checkedBytes(response, file, name) : await response.arrayBuffer();
      require(file || await digest(bytes) === version, 'Offline compiler manifest is damaged');
      return responseFor(bytes, response);
    } catch (error) {
      // Falling back to the server could combine stages from different builds.
      return new Response(error.message, {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
    }
  })());
});
