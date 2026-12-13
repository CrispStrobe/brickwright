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

function anchorBrowser (t, {failAt, onSetup, share, canShare} = {}) {
    const links = new Set();
    const urls = new Set();
    const timers = [];
    let clicks = 0;
    const failure = new Error('injected ' + failAt);
    const check = phase => { if (phase === failAt) throw failure; };
    class Anchor {
        click () { check('click'); clicks++; }
        remove () { links.delete(this); }
    }
    Anchor.prototype.download = '';
    const anchor = new Anchor();
    const body = {
        appendChild (link) {
            check('append');
            links.add(link);
            onSetup?.();
        },
        removeChild (link) {
            if (!links.delete(link)) throw new Error('link already detached');
        }
    };
    globals(t, {window: {
        URL: {
            createObjectURL () { check('url'); urls.add('blob:file'); return 'blob:file'; },
            revokeObjectURL (url) { urls.delete(url); }
        },
        setTimeout (work) { check('schedule'); timers.push(work); }
    }, navigator: {share, canShare}, HTMLAnchorElement: Anchor, document: {body, createElement: () => anchor}});
    return {anchor, links, urls, timers, clicks: () => clicks, failure};
}

for (const failAt of ['url', 'append', 'click', 'schedule']) {
    test(`a browser ${failAt} failure releases temporary links and URLs`, async t => {
        const {links, urls, failure} = anchorBrowser(t, {failAt});
        await assert.rejects(async () => downloadBlob(name, file), failure);
        assert.equal(links.size, 0);
        assert.equal(urls.size, 0);
    });
}

test('removing the download link early does not prevent revoking its URL', t => {
    const {anchor, urls, timers} = anchorBrowser(t);
    downloadBlob(name, file);
    anchor.remove();
    assert.equal(urls.size, 1, 'keep the object URL alive during the Safari handoff');
    timers[0]();
    assert.equal(urls.size, 0);
});

test('a session retired during link setup cannot click the download link', t => {
    let current = true;
    const {clicks, links, urls} = anchorBrowser(t, {onSetup: () => { current = false; }});
    downloadBlob(name, file, {isCurrent: () => current});
    assert.equal(clicks(), 0);
    assert.equal(links.size, 0);
    assert.equal(urls.size, 0);
});

test('a session retired during share capability detection does not open the share sheet', async t => {
    let current = true;
    let shares = 0;
    anchorBrowser(t, {
        canShare: () => { current = false; return true; },
        share: async () => { shares++; }
    });
    await downloadBlob(name, file, {isCurrent: () => current});
    assert.equal(shares, 0);
});

for (const method of ['canShare', 'share']) {
    test(`a synchronous browser ${method} failure falls back to one download`, async t => {
        const {clicks} = anchorBrowser(t, {
            share: async () => {}, [method]: () => { throw new Error('share unsupported'); }
        });
        await downloadBlob(name, file);
        assert.equal(clicks(), 1);
    });
}

test('cancelling the browser share sheet leaves no fallback download', async t => {
    const {clicks} = anchorBrowser(t, {share: async () => {
        throw new DOMException('User cancelled', 'AbortError');
    }});
    await downloadBlob(name, file);
    assert.equal(clicks(), 0);
});

test('closing a legacy download popup stops the completed read from navigating it', async t => {
    let finishRead;
    let assigned = false;
    const popup = {closed: false, location: {set href (_) { assigned = true; }}};
    globals(t, {window: {open: () => popup}, navigator: {}, HTMLAnchorElement: class {}, FileReader: class {
        readAsDataURL () {
            finishRead = () => { this.result = 'data:application/octet-stream;base64,Qn8='; this.onloadend(); };
        }
    }});
    const saving = downloadBlob(name, file);
    popup.closed = true;
    finishRead();
    await saving;
    assert.equal(assigned, false);
});

test('a failed legacy popup navigation rejects and closes the popup', async t => {
    let finishRead;
    let closed = false;
    const failure = new Error('popup navigation refused');
    const popup = {close: () => { closed = true; }, location: {set href (_) { throw failure; }}};
    globals(t, {window: {open: () => popup}, navigator: {}, HTMLAnchorElement: class {}, FileReader: class {
        readAsDataURL () {
            finishRead = () => { this.result = 'data:application/octet-stream;base64,Qn8='; this.onloadend(); };
        }
    }});
    const saving = downloadBlob(name, file);
    assert.doesNotThrow(finishRead);
    await assert.rejects(saving, failure);
    assert.equal(closed, true);
});

test('native mobile sharing keeps the exported content type', async t => {
    const mime = 'text/plain';
    const invoke = async (command, args) => {
        if (command === 'is_mobile') return true;
        if (command === 'write_temp_project') return '/cache/guest-result.txt';
        assert.equal(command, 'plugin:share|share_file');
        assert.equal(args.mime, mime);
    };
    globals(t, {window: {__TAURI__: {core: {invoke}}}});
    await downloadBlob('guest-result.txt', new Blob(['output'], {type: mime}));
});
