// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import {makeT} from '../overlay/scratch-gui/src/lib/bw-i18n.js';
import {connectFirmwareVdu, createFirmwareVdu} from '../overlay/scratch-gui/src/lib/bw-debug/firmware-vdu.js';

const gui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = gui('react');
const {act, create} = gui('react-test-renderer');
const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/firmware-vdu-display.jsx',
    import.meta.url), 'utf8');
const {code} = gui('@babel/core').transformSync(source.replace(/^import .*;$/gm, '')
    .replace(/^const VduTerminal = React.lazy\(.*$/m, '')
    .replace('export default function FirmwareVduDisplay', 'return function FirmwareVduDisplay'), {
    babelrc: false, configFile: false, parserOpts: {allowReturnOutsideFunction: true},
    presets: [gui.resolve('@babel/preset-react')]
});
const Preview = ({output}) => React.createElement('pre', {output});
const FirmwareVduDisplay = new Function('React', 'makeT', 'connectFirmwareVdu', 'VduTerminal', code)(
    React, makeT, connectFirmwareVdu, Preview);

function clock () {
    let next = 0;
    const callbacks = new Map();
    return {
        schedule (callback) { callbacks.set(++next, callback); return next; },
        cancel (id) { callbacks.delete(id); },
        get pending () { return [...callbacks.values()]; },
        flush () {
            const queued = [...callbacks.values()];
            callbacks.clear();
            for (const callback of queued) callback();
        }
    };
}

function mountViewer (t, firmware, {isolated = true} = {}) {
    const frames = clock();
    const timers = clock();
    const channels = [];
    const makePort = () => ({closed: false, postMessage () {}, close () { this.closed = true; }});
    const replacements = {
        requestAnimationFrame: frames.schedule, cancelAnimationFrame: frames.cancel,
        setTimeout: timers.schedule, clearTimeout: timers.cancel, crossOriginIsolated: isolated,
        window: {location: {origin: 'https://brickwright.test'}}, document: {baseURI: 'https://brickwright.test/'},
        MessageChannel: class {
            constructor () {
                this.port1 = makePort();
                this.port2 = makePort();
                channels.push(this);
            }
        }
    };
    const previous = Object.fromEntries(Object.keys(replacements).map(name => [name,
        Object.getOwnPropertyDescriptor(globalThis, name)]));
    for (const [name, value] of Object.entries(replacements)) {
        Object.defineProperty(globalThis, name, {configurable: true, value});
    }
    const render = source => React.createElement(FirmwareVduDisplay, {source, locale: 'en'});
    let view;
    t.after(() => {
        try {
            if (view) act(() => view.unmount());
        } finally {
            for (const [name, descriptor] of Object.entries(previous)) {
                if (descriptor) Object.defineProperty(globalThis, name, descriptor);
                else delete globalThis[name];
            }
        }
    });
    act(() => { view = create(render(firmware)); });
    const load = (target = {}) => act(() => view.root.findByType('iframe').props.onLoad({
        currentTarget: {
            contentDocument: {documentElement: {hasAttribute: attribute => attribute === 'data-bw-firmware-vdu'}},
            contentWindow: {postMessage () {}},
            ...target
        }
    }));
    return {
        view, frames, timers, channels, load,
        switchTo: next => act(() => view.update(render(next))),
        close () { act(() => view.unmount()); view = null; },
        getLoad: () => view.root.findByType('iframe').props.onLoad,
        toggle: () => act(() => view.root.findByType('button').props.onClick()),
        ready: () => act(() => channels.at(-1).port1.onmessage({data: {type: 'status', value: 'ready'}})),
        screen: () => view.root.findByType('section').props['aria-label'],
        statuses: () => view.root.findAllByProps({role: 'status'}).map(node => node.props.children),
        preview: () => view.root.findByType('pre').props.output
    };
}

test('replacing a firmware source at the same epoch reloads the iframe', t => {
    const first = createFirmwareVdu();
    const next = createFirmwareVdu();
    const widget = mountViewer(t, first);
    widget.load();
    widget.ready();
    const originalFrame = widget.view.root.findByType('iframe');
    widget.switchTo(next);
    assert.notEqual(widget.view.root.findByType('iframe'), originalFrame);
    assert.equal(widget.channels[0].port1.closed, true);
    widget.load();
    widget.ready();
    assert.deepEqual(widget.statuses(), []);
});

test('a late iframe load after the widget closes cannot allocate a detached bridge', t => {
    const widget = mountViewer(t, createFirmwareVdu());
    const lateLoad = widget.getLoad();
    widget.close();
    lateLoad({currentTarget: {
        contentDocument: {documentElement: {hasAttribute: () => true}},
        contentWindow: {postMessage () {}}
    }});
    assert.equal(widget.channels.length, 0);
});

test('an iframe reload after ready restarts the SDL startup timeout', t => {
    const widget = mountViewer(t, createFirmwareVdu());
    widget.load();
    widget.ready();
    assert.equal(widget.timers.pending.length, 0);
    widget.load();
    assert.equal(widget.channels[0].port1.closed, true);
    assert.match(widget.statuses()[0], /Preparing SDL/);
    assert.equal(widget.timers.pending.length, 1);
    act(() => widget.timers.flush());
    assert.match(widget.screen(), /canvas preview/);
});

test('a queued timeout from the previous run cannot return the new run to the canvas', t => {
    const firmware = createFirmwareVdu();
    const widget = mountViewer(t, firmware);
    const [timeout] = widget.timers.pending;
    act(() => firmware.reset());
    widget.load();
    widget.ready();
    act(timeout);
    assert.match(widget.screen(), /SDL in app/);
    assert.deepEqual(widget.statuses(), []);
});

test('the initial blank iframe does not interrupt SDL navigation', t => {
    const widget = mountViewer(t, createFirmwareVdu());
    widget.load({contentDocument: {URL: 'about:blank', documentElement: {hasAttribute: () => false}}});
    assert.match(widget.screen(), /SDL in app/);
    assert.match(widget.statuses()[0], /Preparing SDL/);
    assert.equal(widget.channels.length, 0);
    widget.load();
    widget.ready();
    assert.deepEqual(widget.statuses(), []);
});

test('a failed iframe handoff closes both ports and replays the captured bytes in the preview', t => {
    const firmware = createFirmwareVdu();
    [22, 1, 255].forEach(byte => firmware.append(byte));
    const widget = mountViewer(t, firmware);
    widget.load({contentWindow: {postMessage () { throw new Error('transfer rejected'); }}});
    assert.equal(widget.channels[0].port1.closed, true);
    assert.equal(widget.channels[0].port2.closed, true);
    act(() => widget.frames.flush());
    assert.deepEqual([...widget.preview()].map(byte => byte.charCodeAt(0)), [22, 1, 255]);
    assert.match(widget.statuses()[0], /unavailable/);
});

test('a transient SDL failure retries on the next run and manual canvas mode persists', t => {
    const firmware = createFirmwareVdu();
    const widget = mountViewer(t, firmware);
    widget.load({contentDocument: null});
    assert.match(widget.screen(), /canvas preview/);
    assert.equal(widget.channels.length, 0);
    act(() => firmware.reset());
    assert.match(widget.screen(), /SDL in app/);
    widget.toggle();
    assert.match(widget.screen(), /canvas preview/);
    act(() => firmware.reset());
    assert.match(widget.screen(), /canvas preview/);
    widget.toggle();
    assert.match(widget.screen(), /SDL in app/);
});

test('a queued canvas read from an older run is discarded after reset', t => {
    const firmware = createFirmwareVdu(1);
    firmware.append(65);
    firmware.append(90);
    const widget = mountViewer(t, firmware, {isolated: false});
    const [oldRead] = widget.frames.pending;
    act(() => widget.frames.flush());
    assert.equal(widget.preview(), 'A');
    assert.match(widget.statuses()[0], /capture limit/);
    act(() => {
        firmware.reset();
        firmware.append(66);
        oldRead();
    });
    assert.equal(widget.preview(), '');
    assert.deepEqual(widget.statuses(), []);
    act(() => widget.frames.flush());
    assert.equal(widget.preview(), 'B');
});
