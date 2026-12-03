/** Bounded, target-neutral selection model for synchronized debugger panes. */
import {readTicks} from './tick-value.js';

const clone = value => structuredClone(value);

const refusal = (code, details = {}) => ({accepted: false, code, ...details});
// CONVERGED ONTO ./tick-value.js. Byte-identical to the copy that was in
// timing-waveform.js, which is how it stayed invisible: two censuses of the
// tick readers both worked from a LIST of five, and a list cannot contain what
// nobody put on it. Grepping the SHAPE -- the hex branch itself -- found this
// one and two more.
const ordinal = readTicks;

export function createDebugTimeline ({capacity = 4096} = {}) {
    if (!Number.isSafeInteger(capacity) || capacity < 1) {
        throw new TypeError('timeline capacity must be a positive safe integer');
    }
    let events = [];
    let gaps = [];
    let selectedSeq = null;
    let evicted = 0;

    const selection = () => events.find(event => ordinal(event.seq) === ordinal(selectedSeq)) || null;
    const selectIndex = index => {
        if (index < 0 || index >= events.length) return refusal('event-not-retained');
        selectedSeq = events[index].seq;
        return {accepted: true, event: clone(events[index])};
    };

    return {
        append (batch) {
            if (!Array.isArray(batch)) throw new TypeError('timeline append requires an event array');
            const nextEvents = [];
            const nextGaps = [];
            let previous = events.at(-1)?.seq;
            for (const event of batch) {
                if (event?.kind === 'gap') {
                    if (!Number.isSafeInteger(event.dropped) || event.dropped < 1 ||
                        ordinal(event.beforeSeq) == null) {
                        throw new TypeError('timeline gaps require dropped and beforeSeq integers');
                    }
                    nextGaps.push(clone(event));
                    continue;
                }
                if (!event || ordinal(event.seq) == null) {
                    throw new TypeError('timeline events require a non-negative ordinal seq');
                }
                if (previous != null && ordinal(event.seq) <= ordinal(previous)) {
                    throw new RangeError(`timeline seq ${event.seq} does not follow ${previous}`);
                }
                nextEvents.push(clone(event));
                previous = event.seq;
            }

            // Commit only after the whole batch has been validated and copied.
            for (const event of nextEvents) events.push(event);
            for (const gap of nextGaps) gaps.push(gap);
            if (selectedSeq == null) selectedSeq = events[0]?.seq ?? null;
            if (gaps.length > capacity) gaps.splice(0, gaps.length - capacity);
            if (events.length > capacity) {
                const remove = events.length - capacity;
                events.splice(0, remove);
                evicted += remove;
                if (selection() == null) selectedSeq = events[0]?.seq ?? null;
            }
            return this.state();
        },

        selectEvent (seq) {
            if (ordinal(seq) == null) return refusal('invalid-event-sequence', {seq});
            const index = events.findIndex(event => ordinal(event.seq) === ordinal(seq));
            return selectIndex(index);
        },

        /** Select the newest retained event strictly before a recorder cursor. */
        seekCursor (cursor) {
            const value = ordinal(cursor);
            if (value == null) return refusal('invalid-event-cursor', {cursor});
            let candidate = -1;
            for (let index = 0; index < events.length; index++) {
                if (ordinal(events[index].seq) < value) candidate = index;
                else break;
            }
            return candidate < 0 ? refusal('cursor-not-retained', {cursor}) : selectIndex(candidate);
        },

        seekTime ({domain, ticks}) {
            if (typeof domain !== 'string' || (typeof ticks !== 'number' && typeof ticks !== 'bigint')) {
                return refusal('invalid-time');
            }
            let candidate = -1;
            for (let index = 0; index < events.length; index++) {
                const time = events[index].time;
                if (time?.domain !== domain) continue;
                try {
                    if (BigInt(time.ticks) <= BigInt(ticks)) candidate = index;
                    else break;
                } catch {
                    return refusal('invalid-time');
                }
            }
            return candidate < 0 ? refusal('time-not-retained', {domain, ticks}) : selectIndex(candidate);
        },

        older () {
            const index = events.findIndex(event => ordinal(event.seq) === ordinal(selectedSeq));
            return selectIndex(index - 1);
        },

        newer () {
            const index = events.findIndex(event => ordinal(event.seq) === ordinal(selectedSeq));
            return selectIndex(index + 1);
        },

        latest () {
            return selectIndex(events.length - 1);
        },

        /**
         * Resolve the recorder cursor immediately after the selected retire.
         * This reads only the retained event index; it never clones a snapshot
         * or asks a target to inspect machine state.
         */
        selectedBoundaryCursor () {
            const event = selection();
            if (!event) return refusal('no-selected-event');
            if (event.kind !== 'instruction' || event.phase !== 'retire') {
                return refusal('selected-event-not-retire', {
                    selectedSeq: event.seq,
                    kind: event.kind,
                    phase: event.phase ?? null
                });
            }
            if (typeof event.seq === 'number') {
                if (!Number.isSafeInteger(event.seq) || event.seq < 0 ||
                    event.seq === Number.MAX_SAFE_INTEGER) {
                    return refusal('invalid-boundary-cursor', {selectedSeq: event.seq});
                }
                return {accepted: true, boundaryCursor: event.seq + 1, selectedSeq: event.seq};
            }
            const seq = ordinal(event.seq);
            if (seq == null) return refusal('invalid-boundary-cursor', {selectedSeq: event.seq});
            return {accepted: true, boundaryCursor: seq + 1n, selectedSeq: event.seq};
        },

        state () {
            const event = selection();
            return {
                capacity,
                retained: events.length,
                evicted,
                firstSeq: events[0]?.seq ?? null,
                lastSeq: events.at(-1)?.seq ?? null,
                selectedSeq,
                selectedEvent: event ? clone(event) : null,
                gaps: gaps.map(clone)
            };
        },

        range () {
            return events.map(clone);
        },

        clear () {
            events = [];
            gaps = [];
            selectedSeq = null;
            evicted = 0;
        }
    };
}
