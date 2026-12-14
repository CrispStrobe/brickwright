// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import {createPopupTrigger} from '../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-popup-trigger.js';

const require = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = require('react');
const ReactDOM = require('react-dom');
const {act} = require('react-dom/test-utils');
const {JSDOM} = createRequire(require.resolve('isomorphic-dompurify'))('jsdom');
const dir = new URL('../overlay/scratch-gui/src/components/tw-pseudocode/', import.meta.url);
const h = React.createElement;

function load (name) {
    const {code} = require('@babel/core').transformSync(readFileSync(new URL(name, dir), 'utf8'), {
        filename: name, babelrc: false, configFile: false,
        presets: [[require.resolve('@babel/preset-react'), {runtime: 'classic'}]],
        plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')]
    });
    const exports = {};
    new Function('require', 'exports', code)(module => module === './sim-lab-popup-trigger.js' ?
        {createPopupTrigger} : require(module), exports);
    return exports;
}

const {Popup} = load('sim-lab-toolbar.jsx');
const {default: ScrollRow} = load('toolbar-scroll-row.jsx');
const rect = (left, top, width, height) => ({left, top, width, height, right: left + width, bottom: top + height});

function domFixture (t) {
    const dom = new JSDOM('<main></main>', {pretendToBeVisual: true});
    const {window} = dom;
    const {document, HTMLElement} = window;
    const root = document.querySelector('main');
    let nextFrame = 0;
    const frames = new Map();
    const raf = fn => { frames.set(++nextFrame, fn); return nextFrame; };
    const caf = id => frames.delete(id);
    const observers = [];
    let rejectObservation = false;
    class ResizeObserver {
        constructor (callback) { this.callback = callback; observers.push(this); }
        observe () { if (rejectObservation) throw new Error('observe rejected'); }
        disconnect () { this.disconnected = true; }
    }
    const viewport = Object.assign(new window.EventTarget(), {offsetLeft: 0, offsetTop: 0, width: 580, height: 360});
    Object.assign(window, {requestAnimationFrame: raf, cancelAnimationFrame: caf, ResizeObserver,
        innerWidth: 580, innerHeight: 360});
    Object.defineProperty(window, 'visualViewport', {configurable: true, value: viewport});
    const before = new Map();
    for (const [name, value] of Object.entries({window, document, ResizeObserver,
        requestAnimationFrame: raf, cancelAnimationFrame: caf})) {
        before.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
        Object.defineProperty(globalThis, name, {configurable: true, value});
    }
    const boxes = new Map();
    HTMLElement.prototype.attachEvent = () => {};
    HTMLElement.prototype.detachEvent = () => {};
    HTMLElement.prototype.getBoundingClientRect = function () {
        return boxes.get(this.dataset.testid) || (this.hasAttribute('data-bw-scroll-row') ?
            boxes.get('scroll-row') : null) || rect(16, 16, 50, 20);
    };
    HTMLElement.prototype.getClientRects = function () {
        if (this.closest('[hidden]') || this.style.display === 'none') return [];
        return [this.getBoundingClientRect()];
    };
    Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {get () {
        return this.dataset.testid === 'panel' ? 230 : 140;
    }});
    t.after(() => {
        try {
            act(() => { ReactDOM.unmountComponentAtNode(root); });
            window.close();
        } finally {
            for (const [name, original] of before) {
                if (original) Object.defineProperty(globalThis, name, original);
                else delete globalThis[name];
            }
        }
    });
    return {window, root, document, viewport, boxes, observers,
        rejectObservation () { rejectObservation = true; },
        get scheduled () { return frames.size; },
        flush () {
            const callbacks = [...frames.values()];
            frames.clear();
            act(() => { for (const callback of callbacks) callback(0); });
        },
        render (element) { act(() => { ReactDOM.render(element, root); }); },
        key (target, key, extra = {}) {
            const event = new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...extra});
            act(() => { target.dispatchEvent(event); });
            return event;
        },
        pointer (target, type, options = {}) {
            const {pointerId = 1, pointerType = 'mouse', ...rest} = options;
            const event = Object.assign(new window.MouseEvent(type, {bubbles: true, cancelable: true,
                clientX: 22, clientY: 28, button: 0, buttons: 1, ...rest}), {pointerId, pointerType});
            act(() => { target.dispatchEvent(event); });
            return event;
        },
        resize () { act(() => { window.dispatchEvent(new window.Event('resize')); }); },
        by (id) { return document.querySelector(`[data-testid="${id}"]`); }
    };
}

