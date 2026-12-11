// Web Audio output for BBC SOUND records. Original code, BSD-3-Clause.
// The WASM worker decides when every note starts (bbc-sound.mjs); this player
// only renders those records, so it has no effect on program timing. Channels
// 1..3 are square-wave tones; channel 0 is noise: pitch&7 = 0..2 periodic,
// 3 periodic at channel 1's pitch, 4..6 white, 7 white at channel 1's pitch.
import {envelopeSteps, levelGain, pitchFrequency, INDEFINITE_DURATION, SOUND_TICK_MS} from './bbc-sound.mjs';

const PERIODIC_HZ = [1042, 521, 260];
const WHITE_CUTOFF_HZ = [7800, 3900, 1950];
const INDEFINITE_LIMIT_CS = 6000;
const RELEASE_LIMIT_CS = 1000;

let sharedContext = null;
/** One lazily created context per page: browsers bound how many may exist. */
export function sharedAudioContext() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!sharedContext && Context) sharedContext = new Context();
    return sharedContext;
}

/** Render `{type: 'sound'}` session events (or their bare records) through
 * Web Audio. The context is created on the first note, normally inside the
 * user gesture that started the run; `resume()` is retried on every note. */
export function createWebAudioSoundPlayer({audioContext = null, createContext = sharedAudioContext,
    volume = 0.25, latencyMs = 60} = {}) {
    let context = audioContext, output = null, base = null, noise = null, closed = false;
    const voices = [null, null, null, null];
    const lastPitch = [0, 0, 0, 0];

    const ensure = () => {
        if (closed) return null;
        if (!context) context = createContext();
        if (!context) return null;
        if (context.state === 'suspended' && typeof context.resume === 'function') {
            Promise.resolve(context.resume()).catch(() => {});
        }
        if (!output) {
            output = context.createGain();
            output.gain.value = volume;
            output.connect(context.destination);
        }
        return context;
    };
    // Keep the program's relative timing; never schedule in the past.
    const timeOf = at => {
        if (base === null) base = context.currentTime + latencyMs / 1000 - at / 1000;
        return Math.max(context.currentTime, base + at / 1000);
    };
    const noiseBuffer = () => {
        if (noise) return noise;
        noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const data = noise.getChannelData(0);
        for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1;
        return noise;
    };
    const stopVoice = (channel, time) => {
        const voice = voices[channel];
        if (!voice) return;
        voices[channel] = null;
        voice.gain.gain.cancelScheduledValues(time);
        voice.gain.gain.setValueAtTime(0, time);
        try { voice.source.stop(time + 0.005); } catch { /* Already stopped. */ }
    };

    const note = record => {
        const time = timeOf(record.at);
        const durationCs = record.duration === INDEFINITE_DURATION ? Infinity : record.duration * SOUND_TICK_MS / 10;
        if (record.hold) {
            // Hold continues the previous note's envelope; a fixed amplitude
            // silences it once the held duration ends.
            if (voices[record.channel] && record.amplitude <= 0 && durationCs !== Infinity) {
                stopVoice(record.channel, time + durationCs / 100);
            }
            return;
        }
        stopVoice(record.channel, time);
        const points = envelopeSteps({amplitude: record.amplitude, pitch: record.pitch, durationCs,
            envelope: record.envelope ?? null,
            limitCs: durationCs === Infinity ? INDEFINITE_LIMIT_CS : durationCs + RELEASE_LIMIT_CS});
        const gain = context.createGain();
        gain.gain.setValueAtTime(0, time);
        let source, frequency = null;
        if (record.channel === 0) {
            const mode = record.pitch & 7, rate = mode & 3;
            const linked = rate === 3 ? pitchFrequency(lastPitch[1]) : 0;
            if (mode < 4) {
                source = context.createOscillator();
                source.type = 'square';
                source.frequency.setValueAtTime(rate === 3 ? linked : PERIODIC_HZ[rate], time);
                source.connect(gain);
            } else {
                source = context.createBufferSource();
                source.buffer = noiseBuffer();
                source.loop = true;
                const filter = context.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(rate === 3 ? Math.max(100, linked * 4) : WHITE_CUTOFF_HZ[rate], time);
                source.connect(filter);
                filter.connect(gain);
            }
        } else {
            source = context.createOscillator();
            source.type = 'square';
            frequency = source.frequency;
            source.connect(gain);
            lastPitch[record.channel] = record.pitch;
        }
        gain.connect(output);
        for (const point of points) {
            const at = time + point.cs / 100;
            const value = record.channel !== 0 && point.pitch === 0 ? 0 : levelGain(point.level);
            gain.gain.setValueAtTime(value, at);
            if (frequency && point.pitch) frequency.setValueAtTime(pitchFrequency(point.pitch), at);
        }
        source.start(time);
        const last = points.at(-1);
        const voice = {source, gain, ends: Boolean(last && last.level === 0)};
        voices[record.channel] = voice;
        if (voice.ends) {
            const end = time + last.cs / 100 + 0.01;
            source.stop(end);
            source.onended = () => { if (voices[record.channel] === voice) voices[record.channel] = null; };
        }
    };

    return {
        get context() { return context; },
        handle(event) {
            const record = event?.type === 'sound' ? event.sound : event;
            if (!record || closed || !ensure()) return;
            if (record.action === 'note') note(record);
            else if (record.action === 'flush') stopVoice(record.channel, timeOf(record.at));
            else if (record.action === 'off') for (let channel = 0; channel < 4; channel++) stopVoice(channel, timeOf(record.at));
        },
        /** Start a new program: its record times restart from zero. Notes
         * already scheduled by the previous program keep playing. */
        restart() { base = null; },
        /** Silence everything now; the context stays usable for the next run. */
        stop() {
            if (!context) return;
            for (let channel = 0; channel < 4; channel++) stopVoice(channel, context.currentTime);
            base = null;
        },
        /** Let finite notes finish, as BBC BASIC does after END, but stop
         * indefinite ones (duration 255 or a sustained envelope). */
        release() {
            if (!context) return;
            for (let channel = 0; channel < 4; channel++) {
                if (voices[channel] && !voices[channel].ends) stopVoice(channel, context.currentTime);
            }
        },
        /** Stop and, for a context this player created itself, close it. */
        async close() {
            this.stop();
            closed = true;
            if (context && !audioContext && context !== sharedContext && typeof context.close === 'function') await context.close();
        }
    };
}
