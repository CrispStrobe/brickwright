import test from 'node:test';
import assert from 'node:assert/strict';
import * as serial from '../overlay/scratch-gui/src/lib/pico-tauri-transport.js';
import {compileSpikeUsbLine, runSpikeUsbBridge, runSpikeUsbDirect, FriendlyRepl} from '../overlay/scratch-gui/src/lib/spike-usb-stream.js';

const {available, listPorts, openTransport, selectPort} = serial;

test('USB identification times out even when the serial read never settles', {timeout: 1000}, async () => {
    const repl = new FriendlyRepl({read: () => new Promise(() => {})});
    await assert.rejects(repl.untilPrompt(20), /timed out waiting for a reply/);
});

test('USB prompt parsing retains a second already-received response', async () => {
    let reads = 0;
    const repl = new FriendlyRepl({read: async () => {
        reads++;
        return 'first\r\n>>> second\r\n>>> ';
    }});
    assert.equal(await repl.untilPrompt(), 'first\r\n>>> ');
    assert.equal(await repl.untilPrompt(), 'second\r\n>>> ');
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
        if (method === 'pico_serial_list') {
            assert.equal(opts.usbVendorId, 0x0694);
            return ['/dev/cu.usbmodem1'];
        }
        if (method === 'pico_serial_open') {
            assert.equal(opts.usbVendorId, 0x0694);
            return;
        }
        if (method === 'pico_serial_close') { closes++; return; }
        if (method === 'pico_serial_read') return reply;
        assert.equal(method, 'pico_serial_write');
        commands.push(opts.data);
        reply = 'command\r\n>>> ';
        const marker = /BW_USB_READY_\d+/.exec(opts.data)?.[0];
        if (marker) reply = `command\r\n${marker}\r\n>>> `;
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

test('the prompt parser waits through a printed greater-than sequence and a fragmented prompt', async () => {
    const chunks = ['literal >>> within output\r\n>', '>> ', 'next reply\r\n>>> '];
    const repl = new FriendlyRepl({read: async () => chunks.shift()});
    assert.equal(await repl.untilPrompt(), 'literal >>> within output\r\n>>> ');
    assert.equal(chunks.length, 1);
});

test('a late read is consumed by retrying the wait without a second transport read', async () => {
    const reply = Promise.withResolvers();
    let reads = 0;
    const repl = new FriendlyRepl({read: () => { reads++; return reply.promise; }});
    await assert.rejects(repl.untilPrompt(15), /timed out/);
    const retry = repl.untilPrompt(100);
    reply.resolve('late reply\r\n>>> ');
    assert.equal(await retry, 'late reply\r\n>>> ');
    assert.equal(reads, 1);
});

test('a stalled serial write times out without sending a second command over it', async () => {
    const pending = Promise.withResolvers();
    const writes = [];
    const repl = new FriendlyRepl({write: text => { writes.push(text); return pending.promise; }}, {timeoutMs: 20});
    await assert.rejects(repl.command('first'), /timed out writing/);
    await assert.rejects(repl.command('second'), /timed out writing/);
    assert.deepEqual(writes, ['first\r\n']);
    pending.resolve();
});

test('synchronization reads past an extra prompt without sending duplicate probes', async () => {
    const writes = [];
    const chunks = ['>>> Traceback (most recent call last)\r\nKeyboardInterrupt\r\n>>> '];
    const repl = new FriendlyRepl({
        async write (text) {
            writes.push(text);
            const marker = /BW_USB_READY(?:_\d+)?/.exec(text)?.[0];
            if (marker) chunks.push(`${text}${marker}\r\n>>> `);
        },
        read: async () => chunks.shift()
    });
    await repl.start();
    assert.equal(writes.length, 2);
});

test('a marker printed only in echo cannot identify the hub', async () => {
    const chunks = ['>>> '];
    const repl = new FriendlyRepl({
        async write (text) {
            if (text.includes('BW_USB_READY')) chunks.push(`unexpected echo: ${text}>>> \r\n>>> \r\n>>> `);
        },
        read: async () => chunks.shift()
    }, {timeoutMs: 25});
    await assert.rejects(repl.start(), /did not synchronize/);
});

test('a command preserves the first output line on a hub with echo disabled', async () => {
    const repl = new FriendlyRepl({write: async () => {}, read: async () => 'PORT A 75\r\n>>> '});
    assert.equal(await repl.command("print('PORT A', 75)"), 'PORT A 75');
});

test('an aborted outstanding read settles immediately and reports the original cancellation', async () => {
    const controller = new AbortController();
    const reason = new Error('left the Code tab');
    const pending = Promise.withResolvers();
    const repl = new FriendlyRepl({read: () => pending.promise}, {signal: controller.signal});
    const reply = repl.untilPrompt();
    controller.abort(reason);
    await assert.rejects(reply, error => error === reason);
    pending.resolve('>>> ');
});

const nativeHub = (t, {ports = ['hub-A'], types = {A: 75, B: 75}, badPort, duringWrite} = {}) => {
    const previous = globalThis.window;
    const calls = [];
    let reply = '>>> ';
    globalThis.window = {__TAURI__: {core: {invoke: async (method, opts) => {
        calls.push([method, opts]);
        if (method === 'pico_serial_list') return ports;
        if (method === 'pico_serial_read') return reply;
        if (method !== 'pico_serial_write') return;
        const code = opts.data.trimEnd();
        let data = '';
        const marker = /BW_USB_READY(?:_\d+)?/.exec(code)?.[0];
        const port = /^print\('PORT ([A-F])'/.exec(code)?.[1];
        if (marker) data = marker;
        else if (code.includes('FIRMWARE')) data = 'FIRMWARE 3.2.36';
        else if (port && port !== badPort) data = `PORT ${port} ${types[port] ?? 'None'}`;
        reply = `${code}\r\n${data}\r\n>>> `;
        if (duringWrite) await duringWrite(code);
    }}}};
    t.after(() => { globalThis.window = previous; });
    return calls;
};
const writtenToHub = calls => calls.filter(([method]) => method === 'pico_serial_write').map(([, args]) => args.data);

test('SPIKE asks which matching USB hub to open and rechecks its USB vendor on open', async t => {
    const calls = nativeHub(t, {ports: ['hub-A', 'hub-B']});
    const result = await runSpikeUsbDirect('', {choosePort: ports => {
        assert.deepEqual(ports, ['hub-A', 'hub-B']);
        return ' 2 ';
    }});
    assert.equal(result.ports.A, 75);
    assert.deepEqual(calls[0], ['pico_serial_list', {usbVendorId: 0x0694}]);
    assert.deepEqual(calls[1], ['pico_serial_open', {path: 'hub-B', baud: undefined, usbVendorId: 0x0694}]);
});

test('a cancelled or invalid serial selection never opens an arbitrary hub', async t => {
    const calls = nativeHub(t, {ports: ['hub-A', 'hub-B']});
    await assert.rejects(runSpikeUsbDirect('', {choosePort: () => null}), {name: 'NotFoundError'});
    await assert.rejects(selectPort(['hub-A', 'hub-B'], () => '2e0'), /listed serial port/);
    assert.deepEqual(calls.map(([method]) => method), ['pico_serial_list']);
});

test('a malformed port probe refuses a run before issuing any program commands', async t => {
    const calls = nativeHub(t, {badPort: 'B'});
    await assert.rejects(runSpikeUsbDirect('display clear'), /did not report port B/);
    assert.ok(!writtenToHub(calls).some(code => code.includes('display.clear') || code.includes('.motor.float')));
    assert.equal(calls.at(-1)[0], 'pico_serial_close');
});

test('SPIKE cleanup floats only the motors left running by that program', async t => {
    const calls = nativeHub(t, {types: {A: 75, B: 75, C: 75}});
    await runSpikeUsbDirect('start motor A forward\nrun motor B forward 0 seconds\ndisplay text "; hub.port.C.motor.pwm("');
    const commands = writtenToHub(calls);
    assert.equal(commands.filter(code => code === 'hub.port.A.motor.float()\r\n').length, 1);
    assert.equal(commands.filter(code => code === 'hub.port.B.motor.float()\r\n').length, 0);
    assert.equal(commands.filter(code => code === 'hub.port.C.motor.float()\r\n').length, 0);
});

test('an old serial handle sends cleanup to the native bridge that opened it', async t => {
    const calls = nativeHub(t);
    const transport = await openTransport('hub-A', 115200);
    const newerCalls = [];
    globalThis.window = {__TAURI__: {core: {invoke: async (...args) => { newerCalls.push(args); }}}};
    await transport.close();
    assert.deepEqual(calls.map(([method]) => method), ['pico_serial_open', 'pico_serial_close']);
    assert.deepEqual(newerCalls, []);
});

test('Pico can ask native serial discovery for Raspberry Pi USB adapters only', async t => {
    const calls = nativeHub(t);
    assert.deepEqual(await listPorts(0x2e8a), ['hub-A']);
    assert.deepEqual(calls, [['pico_serial_list', {usbVendorId: 0x2e8a}]]);
});

test('bridge requests stop waiting for a stalled response body even if the body ignores abort', async t => {
    const previous = globalThis.fetch;
    let request;
    globalThis.fetch = async (_, {signal}) => {
        request = signal;
        return {ok: true, status: 200, text: () => new Promise(() => {})};
    };
    t.after(() => { globalThis.fetch = previous; });
    await assert.rejects(runSpikeUsbBridge('', 'http://hub.local:8765', 'test-token', {timeoutMs: 20}),
        /did not answer within/);
    assert.equal(request.aborted, true);
});

test('the browser bridge handles null HTTP errors, malformed successes, and bridge errors on status 200', async t => {
    const previous = globalThis.fetch;
    t.after(() => { globalThis.fetch = previous; });
    for (const [status, payload, expected] of [
        [502, null, /returned 502/],
        [503, {error: {}}, /returned 503/],
        [200, {ports: {}, lines: []}, /invalid run reply/],
        [200, {firmware: '3.2.36', ports: {}, lines: [3]}, /invalid run reply/],
        [200, {error: 'Hub disconnected'}, /Hub disconnected/]
    ]) {
        globalThis.fetch = async () => ({ok: status === 200, status, text: async () => JSON.stringify(payload)});
        await assert.rejects(runSpikeUsbBridge('', 'http://hub.local:8765', 'test-token'), expected);
    }
});

test('invalid addresses and oversized UTF-8 programs fail before the bridge is contacted', async t => {
    const previous = globalThis.fetch;
    globalThis.fetch = () => assert.fail('bridge must not be contacted');
    t.after(() => { globalThis.fetch = previous; });
    await assert.rejects(runSpikeUsbBridge('', 'http://', 'test-token'), /full bridge URL/);
    await assert.rejects(runSpikeUsbBridge('ä'.repeat(32769), 'http://hub.local:8765', 'test-token'), /exceeds 64 KiB/);
});

test('unframed serial output cannot grow the prompt buffer indefinitely', async () => {
    const repl = new FriendlyRepl({read: async () => 'x'.repeat(32769)});
    await assert.rejects(repl.untilPrompt(), /reply exceeds 64 KiB/);
    assert.equal(repl.buffer, '');
});
