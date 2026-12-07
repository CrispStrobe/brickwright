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
        constructor() { face = this; }
        modes = {};
        attachCustomKeyEventHandler () {}
        onData (input) { this.input = input; }
        onBinary (input) { this.binary = input; }
        open () {}
        write (bytes) { painted.push([...bytes]); }
        dispose () {}
    }
    const terminal = new LinuxTerminal({terminal: {
        send,
        subscribe (callback) { sink = callback; return () => { stopped++; }; }
    }});
    terminal.host.current = {};
    terminal.open(Terminal);
    return {terminal, face, painted, receive: bytes => sink(bytes), get stopped() { return stopped; }};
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
