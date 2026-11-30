// SPDX-License-Identifier: BSD-3-Clause
const CAPTURE_KEY = 'bw-diagnostic-capture';
const LIMIT = 500;
const entries = [];
const subscribers = new Set();
let sequence = 0;
let enabled = false;
let nativeSubscription;

try { enabled = globalThis.localStorage?.getItem(CAPTURE_KEY) === '1'; } catch { /* Use the session preference. */ }

const publish = () => {
    subscribers.forEach(listener => {
        try { listener(); } catch { /* A viewer must never interrupt the operation being logged. */ }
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
    publish();
};

/** Record operation metadata. Call sites supply identifiers and outcomes. */
export const recordDiagnostic = (area, event, fields = {}, level = 'info') => {
    if (!enabled) return;
    const metadata = {};
    for (const [key, value] of Object.entries(fields)) {
        if (typeof value === 'string') metadata[key] = value.slice(0, 160);
        else if (typeof value === 'boolean' || Number.isFinite(value)) metadata[key] = value;
    }
    entries.push({id: ++sequence, time: new Date().toISOString(), level, area, event, fields: metadata});
    if (entries.length > LIMIT) entries.shift();
    publish();
    return sequence;
};

// Keep stack frame names while dropping error messages, file paths and URLs.
export const diagnosticErrorFields = error => ({
    error: error?.name,
    stack: typeof error?.stack === 'string' ? error.stack.split('\n')
        .flatMap(line => /^(?:\s+at )?([\w.$]+)(?:@| \()/.exec(line)?.[1] || [])
        .slice(0, 6).join(' > ') : undefined
});

const updateNativeSubscription = () => {
    if (!enabled) {
        nativeSubscription?.stop?.();
        nativeSubscription = null;
        return;
    }
    const events = globalThis.window?.__TAURI__?.event;
    if (!events?.listen || nativeSubscription) return;
    const subscription = {};
    nativeSubscription = subscription;
    Promise.resolve().then(() => events.listen('log://log', ({payload}) => {
        if (nativeSubscription === subscription && typeof payload?.message === 'string') {
            recordDiagnostic('native', payload.message.slice(0, 160), {}, ({4: 'warn', 5: 'error'})[payload.level] || 'info');
        }
    })).then(stop => {
        if (nativeSubscription === subscription) subscription.stop = stop;
        else stop();
    }).catch(() => {
        if (nativeSubscription !== subscription) return;
        nativeSubscription = null;
        recordDiagnostic('native', 'log subscription failed', {}, 'warn');
    });
};

export const setDiagnosticCapture = value => {
    if (enabled === value) return;
    enabled = value;
    try { globalThis.localStorage?.setItem(CAPTURE_KEY, value ? '1' : '0'); } catch { /* Use the session preference. */ }
    updateNativeSubscription();
    if (value) recordDiagnostic('app', 'diagnostic capture enabled');
    else publish();
};

export const formatDiagnosticEntry = ({time, level, area, event, fields}) =>
    `${time} ${level.toUpperCase()} [${area}] ${event}${Object.keys(fields).length ? ` ${JSON.stringify(fields)}` : ''}`;

export const attachVmDiagnostics = runtime => {
    updateNativeSubscription();
    const events = {
        PROJECT_LOADED: 'project loaded',
        PROJECT_START: 'start requested',
        PROJECT_RUN_START: 'scripts running',
        PROJECT_RUN_STOP: 'scripts finished',
        PROJECT_STOP_ALL: 'stop requested'
    };
    const handlers = Object.entries(events).map(([event, label]) => [event, () => recordDiagnostic('vm', label)]);
    let attached = false;
    const sync = () => {
        if (attached === enabled) return;
        attached = enabled;
        handlers.forEach(([event, listener]) => {
            if (attached) runtime.on(event, listener);
            else runtime.removeListener(event, listener);
        });
    };
    const unsubscribe = subscribeToDiagnostics(sync);
    sync();
    return () => {
        unsubscribe();
        if (attached) handlers.forEach(([event, listener]) => runtime.removeListener(event, listener));
    };
};
