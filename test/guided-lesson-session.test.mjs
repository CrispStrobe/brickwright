// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import * as search from '../overlay/scratch-gui/src/components/gui/lesson-search.mjs';

const base = new URL('../overlay/scratch-gui/src/components/gui/', import.meta.url);
const require = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = require('react');
const {act, create} = require('react-test-renderer');
const {code} = require('@babel/core').transformSync(readFileSync(new URL('guided-lessons.jsx', base), 'utf8'), {
    filename: 'guided-lessons.jsx', babelrc: false, configFile: false,
    presets: [[require.resolve('@babel/preset-react'), {runtime: 'classic'}]],
    plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')]
});
const readJson = name => JSON.parse(readFileSync(new URL(name, base), 'utf8'));
const moduleExports = {};
new Function('require', 'exports', code)(name => {
    if (name === './lesson-search.mjs') return search;
    if (name.endsWith('.json')) return readJson(name);
    if (name.endsWith('.css')) return {};
    return require(name);
}, moduleExports);
const GuidedLessons = moduleExports.default;
const main = readJson('lessons.json').lessons;
const starter = main.find(({id}) => id === 'starter-circuit-path');
const blink = main.find(({id}) => id === 'starter-blink-representations');
const progressKey = lesson => `bw-lesson-progress:${lesson.id}:v${lesson.version}`;
const POSITION_KEY = 'bw-lessons-position';
const observed = {method: 'observed'};
const manual = {method: 'manual'};

function replaceGlobal (key, value) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, {configurable: true, value});
    return () => (original ? Object.defineProperty(globalThis, key, original) : delete globalThis[key]);
}

function panelFixture (t, {lesson = starter, locale = 'en', progress = {}, position, receive = true,
    innerWidth = 1000, innerHeight = 800} = {}) {
    const storage = new Map(Object.entries(progress));
    const setItem = (key, value) => storage.set(key, value);
    if (position) setItem(POSITION_KEY, JSON.stringify(position));
    const document = Object.assign(new EventTarget(), {hidden: false});
    const host = Object.assign(new EventTarget(), {document, innerWidth, innerHeight});
    const restoreWindow = replaceGlobal('window', host);
    const restoreStorage = replaceGlobal('localStorage', {setItem, getItem: key => storage.get(key) ?? null,
        removeItem: key => storage.delete(key)});
    const requests = [];
    if (receive) host.addEventListener('bw-open-lesson-project', event => {
        event.preventDefault();
        requests.push(event.detail);
    });
    let props = {lessonId: lesson?.id, locale, onClose () {}, onSelectLesson () {}};
    const panel = {getBoundingClientRect: () => ({width: 350, height: 600}), querySelector: () =>
        ({getBoundingClientRect: () => ({height: 50})})};
    let draw;
    const element = () => React.createElement(GuidedLessons, props);
    t.after(() => {
        try {
            if (draw) act(() => draw.unmount());
        } finally {
            restoreStorage();
            restoreWindow();
        }
    });
    act(() => { draw = create(element(), {createNodeMock: node => (node.type === 'aside' ? panel : {})}); });
    const buttonByText = (name, root = draw.root) => root.findAllByType('button').find(node => node.props.children === name);
    const header = () => draw.root.findByProps({'data-testid': 'bw-lessons-drag-handle'});
    const trigger = (name, detail) => { act(() => { host.dispatchEvent(new CustomEvent(name, {detail})); }); };
    const positionOfDrawer = () => {
        const {left, top} = draw.root.findByType('aside').props.style;
        return {x: left, y: top};
    };
    return {
        storage, requests, draw, host, document, buttonByText, header, trigger, positionOfDrawer,
        update (patch) {
            props = {...props, ...patch};
            act(() => draw.update(element()));
        },
        open () { act(() => buttonByText(locale === 'de' ? 'Lektionsprojekt öffnen' : 'Open lesson project').props.onClick()); },
        result (request, detail) { trigger('bw-lesson-project-result', {journeyId: request.journeyId, ...detail}); },
        status () { return draw.root.findByProps({'aria-live': 'polite'}).props.children; },
        checkpoint () { return draw.root.findByType('h3').props.children; },
        down (pointerId, x, y, capture = () => {}) {
            const event = {button: 0, pointerId, clientX: x, clientY: y, preventDefault () {},
                target: {closest: () => null}, currentTarget: {setPointerCapture: capture}};
            act(() => header().props.onPointerDown(event));
        },
        pointer (name, pointerId, x, y) {
            const event = Object.assign(new Event(name), {pointerId, clientX: x, clientY: y});
            act(() => { host.dispatchEvent(event); });
        },
        key (key, options = {}) {
            const headerNode = {};
            let prevented = false;
            act(() => header().props.onKeyDown({key, target: headerNode, currentTarget: headerNode, ...options,
                preventDefault () { prevented = true; }}));
            return prevented;
        }
    };
}

