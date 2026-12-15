// SPDX-License-Identifier: BSD-3-Clause
import test, {after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import fixture from './helpers/sim-lab-pane-ux.cjs';
import * as exampleBrowser from '../overlay/scratch-gui/src/lib/bw-sim/model/example-browser.js';
import {galleryArtworkUrl} from '../overlay/scratch-gui/src/lib/gallery-artwork.js';
const {gui, load, paneClass, css, texts, source} = fixture;
const React = gui('react'), jsdom = gui('jsdom');
const document = jsdom.JSDOM ? new jsdom.JSDOM('<!doctype html><body></body>', {url: 'http://localhost'}).window.document : jsdom.jsdom('<!doctype html><body></body>');
globalThis.window = document.defaultView; globalThis.document = document;
Object.defineProperty(globalThis, 'navigator', {value: window.navigator, configurable: true});
window.requestAnimationFrame = cb => setTimeout(cb, 0); window.cancelAnimationFrame = clearTimeout;
const channel = globalThis.MessageChannel; globalThis.MessageChannel = undefined;
const ReactDOM = gui('react-dom'), {act, Simulate} = gui('react-dom/test-utils'); globalThis.MessageChannel = channel;
let Notice = load('sim-lab-notice.jsx').default, Pane = paneClass(React, Notice);
after(() => window.close());
const sessionValues = new Map();
Object.defineProperty(window, 'sessionStorage', {configurable: true, value: {getItem: key => sessionValues.get(key) ?? null, setItem: (key,value) => sessionValues.set(key,String(value))}});
beforeEach(() => {
    sessionValues.clear();
    // Each test represents a fresh application session, including its in-memory fallback.
    Notice = load('sim-lab-notice.jsx').default; Pane = paneClass(React, Notice);
});
test('switching Robot Lab models releases each view and keeps one healthy renderer until teardown', () => {
    const pane = Object.create(Pane.prototype);
    const events = [];
    let contextLost = false;
    const renderer = {
        domElement: document.createElement('canvas'),
        getContext: () => ({isContextLost: () => contextLost}),
        dispose: () => events.push('renderer'),
        forceContextLoss: () => events.push('context')
    };
    pane.viewRenderer = renderer;
    for (let model = 0; model < 20; model++) {
        document.body.appendChild(renderer.domElement);
        pane.view = {dispose: () => events.push(model)};
        if (model === 19) pane.releaseView();
        else pane.releaseView(true);
        assert.equal(renderer.domElement.parentNode, null);
        assert.equal(pane.view, null);
        assert.equal(pane.viewRenderer, model === 19 ? null : renderer);
    }
    assert.deepEqual(events, [...Array.from({length: 20}, (_, index) => index), 'renderer', 'context']);

    contextLost = true;
    pane.viewRenderer = renderer;
    pane.releaseView(true);
    assert.equal(pane.viewRenderer, null);
    assert.equal(events.at(-1), 'renderer', 'do not force loss on a context WebKit has already lost');
});

function mount(kind, compact, locale) {
    const pane = Object.create(Pane.prototype);
    pane.state = {status: 'ready', blockers: [], issues: []}; pane.compact = () => compact;
    pane.itext = texts[locale]; pane.text = {issues: locale === 'de' ? 'Hinweise zu diesem Modell' : 'Notes about this model'};
    pane.partNameById = id => pane.partNames?.[id] || id;
    const box = document.createElement('div'); document.body.appendChild(box);
    return {box, pane, render(items) {pane.state[kind] = items; act(() => {ReactDOM.render(kind === 'blockers' ? pane.renderBlockers() : pane.renderIssues(), box);});},
        close() {act(() => {ReactDOM.unmountComponentAtNode(box);}); box.remove();}};
}
for (const kind of ['blockers', 'issues']) for (const compact of [true, false]) {
    test(`${kind} ${compact ? 'compact' : 'wide'}: initially visible, X retains DOM, dismissal survives refresh; new diagnostic types remain visible`, () => {
        const v = mount(kind, compact, 'de');
        try {
            const first = [{code: 'no-motor', message: 'Motor fehlt', parts: ['a']}]; v.render(first);
            const notice = v.box.firstChild, warning = notice.firstChild, close = notice.querySelector('button[data-testid$="-close"]');
            assert.equal(notice.hidden, false); assert.equal(close.type, 'button'); assert.match(close.getAttribute('aria-label'), /^Schließen:/);
            assert.equal(close.querySelector('span').getAttribute('aria-hidden'), 'true'); assert.equal([...notice.querySelectorAll('summary')].some(summary => summary.contains(close)), false);
            act(() => close.click()); assert.equal(notice.hidden, true); assert.equal(notice.firstChild, warning);
            v.render(JSON.parse(JSON.stringify(first))); assert.equal(notice.hidden, true);
            v.render([{...first[0], message: 'Anderer Motor fehlt'}]);
            assert.equal(notice.hidden, false, 'changed diagnostic text reappears even when its code is unchanged');
            act(() => close.click());
            v.render([{code: 'no-hub', message: 'Hub fehlt'}]);
            assert.equal(notice.hidden, false, 'a different diagnostic remains visible');
        } finally {v.close();}
    });
}
test('English close label and native focusable close control', () => {
    const v = mount('issues', false, 'en'); try {
        v.render([{code: 'no-hub'}]); const close = v.box.querySelector('button[data-testid$="-close"]'); close.focus();
        assert.equal(document.activeElement, close); assert.equal(close.tabIndex, 0); assert.equal(close.getAttribute('aria-label'), 'Close: Notes about this model');
    } finally {v.close();}
});
const loadGallery = (details, artwork = {}) => load('sim-lab-examples.jsx', {
    '../../lib/bw-sim/model/example-catalog.js': {MODEL_LESSONS: details},
    '../../lib/bw-sim/model/experimental-models.js': {EXPERIMENTAL_MODEL_DETAILS: {}},
    '../../lib/bw-sim/model/example-browser.js': exampleBrowser,
    '../../lib/gallery-artwork.js': {loadGalleryArtwork: async () => artwork, galleryArtworkUrl}
}).default;

test('the Robot Lab gallery fallback appends when its pane grows without a window resize', async () => {
    const models = Array.from({length: 26}, (_, index) => ({id: `model-${index}`, title: {en: `Model ${index}`}}));
    const previousObserver = window.IntersectionObserver;
    const previousResizeObserver = window.ResizeObserver;
    let gallery;
    let resize;
    const observed = new Set();
    let disconnected = false;
    window.IntersectionObserver = undefined;
    window.ResizeObserver = class {
        constructor(callback) { resize = callback; }
        observe(element) { observed.add(element); }
        disconnect() { disconnected = true; }
    };
    try {
        gallery = await galleryFixture({models});
        const scroll = gallery.box.querySelector('[data-testid="bw-sim-example-scroll"]');
        const cards = () => [...scroll.querySelectorAll('article')];
        let height = 300;
        Object.defineProperties(scroll, {
            clientHeight: {get: () => height},
            scrollHeight: {get: () => cards().length * 100}
        });
        assert.ok(observed.has(scroll), 'observe the inner scrolling region');
        act(() => resize());
        assert.equal(cards().length, 24);
        const firstCard = cards()[0];
        height = 2200;
        act(() => resize());
        assert.equal(cards().length, 26);
        assert.equal(cards()[0], firstCard);
        assert.equal(disconnected, true);
    } finally {
        gallery?.close();
        window.IntersectionObserver = previousObserver;
        window.ResizeObserver = previousResizeObserver;
    }
});

test('the Robot Lab gallery fallback keeps loading when the card grid shrinks without a scroll', async () => {
    const models = Array.from({length: 26}, (_, index) => ({id: `model-${index}`, title: {en: `Model ${index}`}}));
    const previousObserver = window.IntersectionObserver;
    const previousResizeObserver = window.ResizeObserver;
    let gallery;
    let resize;
    const observed = new Set();
    window.IntersectionObserver = undefined;
    window.ResizeObserver = class {
        constructor(callback) { resize = callback; }
        observe(element) { observed.add(element); }
        disconnect() {}
    };
    try {
        gallery = await galleryFixture({models});
        const scroll = gallery.box.querySelector('[data-testid="bw-sim-example-scroll"]');
        const cards = () => [...scroll.querySelectorAll('article')];
        const grid = cards()[0].parentElement;
        let rowHeight = 100;
        Object.defineProperties(scroll, {
            clientHeight: {value: 300},
            scrollHeight: {get: () => cards().length * rowHeight}
        });
        scroll.scrollTop = 1700;
        act(() => { scroll.dispatchEvent(new window.Event('scroll')); });
        assert.equal(cards().length, 24);

        // A missing cover collapses some grid rows while the dialog itself keeps its size.
        rowHeight = 90;
        act(() => { if (observed.has(grid)) resize(); });
        assert.equal(cards().length, 26);
        assert.equal(scroll.scrollTop, 1700);
    } finally {
        gallery?.close();
        window.IntersectionObserver = previousObserver;
        window.ResizeObserver = previousResizeObserver;
    }
});

for (const withObserver of [true, false]) test(`the Robot Lab gallery appends cards and resets filters ${withObserver ? 'with' : 'without'} an observer`, async () => {
    const models = Array.from({length: 26}, (_, index) => ({
        id: `model-${index}`,
        title: {en: index === 0 ? 'Alpha' : index === 25 ? 'Beta' : `Alpha Beta ${index}`}
    }));
    const details = Object.fromEntries(models.map(({id}) => [id, {
        topic: 'motion', description: {en: 'Test model'}, pieces: 2, motors: 0, hubs: []
    }]));
    const Gallery = loadGallery(details);
    const box = document.createElement('div');
    document.body.appendChild(box);
    const previousObserver = window.IntersectionObserver;
    let observe;
    window.IntersectionObserver = withObserver ? class {
        constructor(callback) { this.callback = callback; }
        observe(target) {
            observe = entries => this.callback(entries.map(entry => ({target, ...entry})));
        }
        disconnect() {}
    } : undefined;
    try {
        await act(async () => {
            ReactDOM.render(React.createElement(Gallery, {models, locale: 'en', onChoose() {}, onLesson() {}, onClose() {}}), box);
        });
        const scroll = box.querySelector('[data-testid="bw-sim-example-scroll"]');
        const cards = () => [...scroll.querySelectorAll('article')];
        Object.defineProperties(scroll, {
            clientHeight: {value: 300},
            scrollHeight: {get: () => cards().length * 100}
        });
        const scrollEvent = () => scroll.dispatchEvent(new window.Event('scroll'));
        const advance = () => act(() => {
            if (withObserver) observe([{isIntersecting: true}]);
            else {
                scroll.scrollTop = scroll.scrollHeight - scroll.clientHeight;
                scrollEvent();
            }
        });
        assert.equal(scroll.tabIndex, 0);
        assert.equal(scroll.getAttribute('aria-label'), 'Example results');
        scroll.focus();
        assert.equal(document.activeElement, scroll);
        act(() => { scrollEvent(); });
        assert.equal(cards().length, 24);
        const firstCard = cards()[0];
        advance();
        assert.equal(cards().length, 26);
        assert.equal(cards()[0], firstCard);
        assert.equal(document.activeElement, scroll);

        const search = box.querySelector('input[type="search"]');
        const filter = value => act(() => {
            search.value = value;
            Simulate.change(search);
        });
        filter('Alpha');
        const beforeFilterChange = observe;
        assert.equal(cards().length, 24);
        scroll.scrollTop = 500;
        filter('Beta');
        assert.equal(scroll.scrollTop, 0);
        assert.equal(cards()[0].getAttribute('data-model'), 'model-1');
        assert.equal(cards().length, 24);
        if (withObserver) {
            act(() => beforeFilterChange([{isIntersecting: true}]));
            assert.equal(cards().length, 24, 'a queued callback from the previous filter is ignored');
        }
        const tab = shiftKey => act(() => {
            document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown', {
                key: 'Tab', shiftKey, bubbles: true, cancelable: true
            }));
        });
        const last = cards().at(-1).querySelector('button:last-child');
        last.focus();
        tab(false);
        assert.equal(cards().length, 25);
        assert.equal(cards().at(-1).getAttribute('data-model'), 'model-25');
        assert.equal(document.activeElement, cards().at(-1).querySelector('button'));
        cards().at(-1).querySelector('button:last-child').focus();
        tab(false);
        assert.equal(document.activeElement, box.querySelector('[aria-label="Close examples"]'));
        tab(true);
        assert.equal(document.activeElement, cards().at(-1).querySelector('button:last-child'));
    } finally {
        act(() => { ReactDOM.unmountComponentAtNode(box); });
        box.remove();
        if (previousObserver === undefined) delete window.IntersectionObserver;
        else window.IntersectionObserver = previousObserver;
    }
});
const galleryFixture = async ({models, artwork, onChoose = () => {}, onLesson = () => {}, onClose = () => {}, locale = 'en'}) => {
    const details = Object.fromEntries(models.map(({id}) => [id, {
        topic: 'motion', description: {en: 'Test model'}, pieces: 2, motors: 0, hubs: []
    }]));
    const Gallery = loadGallery(details, artwork);
    const box = document.createElement('div');
    document.body.appendChild(box);
    const render = (hidden = false) => act(async () => {
        ReactDOM.render(React.createElement(Gallery, {models, locale, onChoose, onLesson, onClose, hidden}), box);
    });
    await render();
    return {box, render, close() {
        act(() => { ReactDOM.unmountComponentAtNode(box); });
        box.remove();
    }};
};

