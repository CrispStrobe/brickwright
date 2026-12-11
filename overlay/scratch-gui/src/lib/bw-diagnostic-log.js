// SPDX-License-Identifier: BSD-3-Clause
const CAPTURE_KEY = 'bw-diagnostic-capture';
const SESSION_KEY = 'bw-diagnostic-session-v1';
const LIMIT = 500;
const LEVELS = new Set(['trace', 'debug', 'info', 'warn', 'error']);
const NATIVE_LEVELS = {1: 'trace', 2: 'debug', 3: 'info', 4: 'warn', 5: 'error'};
const entries = [];
const subscribers = new Set();
const captureListeners = new Set();
const vmObservers = new WeakMap();
let sequence = 0;
let enabled = false;
let nativeSubscription;
let pendingUpdate = false;

const singleLine = (value, limit) => typeof value === 'string' ?
    value.slice(0, limit).replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029]/g, ' ') : '';

const metadataFrom = fields => {
    try {
        const descriptors = Object.entries(Object.getOwnPropertyDescriptors(fields ?? {}));
        return Object.freeze(Object.fromEntries(descriptors.filter(([key, {value}]) => /^[\w.-]{1,48}$/.test(key) &&
            (typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)))
            .slice(0, 20).map(([key, {value}]) => [key, typeof value === 'string' ? singleLine(value, 160) : value])));
    } catch { return Object.freeze({}); }
};

const entryFrom = ({id, time, level, area, event, fields}) => Object.freeze({
    id, time, level: LEVELS.has(level) ? level : 'info',
    area: singleLine(area, 48) || 'app', event: singleLine(event, 160) || 'operation', fields: metadataFrom(fields)
});

const saveSession = () => {
    try {
        if (enabled && entries.length) globalThis.sessionStorage?.setItem(SESSION_KEY, JSON.stringify(entries));
        else globalThis.sessionStorage?.removeItem(SESSION_KEY);
    } catch { /* The in-memory log works when storage is denied or full. */ }
};

try { enabled = globalThis.localStorage?.getItem(CAPTURE_KEY) === '1'; } catch { /* Use the session preference. */ }
if (enabled) {
    try {
        const stored = JSON.parse(globalThis.sessionStorage?.getItem(SESSION_KEY) || 'null');
        if (Array.isArray(stored)) {
            for (const row of stored.slice(-LIMIT)) {
                if (Number.isSafeInteger(row?.id) && row.id > sequence &&
                    typeof row.time === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(row.time)) {
                    sequence = row.id;
                    entries.push(entryFrom(row));
                }
            }
        }
    } catch { /* An incomplete session log can be discarded. */ }
} else saveSession();

const notify = listeners => {
    for (const listener of [...listeners]) {
        if (!listeners.has(listener)) continue;
        try { listener(); } catch { /* A viewer must never interrupt the operation being logged. */ }
    }
};

const scheduleUpdate = () => {
    if (pendingUpdate) return;
    pendingUpdate = true;
    queueMicrotask(() => {
        pendingUpdate = false;
        saveSession();
        notify(subscribers);
    });
};

export const diagnosticCaptureEnabled = () => enabled;
export const diagnosticEntries = () => entries.slice();
export const subscribeToDiagnostics = listener => {
    subscribers.add(listener);
    return () => subscribers.delete(listener);
};

export const clearDiagnostics = () => {
    entries.length = 0;
    saveSession();
    notify(subscribers);
};

/** Record operation metadata. Call sites supply identifiers and outcomes, never source or payloads. */
export const recordDiagnostic = (area, event, fields = {}, level = 'info') => {
    if (!enabled) return;
    entries.push(entryFrom({id: ++sequence, time: new Date().toISOString(), level, area, event, fields}));
    if (entries.length > LIMIT) entries.shift();
    scheduleUpdate();
    return sequence;
};

// Keep function names from V8 or WebKit stacks. Never use exception messages,
// thrown strings, engine locations, project paths or URL-only frames as labels.
const errorNames = new Set(['Error', 'AggregateError', 'TypeError', 'SyntaxError', 'ReferenceError', 'RangeError',
    'URIError', 'EvalError', 'AbortError', 'TimeoutError', 'NetworkError', 'NotAllowedError', 'NotSupportedError',
    'DataCloneError', 'InvalidStateError', 'SecurityError', 'QuotaExceededError']);
