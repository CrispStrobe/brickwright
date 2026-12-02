// SPDX-License-Identifier: BSD-3-Clause
// Headless check of the publisher-pinned Logo program on Brickwright's XT BIOS.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readBerkeleyLogoCode, logoStarter} from '../overlay/scratch-gui/src/lib/bw-machines/berkeley-logo.js';
import {resolveGuestDownloads} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';

const board = process.env.BW_BOARD_DIR;
assert.ok(board, 'Set BW_BOARD_DIR to the bw-board checkout.');
const {runI8086FloppyBundle} = await import(pathToFileURL(join(board, 'src/machine-media-i8086.js')));
const [floppy] = await resolveGuestDownloads('berkeley-logo-dos', [], {web: true});
const side = 45;
const source = logoStarter.replace('square 60', `square ${side}`);
const {config, fetcher} = await readBerkeleyLogoCode(floppy).rebuild(source);
const slot = config.slots.floppy;
const {bytes} = await fetcher(slot);
const romBytes = await readFile(new URL('../overlay/scratch-gui/static/roms/i8086-xt-bios.bin', import.meta.url));
const {machine} = runI8086FloppyBundle({
    machine: 'i8086',
    machineConfig: 'PCXT8086',
    slots: {floppy: 'LOGO.IMG'},
    steps: 40_000_000,
    floppy: {geometry: slot.geometry, quirks: ['at-floppy-drive-type']}
}, {'LOGO.IMG': bytes}, {romBytes});

assert.equal(machine.mem[0x449], 6, 'Logo switched to 640×200 CGA graphics');
const light = (x, y) => Boolean(machine.mem[0xb8000 + ((y & 1) << 13) + ((y >> 1) * 80) + (x >> 3)] & (128 >> (x & 7)));
const lit = [];
for (let y = 30; y < 105; y++) {
    for (let x = 317; x < 407; x++) {
        if (light(x, y)) lit.push([x, y]);
    }
}
const xs = lit.map(([x]) => x);
const ys = lit.map(([, y]) => y);
const left = Math.min(...xs);
const right = Math.max(...xs);
const top = Math.min(...ys);
const bottom = Math.max(...ys);
assert.ok(Math.abs(right - left - side) <= 1, 'horizontal edges follow the edited size');
assert.ok(Math.abs(bottom - top - side * 0.7) <= 1, 'vertical edges account for CGA pixel aspect');
for (let x = left; x <= right; x++) assert.ok(light(x, top) && light(x, bottom));
for (let y = top; y <= bottom; y++) assert.ok(light(left, y) && light(right, y));
assert.equal(light((left + right) >> 1, (top + bottom) >> 1), false, 'the square is open in the middle');
console.log(`The edited ${side}-unit Logo square rendered on FreeDOS and the emulated CGA framebuffer.`);