test('text typed before the gallery has settled still filters the Robot Lab examples', async () => {
    const ids = ['flywheel', 'clutch'];
    const Gallery = loadGallery(Object.fromEntries(ids.map(id => [id, {
        topic: 'motion', description: {en: 'Test model'}, pieces: 2, motors: 0, hubs: []
    }])));
    const box = document.createElement('div');
    document.body.appendChild(box);
    const cards = () => [...box.querySelectorAll('article')].map(card => card.getAttribute('data-model'));
    const setValue = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    try {
        // No act() around the first render: it would flush the passive effects, and the
        // keystrokes that got lost arrive in the moment before React does that itself.
        ReactDOM.render(React.createElement(Gallery, {models: ids.map(id => ({id, title: {en: id}})), locale: 'en',
            onChoose() {}, onLesson() {}, onClose() {}}), box);
        assert.deepEqual(cards(), ids);
        const search = box.querySelector('input[type="search"]');
        setValue.call(search, 'clutch');
        search.dispatchEvent(new window.Event('input', {bubbles: true}));
        await act(async () => {});
        assert.equal(search.value, 'clutch');
        assert.deepEqual(cards(), ['clutch']);
    } finally {
        act(() => { ReactDOM.unmountComponentAtNode(box); });
        box.remove();
    }
});