function popupFixture (t, options = {}) {
    const fixture = domFixture(t);
    const {boxes} = fixture;
    const closed = [];
    let props = {width: 235, align: 'left', role: 'group', initial: true, label: 'Actions', ...options};
    boxes.set('anchor', rect(24, 35, 40, 24));
    boxes.set('scroll-row', rect(0, 0, 580, 350));
    function View (settings) {
        const [open, setOpen] = React.useState(settings.initial);
        return h('div', {'data-bw-scroll-row': true}, h(Popup, {
            id: 'fixture', anchorTestId: 'anchor', testId: 'panel', ...settings, open,
            onToggle: () => setOpen(value => !value),
            onClose: reason => { closed.push([settings.label, reason]); setOpen(false); },
            button: h('button', {type: 'button', 'data-testid': 'trigger', disabled: settings.disabled}, 'Toggle')
        }, h('button', {'data-testid': 'disabled', disabled: true}, 'Disabled'),
        h('button', {'data-testid': 'aria', 'aria-disabled': 'true'}, 'Unavailable'),
        h('button', {'data-testid': 'hidden', hidden: true}, 'Hidden'),
        h('div', {inert: ''}, h('button', {'data-testid': 'inert'}, 'Inert')),
        h('a', {href: '#example', 'data-testid': 'link'}, 'Link'),
        h('input', {'data-testid': 'field', 'aria-label': 'Filter'}),
        h('textarea', {'data-testid': 'multiline', 'aria-label': 'Description'}),
        h('button', {type: 'button', 'data-testid': 'last'}, 'Last')));
    }
    if (options.rejectObservation) fixture.rejectObservation();
    fixture.render(h(View, props));
    return {...fixture, closed,
        get scheduled () { return fixture.scheduled; },
        update (patch) { props = {...props, ...patch}; fixture.render(h(View, props)); }};
}

test('menus flip above a low toolbar trigger and fit the space available', t => {
    const f = popupFixture(t);
    f.boxes.set('anchor', rect(160, 300, 40, 25));
    f.resize();
    f.flush();
    const {bottom, maxHeight, width} = f.by('panel').style;
    assert.equal(parseFloat(width), 235);
    assert.equal(f.window.innerHeight - parseFloat(bottom), 296, 'the menu stays clear of the trigger');
    assert.ok(296 - parseFloat(maxHeight) >= 8, 'a long menu remains inside the viewport');
});

test('menus clamp to the mobile visual viewport when the page is zoomed or the keyboard opens', t => {
    const f = popupFixture(t, {align: 'right', width: 400});
    Object.assign(f.viewport, {offsetLeft: 90, offsetTop: 70, width: 184, height: 136});
    f.boxes.set('anchor', rect(205, 109, 35, 24));
    act(() => { f.viewport.dispatchEvent(new f.window.Event('resize')); });
    f.flush();
    const style = f.by('panel').style;
    assert.equal(parseFloat(style.left), 98);
    assert.equal(parseFloat(style.width), 168);
    assert.ok(parseFloat(style.top) >= 70 && parseFloat(style.top) + parseFloat(style.maxHeight) <= 198);
});

test('an observer refusal leaves the popup usable via window resize and scroll', t => {
    const f = popupFixture(t, {rejectObservation: true});
    assert.ok(f.by('panel'));
    assert.equal(f.observers[0].disconnected, true);
    f.boxes.set('anchor', rect(116, 35, 40, 24));
    f.resize();
    f.flush();
    assert.equal(f.by('panel').style.left, '116px');
});

test('scrolling a trigger outside its toolbar dismisses the popup with the current callback', t => {
    const f = popupFixture(t);
    f.update({label: 'Updated actions'});
    f.boxes.set('scroll-row', rect(0, 0, 24, 110));
    f.resize();
    f.flush();
    assert.equal(Boolean(f.by('panel')), false);
    assert.deepEqual(f.closed, [['Updated actions', 'hidden']]);
});

test('retired observer deliveries cannot arrange another frame after the menu closes', t => {
    const f = popupFixture(t);
    const old = f.observers[0];
    f.key(f.by('trigger'), 'Escape');
    assert.equal(Boolean(f.by('panel')), false);
    old.callback();
    assert.equal(f.scheduled, 0);
});

