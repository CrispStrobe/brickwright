// The machine audio speaker (design §4.5): a machine's audio() (array of
// {hz,on} voices) plays through Web Audio. Driven with a FAKE AudioContext so
// the per-frame voice→oscillator logic is proven with no browser audio.

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
    createMachineAudioSpeaker
} from '../overlay/scratch-gui/src/lib/bw-machines/audio-speaker.js';

/** A hand-driven scheduler so the speaker's rAF loop steps deterministically. */
function manualScheduler() {
    let pending = null;
    return {
        get scheduled() { return pending !== null; },
        schedule: cb => { pending = cb; return 1; },
        cancel: () => { pending = null; },
        flush: () => { const cb = pending; pending = null; if (cb) cb(); }
    };
}

test('silent voice slots allocate nothing until they play', () => {
    const ctx = fakeAudioContext();
    const sched = manualScheduler();
    let voices = [{hz: 440, on: false}, {hz: 880, on: false}];
    const speaker = createMachineAudioSpeaker({audioFn: () => voices, ctx,
        schedule: sched.schedule, cancel: sched.cancel});
    speaker.start();
    sched.flush();
    assert.equal(speaker.voiceCount, 0);
    voices = [{hz: 440, on: false}, {hz: 880, on: true}];
    sched.flush();
    assert.equal(speaker.voiceCount, 1);
    assert.equal(ctx.oscillators[0].frequency.value, 880);
    speaker.stop();
    assert.equal(ctx.gains[0].gain.value, 0);
    speaker.dispose();
    assert.equal(ctx.oscillators[0].disconnected, true);
});

for (const action of ['stop', 'dispose']) {
    test(`a machine that calls ${action} during an audio poll cannot play or requeue a frame`, () => {
        const ctx = fakeAudioContext();
        const sched = manualScheduler();
        let shuttingDown = false;
        const speaker = createMachineAudioSpeaker({
            audioFn () {
                if (shuttingDown) speaker[action]();
                return [{hz: 440, on: true}];
            },
            ctx, schedule: sched.schedule, cancel: sched.cancel
        });
        speaker.start();
        sched.flush();
        assert.ok(ctx.gains[0].gain.value > 0);
        shuttingDown = true;
        sched.flush();
        assert.equal(ctx.gains[0].gain.value, 0);
        assert.equal(ctx.oscillators.length, 1);
        assert.equal(sched.scheduled, false);
        speaker.dispose();
    });
}

test('a late callback from a stopped session cannot poll a restarted speaker', () => {
    const ctx = fakeAudioContext();
    const callbacks = [];
    let reads = 0;
    const speaker = createMachineAudioSpeaker({
        audioFn () { reads++; return [{hz: 440, on: true}]; },
        ctx, schedule: cb => callbacks.push(cb), cancel () {}
    });
    speaker.start();
    speaker.stop();
    speaker.start();
    callbacks.shift()();
    assert.equal(reads, 0);
    assert.equal(callbacks.length, 1);
    callbacks.shift()();
    assert.equal(reads, 1);
    assert.equal(callbacks.length, 1);
    speaker.dispose();
});

/** A fake AudioContext that records the oscillators/gains it creates. */
function fakeAudioContext() {
    const oscillators = [];
    const gains = [];
    const param = () => {
        let value = 0;
        return {get value() { return value; }, set value(next) {
            assert.ok(Number.isFinite(next), 'AudioParam values must be finite');
            value = next;
        }};
    };
    return {
        state: 'running',
        destination: {},
        createOscillator() {
            const o = {type: '', frequency: param(), started: false,
                connect() {}, disconnect() { this.disconnected = true; },
                start() { this.started = true; }, stop() { this.stopped = true; }};
            oscillators.push(o); return o;
        },
        createGain() {
            const g = {gain: param(), connect() {}, disconnect() { this.disconnected = true; }};
            gains.push(g); return g;
        },
        oscillators, gains
    };
}

test('each on-voice plays at its hz (square); off voices are silenced', () => {
    const ctx = fakeAudioContext();
    let voices = [{hz: 440, on: true}];
    const sched = manualScheduler();
    const spk = createMachineAudioSpeaker({
        audioFn: () => voices, ctx, gain: 0.1,
        schedule: sched.schedule, cancel: sched.cancel
    });
    spk.start();
    sched.flush();
    assert.equal(ctx.oscillators.length, 1, 'one oscillator per voice');
    assert.equal(ctx.oscillators[0].type, 'square');
    assert.ok(ctx.oscillators[0].started);
    assert.equal(ctx.oscillators[0].frequency.value, 440);
    assert.equal(ctx.gains[0].gain.value, 0.1, 'gated on');

    voices = [{hz: 0, on: false}];      // machine went silent
    sched.flush();
    assert.equal(ctx.gains[0].gain.value, 0, 'silenced');

    voices = [{hz: 880, on: true}];     // new note, same voice reused
    sched.flush();
    assert.equal(ctx.oscillators.length, 1, 'voice reused, not recreated');
    assert.equal(ctx.oscillators[0].frequency.value, 880);

    spk.stop();
    assert.equal(ctx.gains[0].gain.value, 0, 'stop silences');
    assert.equal(spk.running, false);
});

test('a two-voice machine drives two oscillators; a dropped voice is silenced', () => {
    const ctx = fakeAudioContext();
    let voices = [{hz: 262, on: true}, {hz: 330, on: true}];
    const sched = manualScheduler();
    const spk = createMachineAudioSpeaker({audioFn: () => voices, ctx, gain: 0.2,
        schedule: sched.schedule, cancel: sched.cancel});
    spk.start(); sched.flush();
    assert.equal(ctx.oscillators.length, 2);
    assert.equal(ctx.oscillators[1].frequency.value, 330);
    // second voice drops out of the report
    voices = [{hz: 262, on: true}];
    sched.flush();
    assert.equal(ctx.gains[1].gain.value, 0, 'the vanished voice is silenced');
    spk.stop();
});

