// BBC BASIC SOUND/ENVELOPE model for the restricted WASM backend. Original
// code, BSD-3-Clause. The queue, synchronisation and envelope rules follow the
// BBC BASIC for SDL manual and the observable behaviour of BBCSDL's sound
// engine: four channels (0 is noise), four queued notes per channel including
// the one playing, a 20 Hz note clock and a 100 Hz envelope clock.
//
// The scheduler runs inside the WASM worker. It decides when each note starts
// and when a full queue lets SOUND return, without needing an audio device, so
// headless runs time identically to audible ones. Every note whose start is
// determined is announced once as a plain record; a browser player turns the
// records into Web Audio (see web-audio-sound.mjs).

export const SOUND_CHANNELS = 4;
export const SOUND_QUEUE_LENGTH = 4;     // Entries per channel, including the playing note.
export const SOUND_TICK_MS = 50;         // SOUND durations are in twentieths of a second.
export const ENVELOPE_STEP_MS = 10;      // ENVELOPE step lengths are in centiseconds.
export const ENVELOPE_COUNT = 16;
export const ENVELOPE_PARAMETERS = 13;   // T, PI1..3, PN1..3, AA, AD, AS, AR, ALA, ALD.
export const MIDDLE_C_PITCH = 53;        // Quarter-semitone steps; 53 = middle C.
export const MIDDLE_C_HZ = 261.6255653005986;
export const INDEFINITE_DURATION = 255;

const FOREVER = Infinity;

/** Frequency of a SOUND pitch value (quarter semitones, 53 = middle C).
 * Pitch 0 is silence, as in BBC BASIC for SDL. */
export function pitchFrequency(pitch) {
    const value = pitch & 255;
    return value === 0 ? 0 : MIDDLE_C_HZ * 2 ** ((value - MIDDLE_C_PITCH) / 48);
}

/** Linear gain for an internal level 0..127. Fixed amplitude -n is level 8n,
 * so each amplitude unit is a 2 dB step, matching BBCSDL's logarithmic table. */
export function levelGain(level) {
    return level <= 0 ? 0 : 2 ** ((Math.min(level, 127) - 127) / 24);
}

const signed8 = value => ((value & 255) ^ 128) - 128;

/** Decode a SOUND channel word &HSFC: hold, sync, flush and channel. */
export function decodeChannel(word) {
    const value = word & 0xffff;
    return {
        channel: value & 3, flush: (value & 0xf0) !== 0, sync: (value >> 8) & 3,
        hold: (value & 0xf000) !== 0, ignored: (value & 0xe000) !== 0
    };
}

function cloneEntry(entry) { return {...entry}; }

/** Discrete model of the BBC sound queues. `now` is a monotonic millisecond
 * clock. `emit` receives note, flush and off records whose `at` is in the same
 * clock; it is never called for a note whose start is still undetermined
 * (waiting for a sync partner or behind an indefinite note). */
export class BbcSoundScheduler {
    #now;
    #emit;
    #origin = null;
    #tick = 0;           // Next note-clock tick still to be processed.
    #queues = [[], [], [], []];
    #waiting = [null, null, null, null]; // Channel was stalled on sync at the last tick.
    #envelopes = Array.from({length: ENVELOPE_COUNT}, () => new Array(ENVELOPE_PARAMETERS).fill(0));
    #sequence = 0;
    #active = false;

    constructor({now = () => performance.now(), emit = () => {}} = {}) {
        if (typeof now !== 'function' || typeof emit !== 'function') throw new TypeError('now and emit must be functions');
        this.#now = now;
        this.#emit = emit;
    }

    #time(tick) { return this.#origin + tick * SOUND_TICK_MS; }

