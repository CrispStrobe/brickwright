// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compile, STATIC} from '../../lib/pxt-node.mjs';
import {recordOriginal} from '../../lib/arcade-differential/pxt-side.mjs';
import {buildArcadeProbe, hostDirectory} from './build.mjs';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const run = (binary, args, options) => execFileSync(binary, args, {encoding: 'utf8', ...options});
const fixtures = {
    movement: {
        filename: 'game.ts',
        commands: ['right', 'a', 'left'],
        expected: [[30, 60, 0], [38, 60, 0], [38, 52, 1], [30, 52, 1]]
    },
    values: {
        filename: 'values-game.ts',
        commands: ['left', 'right', 'a', 'right', 'left'],
        expected: [[30, 60, 0], [22, 60, 0], [30, 60, 0], [30, 52, 1], [46, 52, 1], [30, 52, 1]]
    },
    timed: {
        filename: 'timed-game.ts',
        commands: ['wait=150', 'wait=150', 'right', 'wait=200', 'wait=200', 'wait=200'],
        expected: [[33, 59, 0], [33, 59, 0], [36, 59, 0], [44, 59, 0], [47, 56, 0], [50, 56, 0], [53, 51, 0]]
    }
};
const [destination, fixture = 'movement'] = process.argv.slice(2);
assert.ok(destination && process.argv.length <= 4 && Object.hasOwn(fixtures, fixture),
    'Pass a new output directory and optionally the values or timed fixture.');
const withValues = fixture === 'values';
const timed = fixture === 'timed';
const {filename, commands, expected} = fixtures[fixture];
const source = await readFile(join(hostDirectory, filename), 'utf8');
const {c, elfPath, cc, work} = await buildArcadeProbe(source, destination, filename);
const header = run('readelf', ['-h', elfPath]);
assert.match(header, /ELF Header/);
assert.match(run('readelf', ['-d', elfPath]), /NEEDED.*libSDL2/);
const symbols = run('nm', ['--defined-only', elfPath]);
for (const name of ['start', 'left', 'right', 'a']) assert.match(symbols, new RegExp(` T arcade_${name}$`, 'm'));
assert.doesNotMatch(run('readelf', ['-d', elfPath]), /NEEDED.*(?:libnode|libpython|libwebkit|libv8)/);

const headlessEnv = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
const probe = (directory, args) => run(elfPath, ['--probe', directory, ...args], {
    env: headlessEnv, timeout: 20000
}).trim().split('\n').map(line => JSON.parse(line));
const native = probe(work, commands);
assert.deepEqual(native.map(frame => [frame.x, frame.y, frame.tones]), expected);

let timingBoundary;
if (timed) {
    assert.deepEqual(native.map(frame => frame.ms), [0, 150, 300, 300, 500, 700, 900]);
    const delayedDir = join(work, 'late-frame');
    await mkdir(delayedDir);
    const delayed = probe(delayedDir, ['wait=5000', 'wait=199', 'wait=1', 'wait=200', 'right']);
    // One callback per eligible interval, even if a frame arrives seconds late.
    timingBoundary = delayed.map(({ms, x, y}) => [ms, x, y]);
    assert.deepEqual(timingBoundary, [[0, 33, 59], [5000, 36, 57], [5199, 36, 57],
        [5200, 39, 57], [5400, 42, 53], [5400, 50, 53]]);
    // Invalid time syntax cannot be interpreted as a keyboard action or partial wait.
    for (const arg of ['wait=0', 'wait=60001', 'wait=+20', 'wait=12x']) {
        const rejected = spawnSync(elfPath, ['--probe', delayedDir, arg],
            {encoding: 'utf8', env: headlessEnv, timeout: 20000});
        assert.equal(rejected.status, 1, rejected.error?.message || rejected.stderr);
        assert.match(rejected.stderr, /Expected a wait of 1 to 60000 milliseconds/);
    }
} else {
    const tone = native.find(frame => frame.tones === 1);
    assert.equal(tone.pitch, 440);
    assert.equal(tone.samples, 3840);
    assert.equal(tone.queuedBytes, 7680);
    assert.ok(tone.crossings >= 35 && tone.crossings <= 36);
    assert.equal(tone.peak, 4096);
}

let arithmeticBoundary;
if (withValues) {
    // Change only the initial count. Right evaluates the same authored addition
    // and must report overflow instead of executing C's signed wrap or UB.
    const overflow = source.replace('let moves = 0', 'let moves = 2147483647');
    assert.notEqual(overflow, source);
    const bad = await buildArcadeProbe(overflow, join(work, 'overflow'), 'values-overflow.ts');
    const result = spawnSync(bad.elfPath, ['--probe', bad.work, 'right'], {encoding: 'utf8', env: headlessEnv, timeout: 20000});
    assert.equal(result.status, 1, result.error?.message || result.stderr);
    const line = source.split('\n').findIndex(text => text.includes('moves += 1')) + 1;
    const diagnostic = `values-overflow.ts:${line}: Arcade integer result is outside the signed 32-bit subset.`;
    assert.equal(result.stderr.trim(), diagnostic);
    arithmeticBoundary = {line, exitStatus: result.status, diagnostic};
}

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
const anchors = timed ? [0, 2, 5, 6, 9, 13, 17] : [0];
if (timed) {
    edges.set(6, {button: 'right', down: true});
    edges.set(7, {button: 'right', down: false});
} else {
    for (const [index, name] of commands.entries()) {
        const button = name === 'a' ? 'A' : name;
        const start = 1 + index * 4;
        edges.set(start, {button, down: true});
        edges.set(start + 1, {button, down: false});
        anchors.push(start + 2);
    }
}
let simulation;
await recordOriginal(source, [{name: 'linux-probe', edgesAt: index => edges.has(index) ? [edges.get(index)] : []}],
    {seconds: (anchors.at(-1) + 2) / 20, fps: 20, files: input}, (_name, result) => { simulation = result; });
assert.equal(simulation.status, 'ok', JSON.stringify(simulation).slice(0, 1000));
const frames = [];
for (const [index, sampleIndex] of anchors.entries()) {
    const sample = simulation.samples[sampleIndex];
    const sprite = sample.sprites[0];
    assert.deepEqual([sprite.x, sprite.y], [native[index].x, native[index].y], `Arcade frame ${index} at PXT ${sample.t} ms`);
    const reference = simulation.frames[sample.frame];
    assert.equal(reference.pix.length, 160 * 120);
    const rgb = Buffer.concat(Array.from(reference.pix, pixel =>
        Buffer.from(reference.palette[parseInt(pixel, 16)], 'hex')));
    const actual = await readFile(join(work, `frame-${index}.rgb`));
    const nativeHash = sha256(actual);
    const referenceHash = sha256(rgb);
    assert.equal(nativeHash, referenceHash, `Arcade frame ${index} pixels differ.`);
    frames.push({...native[index], pxtMs: sample.t, rgbSha256: nativeHash, pxtRgbSha256: referenceHash});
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
    ...(arithmeticBoundary && {arithmeticBoundary}),
    ...(timingBoundary && {timingBoundary}),
    frames
};
await writeFile(join(work, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
console.log(`Matched all ${frames.length} 160 × 120 SDL frames against pinned PXT. Compiled ${uf2.length} bytes of SAMD51 UF2 and qualified ${timed ? 'periodic callbacks' : 'a 440 Hz tone'}.`);