test('the speaker survives a null or throwing audio()', () => {
    const ctx = fakeAudioContext();
    let mode = 'null';
    const sched = manualScheduler();
    const spk = createMachineAudioSpeaker({
        audioFn: () => { if (mode === 'throw') throw new Error('torn down'); return mode === 'null' ? null : [{hz: 220, on: true}]; },
        ctx, schedule: sched.schedule, cancel: sched.cancel
    });
    spk.start();
    assert.doesNotThrow(() => sched.flush());   // null → nothing created
    assert.equal(ctx.oscillators.length, 0);
    mode = 'throw';
    assert.doesNotThrow(() => sched.flush());   // swallowed
    mode = 'play';
    sched.flush();
    assert.equal(ctx.oscillators.length, 1);
    spk.stop();
});


test('an unavailable PC speaker report silences active voices and recovers on the next report', () => {
    const ctx = fakeAudioContext();
    let unavailable = false;
    let hz = 440;
    const sched = manualScheduler();
    const spk = createMachineAudioSpeaker({
        audioFn: () => {
            if (unavailable) throw new Error('runner reset while reading PC speaker');
            return [{hz, on: true}, {hz: hz * 2, on: true}];
        },
        ctx, gain: 0.1, schedule: sched.schedule, cancel: sched.cancel
    });
    spk.start();
    sched.flush();
    assert.deepEqual(ctx.gains.map(v => v.gain.value), [0.1, 0.1]);

    unavailable = true;
    assert.doesNotThrow(() => sched.flush());
    assert.deepEqual(ctx.gains.map(v => v.gain.value), [0, 0],
        'every previously sounding voice must stop when the report fails');
    assert.equal(spk.running, true, 'a transient read failure keeps polling');
    sched.flush();
    assert.deepEqual(ctx.gains.map(v => v.gain.value), [0, 0]);

    unavailable = false;
    hz = 220;
    sched.flush();
    assert.equal(ctx.oscillators.length, 2, 'recovery reuses the existing voices');
    assert.deepEqual(ctx.oscillators.map(v => v.frequency.value), [220, 440]);
    assert.deepEqual(ctx.gains.map(v => v.gain.value), [0.1, 0.1]);
    spk.stop();
});

test('a suspended speaker makes one resume attempt at a time and retries after rejection', async () => {
    const ctx = fakeAudioContext();
    ctx.state = 'suspended';
    let rejectResume;
    let attempts = 0;
    const blocked = new Promise((resolve, reject) => { rejectResume = reject; });
    // The test can observe the simulated device refusal even on an earlier implementation.
    blocked.catch(() => {});
    ctx.resume = () => {
        if (++attempts === 1) return blocked;
        ctx.state = 'running';
        return Promise.resolve();
    };
    const sched = manualScheduler();
    const speaker = createMachineAudioSpeaker({audioFn: () => [{hz: 440, on: true}],
        ctx, schedule: sched.schedule, cancel: sched.cancel});
    speaker.start();
    sched.flush();
    sched.flush();
    assert.equal(attempts, 1);
    rejectResume(new Error('Audio device unavailable'));
    await new Promise(resolve => setImmediate(resolve));
    sched.flush();
    assert.equal(attempts, 2);
    assert.equal(ctx.state, 'running');
    assert.equal(ctx.oscillators.length, 1);
    speaker.stop();
});

test('a nonfinite speaker frequency silences its voice and leaves polling active', () => {
    const ctx = fakeAudioContext();
    let hz = 440;
    const sched = manualScheduler();
    const speaker = createMachineAudioSpeaker({audioFn: () => [{hz, on: true}],
        ctx, schedule: sched.schedule, cancel: sched.cancel});
    speaker.start();
    sched.flush();
    hz = Infinity;
    sched.flush();
    assert.equal(ctx.gains[0].gain.value, 0);
    hz = 220;
    sched.flush();
    assert.equal(ctx.oscillators[0].frequency.value, 220);
    assert.ok(ctx.gains[0].gain.value > 0);
    speaker.stop();
});

for (const ownsContext of [true, false]) {
    test(`disposing a speaker releases its audio graph with an ${ownsContext ? 'owned' : 'injected'} context`, t => {
        const ctx = fakeAudioContext();
        let closes = 0;
        ctx.close = () => { closes++; return Promise.resolve(); };
        if (ownsContext) {
            const previous = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext');
            Object.defineProperty(globalThis, 'AudioContext', {configurable: true, value: function () { return ctx; }});
            t.after(() => {
                if (previous) Object.defineProperty(globalThis, 'AudioContext', previous);
                else delete globalThis.AudioContext;
            });
        }
        const sched = manualScheduler();
        const speaker = createMachineAudioSpeaker({audioFn: () => [{hz: 440, on: true}],
            ...(ownsContext ? {} : {ctx}), schedule: sched.schedule, cancel: sched.cancel});
        speaker.start();
        sched.flush();
        speaker.dispose();
        speaker.dispose();
        speaker.start();
        speaker.tick();
        sched.flush();
        assert.equal(speaker.running, false);
        assert.equal(speaker.voiceCount, 0);
        assert.equal(closes, ownsContext ? 1 : 0);
        assert.equal(ctx.oscillators[0].stopped, true);
        assert.equal(ctx.oscillators[0].disconnected, true);
        assert.equal(ctx.gains[0].disconnected, true);
    });
}
