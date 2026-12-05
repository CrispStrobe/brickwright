/**
 * The Scratch Link path, made visible on a device with no devtools.
 *
 * THE DEFECT THIS GATES
 * ---------------------
 * "Set connection to Scratch Link, then connect to LEGO Boost" did nothing at
 * all on iOS — no dialog, no error, nothing to read. scratch-vm's
 * ScratchLinkWebSocket opens RAW WebSockets (the local ws:// and the legacy
 * wss:// at once) and surfaces failure only through the extension's own
 * swallowed error path, so from the outside a blocked socket, a socket that
 * opens and is never answered, and a button that was never wired look
 * identical. None of it reached the on-screen log.
 *
 * So the diagnostics layer wraps the WebSocket constructor: which URL was
 * dialled, whether it opened, and the JSON-RPC frames either way. That turns
 * "nothing happens" into a specific unanswered method. These tests assert the
 * wrapper reports all of that AND stays out of the way of every other socket.
 */
import {test, describe} from 'node:test';
import assert from 'node:assert/strict';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const LIB = resolve(here, '../overlay/scratch-gui/src/lib');

/* A WebSocket double that records construction and lets a test drive events. */
const built = [];
class FakeWebSocket {
    constructor (url, protocols) {
        this.url = String(url);
        this.protocols = protocols;
        this.sent = [];
        this.listeners = {};
        built.push(this);
    }
    addEventListener (type, fn) {
        (this.listeners[type] = this.listeners[type] || []).push(fn);
    }
    emit (type, event = {}) {
        (this.listeners[type] || []).forEach(fn => fn(event));
    }
    send (data) { this.sent.push(data); }
    close () {}
}
FakeWebSocket.CONNECTING = 0;
FakeWebSocket.OPEN = 1;
FakeWebSocket.CLOSING = 2;
FakeWebSocket.CLOSED = 3;

const define = (name, value) =>
    Object.defineProperty(globalThis, name, {value, configurable: true, writable: true});

define('window', {
    __TAURI__: {},
    isSecureContext: true,
    location: {origin: 'tauri://localhost', hash: ''},
    addEventListener: () => {},
    WebSocket: FakeWebSocket
});
define('navigator', {userAgent: 'test-harness', bluetooth: undefined});
define('document', {body: {appendChild: () => {}}, createElement: () => ({setAttribute: () => {}, appendChild: () => {}, addEventListener: () => {}, style: {}})});

const {default: initBleDiagnostics, getEntries, clearEntries} =
    await import(`${LIB}/ble-diagnostics.js`);

initBleDiagnostics();

/** Every logged line, flattened, since the last clear. */
const logged = () => getEntries().map(e => `${e.tag} ${e.text}`).join('\n');

const LOCAL = 'ws://127.0.0.1:20111/scratch/ble';

describe('the Scratch Link socket reports itself', () => {
    test('dialling the local link is logged with its URL', () => {
        clearEntries();
        new window.WebSocket(LOCAL);
        assert.match(logged(), /scratchlink.*dialling.*127\.0\.0\.1:20111/);
    });

    test('open, error and close each say which URL and how long it took', () => {
        clearEntries();
        const ws = new window.WebSocket(LOCAL);
        ws.emit('open');
        ws.emit('error');
        ws.emit('close', {code: 1006, wasClean: false});
        const text = logged();
        assert.match(text, /OPEN/);
        assert.match(text, /ERROR/);
        // 1006 is the code an iOS-blocked socket closes with, so it has to be
        // in the log verbatim rather than folded into "closed".
        assert.match(text, /CLOSE.*code=1006/);
    });

    test('the JSON-RPC frames are logged in both directions', () => {
        clearEntries();
        const ws = new window.WebSocket(LOCAL);
        ws.send('{"jsonrpc":"2.0","id":1,"method":"discover"}');
        ws.emit('message', {data: '{"jsonrpc":"2.0","id":1,"result":null}'});
        const text = logged();
        assert.match(text, /→.*"method":"discover"/);
        assert.match(text, /←.*"result":null/);
    });

    test('sending still reaches the real socket', () => {
        // Logging that swallowed the frame would break the connection it is
        // meant to diagnose.
        const ws = new window.WebSocket(LOCAL);
        ws.send('hello');
        assert.deepEqual(ws.sent, ['hello']);
    });

    test('the legacy cloud endpoint is covered too', () => {
        clearEntries();
        new window.WebSocket('wss://device-manager.scratch.mit.edu:20110/scratch/ble');
        assert.match(logged(), /scratchlink.*dialling.*20110/);
    });

    test('every other socket passes through unlogged and unwrapped', () => {
        clearEntries();
        const ws = new window.WebSocket('wss://example.com/socket');
        ws.send('x');
        assert.doesNotMatch(logged(), /scratchlink/);
        assert.deepEqual(ws.sent, ['x'], 'a non-link socket must not be rewrapped');
    });

    test('the constructor still produces a real WebSocket', () => {
        // The wrapper returns the native instance rather than a stand-in, so
        // instanceof and the readyState constants keep working.
        const ws = new window.WebSocket(LOCAL);
        assert.ok(ws instanceof FakeWebSocket);
        assert.equal(window.WebSocket.OPEN, 1);
    });
});

