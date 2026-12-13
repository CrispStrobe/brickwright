// The Linux terminal's keyboard → bytes table (lib/bw-debug/terminal-keys.js),
// key by key, against what a VT100/xterm sends — plus the host-side halves of
// the console that need no guest: paste encoding, the FIFO-paced input queue,
// and the per-frame output batching. The same table driven into a real booted
// Linux, with the guest reporting the bytes it received, is
// test/linux-terminal.test.mjs.

import {test} from 'node:test';
import assert from 'node:assert/strict';

import {keyToBytes, pasteToBytes, textToBytes}
    from '../overlay/scratch-gui/src/lib/bw-debug/terminal-keys.js';
import {createReadyGatedInput, UART_FIFO_DEPTH}
    from '../overlay/scratch-gui/src/lib/bw-debug/ready-gated-input.js';
import {createTerminalOutput} from '../overlay/scratch-gui/src/lib/bw-debug/terminal-output.js';
import {createPcInputQueue} from '../overlay/scratch-gui/src/lib/bw-machines/pc-input-queue.js';

const k = (key, mods = {}, mode) => keyToBytes({key, code: mods.code, ...mods}, mode);
const hex = bytes => (bytes === null ? null : Buffer.from(bytes).toString('hex'));
const E = s => Buffer.from(s, 'latin1').toString('hex');   // expected, as hex

test('the PC UART queues raw terminal keys and UTF-8 bytes in order', () => {
    const sent = [];
    let occupied = true;
    const queue = createPcInputQueue(byte => sent.push(byte), () => occupied);
    assert.ok(queue.enqueue(k('ArrowLeft')));
    assert.ok(queue.enqueue(Uint8Array.from(textToBytes('é'))));
    assert.ok(queue.enqueue('ok\r'));
    queue.pump();
    assert.deepEqual(sent, []);
    occupied = false;
    while (queue.pending) queue.pump();
    assert.deepEqual(sent, [0x1b, 0x5b, 0x44, 0xc3, 0xa9, 0x6f, 0x6b, 0x0d]);
});

test('the PC UART refuses an oversized terminal write without taking a partial sequence', () => {
    const queue = createPcInputQueue(() => {}, () => false);
    assert.ok(queue.enqueue(new Uint8Array(255)));
    assert.equal(queue.enqueue([0x1b, 0x5b, 0x44]), false);
    assert.equal(queue.pending, 255);
    assert.ok(queue.enqueue(0x0d));
    assert.equal(queue.pending, 256);
});

test('Enter is CR, Backspace is DEL, Tab is HT, Escape is ESC', () => {
    assert.equal(hex(k('Enter')), '0d', 'Enter → CR (the guest tty has ICRNL; raw programs want CR)');
    assert.equal(hex(k('Enter', {shiftKey: true})), '0d');
    assert.equal(hex(k('Backspace')), '7f', 'Backspace → DEL, the guest\'s erase = ^?');
    assert.equal(hex(k('Backspace', {ctrlKey: true})), '08');
    assert.equal(hex(k('Tab')), '09');
    assert.equal(hex(k('Tab', {shiftKey: true})), E('\x1b[Z'));
    assert.equal(hex(k('Escape')), '1b');
});

test('Ctrl-A … Ctrl-Z are 0x01 … 0x1a (Ctrl-C = intr 0x03, Ctrl-D = eof 0x04)', () => {
    for (let i = 0; i < 26; i++) {
        const lower = String.fromCharCode(0x61 + i);
        assert.deepEqual(k(lower, {ctrlKey: true}), [i + 1], `Ctrl-${lower.toUpperCase()}`);
        assert.deepEqual(k(lower.toUpperCase(), {ctrlKey: true}), [i + 1], `Ctrl-${lower.toUpperCase()} with Caps Lock`);
    }
    assert.deepEqual(k('c', {ctrlKey: true}), [0x03]);
    assert.deepEqual(k('d', {ctrlKey: true}), [0x04]);
    // A non-Latin layout reports its own letter; the physical key decides.
    assert.deepEqual(k('с', {ctrlKey: true, code: 'KeyC'}), [0x03], 'Cyrillic с on the C key');
    for (const [key, byte] of [['@', 0], [' ', 0], ['[', 0x1b], ['\\', 0x1c], [']', 0x1d], ['^', 0x1e], ['_', 0x1f]]) {
        assert.deepEqual(k(key, {ctrlKey: true}), [byte], `Ctrl-${key}`);
    }
});

