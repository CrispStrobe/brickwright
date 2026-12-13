// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {saveDiskImage} from '../overlay/scratch-gui/src/lib/bw-machines/disk-image-download.js';

function stubGlobals(t, globals) {
    for (const [key, value] of Object.entries(globals)) {
        const original = Object.getOwnPropertyDescriptor(globalThis, key);
        Object.defineProperty(globalThis, key, {value, configurable: true});
        t.after(() => {
            if (original) Object.defineProperty(globalThis, key, original);
            else delete globalThis[key];
        });
    }
}

test('Save image downloads exact floppy bytes even when the browser can share files', async t => {
    let downloaded;
    let clicked = false;
    class Anchor {
        click () { clicked = true; }
        remove () {}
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
    stubGlobals(t, globals);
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
    stubGlobals(t, globals);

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
    stubGlobals(t, globals);
    // The download settles only once the read ends, so finish the read before awaiting it.
    const saving = saveDiskImage('stale.img', Uint8Array.of(0), () => active);
    assert.ok(finishRead, 'the browser data URL read started');
    active = false;
    finishRead();
    await saving;
    assert.equal(popup.location.href, '');
    assert.equal(closed, true);
});

function stubNative(t, invoke, readAsDataURL) {
    stubGlobals(t, {
        window: {__TAURI__: {core: {invoke}}},
        FileReader: class {
            readAsDataURL (blob) { readAsDataURL.call(this, blob); }
        }
    });
}

test('empty disk images are refused before opening the native save dialog', async t => {
    stubNative(t, () => assert.fail('Empty export contacted the disk saver'));
    await assert.rejects(saveDiskImage('empty.img', new Uint8Array()), /disk image is empty/);
});

test('disk exports do not silently turn a failed capture into a file containing text', async t => {
    stubNative(t, () => assert.fail('Non-binary export contacted the disk saver'));
    await assert.rejects(saveDiskImage('invalid.img', undefined), /requires binary data/);
});

test('the native cap is enforced before attempting to encode or stage a chunk', async t => {
    stubNative(t, () => assert.fail('Oversize disk contacted the native saver'),
        () => assert.fail('Oversize disk was encoded'));
    const block = new Blob([new Uint8Array(1024 * 1024)]);
    const oversized = new Blob([...Array(128).fill(block), new Uint8Array(1)]);
    await assert.rejects(saveDiskImage('oversize.img', oversized), /up to 128 MiB/);
});

test('an interrupted native disk encoder rejects and releases the export action', async t => {
    stubNative(t, () => assert.fail('Interrupted encoder contacted the disk saver'), function () {
        assert.equal(typeof this.onabort, 'function', 'the encoder must settle on abort');
        this.onabort();
    });
    await assert.rejects(saveDiskImage('interrupted.img', Uint8Array.of(1)), /encoding was interrupted/);
});

test('a malformed native disk encoding never starts a staging transaction', async t => {
    stubNative(t, () => assert.fail('Malformed disk data contacted the disk saver'), function () {
        this.result = 'data:text/plain,not-binary';
        this.onload();
    });
    await assert.rejects(saveDiskImage('malformed.img', Uint8Array.of(1)), /Could not encode/);
});

test('native encoder read errors remain visible without trying to clean up an unopened transaction', async t => {
    const failure = new Error('disk read failure');
    stubNative(t, () => assert.fail('Unopened transaction contacted the native saver'), function () {
        this.error = failure;
        this.onerror();
    });
    await assert.rejects(saveDiskImage('read-error.img', Uint8Array.of(1)), {
        message: 'Could not read the disk image for native export.', cause: failure
    });
});

test('a native cleanup failure cannot mask the original staging error', async t => {
    const failure = new Error('native staging failed');
    const calls = [];
    stubNative(t, command => {
        calls.push(command);
        if (command === 'stage_fat_image_chunk') throw failure;
        throw new Error('cleanup failed');
    }, function () {
        this.result = 'data:application/octet-stream;base64,AA==';
        this.onload();
    });
    await assert.rejects(saveDiskImage('cleanup.img', Uint8Array.of(1)), error => error === failure);
    assert.deepEqual(calls, ['stage_fat_image_chunk', 'discard_fat_image_export']);
});

test('a machine switch during native staging stops the next chunk before encoding it', async t => {
    let reads = 0;
    let current = true;
    const calls = [];
    stubNative(t, async command => {
        calls.push(command);
        if (command === 'stage_fat_image_chunk') current = false;
    }, function () {
        reads++;
        this.result = 'data:application/octet-stream;base64,AA==';
        this.onload();
    });
    await saveDiskImage('retired.img', new Uint8Array(192 * 1024 + 1), () => current);
    assert.deepEqual(calls, ['stage_fat_image_chunk', 'discard_fat_image_export']);
    assert.equal(reads, 1);
});
