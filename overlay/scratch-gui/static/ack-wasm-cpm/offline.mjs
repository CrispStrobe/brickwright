/* Optional browser-only installation of one complete ACK package for offline use. */
const DEFAULT_TIMEOUT_MS = 120000;

function failure(code, message) {
  return Object.assign(new Error(message), {code});
}

function bounded(operation, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(failure('OFFLINE_TIMEOUT', 'Offline operation timed out.')), timeoutMs);
    Promise.resolve(operation).then(value => { clearTimeout(timer); resolve(value); },
      error => { clearTimeout(timer); reject(error); });
  });
}

function environment(base) {
  if (!globalThis.isSecureContext || !globalThis.navigator?.serviceWorker || !globalThis.crypto?.subtle) {
    throw failure('OFFLINE_UNSUPPORTED', 'Offline use requires HTTPS or localhost and service-worker support.');
  }
  const baseURL = new URL(base, import.meta.url);
  if (baseURL.origin !== location.origin || !baseURL.pathname.endsWith('/') || baseURL.search || baseURL.hash
      || !location.href.startsWith(baseURL.href)) {
    throw failure('OFFLINE_SCOPE', 'Open the compiler page within its same-origin package directory.');
  }
  return baseURL;
}

function owned(worker, baseURL) {
  if (!worker) return false;
  const url = new URL(worker.scriptURL);
  return url.origin === baseURL.origin && url.pathname === new URL('offline-worker.js', baseURL).pathname
    && /^[0-9a-f]{64}$/.test(url.searchParams.get('version') || '');
}

function request(worker, type, timeoutMs) {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const finish = (error, value) => {
      clearTimeout(timer);
      channel.port1.close();
      channel.port2.close();
      if (error) reject(error); else resolve(value);
    };
    const timer = setTimeout(() => finish(failure('OFFLINE_TIMEOUT', 'Offline compiler did not respond in time.')), timeoutMs);
    channel.port1.onmessage = event => {
      if (event.data?.ok) {
        const {ok, ...value} = event.data;
        finish(null, value);
      } else finish(failure('OFFLINE_INSTALL_FAILED', event.data?.message || 'Offline cache is incomplete.'));
    };
    channel.port1.onmessageerror = () => finish(failure('OFFLINE_INSTALL_FAILED', 'Invalid offline worker reply.'));
    try {
      worker.postMessage({type, version: new URL(worker.scriptURL).searchParams.get('version')}, [channel.port2]);
    } catch (error) { finish(error); }
  });
}

async function registrationAt(baseURL) {
  const registration = await navigator.serviceWorker.getRegistration(baseURL.href);
  return registration?.scope === baseURL.href ? registration : null;
}

/** Inspect a complete installed package without making any network requests. */
export async function getOfflineCompilerStatus({baseURL = new URL('./', import.meta.url)} = {}) {
  let base;
  try { base = environment(baseURL); }
  catch (error) { return {state: error.code === 'OFFLINE_UNSUPPORTED' ? 'unsupported' : 'failed', message: error.message}; }
  const registration = await bounded(registrationAt(base), DEFAULT_TIMEOUT_MS);
  const worker = registration?.waiting || registration?.active;
  if (!worker) return {state: 'available', scope: base.href};
  if (!owned(worker, base)) return {state: 'failed', message: 'Another application owns this service-worker scope.'};
  try {
    const result = await request(worker, 'ack-offline-status', DEFAULT_TIMEOUT_MS);
    return {...result, state: worker === registration.waiting ? 'update-ready' : 'ready'};
  } catch (error) { return {state: 'failed', message: error.message, scope: base.href}; }
}

/**
 * Explicitly download and verify every asset in manifest.json, then install a
 * service worker scoped to this package directory. The calling page must be in
 * that directory. Returns only after every cache write and verification passes.
 *
 * `ready` means an active complete package, used on the next navigation. An
 * initially uncontrolled page is not forcibly adopted. `update-ready` means a complete new
 * package waits for existing pages/workers to close; no forced activation can
 * replace compiler stages midway through a running request. Reopen the page
 * after closing its other tabs to use that update. Browser storage can still be
 * evicted; getOfflineCompilerStatus checks retained bytes on each page startup.
 * Progress objects have phase, completed, total, and bytes (or a failed message).
 * Neither source files nor produced programs are saved by this API.
 */
