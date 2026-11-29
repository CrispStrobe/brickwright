// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname, join} from 'node:path';
import {createDebugTarget} from 'bw-board/debug-target-factory';
import {applyMedia} from 'bw-board/machine-media.js';
import {createGifsicleMachine} from '../overlay/scratch-gui/src/lib/bw-machines/gifsicle-dos.js';
import {readDosFloppyFiles} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';

const require = createRequire(import.meta.url);
const boardRoot = dirname(require.resolve('bw-board/package.json'));
const before = 'Building DEMO.GIF...';
const after = 'DEMO.GIF ready';

async function prepare (floppy, archive, extender, out) {
    const [boot, zip, dpmi] = await Promise.all([floppy, archive, extender].map(file => readFile(file).then(bytes => new Blob([bytes]))));
    const {fetcher} = await createGifsicleMachine(boot, undefined, zip, dpmi);
    await writeFile(out, fetcher({url: 'local-media:floppy'}).bytes, {flag: 'wx'});
}

function screenRows (machine) {
    return Array.from({length: 25}, (_, y) => String.fromCharCode(
        ...Array.from({length: 80}, (_, x) => machine._read386(0xb8000 + (y * 80 + x) * 2) || 32)
    ).trimEnd()).filter(Boolean);
}

async function run (floppy, bound) {
    const rom = name => readFile(join(boardRoot, 'roms/free-at-bios', name));
    const [bios, vga, image] = await Promise.all([rom('BIOS-bochs-legacy'), rom('vgabios-lgpl.bin'), readFile(floppy)]);
    const {adapter} = await createDebugTarget('i80386', {profile: 'freedos-vga'});
    const machine = adapter.machine;
    const media = applyMedia({adapter, machine, kind: 'i80386'}, {bios, 'vga-rom': vga, floppy: image});
    assert.deepEqual(media.errors, []);
    machine.reset();
    for (let start = 0; start < bound; start += 100000) {
        const end = Math.min(start + 100000, bound);
        for (let step = start; step < end; step++) machine.step();
        const lines = screenRows(machine);
        if (lines.includes(after) || end === bound) {
            const {cs, eip, cr0} = machine.cpu;
            console.log(JSON.stringify({steps: end, completed: lines.includes(after), cs, eip, cr0: cr0 >>> 0,
                screen: lines.slice(-7)}, null, 2));
            assert.ok(lines.includes(before) && lines.includes(after), 'FreeDOS did not report GIF completion within the step budget');
            return;
        }
    }
}

async function extract (floppy, folder) {
    const files = readDosFloppyFiles(await readFile(floppy));
    const file = files.find(item => item.name === 'DEMO.GIF');
    assert.ok(file && Buffer.from(file.bytes.subarray(0, 3)).equals(Buffer.from('GIF')), 'Missing DEMO.GIF');
    await writeFile(join(folder, file.name), file.bytes, {flag: 'wx'});
}

const [action, ...args] = process.argv.slice(2);
switch (action) {
case 'prepare':
    assert.equal(args.length, 4, 'prepare <boot.img-or.zip> <gifsicle.zip> <cwsdpmi.zip> <output.img>');
    await prepare(...args);
    break;
case 'run': {
    const bound = Number(args[1] ?? 85000000);
    assert.ok(args[0] && Number.isInteger(bound) && bound > 0 && bound <= 100000000, 'run <floppy.img> [steps up to 100000000]');
    await run(args[0], bound);
    break;
}
case 'extract':
    assert.equal(args.length, 2, 'extract <floppy.img> <existing-output-folder>');
    await extract(...args);
    break;
default:
    throw new Error('Choose prepare, run or extract.');
}