test('reopening a lesson resumes at the first unfinished checkpoint', t => {
    const item = panelFixture(t, {progress: {[progressKey(starter)]: JSON.stringify({completed: {open: manual}})}});
    assert.equal(item.checkpoint(), starter.checkpoints[1].copy.en.action);
    item.update({lessonId: blink.id});
    assert.equal(item.checkpoint(), blink.checkpoints[0].copy.en.action);
    item.update({lessonId: starter.id});
    assert.equal(item.checkpoint(), starter.checkpoints[1].copy.en.action);
});

test('obsolete checkpoint IDs and broken saved values do not inflate progress', t => {
    const progress = {[progressKey(starter)]: JSON.stringify({completed: {open: manual, run: null, removed: observed}})};
    const item = panelFixture(t, {progress});
    const bar = item.draw.root.findByProps({role: 'progressbar'});
    assert.equal(bar.props['aria-valuenow'], 1);
    assert.equal(bar.props['aria-valuemax'], starter.checkpoints.length);
    item.update({lessonId: undefined});
    const card = item.draw.root.findByProps({'data-lesson-id': starter.id});
    assert.ok(card.findAllByType('span').some(el => el.props.children === `Resume · 1/${starter.checkpoints.length}`));
});

test('a completed lesson reopens at its last step and Reset returns to step one', t => {
    const completed = Object.fromEntries(starter.checkpoints.map(({id}) => [id, observed]));
    const item = panelFixture(t, {progress: {[progressKey(starter)]: JSON.stringify({completed})}});
    assert.equal(item.checkpoint(), starter.checkpoints.at(-1).copy.en.action);
    act(() => item.buttonByText('Reset progress').props.onClick());
    assert.equal(item.checkpoint(), starter.checkpoints[0].copy.en.action);
    assert.equal(item.storage.has(progressKey(starter)), false);
});

test('starting the project twice launches only one pending request and allows retry after cancellation', t => {
    const item = panelFixture(t);
    const sameClick = item.buttonByText('Open lesson project').props.onClick;
    act(() => { sameClick(); sameClick(); });
    assert.equal(item.requests.length, 1);
    assert.equal(item.buttonByText('Open lesson project').props.disabled, true);
    item.result(item.requests[0], {cancelled: true});
    assert.match(item.status(), /cancelled/i);
    assert.equal(item.buttonByText('Open lesson project').props.disabled, false);
    item.open();
    assert.equal(item.requests.length, 2);
});

test('leaving a lesson aborts its pending circuit load', t => {
    const item = panelFixture(t);
    item.open();
    assert.equal(item.requests[0].signal.aborted, false);
    item.update({lessonId: blink.id});
    assert.equal(item.requests[0].signal.aborted, true);
    assert.equal(item.status(), '');
});

test('after reopening the same lesson, its previous result cannot complete the new request', t => {
    const item = panelFixture(t);
    item.open();
    item.update({lessonId: blink.id});
    item.update({lessonId: starter.id});
    item.open();
    const [old, current] = item.requests;
    assert.notEqual(old.journeyId, current.journeyId);
    item.result(old, {ok: true});
    assert.match(item.status(), /Opening project/);
    assert.equal(item.storage.has(progressKey(starter)), false);
    item.result(current, {ok: true});
    assert.equal(item.status(), 'Project opened');
});

test('opening a lesson project satisfies its starter-loaded checkpoint', t => {
    const item = panelFixture(t);
    item.open();
    item.result(item.requests[0], {ok: true});
    assert.equal(JSON.parse(item.storage.get(progressKey(starter))).completed.open.method, 'observed');
    const bar = item.draw.root.findByProps({role: 'progressbar'});
    assert.equal(bar.props['aria-valuenow'], 1);
});

test('an absent project receiver reports a localized error and leaves retry available', t => {
    const item = panelFixture(t, {locale: 'de', receive: false});
    item.open();
    assert.match(item.status(), /konnte nicht geöffnet werden/);
    assert.equal(item.buttonByText('Lektionsprojekt öffnen').props.disabled, false);
});

