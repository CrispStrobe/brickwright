// SPDX-License-Identifier: BSD-3-Clause
// Browser sink for a stream of Electron snapshots. Keep AudioContext out of
// the guest. Stepping, a suspended tab or a muted run cannot block the CPU.
import {envelopeSteps, levelGain, pitchFrequency, SOUND_TICK_MS, INDEFINITE_DURATION} from '../bbc-sound.mjs';
import {sharedAudioContext} from '../web-audio-sound.mjs';

const cyclesPerMs = 2000;

// A single oscillator per stream, including all future changes. A flush can
// cancel *every* queued pitch and gain, even before the first note starts.
function square(context) {
    const source = context.createOscillator(), output = context.createGain();
    const {frequency} = source, {gain} = output;
    source.type = 'square';
    gain.value = 0;
    source.connect(output);
    output.connect(context.destination);
    source.start();
    return {
        cancel(at) {
            gain.cancelScheduledValues(at);
            frequency.cancelScheduledValues(at);
        },
        set(hz, level, at) {
            if (hz > 0 && hz < context.sampleRate / 2) frequency.setValueAtTime(hz, at);
            else level = 0;
            gain.setValueAtTime(level, at);
        },
        stop(at) {
            if (at === undefined) output.disconnect();
            source.stop(at);
        }
    };
}

// SOUND 17 and SOUND OFF discard pending notes. Fold such records *before*
// expanding any envelopes, especially when restoring a paused session.
function pendingNotes(records, from) {
    const result = [];
    for (const record of records) {
        if (record.at <= from) result.length = 0;
        while (result.length && result.at(-1).at >= record.at) result.pop();
        result.push(record);
    }
    return result;
}

export function createElectronAudio({audioContext} = {}) {
    let context, ula, music, origin, cursor, lastHz, sequence, musicEnd;

    function stop() {
        ula?.stop();
        music?.stop();
        context = ula = music = origin = null;
    }

    // Call directly from Play, optionally passing the previous debugger
    // frame. Restore the *current* pitch/level and any notes still queued.
    function start(frame) {
        stop();
        try {
            context = audioContext ?? sharedAudioContext();
            if (!context || context.state === 'closed') { context = null; return false; }
            if (context.state === 'suspended') Promise.resolve(context.resume()).catch(() => {});
            cursor = frame?.cycles ?? 0;
            sequence = lastHz = musicEnd = 0;
            if (frame) update(frame, true);
            return true;
        } catch {
            stop();
            return false;
        }
    }

    function update(frame, restore = false) {
        if (!context || !frame) return;
        const {cycles, sound} = frame;
        // Treat a large simulated jump as a seek. Discard obsolete scheduled
        // notes and restore the current snapshot instead of queuing seconds
        // of stale playback. Allow shorter waits to arrive in a single batch.
        const now = context.currentTime, from = cursor / cyclesPerMs;
        if (cycles < cursor || cycles / cyclesPerMs - from > 2000 ||
            (origin !== null && origin + from / 1000 > now + 2.1)) return start(frame);
        if (origin === null)
            origin = now + 0.025 - from / 1000;
        else if (origin + cycles / (cyclesPerMs * 1000) < now)
            origin = now + 0.025 - cycles / (cyclesPerMs * 1000);
        const when = ms => Math.max(now, origin + Math.max(from, ms) / 1000);
        const tone = (event, at) => {
            const hz = event.enabled ? event.hz : 0;
            if (hz === lastHz) return;
            lastHz = hz;
            ula ??= square(context);
            ula.set(hz, 0.06, at);
        };
        if (restore) tone(sound, when(from));
        else {
            // BASIC can make multiple writes at the same cycle, even
            // across snapshots. Only the final value has audible duration.
            for (const [i, event] of sound.events.entries()) {
                if (event.cycles < cursor || event.cycles === sound.events[i + 1]?.cycles) continue;
                tone(event, when(event.cycles / cyclesPerMs));
            }
        }
        cursor = cycles;

        const fresh = (sound.notes ?? []).filter(n => n.id > sequence);
        if (!fresh.length) return;
        sequence = fresh.at(-1).id;
        for (const record of pendingNotes(fresh, from)) {
            const startTime = when(record.at);
            music?.cancel(startTime);
            if (record.action !== 'note' || !record.amplitude || !record.pitch) {
                music?.set(0, 0, startTime);
                musicEnd = startTime;
                continue;
            }
            const durationCs = record.duration === INDEFINITE_DURATION ? Infinity :
                record.duration * SOUND_TICK_MS / 10;
            // Use the same release and indefinite-envelope windows as the
            // BBCSDL player. A held final level is cut on stop or END.
            const points = envelopeSteps({...record, durationCs,
                limitCs: durationCs === Infinity ? 6000 : durationCs + 1000});
            music ??= square(context);
            for (let i = 0; i < points.length; ++i) {
                if (i + 1 < points.length && record.at + points[i + 1].cs * 10 <= from) continue;
                const {cs, pitch, level} = points[i];
                music.set(pitchFrequency(pitch), 0.18 * levelGain(level), when(record.at + cs * 10));
            }
            const last = points.at(-1);
            musicEnd = !last.level ? when(record.at + last.cs * 10) :
                when(record.at + (durationCs === Infinity ? 0 : durationCs * 10));
        }
    }

    // END lets finite notes drain. Neither an enabled ULA nor an indefinite
    // BASIC note may leave an endless oscillator behind after the worker exits.
    function finish(frame) {
        if (!context) return;
        update(frame);
        const end = Math.max(context.currentTime, origin + cursor / (cyclesPerMs * 1000));
        ula?.stop(end + 0.15);
        music?.stop(Math.max(end, musicEnd) + 0.01);
        context = null;
    }
    return {start, update, stop, finish};
}
