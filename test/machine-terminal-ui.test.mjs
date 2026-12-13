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
    React, ({onReset}) => React.createElement('button', {onClick: onReset, 'data-testid': 'terminal-reset'}),
    () => ({}), browserLocale, makeT);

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

test('live serial output follows the bottom while preserving manual scrollback', () => {
    const first = serialSession('Debug console', 'first');
    const next = serialSession('New console', 'new transcript');
    const box = {scrollTop: 0, scrollHeight: 200, clientHeight: 80};
    const screen = session => React.createElement(MachineTerminal, {session});
    let view;
    act(() => {
        view = create(screen(first), {createNodeMock: element =>
            element.props['data-testid'] === 'bw-serial-console' ? box : null});
    });
    const output = () => view.root.findByProps({'data-testid': 'bw-serial-console'});
    try {
        assert.equal(box.scrollTop, 200);
        box.scrollTop = 40;
        output().props.onScroll({currentTarget: box});
        box.scrollHeight = 250;
        act(() => first.emit('first\nsecond'));
        assert.equal(box.scrollTop, 40);
        box.scrollTop = 170;
        output().props.onScroll({currentTarget: box});
        box.scrollHeight = 300;
        act(() => first.emit('first\nsecond\nthird'));
        assert.equal(box.scrollTop, 300);
        box.scrollTop = 10;
        output().props.onScroll({currentTarget: box});
        act(() => view.update(screen(next)));
        assert.equal(box.scrollTop, 300);
    } finally { act(() => view.unmount()); }
});

test('a refused serial line stays editable with an explanation and clears on retry or reset', () => {
    const first = serialSession('BASIC console');
    const sent = [];
    let accepting = false;
    let resets = 0;
    first.send = line => { sent.push(line); return accepting; };
    first.reset = () => { resets++; };
    let view;
    act(() => { view = create(React.createElement(MachineTerminal, {session: first})); });
    const input = () => view.root.findByProps({'data-testid': 'bw-serial-input'});
    const form = () => view.root.findByType('form');
    const submit = () => act(() => form().props.onSubmit({preventDefault () {}}));
    const status = () => view.root.findAllByProps({role: 'status'});
    try {
        act(() => input().props.onChange({target: {value: 'LIST'}}));
        submit();
        assert.equal(input().props.value, 'LIST');
        assert.equal(status().length, 1);
        accepting = true;
        submit();
        assert.equal(input().props.value, '');
        assert.equal(status().length, 0);
        accepting = false;
        act(() => input().props.onChange({target: {value: 'RUN'}}));
        submit();
        act(() => view.root.findByProps({'data-testid': 'terminal-reset'}).props.onClick());
        assert.equal(resets, 1);
        assert.equal(input().props.value, '');
        assert.equal(status().length, 0);
        assert.deepEqual(sent, ['LIST', 'LIST', 'RUN']);
    } finally { act(() => view.unmount()); }
});

test('IME composition keeps Enter and Escape local until the serial line is committed', () => {
    const session = serialSession('Serial input');
    const sent = [];
    session.send = line => { sent.push(line); return true; };
    session.interrupt = assert.fail;
    let view;
    act(() => { view = create(React.createElement(MachineTerminal, {session})); });
    const input = () => view.root.findByProps({'data-testid': 'bw-serial-input'});
    const submit = () => act(() => view.root.findByType('form').props.onSubmit({preventDefault () {}}));
    try {
        act(() => input().props.onCompositionStart());
        input().props.onKeyDown({key: 'Escape'});
        submit();
        assert.deepEqual(sent, []);
        act(() => {
            input().props.onCompositionEnd();
            input().props.onChange({target: {value: '日本語'}});
        });
        input().props.onKeyDown({key: 'Escape', nativeEvent: {isComposing: true}});
        submit();
        assert.deepEqual(sent, ['日本語']);
    } finally { act(() => view.unmount()); }
});