test('arrows, Home and End are CSI sequences, SS3 once the guest sets DECCKM', () => {
    const table = {ArrowUp: 'A', ArrowDown: 'B', ArrowRight: 'C', ArrowLeft: 'D', Home: 'H', End: 'F'};
    for (const [key, fin] of Object.entries(table)) {
        assert.equal(hex(k(key)), E(`\x1b[${fin}`), `${key} (normal)`);
        assert.equal(hex(k(key, {}, {applicationCursor: true})), E(`\x1bO${fin}`), `${key} (DECCKM)`);
        assert.equal(hex(k(key, {ctrlKey: true})), E(`\x1b[1;5${fin}`), `Ctrl-${key}`);
        assert.equal(hex(k(key, {shiftKey: true})), E(`\x1b[1;2${fin}`), `Shift-${key}`);
    }
});

test('Insert, Delete, PgUp, PgDn and the function keys are xterm\'s', () => {
    assert.equal(hex(k('Insert')), E('\x1b[2~'));
    assert.equal(hex(k('Delete')), E('\x1b[3~'));
    assert.equal(hex(k('PageUp')), E('\x1b[5~'));
    assert.equal(hex(k('PageDown')), E('\x1b[6~'));
    assert.equal(hex(k('Delete', {ctrlKey: true})), E('\x1b[3;5~'));
    assert.equal(hex(k('F1')), E('\x1bOP'));
    assert.equal(hex(k('F4')), E('\x1bOS'));
    assert.equal(hex(k('F5')), E('\x1b[15~'));
    assert.equal(hex(k('F12')), E('\x1b[24~'));
});

test('printable keys are their UTF-8 bytes; Alt prefixes ESC', () => {
    assert.deepEqual(k('a'), [0x61]);
    assert.deepEqual(k('A', {shiftKey: true}), [0x41]);
    assert.deepEqual(k(' '), [0x20]);
    assert.equal(hex(k('é')), 'c3a9');
    assert.equal(hex(k('€')), 'e282ac');
    assert.equal(hex(k('😀')), 'f09f9880', 'an astral character is one key, four bytes');
    assert.equal(hex(k('b', {altKey: true})), E('\x1bb'));
    assert.equal(hex(k('@', {ctrlKey: true, altKey: true})), '40', 'AltGr (Ctrl+Alt) + Q on a German layout is text');
});

test('an explicit AltGraph printable key is text even when the modifier flags vary', () => {
    const getModifierState = name => name === 'AltGraph';
    assert.deepEqual(k('@', {altKey: true, getModifierState}), [0x40]);
    assert.deepEqual(k('A', {altKey: true, ctrlKey: true, shiftKey: true, getModifierState}), [0x41]);
    assert.deepEqual(k('a', {altKey: true, ctrlKey: true, getModifierState: () => false}), [0x1b, 0x01]);
});

test('keys that are not the terminal\'s are left to the browser', () => {
    for (const key of ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Dead', 'Process', 'Unidentified']) {
        assert.equal(k(key), null, key);
    }
    assert.equal(k('v', {metaKey: true}), null, 'Cmd-V pastes');
    assert.equal(k('c', {ctrlKey: true, shiftKey: true}), null, 'Ctrl-Shift-C copies');
    assert.equal(k('V', {ctrlKey: true, shiftKey: true}), null, 'Ctrl-Shift-V pastes');
    assert.equal(keyToBytes(null), null);
});

