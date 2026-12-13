// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {
    chip8Height, chip8Width, loadChip8PulsePanel, startChip8Clock
} from '../overlay/scratch-gui/src/lib/bw-machines/chip8.js';

const session = await loadChip8PulsePanel(AbortSignal.timeout(30000));
const frameAt = x => {
    const expected = new Uint8Array(chip8Width * chip8Height);
    for (const [row, bits] of [0x40, 0xE0, 0xA0].entries()) {
        for (let bit = 0; bit < 8; bit++) expected[(12 + row) * chip8Width + x + bit] = (bits >> (7 - bit)) & 1;
    }
    assert.deepEqual(session.pixels(), expected);
};
session.step();
frameAt(8);
session.press('wrong key', 0);
session.step();
frameAt(8);
session.release('wrong key');
session.press('keypad tap', 9);
session.release('keypad tap');
session.step();
session.step();
frameAt(16);
for (let frame = 0; frame < 8; frame++) session.step();
session.press('D', 9);
session.press('Right Arrow', 9);
session.release('D');
session.step();
session.step();
frameAt(24);
for (let frame = 0; frame < 8; frame++) session.step();
frameAt(24);
session.reset();
session.step();
frameAt(8);
session.step();
frameAt(8);

let scheduled;
let draws = 0;
const stop = startChip8Clock(session, () => { draws++; }, assert.fail, {
    requestAnimationFrame (frame) { scheduled = frame; return frame; },
    cancelAnimationFrame () { scheduled = null; }
});
scheduled(0);
assert.equal(draws, 1);
session.press('held when closed', 9);
const lateFrame = scheduled;
stop();
lateFrame(17);
assert.equal(draws, 1);
assert.equal(scheduled, null);
session.step();
session.step();
frameAt(8);
console.log('PASS CHIP-8: verified download, full frames, keypad tap, shared keyboard input, reset and clock teardown.');
