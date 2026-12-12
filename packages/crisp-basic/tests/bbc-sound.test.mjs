// SPDX-License-Identifier: BSD-3-Clause
// BBC SOUND/ENVELOPE model used by the restricted WASM worker. No audio
// device or WASM module is needed: the clock is explicit.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
    BbcSoundScheduler, decodeChannel, envelopeSteps, levelGain, pitchFrequency
} from '../src/bbc-sound.mjs';
import {createWebAudioSoundPlayer} from '../src/web-audio-sound.mjs';

function scheduler() {
    const clock = {now: 0};
    const records = [];
    const sound = new BbcSoundScheduler({now: () => clock.now, emit: record => records.push(record)});
    return {clock, records, sound};
}
const notes = records => records.filter(record => record.action === 'note');

test('pitch is in quarter semitones with 53 = middle C; pitch 0 is silence', () => {
    assert.ok(Math.abs(pitchFrequency(53) - 261.63) < 0.01);
    assert.ok(Math.abs(pitchFrequency(89) - 440) < 0.01);
    assert.ok(Math.abs(pitchFrequency(101) - 523.25) < 0.01);
    assert.equal(pitchFrequency(0), 0);
    assert.equal(levelGain(0), 0);
    assert.equal(levelGain(127), 1);
    // Each amplitude unit (8 levels) is a third of an octave of gain: 2 dB.
    assert.ok(Math.abs(levelGain(120) / levelGain(112) - 2 ** (1 / 3)) < 1e-12);
});

test('the channel word decodes &HSFC as in BBC BASIC', () => {
    assert.deepEqual(decodeChannel(1), {channel: 1, flush: false, sync: 0, hold: false, ignored: false});
    assert.deepEqual(decodeChannel(0x0213), {channel: 3, flush: true, sync: 2, hold: false, ignored: false});
    assert.deepEqual(decodeChannel(0x1002), {channel: 2, flush: false, sync: 0, hold: true, ignored: false});
    assert.equal(decodeChannel(0x2001).ignored, true);
    assert.equal(decodeChannel(-1).channel, 3);
});

test('a channel queues four notes; SOUND then waits until the playing note ends', () => {
    const {clock, records, sound} = scheduler();
    for (let index = 0; index < 4; index++) assert.equal(sound.sound(1, -15, 53 + index, 10), true);
    assert.deepEqual(notes(records).map(record => record.at), [0, 500, 1000, 1500]);
    assert.deepEqual(records[0], {action: 'note', channel: 1, amplitude: -15, pitch: 53,
        duration: 10, hold: false, sync: 0, at: 0});
    assert.equal(sound.free(1), 0);
    assert.equal(sound.free(2), 16);
    // Full: nothing is queued and the wait is the first note's ten twentieths.
    assert.equal(sound.sound(1, -15, 99, 10), false);
    assert.equal(sound.waitForSlot(1), 500);
    clock.now = 499;
    assert.equal(sound.sound(1, -15, 99, 10), false);
    clock.now = 501;
    assert.equal(sound.waitForSlot(1), 0);
    assert.equal(sound.sound(1, -15, 99, 10), true);
    assert.equal(notes(records).at(-1).at, 2000);
    assert.equal(notes(records).length, 5);
    // Other channels are independent queues on the same 20 Hz clock.
    assert.equal(sound.sound(2, -8, 120, 3), true);
    assert.equal(notes(records).at(-1).at, 550);
    clock.now = 2600;
    assert.equal(sound.free(1), 16);
});

test('notes start on the 20 Hz note clock; zero durations take no time', () => {
    const {clock, records, sound} = scheduler();
    sound.sound(3, -10, 100, 2);
    clock.now = 1234;
    sound.sound(3, -10, 100, 0);
    sound.sound(3, -10, 104, 1);
    assert.deepEqual(notes(records).map(record => record.at), [0, 1250, 1250]);
});

test('synchronised notes wait for their partners and start together', () => {
    const {clock, records, sound} = scheduler();
    sound.sound(0x101, -15, 53, 10);
    assert.equal(notes(records).length, 0, 'a lone sync 1 note waits for a second channel');
    sound.sound(3, -5, 1, 2); // Plain notes on other channels are unaffected.
    clock.now = 70;
    sound.sound(0x102, -15, 69, 10);
    assert.deepEqual(notes(records).map(record => [record.channel, record.sync, record.at]),
        [[3, 0, 0], [1, 1, 100], [2, 1, 100]]);
    // Sync 2 needs three channels.
    sound.sound(0x201, -15, 53, 1);
    sound.sound(0x202, -15, 57, 1);
    assert.equal(notes(records).length, 3);
    sound.sound(0x203, -15, 61, 1);
    assert.deepEqual(notes(records).slice(3).map(record => [record.channel, record.at]),
        [[1, 600], [2, 600], [3, 600]]);
});

