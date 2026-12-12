// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {createElectronAudio} from '../src/assembler/electron-audio.mjs';
import {pitchFrequency} from '../src/bbc-sound.mjs';

function run(source) {
    const vm = createAssemblyInterpreter(source, {machine: 'electron'});
    for (const _ of vm.events) { /* drain */ }
    return vm.snapshot().electron;
}

test('Electron SOUND queue clocks notes and rests in guest time, snapshots own their envelopes', () => {
    const vm = createAssemblyInterpreter(`ENVELOPE 1,1,4,0,0,2,0,0,63,0,0,-63,126,126
SOUND 1,1,89,2:SOUND 1,0,0,1:SOUND 1,-12,101,1:TIME=99
SOUND 1,-9,80,3:SOUND 1,-10,65,2`, {machine: 'electron'});
    for (const _ of vm.events) { /* drain */ }
    const state = vm.snapshot().electron;
    assert.deepEqual(state.sound.notes.map(n => [n.at, n.pitch]), [[0,89],[100,0],[150,101],[200,80],[350,65]]);
    assert.equal(state.cycles, 200001);
    state.sound.notes[0].envelope[1] = 100;
    assert.equal(vm.snapshot().electron.sound.notes[0].envelope[1], 4);
    assert.throws(() => run('SOUND 2,-12,89,4'), /channel/);
    assert.throws(() => run('FOR I%=1 TO 5:SOUND 1,-12,89,255:NEXT'), /indefinite/);
    const busy = run('FOR I%=1 TO 140:SOUND 17,-10,I%,2:NEXT:SOUND OFF');
    assert.equal(busy.sound.notes.length, 256);
    assert.equal(busy.sound.notes.at(-1).id, 280);
    assert.equal(busy.sound.notes.at(-1).action, 'off');
});

function player() {
    const gain = [], frequency = [], stops = [];
    let disconnected = 0;
    const param = log => ({
        setValueAtTime(value, time) { log.push([value, time]); },
        cancelScheduledValues(time) { while (log.length && log.at(-1)[1] >= time) log.pop(); }
    });
    const audioContext = {
        state: 'running', currentTime: 0, sampleRate: 48000, destination: {},
        createGain: () => ({gain: param(gain), connect() {}, disconnect() { disconnected++; }}),
        createOscillator: () => ({
            frequency: param(frequency), connect() {}, start() {}, stop(at) { stops.push(at); }
        })
    };
    const audio = createElectronAudio({audioContext});
    assert.equal(audio.start(), true);
    return {audio, gain, frequency, stops, audioContext, disconnected: () => disconnected};
}
const ms = log => log.map(([, at]) => Math.round((at - log[0][1]) * 1000));

test('ULA transitions between frames are scheduled once, including writes on the same cycle', () => {
    const {audio, gain, frequency, stops, disconnected} = player();
    const vm = createAssemblyInterpreter(`?&FE06=70:?&FE07=2
WAIT 5:?&FE06=141:WAIT 10:?&FE07=0`, {machine: 'electron'});
    for (const _ of vm.events) {
        const frame = vm.snapshot().electron;
        audio.update(frame);
        audio.update(frame);
    }
    const end = vm.snapshot().electron;
    audio.finish(end);
    assert.deepEqual(ms(gain), [0, 50, 150]);
    assert.deepEqual(frequency.slice(0, 2).map(([hz]) => hz), [31250 / 71, 31250 / 142]);
    assert.equal(gain.at(-1)[0], 0);
    assert.equal(stops.length, 1);
    assert.ok(stops[0] >= 0.15 && stops[0] < 0.4);
    audio.stop();
    assert.equal(disconnected(), 1);
});

test('audio follows envelope pitch, release, rests and a queued note through END', () => {
    const {audio, gain, frequency, stops} = player();
    audio.finish(run(`ENVELOPE 1,1,4,0,0,2,0,0,63,0,0,-63,126,126
SOUND 1,1,89,1:SOUND 1,0,0,1:SOUND 1,-12,101,2`));
    assert.deepEqual(frequency.slice(0, 2).map(([hz]) => hz), [pitchFrequency(93), pitchFrequency(97)]);
    assert.ok(gain[0][0] < gain[1][0]);
    assert.deepEqual(ms(gain).slice(-3), [50,100,200]);
    assert.deepEqual(gain.slice(-3).map(([level]) => level > 0), [false,true,false]);
    assert.ok(stops[0] >= 0.225 && stops[0] < 0.24);
});

test('resume skips old notes, flush replaces future notes and OFF cancels a held tone', () => {
    const {audio, audioContext, frequency, gain, disconnected} = player();
    const source = 'SOUND 1,-10,53,1:SOUND 1,-10,80,4:SOUND 1,-10,101,2:WAIT 8';
    const frame = run(source);
    audio.update(frame);
    audio.stop();
    assert.equal(disconnected(), 1);
    frequency.length = gain.length = 0;
    audioContext.currentTime = 15;
    audio.start(frame);
    assert.deepEqual(frequency.map(([hz]) => hz), [pitchFrequency(80), pitchFrequency(101)]);
    assert.deepEqual(ms(frequency), [0, 170]);
    const flush = source + ':SOUND 17,-12,89,255';
    audio.update(run(flush));
    assert.deepEqual(frequency.map(([hz]) => hz), [pitchFrequency(80), pitchFrequency(89)]);
    assert.deepEqual(ms(frequency), [0,20]);
    audio.update(run(flush + ':WAIT 5:SOUND OFF'));
    assert.equal(gain.at(-1)[0], 0);
    assert.equal(ms(gain).at(-1), 50);
    audio.stop();
    assert.equal(disconnected(), 2);
    assert.equal(createElectronAudio({audioContext: {state: 'closed'}}).start(), false);
});
