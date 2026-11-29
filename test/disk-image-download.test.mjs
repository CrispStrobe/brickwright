// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {saveDiskImage} from '../overlay/scratch-gui/src/lib/bw-machines/disk-image-download.js';

test('Save image downloads exact floppy bytes even when the browser can share files', async t => {
    let downloaded;
    let clicked = false;
    class Anchor {
        click () { clicked = true; }
    }
    Anchor.prototype.download = '';
    const anchor = new Anchor();
    const globals = {
        HTMLAnchorElement: Anchor,
        document: {createElement: () => anchor, body: {appendChild () {}, removeChild () {}}},
        navigator: {canShare: () => true, share: () => assert.fail('disk image opened the browser share picker')},
        window: {
            URL: {
                createObjectURL (blob) {
                    downloaded = blob;
                    return 'blob:floppy';
                },
                revokeObjectURL () {}
            },
            setTimeout: callback => callback()
        }
    };
    for (const [key, value] of Object.entries(globals)) {
        const original = Object.getOwnPropertyDescriptor(globalThis, key);
        Object.defineProperty(globalThis, key, {value, configurable: true});
        t.after(() => {
            if (original) Object.defineProperty(globalThis, key, original);
            else delete globalThis[key];
        });
    }
    const bytes = new Uint8Array([0xeb, 0x3c, 0x90]);
    await saveDiskImage('floppy.img', bytes, () => true);
    assert.equal(clicked, true);
    assert.equal(anchor.download, 'floppy.img');
    assert.equal(downloaded.type, 'application/octet-stream');
    assert.deepEqual(new Uint8Array(await downloaded.arrayBuffer()), bytes);
});
