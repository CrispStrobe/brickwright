// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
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
)(React, gui('prop-types'), useEffect, useLayoutEffect, useMemo, useRef, useState,
    details, {}, EXAMPLE_TOPICS, filterModelExamples, visibleExampleModels, () => undefined, async () => ({}));

async function gallery(t, extra = {}) {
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
    const scroll = {scrollTop: 0, querySelectorAll: () => Array.from({length: 55}, () => ({
        querySelector: () => next
    }))};
    const observed = [];
    const Observer = class {
        constructor (callback) { observed.push(callback); }
        observe () {}
        disconnect () {}
    };
    if ('IntersectionObserver' in globalThis) t.mock.property(globalThis, 'IntersectionObserver', Observer);
    else {
        globalThis.IntersectionObserver = Observer;
        t.after(() => { delete globalThis.IntersectionObserver; });
    }
    const calls = [];
    const props = {models, locale: 'en', onClose: () => calls.push('close'), onLesson: () => {},
        ...extra};
    const render = patch => React.createElement(Gallery, {...props, ...patch});
    let view;
    await act(async () => {
        view = create(render(), {createNodeMock(element) {
            if (element.type === 'input' && element.props.type === 'search') return focus('search');
            switch (element.props['data-testid']) {
            case 'bw-sim-examples': return panel;
            case 'bw-sim-example-scroll': return scroll;
            default: return {};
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
    const start = () => {
        let launched;
        act(() => { launched = buttonByLabel('Open model + program: Model 0').props.onClick({currentTarget: focus('card')}); });
        return launched;
    };
    const key = (name, flags = {}) => {
        const event = {key: name, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; }, ...flags};
        act(() => dialog().props.onKeyDown(event));
        return event;
    };
    return {start, key, buttonByLabel, calls, focused, owner, last, observed, unmount,
        status: () => view.root.findByProps({role: 'status'}).props.children,
        search: text => act(() => view.root.findByProps({type: 'search'}).props.onChange({target: {value: text}})),
        alerts: () => view.root.findAllByProps({role: 'alert'}),
        cards: () => view.root.findAllByProps({'data-testid': 'bw-sim-example-card'}),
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
