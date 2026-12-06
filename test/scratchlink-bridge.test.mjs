/**
 * The Scratch Link route's fourth transport — and the guarantee that adding it
 * removed none of the others.
 *
 * The extensions offer three connection paths on purpose, so that one
 * transport failing does not take the hardware with it. This module adds a
 * native path for the case CodePM and Scrub both hit on iOS — a webview that
 * cannot open a localhost WebSocket at all (they load https://scratch.mit.edu,
 * where WebKit blocks ws:// as mixed content). Both of those apps replace the
 * page's WebSocket constructor and carry the same JSON-RPC natively.
 *
 * The risk in copying that is obvious: a constructor swap can silently take
 * over transports that were working. So most of what is asserted here is what
 * the module must NOT do.
 */
import {test, describe, beforeEach, afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {resolve, dirname} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const LIB = resolve(dirname(fileURLToPath(import.meta.url)), '../overlay/scratch-gui/src/lib');

const built = [];
class FakeWebSocket {
    constructor (url, protocols) {
        this.url = String(url);
        this.protocols = protocols;
        this.sent = [];
        built.push(this);
    }
    send (d) { this.sent.push(d); }
    close () { this.closed = true; }
}
FakeWebSocket.CONNECTING = 0; FakeWebSocket.OPEN = 1;
FakeWebSocket.CLOSING = 2; FakeWebSocket.CLOSED = 3;

const store = new Map();
const invoked = [];
const define = (n, v) => Object.defineProperty(globalThis, n, {value: v, configurable: true, writable: true});

define('localStorage', {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
});
define('Event', class Event { constructor (type) { this.type = type; } });
define('console', {...console, info: () => {}});
define('window', {
    __TAURI__: {
        core: {invoke: (cmd, args) => { invoked.push({cmd, args}); return Promise.resolve(); }},
        event: {listen: () => Promise.resolve(() => {})},
    },
    WebSocket: FakeWebSocket,
});

const {default: installScratchLinkBridge, isScratchLinkUrl, transportPreference, transportOf} =
    await import(`${LIB}/native-scratch-link-bridge.js`);

const LINK = 'ws://127.0.0.1:20111/scratch/ble';
let WrappedSocket;

const sockets = [];
const openSocket = (...args) => {
    const socket = new window.WebSocket(...args);
    sockets.push(socket);
    return socket;
};
const flush = () => new Promise(resolve => setImmediate(resolve));
const defaultTauri = window.__TAURI__;
beforeEach(() => { built.length = 0; invoked.length = 0; store.clear(); });
afterEach(async () => {
    for (const socket of sockets.splice(0)) socket.close();
    await flush();
    window.__TAURI__ = defaultTauri;
    delete window.__BRICKWRIGHT_SCRATCHLINK_ORIGINAL__;
    if (WrappedSocket) window.WebSocket = WrappedSocket;
});

describe('installing the fallback', () => {
    test('it installs in the app', () => {
        assert.equal(installScratchLinkBridge(), 'installed');
        WrappedSocket = window.WebSocket;
        assert.equal(window.WebSocket.__bwScratchLinkBridge, true);
    });

    test('it is idempotent', () => {
        assert.equal(installScratchLinkBridge(), 'already installed');
    });

    test('the readyState constants survive the swap', () => {
        // scratch-vm compares against WebSocket.OPEN; losing these would break
        // every socket in the app, not just Scratch Link's.
        assert.equal(window.WebSocket.OPEN, 1);
        assert.equal(window.WebSocket.CLOSED, 3);
    });
});

describe('nothing that worked before is taken over', () => {
    test('a saved Swift reference choice tries the real socket first', async () => {
        store.set('bw-scratchlink-transport', 'original');
        const socket = openSocket('ws://127.0.0.1:20111/scratch/ble');
        assert.equal(transportPreference(), 'auto');
        assert.equal(built.length, 1);
        assert.equal(built[0].url, 'ws://127.0.0.1:20111/scratch/ble');
        built[0].onopen();
        await flush();
        assert.equal(socket.readyState, 1);
        assert.deepEqual(invoked, []);
    });

    test('a non-scratch-link URL gets the REAL socket, untouched', () => {
        const ws = openSocket('wss://example.com/game');
        assert.ok(ws instanceof FakeWebSocket, 'a project\'s own WebSocket must not be intercepted');
        assert.equal(invoked.length, 0, 'and must never reach the native bridge');
    });

    test('a scratch-link URL still tries the REAL socket first', () => {
        openSocket(LINK);
        assert.equal(built.length, 1, 'the socket route must be attempted, not bypassed');
        assert.equal(built[0].url, LINK);
        assert.equal(invoked.length, 0, 'the bridge must not be opened while the socket may still succeed');
    });

    test('a socket that opens keeps ownership — send goes to it, not the bridge', () => {
        const facade = openSocket(LINK);
        const real = built[0];
        real.onopen(new Event('open'));
        facade.send('{"method":"discover"}');
        assert.deepEqual(real.sent, ['{"method":"discover"}']);
        assert.equal(invoked.length, 0, 'a working socket must never be replaced by the bridge');
    });
});

describe('the bridge takes over only when the socket cannot', () => {
    test('a socket that closes before opening hands over', async () => {
        openSocket(LINK);
        built[0].onclose({code: 1006, wasClean: false});
        await new Promise(r => setTimeout(r, 10));
        assert.ok(invoked.some(i => i.cmd === 'scratchlink_bridge_open'),
            'the unrecoverable case is exactly what this module is for');
    });

    test('a socket error hands over too', async () => {
        openSocket(LINK);
        built[0].onerror(new Event('error'));
        await new Promise(r => setTimeout(r, 10));
        assert.ok(invoked.some(i => i.cmd === 'scratchlink_bridge_open'));
    });

    for (const kind of ['ble', 'bt']) {
        test(`a stalled ${kind} WebSocket handshake gives way to the native bridge`, async t => {
            t.mock.timers.enable({apis: ['setTimeout']});
            const socket = openSocket(`ws://127.0.0.1:20111/scratch/${kind}`);
            const real = built[0];
            t.mock.timers.tick(1999);
            await flush();
            assert.equal(socket.readyState, 0);
            assert.equal(invoked.length, 0);

            t.mock.timers.tick(1);
            await flush();
            assert.equal(real.closed, true);
            assert.equal(socket.readyState, 1);
            assert.deepEqual(invoked.map(({cmd, args}) => [cmd, args.kind]), [['scratchlink_bridge_open', kind]]);
        });
    }

    test('a real socket that opens before the deadline keeps the connection', async t => {
        t.mock.timers.enable({apis: ['setTimeout']});
        const socket = openSocket(LINK);
        const real = built[0];
        t.mock.timers.tick(1999);
        real.onopen(new Event('open'));
        t.mock.timers.tick(1);
        await flush();
        socket.send('real frame');
        assert.equal(real.closed, undefined);
        assert.deepEqual(real.sent, ['real frame']);
        assert.deepEqual(invoked, []);
    });

    test('cancelling while the real handshake is pending prevents a timed fallback', async t => {
        t.mock.timers.enable({apis: ['setTimeout']});
        const socket = openSocket(LINK);
        const real = built[0];
        socket.close();
        t.mock.timers.tick(2000);
        await flush();
        assert.equal(real.closed, true);
        assert.equal(socket.readyState, 3);
        assert.deepEqual(invoked, []);
    });

    test('a failed handshake falls back once even if the deadline also elapses', async t => {
        t.mock.timers.enable({apis: ['setTimeout']});
        const socket = openSocket(LINK);
        built[0].onclose({code: 1006});
        t.mock.timers.tick(2000);
        await flush();
        assert.equal(socket.readyState, 1);
        assert.deepEqual(invoked.map(({cmd}) => cmd), ['scratchlink_bridge_open']);
    });

    test('an open notification after the deadline cannot reclaim the native connection', async t => {
        t.mock.timers.enable({apis: ['setTimeout']});
        const socket = openSocket(LINK);
        const real = built[0];
        const lateOpen = real.onopen;
        let opened = 0;
        socket.onopen = () => opened++;
        t.mock.timers.tick(2000);
        await flush();
        lateOpen(new Event('open'));
        socket.send('native frame');
        await flush();
        assert.equal(opened, 1);
        assert.equal(real.closed, true);
        assert.deepEqual(real.sent, []);
        assert.deepEqual(invoked.map(({cmd}) => cmd), ['scratchlink_bridge_open', 'scratchlink_bridge_send']);
    });

    test('WebSocket-only mode keeps waiting for a stalled handshake', async t => {
        t.mock.timers.enable({apis: ['setTimeout']});
        store.set('bw-scratchlink-transport', 'socket');
        const socket = openSocket(LINK);
        t.mock.timers.tick(2000);
        await flush();
        assert.equal(socket, built[0]);
        assert.equal(socket.closed, undefined);
        assert.deepEqual(invoked, []);
    });
});

describe('the transport is selectable, so it is a path and not just a net', () => {
    test('auto is the default', () => {
        assert.equal(transportPreference(), 'auto');
    });

    test('"socket" restores exactly the old behaviour — bridge never consulted', async () => {
        store.set('bw-scratchlink-transport', 'socket');
        const ws = openSocket(LINK);
        assert.ok(ws instanceof FakeWebSocket, 'socket-only must return the real socket itself');
        built[0].onclose && built[0].onclose({code: 1006});
        await new Promise(r => setTimeout(r, 10));
        assert.equal(invoked.length, 0, 'picking socket-only must never fall back');
    });

    test('"native" goes straight to the native path, no socket attempted', async () => {
        store.set('bw-scratchlink-transport', 'native');
        openSocket(LINK);
        await new Promise(r => setTimeout(r, 10));
        assert.equal(built.length, 0, 'bridge-only must not dial a socket at all');
        assert.ok(invoked.some(i => i.cmd === 'scratchlink_bridge_open'));
    });

    test('the old internal "bridge" value migrates to the named native carrier', () => {
        store.set('bw-scratchlink-transport', 'bridge');
        assert.equal(transportPreference(), 'native');
    });

    test('an unknown value falls back to auto rather than breaking', () => {
        store.set('bw-scratchlink-transport', 'nonsense');
        assert.equal(transportPreference(), 'auto');
    });
});

describe('URL matching', () => {
    test('both Scratch Link ports are recognised, nothing else', () => {
        assert.ok(isScratchLinkUrl('ws://127.0.0.1:20111/scratch/ble'));
        assert.ok(isScratchLinkUrl('wss://device-manager.scratch.mit.edu:20110/scratch/ble'));
        assert.ok(!isScratchLinkUrl('wss://example.com/socket'));
        assert.ok(!isScratchLinkUrl('ws://127.0.0.1:8080/bridge'),
            'the user-run bridge path is a DIFFERENT option and must stay untouched');
    });

    for (const [label, url] of [
        ['a remote WebSocket on port 20111', 'wss://example.test:20111/scratch/ble'],
        ['an unrelated local bridge on port 20111', 'ws://127.0.0.1:20111/bridge'],
        ['a different service path under /scratch', 'ws://127.0.0.1:20111/scratch/bt/status'],
        ['a port appearing in a query', 'wss://example.test/socket?next=ws://127.0.0.1:20111/scratch/ble'],
        ['an HTTP URL on the Bluetooth port', 'http://127.0.0.1:20111/scratch/ble'],
        ['an invalid WebSocket URL with a fragment', 'ws://127.0.0.1:20111/scratch/ble#']
    ]) {
        test(`${label} is passed to the original WebSocket constructor`, async () => {
            store.set('bw-scratchlink-transport', 'native');
            assert.equal(isScratchLinkUrl(url), false);
            const protocols = ['project-demo'];
            const socket = openSocket(url, protocols);
            assert.ok(socket instanceof FakeWebSocket);
            assert.equal(socket.url, url);
            assert.equal(socket.protocols, protocols);
            await flush();
            assert.deepEqual(invoked, []);
        });
    }

    test('loopback aliases and the legacy Scratch Link host still accept both transports', () => {
        for (const [base, pathPrefix] of [
            ['ws://127.0.0.1:20111', '/scratch/'],
            ['ws://localhost:20110', '/'],
            ['ws://[::1]:20111', '/scratch/'],
            ['wss://device-manager.scratch.mit.edu:20110', '/scratch/']
        ]) {
            for (const kind of ['ble', 'bt']) {
                const url = new URL(`${base}${pathPrefix}${kind}`);
                assert.equal(isScratchLinkUrl(url), true);
                assert.equal(transportOf(url), kind);
            }
        }
    });

    test('query text cannot change which Bluetooth backend is opened', async () => {
        store.set('bw-scratchlink-transport', 'native');
        openSocket(new URL(`${LINK}?label=/bt`));
        await flush();
        const open = invoked.find(entry => entry.cmd === 'scratchlink_bridge_open');
        assert.equal(open.args.kind, 'ble');
    });

    test('the automatic carrier preserves protocols on the real WebSocket attempt', () => {
        const protocols = ['scratch-link'];
        openSocket(LINK, protocols);
        assert.equal(built[0].protocols, protocols);
    });
});


describe('BLE and Bluetooth Classic are different backends, and stay so', () => {
    // The socket route picks ble vs bt from the request path; they are wholly
    // different backends (CoreBluetooth/btleplug vs RFCOMM/MFi). A bridge that
    // sent everything to the BLE dispatcher would work for the BLE hubs and
    // silently break EV3 and NXT — the devices that, on iOS, have no other way
    // in at all. That is the failure this describe exists for.
    test('the transport is read from the path, as the socket route reads it', () => {
        assert.equal(transportOf('ws://127.0.0.1:20111/scratch/ble'), 'ble');
        assert.equal(transportOf('ws://127.0.0.1:20111/scratch/bt'), 'bt');
        assert.equal(transportOf('wss://device-manager.scratch.mit.edu:20110/scratch/bt'), 'bt');
    });

    test('a bt URL opens the bridge as bt, not as ble', async () => {
        store.set('bw-scratchlink-transport', 'native');
        openSocket('ws://127.0.0.1:20111/scratch/bt');
        await new Promise(r => setTimeout(r, 10));
        const open = invoked.find(i => i.cmd === 'scratchlink_bridge_open');
        assert.ok(open, 'the bridge must open');
        assert.equal(open.args.kind, 'bt',
            'EV3/NXT frames must not be handed to the BLE backend');
    });

    test('a ble URL still opens as ble', async () => {
        store.set('bw-scratchlink-transport', 'native');
        openSocket(LINK);
        await new Promise(r => setTimeout(r, 10));
        const open = invoked.find(i => i.cmd === 'scratchlink_bridge_open');
        assert.equal(open.args.kind, 'ble');
    });
});


const deferred = () => {
    let resolve;
    let reject;
    const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
    return {promise, resolve, reject};
};
let harnessId = 0;
const freshBridge = (invoke, listen = async () => () => {}) => {
    window.__TAURI__ = {core: {invoke}, event: {listen}};
    // Each case owns an independent native transition queue, as a fresh page does.
    const url = pathToFileURL(resolve(LIB, 'native-scratch-link-bridge.js'));
    url.searchParams.set('case', ++harnessId);
    return import(url.href);
};

describe('the iOS Swift transport', () => {
    test('routes BLE through the plugin and ignores old frames after a hub drops', async () => {
        const calls = [];
        const {BridgedSocket} = await freshBridge(async (name, args) => calls.push([name, args]), () => {
            throw new Error('the Swift transport uses an IPC channel');
        });
        let channelCount = 0;
        window.__TAURI__.core.Channel = class {
            constructor (receive) {
                this.receive = receive;
                channelCount++;
            }
        };

        const socket = new BridgedSocket('ble', true);
        const replacement = new BridgedSocket('ble', true);
        const messages = [];
        const closed = [];
        socket.onmessage = event => messages.push(event.data);
        socket.onclose = event => closed.push(event);
        replacement.onmessage = event => messages.push(event.data);

        await socket._start();
        const {channel, sessionId} = calls[0][1];
        assert.deepEqual(calls[0], ['plugin:scratchlink-original|open_session', {kind: 'ble', sessionId, channel}]);
        assert.equal(socket.readyState, 1);
        socket.send('request');
        await flush();
        assert.deepEqual(calls[1], ['plugin:scratchlink-original|send_frame', {sessionId, frame: 'request'}]);
        channel.receive({sessionId, frame: 'response'});
        channel.receive({sessionId, code: 1011, reason: 'link lost'});
        channel.receive({sessionId, frame: 'late'});
        assert.deepEqual(closed, [{code: 1011, reason: 'link lost', wasClean: false}]);
        await replacement._start();

        assert.deepEqual(calls[2], ['plugin:scratchlink-original|close_session', {sessionId}]);
        const nextId = calls[3][1].sessionId;
        assert.notEqual(nextId, sessionId);
        assert.equal(channelCount, 1);
        channel.receive({sessionId, code: 1011, reason: 'old close'});
        channel.receive({sessionId, frame: 'old reply'});
        channel.receive({sessionId: nextId, frame: 'new reply'});
        assert.deepEqual(messages, ['response', 'new reply']);
        assert.equal(replacement.readyState, 1);
        replacement.close();
        await flush();
    });

    test('a rejected Swift open releases ownership before a retry', async () => {
        const calls = [];
        const {BridgedSocket} = await freshBridge(async name => {
            calls.push(name);
            if (calls.length === 1) throw new Error('open rejected');
        });
        window.__TAURI__.core.Channel = class {};
        const socket = new BridgedSocket('ble', true);
        const events = [];
        socket.onclose = event => events.push(event);
        await socket._start();
        assert.equal(events[0].code, 1006);
        assert.match(events[0].reason, /open rejected/);
        const retry = new BridgedSocket('ble', true);
        await retry._start();
        assert.equal(retry.readyState, 1);
        assert.deepEqual(calls, [
            'plugin:scratchlink-original|open_session',
            'plugin:scratchlink-original|close_session',
            'plugin:scratchlink-original|open_session',
        ]);
        retry.close();
        await flush();
    });

    test('the iOS Swift preference opens BLE without trying a WebSocket', async () => {
        window.__BRICKWRIGHT_SCRATCHLINK_ORIGINAL__ = true;
        window.__TAURI__ = {...defaultTauri, core: {...defaultTauri.core, Channel: class {}}};
        store.set('bw-scratchlink-transport', 'original');
        const socket = openSocket(LINK);
        await flush();
        assert.equal(socket.readyState, 1);
        assert.equal(built.length, 0);
        assert.equal(invoked[0].cmd, 'plugin:scratchlink-original|open_session');
        assert.equal(invoked[0].args.kind, 'ble');
    });

    test('a saved iOS Swift preference still opens Classic through Rust', async () => {
        window.__BRICKWRIGHT_SCRATCHLINK_ORIGINAL__ = true;
        window.__TAURI__ = {...defaultTauri, core: {...defaultTauri.core, Channel: class {}}};
        store.set('bw-scratchlink-transport', 'original');
        const socket = openSocket('ws://127.0.0.1:20111/scratch/bt');
        await flush();
        assert.equal(transportPreference(), 'original');
        assert.equal(socket.readyState, 1);
        assert.equal(built.length, 0);
        assert.equal(invoked[0].cmd, 'scratchlink_bridge_open');
        assert.equal(invoked[0].args.kind, 'bt');
    });
});

describe('native cancellation and reconnect ownership', () => {
    test('closing during listener registration never opens native and releases the late listener', async () => {
        const registration = deferred();
        const calls = [];
        let released = 0;
        const {BridgedSocket} = await freshBridge(async name => calls.push(name), () => registration.promise);
        const socket = new BridgedSocket();
        let opened = 0;
        let closed = 0;
        socket.onopen = () => opened++;
        socket.onclose = () => closed++;
        const opening = socket._start();
        socket.close();
        registration.resolve(() => released++);
        await opening;
        await flush();
        assert.equal(socket.readyState, 3);
        assert.equal(opened, 0);
        assert.equal(closed, 1);
        assert.equal(released, 1);
        assert.ok(!calls.includes('scratchlink_bridge_open'));
    });

    test('closing during native open waits for it, cleans up once, and never reports open', async () => {
        const nativeOpen = deferred();
        const calls = [];
        let released = 0;
        const {BridgedSocket} = await freshBridge(name => {
            calls.push(name);
            return name === 'scratchlink_bridge_open' ? nativeOpen.promise : Promise.resolve();
        }, async () => () => released++);
        const socket = new BridgedSocket();
        let opened = 0;
        socket.onopen = () => opened++;
        const opening = socket._start();
        await flush();
        assert.deepEqual(calls, ['scratchlink_bridge_open']);
        socket.close();
        nativeOpen.resolve();
        await opening;
        await flush();
        assert.equal(opened, 0);
        assert.equal(socket.readyState, 3);
        assert.equal(released, 1);
        assert.deepEqual(calls, ['scratchlink_bridge_open', 'scratchlink_bridge_close']);
    });

    test('failed native open releases its listener and partial session before a successful retry', async () => {
        const calls = [];
        let fail = true;
        let released = 0;
        const {BridgedSocket} = await freshBridge(async name => {
            calls.push(name);
            if (name === 'scratchlink_bridge_open' && fail) throw new Error('permission denied');
        }, async () => () => released++);
        const first = new BridgedSocket();
        let errors = 0;
        let closes = 0;
        first.onerror = () => errors++;
        first.onclose = () => closes++;
        await first._start();
        assert.equal(first.readyState, 3);
        assert.equal(errors, 1);
        assert.equal(closes, 1);
        assert.equal(released, 1);
        assert.deepEqual(calls, ['scratchlink_bridge_open', 'scratchlink_bridge_close']);
        fail = false;
        const next = new BridgedSocket();
        await next._start();
        assert.equal(next.readyState, 1);
        next.close();
        await flush();
        assert.equal(released, 2);
    });

    for (const [label, kind, swift, commands] of [
        ['Rust BLE', 'ble', false, ['scratchlink_bridge_open', 'scratchlink_bridge_send', 'scratchlink_bridge_close']],
        ['Rust Classic', 'bt', false, ['scratchlink_bridge_open', 'scratchlink_bridge_send', 'scratchlink_bridge_close']],
        ['Swift BLE', 'ble', true, [
            'plugin:scratchlink-original|open_session',
            'plugin:scratchlink-original|send_frame',
            'plugin:scratchlink-original|close_session'
        ]]
    ]) {
        for (const phase of ['open', 'send']) {
            test(`${label} reports ${phase} failure before native teardown completes`, async () => {
                const [open, send, close] = commands;
                const nativeClose = deferred();
                const calls = [];
                const reason = `${phase} failed`;
                let fail = true;
                const {BridgedSocket} = await freshBridge(async (name, args) => {
                    calls.push({name, args});
                    if (name === close) await nativeClose.promise;
                    if (fail && name === (phase === 'open' ? open : send)) {
                        fail = false;
                        throw new Error(reason);
                    }
                });
                if (swift) window.__TAURI__.core.Channel = class {};
                const first = new BridgedSocket(kind, swift);
                const next = new BridgedSocket(kind, swift);
                const errors = [];
                const closes = [];
                let retry;
                first.onerror = event => errors.push(event.type);
                first.onclose = event => {
                    closes.push(event);
                    retry = next._start();
                };
                const started = first._start();
                try {
                    if (phase === 'send') {
                        await started;
                        first.send('first');
                        first.send('discard on failure');
                    }
                    await flush();
                    assert.equal(first.readyState, 3);
                    assert.deepEqual(errors, ['error']);
                    assert.deepEqual(closes, [{code: 1006, reason, wasClean: false}]);
                    assert.deepEqual(calls.map(call => call.name), phase === 'open' ? [open, close] : [open, send, close]);
                    assert.equal(next.readyState, 0);
                    nativeClose.resolve();
                    await retry;
                    assert.equal(next.readyState, 1);
                    assert.notEqual(calls[0].args.sessionId, calls.at(-1).args.sessionId);
                    assert.equal(closes.length, 1);
                } finally {
                    next.close();
                    nativeClose.resolve();
                    await started;
                    await retry;
                    await flush();
                }
            });
        }
    }

    test('an immediate reconnect waits for the old close and ignores old notifications', async () => {
        const nativeClose = deferred();
        const calls = [];
        const listeners = [];
        const {BridgedSocket} = await freshBridge(name => {
            calls.push(name);
            return name === 'scratchlink_bridge_close' ? nativeClose.promise : Promise.resolve();
        }, async (name, listener) => { listeners.push(listener); return () => {}; });
        const old = new BridgedSocket();
        let oldMessages = 0;
        old.onmessage = () => oldMessages++;
        await old._start();
        old.close();
        const next = new BridgedSocket();
        let newMessages = 0;
        next.onmessage = () => newMessages++;
        const opening = next._start();
        await flush();
        assert.equal(calls.filter(name => name === 'scratchlink_bridge_open').length, 1);
        nativeClose.resolve();
        await opening;
        assert.equal(next.readyState, 1);
        listeners[0]({payload: 'stale'});
        listeners[1]({payload: 'current'});
        assert.equal(oldMessages, 0);
        assert.equal(newMessages, 1);
        const count = calls.length;
        old.close();
        await flush();
        assert.equal(calls.length, count, 'a repeated old close cannot reach the new native session');
        next.close();
        await flush();
    });

    for (const [label, kind, swift, open, close] of [
        ['Rust BLE', 'ble', false, 'scratchlink_bridge_open', 'scratchlink_bridge_close'],
        ['Rust Classic', 'bt', false, 'scratchlink_bridge_open', 'scratchlink_bridge_close'],
        ['Swift BLE', 'ble', true, 'plugin:scratchlink-original|open_session', 'plugin:scratchlink-original|close_session']
    ]) {
        test(`${label} retries a rejected close before opening a fresh session`, async () => {
            const calls = [];
            const closing = deferred();
            let attempts = 0;
            const {BridgedSocket} = await freshBridge(async (name, args) => {
                calls.push({name, args});
                if (name !== close) return;
                if (++attempts === 1) throw new Error('temporary close failure');
                if (attempts === 2) await closing.promise;
            });
            if (swift) window.__TAURI__.core.Channel = class {};
            const first = new BridgedSocket(kind, swift);
            const next = new BridgedSocket(kind, swift);
            const errors = [];
            first.onerror = event => errors.push(event.message);
            await first._start();
            first.close();
            await flush();
            const retry = next._start();
            try {
                await flush();
                assert.deepEqual(errors, ['Native Bluetooth close failed: temporary close failure']);
                assert.deepEqual(calls.map(call => call.name), [open, close, close]);
                assert.equal(calls[2].args.sessionId, calls[0].args.sessionId);
                assert.equal(next.readyState, 0);
                closing.resolve();
                await retry;
                assert.equal(next.readyState, 1);
                assert.equal(calls[3].name, open);
                assert.notEqual(calls[3].args.sessionId, calls[0].args.sessionId);
            } finally {
                next.close();
                closing.resolve();
                await retry;
                await flush();
            }
        });
    }

    test('a second close failure blocks open and a later attempt can still recover', async () => {
        const calls = [];
        let allowClose = false;
        const {BridgedSocket} = await freshBridge(async (name, args) => {
            calls.push({name, args});
            if (name === 'scratchlink_bridge_close' && !allowClose) throw new Error('close failed');
        });
        const first = new BridgedSocket();
        await first._start();
        first.close();
        await flush();

        const blocked = new BridgedSocket();
        const closes = [];
        blocked.onclose = event => closes.push(event);
        await blocked._start();
        assert.equal(blocked.readyState, 3);
        assert.deepEqual(closes, [{code: 1006, reason: 'close failed', wasClean: false}]);
        assert.deepEqual(calls.slice(1).map(call => [call.name, call.args.sessionId]), [
            ['scratchlink_bridge_close', calls[0].args.sessionId],
            ['scratchlink_bridge_close', calls[0].args.sessionId]
        ]);

        allowClose = true;
        const next = new BridgedSocket();
        try {
            await next._start();
            assert.equal(next.readyState, 1);
            assert.equal(calls[3].args.sessionId, calls[0].args.sessionId);
            assert.notEqual(calls[4].args.sessionId, calls[0].args.sessionId);
        } finally {
            next.close();
            await flush();
        }
    });

    test('cancelling during repeated teardown leaves no replacement native session open', async () => {
        const calls = [];
        const closing = deferred();
        let attempts = 0;
        const {BridgedSocket} = await freshBridge(async name => {
            calls.push(name);
            if (name !== 'scratchlink_bridge_close') return;
            if (++attempts === 1) throw new Error('temporary close failure');
            await closing.promise;
        });
        const first = new BridgedSocket();
        await first._start();
        first.close();
        await flush();

        const next = new BridgedSocket();
        const opening = next._start();
        try {
            await flush();
            assert.equal(attempts, 2);
            next.close();
            closing.resolve();
            await opening;
            await flush();
            assert.equal(next.readyState, 3);
            assert.deepEqual(calls, ['scratchlink_bridge_open', 'scratchlink_bridge_close', 'scratchlink_bridge_close']);
        } finally {
            next.close();
            closing.resolve();
            await opening;
            await flush();
        }
    });

    test('recovery uses the old backend to close before switching from Swift BLE to Rust Classic', async () => {
        const calls = [];
        const swiftClose = 'plugin:scratchlink-original|close_session';
        let failClose = true;
        const {BridgedSocket} = await freshBridge(async (name, args) => {
            calls.push({name, args});
            if (name === swiftClose && failClose) {
                failClose = false;
                throw new Error('temporary Swift close failure');
            }
        });
        window.__TAURI__.core.Channel = class {};
        const first = new BridgedSocket('ble', true);
        await first._start();
        first.close();
        const classic = new BridgedSocket('bt');
        try {
            await classic._start();
            const {sessionId} = calls[0].args;
            assert.deepEqual(calls.slice(1, 3), [{name: swiftClose, args: {sessionId}}, {name: swiftClose, args: {sessionId}}]);
            assert.equal(calls[3].name, 'scratchlink_bridge_open');
            assert.equal(calls[3].args.kind, 'bt');
            assert.equal(classic.readyState, 1);
        } finally {
            classic.close();
            await flush();
        }
    });

    test('closing an unopened real socket cancels fallback even after late failure events', async () => {
        const calls = [];
        const bridge = await freshBridge(async name => calls.push(name));
        window.WebSocket = FakeWebSocket;
        bridge.default();
        const facade = new window.WebSocket(LINK);
        const real = built.at(-1);
        const lateFailure = real.onerror;
        const lateClose = real.onclose;
        facade.close();
        lateFailure(new Event('error'));
        lateClose({code: 1006});
        await flush();
        assert.equal(real.closed, true);
        assert.equal(facade.readyState, 3);
        assert.ok(!calls.includes('scratchlink_bridge_open'));
        window.WebSocket = WrappedSocket;
    });

    test('a live native owner cannot be replaced by a second socket', async () => {
        const calls = [];
        const {BridgedSocket} = await freshBridge(async name => calls.push(name));
        const first = new BridgedSocket();
        await first._start();
        const second = new BridgedSocket();
        await second._start();
        assert.equal(first.readyState, 1);
        assert.equal(second.readyState, 3);
        assert.deepEqual(calls, ['scratchlink_bridge_open']);
        first.close();
        await flush();
    });

    test('failed event registration never opens native or closes a different owner', async () => {
        const calls = [];
        const {BridgedSocket} = await freshBridge(async name => calls.push(name), async () => undefined);
        const socket = new BridgedSocket();
        await socket._start();
        assert.equal(socket.readyState, 3);
        assert.deepEqual(calls, []);
    });

    test('starting twice shares one registration and one native open', async () => {
        const calls = [];
        let registrations = 0;
        const {BridgedSocket} = await freshBridge(async name => calls.push(name), async () => {
            registrations++;
            return () => {};
        });
        const socket = new BridgedSocket();
        await Promise.all([socket._start(), socket._start()]);
        assert.equal(registrations, 1);
        assert.deepEqual(calls, ['scratchlink_bridge_open']);
        socket.close();
        await flush();
    });

    test('native sends wait for the preceding dispatch and preserve frame order', async () => {
        const first = deferred();
        const second = deferred();
        const sent = [];
        const {BridgedSocket} = await freshBridge(async (name, args) => {
            if (name !== 'scratchlink_bridge_send') return;
            sent.push(args);
            if (args.frame === 'first') await first.promise;
            if (args.frame === 'second') await second.promise;
        });
        const socket = new BridgedSocket();
        await socket._start();
        try {
            socket.send('first');
            socket.send('second');
            socket.send('third');
            await flush();
            assert.deepEqual(sent.map(args => args.frame), ['first']);
            first.resolve();
            await flush();
            assert.deepEqual(sent.map(args => args.frame), ['first', 'second']);
            second.resolve();
            await flush();
            assert.deepEqual(sent.map(args => args.frame), ['first', 'second', 'third']);
            assert.equal(new Set(sent.map(args => args.sessionId)).size, 1);
        } finally {
            first.resolve();
            second.resolve();
            socket.close();
            await flush();
        }
    });

    test('a send triggered by a native reply stays behind frames already queued', async () => {
        const first = deferred();
        const sent = [];
        let receive;
        const {BridgedSocket} = await freshBridge(async (name, args) => {
            if (name !== 'scratchlink_bridge_send') return;
            sent.push(args.frame);
            if (args.frame === 'first') await first.promise;
        }, async (name, listener) => {
            receive = listener;
            return () => {};
        });
        const socket = new BridgedSocket();
        await socket._start();
        try {
            socket.onmessage = () => socket.send('from reply');
            socket.send('first');
            socket.send('already queued');
            receive({payload: '{"id":1,"result":null}'});
            assert.deepEqual(sent, ['first']);
            first.resolve();
            await flush();
            assert.deepEqual(sent, ['first', 'already queued', 'from reply']);
        } finally {
            first.resolve();
            socket.close();
            await flush();
        }
    });

    test('closing discards queued frames and a late dispatch error cannot affect the replacement', async () => {
        const pending = deferred();
        const sent = [];
        const {BridgedSocket} = await freshBridge(async (name, args) => {
            if (name !== 'scratchlink_bridge_send') return;
            sent.push(args);
            if (args.frame === 'in flight') await pending.promise;
        });
        const old = new BridgedSocket();
        const next = new BridgedSocket();
        let staleErrors = 0;
        old.onerror = () => staleErrors++;
        await old._start();
        try {
            old.send('in flight');
            old.send('discard this');
            old.close();
            await next._start();
            next.send('new connection');
            pending.reject(new Error('old dispatch failed'));
            await flush();
            assert.deepEqual(sent.map(args => args.frame), ['in flight', 'new connection']);
            assert.notEqual(sent[0].sessionId, sent[1].sessionId);
            assert.equal(staleErrors, 0);
            assert.equal(next.readyState, 1);
        } finally {
            pending.resolve();
            old.close();
            next.close();
            await flush();
        }
    });

    test('a rejected send closes the owning session and releases its listener', async () => {
        const calls = [];
        let released = 0;
        const {BridgedSocket} = await freshBridge(async name => {
            calls.push(name);
            if (name === 'scratchlink_bridge_send') throw new Error('session disappeared');
        }, async () => () => released++);
        const socket = new BridgedSocket();
        let closed = 0;
        socket.onclose = () => closed++;
        await socket._start();
        socket.send('first');
        socket.send('queued before failure');
        await flush();
        socket.send('after failure');
        assert.equal(socket.readyState, 3);
        assert.equal(released, 1);
        assert.equal(closed, 1);
        assert.deepEqual(calls, ['scratchlink_bridge_open', 'scratchlink_bridge_send', 'scratchlink_bridge_close']);
    });

    test('a native peripheral drop closes the socket and queues teardown before reconnect', async () => {
        const closing = deferred();
        const calls = [];
        const handlers = new Map();
        const {BridgedSocket} = await freshBridge(async (name, args) => {
            calls.push([name, args]);
            if (name === 'scratchlink_bridge_close') await closing.promise;
        }, async (name, handler) => {
            handlers.set(name, handler);
            return () => handlers.delete(name);
        });

        const socket = new BridgedSocket();
        const next = new BridgedSocket();
        const messages = [];
        const events = [];
        socket.onmessage = event => messages.push(event.data);
        socket.onerror = event => events.push(event);
        let reconnect;
        socket.onclose = event => {
            events.push(event);
            reconnect = next._start();
        };
        await socket._start();
        const sessionId = calls[0][1].sessionId;
        const eventName = `scratchlink://message/${sessionId}`;
        const receive = handlers.get(eventName);
        assert.equal(typeof receive, 'function');
        socket.send('request');
        socket.send('discard after peripheral drop');
        assert.deepEqual(calls[1], ['scratchlink_bridge_send', {frame: 'request', sessionId}]);
        receive({payload: '{"jsonrpc":"2.0","id":1,"result":42}'});
        const drop = {code: 1001, reason: 'Bluetooth peripheral disconnected'};
        receive({payload: drop});
        receive({payload: drop});
        assert.deepEqual(messages, ['{"jsonrpc":"2.0","id":1,"result":42}']);
        assert.deepEqual(events, [{...drop, wasClean: true}]);
        assert.equal(socket.readyState, 3);
        assert.equal(handlers.has(eventName), false);

        await flush();
        assert.deepEqual(calls.slice(2), [['scratchlink_bridge_close', {sessionId}]]);
        assert.equal(next.readyState, 0);
        closing.resolve();
        await reconnect;
        assert.equal(next.readyState, 1);
        assert.notEqual(calls[3][1].sessionId, sessionId);
        assert.equal(handlers.has(`scratchlink://message/${calls[3][1].sessionId}`), true);
        receive({payload: drop});
        assert.equal(next.readyState, 1);
        next.close();
        await flush();
    });

    test('late real-socket opening cannot replace a bridge which already took over', async () => {
        const calls = [];
        const bridge = await freshBridge(async name => calls.push(name));
        window.WebSocket = FakeWebSocket;
        bridge.default();
        const facade = new window.WebSocket(LINK);
        const real = built.at(-1);
        let opened = 0;
        facade.onopen = () => opened++;
        real.onerror(new Event('error'));
        await flush();
        real.onopen(new Event('open'));
        facade.send('native frame');
        await flush();
        assert.equal(opened, 1);
        assert.equal(real.closed, true);
        assert.deepEqual(real.sent, []);
        assert.ok(calls.includes('scratchlink_bridge_send'));
        facade.close();
        await flush();
    });

});
