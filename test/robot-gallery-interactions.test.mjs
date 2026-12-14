// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import {galleryArtworkUrl} from '../overlay/scratch-gui/src/lib/gallery-artwork.js';
import {EXAMPLE_TOPICS, filterModelExamples, visibleExampleModels} from
    '../overlay/scratch-gui/src/lib/bw-sim/model/example-browser.js';

const gui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = gui('react');
const {act, create} = gui('react-test-renderer');
const {useEffect, useLayoutEffect, useMemo, useRef, useState} = React;
const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-examples.jsx',
    import.meta.url), 'utf8');
const models = Array.from({length: 55}, (_, index) => ({
    file: `model-${index}.ldr`, title: {en: `Model ${index}`, de: `Modell ${index}`},
    ...(index === 0 && {example: 'drive.bw'})
}));
const details = Object.fromEntries(models.map(model => [model.file, {
    topic: 'motion', pieces: 20, motors: 1, hubs: [], author: 'Builder', license: 'BSD-3-Clause',
    description: {en: 'Steering link', de: 'Lenkung'}
}]));
const {code} = gui('@babel/core').transformSync(source.replace(/^import .*;$/gm, '')
    .replace('export const EXAMPLES_TEXT', 'const EXAMPLES_TEXT')
    .replace('export default SimLabExamples;', 'return SimLabExamples;'), {
    babelrc: false, configFile: false, parserOpts: {allowReturnOutsideFunction: true},
    presets: [gui.resolve('@babel/preset-react')]
});
const Gallery = new Function(
    'React', 'PropTypes', 'useEffect', 'useLayoutEffect', 'useMemo', 'useRef', 'useState',
    'MODEL_LESSONS', 'EXPERIMENTAL_MODEL_DETAILS', 'EXAMPLE_TOPICS', 'filterModelExamples',
    'visibleExampleModels', 'galleryArtworkUrl', 'loadGalleryArtwork', code
);