test('IME composition uses the terminal input path instead of sending premature keys', () => {
    for (const key of ['Enter', 'Backspace', 'ArrowDown', 'a']) {
        assert.equal(k(key, {isComposing: true}), null, key);
    }
    assert.equal(k('Enter', {keyCode: 229}), null, 'the IME still owns this confirmation');
    assert.deepEqual(k('Enter', {isComposing: false}), [0x0d], 'Enter after composition reaches the guest');
});

test('a paste sends line ends as CR, bracketed when the guest asked', () => {
    assert.equal(hex(pasteToBytes('a\nb\r\nc')), E('a\rb\rc'));
    assert.equal(hex(pasteToBytes('x\n', {bracketed: true})), E('\x1b[200~x\r\x1b[201~'));
    assert.equal(hex(textToBytes('Grüße')), '4772c3bcc39f65');
});

test('the input queue hands a paste to the UART one FIFO at a time, only once it is drained', () => {
    let fifo = 0;                                  // bytes the "guest" has not read yet
    const sent = [];
    const q = createReadyGatedInput({
        isReady: () => true,
        send: b => { sent.push(b); fifo++; return true; },
        canAccept: () => fifo === 0
    });
    const paste = Array.from({length: 100}, (_, i) => i);
    assert.equal(q.write(paste), true);
    assert.equal(sent.length, UART_FIFO_DEPTH, 'one FIFO\'s worth, not the whole paste');
    assert.equal(q.flush(), 0, 'nothing more while the guest has not drained');
    let maxFifo = 0;
    while (q.pending()) {
        fifo = 0;                                  // the guest's driver read the FIFO
        q.flush();
        maxFifo = Math.max(maxFifo, fifo);
    }
    assert.deepEqual(sent, paste, 'every byte, in order');
    assert.ok(maxFifo <= UART_FIFO_DEPTH);
    // Keys typed behind a paste wait their turn.
    fifo = 1;
    q.write([0x41]);
    q.write([0x42]);
    assert.equal(q.pending(), 2);
    fifo = 0;
    q.flush();
    assert.deepEqual(sent.slice(-2), [0x41, 0x42]);
});

test('a refused UART byte stays ahead of later input until the guest accepts it', () => {
    let room = 1;
    const sent = [];
    const input = createReadyGatedInput({
        isReady: () => true,
        canAccept: () => true,
        send: byte => {
            if (room === 0) return false;
            room--;
            sent.push(byte);
            return true;
        }
    });
    assert.equal(input.write([0x41, 0x42]), true);
    assert.deepEqual(sent, [0x41]);
    assert.equal(input.pending(), 1);
    assert.equal(input.flush(), 0);
    assert.equal(input.push(0x43), true);
    assert.equal(input.pending(), 2);

    room = 2;
    assert.equal(input.flush(), 2);
    assert.deepEqual(sent, [0x41, 0x42, 0x43]);
    assert.equal(input.pending(), 0);
});

test('an escape sequence typed into an empty FIFO goes over in one piece', () => {
    let fifo = 0;
    const sent = [];
    const q = createReadyGatedInput({isReady: () => true, send: b => { sent.push(b); fifo++; }, canAccept: () => fifo === 0});
    q.write(k('ArrowUp'));
    assert.equal(hex(sent), E('\x1b[A'), 'ESC [ A together — never ESC now and [A a frame later');
});

test('a write that does not fit is refused whole', () => {
    const q = createReadyGatedInput({isReady: () => false, send: () => true, limit: 8});
    assert.equal(q.write([1, 2, 3, 4, 5]), true);
    assert.equal(q.write([6, 7, 8, 9]), false, 'refused, visibly');
    assert.equal(q.pending(), 5, 'and nothing of it was queued');
});