test('an opener can focus a control inside its popup the first time the popup opens', t => {
    const f = domFixture(t);
    // Browsers ignore focus() on an element that is not rendered or not visible; jsdom does not.
    const {focus} = f.window.HTMLElement.prototype;
    f.window.HTMLElement.prototype.focus = function (...options) {
        for (let node = this; node?.style; node = node.parentElement) {
            if (node.style.visibility === 'hidden' || node.style.display === 'none') return;
        }
        focus.apply(this, options);
    };
    // As the Code tab opens its help and its Examples search.
    class Opener extends React.Component {
        constructor (props) {
            super(props);
            this.state = {open: false};
        }
        render () {
            return h(Popup, {id: 'fixture', testId: 'panel', label: 'Help', role: 'dialog', open: this.state.open,
                onClose: () => this.setState({open: false}),
                onToggle: () => this.setState({open: true}, () => this.field.focus()),
                button: h('button', {type: 'button', 'data-testid': 'trigger'}, 'Help')},
            h('input', {'data-testid': 'field', ref: node => { this.field = node; }}));
        }
    }
    f.render(h(Opener));
    const trigger = f.by('trigger');
    trigger.focus();
    f.pointer(trigger, 'click');
    assert.equal(f.document.activeElement?.dataset.testid, 'field');
    assert.equal(f.by('panel').style.opacity, '', 'the placed panel is visible');
    assert.equal(f.by('panel').style.pointerEvents, '');
});

test('ArrowDown on a closed trigger focuses the first eligible item, including a link', t => {
    const f = popupFixture(t, {initial: false});
    f.by('trigger').focus();
    assert.equal(f.key(f.by('trigger'), 'ArrowDown').defaultPrevented, true);
    f.flush();
    assert.equal(f.document.activeElement?.dataset.testid, 'link');
});

test('ArrowUp on a closed trigger enters at the last usable action', t => {
    const f = popupFixture(t, {initial: false});
    assert.equal(f.key(f.by('trigger'), 'ArrowUp').defaultPrevented, true);
    f.flush();
    assert.equal(f.document.activeElement?.dataset.testid, 'last');
});

test('Tab from an open trigger enters the portal and Tab at the end returns to the toolbar', t => {
    const f = popupFixture(t);
    assert.equal(f.key(f.by('trigger'), 'Tab').defaultPrevented, true);
    assert.equal(f.document.activeElement?.dataset.testid, 'link');
    f.by('last').focus();
    assert.equal(f.key(f.by('last'), 'Tab').defaultPrevented, true);
    assert.equal(f.document.activeElement?.dataset.testid, 'trigger');
    assert.deepEqual(f.closed, [['Actions', 'tab']]);
});

test('Home and End navigate actions while a multiline field keeps its arrows', t => {
    const f = popupFixture(t);
    assert.equal(f.key(f.by('last'), 'Home').defaultPrevented, true);
    assert.equal(f.document.activeElement?.dataset.testid, 'link');
    assert.equal(f.key(f.by('link'), 'End').defaultPrevented, true);
    assert.equal(f.document.activeElement?.dataset.testid, 'last');
    f.by('multiline').focus();
    assert.equal(f.key(f.by('multiline'), 'ArrowDown').defaultPrevented, false);
    assert.equal(f.document.activeElement?.dataset.testid, 'multiline');
});

test('IME and browser modifier Escape leave the menu open and ordinary Escape restores focus', t => {
    const f = popupFixture(t);
    f.by('field').focus();
    assert.equal(f.key(f.by('field'), 'Escape', {isComposing: true}).defaultPrevented, false);
    assert.equal(f.key(f.by('field'), 'Escape', {ctrlKey: true}).defaultPrevented, false);
    assert.ok(f.by('panel'));
    assert.equal(f.key(f.by('field'), 'Escape').defaultPrevented, true);
    assert.equal(Boolean(f.by('panel')), false);
    assert.equal(f.document.activeElement?.dataset.testid, 'trigger');
});

test('keyboard activation in an ordinary popup returns focus to its button', t => {
    const f = popupFixture(t);
    const last = f.by('last');
    last.focus();
    act(() => { last.click(); });
    assert.equal(Boolean(f.by('panel')), false);
    assert.equal(f.document.activeElement?.dataset.testid, 'trigger');
});

function scrollFixture (t, {mouseScroll = true} = {}) {
    const f = domFixture(t);
    f.render(h(ScrollRow, {testId: 'toolbar', label: 'Editor toolbar', mouseScroll},
        h('span', {'data-testid': 'drag'}, 'Drag'),
        h('button', {'data-testid': 'control'}, 'Control'),
        h('input', {'data-testid': 'number', type: 'number'}),
        h('button', {'data-testid': 'wide'}, 'Wide control')));
    const row = f.root.querySelector('[data-bw-scroll-row]');
    f.boxes.set('scroll-row', rect(10, 0, 110, 30));
    Object.defineProperties(row, {clientTop: {value: 1}, clientHeight: {value: 28},
        clientLeft: {value: 5}, clientWidth: {value: 100}, scrollWidth: {value: 380}});
    row.scrollLeft = 100;
    return {...f, row,
        drag (type, options = {}, target = type === 'pointerdown' ? f.by('drag') : f.window) {
            return f.pointer(target, type, options);
        },
        wheel (target, options = {}) {
            const event = new f.window.WheelEvent('wheel', {deltaY: 10, bubbles: true, cancelable: true, ...options});
            act(() => { target.dispatchEvent(event); });
            return event;
        }};
}

