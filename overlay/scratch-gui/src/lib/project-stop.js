// SPDX-License-Identifier: BSD-3-Clause
const subscriptions = new WeakMap();

/** Share one VM listener among the workspace controllers that handle Stop. */
export function subscribeProjectStop (runtime, callback) {
    if (!runtime?.on) return () => {};
    let subscription = subscriptions.get(runtime);
    if (!subscription) {
        const callbacks = new Set();
        const notifyProjectStop = (...args) => {
            // Match EventEmitter's snapshot when a handler changes subscriptions.
            for (const entry of [...callbacks]) entry.callback.apply(runtime, args);
        };
        subscription = {callbacks, notifyProjectStop};
        subscriptions.set(runtime, subscription);
        runtime.on('PROJECT_STOP_ALL', notifyProjectStop);
    }
    const entry = {callback};
    subscription.callbacks.add(entry);
    return () => {
        if (!subscription.callbacks.delete(entry) || subscription.callbacks.size) return;
        subscriptions.delete(runtime);
        (runtime.removeListener || runtime.off)?.call(runtime, 'PROJECT_STOP_ALL', subscription.notifyProjectStop);
    };
}

/**
 * A different machine or example is taking over the workspace (Code device
 * switch, Code or Circuit example load). A session the Controller owns for the
 * previous machine (CHIP-8, ACE KIM, a standalone terminal) ends with it.
 */
export const MACHINE_CHANGE_EVENT = 'bw-machine-change';
export function announceMachineChange () {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(MACHINE_CHANGE_EVENT));
}
