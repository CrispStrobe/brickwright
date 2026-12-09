import test from 'node:test';
import assert from 'node:assert/strict';
import {available, openTransport} from '../overlay/scratch-gui/src/lib/pico-tauri-transport.js';
import {compileSpikeUsbLine, runSpikeUsbBridge, runSpikeUsbDirect, FriendlyRepl} from '../overlay/scratch-gui/src/lib/spike-usb-stream.js';

test('USB identification times out even when the serial read never settles', {timeout: 1000}, async () => {
    const repl = new FriendlyRepl({read: () => new Promise(() => {})});
    await assert.rejects(repl.untilPrompt(20), /timed out waiting for a reply/);
});

test('USB prompt parsing retains a second already-received response', async () => {
    let reads = 0;
    const repl = new FriendlyRepl({read: async () => {
        reads++;
        return 'first >>> second >>> ';
    }});
    assert.equal(await repl.untilPrompt(), 'first >>> ');
    assert.equal(await repl.untilPrompt(), 'second >>> ');
    assert.equal(reads, 1);
});

test('SPIKE USB pseudocode compiles motor steps and rejects sensor ports', () => {
    const types = {A: 75, B: 63, F: 38};
    const speeds = {A: 30, F: 30};
    assert.equal(compileSpikeUsbLine('DEVICE SPIKE', speeds, types), null);
    assert.equal(compileSpikeUsbLine('WHEN flag clicked:', speeds, types), null);
    assert.deepEqual(compileSpikeUsbLine('set motor speed F 25', speeds, types), ["print('SPEED F 25')", 0]);
    assert.deepEqual(compileSpikeUsbLine('run motor F backward 0.6 seconds', speeds, types), [
        'import time; hub.port.F.motor.pwm(-25); time.sleep_ms(600); hub.port.F.motor.float()', 0.6
    ]);
    assert.throws(() => compileSpikeUsbLine('start motor B forward', speeds, types), /not a motor/);
    assert.throws(() => compileSpikeUsbLine('run motor A forward 11 seconds', speeds, types), /at most 10/);
    assert.throws(() => compileSpikeUsbLine('display text "x"; import os', speeds, types), /Unsupported/);
});

test('SPIKE USB WLAN route hands the source and token to the native app', async () => {
    const previous = globalThis.window;
    let call;
    globalThis.window = {__TAURI__: {core: {invoke: async (...args) => {
        call = args;
        return {firmware: '3.2.36', ports: {F: 38}, lines: []};
    }}}};
    try {
        const result = await runSpikeUsbBridge('start motor F forward', 'http://mac.local:8765', 'secret');
        assert.equal(result.ports.F, 38);
        assert.deepEqual(call, ['spike_usb_bridge_run', {
            url: 'http://mac.local:8765', token: 'secret', source: 'start motor F forward'
        }]);
    } finally {
        globalThis.window = previous;
    }
});

test('SPIKE USB browser bridge fails after its deadline instead of staying busy', {timeout: 2000}, async () => {
    const previous = globalThis.fetch;
    let aborted = false;
    globalThis.fetch = (url, {signal}) => new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => {
            aborted = true;
            reject(Object.assign(new Error('aborted'), {name: 'AbortError'}));
        });
    });
    try {
        await assert.rejects(runSpikeUsbBridge('', 'http://mac.local:8765', 'secret', {timeoutMs: 20}),
            /did not answer within/);
        assert.equal(aborted, true);
    } finally {
        globalThis.fetch = previous;
    }
});

test('SPIKE USB browser bridge reports a non-JSON reply with its status', async () => {
    const previous = globalThis.fetch;
    globalThis.fetch = async () => ({ok: false, status: 502, text: async () => '<html>Bad Gateway</html>'});
    try {
        await assert.rejects(runSpikeUsbBridge('', 'http://mac.local:8765', 'secret'),
            /USB bridge returned 502 without a JSON reply/);
    } finally {
        globalThis.fetch = previous;
    }
});

test('SPIKE USB browser bridge still returns a normal reply', async () => {
    const previous = globalThis.fetch;
    const reply = {firmware: '3.2.36', ports: {A: 48}, lines: []};
    globalThis.fetch = async () => ({ok: true, status: 200,
        json: async () => reply, text: async () => JSON.stringify(reply)});
    try {
        const result = await runSpikeUsbBridge('', 'http://mac.local:8765', 'secret');
        assert.equal(result.ports.A, 48);
    } finally {
        globalThis.fetch = previous;
    }
});