    /** Process every note-clock tick that is strictly in the past. */
    #advance(now) {
        if (this.#origin === null) return;
        const last = Math.ceil((now - this.#origin) / SOUND_TICK_MS) - 1;
        while (this.#tick <= last) {
            if (this.#queues.every(queue => !queue.length)) {
                this.#tick = last + 1;
                break;
            }
            BbcSoundScheduler.#step(this.#queues, this.#tick++);
        }
    }

    // One 20 Hz tick of the note processor. Mirrors BBC BASIC: a note runs for
    // `duration` ticks, a zero duration is consumed in the tick it starts, and
    // 255 never ends. A note with sync S waits until S+1 channels have a note
    // with the same S at the head of their queues, then they start together.
    static #step(queues, tick) {
        const stalled = [0, 0, 0, 0];
        const run = (channel, ignoreSync) => {
            const queue = queues[channel];
            while (queue.length) {
                const entry = queue[0];
                if (entry.start === null) {
                    if (entry.sync && !ignoreSync) { stalled[channel] = entry.sync; return; }
                    entry.start = tick;
                    entry.remaining = entry.duration;
                }
                ignoreSync = false;
                if (entry.remaining === 0) { queue.shift(); continue; }
                if (entry.remaining !== INDEFINITE_DURATION) entry.remaining--;
                return;
            }
        };
        for (let channel = 0; channel < SOUND_CHANNELS; channel++) run(channel, false);
        for (let sync = 1; sync <= 3; sync++) {
            const group = stalled.flatMap((value, channel) => value === sync ? [channel] : []);
            if (group.length >= sync + 1) for (const channel of group) run(channel, true);
        }
    }

    // Project the current queues forward with no further SOUND statements.
    // Returns each entry's start tick and the tick its queue slot is released.
    #project() {
        const queues = this.#queues.map(queue => queue.map(cloneEntry));
        const starts = new Map(), ends = new Map();
        const limit = this.#tick + SOUND_QUEUE_LENGTH * SOUND_CHANNELS * 256 + 2;
        for (let tick = this.#tick; tick < limit; tick++) {
            const before = queues.map(queue => queue.map(entry => entry.id));
            BbcSoundScheduler.#step(queues, tick);
            for (let channel = 0; channel < SOUND_CHANNELS; channel++) {
                for (const entry of queues[channel]) {
                    if (entry.start !== null && !starts.has(entry.id)) starts.set(entry.id, entry.start);
                }
                for (const id of before[channel]) {
                    if (!queues[channel].some(entry => entry.id === id)) {
                        ends.set(id, tick);
                        if (!starts.has(id)) starts.set(id, tick); // Zero duration: started and consumed.
                    }
                }
            }
            // Nothing can change without another statement once every head
            // is empty, stalled on sync, or playing indefinitely.
            if (queues.every(queue => !queue.length || (queue[0].start === null && queue[0].sync) ||
                (queue[0].start !== null && queue[0].remaining === INDEFINITE_DURATION))) break;
        }
        return {starts, ends};
    }

    #announce() {
        const {starts} = this.#project();
        for (const queue of this.#queues) {
            for (const entry of queue) {
                if (entry.announced || !starts.has(entry.id)) continue;
                entry.announced = true;
                const record = {action: 'note', channel: entry.channel, amplitude: entry.amplitude,
                    pitch: entry.pitch, duration: entry.duration, hold: entry.hold, sync: entry.sync,
                    at: this.#time(starts.get(entry.id))};
                if (entry.amplitude > 0) record.envelope = entry.envelope.slice();
                this.#emit(record);
            }
        }
    }