test('output is batched per frame, and a late subscriber gets the replay', () => {
    const out = createTerminalOutput({replayLimit: 8});
    const seen = [];
    const off = out.subscribe(b => seen.push(hex(b)));
    for (const b of Buffer.from('\x1b[2Jab')) out.push(b);
    assert.deepEqual(seen, [], 'nothing until the frame delivers');
    assert.equal(out.deliver(), 6);
    assert.deepEqual(seen, [E('\x1b[2Jab')], 'one chunk per frame, escape sequence intact');
    off();
    for (const b of Buffer.from('cdefghij')) out.push(b);
    out.deliver();
    assert.equal(seen.length, 1, 'unsubscribed');
    const late = [];
    out.subscribe((b, replay) => late.push([Buffer.from(b).toString('latin1'), replay]));
    out.push(0x6b);
    out.deliver();
    assert.deepEqual(late, [['cdefghij', true], ['k', false]], 'bounded replay before live output');
});

test('one burst can exceed the replay limit without truncating live terminal output', () => {
    for (const [limit, expected] of [[4, 'efgh'], [0, '']]) {
        const out = createTerminalOutput({replayLimit: limit});
        const live = [];
        out.subscribe(bytes => live.push(Buffer.from(bytes).toString()));
        for (const byte of Buffer.from('abcdefgh')) out.push(byte);
        assert.equal(out.deliver(), 8);
        assert.deepEqual(live, ['abcdefgh']);
        assert.equal(Buffer.from(out.replayed()).toString(), expected);

        const reopened = [];
        out.subscribe(bytes => reopened.push(Buffer.from(bytes).toString()));
        assert.deepEqual(reopened, limit ? [expected] : []);
    }
});

test('a late terminal subscriber receives the newest bytes across frame boundaries', () => {
    const out = createTerminalOutput({replayLimit: 8});
    const live = [];
    out.subscribe(bytes => live.push(Buffer.from(bytes).toString()));
    for (const frame of ['abcd', 'efgh', 'i', 'jklm']) {
        for (const byte of Buffer.from(frame)) out.push(byte);
        assert.equal(out.deliver(), frame.length);
    }
    assert.deepEqual(live, ['abcd', 'efgh', 'i', 'jklm']);
    assert.equal(Buffer.from(out.replayed()).toString(), 'fghijklm');

    const reopened = [];
    out.subscribe(bytes => reopened.push(Buffer.from(bytes).toString()));
    assert.deepEqual(reopened, ['fghijklm']);
});

test('a subscriber added during delivery receives the current output only through replay', () => {
    const out = createTerminalOutput();
    const seen = [];
    let subscribed = false;
    out.subscribe(() => {
        if (subscribed) return;
        subscribed = true;
        removed();
        out.subscribe(bytes => seen.push(Buffer.from(bytes).toString()));
    });
    const removed = out.subscribe(() => assert.fail('an unsubscribed sink should not get this frame'));
    out.push(0x41);
    out.deliver();
    out.push(0x42);
    out.deliver();

    assert.deepEqual(seen, ['A', 'B']);
});

test('unrecognized key names that match Object properties are ignored', () => {
    for (const key of ['constructor', 'hasOwnProperty', 'toString', '__proto__']) {
        assert.equal(k(key), null);
        assert.equal(k(key, {ctrlKey: true}), null);
    }
});

test('one terminal sink cannot change bytes in other views or in replay', () => {
    const out = createTerminalOutput();
    const seen = [];
    out.subscribe(bytes => bytes.fill(0));
    out.subscribe(bytes => seen.push(...bytes));
    out.push(0x41);
    out.deliver();
    assert.deepEqual(seen, [0x41]);
    assert.deepEqual([...out.replayed()], [0x41]);
});

test('a terminal sink requesting another delivery keeps the next frame in order', () => {
    const out = createTerminalOutput();
    const seen = [];
    out.subscribe(bytes => {
        if (bytes[0] !== 0x41) return;
        out.push(0x42);
        out.deliver();
    });
    out.subscribe(bytes => seen.push(...bytes));
    out.push(0x41);
    assert.equal(out.deliver(), 1);
    assert.equal(out.deliver(), 1);
    assert.deepEqual(seen, [0x41, 0x42]);
});