function diagnosticsFixture (t) {
    const node = text => ({
        children: [],
        style: {},
        listeners: {},
        ownText: text || '',
        scrollTop: 0,
        clientHeight: 100,
        offsetHeight: 20,
        get childElementCount () { return this.children.length; },
        get firstElementChild () { return this.children[0] || null; },
        get scrollHeight () { return this.children.length * 20; },
        get textContent () { return this.ownText + this.children.map(child => child.textContent).join(''); },
        set textContent (value) { this.ownText = value; this.children = []; },
        setAttribute () {},
        select () {},
        addEventListener (name, listener) { this.listeners[name] = listener; },
        appendChild (child) { child.parentNode = this; this.children.push(child); },
        removeChild (child) { this.children = this.children.filter(value => value !== child); },
        remove () { this.parentNode?.removeChild(this); }
    });
    const originalDocument = globalThis.document;
    const diagnostics = window.__brickwrightDiagnostics;
    t.after(() => {
        diagnostics.close();
        clearEntries();
        define('document', originalDocument);
        delete navigator.clipboard;
    });
    define('document', {body: node(), createElement: () => node(), createTextNode: node});
    return diagnostics;
}

test('copy includes the visible self-test report and ignores a closed diagnostics panel', async t => {
    const diagnostics = diagnosticsFixture(t);
    t.mock.method(globalThis, 'WebSocket', function () { throw new Error('test service unavailable'); });
    const panel = diagnostics.open();
    const button = label => panel.children[0].children.find(child => child.textContent === label).listeners.click;
    await button('Run Bluetooth self-test')();
    assert.match(panel.children[1].textContent, /UNREACHABLE.*test service unavailable/);

    let copied;
    navigator.clipboard = {writeText: async text => { copied = text; }};
    await button('Copy')();
    assert.match(copied, /local Bluetooth service: UNREACHABLE.*test service unavailable/);

    let rejectWrite;
    navigator.clipboard.writeText = () => new Promise((resolve, reject) => { rejectWrite = reject; });
    const copy = button('Copy')();
    diagnostics.close();
    rejectWrite(new Error('clipboard denied'));
    await copy;
    assert.equal(document.body.children.length, 0);
});

