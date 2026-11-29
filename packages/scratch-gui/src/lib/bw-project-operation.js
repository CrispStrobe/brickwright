// SPDX-License-Identifier: BSD-3-Clause
// File replacement and autosave capture share the VM and the tab sidecars.
// Serialize those operations until each complete snapshot or replacement is
// ready. Persistence of a finished snapshot belongs outside this boundary.
// Operations must not await another coordinated operation for the same VM.
const pending = new WeakMap();

const runProjectOperation = (vm, operation) => {
    const previous = pending.get(vm) || Promise.resolve();
    const result = previous.then(operation);
    // Every successor must run even when the preceding operation failed.
    const settled = result.then(() => undefined, () => undefined);
    pending.set(vm, settled);
    settled.then(() => {
        if (pending.get(vm) === settled) pending.delete(vm);
    });
    return result;
};

export {runProjectOperation};