test('input enqueued by a serial callback follows the byte being sent', () => {
    const sent = [];
    const input = createReadyGatedInput({
        isReady: () => true,
        send: byte => {
            sent.push(byte);
            if (sent.length === 1) input.push(0x42);
        }
    });
    input.push(0x41);
    input.flush();
    assert.deepEqual(sent, [0x41, 0x42]);
    assert.equal(input.pending(), 0);
});

test('direct PC UART text input delivers accented and astral characters as UTF-8', () => {
    const received = [];
    const queue = createPcInputQueue(byte => received.push(byte), () => false);
    assert.equal(queue.enqueue('é🌱'), true);
    while (queue.pending) queue.pump();
    assert.deepEqual(received, [0xc3, 0xa9, 0xf0, 0x9f, 0x8c, 0xb1]);
});

test('the PC UART limits the encoded byte length so a paste cannot overflow or split UTF-8', () => {
    const queue = createPcInputQueue(assert.fail, () => false);
    assert.equal(queue.enqueue('é'.repeat(129)), false);
    assert.equal(queue.pending, 0);
    assert.equal(queue.enqueue('é'.repeat(128)), true);
    assert.equal(queue.pending, 256);
});

test('malformed key bytes do not enter the PC cable or commit an earlier byte from the same write', () => {
    const received = [];
    const queue = createPcInputQueue(byte => received.push(byte), () => false);
    queue.enqueue(0x41);
    for (const invalid of [-1, 256, NaN, 0.5, '2', undefined, 0x11n]) {
        assert.equal(queue.enqueue([0x42, invalid]), false, String(invalid));
    }
    assert.equal(queue.enqueue(Array(2)), false, 'sparse arrays have missing bytes');
    assert.equal(queue.pending, 1);
    queue.pump();
    assert.deepEqual(received, [0x41]);
});

test('a nested PC device tick cannot deliver the byte the outer tick is still handling', () => {
    const received = [];
    const queue = createPcInputQueue(byte => {
        received.push(byte);
        if (received.length === 1) queue.pump();
    }, () => false);
    queue.enqueue([0x41, 0x42]);
    queue.pump();
    assert.deepEqual(received, [0x41]);
    assert.equal(queue.pending, 1);
    queue.pump();
    assert.deepEqual(received, [0x41, 0x42]);
});

test('reset during delivery keeps the first queued byte for the restarted PC cable', () => {
    const received = [];
    const queue = createPcInputQueue(byte => {
        received.push(byte);
        if (byte === 0x41) {
            queue.clear();
            queue.enqueue(0x43);
        }
    }, () => false);
    queue.enqueue([0x41, 0x42]);
    queue.pump();
    assert.equal(queue.pending, 1);
    queue.pump();
    assert.deepEqual(received, [0x41, 0x43]);
});

test('terminal key classification refuses C1 controls and malformed Unicode key values', () => {
    for (const key of ['\u007f', '\u0085', '\u009b', '\ud800']) assert.equal(k(key), null);
});

test('the physical Ctrl-letter fallback applies only to letters from another layout', () => {
    assert.deepEqual(k('ф', {ctrlKey: true, code: 'KeyA'}), [1]);
    for (const key of ['!', '1', 'Dead', 'Process', '😀']) {
        assert.equal(k(key, {ctrlKey: true, code: 'KeyA'}), null, key);
    }
});

test('the UTF-8 fallback uses the same replacement characters as TextEncoder', async t => {
    const source = await (await import('node:fs/promises')).readFile(new URL(
        '../overlay/scratch-gui/src/lib/bw-debug/terminal-keys.js', import.meta.url), 'utf8');
    const input = '\ud800🌱\udc00';
    const expected = [...new TextEncoder().encode(input)];
    t.mock.property(globalThis, 'TextEncoder', undefined);
    const fallback = await import(`data:text/javascript,${encodeURIComponent(source)}`);
    assert.deepEqual(fallback.textToBytes(input), expected);
});

