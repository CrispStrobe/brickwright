/**
 * The machine → terminal half of a serial terminal: bytes the UART transmitted,
 * batched per frame for a terminal emulator, plus a bounded replay log so a
 * terminal mounted after the boot (the panel re-rendered, the tab was switched)
 * redraws the same screen rather than starting blank.
 *
 * Bytes, not text: the stream is UTF-8 with escape sequences split across any
 * frame boundary, and only the emulator can reassemble either. Framework-free.
 *
 * @module
 */

/** Bytes kept for a late subscriber. Enough for the boot log and a session. */
export const TERMINAL_REPLAY_LIMIT = 256 * 1024;

/**
 * @param {{replayLimit?: number}} [opts]
 * @returns {{push: (byte: number) => void, deliver: () => number,
 *            subscribe: (sink: (bytes: Uint8Array, replay: boolean) => void) => () => void,
 *            replayed: () => Uint8Array}}
 */
export function createTerminalOutput ({replayLimit = TERMINAL_REPLAY_LIMIT} = {}) {
    let pending = [];
    let log = [];                  // chunks, oldest first
    let logBytes = 0;
    const sinks = new Set();
    let delivering = false;

    const replayed = () => {
        const out = new Uint8Array(logBytes);
        let at = 0;
        for (const c of log) { out.set(c, at); at += c.length; }
        return out;
    };

    return {
        /** One transmitted byte (called from the UART's onSerial). */
        push (byte) { pending.push(byte & 0xff); },

        /** Hand this frame's bytes to every sink; returns how many. */
        deliver () {
            if (delivering || !pending.length) return 0;
            const chunk = Uint8Array.from(pending);
            pending = [];
            if (replayLimit > 0) {
                const retained = chunk.length > replayLimit ? chunk.slice(-replayLimit) : chunk;
                log.push(retained);
                logBytes += retained.length;
                // Keep the newest bytes even when the cutoff falls inside an older frame.
                while (logBytes > replayLimit) {
                    const oldest = log[0];
                    const discarded = Math.min(Math.ceil(logBytes - replayLimit), oldest.length);
                    if (discarded === oldest.length) log.shift();
                    else log[0] = oldest.subarray(discarded);
                    logBytes -= discarded;
                }
            }
            // A subscriber added during delivery already received this frame through replay.
            delivering = true;
            const failures = [];
            try {
                for (const subscription of [...sinks]) {
                    if (!sinks.has(subscription)) continue;
                    if (subscription.buffered) {
                        subscription.buffered.push(chunk);
                        continue;
                    }
                    try { subscription.sink(chunk.slice(), false); }
                    catch (error) { failures.push(error); }
                }
            } finally {
                delivering = false;
            }
            if (failures.length === 1) throw failures[0];
            if (failures.length) throw new AggregateError(failures, 'Terminal output listeners failed');
            return chunk.length;
        },

        /** Subscribe; the sink first receives the replay log, then each frame. */
        subscribe (sink) {
            if (typeof sink !== 'function') throw new TypeError('subscribe needs a function');
            const subscription = {sink, buffered: []};
            sinks.add(subscription);
            try {
                if (logBytes) sink(replayed(), true);
                // A live delivery triggered by the replay callback must follow
                // the entire replay, even if no future frame calls deliver().
                for (const chunk of subscription.buffered) sink(chunk.slice(), false);
                subscription.buffered = null;
            } catch (error) {
                sinks.delete(subscription);
                throw error;
            }
            return () => sinks.delete(subscription);
        },

        replayed
    };
}

export default createTerminalOutput;