async function gallery(t, extra = {}, browser = {}) {
    const owner = {handlers: new Map(), activeElement: null,
        addEventListener(type, listener) { this.handlers.set(type, listener); },
        removeEventListener(type) { this.handlers.delete(type); }};
    const focused = [];
    const panel = {ownerDocument: owner, contains: target => target === owner.activeElement,
        querySelectorAll: () => [first, last]};
    const focus = name => ({focus() { focused.push(name); }});
    const first = focus('first focusable');
    const last = focus('last focusable');
    const next = focus('next card action');
    const scrollHandlers = new Map();
    const hostHandlers = new Map();
    const scroll = {scrollTop: 0, scrollHeight: 2400, clientHeight: 300, ownerDocument: owner,
        addEventListener(type, listener) { scrollHandlers.set(type, listener); },
        removeEventListener(type) { scrollHandlers.delete(type); },
        contains: target => target?.connected !== false,
        querySelectorAll: () => Array.from({length: 55}, (_, index) => ({
            querySelector: () => browser.noAction?.includes(index) ? null : next
        }))};
    const observed = [];
    const resizeObserved = [];
    const disconnects = [];
    const Observer = class {
        constructor (callback) {
            if (browser.intersection === 'constructor-error') throw new Error('IntersectionObserver unavailable');
            observed.push(entries => callback(entries.map(entry => ({target: this.target, ...entry}))));
        }
        observe (target) {
            this.target = target;
            if (browser.intersection === 'observe-error') throw new Error('Cannot observe the target');
        }
        disconnect () {
            disconnects.push(this);
            if (browser.intersection === 'disconnect-error') throw new Error('Cannot disconnect observer');
        }
    };
    const Resize = class {
        constructor (callback) { resizeObserved.push(callback); }
        observe () { if (browser.resizeError) throw new Error('Cannot observe the size'); }
        disconnect () { disconnects.push(this); }
    };
    const host = {
        IntersectionObserver: browser.intersection === 'none' ? undefined : Observer,
        ResizeObserver: Resize,
        addEventListener(type, listener) { hostHandlers.set(type, listener); },
        removeEventListener(type) { hostHandlers.delete(type); }
    };
    owner.defaultView = host;
    for (const [name, value] of Object.entries({
        IntersectionObserver: browser.ownerOnly ? undefined : host.IntersectionObserver,
        ResizeObserver: Resize, window: host
    })) {
        const previous = Object.getOwnPropertyDescriptor(globalThis, name);
        Object.defineProperty(globalThis, name, {value, configurable: true});
        t.after(() => {
            if (previous) Object.defineProperty(globalThis, name, previous);
            else delete globalThis[name];
        });
    }
    const calls = [];
    const GalleryComponent = Gallery(React, gui('prop-types'), useEffect, useLayoutEffect, useMemo, useRef, useState,
        details, {}, EXAMPLE_TOPICS, filterModelExamples, visibleExampleModels, galleryArtworkUrl,
        browser.loadArtwork || (async () => ({})));
    const props = {models, locale: 'en', onClose: () => calls.push('close'), onLesson: () => {},
        ...extra};
    const render = patch => React.createElement(GalleryComponent, {...props, ...patch});
    let view;
    await act(async () => {
        view = create(render(), {createNodeMock(element) {
            if (element.type === 'input' && element.props.type === 'search') return focus('search');
            switch (element.props['data-testid']) {
            case 'bw-sim-examples': return panel;
            case 'bw-sim-example-scroll': return scroll;
            default: return browser.noSentinel && element.props['aria-hidden'] ? null : {};
            }
        }});
    });
    let mounted = true;
    const unmount = () => {
        if (mounted) { mounted = false; act(() => view.unmount()); }
    };
    t.after(unmount);
    const dialog = () => view.root.findByProps({'data-testid': 'bw-sim-examples'});
    const buttonByLabel = label => view.root.findByProps({'aria-label': label});
    const start = (trigger = focus('card')) => {
        let launched;
        act(() => { launched = buttonByLabel('Open model + program: Model 0').props.onClick({currentTarget: trigger}); });
        return launched;
    };
    const key = (name, flags = {}) => {
        const event = {key: name, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; }, ...flags};
        act(() => dialog().props.onKeyDown(event));
        return event;
    };
    const outsideKey = (options = {}) => {
        const event = {key: 'Tab', target: {}, preventDefault() { this.prevented = true; }, ...options};
        act(() => owner.handlers.get('keydown')?.(event));
        return event;
    };
    return {start, key, outsideKey, buttonByLabel, calls, focused, owner, last, observed, resizeObserved, disconnects,
        scroll, scrollHandlers, hostHandlers, unmount,
        status: () => view.root.findByProps({role: 'status'}).props.children,
        search: text => act(() => view.root.findByProps({type: 'search'}).props.onChange({target: {value: text}})),
        searchInput: () => view.root.findByProps({type: 'search'}),
        alerts: () => view.root.findAllByProps({role: 'alert'}),
        cards: () => view.root.findAllByProps({'data-testid': 'bw-sim-example-card'}),
        artwork: () => view.root.findAllByProps({'data-testid': 'bw-sim-example-artwork'}),
        update: patch => act(() => view.update(render(patch)))};
}

test('the close button can cancel a pending gallery download and ignore its late failure', async t => {
    const completion = Promise.withResolvers();
    let signal;
    const view = await gallery(t, {onChoose(key, program, request) {
        assert.equal(key, 'model-0.ldr');
        assert.equal(program, true);
        signal = request.signal;
        return completion.promise;
    }});
    const opening = view.start();
    assert.equal(view.status(), 'Opening…');
    act(() => view.buttonByLabel('Cancel opening and close examples').props.onClick());
    assert.equal(signal.aborted, true);
    assert.deepEqual(view.calls, ['close']);
    await act(async () => { completion.reject(new Error('late download error')); await opening; });
    assert.equal(view.alerts().length, 0);
});