test('a failed Robot Lab gallery cover leaves its card usable and other covers visible', async () => {
    const models = ['first', 'second'].map(id => ({id, file: `${id}.ldr`, title: {en: id}}));
    const artwork = {'first.ldr': `${'a'.repeat(64)}.png`, 'second.ldr': `${'b'.repeat(64)}.png`};
    const opened = [];
    const gallery = await galleryFixture({models, artwork, onChoose: async key => { opened.push(key); }});
    try {
        const [first, second] = gallery.box.querySelectorAll('article');
        assert.ok(first.querySelector('img'));
        act(() => { Simulate.error(first.querySelector('img')); });
        assert.equal(first.querySelectorAll('img').length, 0);
        assert.ok(second.querySelector('img'));
        await act(async () => { Simulate.click(first.querySelector('button:last-child')); });
        assert.deepEqual(opened, ['first']);
        const search = gallery.box.querySelector('input[type="search"]');
        const searchFor = value => act(() => { search.value = value; Simulate.change(search); });
        searchFor('second');
        searchFor('');
        assert.equal(gallery.box.querySelector('[data-model="first"] img'), null);
        assert.ok(gallery.box.querySelector('[data-model="second"] img'));
    } finally { gallery.close(); }
});

test('returning from a Robot Lab lesson resumes the filtered batch and restores its trigger', async () => {
    const models = Array.from({length: 27}, (_, n) => ({
        id: `model-${n}`, title: {en: n ? `Match ${n}` : 'Excluded'}
    }));
    const lessons = [];
    const gallery = await galleryFixture({models, onLesson: key => lessons.push(key)});
    try {
        const search = gallery.box.querySelector('input[type="search"]');
        const scroll = gallery.box.querySelector('[data-testid="bw-sim-example-scroll"]');
        const cards = () => [...scroll.querySelectorAll('article')];
        Object.defineProperties(scroll, {
            clientHeight: {value: 300},
            scrollHeight: {get: () => cards().length * 100}
        });
        act(() => { search.value = 'Match'; Simulate.change(search); });
        act(() => {
            scroll.scrollTop = 2100;
            scroll.dispatchEvent(new window.Event('scroll'));
        });
        assert.equal(cards().length, 26);
        const lesson = cards().at(-1).querySelector('button');
        lesson.focus();
        act(() => { Simulate.click(lesson); });
        assert.deepEqual(lessons, ['model-26']);

        await gallery.render(true);
        assert.equal(gallery.box.firstElementChild.style.display, 'none');
        scroll.scrollTop = 0;
        document.activeElement?.blur();
        await gallery.render();
        assert.equal(search.value, 'Match');
        assert.equal(cards().length, 26);
        assert.equal(scroll.scrollTop, 2100);
        assert.ok(document.activeElement === lesson, 'return focus to the lesson button');
    } finally { gallery.close(); }
});