test('flush discards queued notes; indefinite notes block until flushed; hold continues', () => {
    const {clock, records, sound} = scheduler();
    sound.sound(1, -15, 53, 255);
    sound.sound(1, -15, 57, 5);
    assert.equal(notes(records).length, 1, 'nothing after duration 255 has a start time');
    assert.equal(sound.waitForSlot(1), 0);
    sound.sound(1, -15, 57, 5);
    sound.sound(1, -15, 57, 5);
    assert.equal(sound.waitForSlot(1), Infinity);
    clock.now = 120;
    sound.sound(0x11, -10, 80, 5);
    assert.deepEqual(records.slice(1), [
        {action: 'flush', channel: 1, at: 150},
        {action: 'note', channel: 1, amplitude: -10, pitch: 80, duration: 5, hold: false, sync: 0, at: 150}
    ]);
    sound.sound(0x1001, 0, 0, 4);
    assert.equal(records.at(-1).hold, true);
    assert.equal(records.at(-1).at, 400);
    // Hold values of 2..15 are ignored, as in BBC BASIC for SDL.
    sound.sound(0x2001, -15, 53, 1);
    assert.equal(records.length, 4);
    sound.off();
    assert.deepEqual(records.at(-1), {action: 'off', at: 120});
    assert.equal(sound.free(1), 16);
    sound.off();
    assert.equal(records.length, 5, 'SOUND OFF with nothing queued emits nothing');
});

test('envelope notes carry the definition current when they were queued', () => {
    const {records, sound} = scheduler();
    sound.envelope([1, 1, 0, 0, 0, 0, 0, 0, 126, 0, 0, -126, 126, 126]);
    sound.sound(1, 1, 100, 1);
    sound.envelope([1, 2, 0, 0, 0, 0, 0, 0, 1, 0, 0, -1, 1, 1]);
    sound.sound(2, 1, 100, 1);
    sound.envelope([17, 3, 0, 0, 0, 0, 0, 0, 2, 0, 0, -2, 2, 2]); // 17 is stored as 1.
    sound.envelope([16, 5, 0, 0, 0, 0, 0, 0, 2, 0, 0, -2, 2, 2]); // 16 shares 0.
    sound.sound(3, 1, 100, 1);
    sound.sound(3, 16, 100, 1);
    assert.deepEqual(records.map(record => record.envelope[0]), [1, 2, 3, 5]);
    assert.deepEqual(records[0].envelope, [1, 0, 0, 0, 0, 0, 0, 126, 0, 0, -126, 126, 126]);
    assert.throws(() => sound.envelope([1, 2, 3]), TypeError);
});

test('fixed amplitudes hold 8 levels per unit until the duration ends', () => {
    assert.deepEqual(envelopeSteps({amplitude: -15, pitch: 53, durationCs: 10}),
        [{cs: 0, level: 120, pitch: 53}, {cs: 10, level: 0, pitch: 0}]);
    assert.deepEqual(envelopeSteps({amplitude: -1, pitch: 53, durationCs: Infinity}),
        [{cs: 0, level: 8, pitch: 53}]);
    assert.deepEqual(envelopeSteps({amplitude: -15, pitch: 0, durationCs: 5}),
        [{cs: 0, level: 0, pitch: 0}]);
});

test('ENVELOPE steps amplitude through attack, decay, sustain and release and cycles pitch', () => {
    // ENVELOPE 1,1,0,0,0,0,0,0,126,0,0,-126,126,126: full-level organ tone.
    assert.deepEqual(envelopeSteps({amplitude: 1, pitch: 100, durationCs: 5,
        envelope: [1, 0, 0, 0, 0, 0, 0, 126, 0, 0, -126, 126, 126]}),
    [{cs: 0, level: 126, pitch: 100}, {cs: 5, level: 0, pitch: 100}]);
    // T=2 cs; pitch +4 x2, -4 x2, repeating; attack 63/step to 126, decay
    // -10/step to 100, sustain flat, release -63/step after 10 cs.
    const envelope = [2, 4, -4, 0, 2, 2, 0, 63, -10, 0, -63, 126, 100];
    assert.deepEqual(envelopeSteps({amplitude: 1, pitch: 100, durationCs: 10, envelope}), [
        {cs: 0, level: 63, pitch: 104}, {cs: 2, level: 126, pitch: 108}, {cs: 4, level: 116, pitch: 104},
        {cs: 6, level: 106, pitch: 100}, {cs: 8, level: 100, pitch: 100}, {cs: 10, level: 37, pitch: 104},
        {cs: 12, level: 0, pitch: 108}
    ]);
    // Bit 7 of T stops the pitch envelope after one pass.
    const once = envelopeSteps({amplitude: 1, pitch: 100, durationCs: 30, envelope: [0x81, 1, 0, 0, 3, 0, 0, 127, 0, 0, -127, 126, 126]});
    assert.deepEqual(once.slice(0, 3), [{cs: 0, level: 126, pitch: 101}, {cs: 1, level: 126, pitch: 102}, {cs: 2, level: 126, pitch: 103}]);
    assert.equal(once.at(-2).pitch, 103);
    assert.deepEqual(once.at(-1), {cs: 30, level: 0, pitch: 103});
    // Overflowing attack saturates at the top level instead of wrapping.
    assert.equal(envelopeSteps({amplitude: 1, pitch: 1, durationCs: 3, initialLevel: 120,
        envelope: [1, 0, 0, 0, 0, 0, 0, 20, 0, 0, -127, 127, 127]})[0].level, 127);
    assert.throws(() => envelopeSteps({amplitude: 2, pitch: 1, durationCs: 1}), TypeError);
});

