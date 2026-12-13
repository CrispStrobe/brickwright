// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import {keyToBytes, textToBytes} from '../overlay/scratch-gui/src/lib/bw-debug/terminal-keys.js';
import {createTerminalOutput} from '../overlay/scratch-gui/src/lib/bw-debug/terminal-output.js';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/linux-terminal.jsx',
    import.meta.url), 'utf8');
const classBody = source.slice(source.indexOf('class LinuxTerminal extends'), source.indexOf('    render () {'));
class Component {
    constructor(props) { this.props = props; }
    setState(change) {
        const next = typeof change === 'function' ? change(this.state) : change;
        this.state = {...this.state, ...next};
    }
}
const LinuxTerminal = new Function('React', 'keyToBytes', 'textToBytes', 'openTerminalLink',
    `${classBody}} return LinuxTerminal;`)({Component, createRef: () => ({})}, keyToBytes, textToBytes, () => {});

function fixture(send) {
    let sink;
    let stopped = 0;
    let face;
    const painted = [];
    class Terminal {
        constructor(options) { face = this; this.options = options; }
        modes = {};
        attachCustomKeyEventHandler (handler) { this.keyEvent = handler; }
        onData (input) { this.input = input; }
        onBinary (input) { this.binary = input; }
        open () {}
        write (bytes) { painted.push([...bytes]); }
        dispose () { this.disposed = true; }
        focus () { this.focused = true; }
    }
    const terminal = new LinuxTerminal({terminal: {
        send,
        subscribe (callback) { sink = callback; return () => { stopped++; }; }
    }});
    terminal.host.current = {};
    terminal.open(Terminal);
    return {terminal, get face() { return face; }, painted,
        receive: bytes => sink(bytes), get stopped() { return stopped; }};
}

test('the terminal reports refused input and clears the message when input is accepted', () => {
    const sends = [];
    const view = fixture(bytes => {
        sends.push(bytes);
        return sends.length > 1;
    });
    try {
        view.face.input('command');
        assert.equal(view.terminal.state.inputBlocked, true);
        view.receive(Uint8Array.of(0x41));
        assert.deepEqual(view.painted, [[0x41]]);
        view.face.input('retry');
        assert.equal(view.terminal.state.inputBlocked, false);
        assert.deepEqual(sends, [textToBytes('command'), textToBytes('retry')]);
    } finally { view.terminal.componentWillUnmount(); }
});

test('queued callbacks from a closed terminal cannot send input or paint output', () => {
    const view = fixture(() => assert.fail('closed terminal sent bytes'));
    view.terminal.componentWillUnmount();
    assert.equal(view.stopped, 1);
    view.face.input('stale');
    view.face.binary('a');
    view.receive(Uint8Array.of(0x41));
    assert.deepEqual(view.painted, []);
});

test('real xterm redraws historical queries and responds only to the live query', async () => {
    const {Terminal} = createRequire(import.meta.url)('@xterm/xterm');
    class HeadlessTerminal extends Terminal {
        open () {} // The parser and its replies do not require a painted DOM.
    }
    const output = createTerminalOutput();
    const publish = text => {
        for (const byte of Buffer.from(text)) output.push(byte);
        output.deliver();
    };
    publish('\x1b[4;7H\x1b[6n\x1b[6');
    const sent = [];
    const view = new LinuxTerminal({terminal: {
        subscribe: output.subscribe,
        send: bytes => { sent.push(Buffer.from(bytes).toString()); }
    }});
    view.host.current = {};
    view.open(HeadlessTerminal);
    try {
        assert.equal(view.state.phase, 'loading');
        // Completes a second query that straddles replay and live output.
        publish('n');
        await new Promise(done => view.term.write('', done));
        assert.equal(view.state.phase, 'ready');
        assert.equal(view.term.buffer.active.cursorX, 6);
        assert.equal(view.term.buffer.active.cursorY, 3);
        assert.deepEqual(sent, ['\x1b[4;7R']);
    } finally { view.componentWillUnmount(); }
});

test('a replacement raw terminal with the same id gets its own view, focus and input', () => {
    const first = fixture(() => false);
    const before = first.terminal.props;
    const previousFace = first.face;
    const focused = {};
    first.terminal.host.current = {ownerDocument: {activeElement: focused}, contains: node => node === focused};
    const sent = [];
    let receive;
    const next = {terminal: {id: before.terminal.id, cols: 40, kind: 'xv6',
        send: bytes => sent.push(bytes),
        subscribe(listener) { receive = listener; return () => {}; }}};
    try {
        previousFace.input('blocked');
        assert.equal(first.terminal.state.inputBlocked, true);
        assert.equal(first.terminal.shouldComponentUpdate(next, first.terminal.state), true);
        first.terminal.props = next;
        first.terminal.componentDidUpdate(before);
        assert.equal(first.stopped, 1);
        assert.equal(previousFace.disposed, true);
        assert.equal(first.face.focused, true);
        assert.equal(first.face.options.cols, 40);
        assert.equal(first.terminal.state.inputBlocked, false);
        previousFace.input('stale');
        first.receive(Uint8Array.of(0x58));
        receive(Uint8Array.of(0x41));
        first.face.input('new');
        assert.deepEqual(sent, [textToBytes('new')]);
        assert.deepEqual(first.painted, [[0x41]]);
    } finally { first.terminal.componentWillUnmount(); }
});

