// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {compile, STATIC} from '../../lib/pxt-node.mjs';
import {recordOriginal} from '../../lib/arcade-differential/pxt-side.mjs';
import {lowerArcadeProbe} from './lower.mjs';

const directory = dirname(fileURLToPath(import.meta.url));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const run = (binary, args, options) => execFileSync(binary, args, {encoding: 'utf8', ...options});
const destination = process.argv[2];
assert.ok(destination && process.argv.length === 3, 'Pass a new output directory.');

const work = resolve(destination);
await mkdir(work);
const source = await readFile(join(directory, 'game.ts'), 'utf8');
const c = lowerArcadeProbe(source);
const cPath = join(work, 'game.c');
const elfPath = join(work, 'arcade-probe');
await writeFile(cPath, c);

const cc = process.env.BW_ARCADE_PROBE_CC || 'cc';
const prefix = process.env.BW_ARCADE_PROBE_SDL_PREFIX;
const sdlArgs = prefix ? [
    '-I' + join(prefix, 'usr/include/SDL2'),
    '-I' + join(prefix, 'usr/include', run(cc, ['-dumpmachine']).trim()),
    '-l:libSDL2-2.0.so.0'
] : run('pkg-config', ['--cflags', '--libs', 'sdl2']).trim().split(/\s+/);
run(cc, ['-std=c11', '-O2', '-Wall', '-Wextra', '-Werror', '-I' + directory,
    cPath, join(directory, 'host.c'), ...sdlArgs, '-lm', '-o', elfPath]);
const header = run('readelf', ['-h', elfPath]);
assert.match(header, /ELF Header/);
assert.match(run('readelf', ['-d', elfPath]), /NEEDED.*libSDL2/);
const symbols = run('nm', ['--defined-only', elfPath]);
for (const name of ['start', 'left', 'right', 'a']) assert.match(symbols, new RegExp(` T arcade_${name}$`, 'm'));
assert.doesNotMatch(run('readelf', ['-d', elfPath]), /NEEDED.*(?:libnode|libpython|libwebkit|libv8)/);

const native = run(elfPath, ['--probe', work], {
    env: {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'}
}).trim().split('\n').map(line => JSON.parse(line));
assert.deepEqual(native.map(frame => [frame.x, frame.y, frame.tones]),
    [[30, 60, 0], [38, 60, 0], [38, 52, 1], [30, 52, 1]]);
const tone = native[2];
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

const edges = new Map([
    [1, {button: 'right', down: true}], [2, {button: 'right', down: false}],
    [5, {button: 'A', down: true}], [6, {button: 'A', down: false}],
    [9, {button: 'left', down: true}], [10, {button: 'left', down: false}]
]);
let simulation;
await recordOriginal(source, [{name: 'linux-probe', edgesAt: index => edges.has(index) ? [edges.get(index)] : []}],
    {seconds: 1, fps: 20, files: input}, (_name, result) => { simulation = result; });
assert.equal(simulation.status, 'ok', JSON.stringify(simulation).slice(0, 1000));
const frames = [];
for (const [index, sampleIndex] of [0, 3, 8, 13].entries()) {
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
    sourceSha256: sha256(source), cSha256: sha256(c), elfSha256: sha256(await readFile(elfPath)),
    compiler: run(cc, ['--version']).split('\n')[0],
    machine: header.match(/Machine:\s*(.+)/)?.[1],
    hostSha256: sha256(await readFile(join(directory, 'host.c'))),
    firmware: {variant: 'samd51', uf2Family: '0x55114460', bytes: uf2.length, sha256: sha256(uf2)},
    pxtVersions: pxtTarget.versions,
    frames
};
await writeFile(join(work, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
console.log(`Matched all four 160 × 120 SDL frames against pinned PXT. Compiled ${uf2.length} bytes of SAMD51 UF2 and qualified a 440 Hz tone.`);
