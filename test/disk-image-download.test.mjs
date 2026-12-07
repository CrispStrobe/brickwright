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
    await saveDiskImage('stale.img', bytes, () => false);
    assert.equal(clicked, false, 'a retired console cannot trigger a browser download');
    await saveDiskImage('floppy.img', bytes, () => true);
    assert.equal(clicked, true);
    assert.equal(anchor.download, 'floppy.img');
    assert.equal(downloaded.type, 'application/octet-stream');
    assert.deepEqual(new Uint8Array(await downloaded.arrayBuffer()), bytes);
});

test('a retired mobile console discards the staged image when native finalization returns', async t => {
    let active = true;
    const calls = [];
    const globals = {
        window: {__TAURI__: {core: {invoke: async command => {
            calls.push(command);
            if (command === 'finish_fat_image_export') {
                active = false;
                return '/local/staged.img';
            }
        }}}},
        FileReader: class {
            readAsDataURL () {
                this.result = 'data:application/octet-stream;base64,AA==';
                this.onload();
            }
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

    await saveDiskImage('stale.img', Uint8Array.of(0), () => active);
    assert.deepEqual(calls, ['stage_fat_image_chunk', 'finish_fat_image_export', 'discard_fat_image_export']);
});

test('closing the console before a legacy browser reads the image cancels the download', async t => {
    let active = true;
    let finishRead;
    let closed = false;
    const popup = {location: {href: ''}, close: () => { closed = true; }};
    const globals = {
        window: {open: () => popup},
        document: {createElement: () => ({}), body: {appendChild() {}}},
        navigator: {},
        HTMLAnchorElement: class {},
        FileReader: class {
            readAsDataURL () {
                finishRead = () => {
                    this.result = 'data:application/octet-stream;base64,AA==';
                    this.onloadend();
                };
            }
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
    await saveDiskImage('stale.img', Uint8Array.of(0), () => active);
    assert.ok(finishRead, 'the browser data URL read started');
    active = false;
    finishRead();
    assert.equal(popup.location.href, '');
    assert.equal(closed, true);
});