test('a late Scratch Link probe keeps completed results and releases both diagnostic sockets', {timeout: 5000}, async t => {
    const diagnostics = diagnosticsFixture(t);
    const {getSession} = await import(`${LIB}/native-ble.js`);
    t.after(() => getSession().close());
    const sockets = [];
    let startProbe;
    const probeStarted = new Promise(resolve => { startProbe = resolve; });
    class SelfTestSocket extends FakeWebSocket {
        constructor (url) {
            super(url);
            sockets.push(this);
            queueMicrotask(() => {
                this.readyState = FakeWebSocket.OPEN;
                this.onopen?.();
            });
        }
        send (body) {
            const {id, method} = JSON.parse(body);
            if (method === 'discover') {
                startProbe(this);
                return;
            }
            const result = method === 'ping' ? 42 : {authorization: 'allowed', powerState: 'poweredOn'};
            queueMicrotask(() => this.onmessage?.({data: JSON.stringify({id, result})}));
        }
        close () {
            this.readyState = FakeWebSocket.CLOSED;
            this.onclose?.({code: 1000});
        }
    }
    const originalSocket = globalThis.WebSocket;
    define('WebSocket', SelfTestSocket);
    t.after(() => define('WebSocket', originalSocket));
    let deadline;
    const schedule = globalThis.setTimeout;
    t.mock.method(globalThis, 'setTimeout', (callback, delay, ...args) => {
        if (delay === 10000) deadline = callback;
        return schedule(callback, delay, ...args);
    });

    const panel = diagnostics.open();
    const button = panel.children[0].children.find(child => child.textContent === 'Run Bluetooth self-test');
    const running = button.listeners.click();
    const report = panel.children[1];
    const probe = await Promise.race([
        probeStarted,
        running.then(() => assert.fail(`The discovery probe never started:\n${report.textContent}`))
    ]);
    assert.match(report.textContent, /local Bluetooth service: reachable/);
    assert.match(report.textContent, /ping: ok/);
    assert.match(report.textContent, /bluetooth permission: allowed/);
    assert.match(report.textContent, /Scratch Link route: Testing/);
    deadline();
    await running;
    assert.match(report.textContent, /local Bluetooth service: reachable/);
    assert.match(report.textContent, /adapter power: poweredOn/);
    assert.match(report.textContent, /Scratch Link route: TIMED OUT/);
    assert.equal(button.disabled, false);
    assert.equal(probe.readyState, FakeWebSocket.CLOSED);
    assert.equal(sockets[0].readyState, FakeWebSocket.CLOSED);
});

test('a failed adapter connection still runs the Scratch Link probe', async t => {
    const {selfTestReport} = await import(`${LIB}/native-ble.js`);
    const originalSocket = globalThis.WebSocket;
    let attempts = 0;
    class RouteSocket extends FakeWebSocket {
        constructor (url) {
            super(url);
            if (++attempts === 1) throw new Error('adapter socket unavailable');
            queueMicrotask(() => this.onopen?.());
        }
        send (body) {
            const {id, method} = JSON.parse(body);
            assert.equal(method, 'discover');
            this.onmessage?.({data: JSON.stringify({id, result: null})});
            this.onmessage?.({data: JSON.stringify({method: 'discoverDidFinish', params: {count: 0}})});
        }
    }
    define('WebSocket', RouteSocket);
    t.after(() => define('WebSocket', originalSocket));

    const report = await selfTestReport();
    assert.match(report['local Bluetooth service'], /UNREACHABLE.*adapter socket unavailable/);
    assert.equal(report['Scratch Link · carrier'], 'WebSocket');
    assert.equal(report['Scratch Link · scan finished'], '0 device(s)');
});

test('closing the diagnostics panel cancels its pending status socket', {timeout: 3000}, async t => {
    const diagnostics = diagnosticsFixture(t);
    const sockets = [];
    let closed = 0;
    class PendingSocket extends FakeWebSocket {
        constructor (url) {
            super(url);
            sockets.push(this);
        }
        close () { closed++; }
    }
    const originalSocket = globalThis.WebSocket;
    define('WebSocket', PendingSocket);
    t.after(() => define('WebSocket', originalSocket));

    const panel = diagnostics.open();
    const button = panel.children[0].children.find(child => child.textContent === 'Run Bluetooth self-test');
    const running = button.listeners.click();
    while (!sockets.length) await new Promise(resolve => setImmediate(resolve));
    diagnostics.close();
    await running;
    assert.equal(sockets.length, 1);
    assert.equal(closed, 1);
    assert.equal(document.body.children.length, 0);
});

