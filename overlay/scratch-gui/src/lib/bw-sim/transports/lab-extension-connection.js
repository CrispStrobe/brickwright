// SPDX-License-Identifier: BSD-3-Clause
// Connect through the loaded extension's own block primitives. Requests for the
// same runtime are serialized across providers, including cancellation and
// cleanup, so a delayed connect cannot outlive a provider handoff.
const queues = new WeakMap();
const legacyQueues = new WeakMap();
const legacyState = runtime => {
    let state = legacyQueues.get(runtime);
    if (!state) { state = {tail: Promise.resolve(), failure: null, radio: null, closing: null}; legacyQueues.set(runtime, state); }
    return state;
};

export const labProviderRetirementFailure = vm => legacyQueues.get(vm?.runtime)?.failure || null;

const releaseLegacyRadio = async (state, radio) => {
    if (!radio) return;
    if (state.closing?.radio === radio) return state.closing.result;
    if (state.radio !== radio) return;
    state.radio = null;
    const result = Promise.resolve().then(() => radio.disconnect()).catch(error => {
        state.failure ||= error;
        throw error;
    });
    state.closing = {radio, result};
    try { await result; }
    finally { state.closing = null; }
};

export const retireLabLegacyRadio = radio => {
    const state = legacyQueues.get(radio.vm?.runtime);
    if (!state) return Promise.resolve();
    const closed = state.tail.then(() => releaseLegacyRadio(state, radio));
    state.tail = closed.then(() => undefined, () => undefined);
    return closed;
};

// Keep the existing Bluetooth helpers intact, but order their provider work
// against virtual requests, including across replacement panes on the same VM.
// Capture predecessors before publishing this operation to avoid wait cycles.
export const serializeLabLegacyConnection = ({vm, connect, isCurrent = () => true, radio = null}) => {
    const runtime = vm?.runtime;
    if (!runtime || typeof connect !== 'function') throw new TypeError('The program runtime is unavailable.');
    const state = legacyState(runtime);
    const previous = state.tail;
    const queue = queues.get(runtime);
    const retirement = queue?.ticket ? queue.ticket.cancel() : queue?.tail;
    const retired = Promise.resolve(retirement).catch(error => { if (!state.failure) state.failure = error; throw error; });
    const ready = Promise.all([previous, retired]).then(async () => {
        if (state.failure) throw state.failure;
        if (!isCurrent()) throw abort();
        await releaseLegacyRadio(state, state.radio);
        if (!isCurrent()) throw abort();
        state.radio = radio;
        try {
            const result = await connect();
            if (!isCurrent()) throw abort();
            return result;
        } catch (error) {
            try { await releaseLegacyRadio(state, radio); }
            catch (cleanupError) { throw new AggregateError([error, cleanupError], 'Lab radio connection and cleanup failed'); }
            throw error;
        }
    });
    state.tail = ready.then(() => undefined, () => undefined);
    return ready;
};

const abort = () => new DOMException('The Robot Lab connection request was replaced.', 'AbortError');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const planFor = (id, route) => {
    if (id === 'ev3comprehensive' && ['serial', 'bridge'].includes(route)) return {
        configure: [['setMode', {MODE: route}]],
        connect: ['connect', {PARAM: route === 'bridge' ? 'ws://localhost:8080' : ''}], close: 'disconnect', status: 'isConnected'
    };
    if (id === 'legonxt' && ['serial', 'bridge'].includes(route)) return {
        configure: [['setConnectionMode', {MODE: route === 'serial' ? 'direct' : 'bridge'}]],
        connect: ['connect', {URL: route === 'bridge' ? 'ws://localhost:8765' : ''}], close: 'disconnect', status: 'isConnected'
    };
    if (id === 'spikeprime' && route === 'bridge') return {
        configure: [], connect: ['connectHubAt', {URL: 'localhost:8081'}], close: 'disconnectHub', status: 'isConnected', portReport: true
    };
    if (['legopoweredup', 'legoboostunified'].includes(id) && route === 'http') return {
        configure: [['setConnectionType', {TYPE: 'bridge'}], ['setBridgeURL', {URL: 'http://localhost:8080'}]],
        connect: ['connect', {}], close: 'disconnect', status: 'isConnected'
    };
    if (id === 'scratchtoev3' && route === 'http') return {
        configure: [['setConnectionMode', {MODE: 'http', IP: '127.0.0.1', PORT: 8080}]],
        connect: ['testConnection', {}], close: 'disableStreaming', status: null
    };
    throw new TypeError(`The ${id} extension does not support the selected Lab connection.`);
};

