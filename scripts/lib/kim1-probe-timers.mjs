// SPDX-License-Identifier: BSD-3-Clause

// Preserve the guest cycle budget while skipping timer clamping in headless probes.
export function accelerateKim1ProbeTimers () {
    const nativeTimeout = globalThis.setTimeout;
    const nativeClearTimeout = globalThis.clearTimeout;
    const immediateTimers = new WeakSet();
    globalThis.setTimeout = (task, delay, ...args) => {
        if (delay !== 0) return nativeTimeout(task, delay, ...args);
        const handle = setImmediate(task, ...args);
        immediateTimers.add(handle);
        return handle;
    };
    globalThis.clearTimeout = handle => {
        // Node's clearImmediate mutates handles. Send each handle to its own scheduler.
        if (immediateTimers.has(handle)) clearImmediate(handle);
        else nativeClearTimeout(handle);
    };
}