test('a gallery open is single-flight, keeps its trigger focus and permits retry', async () => {
    const models = [{id: 'first', title: {en: 'First'}}, {id: 'second', title: {en: 'Second'}, example: 'second.sb3'}];
    const calls = [];
    let complete;
    const v = await galleryFixture({models, onChoose: (...args) => {
        calls.push(args);
        return new Promise(resolve => { complete = resolve; });
    }, onLesson: () => calls.push('lesson'), onClose: () => calls.push('close')});
    try {
        const [first, second] = v.box.querySelectorAll('article button:last-child');
        const lesson = v.box.querySelector('article button');
        first.focus();
        act(() => {
            Simulate.click(first);
            Simulate.click(first);
            Simulate.click(second);
            Simulate.click(lesson);
        });
        assert.deepEqual(calls.map(args => args.slice(0, 2)), [['first', false]]);
        assert.ok(calls[0][2] instanceof AbortController);
        assert.equal(first.disabled, false);
        assert.equal(first.getAttribute('aria-disabled'), 'true');
        assert.equal(second.disabled, true);
        assert.equal(document.activeElement, first);
        act(() => { Simulate.click(first); });
        assert.equal(calls.length, 1);
        await act(async () => { complete(false); });
        assert.equal(first.hasAttribute('aria-disabled'), false);
        assert.equal(document.activeElement, first);
        act(() => { Simulate.click(first); });
        assert.deepEqual(calls.map(args => args.slice(0, 2)), [['first', false], ['first', false]]);
        await act(async () => { complete(false); });
        act(() => { Simulate.click(second); });
        assert.deepEqual(calls.at(-1).slice(0, 2), ['second', true]);
        await act(async () => { complete(false); });
    } finally { v.close(); }
});

