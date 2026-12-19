// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-overlap-tones.mjs', {captureMusic: true});
const overlap = await replay('overlap-tone-and-tempo', `
let walker = sprites.create(img\`77\`, SpriteKind.Player)
let first = sprites.create(img\`22\`, SpriteKind.Food)
let second = sprites.create(img\`22\`, SpriteKind.Food)
let busy = false
walker.setPosition(30, 60)
first.setPosition(54, 60)
second.setPosition(90, 60)
scene.setBackgroundColor(8)

function ring() { music.playTone(208, music.beat(BeatFraction.Eighth)) }
sprites.onOverlap(SpriteKind.Player, SpriteKind.Food, (actor, food) => {
    if (!busy) {
        busy = true
        scene.setBackgroundColor(3)
        ring()
        actor.x += 9
        food.destroy()
        scene.setBackgroundColor(7)
        busy = false
    }
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { walker.setPosition(54, 60) })
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    music.changeTempoBy(-20)
    if (music.tempo() === 100 && music.beat(BeatFraction.Quarter) === 150) scene.setBackgroundColor(5)
})
controller.right.onEvent(ControllerButtonEvent.Pressed, () => { walker.setPosition(90, 60) })
`, 25, {4: '+a', 5: '+b', 6: '-b', 7: '-a', 14: '+right', 15: '-right'},
[0, 1, 2, 3, 5, 6, 9, 10, 12, 13, 15, 16, 20, 21, 24]);

function instructions (proof) {
    return proof.musicTrace.filter(event => event.kind === 'instructions').flatMap(({bytes}) => {
        const note = Buffer.from(bytes);
        return note.length >= 12 ? [[note.readUInt16LE(2), note.readUInt16LE(4)]] : [];
    }).filter(([, duration]) => duration);
}

function startsOf (proof) {
    return proof.trace.filter((frame, index) => frame.music?.starts > (proof.trace[index - 1]?.music?.starts ?? 0));
}

function pcmHash (millis, notes) {
    let hash = 2166136261;
    for (let sample = 0; sample < 960; sample++) {
        const value = notes.reduce((sum, {hz, duration, start}) => {
            const age = (millis - start) * 48 + sample;
            if (age < 0 || age >= duration * 48) return sum;
            const turns = age * hz / 48000;
            return sum + Math.sin((turns - Math.floor(turns)) * 2 * Math.PI) * (128 / 255) * 4096;
        }, 0);
        const pcm = Math.sign(value) * Math.round(Math.abs(value));
        hash = Math.imul(hash ^ (pcm & 255), 16777619) >>> 0;
        hash = Math.imul(hash ^ ((pcm >> 8) & 255), 16777619) >>> 0;
    }
    return hash;
}

const heard = instructions(overlap);
assert.deepEqual(heard, [[208, 62], [208, 75]]);
const starts = startsOf(overlap);
assert.equal(starts.length, 2);
for (const [index, frame] of starts.entries()) {
    const [hz, duration] = heard[index];
    const notes = [{hz, duration, start: frame.ms}];
    assert.ok(frame.music.peak > 0);
    for (const sample of overlap.trace.slice(frame.frame, frame.frame + 5)) {
        assert.equal(sample.music.hash, pcmHash(sample.ms, notes), `Tone ${index + 1} PCM at ${sample.ms} ms`);
    }
}
assert.equal(overlap.trace.at(-1).music.peak, 0);
assert.equal(overlap.trace.at(-1).music.completions, 2);

const concurrent = await replay('concurrent-tones-and-stop', `
scene.setBackgroundColor(8)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.setBackgroundColor(3)
    music.playTone(300, 240)
    scene.setBackgroundColor(7)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.setBackgroundColor(5)
    music.playTone(540, 160)
    scene.setBackgroundColor(9)
})
controller.right.onEvent(ControllerButtonEvent.Pressed, () => {
    music.stopAllSounds()
    scene.setBackgroundColor(6)
})
`, 25, {4: '+a', 5: '-a', 7: '+b', 8: '-b', 10: '+right', 11: '-right'},
[0, 1, 2, 3, 5, 6, 8, 9, 11, 12, 13, 17, 18, 24]);
const simultaneous = instructions(concurrent);
assert.deepEqual(simultaneous, [[300, 240], [540, 160]]);
const concurrentStarts = startsOf(concurrent);
assert.equal(concurrentStarts.length, 2);
const simultaneousNotes = simultaneous.map(([hz, duration], index) => ({hz, duration, start: concurrentStarts[index].ms}));
const mixed = concurrentStarts[1];
assert.equal(mixed.music.hash, pcmHash(mixed.ms, simultaneousNotes), 'Each active tone retains its own frequency and phase');
assert.equal(concurrent.trace[11].music.stops, 1);
assert.equal(concurrent.trace[11].music.peak, 0);

const rests = await replay('rests-and-concurrent-tone', `
scene.setBackgroundColor(8)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    music.playTone(300, 240)
    scene.setBackgroundColor(7)
})
function phrase() {
    music.rest(0)
    scene.setBackgroundColor(5)
    music.rest(-8)
    scene.setBackgroundColor(6)
    music.rest(music.beat(BeatFraction.Eighth))
    scene.setBackgroundColor(9)
}
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.setBackgroundColor(3)
    phrase()
})
`, 23, {4: '+a', 5: '-a', 7: '+b', 8: '-b'},
[0, 1, 2, 3, 5, 6, 10, 11, 13, 14, 17, 18, 22]);
const restNotes = instructions(rests);
assert.deepEqual(restNotes, [[300, 240], [0, 20], [0, 20], [0, 62]]);
const restStart = startsOf(rests);
assert.equal(restStart.length, 1, 'Only the audible tone takes a mixer slot');
const uninterrupted = [{hz: 300, duration: 240, start: restStart[0].ms}];
for (const sample of rests.trace.slice(restStart[0].frame)) {
    assert.equal(sample.music.hash, pcmHash(sample.ms, uninterrupted), `Rest changes no samples at ${sample.ms} ms`);
}

await writeFile(join(output, 'receipt.json'), JSON.stringify({overlap, heard, concurrent, simultaneous, rests, restNotes}, null, 2) + '\n');