test('mouse dragging scrolls beyond the row when WebView rejects capture', t => {
    const f = scrollFixture(t);
    f.row.setPointerCapture = () => { throw new Error('inactive pointer'); };
    f.drag('pointerdown');
    assert.equal(f.drag('pointermove', {clientX: 57}).defaultPrevented, true);
    assert.equal(f.row.scrollLeft, 65);
    f.drag('pointerup', {buttons: 0});
    f.drag('pointermove', {clientX: 80});
    assert.equal(f.row.scrollLeft, 65);
});

test('a window blur, lost pointer capture or released mouse buttons end a toolbar drag', t => {
    const f = scrollFixture(t);
    for (const interrupt of [() => f.window.dispatchEvent(new f.window.Event('blur')),
        () => f.drag('lostpointercapture'), () => f.drag('pointermove', {buttons: 0})]) {
        const initial = f.row.scrollLeft;
        f.drag('pointerdown');
        f.drag('pointermove', {clientX: 40}, f.row);
        assert.equal(f.row.scrollLeft, initial - 18);
        interrupt();
        f.drag('pointermove', {clientX: 51}, f.row);
        assert.equal(f.row.scrollLeft, initial - 18);
    }
});

test('wheel input on a field or browser shortcut stays with the field or browser', t => {
    const f = scrollFixture(t);
    assert.equal(f.wheel(f.by('number')).defaultPrevented, false);
    assert.equal(f.wheel(f.by('drag'), {shiftKey: true}).defaultPrevented, false);
    assert.equal(f.wheel(f.by('drag'), {metaKey: true}).defaultPrevented, false);
    assert.equal(f.row.scrollLeft, 100);
    assert.equal(f.wheel(f.by('drag')).defaultPrevented, true);
    assert.equal(f.row.scrollLeft, 110);
});

test('focus scrolls a wide toolbar control to its leading edge instead of hiding its start', t => {
    const f = scrollFixture(t);
    f.boxes.set('wide', rect(46, 4, 150, 25));
    f.by('wide').focus();
    assert.equal(f.row.scrollLeft, 131);
});

test('a different pointer cannot replace the mouse drag or clear click suppression', t => {
    const f = scrollFixture(t);
    f.drag('pointerdown');
    f.drag('pointermove', {clientX: 60}, f.row);
    f.drag('pointerdown', {pointerId: 2, pointerType: 'touch'});
    f.drag('pointerup', {pointerId: 2, pointerType: 'touch', buttons: 0});
    f.drag('pointermove', {clientX: 80}, f.row);
    assert.equal(f.row.scrollLeft, 42);
    f.drag('pointerup', {buttons: 0});
    assert.equal(f.pointer(f.by('control'), 'click', {detail: 1}).defaultPrevented, true);
});

test('disabling a trigger retires its open popup and blocks touch and keyboard reopening', t => {
    const f = popupFixture(t);
    f.update({disabled: true});
    assert.equal(Boolean(f.by('panel')), false);
    assert.deepEqual(f.closed, [['Actions', 'disabled']]);
    f.pointer(f.by('trigger'), 'pointerdown', {pointerType: 'touch'});
    f.pointer(f.by('trigger'), 'pointerup', {pointerType: 'touch', buttons: 0});
    assert.equal(f.key(f.by('trigger'), 'ArrowDown').defaultPrevented, false);
    assert.equal(Boolean(f.by('panel')), false);
});

test('a toolbar drag that ends outside cannot suppress a new touch click or keyboard activation', t => {
    const f = scrollFixture(t);
    f.row.setPointerCapture = () => {};
    f.drag('pointerdown');
    f.drag('pointermove', {clientX: 60}, f.row);
    f.drag('pointerup', {buttons: 0});
    assert.equal(f.pointer(f.by('control'), 'click', {detail: 0}).defaultPrevented, false);
    f.drag('pointerdown', {pointerId: 2, pointerType: 'touch'}, f.by('control'));
    assert.equal(f.pointer(f.by('control'), 'click', {detail: 1}).defaultPrevented, false);
});