test('Original Scratch Link probes Swift while the adapter still uses Brickwright RPCs', async t => {
    const {selfTestReport} = await import(`${LIB}/native-ble.js`);
    const {default: installBridge} = await import(`${LIB}/native-scratch-link-bridge.js`);
    const oldWindowSocket = window.WebSocket;
    const oldSocket = globalThis.WebSocket;
    const oldTauri = window.__TAURI__;
    const oldStorage = globalThis.localStorage;
    t.after(() => {
        window.WebSocket = oldWindowSocket;
        window.__TAURI__ = oldTauri;
        delete window.__BRICKWRIGHT_SCRATCHLINK_ORIGINAL__;
        define('WebSocket', oldSocket);
        define('localStorage', oldStorage);
    });

    const adapterFrames = [];
    const swiftFrames = [];
    const closed = [];
    let channel;
    class AdapterSocket extends FakeWebSocket {
        constructor (url) {
            super(url);
            queueMicrotask(() => this.onopen?.());
        }
        send (body) {
            const {id, method} = JSON.parse(body);
            adapterFrames.push(method);
            const result = method === 'ping' ? 42 : {
                authorization: 'allowed', powerState: 'poweredOn', usable: true, handler: true
            };
            queueMicrotask(() => this.onmessage?.({data: JSON.stringify({id, result})}));
        }
        close () { closed.push('adapter'); }
    }

    define('localStorage', {getItem: () => 'original'});
    window.WebSocket = AdapterSocket;
    window.__BRICKWRIGHT_SCRATCHLINK_ORIGINAL__ = true;
    window.__TAURI__ = {
        event: {listen: () => assert.fail('Swift should use its channel')},
        core: {
            Channel: class { constructor (receive) { this.receive = receive; } },
            async invoke (name, args) {
                if (name.endsWith('|open_session')) channel = args.channel;
                else if (name.endsWith('|close_session')) closed.push('swift');
                else {
                    assert.match(name, /\|send_frame$/);
                    const {id, method} = JSON.parse(args.frame);
                    swiftFrames.push(method);
                    channel.receive({sessionId: args.sessionId, frame: JSON.stringify({
                        id, result: method === 'getVersion' ? {protocol: '1.2'} : null
                    })});
                    if (method === 'discover') {
                        channel.receive({sessionId: args.sessionId, frame: JSON.stringify({
                            method: 'discoverDidFinish', params: {count: 0}
                        })});
                    }
                }
            }
        }
    };
    assert.equal(installBridge(), 'installed');
    define('WebSocket', window.WebSocket);

    const report = await selfTestReport();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(adapterFrames, ['ping', 'getStatus']);
    assert.deepEqual(swiftFrames, ['getVersion', 'discover']);
    assert.deepEqual(closed, ['adapter', 'swift']);
    assert.equal(report['bluetooth permission'], 'allowed');
    assert.equal(report['Scratch Link · carrier'], 'Original Scratch Link (Swift)');
    assert.equal(report['Scratch Link · protocol'], '1.2');
    assert.match(report['Scratch Link · discover reply'], /accepted/);
});

test('the open panel follows the bounded connection log and preserves the reader position', t => {
    const diagnostics = diagnosticsFixture(t);
    clearEntries();
    const addLine = index => diagnostics.log('info', 'test', `sample ${index}`);
    for (let index = 0; index < 1000; index++) addLine(index);
    const panel = diagnostics.open();
    const list = panel.children[2];
    assert.equal(list.childElementCount, 1000);
    assert.match(list.firstElementChild.textContent, /sample 0$/);

    list.scrollTop = 5000;
    for (let index = 1000; index < 1100; index++) addLine(index);
    assert.equal(list.childElementCount, 1000);
    assert.equal(list.scrollTop, 3000);
    assert.match(list.firstElementChild.textContent, /sample 100$/);
    assert.match(list.children.at(-1).textContent, /sample 1099$/);
    assert.equal(getEntries().length, list.childElementCount);

    list.scrollTop = list.scrollHeight - list.clientHeight;
    addLine(1100);
    assert.equal(list.scrollTop, list.scrollHeight);
    assert.match(list.firstElementChild.textContent, /sample 101$/);

    panel.children[0].children.find(child => child.textContent === 'Clear').listeners.click();
    assert.equal(list.childElementCount, 0);
    assert.equal(getEntries().length, 0);
    addLine(1101);
    assert.equal(list.childElementCount, 1);
    diagnostics.close();
    addLine(1102);
    assert.equal(list.childElementCount, 1);
});