test('a circuit editor that fails during opening aborts the launch and re-enables it', t => {
    const item = panelFixture(t);
    item.open();
    item.trigger('bw-editor-error', {name: 'Code', message: 'unrelated'});
    assert.match(item.status(), /Opening project/);
    item.trigger('bw-editor-error', {name: 'Circuit', message: 'Designer failed'});
    assert.equal(item.status(), 'Designer failed');
    assert.equal(item.requests[0].signal.aborted, true);
    assert.equal(item.buttonByText('Open lesson project').props.disabled, false);
});

test('a late success or old error without an active request leaves the lesson unchanged', t => {
    const item = panelFixture(t);
    item.trigger('bw-lesson-project-result', {journeyId: `lesson:${starter.id}`, ok: true});
    assert.equal(item.status(), '');
    assert.equal(item.storage.has(progressKey(starter)), false);
});

test('dragging outside the header works when the WebView refuses pointer capture', t => {
    const item = panelFixture(t);
    assert.doesNotThrow(() => item.down(7, 100, 100, () => { throw new Error('capture rejected'); }));
    item.pointer('pointermove', 7, 135, 124);
    assert.deepEqual(item.positionOfDrawer(), {x: 45, y: 76});
    item.pointer('pointerup', 7, 142, 128);
    assert.deepEqual(item.positionOfDrawer(), {x: 52, y: 80});
    assert.deepEqual(JSON.parse(item.storage.get(POSITION_KEY)), {x: 52, y: 80});
});

test('another touch cannot move, replace or finish a drag', t => {
    const item = panelFixture(t);
    item.down(1, 100, 100);
    item.down(2, 200, 200);
    item.pointer('pointermove', 2, 250, 250);
    item.pointer('pointerup', 2, 250, 250);
    assert.deepEqual(item.positionOfDrawer(), {x: 10, y: 52});
    assert.equal(item.storage.has(POSITION_KEY), false);
    item.pointer('pointerup', 1, 140, 110);
    assert.deepEqual(item.positionOfDrawer(), {x: 50, y: 62});
});

test('cancelled and interrupted drags return the drawer to its saved position', t => {
    const item = panelFixture(t, {position: {x: 20, y: 60}});
    for (const [pointerId, reason] of [[1, 'pointercancel'], [2, 'lostpointercapture'], [3, 'blur'], [4, 'pagehide']]) {
        item.down(pointerId, 50, 50);
        item.pointer('pointermove', pointerId, 80, 90);
        assert.deepEqual(item.positionOfDrawer(), {x: 50, y: 100});
        item.pointer(reason, pointerId, 80, 90);
        assert.deepEqual(item.positionOfDrawer(), {x: 20, y: 60});
        assert.deepEqual(JSON.parse(item.storage.get(POSITION_KEY)), {x: 20, y: 60});
    }
});

test('a short viewport keeps a movable header and clamps it after a resize', t => {
    const item = panelFixture(t, {innerHeight: 280, position: {x: 20, y: 740}});
    assert.deepEqual(item.positionOfDrawer(), {x: 20, y: 220});
    assert.equal(item.key('ArrowUp', {shiftKey: true}), true);
    assert.deepEqual(item.positionOfDrawer(), {x: 20, y: 180});
    item.host.innerHeight = 160;
    act(() => { item.host.dispatchEvent(new Event('resize')); });
    assert.deepEqual(item.positionOfDrawer(), {x: 20, y: 100});
});

test('Alt, Control and Meta arrow shortcuts do not move the focused lesson drawer', t => {
    const item = panelFixture(t);
    for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) {
        assert.equal(item.key('ArrowRight', {[modifier]: true}), false);
    }
    assert.deepEqual(item.positionOfDrawer(), {x: 10, y: 52});
});

test('level filters show German labels while retaining the catalogue values', t => {
    const item = panelFixture(t, {locale: 'de', lesson: null});
    const select = item.draw.root.findByType('select');
    assert.equal(select.findByProps({value: 'foundation'}).props.children, 'Grundlagen');
    act(() => select.props.onChange({target: {value: 'foundation'}}));
    assert.equal(select.props.value, 'foundation');
    assert.ok(item.draw.root.findAllByType('span').some(node =>
        typeof node.props.children === 'string' && node.props.children.startsWith('Grundlagen ·')));
});
