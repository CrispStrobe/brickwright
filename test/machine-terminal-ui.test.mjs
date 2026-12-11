// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import {browserLocale, makeT} from '../overlay/scratch-gui/src/lib/bw-i18n.js';

const guiRequire = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = guiRequire('react');
const {act, create} = guiRequire('react-test-renderer');
const {transformSync} = guiRequire('@babel/core');
const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/machine-terminal.jsx',
    import.meta.url), 'utf8');
const {code} = transformSync(source
    .replace(/^import .*;$/gm, '')
    .replace('export default function MachineTerminal', 'return function MachineTerminal'), {
    babelrc: false, configFile: false, parserOpts: {allowReturnOutsideFunction: true},
    presets: [guiRequire.resolve('@babel/preset-react')]
});
// Isolate the serial view from the independent header, import and export controls.
const MachineTerminal = new Function('React', 'MachineScreenHeader', 'useMachineExport', 'browserLocale', 'makeT', code)(
    React, () => null, () => ({}), browserLocale, makeT);

function serialSession(title, history) {
    let deliver;
    return {
        title,
        subscriptions: 0,
        unsubscriptions: 0,
        subscribe (listener) {
            this.subscriptions++;
            deliver = listener;
            if (history !== undefined) listener(history);
            return () => { this.unsubscriptions++; };
        },
        emit (text) { deliver(text); }
    };
}

test('Controller clears the old serial transcript when a new machine has no output yet', () => {
    const first = serialSession('DOS console', 'A:\\>');
    const next = serialSession('CP/M console');
    const screen = session => React.createElement(MachineTerminal, {session});
    let view;
    act(() => { view = create(screen(first)); });
    const output = () => view.root.findByProps({'data-testid': 'bw-serial-console'});
    try {
        assert.equal(output().props.children, 'A:\\>');
        act(() => { view.update(screen(next)); });
        assert.equal(first.unsubscriptions, 1);
        assert.equal(output().props['aria-label'], 'CP/M console');
        assert.equal(output().props.children, '');
        act(() => { next.emit('CP/M 2.2'); });
        assert.equal(output().props.children, 'CP/M 2.2');
        act(() => { first.emit('Late DOS output'); });
        assert.equal(output().props.children, 'CP/M 2.2');
        act(() => { view.update(screen(first)); });
        assert.equal(next.unsubscriptions, 1);
        assert.equal(first.subscriptions, 2);
        assert.equal(output().props.children, 'A:\\>');
    } finally { act(() => { view.unmount(); }); }
    assert.equal(first.unsubscriptions, 2);
});

test('Escape in a Controller command input interrupts an active command', () => {
    const session = serialSession('PDP-11 UNIX V7', '# ');
    session.send = () => true;
    let interrupted = 0;
    session.interrupt = () => ++interrupted === 1;
    let view;
    act(() => {view = create(React.createElement(MachineTerminal, {session}));});
    let prevented = 0;
    let stopped = 0;
    const key = name => view.root.findByProps({'data-testid': 'bw-serial-input'}).props.onKeyDown({
        key: name, preventDefault() { prevented++; }, stopPropagation() { stopped++; }
    });
    try {
        key('Enter');
        key('Escape');
        key('Escape');
        assert.equal(interrupted, 2);
        assert.equal(prevented, 1);
        assert.equal(stopped, 1);
    } finally { act(() => {view.unmount();}); }
});
