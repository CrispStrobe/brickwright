// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compile, STATIC} from '../../lib/pxt-node.mjs';
import {recordOriginal} from '../../lib/arcade-differential/pxt-side.mjs';
import {buildArcadeProbe, hostDirectory} from './build.mjs';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const run = (binary, args, options) => execFileSync(binary, args, {encoding: 'utf8', ...options});
const [destination, fixture = 'movement'] = process.argv.slice(2);
assert.ok(destination && process.argv.length <= 4 && ['movement', 'values'].includes(fixture),
    'Pass a new output directory and optionally the values fixture.');
const withValues = fixture === 'values';
const filename = withValues ? 'values-game.ts' : 'game.ts';
const buttons = withValues ? ['left', 'right', 'a', 'right', 'left'] : ['right', 'a', 'left'];
const expected = withValues ?
    [[30, 60, 0], [22, 60, 0], [30, 60, 0], [30, 52, 1], [46, 52, 1], [30, 52, 1]] :
    [[30, 60, 0], [38, 60, 0], [38, 52, 1], [30, 52, 1]];
const source = await readFile(join(hostDirectory, filename), 'utf8');
const {c, elfPath, cc, work} = await buildArcadeProbe(source, destination, filename);
const header = run('readelf', ['-h', elfPath]);
assert.match(header, /ELF Header/);
assert.match(run('readelf', ['-d', elfPath]), /NEEDED.*libSDL2/);
const symbols = run('nm', ['--defined-only', elfPath]);
for (const name of ['start', 'left', 'right', 'a']) assert.match(symbols, new RegExp(` T arcade_${name}$`, 'm'));
assert.doesNotMatch(run('readelf', ['-d', elfPath]), /NEEDED.*(?:libnode|libpython|libwebkit|libv8)/);

const native = run(elfPath, ['--probe', work, ...buttons], {
    env: {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'}
}).trim().split('\n').map(line => JSON.parse(line));
assert.deepEqual(native.map(frame => [frame.x, frame.y, frame.tones]), expected);
const tone = native.find(frame => frame.tones === 1);
assert.equal(tone.pitch, 440);
assert.equal(tone.samples, 3840);
assert.equal(tone.queuedBytes, 7680);
assert.ok(tone.crossings >= 35 && tone.crossings <= 36);
assert.equal(tone.peak, 4096);

const input = {'main.ts': source, 'pxt.json': JSON.stringify({
    name: 'arcade-native-probe', dependencies: {device: '*'}, files: ['main.ts']
})};
const firmware = await compile('arcade', input, {native: true, hwVariant: 'samd51'});
assert.ok(firmware.success, JSON.stringify(firmware.diagnostics));
const uf2 = Buffer.from(firmware.outfiles['binary.uf2'], 'base64');
assert.ok(uf2.length >= 512 && uf2.length % 512 === 0);
for (let offset = 0; offset < uf2.length; offset += 512) {
    assert.equal(uf2.readUInt32LE(offset), 0x0a324655);
    assert.equal(uf2.readUInt32LE(offset + 4), 0x9e5d5157);
    assert.ok(uf2.readUInt32LE(offset + 8) & 0x2000, 'UF2 must identify its MCU family.');
    assert.equal(uf2.readUInt32LE(offset + 20), offset / 512);
    assert.equal(uf2.readUInt32LE(offset + 24), uf2.length / 512);
    assert.equal(uf2.readUInt32LE(offset + 28), 0x55114460);
    assert.equal(uf2.readUInt32LE(offset + 508), 0x0ab16f30);
}
await writeFile(join(work, 'samd51.uf2'), uf2);

const edges = new Map();
const anchors = [0];
for (const [index, name] of buttons.entries()) {
    const button = name === 'a' ? 'A' : name;
    const start = 1 + index * 4;
    edges.set(start, {button, down: true});
    edges.set(start + 1, {button, down: false});
    anchors.push(start + 2);
}
let simulation;
await recordOriginal(source, [{name: 'linux-probe', edgesAt: index => edges.has(index) ? [edges.get(index)] : []}],
    {seconds: (anchors.at(-1) + 2) / 20, fps: 20, files: input}, (_name, result) => { simulation = result; });
assert.equal(simulation.status, 'ok', JSON.stringify(simulation).slice(0, 1000));
const frames = [];
for (const [index, sampleIndex] of anchors.entries()) {
    const sample = simulation.samples[sampleIndex];
    const sprite = sample.sprites[0];
    assert.deepEqual([sprite.x, sprite.y], [native[index].x, native[index].y]);
    const reference = simulation.frames[sample.frame];
    assert.equal(reference.pix.length, 160 * 120);
    const rgb = Buffer.concat(Array.from(reference.pix, pixel =>
        Buffer.from(reference.palette[parseInt(pixel, 16)], 'hex')));
    const actual = await readFile(join(work, `frame-${index}.rgb`));
    const nativeHash = sha256(actual);
    const referenceHash = sha256(rgb);
    assert.equal(nativeHash, referenceHash, `Arcade frame ${index} pixels differ.`);
    frames.push({...native[index], rgbSha256: nativeHash, pxtRgbSha256: referenceHash});
}
const pxtTarget = JSON.parse(await readFile(join(STATIC, 'arcade', 'target.json'), 'utf8'));
const receipt = {
    fixture: filename,
    sourceSha256: sha256(source), cSha256: sha256(c), elfSha256: sha256(await readFile(elfPath)),
    compiler: run(cc, ['--version']).split('\n')[0],
    machine: header.match(/Machine:\s*(.+)/)?.[1],
    hostSha256: sha256(await readFile(join(hostDirectory, 'host.c'))),
    firmware: {variant: 'samd51', uf2Family: '0x55114460', bytes: uf2.length, sha256: sha256(uf2)},
    pxtVersions: pxtTarget.versions,
    frames
};
await writeFile(join(work, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
console.log(`Matched all ${frames.length} 160 × 120 SDL frames against pinned PXT. Compiled ${uf2.length} bytes of SAMD51 UF2 and qualified a 440 Hz tone.`);