test('a gallery open rejected without an Error presents localized feedback and keeps retry available', async () => {
    const v = await galleryFixture({models: [{id: 'failed', title: {en: 'Failed'}}], locale: 'de',
        onChoose: async () => { throw null; }});
    try {
        const button = v.box.querySelector('article button:last-child');
        button.focus();
        await act(async () => { Simulate.click(button); });
        assert.equal(v.box.querySelector('[role="alert"]').textContent, 'Das Beispiel konnte nicht geöffnet werden.');
        assert.equal(button.hasAttribute('aria-disabled'), false);
        assert.equal(document.activeElement, button);
    } finally { v.close(); }
});

test('the experimental filter counts only additional examples and disappears when none are hidden', async () => {
    const models = [{id: 'curated', title: {en: 'Curated'}},
        {id: 'checked', title: {en: 'Checked'}, experimental: true, simulationChecked: true}];
    const v = await galleryFixture({models: [...models, {id: 'unchecked', title: {en: 'Unchecked'}, experimental: true}]});
    try {
        const toggle = v.box.querySelector('input[type="checkbox"]');
        assert.match(toggle.parentNode.textContent, /Include experimental \(1\)/);
        assert.equal(v.box.querySelectorAll('article').length, 2);
        act(() => { toggle.checked = true; Simulate.change(toggle); });
        assert.equal(v.box.querySelectorAll('article').length, 3);
    } finally { v.close(); }
    const w = await galleryFixture({models});
    try { assert.equal(w.box.querySelector('input[type="checkbox"]'), null); }
    finally { w.close(); }
});