test('terminal input rejects a configuration that would disable its queue bound', () => {
    for (const limit of [-1, 0.5, Infinity, NaN]) {
        assert.throws(() => createReadyGatedInput({isReady: () => false, send: assert.fail, limit}), /input limit/);
    }
});

test('terminal input rejects refill sizes that would stall or bypass FIFO pacing', () => {
    for (const burst of [0, -1, 1.5, Infinity, NaN]) {
        assert.throws(() => createReadyGatedInput({isReady: () => true, send: assert.fail,
            canAccept: () => true, burst}), /input burst/);
    }
});

test('missing or non-array-like terminal input is refused without calling into the guest', () => {
    const q = createReadyGatedInput({isReady: () => true, send: assert.fail});
    for (const payload of [null, undefined, {}, new DataView(new ArrayBuffer(4)), '42']) {
        assert.equal(q.write(payload), false);
    }
    assert.equal(q.pending(), 0);
});

test('terminal input checks an array-like length before reading any indexed properties', () => {
    const q = createReadyGatedInput({isReady: () => true, send: assert.fail, limit: 4});
    for (const length of [-1, NaN, 0.5, '2', 5]) {
        assert.equal(q.write({length, get 0() { assert.fail('invalid length accessed an item'); }}), false);
    }
});

test('a malformed terminal byte refuses the entire packet and leaves earlier input intact', () => {
    let ready = false;
    const sent = [];
    const q = createReadyGatedInput({isReady: () => ready, send: byte => sent.push(byte)});
    q.push(0x41);
    for (const byte of [undefined, -1, 256, NaN, 0.25, '42', 1n]) {
        assert.equal(q.write([0x42, byte]), false);
        assert.equal(q.push(byte), false);
    }
    assert.equal(q.write(Array(2)), false);
    ready = true;
    assert.equal(q.flush(), 1);
    assert.deepEqual(sent, [0x41]);
});

test('a terminal reset inside the receive callback stops the refill and preserves replacement input', () => {
    const sent = [];
    const q = createReadyGatedInput({isReady: () => true, send: byte => {
        sent.push(byte);
        if (byte === 0x41) {
            q.clear();
            q.push(0x43);
        }
    }});
    q.write([0x41, 0x42]);
    assert.deepEqual(sent, [0x41]);
    assert.equal(q.pending(), 1);
    assert.equal(q.flush(), 1);
    assert.deepEqual(sent, [0x41, 0x43]);
});

test('a reset during the UART readiness probe cannot send a byte from the replacement queue', () => {
    const sent = [];
    let reset = true;
    const q = createReadyGatedInput({isReady: () => true, canAccept: () => {
        if (reset) {
            reset = false;
            q.clear();
            q.push(0x43);
        }
        return true;
    }, send: byte => sent.push(byte)});
    q.push(0x41);
    assert.deepEqual(sent, []);
    assert.equal(q.pending(), 1);
    assert.equal(q.flush(), 1);
    assert.deepEqual(sent, [0x43]);
});

test('a packet read across a synchronous terminal reset is rejected whole', () => {
    const q = createReadyGatedInput({isReady: () => false, send: assert.fail});
    assert.equal(q.write({length: 2, 0: 0x41, get 1() { q.clear(); return 0x42; }}), false);
    assert.equal(q.pending(), 0);
});

test('continuous terminal input retains exact order while the consumed prefix is compacted', () => {
    const sent = [];
    let ready = false;
    const q = createReadyGatedInput({isReady: () => ready, canAccept: () => true, burst: 16,
        send: byte => sent.push(byte)});
    const bytes = Uint8Array.from({length: 28000}, (_, i) => (i * 13 + (i >> 7)) & 255);
    q.write(bytes.subarray(0, 8000));
    ready = true;
    for (let i = 8000; i < bytes.length; i += 16) q.write(bytes.subarray(i, i + 16));
    while (q.pending()) q.flush();
    assert.deepEqual(Uint8Array.from(sent), bytes);
});

