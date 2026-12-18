import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ps2Set2Bytes, PS2_KEY_BY_CODE, createPs2BoardKeyIn} from '../overlay/scratch-gui/src/lib/bw-machines/ps2-scancodes.js';
import {SCAN_CODES, SCAN_CODES_E0} from 'bw-board/ps2.js';

test('browser key codes map to PS/2 Set 2 make and break frames', () => {
    assert.deepEqual(ps2Set2Bytes('KeyA'), [SCAN_CODES.a]);
    assert.deepEqual(ps2Set2Bytes('KeyA', false), [0xf0, SCAN_CODES.a]);
    assert.deepEqual(ps2Set2Bytes('Digit8'), [SCAN_CODES['8']]);
    assert.deepEqual(ps2Set2Bytes('ShiftLeft'), [SCAN_CODES.lshift]);
    assert.deepEqual(ps2Set2Bytes('Enter', false), [0xf0, SCAN_CODES.enter]);
    assert.deepEqual(ps2Set2Bytes('ArrowUp'), [0xe0, SCAN_CODES_E0.up]);
    assert.deepEqual(ps2Set2Bytes('ArrowUp', false), [0xe0, 0xf0, SCAN_CODES_E0.up]);
    assert.equal(ps2Set2Bytes('Unknown'), null);
    for (const key of Object.values(PS2_KEY_BY_CODE)) {
        assert.ok(Object.hasOwn(SCAN_CODES, key) || Object.hasOwn(SCAN_CODES_E0, key), key);
    }
});


test('a wired PS/2 board keyIn queues Set 2 bytes and refuses missing hardware', () => {
    const fifo = [];
    const board = {
        getParts: () => [{id: 'kbd1', kind: 'ps2'}, {id: 'buf1', kind: '74hc244'}],
        getDeviceState: id => id === 'kbd1' ? {_kbd: {fifo}} : null,
    };
    const keyIn = createPs2BoardKeyIn(board);
    assert.equal(typeof keyIn, 'function');
    for (const byte of ps2Set2Bytes('KeyA')) assert.equal(keyIn(byte), true);
    for (const byte of ps2Set2Bytes('KeyA', false)) assert.equal(keyIn(byte), true);
    assert.deepEqual(fifo, [SCAN_CODES.a, 0xf0, SCAN_CODES.a]);
    assert.equal(keyIn('a'), false);
    assert.equal(createPs2BoardKeyIn({getParts: () => [], getDeviceState: () => null}), null);
});


test('Z80 screen mirror wires the PS/2 keyboard path only when the runner has keyIn', () => {
    const debug = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx', import.meta.url), 'utf8');
    assert.match(debug, /nextKind === 'z80' && typeof runner\.keyIn === 'function' \? 'ps2-set2'/);
    const runner = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js', import.meta.url), 'utf8');
    assert.match(runner, /const ps2KeyIn = createPs2BoardKeyIn\(wiredBoard\);/);
    assert.match(runner, /if \(ps2KeyIn\) runner\.keyIn = guardGuestInput\(ps2KeyIn\);/);
    assert.match(runner, /delete runner\.keyIn;/);
});
