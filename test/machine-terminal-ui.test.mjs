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
function loadComponent(name, imports, extension = "jsx") {
    const source = readFileSync(new URL(`../overlay/scratch-gui/src/components/tw-pseudocode/${name}.${extension}`, import.meta.url),
        'utf8');
    const {code} = transformSync(source.replace(/^import .*;$/gm, '').replace('export default function', 'return function'), {
        babelrc: false, configFile: false, parserOpts: {allowReturnOutsideFunction: true},
        presets: [guiRequire.resolve('@babel/preset-react')]
    });
    return new Function(...Object.keys(imports), code)(...Object.values(imports));
}
const MachineMomentaryButton = loadComponent('machine-momentary-button', {React});
const MachineTerminal = loadComponent('machine-terminal', {
    React, MachineMomentaryButton, browserLocale, makeT,
    MachineScreenHeader: ({onReset, onImportFile}) => React.createElement(React.Fragment, null,
        React.createElement('button', {onClick: onReset, 'data-testid': 'terminal-reset'}),
        onImportFile && React.createElement('button', {onClick: onImportFile, 'data-testid': 'terminal-import'})),
    useMachineExport: loadComponent('use-machine-export', {React}, 'js')
});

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

test('a throwing serial transport leaves the command editable and can be retried', t => {
    const session = serialSession('BASIC');
    let ready = false;
    session.send = line => {
        if (!ready) throw new Error('serial disconnected');
        assert.equal(line, 'LIST');
        return true;
    };
    let view;
    act(() => { view = create(React.createElement(MachineTerminal, {session})); });
    t.after(() => act(() => view.unmount()));
    const input = () => view.root.findByProps({'data-testid': 'bw-serial-input'});
    const submit = () => act(() => view.root.findByType('form').props.onSubmit({preventDefault () {}}));
    act(() => input().props.onChange({target: {value: 'LIST'}}));
    submit();
    assert.equal(input().props.value, 'LIST');
    assert.match(view.root.findByProps({role: 'status'}).props.children, /could not send/);
    ready = true;
    submit();
    assert.equal(input().props.value, '');
    assert.equal(view.root.findAllByProps({role: 'status'}).length, 0);
});

test('a failed guest interrupt is contained and a subsequent Escape can retry it', t => {
    const session = serialSession('Monitor');
    session.send = () => true;
    let attempts = 0;
    session.interrupt = () => {
        if (++attempts === 1) throw new Error('device changed');
        return true;
    };
    let view;
    act(() => { view = create(React.createElement(MachineTerminal, {session})); });
    t.after(() => act(() => view.unmount()));
    let stopped = 0;
    const escape = () => act(() => view.root.findByProps({'data-testid': 'bw-serial-input'}).props.onKeyDown({
        key: 'Escape', preventDefault () {}, stopPropagation () { stopped++; }
    }));
    escape();
    assert.match(view.root.findByProps({role: 'status'}).props.children, /could not interrupt/);
    escape();
    assert.equal(stopped, 2);
    assert.equal(view.root.findAllByProps({role: 'status'}).length, 0);
});

test('serial controls have distinct accessible labels on sessions without custom labels', t => {
    const session = serialSession('micro:bit');
    session.send = () => true;
    let view;
    act(() => { view = create(React.createElement(MachineTerminal, {session, locale: 'de'})); });
    t.after(() => act(() => view.unmount()));
    assert.equal(view.root.findByProps({'data-testid': 'bw-serial-input'}).props['aria-label'], 'Serielle Eingabe');
    assert.equal(view.root.findByProps({'data-testid': 'bw-serial-send'}).props['aria-label'], 'Senden');
});

function mountBasicPicker (t, first) {
    const nodes = [];
    let opened = 0;
    const render = session => React.createElement(MachineTerminal, {session});
    let view;
    act(() => { view = create(render(first), {createNodeMock: element => {
        if (element.props.type !== 'file') return null;
        const input = {click () { opened++; }};
        nodes.push(input);
        return input;
    }}); });
    t.after(() => act(() => view.unmount()));
    const choose = (name, node = nodes.at(-1), handler = view.root.findByProps({type: 'file'}).props.onChange) => {
        node.files = name ? [{name}] : null;
        node.value = name || '';
        act(() => { handler({target: node, currentTarget: node}); });
        assert.equal(node.value, '');
    };
    return {view, nodes, choose, opened: () => opened,
        open: () => act(() => { view.root.findByProps({'data-testid': 'terminal-import'}).props.onClick(); }),
        reset: () => act(() => { view.root.findByProps({'data-testid': 'terminal-reset'}).props.onClick(); }),
        select: session => act(() => view.update(render(session)))};
}