test('SPIKE browser bridge forwards cancellation without misreporting a timeout', async () => {
    const previous = globalThis.fetch;
    const controller = new AbortController();
    const reason = new Error('Code route changed');
    let requestSignal;
    globalThis.fetch = (_url, {signal}) => new Promise((_resolve, reject) => {
        requestSignal = signal;
        signal.addEventListener('abort', () => reject(signal.reason), {once: true});
    });
    try {
        const run = assert.rejects(runSpikeUsbBridge('', 'http://mac.local:8765', 'test-token',
            {signal: controller.signal}), error => error === reason);
        controller.abort(reason);
        await run;
        assert.equal(requestSignal.aborted, true);
    } finally {
        globalThis.fetch = previous;
    }
});

test('SPIKE direct abort stops issuing listing commands and still releases the motor and port', async () => {
    const previous = globalThis.window;
    const controller = new AbortController();
    const commands = [];
    let closes = 0;
    let reply = '';
    globalThis.window = {__TAURI__: {core: {invoke: async (method, opts) => {
        if (method === 'pico_serial_list') return ['/dev/cu.usbmodem1'];
        if (method === 'pico_serial_open') return;
        if (method === 'pico_serial_close') { closes++; return; }
        if (method === 'pico_serial_read') return reply;
        assert.equal(method, 'pico_serial_write');
        commands.push(opts.data);
        reply = 'command\r\n>>> ';
        if (opts.data.includes('BW_USB_READY')) reply = 'command\r\nBW_USB_READY\r\n>>> ';
        if (opts.data.includes('FIRMWARE')) reply = 'command\r\nFIRMWARE 3.2.36\r\n>>> ';
        const port = /PORT ([A-F])/.exec(opts.data)?.[1];
        if (port) reply = `command\r\nPORT ${port} ${port === 'A' ? '75' : 'None'}\r\n>>> `;
        if (opts.data.includes('.pwm(')) controller.abort();
    }}}};
    try {
        const lines = [];
        await assert.rejects(runSpikeUsbDirect('start motor A forward\ndisplay text "stale"', {
            signal: controller.signal, onLine: line => lines.push(line)
        }), {name: 'AbortError'});
        assert.deepEqual(lines, []);
        assert.ok(commands.some(command => command.includes('hub.port.A.motor.float()')));
        assert.ok(!commands.some(command => command.includes('hub.display.show')));
        assert.equal(closes, 1);
    } finally {
        globalThis.window = previous;
    }
});

test('native serial waits for pending I/O and closes before giving the handle to a newer Code run', async () => {
    const previous = globalThis.window;
    const calls = [];
    let finishRead;
    const reading = new Promise(resolve => { finishRead = resolve; });
    globalThis.window = {__TAURI__: {core: {invoke: async (method, opts) => {
        calls.push([method, opts?.path]);
        if (method === 'pico_serial_read') return reading;
    }}}};
    try {
        const old = await openTransport('old');
        const read = old.read();
        const controller = new AbortController();
        const cancelled = assert.rejects(openTransport('cancelled', undefined, {signal: controller.signal}), {name: 'AbortError'});
        controller.abort();
        const next = openTransport('next');
        const closing = old.close();
        assert.equal(old.close(), closing);
        await assert.rejects(old.write('stale'), /closed/);
        assert.deepEqual(calls, [['pico_serial_open', 'old'], ['pico_serial_read', undefined]]);
        finishRead('old data');
        assert.equal(await read, 'old data');
        await closing;
        await cancelled;
        const active = await next;
        await old.close();
        assert.deepEqual(calls, [
            ['pico_serial_open', 'old'], ['pico_serial_read', undefined],
            ['pico_serial_close', undefined], ['pico_serial_open', 'next']
        ]);
        await active.close();
    } finally {
        globalThis.window = previous;
    }
});

test('cancelling a queued native serial request settles before the port owner closes', async () => {
    const previous = globalThis.window;
    const opened = [];
    globalThis.window = {__TAURI__: {core: {invoke: async (method, opts) => {
        if (method === 'pico_serial_open') opened.push(opts.path);
    }}}};
    const active = await openTransport('active');
    const controller = new AbortController();
    const cancelled = openTransport('cancelled', undefined, {signal: controller.signal}).catch(error => error);
    const next = openTransport('next');
    const reason = new Error('profile switched');
    try {
        controller.abort(reason);
        const pending = Symbol('pending');
        assert.equal(await Promise.race([cancelled, new Promise(resolve => setImmediate(() => resolve(pending)))]), reason);
        assert.deepEqual(opened, ['active']);
    } finally {
        await active.close();
        await cancelled;
        const replacement = await next;
        await replacement.close();
        globalThis.window = previous;
    }
    assert.deepEqual(opened, ['active', 'next']);
});

test('a partially initialized Tauri bridge does not advertise access to the native serial port', () => {
    const previous = globalThis.window;
    try {
        globalThis.window = {__TAURI__: {core: {}}};
        assert.equal(available(), false);
        globalThis.window.__TAURI__.core.invoke = () => {};
        assert.equal(available(), true);
    } finally { globalThis.window = previous; }
});