test('pane root uses scoped CSS selection guard with native editable exceptions, no drag event guard', () => {
    assert.match(source, /ref=\{this.root\} className=\{paneStyles.root\}/);
    assert.match(css, /\.root\s*\{[^}]*-webkit-user-select:\s*none;[^}]*user-select:\s*none;/);
    assert.match(css, /\.root input,[\s\S]*\.root textarea,[\s\S]*contenteditable[\s\S]*user-select:\s*text/);
});

for (const kind of ['blockers', 'issues']) test(`${kind}: same-content dismissal survives remount; changed text reappears`, () => {
    const first = mount(kind, true, 'de'); first.render([{code: 'no-motor', message: 'Motor fehlt'}]);
    act(() => first.box.querySelector('button[data-testid$="-close"]').click()); first.close();
    const second = mount(kind, true, 'de');
    try {
        second.render([{code: 'no-motor', message: 'Motor fehlt'}]);
        assert.equal(second.box.firstChild.hidden, true);
        second.render([{code: 'no-motor', message: 'Anderer Motor fehlt'}]);
        assert.equal(second.box.firstChild.hidden, false);
        act(() => second.box.querySelector('button[data-testid$="-close"]').click());
        second.render([]); second.render([{code: 'no-motor', message: 'Anderer Motor fehlt'}]);
        assert.equal(second.box.firstChild.hidden, true);
        second.render([{code: 'no-hub'}]); assert.equal(second.box.firstChild.hidden, false);
        act(() => second.box.querySelector('button[data-testid$="-close"]').click());
        second.render([{code: 'no-motor', message: 'Motor fehlt'}]);
        assert.equal(second.box.firstChild.hidden, true, 'earlier dismissed content remains hidden after another dismissal');
    } finally {second.close();}
});

for (const kind of ['blockers', 'issues']) test(`${kind}: actual translated sentence and part label changes restore visibility`, () => {
    const v = mount(kind, false, 'en'), items = [{code: 'motor-without-port', parts: ['motor']}];
    try {
        v.pane.partNames = {motor: 'First motor'}; v.render(items);
        const firstSentence = v.box.querySelector('[data-testid="bw-sim-lab-issue"]').textContent;
        act(() => v.box.querySelector('button[data-testid$="-close"]').click());
        v.pane.partNames.motor = 'Renamed motor'; v.render(items);
        assert.notEqual(v.box.querySelector('[data-testid="bw-sim-lab-issue"]').textContent, firstSentence);
        assert.equal(v.box.firstChild.hidden, false, 'part display name changed');
        act(() => v.box.querySelector('button[data-testid$="-close"]').click());
        v.pane.itext = texts.de; v.pane.text.issues = 'Hinweise zu diesem Modell'; v.render(items);
        assert.equal(v.box.firstChild.hidden, false, 'localized warning text changed');
        act(() => v.box.querySelector('button[data-testid$="-close"]').click());
        v.render(items); assert.equal(v.box.firstChild.hidden, true);
    } finally {v.close();}
});