export const diagnosticErrorFields = error => {
    try {
        const name = errorNames.has(error?.name) ? error.name : 'Error';
        const stack = typeof error?.stack === 'string' ? error.stack.slice(0, 8192).split('\n')
            .flatMap(line => /^\s+at (?:async |new )?([\w.$]+)(?: \[as [\w.$]+\])? \(/.exec(line)?.[1] ||
                /^([\w.$]+)@(?:\S+:\d+|\[native code\])/.exec(line)?.[1] || [])
            .slice(0, 6).join(' > ') : undefined;
        return {error: name, stack};
    } catch { return {error: 'Error'}; }
};

const stopNative = stop => {
    if (typeof stop !== 'function') return;
    try { Promise.resolve(stop()).catch(() => {}); } catch { /* The native listener may already be gone. */ }
};

const updateNativeSubscription = () => {
    const events = enabled && globalThis.window?.__TAURI__?.event;
    if (events && nativeSubscription?.events === events) return;
    const previous = nativeSubscription;
    nativeSubscription = null;
    stopNative(previous?.stop);
    if (!events?.listen) return;
    const subscription = {events};
    nativeSubscription = subscription;
    Promise.resolve().then(() => {
        if (nativeSubscription !== subscription) return undefined;
        return events.listen('log://log', ({payload} = {}) => {
            if (nativeSubscription === subscription && typeof payload?.message === 'string') {
                recordDiagnostic('native', payload.message, {}, NATIVE_LEVELS[payload.level] || 'info');
            }
        });
    }).then(stop => {
        if (nativeSubscription !== subscription) { stopNative(stop); return; }
        if (typeof stop !== 'function') throw new Error('Native log listener unavailable');
        subscription.stop = stop;
    }).catch(error => {
        if (nativeSubscription !== subscription) return;
        nativeSubscription = null;
        recordDiagnostic('native', 'log subscription failed', diagnosticErrorFields(error), 'warn');
    });
};

export const setDiagnosticCapture = value => {
    const next = value === true;
    if (enabled === next) {
        if (next) updateNativeSubscription();
        return;
    }
    enabled = next;
    try { globalThis.localStorage?.setItem(CAPTURE_KEY, next ? '1' : '0'); } catch { /* Use the session preference. */ }
    updateNativeSubscription();
    notify(captureListeners);
    if (next) recordDiagnostic('app', 'diagnostic capture enabled');
    else saveSession();
    notify(subscribers);
};

export const formatDiagnosticEntry = ({id, time, level, area, event, fields}) =>
    `${time} ${level.toUpperCase()} [${area}] ${event}${Object.keys(fields).length ? ` ${JSON.stringify(fields)}` : ''} #${id}`;

export const filterDiagnosticEntries = (rows, {query = '', level = ''} = {}) => {
    const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    return rows.filter(row => {
        if (level && row.level !== level) return false;
        if (!terms.length) return true;
        const line = formatDiagnosticEntry(row).toLowerCase();
        return terms.every(term => line.includes(term));
    });
};

/** A VM or window may have several mounted GUI owners but needs one set of observers. */
const observeCapture = (observers, target, attach) => {
    let observer = observers.get(target);
    if (!observer) {
        let detach;
        const sync = () => {
            if (enabled && !detach) detach = attach();
            else if (!enabled && detach) { detach(); detach = undefined; }
        };
        observer = {count: 0, dispose() {
            captureListeners.delete(sync);
            detach?.();
            observers.delete(target);
        }};
        observers.set(target, observer);
        captureListeners.add(sync);
        sync();
    }
    observer.count++;
    let disposed = false;
    return () => {
        if (disposed) return;
        disposed = true;
        if (--observer.count === 0) observer.dispose();
    };
};

const VM_EVENTS = {
    PROJECT_LOADED: 'project loaded',
    PROJECT_START: 'start requested',
    PROJECT_RUN_START: 'scripts running',
    PROJECT_RUN_STOP: 'scripts finished',
    PROJECT_STOP_ALL: 'stop requested'
};

export const attachVmDiagnostics = runtime => {
    updateNativeSubscription();
    if (!runtime?.on || !runtime?.removeListener) return () => {};
    return observeCapture(vmObservers, runtime, () => {
        const handlers = Object.entries(VM_EVENTS).map(([event, label]) => [event, () => recordDiagnostic('vm', label)]);
        handlers.forEach(([event, listener]) => runtime.on(event, listener));
        return () => handlers.forEach(([event, listener]) => runtime.removeListener(event, listener));
    });
};

const windowObservers = new WeakMap();
export const attachWindowDiagnostics = (host = globalThis.window) => {
    if (!host?.addEventListener) return () => {};
    return observeCapture(windowObservers, host, () => {
        const resourceTypes = new Set(['script', 'link', 'img', 'audio', 'video', 'source']);
        const failed = event => {
            const tag = event.target?.localName;
            if (resourceTypes.has(tag)) recordDiagnostic('app', 'resource load failed', {element: tag}, 'warn');
            else if (event.target === host || event.error) {
                recordDiagnostic('app', 'uncaught JavaScript error', diagnosticErrorFields(event.error), 'error');
            }
        };
        const rejected = event => recordDiagnostic('app', 'unhandled promise rejection', diagnosticErrorFields(event.reason instanceof Error ? event.reason : null), 'error');
        const contextLost = () => recordDiagnostic('app', 'WebGL context lost', {}, 'warn');
        host.addEventListener('error', failed, true);
        host.addEventListener('unhandledrejection', rejected);
        host.addEventListener('webglcontextlost', contextLost, true);
        host.addEventListener('pagehide', saveSession);
        return () => {
            host.removeEventListener('error', failed, true);
            host.removeEventListener('unhandledrejection', rejected);
            host.removeEventListener('webglcontextlost', contextLost, true);
            host.removeEventListener('pagehide', saveSession);
        };
    });
};
