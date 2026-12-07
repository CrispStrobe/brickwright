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