// timeoutMs bounds status polling only. Provider operations keep their own
// lifetimes; cancellation fences their result and serializes cleanup. The pane
// must stop clocks/invalidate routes immediately, without awaiting that cleanup
// before displaying a replacement scene.
export const createLabExtensionConnection = ({vm, extensionId, route, isCurrent = () => true,
    host = globalThis, wait = sleep, timeoutMs = 15000, beforeConnect = () => {}} = {}) => {
    const plan = planFor(extensionId, route);
    const runtime = vm?.runtime;
    if (!runtime?._primitives) throw new TypeError('The program runtime is unavailable.');
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0 || timeoutMs > 30000) throw new TypeError('Invalid connection status wait.');
    const primitives = new Map();
    const peripheral = plan.portReport ? runtime.peripheralExtensions?.[extensionId] : null;
    if (plan.portReport && !peripheral) throw new Error('The SPIKE extension peripheral is unavailable.');
    for (const opcode of [plan.close, plan.connect[0], ...plan.configure.map(([op]) => op), plan.status].filter(Boolean)) {
        const fn = runtime._primitives[`${extensionId}_${opcode}`];
        if (typeof fn !== 'function') throw new Error(`The ${extensionId} extension is not loaded (${opcode}).`);
        primitives.set(opcode, fn);
    }
    let queue = queues.get(runtime);
    if (!queue) {
        queue = {tail: Promise.resolve(), ticket: null, providerOwner: null};
        queues.set(runtime, queue);
    }
    const enqueue = work => {
        const result = queue.tail.then(work);
        // Only the internal queue settles errors here. The caller's ready and
        // cancel promises retain their rejection for visible error handling.
        queue.tail = result.then(() => undefined, () => undefined);
        return result;
    };
    const previousCleanup = queue.ticket ? queue.ticket.cancel() : Promise.resolve();
    const legacy = legacyState(runtime);
    const previousLegacy = legacy.tail;
    const previousResult = previousCleanup.then(() => null, error => ({error}));
    const ticket = {active: true, cancel: null};
    queue.ticket = ticket;
    const isActive = () => ticket.active && queue.ticket === ticket &&
        (!plan.portReport || runtime.peripheralExtensions?.[extensionId] === peripheral) &&
        [...primitives].every(([opcode, fn]) => runtime._primitives?.[`${extensionId}_${opcode}`] === fn);
    const current = () => isActive() && isCurrent() && isActive();
    const invoke = async (opcode, args = {}) => {
        if (!current()) throw abort();
        const result = await primitives.get(opcode)(args, {runtime});
        if (!current()) throw abort();
        return result;
    };
    let cleanupFailure = null;
    const close = async () => {
        if (queue.providerOwner !== ticket) {
            if (cleanupFailure) throw cleanupFailure;
            return;
        }
        // Clear ownership first, including when the producer's close throws.
        queue.providerOwner = null;
        try { await primitives.get(plan.close)({}, {runtime}); }
        catch (error) { cleanupFailure = error; if (!legacy.failure) legacy.failure = error; throw error; }
    };
    let closing = null;
    ticket.cancel = () => {
        ticket.active = false;
        if (queue.ticket === ticket) queue.ticket = null;
        if (!closing) closing = enqueue(close);
        return closing;
    };
    const ready = enqueue(async () => {
        const previous = await previousResult;
        await previousLegacy;
        if (previous) throw previous.error;
        if (legacy.failure) throw legacy.failure;
        if (!current()) throw abort();
        await releaseLegacyRadio(legacy, legacy.radio);
        if (!current()) throw abort();
        // Install routes only once the old runtime producer has retired.
        await beforeConnect();
        if (!current()) throw abort();
        queue.providerOwner = ticket;
        try {
            await invoke(plan.close);
            for (const [opcode, args] of plan.configure) await invoke(opcode, args);
            await invoke(...plan.connect);
            if (plan.status) {
                let connected = false;
                let elapsed = 0;
                while (elapsed <= timeoutMs) {
                    const transportConnected = await invoke(plan.status) === true;
                    // SPIKE 2.x announces its port report after opening the
                    // REPL. Until it arrives, sensor reporters return defaults
                    // (including distance 0). Read the actual consumer cache;
                    // a real zero reading is valid once the report exists.
                    const ports = plan.portReport ? peripheral.portValues : null;
                    if (!current()) throw abort();
                    const reportReady = !plan.portReport || ['A', 'B', 'C', 'D', 'E', 'F']
                        .every(port => Object.hasOwn(ports || {}, port) && typeof ports[port]?.type === 'string');
                    if (transportConnected && reportReady) { connected = true; break; }
                    if (elapsed >= timeoutMs) break;
                    const step = Math.min(50, timeoutMs - elapsed);
                    await wait(step);
                    elapsed += step;
                    if (!current()) throw abort();
                }
                if (!connected) throw new Error(`No connection from ${extensionId} to its Lab brick.`);
            } else {
                // ev3dev's test block returns translated prose, not a Boolean.
                // Check the owned endpoint's actual protocol response instead
                // of treating any nonempty error string as success.
                const response = await host.fetch('http://127.0.0.1:8080/');
                const body = await response.json();
                if (!current()) throw abort();
                if (!response.ok || body.status !== 'ev3_bridge_active') throw new Error('The Lab EV3 HTTP connection failed.');
            }
            return {extensionId, route};
        } catch (error) {
            try { await close(); }
            catch (cleanupError) { throw new AggregateError([error, cleanupError], 'Lab connection and cleanup failed'); }
            throw error;
        }
    });
    return {ready, cancel: ticket.cancel, isActive};
};