test('Escape cancels an opening outside composition, and leaves IME Escape alone', async t => {
    const completion = Promise.withResolvers();
    let signal;
    const view = await gallery(t, {onChoose(_key, _program, request) {
        signal = request.signal;
        return completion.promise;
    }});
    const opening = view.start();
    const composing = view.key('Escape', {nativeEvent: {isComposing: true}});
    assert.equal(composing.prevented, undefined);
    assert.equal(signal.aborted, false);
    assert.deepEqual(view.calls, []);
    const escape = view.key('Escape');
    assert.equal(escape.prevented, true);
    assert.equal(escape.stopped, true);
    assert.equal(signal.aborted, true);
    await act(async () => { completion.resolve(true); await opening; });
    assert.deepEqual(view.calls, ['close']);
});

for (const retire of ['hide', 'unmount']) {
    test(`a gallery ${retire} aborts its pending example without closing a newer screen`, async t => {
        const completion = Promise.withResolvers();
        let signal;
        const view = await gallery(t, {onChoose(_key, _program, request) {
            signal = request.signal;
            return completion.promise;
        }});
        const opening = view.start();
        if (retire === 'hide') view.update({hidden: true});
        else view.unmount();
        assert.equal(signal.aborted, true);
        await act(async () => { completion.resolve(true); await opening; });
        assert.deepEqual(view.calls, []);
    });
}

test('a failed gallery open remains retryable and success closes without aborting the admitted program', async t => {
    const requests = [];
    const view = await gallery(t, {onChoose(_key, _program, request) {
        requests.push(request);
        return requests.length === 1 ? Promise.reject(new Error('Could not fetch the model')) : Promise.resolve(true);
    }});
    await act(async () => { await view.start(); });
    assert.deepEqual(view.calls, []);
    assert.equal(view.alerts()[0].props.children, 'Could not fetch the model');
    await act(async () => { await view.start(); });
    assert.deepEqual(view.calls, ['close']);
    view.unmount();
    assert.ok(requests.every(request => !request.signal.aborted));
});

test('keyboard and scroll append gallery batches without replacing earlier cards', async t => {
    const view = await gallery(t, {onChoose: assert.fail});
    const ids = () => view.cards().map(card => card.props['data-model']);
    const first = ids();
    assert.deepEqual(first, models.slice(0, 24).map(model => model.file));
    view.owner.activeElement = view.last;
    assert.equal(view.key('Tab').prevented, true);
    // gate-shapes-allow (WINDOWED-SEARCH): this array prefix is the initial card batch; the checks below cover the count and complete order.
    assert.deepEqual(ids().slice(0, 24), first);
    assert.equal(ids().length, 48);
    assert.equal(view.focused.at(-1), 'next card action');
    act(() => view.observed[0]([{isIntersecting: true}]));
    assert.equal(ids().length, 48, 'the retired observer cannot change the active batch');
    act(() => view.observed.at(-1)([{isIntersecting: true}]));
    assert.deepEqual(ids(), models.map(model => model.file));
});

test('regional German locales get localized actions and the singular result count', async t => {
    const view = await gallery(t, {models: models.slice(0, 1), locale: 'de-DE', onChoose: assert.fail});
    assert.equal(view.status(), '1 Modell');
    assert.equal(view.buttonByLabel('Modell + Programm öffnen: Modell 0').props.children, 'Modell + Programm öffnen');
});

test('filtering out a pending example cancels the open and preserves the new results', async t => {
    const completion = Promise.withResolvers();
    let request;
    const view = await gallery(t, {onChoose(_key, _program, pending) { request = pending; return completion.promise; }});
    const opening = view.start();
    view.search('Model 54');
    assert.equal(request.signal.aborted, true);
    assert.deepEqual(view.cards().map(card => card.props['data-model']), ['model-54.ldr']);
    assert.equal(view.status(), '1 model');
    await act(async () => { completion.resolve(true); await opening; });
    assert.deepEqual(view.calls, []);
});

