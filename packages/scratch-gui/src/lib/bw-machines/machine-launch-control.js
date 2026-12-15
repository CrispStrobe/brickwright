// SPDX-License-Identifier: BSD-3-Clause
export function createMachineLaunchControl ({isCurrent, signal}) {
    if (typeof isCurrent !== 'function' && !signal) return null;
    return {
        isCurrent, signal, cancelled: false, released: false,
        release (cancelled = false, error = null) {
            if (this.released) return;
            this.released = true;
            this.cancelled = cancelled;
            // Retained media must not keep the original editor or dialog alive.
            this.isCurrent = null;
            this.signal = null;
            const notify = this.onRelease;
            this.onRelease = null;
            notify?.(cancelled, error);
        }
    };
}

/** Finish a wired launch on the Circuit tab without substituting a virtual PC. */
export async function openConfiguredCircuit(result, openExample, signal) {
    if (signal?.aborted || result?.mode === 'cancelled') return false;
    if (result?.mode !== 'wired') return result;
    const ref = result.activated?.circuit?.ref;
    const id = typeof ref === 'string' ? ref.replace(/^circuits\//, '') : '';
    if (!id) throw new Error('Missing Circuit example ID.');
    if (typeof openExample !== 'function') throw new Error(`Circuit editor unavailable for ${id}.`);
    const opened = await openExample(id, false, {requireWired: true, signal, isCurrent: () => !signal?.aborted});
    if (signal?.aborted) return false;
    if (opened === false) throw new Error(`Could not open Circuit example ${id}.`);
    return result;
}