test('a BASIC file result stays with its original selection when the new machine opens a picker', t => {
    const loaded = [];
    const machines = ['C64', 'CPC'].map(name => ({
        ...serialSession(name), importFileLabel: 'Import BASIC', importFile: async file => loaded.push([name, file.name])
    }));
    const app = mountBasicPicker(t, machines[0]);
    app.open();
    const oldInput = app.nodes.at(-1);
    app.select(machines[1]);
    app.open();
    app.choose('old.bas', oldInput);
    assert.deepEqual(loaded, []);
    app.choose('new.bas');
    assert.deepEqual(loaded, [['CPC', 'new.bas']]);
    assert.equal(app.opened(), 2);
});

test('reset retires an open BASIC file chooser even when the same machine opens it again', async t => {
    const loaded = [];
    const machine = {...serialSession('CPC'), importFile: file => loaded.push(file.name), reset () {}};
    const app = mountBasicPicker(t, machine);
    app.open();
    const oldInput = app.nodes.at(-1);
    app.reset();
    await act(async () => {});
    app.open();
    app.choose('old.bas', oldInput);
    app.choose('new.bas');
    assert.deepEqual(loaded, ['new.bas']);
});

test('reset aborts a pending BASIC import and ignores its late failure', async t => {
    const importWork = Promise.withResolvers();
    let signal;
    let resets = 0;
    const machine = {...serialSession('CPC'), importFile (_file, requestSignal) {
        signal = requestSignal;
        return importWork.promise;
    }, reset () { resets++; }};
    const app = mountBasicPicker(t, machine);
    app.open();
    app.choose('pending.bas');
    app.reset();
    assert.equal(resets, 1);
    assert.equal(signal.aborted, true);
    await act(async () => { importWork.reject(new Error('old import')); });
    assert.equal(app.view.root.findAllByProps({role: 'alert'}).length, 0);
});

test('a failed machine reset reports the error in the Controller', async t => {
    const machine = {...serialSession('CPC'), reset () { throw new Error('Reset failed'); }};
    const app = mountBasicPicker(t, machine);
    await act(async () => { app.view.root.findByProps({'data-testid': 'terminal-reset'}).props.onClick(); });
    assert.equal(app.view.root.findByProps({role: 'alert'}).props.children, 'Reset failed');
});

function gpioSource(kind, initial) {
    let notify;
    return {
        kind,
        presses: [],
        subscribe (callback) {
            notify = callback;
            if (initial) callback(initial);
            return () => {};
        },
        update (pins) { notify(pins); },
        setPressed (pressed) { this.presses.push(pressed); }
    };
}

function mountGpio(t, gpio) {
    const host = new EventTarget();
    const document = Object.assign(new EventTarget(), {defaultView: host, hidden: false});
    const render = source => React.createElement(MachineTerminal, {
        session: {...serialSession(source.kind), gpio: source}
    });
    let view;
    act(() => { view = create(render(gpio), {createNodeMock: () => ({ownerDocument: document})}); });
    t.after(() => act(() => view.unmount()));
    const button = () => view.root.findAllByType('button').find(node => typeof node.props.onPointerDown === 'function').props;
    return {view, button, host, document, select: source => act(() => view.update(render(source)))};
}

const pybadgeState = {d5: null, d13: false, canPress: true, pressed: false};
const pointer = (pointerId, capture) => ({
    button: 0, pointerId, isPrimary: true, currentTarget: {setPointerCapture: capture}
});
const key = (name, flags) => ({key: name, preventDefault () {}, ...flags});
const pointerEvent = (type, pointerId) => Object.assign(new Event(type), {pointerId});

test('replacing same-kind GPIO sources hides stale readings and ignores delayed notifications', t => {
    for (const [kind, firstPins, nextPins, pin] of [
        ['microbit', {p0: true}, {p0: null}, 'p0'],
        ['pybadge', pybadgeState, {...pybadgeState, d13: true}, 'd13']
    ]) {
        const first = gpioSource(kind, firstPins);
        const next = gpioSource(kind);
        const {view, select} = mountGpio(t, first);
        const outputs = () => view.root.findAllByProps({'data-testid': `bw-${kind}-${pin}-output`});
        assert.equal(outputs().length, 1);
        select(next);
        assert.equal(outputs().length, 0);
        act(() => first.update(firstPins));
        assert.equal(outputs().length, 0);
        act(() => next.update(nextPins));
        assert.equal(outputs().length, 1);
        const text = outputs()[0].props.children;
        act(() => first.update(firstPins));
        assert.deepEqual(outputs()[0].props.children, text);
    }
});