export async function installOfflineCompiler({baseURL = new URL('./', import.meta.url),
  onProgress, timeoutMs = DEFAULT_TIMEOUT_MS} = {}) {
  const base = environment(baseURL);
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0 || timeoutMs > 300000) {
    throw failure('OFFLINE_TIMEOUT', 'timeoutMs must be between 0 and 300000.');
  }
  const deadline = Date.now() + timeoutMs;
  const remaining = () => Math.max(1, deadline - Date.now());
  let registration = await bounded(registrationAt(base), remaining());
  for (const worker of [registration?.active, registration?.waiting, registration?.installing]) {
    if (worker && !owned(worker, base)) {
      throw failure('OFFLINE_CONFLICT', 'Another application owns this service-worker scope.');
    }
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), remaining());
  let version;
  let lastError;
  const progress = event => {
    if (event.data?.type !== 'ack-offline-progress' || event.data.version !== version) return;
    if (event.data.phase === 'failed') lastError = event.data.message;
    if (typeof onProgress === 'function') {
      try { onProgress(event.data); } catch (_) { /* UI callbacks cannot corrupt installation. */ }
    }
  };
  navigator.serviceWorker.addEventListener('message', progress);
  try {
    const response = await fetch(new URL('manifest.json?ack-offline-refresh=1', base),
      {cache: 'no-store', credentials: 'same-origin', redirect: 'error', signal: controller.signal});
    if (!response.ok) throw failure('OFFLINE_INSTALL_FAILED', 'Cannot download offline compiler manifest.');
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > 1024 * 1024) throw failure('OFFLINE_INSTALL_FAILED', 'Compiler manifest exceeds 1 MiB.');
    version = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
      byte => byte.toString(16).padStart(2, '0')).join('');
    const scriptURL = new URL('offline-worker.js?version=' + version, base).href;
    registration = await bounded(navigator.serviceWorker.register(scriptURL,
      {scope: base.href, updateViaCache: 'none'}), remaining());
    const worker = await new Promise((resolve, reject) => {
      const watched = new Set();
      const finish = (error, value) => {
        clearTimeout(waitTimer);
        registration.removeEventListener('updatefound', check);
        for (const item of watched) item.removeEventListener('statechange', check);
        if (error) reject(error); else resolve(value);
      };
      const check = () => {
        for (const candidate of [registration.installing, registration.waiting, registration.active]) {
          if (!candidate || candidate.scriptURL !== scriptURL) continue;
          if (!watched.has(candidate)) { watched.add(candidate); candidate.addEventListener('statechange', check); }
          if (candidate.state === 'activated' || (candidate.state === 'installed'
              && registration.active && registration.active !== candidate)) {
            finish(null, candidate); return;
          }
        }
        if ([...watched].some(item => item.state === 'redundant')) {
          finish(failure('OFFLINE_INSTALL_FAILED', lastError || 'Offline compiler installation failed.'));
        }
      };
      const waitTimer = setTimeout(() => finish(failure('OFFLINE_TIMEOUT', lastError || 'Offline installation timed out.')), remaining());
      registration.addEventListener('updatefound', check);
      check();
    });
    let result;
    try { result = await request(worker, 'ack-offline-status', remaining()); }
    catch (error) {
      // A reused active version can have evicted/damaged storage. Refill only
      // that same manifest's verified bytes, leaving any still-valid files intact.
      if (Date.now() >= deadline) throw error;
      result = await request(worker, 'ack-offline-repair', remaining());
    }
    return {...result, state: worker.state === 'installed' ? 'update-ready' : 'ready'};
  } catch (error) {
    if (error.code?.startsWith?.('OFFLINE_')) throw error;
    throw failure(error.name === 'AbortError' ? 'OFFLINE_TIMEOUT' : 'OFFLINE_INSTALL_FAILED',
      lastError || error.message || 'Offline compiler installation failed.');
  } finally {
    clearTimeout(timer);
    navigator.serviceWorker.removeEventListener('message', progress);
  }
}