function fakeAudioContext() {
    const log = [];
    const param = (node, name) => ({
        value: 0,
        setValueAtTime(value, time) { log.push([node, name, value, time]); },
        cancelScheduledValues(time) { log.push([node, name, 'cancel', time]); }
    });
    let nodes = 0;
    const node = kind => {
        const id = `${kind}${++nodes}`;
        return {id, connect() {}, start(time) { log.push([id, 'start', time]); },
            stop(time) { log.push([id, 'stop', time]); }};
    };
    const context = {
        currentTime: 10, sampleRate: 8000, state: 'running', destination: {},
        createGain() { const gain = node('gain'); gain.gain = param(gain.id, 'gain'); return gain; },
        createOscillator() { const osc = node('osc'); osc.frequency = param(osc.id, 'frequency'); return osc; },
        createBufferSource() { return node('noise'); },
        createBiquadFilter() { const filter = node('filter'); filter.frequency = param(filter.id, 'frequency'); return filter; },
        createBuffer(channels, length) { return {getChannelData: () => new Float32Array(length)}; }
    };
    return {context, log};
}

test('the Web Audio player keeps the scheduler timing and renders tones, noise and flushes', () => {
    const {context, log} = fakeAudioContext();
    const player = createWebAudioSoundPlayer({audioContext: context, latencyMs: 100, volume: 0.5});
    player.handle({type: 'sound', sound: {action: 'note', channel: 1, amplitude: -15, pitch: 89,
        duration: 2, hold: false, sync: 0, at: 1000}});
    player.handle({action: 'note', channel: 1, amplitude: -15, pitch: 0, duration: 2, hold: false, sync: 0, at: 1100});
    player.handle({action: 'note', channel: 0, amplitude: -8, pitch: 4, duration: 255, hold: false, sync: 0, at: 1100});
    player.handle({action: 'flush', channel: 0, at: 1500});
    const frequency = log.find(entry => entry[1] === 'frequency' && entry[0].startsWith('osc'));
    assert.ok(Math.abs(frequency[2] - 440) < 0.01);
    assert.ok(Math.abs(frequency[3] - 10.1) < 1e-9);
    assert.deepEqual(log.filter(entry => entry[1] === 'start').map(entry => +entry[2].toFixed(3)), [10.1, 10.2, 10.2]);
    // The first tone ends after two twentieths and is cut by the next note.
    assert.ok(log.some(entry => entry[1] === 'gain' && entry[2] === 0 && Math.abs(entry[3] - 10.2) < 1e-9));
    // The indefinite noise has no stop until the flush.
    const stops = log.filter(entry => entry[0].startsWith('noise') && entry[1] === 'stop');
    assert.equal(stops.length, 1);
    assert.ok(Math.abs(stops[0][2] - 10.605) < 1e-9);
    player.handle({action: 'off', at: 1600});
    // A new program's times restart from zero on the same context.
    context.currentTime = 20;
    player.restart();
    player.handle({action: 'note', channel: 2, amplitude: -15, pitch: 53, duration: 255, hold: false, sync: 0, at: 0});
    player.handle({action: 'note', channel: 3, amplitude: -15, pitch: 53, duration: 4, hold: false, sync: 0, at: 0});
    assert.deepEqual(log.filter(entry => entry[1] === 'start').slice(-2).map(entry => +entry[2].toFixed(3)), [20.1, 20.1]);
    // Disposal lets finite notes ring out but ends indefinite ones.
    const before = log.filter(entry => entry[1] === 'stop').length;
    player.release();
    const stopped = log.filter(entry => entry[1] === 'stop').slice(before);
    assert.equal(stopped.length, 1);
    assert.ok(Math.abs(stopped[0][2] - 20.005) < 1e-9);
    player.stop();
});