test('PyBadge D5 releases outside the button when pointer capture is missing or rejected', t => {
    const gpio = gpioSource('pybadge', pybadgeState);
    const {button, host} = mountGpio(t, gpio);
    act(() => {
        button().onPointerDown(pointer(4));
        host.dispatchEvent(pointerEvent('pointerup', 4));
        button().onPointerDown(pointer(5, () => { throw new Error('capture rejected'); }));
        host.dispatchEvent(pointerEvent('pointercancel', 5));
    });
    assert.deepEqual(gpio.presses, [true, false, true, false]);
});

test('PyBadge D5 tracks keyboard and pointer holds independently and suppresses repeat', t => {
    const gpio = gpioSource('pybadge', pybadgeState);
    const {button, host} = mountGpio(t, gpio);
    act(() => {
        button().onKeyDown(key(' '));
        button().onKeyDown(key(' ', {repeat: true}));
        button().onKeyDown(key('Enter'));
        button().onPointerDown(pointer(4, () => {}));
        button().onKeyUp(key('Enter'));
        host.dispatchEvent(pointerEvent('pointerup', 5));
        button().onLostPointerCapture(pointer(5));
        button().onBlur();
    });
    assert.deepEqual(gpio.presses, [true]);
    act(() => { host.dispatchEvent(pointerEvent('pointerup', 4)); });
    assert.deepEqual(gpio.presses, [true, false]);
});

test('IME composition, shortcuts and disabled controls cannot pull D5 low', t => {
    const gpio = gpioSource('pybadge', pybadgeState);
    const {button} = mountGpio(t, gpio);
    act(() => {
        button().onKeyDown(key('Enter', {nativeEvent: {isComposing: true}}));
        button().onKeyDown(key(' ', {ctrlKey: true}));
        button().onPointerDown({...pointer(4, () => {}), defaultPrevented: true});
    });
    act(() => gpio.update({...pybadgeState, canPress: false}));
    act(() => {
        button().onKeyDown(key(' '));
        button().onPointerDown(pointer(4, () => {}));
    });
    assert.deepEqual(gpio.presses, []);
});

test('PyBadge D5 releases on page hide, visibility loss, disable, and GPIO replacement', t => {
    const first = gpioSource('pybadge', pybadgeState);
    const second = gpioSource('pybadge', pybadgeState);
    const {button, host, document, select} = mountGpio(t, first);
    const press = () => act(() => button().onKeyDown(key(' ')));
    press();
    act(() => { host.dispatchEvent(new Event('pagehide')); });
    press();
    act(() => {
        document.hidden = true;
        document.dispatchEvent(new Event('visibilitychange'));
    });
    press();
    assert.deepEqual(first.presses, [true, false, true, false]);
    document.hidden = false;
    press();
    act(() => first.update({...pybadgeState, canPress: false}));
    assert.deepEqual(first.presses, [true, false, true, false, true, false]);
    act(() => first.update(pybadgeState));
    press();
    select(second);
    assert.deepEqual(first.presses, [true, false, true, false, true, false, true, false]);
    assert.deepEqual(second.presses, []);
    press();
    act(() => button().onKeyUp(key(' ')));
    assert.deepEqual(second.presses, [true, false]);
});

test('retired serial form, reset and Escape handlers cannot reach an old guest', () => {
    const sent = [];
    const first = serialSession('Old guest');
    first.send = first.interrupt = first.reset = () => { sent.push('old'); return true; };
    const second = serialSession('Current guest');
    second.send = line => { sent.push(line); return true; };
    const screen = session => React.createElement(MachineTerminal, {session});
    let view;
    act(() => { view = create(screen(first)); });
    const input = () => view.root.findByProps({'data-testid': 'bw-serial-input'});
    const form = () => view.root.findByType('form');
    try {
        act(() => input().props.onChange({target: {value: 'old line'}}));
        const oldSubmit = form().props.onSubmit;
        const oldInterrupt = input().props.onKeyDown;
        const oldReset = view.root.findByProps({'data-testid': 'terminal-reset'}).props.onClick;
        act(() => view.update(screen(second)));
        act(() => {
            oldSubmit({preventDefault () {}});
            oldInterrupt({key: 'Escape', preventDefault () {}, stopPropagation () {}});
            oldReset();
        });
        assert.deepEqual(sent, []);
        act(() => input().props.onChange({target: {value: 'new line'}}));
        act(() => form().props.onSubmit({preventDefault () {}, nativeEvent: {isComposing: true}}));
        assert.deepEqual(sent, []);
        act(() => form().props.onSubmit({preventDefault () {}}));
        assert.deepEqual(sent, ['new line']);
    } finally { act(() => view.unmount()); }
});
