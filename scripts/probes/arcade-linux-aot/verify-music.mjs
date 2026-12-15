// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {recordOriginal} from '../../lib/arcade-differential/pxt-side.mjs';
import {buildArcadeProbe, compileArcadeProbeHost, hostDirectory} from './build.mjs';

const [destination] = process.argv.slice(2);
if (!destination || process.argv.length !== 3) throw new Error('Usage: node verify-music.mjs output-directory');
const output = resolve(destination);
await mkdir(output);
const host = compileArcadeProbeHost(join(output, 'host.o'));
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const rgb = frame => Buffer.concat(Array.from(frame.pix,
    pixel => Buffer.from(frame.palette[parseInt(pixel, 16)], 'hex')));

async function replay (name, source, commands, anchors) {
    const build = await buildArcadeProbe(source, join(output, name), name + '.ts', null, host);
    const trace = execFileSync(build.elfPath, ['--probe', build.work, ...commands],
        {env, encoding: 'utf8', timeout: 5000}).trim().split('\n').map(line => JSON.parse(line));
    const edges = new Map(commands.flatMap((step, index) => {
        const match = /^([+-])(a|b)@20$/.exec(step);
        if (!match) return [];
        return [[index * 2 + 1, {button: match[2].toUpperCase(), down: match[1] === '+'}]];
    }));
    let pxt;
    await recordOriginal(source, [{name, edgesAt: index => edges.has(index) ? [edges.get(index)] : []}],
        {fps: 100, seconds: (commands.length * 2 + 4) / 100, captureMusic: true},
        (_name, result) => { pxt = result; });
    assert.equal(pxt.status, 'ok', JSON.stringify(pxt).slice(0, 1000));
    const comparisons = [];
    for (const index of anchors) {
        const sample = pxt.samples[index * 2];
        const expected = rgb(pxt.frames[sample.frame]);
        const actual = await readFile(join(build.work, 'frame-' + index + '.rgb'));
        assert.equal(sha256(actual), sha256(expected),
            `${name} frame ${index}, native at ${trace[index].ms} ms, PXT ${sample.t} ms (native ${actual.subarray(0, 3).toString('hex')}, PXT ${expected.subarray(0, 3).toString('hex')})`);
        comparisons.push({frame: index, pxtMs: sample.t, sha256: sha256(actual)});
    }
    return {trace, comparisons, pxt: pxt.musicTrace, sourceSha256: sha256(source)};
}

const melodySource = await readFile(join(hostDirectory, 'music-playback-game.ts'), 'utf8');
const melodyCommands = [
    ...Array(4).fill('wait=20'), '+a@20', '-a@20',
    ...Array(21).fill('wait=20'), '+a@20', '-a@20',
    ...Array(47).fill('wait=20'), '+b@20', '-b@20', ...Array(4).fill('wait=20')
];
const melody = await replay('melody', melodySource, melodyCommands, [0, 7, 18, 26, 30, 39, 68, 72, 78, 82]);
assert.equal(melody.trace[7].music.starts, 1, 'Handler after startup wait must stay disabled');
assert.equal(melody.trace[26].music.completions, 1);
assert.equal(melody.trace[30].music.starts, 2);
assert.ok(melody.trace[30].music.peak > 0);
assert.equal(melody.trace[40].music.peak, 0, 'Rest must produce silence');
assert.equal(melody.trace[68].music.hash, melody.trace[28].music.hash, 'The same PCM block repeats at the next loop boundary');
assert.ok(melody.trace[68].music.peak > 0);
assert.equal(melody.trace.at(-1).music.volume, 0);
assert.equal(melody.trace.at(-1).music.peak, 0);
assert.equal(melody.trace.at(-1).music.stops, 1);

const instructions = melody.pxt.filter(event => event.kind === 'instructions').flatMap(({bytes}) => {
    const data = Buffer.from(bytes);
    const decoded = [];
    for (let at = 0; at + 12 <= data.length; at += 12) {
        const duration = data.readUInt16LE(at + 4);
        if (duration) decoded.push([data.readUInt16LE(at + 2), duration]);
    }
    return decoded;
});
assert.deepEqual(instructions.slice(0, 2), [[988, 125], [1319, 375]]);
assert.ok(instructions.some(([frequency, length]) => frequency === 262 && length === 200));

// One melodic track with a C-major chord and one drum hit in a half-second measure.
const instrument = Buffer.alloc(28);
instrument[0] = 3;
instrument.writeUInt16LE(1024, 5);
instrument.writeUInt16LE(40, 7);
instrument.writeUInt16LE(1024, 9);
instrument[27] = 4;
const chord = Buffer.from([0, 0, 2, 0, 3, 13, 17, 20]);
const drum = Buffer.from([1, 200, 0, 128, 3, 4, 55, 0, 0, 0, 50, 0]);
const hit = Buffer.from([2, 0, 3, 0, 1, 0]);
const songBytes = Buffer.concat([Buffer.from([0, 120, 0, 1, 4, 1, 2]),
    Buffer.from([0, 0, 28, 0]), instrument, Buffer.from([chord.length, 0]), chord,
    Buffer.from([1, 1, drum.length, 0]), drum, Buffer.from([hit.length, 0]), hit]);
const songSource = `
scene.setBackgroundColor(2)
music.play(music.createSong(hex\`${songBytes.toString('hex')}\`), music.PlaybackMode.InBackground)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    music.play(music.tonePlayable(440, 100), music.PlaybackMode.UntilDone)
    scene.setBackgroundColor(7)
})
`;
const song = await replay('song', songSource,
    [...Array(6).fill('wait=20'), '+a@20', '-a@20', ...Array(20).fill('wait=20')], [0, 4, 7, 10, 15, 25]);
assert.ok(song.trace[3].music.peak > 0, 'Packed melodic track must be audible');
assert.ok(song.trace[14].music.peak > 0, 'Packed drum track must be audible');
assert.equal(song.trace.at(-1).music.completions, 2);
assert.deepEqual(song.pxt.find(event => event.kind === 'song').bytes, Array.from(songBytes));
const interruptedSource = `
scene.setBackgroundColor(15)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    music.play(music.melodyPlayable(music.jumpUp), music.PlaybackMode.UntilDone)
    scene.setBackgroundColor(7)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    music.stopAllSounds()
})
`;
const interrupted = await replay('interrupted', interruptedSource,
    ['wait=20', '+a@20', '-a@20', 'wait=20', '+b@20', '-b@20', ...Array(24).fill('wait=20')], [0, 3, 15, 24]);
assert.equal(interrupted.trace[3].music.starts, 1);
assert.ok(interrupted.trace[3].music.peak > 0);
assert.equal(interrupted.trace[6].music.stops, 1);
assert.equal(interrupted.trace[6].music.peak, 0);
await writeFile(join(output, 'receipt.json'), JSON.stringify({melody, song, interrupted, instructions}, null, 2) + '\n');
console.log(`${melody.comparisons.length + song.comparisons.length + interrupted.comparisons.length} exact PXT visual samples, native SDL PCM, and pinned score instructions passed`);