test('all dismissed content survives remount beyond 32 entries and 4096 characters', () => {
    const v = mount('issues', false, 'en');
    for (let n = 0; n < 40; n++) {
        v.render([{code: `warning-${n}`, message: 'x'.repeat(5000)}]); act(() => v.box.querySelector('button[data-testid$="-close"]').click());
    }
    v.close();
    const stored = JSON.parse(sessionValues.get('bw-robot-dismissed-notice:bw-sim-lab-issues'));
    assert.equal(stored.length, 40);
    const next = mount('issues', false, 'en');
    try {
        next.render([{code: 'warning-0', message: 'x'.repeat(5000)}]); assert.equal(next.box.firstChild.hidden, true);
        next.render([{code: 'new-warning'}]); assert.equal(next.box.firstChild.hidden, false);
    } finally {next.close();}
});

test('unavailable session storage preserves in-memory dismissal history', () => {
    const storage = window.sessionStorage;
    Object.defineProperty(window, 'sessionStorage', {configurable: true, value: {
        getItem() {throw new Error('storage unavailable');}, setItem() {throw new Error('quota exceeded');}
    }});
    const v = mount('issues', false, 'en');
    try {
        v.render([{code: 'first'}]); act(() => v.box.querySelector('button[data-testid$="-close"]').click());
        v.render([{code: 'second'}]); assert.equal(v.box.firstChild.hidden, false);
        act(() => v.box.querySelector('button[data-testid$="-close"]').click());
        v.render([{code: 'first'}]); assert.equal(v.box.firstChild.hidden, true);
        v.close();
        const remounted = mount('issues', false, 'en');
        try {
            remounted.render([{code: 'first'}]); assert.equal(remounted.box.firstChild.hidden, true);
            remounted.render([{code: 'third'}]); assert.equal(remounted.box.firstChild.hidden, false);
        } finally {remounted.close();}
    } finally {
        v.close(); Object.defineProperty(window, 'sessionStorage', {configurable: true, value: storage});
    }
});

test('the challenges pane exposes progress and announces a result in the existing status region', () => {
    const Challenges = load('sim-lab-challenges.jsx').default;
    const box = document.createElement('div');
    document.body.appendChild(box);
    const challenge = {id: 'oval-lap', title: 'One lap', goal: 'Follow the line'};
    const text = {challengesTitle: 'Challenges', challengeProgress: 'Challenge progress',
        challengeStars: '{n} of 3 stars', challengeTime: '{s} s', challengeWhy: {timeUp: 'Time is up.'}};
    const render = result => act(() => { ReactDOM.render(React.createElement(Challenges, {text, challenges: [challenge],
        active: {id: challenge.id, result, measureText: '12.3 s'}, onClose() {}, onStart() {}}), box); });
    try {
        render({status: 'running', progress: 0.42, timeS: 8});
        const progress = box.querySelector('[role="progressbar"]');
        assert.equal(progress.getAttribute('aria-valuenow'), '42');
        assert.equal(progress.getAttribute('aria-label'), 'Challenge progress');
        const status = box.querySelector('[role="status"]');
        assert.equal(status.textContent, '');
        render({status: 'done', progress: 1, stars: 3});
        assert.equal(box.querySelector('[role="progressbar"]'), null);
        assert.equal(box.querySelector('[role="status"]'), status);
        assert.equal(status.querySelector('[role="img"]').getAttribute('aria-label'), '3 of 3 stars');
        assert.match(status.textContent, /12.3 s/);
        render({status: 'failed', why: 'timeUp'});
        assert.equal(status.textContent, 'Time is up.');
    } finally {
        act(() => { ReactDOM.unmountComponentAtNode(box); });
        box.remove();
    }
});