test('externally retiring a gallery open frees the cards before its pending work settles', async t => {
    const completion = Promise.withResolvers();
    let request;
    const view = await gallery(t, {onChoose(_key, _program, pending) { request = pending; return completion.promise; }});
    const opening = view.start();
    act(() => request.abort());
    assert.match(view.status(), /55 models/);
    assert.equal(view.buttonByLabel('Open model: Model 1').props.disabled, false);
    await act(async () => { completion.reject(new Error('Old failure')); await opening; });
    assert.deepEqual(view.alerts(), []);
});

test('the gallery uses the observer from the scrolling element’s WebView', async t => {
    const view = await gallery(t, {onChoose: assert.fail}, {ownerOnly: true});
    assert.equal(view.observed.length, 1);
    act(() => view.observed[0]([{isIntersecting: true}]));
    assert.equal(view.cards().length, 48);
});

for (const mode of ['constructor-error', 'observe-error']) {
    test(`native scrolling still appends cards after an IntersectionObserver ${mode}`, async t => {
        const view = await gallery(t, {onChoose: assert.fail}, {intersection: mode});
        assert.equal(view.cards().length, 24);
        view.scroll.scrollTop = 2180;
        act(() => view.scrollHandlers.get('scroll')());
        assert.deepEqual(view.cards().map(card => card.props['data-model']), models.map(model => model.file));
    });
}

test('a ResizeObserver failure leaves native scroll and resize available', async t => {
    const view = await gallery(t, {onChoose: assert.fail}, {intersection: 'none', resizeError: true});
    assert.ok(view.scrollHandlers.has('scroll'));
    view.scroll.scrollTop = 2140;
    act(() => view.hostHandlers.get('resize')());
    assert.equal(view.cards().length, 55);
});

test('native scroll still advances when an installed observer does not report', async t => {
    const view = await gallery(t, {onChoose: assert.fail});
    view.scroll.scrollTop = 2000;
    act(() => view.scrollHandlers.get('scroll')());
    assert.equal(view.cards().length, 55);
});

test('native scroll still advances if the gallery has no observer sentinel', async t => {
    const view = await gallery(t, {onChoose: assert.fail}, {noSentinel: true});
    assert.equal(view.observed.length, 0);
    view.scroll.scrollTop = 2120;
    act(() => view.scrollHandlers.get('scroll')());
    assert.equal(view.cards().length, 55);
});

test('an intersection notification for another element cannot append gallery cards', async t => {
    const view = await gallery(t, {onChoose: assert.fail});
    act(() => view.observed[0]([{target: {}, isIntersecting: true}]));
    assert.equal(view.cards().length, 24);
});

test('Tab skips a newly rendered card without a focusable action', async t => {
    const view = await gallery(t, {onChoose: assert.fail}, {noAction: [24]});
    view.owner.activeElement = view.last;
    assert.equal(view.key('Tab').prevented, true);
    assert.equal(view.cards().length, 48);
    assert.equal(view.focused.at(-1), 'next card action');
});

test('document focus recovery ignores handled or composing keyboard events', async t => {
    const view = await gallery(t, {onChoose: assert.fail});
    const before = [...view.focused];
    for (const event of [{defaultPrevented: true}, {isComposing: true}, {keyCode: 229}]) {
        assert.equal(view.outsideKey(event).prevented, undefined);
    }
    assert.deepEqual(view.focused, before);
});

test('backward Tab from outside the gallery returns to its last focusable action', async t => {
    const view = await gallery(t, {onChoose: assert.fail});
    assert.equal(view.outsideKey({shiftKey: true}).prevented, true);
    assert.equal(view.focused.at(-1), 'last focusable');
});

test('modifier Escape leaves the Robot Lab gallery open', async t => {
    const view = await gallery(t, {onChoose: assert.fail});
    assert.equal(view.key('Escape', {metaKey: true}).prevented, undefined);
    assert.deepEqual(view.calls, []);
});