test('the VT application keypad distinguishes physical digits, operators and keypad Enter', () => {
    const keypad = {applicationKeypad: true};
    for (const [digit, final] of Array.from('pqrstuvwxy').entries()) {
        const code = `Numpad${digit}`;
        assert.equal(hex(k(String(digit), {code}, keypad)), E(`\x1bO${final}`));
        assert.deepEqual(k(String(digit), {code}), [0x30 + digit]);
        assert.deepEqual(k(String(digit), {code: `Digit${digit}`}, keypad), [0x30 + digit]);
    }
    const operators = [
        ['NumpadEnter', 'Enter', 'M'], ['NumpadMultiply', '*', 'j'], ['NumpadAdd', '+', 'k'],
        ['NumpadComma', ',', 'l'], ['NumpadSubtract', '-', 'm'], ['NumpadDecimal', '.', 'n'],
        ['NumpadDivide', '/', 'o'], ['NumpadEqual', '=', 'X']
    ];
    for (const [code, key, final] of operators) {
        assert.equal(hex(k(key, {code}, keypad)), E(`\x1bO${final}`));
    }
    assert.equal(hex(k('ArrowUp', {code: 'Numpad8'}, keypad)), E('\x1bOx'));
    assert.equal(hex(k('ArrowUp', {code: 'ArrowUp'}, keypad)), E('\x1b[A'));
    assert.equal(hex(k('ArrowUp', {code: 'Numpad8', ctrlKey: true}, keypad)), E('\x1b[1;5A'));
    assert.deepEqual(k('Enter', {code: 'Enter'}, keypad), [0x0d]);
});

test('clipboard shortcuts do not consume modified guest C and V keys with Alt', () => {
    assert.equal(k('C', {ctrlKey: true, shiftKey: true}), null);
    assert.deepEqual(k('C', {ctrlKey: true, shiftKey: true, altKey: true}), [0x1b, 0x03]);
    assert.deepEqual(k('V', {ctrlKey: true, shiftKey: true, altKey: true}), [0x1b, 0x16]);
});

test('a live UART frame delivered from a replay callback reaches the new subscriber after replay', () => {
    const output = createTerminalOutput();
    output.push(0x41);
    output.deliver();
    const seen = [];
    output.subscribe((bytes, replay) => {
        seen.push([Buffer.from(bytes).toString(), replay]);
        if (replay) {
            output.push(0x42);
            output.deliver();
            assert.equal(seen.length, 1, 'live output waits for the replay callback');
        }
    });
    assert.deepEqual(seen, [['A', true], ['B', false]]);
});

test('two terminal subscriptions using the same sink can unsubscribe independently', () => {
    const output = createTerminalOutput();
    const received = [];
    const sink = bytes => received.push(...bytes);
    const unsubscribe = output.subscribe(sink);
    const second = output.subscribe(sink);
    output.push(0x41);
    output.deliver();
    unsubscribe();
    output.push(0x42);
    output.deliver();
    second();
    output.push(0x43);
    output.deliver();
    assert.deepEqual(received, [0x41, 0x41, 0x42]);
});

test('a terminal sink fault still allows the other views to receive the frame', () => {
    const output = createTerminalOutput();
    const failure = new Error('terminal view failed');
    const remove = output.subscribe(() => { throw failure; });
    const received = [];
    output.subscribe(bytes => received.push(...bytes));
    output.push(0x41);
    assert.throws(() => output.deliver(), error => error === failure);
    remove();
    output.push(0x42);
    output.deliver();
    assert.deepEqual(received, [0x41, 0x42]);
    assert.deepEqual([...output.replayed()], [0x41, 0x42]);
});