test('a failed replacement terminal can recover on the next attachment', () => {
    const view = fixture(assert.fail);
    const attach = terminal => {
        const previous = view.terminal.props;
        view.terminal.props = {terminal};
        view.terminal.componentDidUpdate(previous);
    };
    try {
        attach({send: assert.fail, subscribe() { throw new Error('output disconnected'); }});
        assert.equal(view.terminal.state.phase, 'error');
        assert.equal(view.terminal.state.error, 'output disconnected');
        assert.equal(view.face.disposed, true);
        attach({send: assert.fail, subscribe() { return () => {}; }});
        assert.equal(view.terminal.state.phase, 'ready');
        assert.equal(view.terminal.state.error, null);
    } finally { view.terminal.componentWillUnmount(); }
});

test('multi-chunk replay suppresses generated replies until all historical output is parsed', () => {
    const sent = [];
    const view = new LinuxTerminal({terminal: {
        send: bytes => sent.push(bytes),
        subscribe(sink) {
            sink(Uint8Array.of(0x41), true);
            sink(Uint8Array.of(0x42), true);
            return () => {};
        }
    }});
    const drains = [];
    class Terminal {
        modes = {};
        attachCustomKeyEventHandler () {}
        onData (input) { this.input = input; }
        onBinary () {}
        open () {}
        write (bytes, done) { drains.push(done); }
        dispose () {}
    }
    view.host.current = {};
    view.open(Terminal);
    try {
        view.term.input('first history reply');
        drains.shift()();
        view.term.input('second history reply');
        assert.equal(view.state.phase, 'loading');
        drains.shift()();
        view.term.input('live reply');
        assert.deepEqual(sent, [textToBytes('live reply')]);
        assert.equal(view.state.phase, 'ready');
    } finally { view.componentWillUnmount(); }
});

test('the real xterm guest can enter and leave application keypad mode', async () => {
    const {Terminal} = createRequire(import.meta.url)('@xterm/xterm');
    class HeadlessTerminal extends Terminal {
        open () {}
        attachCustomKeyEventHandler (handler) { this.keyEvent = handler; }
    }
    const sent = [];
    const view = new LinuxTerminal({terminal: {
        subscribe: () => () => {},
        send: bytes => sent.push(Buffer.from(bytes).toString())
    }});
    view.host.current = {};
    view.open(HeadlessTerminal);
    const enter = code => view.term.keyEvent({key: 'Enter', code, type: 'keydown', preventDefault () {}, stopPropagation () {}});
    try {
        await new Promise(done => view.term.write('\x1b=', done));
        enter('NumpadEnter');
        enter('Enter');
        await new Promise(done => view.term.write('\x1b>', done));
        enter('NumpadEnter');
        assert.deepEqual(sent, ['\x1bOM', '\r', '\r']);
    } finally { view.componentWillUnmount(); }
});

test('hiding the terminal does not shrink the active font or reuse a stale resize callback', t => {
    const callbacks = [];
    let disconnects = 0;
    const Observer = class {
        constructor (callback) { callbacks.push(callback); }
        observe () {}
        disconnect () { disconnects++; }
    };
    if ('ResizeObserver' in globalThis) t.mock.property(globalThis, 'ResizeObserver', Observer);
    else {
        globalThis.ResizeObserver = Observer;
        t.after(() => { delete globalThis.ResizeObserver; });
    }
    const view = fixture(assert.fail);
    view.terminal.host.current = {parentElement: {parentElement: {}}};
    view.terminal.replaceTerminal(view.terminal.Terminal);
    const first = view.face;
    first.cols = 80;
    first.rows = 24;
    const resize = (cb, width, height) => cb([{contentRect: {width, height}}]);
    try {
        resize(callbacks[0], 1400, 900);
        assert.equal(first.options.fontSize, 24);
        resize(callbacks[0], 0, 0);
        callbacks[0]([]);
        assert.equal(first.options.fontSize, 24);
        view.terminal.replaceTerminal(view.terminal.Terminal);
        resize(callbacks[0], 750, 450);
        assert.equal(view.face.options.fontSize, 12);
        assert.equal(disconnects, 1);
    } finally { view.terminal.componentWillUnmount(); }
    assert.equal(disconnects, 2);
});

test('a guest replacement during serial send clears the refusal from the departing guest', () => {
    const next = {terminal: {send: () => true, subscribe: () => () => {}}};
    const view = fixture(() => {
        const previous = view.terminal.props;
        view.terminal.props = next;
        view.terminal.componentDidUpdate(previous);
        return false;
    });
    try {
        view.face.input('command');
        assert.equal(view.terminal.state.phase, 'ready');
        assert.equal(view.terminal.state.inputBlocked, false);
    } finally { view.terminal.componentWillUnmount(); }
});