    /** Milliseconds until the channel has a free queue slot: 0 if it has one
     * now, Infinity if it never will without another statement. */
    waitForSlot(channelWord) {
        const now = this.#now();
        this.#advance(now);
        const {channel, flush, ignored} = decodeChannel(channelWord);
        if (ignored || flush || this.#queues[channel].length < SOUND_QUEUE_LENGTH) return 0;
        const head = this.#queues[channel][0];
        const end = this.#project().ends.get(head.id);
        return end === undefined ? FOREVER : Math.max(1, this.#time(end) - now);
    }

    /** Queue one SOUND statement. Returns false (and queues nothing) when the
     * channel is full; call waitForSlot() and retry, as BBC BASIC blocks. */
    sound(channelWord, amplitude, pitch, duration) {
        const now = this.#now();
        if (this.#origin === null) this.#origin = now;
        this.#advance(now);
        const decoded = decodeChannel(channelWord);
        if (decoded.ignored) return true;
        const queue = this.#queues[decoded.channel];
        if (decoded.flush) {
            if (queue.length) this.#emit({action: 'flush', channel: decoded.channel, at: this.#time(this.#tick)});
            queue.length = 0;
        }
        if (queue.length >= SOUND_QUEUE_LENGTH) return false;
        const amp = signed8(amplitude);
        const entry = {id: ++this.#sequence, channel: decoded.channel, amplitude: amp,
            pitch: pitch & 255, duration: duration & 255, hold: decoded.hold, sync: decoded.sync,
            start: null, remaining: 0, announced: false,
            envelope: amp > 0 ? this.#envelopes[amp & 15].slice() : null};
        queue.push(entry);
        this.#active = true;
        this.#announce();
        return true;
    }

    /** ENVELOPE N,T,PI1,PI2,PI3,PN1,PN2,PN3,AA,AD,AS,AR,ALA,ALD. Values are
     * stored as BBC BASIC bytes; envelope 16 shares storage with 0. */
    envelope(parameters) {
        if (!Array.isArray(parameters) || parameters.length !== ENVELOPE_PARAMETERS + 1) {
            throw new TypeError('ENVELOPE takes 14 parameters');
        }
        this.#envelopes[parameters[0] & 15] = parameters.slice(1).map(signed8);
    }

    /** ADVAL(-5..-8): free queue space in bytes, as BBC BASIC for SDL reports
     * it (16 when empty, 0 when four notes are queued). */
    free(channel) {
        this.#advance(this.#now());
        return (SOUND_QUEUE_LENGTH - this.#queues[channel & 3].length) * 4;
    }

    /** SOUND OFF: silence every channel and discard all queued notes. */
    off() {
        const now = this.#now();
        this.#advance(now);
        for (const queue of this.#queues) queue.length = 0;
        if (this.#active) this.#emit({action: 'off', at: now});
        this.#active = false;
    }
}

/** Step one note through BBC BASIC's 100 Hz envelope processor. Returns the
 * points at which the audible level (0..127) or pitch (0..255) changes, in
 * centiseconds from the note's start, ending with level 0 (or `limitCs`).
 * `durationCs` is when the release phase starts (Infinity for duration 255).
 * Fixed amplitudes (-15..0) hold level 8*|amplitude| until the duration ends. */
export function envelopeSteps({amplitude, pitch, durationCs, envelope = null,
    initialLevel = 0, limitCs = 1000}) {
    const amp = signed8(amplitude);
    const points = [];
    const push = (cs, level, value) => {
        const last = points.at(-1);
        if (last && last.level === level && last.pitch === value) return;
        if (last && last.cs === cs) points.pop();
        points.push({cs, level, pitch: value});
    };
    if (amp <= 0) {
        const level = -amp << 3;
        push(0, pitch === 0 ? 0 : level, pitch & 255);
        if (durationCs < limitCs) push(durationCs, 0, 0);
        return points;
    }
    if (!Array.isArray(envelope) || envelope.length < ENVELOPE_PARAMETERS) throw new TypeError('envelope parameters are required');
    const env = [...envelope.slice(0, ENVELOPE_PARAMETERS).map(signed8), 0, 0];
    const stepCs = (env[0] & 0x7f) || 1;
    const repeat = (env[0] & 0x80) === 0;
    const pitchSum = env[1] * (env[4] & 255) + env[2] * (env[5] & 255) + env[3] * (env[6] & 255);
    let level = initialLevel, current = pitch & 255, ampSection = 0, pitchSection = 0, count = 0;
    let countdown = 1;
    for (let cs = 0; cs < limitCs; cs++) {
        if (cs === durationCs) ampSection = 3;
        if (--countdown === 0) {
            countdown = stepCs;
            if (ampSection < 4) {
                const step = env[ampSection + 7], target = env[ampSection + 11];
                level = signed8(level + step);
                if (level <= 0 && step > 0) level = 127;
                if (level < 0 && step < 0) level = 0;
                if ((step < 0 && level <= target) || (step > 0 && level >= target)) {
                    if (ampSection + 1 < 3) { level = target; ampSection++; }
                }
            }
            if (pitchSection >= 3 && repeat) {
                pitchSection = 0;
                current = (current - pitchSum) & 255;
            }
            if (pitchSection < 3) {
                const step = env[pitchSection + 1], number = env[pitchSection + 4] & 255;
                if (++count >= number) { count = 0; pitchSection++; }
                if (number) current = (current + step) & 255;
            }
        }
        push(cs, current === 0 ? 0 : level, current);
        if (cs >= durationCs && level === 0) break;
    }
    return points;
}