test('an unchanged filter keeps the loaded gallery cards and scroll position', async t => {
    const view = await gallery(t, {onChoose: assert.fail});
    act(() => view.observed.at(-1)([{isIntersecting: true}]));
    view.scroll.scrollTop = 600;
    view.search('');
    assert.equal(view.cards().length, 48);
    assert.equal(view.scroll.scrollTop, 600);
});

test('a session that has never shown the gallery waits to request its covers', async t => {
    let calls = 0;
    const view = await gallery(t, {hidden: true, onChoose: assert.fail}, {loadArtwork: async () => {
        calls++;
        return {};
    }});
    assert.equal(calls, 0);
    await act(async () => { view.update({hidden: false}); });
    assert.equal(calls, 1);
});

test('a failed gallery thumbnail is retried when the gallery is reopened', async t => {
    const cover = `${'a'.repeat(64)}.png`;
    const view = await gallery(t, {onChoose: assert.fail}, {loadArtwork: async () => ({'model-0.ldr': cover})});
    assert.equal(view.artwork().length, 1);
    act(() => view.artwork()[0].props.onError());
    assert.equal(view.artwork().length, 0);
    await act(async () => { view.update({hidden: true}); });
    await act(async () => { view.update({hidden: false}); });
    assert.equal(view.artwork().length, 1);
});

test('a late artwork reply for a hidden gallery cannot replace newer thumbnails', async t => {
    const old = Promise.withResolvers();
    const previous = `${'a'.repeat(64)}.png`, next = `${'b'.repeat(64)}.png`;
    let calls = 0;
    const view = await gallery(t, {onChoose: assert.fail}, {
        loadArtwork: async () => ++calls === 1 ? old.promise : {'model-0.ldr': next}
    });
    await act(async () => { view.update({hidden: true}); });
    await act(async () => { view.update({hidden: false}); });
    await act(async () => { old.resolve({'model-0.ldr': previous}); await old.promise; });
    assert.equal(view.artwork()[0].props.src, galleryArtworkUrl(next));
});

test('an intersection queued behind a filter change cannot expand the new result batch', async t => {
    const view = await gallery(t, {onChoose: assert.fail});
    const old = view.observed[0];
    const search = view.searchInput().props.onChange;
    view.scroll.scrollTop = 500;
    act(() => {
        search({target: {value: 'Model'}});
        old([{isIntersecting: true}]);
    });
    assert.equal(view.scroll.scrollTop, 0);
    assert.deepEqual(view.cards().map(card => card.props['data-model']), models.slice(0, 24).map(model => model.file));
    act(() => view.observed.at(-1)([{isIntersecting: true}]));
    assert.equal(view.cards().length, 48);
});

test('resizing the gallery pane can append its next batch without waiting for IntersectionObserver', async t => {
    const view = await gallery(t, {onChoose: assert.fail});
    assert.equal(view.cards().length, 24);
    view.scroll.clientHeight = 2250;
    act(() => view.resizeObserved.at(-1)?.([]));
    assert.deepEqual(view.cards().map(card => card.props['data-model']), models.map(model => model.file));
});

test('an observer cleanup failure cannot disable the next filtered gallery', async t => {
    const view = await gallery(t, {onChoose: assert.fail}, {intersection: 'disconnect-error'});
    assert.doesNotThrow(() => view.search('Model 50'));
    assert.equal(view.status(), '1 model');
    assert.doesNotThrow(() => view.unmount());
});

test('the first open owns its card before focus can trigger another selection', async t => {
    const calls = [];
    const view = await gallery(t, {onChoose: async key => { calls.push(key); return false; }});
    const second = view.buttonByLabel('Open model: Model 1').props.onClick;
    let nested;
    const opening = view.start({focus() { nested = second({currentTarget: {focus() {}}}); }});
    await act(async () => { await opening; await nested; });
    assert.deepEqual(calls, ['model-0.ldr']);
});