test('returning to the gallery without a lesson trigger focuses search', async () => {
    const gallery = await galleryFixture({models: [{id: 'first', title: {en: 'First'}}]});
    const outside = document.body.appendChild(document.createElement('button'));
    try {
        await gallery.render(true);
        outside.focus();
        assert.equal(document.activeElement, outside);
        await gallery.render();
        assert.equal(document.activeElement, gallery.box.querySelector('input[type="search"]'));
    } finally { gallery.close(); outside.remove(); }
});

test('Tab restores gallery focus when focus moved outside the visible modal', async () => {
    const gallery = await galleryFixture({models: [{id: 'first', title: {en: 'First'}}]});
    const outside = document.body.appendChild(document.createElement('button'));
    try {
        outside.focus();
        outside.dispatchEvent(new window.KeyboardEvent('keydown', {key: 'Tab', bubbles: true, cancelable: true}));
        assert.equal(document.activeElement, gallery.box.querySelector('input[type="search"]'));
        await gallery.render(true);
        outside.focus();
        outside.dispatchEvent(new window.KeyboardEvent('keydown', {key: 'Tab', bubbles: true, cancelable: true}));
        assert.equal(document.activeElement, outside);
    } finally { gallery.close(); outside.remove(); }
});

test('activating a gallery model moves focus to the loading button without a pointer focus event', async () => {
    const pending = Promise.withResolvers();
    const gallery = await galleryFixture({models: [{id: 'first', title: {en: 'First'}}], onChoose: () => pending.promise});
    try {
        const button = gallery.box.querySelector('article button:last-child');
        const close = gallery.box.querySelector('header button');
        close.focus();
        assert.equal(document.activeElement, close);
        act(() => { Simulate.click(button); });
        assert.equal(close.disabled, false);
        assert.equal(close.getAttribute('aria-label'), 'Cancel opening and close examples');
        assert.equal(document.activeElement, button);
        await act(async () => { pending.resolve(false); });
    } finally { gallery.close(); }
});

test('filtering clears a previous model error from the new search results', async () => {
    const gallery = await galleryFixture({models: [{id: 'first', title: {en: 'First'}}, {id: 'second', title: {en: 'Second'}}],
        onChoose: async () => { throw Error('First model failed'); }});
    try {
        await act(async () => { Simulate.click(gallery.box.querySelector('[data-model="first"] button:last-child')); });
        assert.match(gallery.box.querySelector('[role="alert"]').textContent, /First model failed/);
        const search = gallery.box.querySelector('input[type="search"]');
        act(() => { Simulate.change(search, {target: {value: 'second'}}); });
        assert.equal(gallery.box.querySelector('[role="alert"]'), null);
        assert.equal(gallery.box.querySelectorAll('article').length, 1);
        assert.equal(gallery.box.querySelector('article').getAttribute('data-model'), 'second');
    } finally { gallery.close(); }
});

test('the challenges list displays the best result beside its stars', () => {
    const Challenges = load('sim-lab-challenges.jsx').default;
    const box = document.createElement('div');
    document.body.appendChild(box);
    const text = {challengesTitle: 'Challenges', challengeBest: 'Best: {n} of 3 stars, {text}', challengeStart: 'Start'};
    try {
        act(() => {
            ReactDOM.render(React.createElement(Challenges, {
                text, challenges: [{id: 'oval-lap', title: 'One lap', mat: 'Line Oval', best: {stars: 3, text: '12.3 s'}}], onStart() {}, onClose() {}
            }), box);
        });
        const challenge = box.querySelector('[data-testid="bw-sim-lab-challenge-oval-lap"]');
        assert.match(challenge.textContent, /12\.3 s/);
        assert.equal(challenge.querySelector('[role="img"]').getAttribute('aria-label'), 'Best: 3 of 3 stars, 12.3 s');
    } finally {
        act(() => { ReactDOM.unmountComponentAtNode(box); });
        box.remove();
    }
});
