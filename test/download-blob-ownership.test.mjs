// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import downloadBlob from '../overlay/scratch-gui/src/lib/download-blob.js';

const file = new Blob([Uint8Array.of(0x42, 0x7f)]);
const name = 'guest-result.bin';

function globals(t, values) {
    for (const [key, value] of Object.entries(values)) {
        const previous = Object.getOwnPropertyDescriptor(globalThis, key);
        Object.defineProperty(globalThis, key, {value, configurable: true});
        t.after(() => {
            if (previous) Object.defineProperty(globalThis, key, previous);
            else delete globalThis[key];
        });
    }
}

for (const [mobile, retireAt, expected] of [
    [false, 'is_mobile', ['is_mobile']],
    [true, 'write_temp_project', ['is_mobile', 'write_temp_project']],
    [false, 'write_temp_project', ['is_mobile', 'write_temp_project']],
    [false, 'share_file_native', ['is_mobile', 'write_temp_project', 'share_file_native']]
]) {
    test(`a retired ${mobile ? 'mobile' : 'desktop'} export ends after ${retireAt}`, async t => {
        let current = true;
        const calls = [];
        const invoke = async command => {
            calls.push(command);
            if (command === retireAt) current = false;
            if (command === 'is_mobile') return mobile;
            if (command === 'write_temp_project') return '/cache/guest-result.bin';
            return false;
        };
        globals(t, {window: {__TAURI__: {core: {invoke}}}});
        await downloadBlob(name, file, {isCurrent: () => current});
        assert.deepEqual(calls, expected);
    });
}

test('the current native export keeps its name and bytes through desktop Save As', async t => {
    const calls = [];
    const invoke = async (command, args) => {
        calls.push([command, args]);
        if (command === 'write_temp_project') return '/cache/guest-result.bin';
        return false;
    };
    globals(t, {window: {__TAURI__: {core: {invoke}}}});
    await downloadBlob(name, file, {isCurrent: () => true});
    assert.deepEqual(calls, [
        ['is_mobile', undefined],
        ['write_temp_project', {filename: name, bytes: [0x42, 0x7f]}],
        ['share_file_native', {path: '/cache/guest-result.bin'}],
        ['save_project', {filename: name, bytes: [0x42, 0x7f]}]
    ]);
});

test('a replaced console cannot fall back to a browser download after sharing fails', async t => {
    let current = true;
    globals(t, {
        window: {},
        navigator: {async share() {
            current = false;
            throw new Error('share closed');
        }},
        document: {createElement: () => assert.fail('obsolete browser download')}
    });
    await downloadBlob(name, file, {isCurrent: () => current});
});

test('a replaced console closes its legacy browser popup before it can load the file', async t => {
    let current = true;
    let closed = false;
    let finishRead;
    const popup = {location: {href: ''}, close: () => { closed = true; }};
    class DeferredFileReader {
        readAsDataURL() {
            finishRead = () => {
                this.result = 'data:application/octet-stream;base64,Qn8=';
                this.onloadend();
            };
        }
    }
    globals(t, {
        window: {open: () => popup},
        navigator: {},
        document: {createElement: () => ({}), body: {appendChild() {}}},
        HTMLAnchorElement: class {},
        FileReader: DeferredFileReader
    });
    downloadBlob(name, file, {isCurrent: () => current});
    current = false;
    finishRead();
    assert.equal(popup.location.href, '');
    assert.equal(closed, true);
});

test('legacy downloads stay owned until the browser has handed off the file', async t => {
    let finishRead;
    let done = false;
    const popup = {location: {href: ''}, close: () => assert.fail('current popup closed')};
    class DeferredFileReader {
        readAsDataURL() {
            finishRead = () => {
                this.result = 'data:application/octet-stream;base64,Qn8=';
                this.onloadend();
            };
        }
    }
    globals(t, {
        window: {open: () => popup},
        navigator: {},
        HTMLAnchorElement: class {},
        FileReader: DeferredFileReader
    });
    const saving = downloadBlob(name, file, {isCurrent: () => !done}).then(() => { done = true; });
    await Promise.resolve();
    assert.equal(done, false);
    finishRead();
    await saving;
    assert.equal(popup.location.href, 'data:application/octet-stream;base64,Qn8=');
});

test('legacy fallback reports a blocked download window', async t => {
    globals(t, {window: {open: () => null}, navigator: {}, HTMLAnchorElement: class {}});
    await assert.rejects(downloadBlob(name, file), /blocked the download window/);
});