test('closing the gallery from the focus event prevents the pending model from being opened', async t => {
    const calls = [];
    const view = await gallery(t, {onChoose: async key => { calls.push(key); return false; }});
    const closing = view.buttonByLabel('Close examples').props.onClick;
    const opening = view.start({focus: closing});
    await act(async () => { await opening; });
    assert.deepEqual(calls, []);
    assert.deepEqual(view.calls, ['close']);
});

for (const replacement of ['removed card', 'new program on the same card', 'blocked card']) {
    test(`an in-flight gallery open is cancelled when the catalogue has a ${replacement}`, async t => {
        const completion = Promise.withResolvers();
        let request;
        const view = await gallery(t, {onChoose(_key, _program, opening) { request = opening; return completion.promise; }});
        const opening = view.start();
        const latest = replacement === 'removed card' ? models.slice(1) : [{...models[0],
            ...(replacement === 'blocked card' ? {blocked: true} : {example: 'new.bw'})}, ...models.slice(1)];
        view.update({models: latest});
        const aborted = request.signal.aborted;
        await act(async () => { completion.resolve(true); await opening; });
        assert.equal(aborted, true);
        assert.deepEqual(view.calls, []);
        assert.notEqual(view.status(), 'Opening…');
    });
}

test('returning from a lesson restores loaded cards, scroll offset and the original trigger', async t => {
    const lessons = [];
    const view = await gallery(t, {onChoose: assert.fail, onLesson: key => lessons.push(key)});
    view.search('Model');
    act(() => view.observed.at(-1)([{isIntersecting: true}]));
    view.scroll.scrollTop = 650;
    const trigger = {focus: () => view.focused.push('lesson trigger')};
    act(() => view.buttonByLabel('Read lesson: Model 35').props.onClick({currentTarget: trigger}));
    view.update({hidden: true});
    view.scroll.scrollTop = 0;
    view.update({hidden: false});
    assert.equal(view.cards().length, 48);
    assert.equal(view.searchInput().props.value, 'Model');
    assert.equal(view.scroll.scrollTop, 650);
    assert.equal(view.focused.at(-1), 'lesson trigger');
    assert.deepEqual(lessons, ['model-35.ldr']);
});

test('returning from a lesson whose trigger was removed still restores the offset and search focus', async t => {
    const view = await gallery(t, {onChoose: assert.fail});
    view.scroll.scrollTop = 650;
    const trigger = {connected: true, focus: assert.fail};
    act(() => view.buttonByLabel('Read lesson: Model 0').props.onClick({currentTarget: trigger}));
    view.update({hidden: true});
    trigger.connected = false;
    view.scroll.scrollTop = 0;
    view.update({models: models.slice(1), hidden: false});
    assert.equal(view.scroll.scrollTop, 650);
    assert.equal(view.focused.at(-1), 'search');
});

test('entering a lesson blocks old gallery handlers before the parent commits the transition', async t => {
    const calls = [];
    const view = await gallery(t, {onChoose: async key => calls.push(key), onLesson: key => calls.push(key)});
    let opening;
    act(() => {
        view.buttonByLabel('Read lesson: Model 0').props.onClick({currentTarget: {focus() {}}});
        opening = view.buttonByLabel('Open model: Model 1').props.onClick({currentTarget: {focus() {}}});
    });
    await act(async () => { await opening; });
    assert.deepEqual(calls, ['model-0.ldr']);
});

test('a late image error from before a lesson cannot hide the retried thumbnail', async t => {
    const cover = `${'a'.repeat(64)}.png`;
    const view = await gallery(t, {onChoose: assert.fail}, {loadArtwork: async () => ({'model-0.ldr': cover})});
    const previousError = view.artwork()[0].props.onError;
    act(() => previousError());
    await act(async () => { view.update({hidden: true}); });
    await act(async () => { view.update({hidden: false}); });
    assert.equal(view.artwork().length, 1);
    act(() => previousError());
    assert.equal(view.artwork().length, 1);
});
