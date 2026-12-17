// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import {requestExampleHandoff} from '../overlay/scratch-gui/src/lib/example-bench.js';

const base = new URL('../overlay/scratch-gui/src/components/gui/', import.meta.url);
const read = name => readFileSync(new URL(name, base), 'utf8');
const gui = read('gui.jsx');
const journeys = JSON.parse(read('starter-journeys.json'));
const [circuit, board] = journeys;

function deferred () {
    let resolve;
    const promise = new Promise(settle => { resolve = settle; });
    return {promise, resolve};
}

function guiFixture ({receive = true, cad = async () => true, cadAvailable = true} = {}) {
    const host = new EventTarget();
    const cleanups = [];
    const storage = new Map();
    const events = [], tabs = [], calls = [];
    const state = {};
    const set = key => value => { state[key] = value; };
    const register = effect => { cleanups.push(effect()); };
    const dependencies = {
        React: {useEffect: register, useLayoutEffect: register, useCallback: callback => callback},
        props: {vm: {}, intl: {locale: 'en'}, onActivateTab: tab => tabs.push(tab)},
        starterRequest: {current: null},
        requestExampleHandoff,
        localStorage: {getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value)},
        window: host, CustomEvent, STARTER_COMPLETE_KEY: 'complete',
        lessonCatalog: {lessons: [{id: 'walkthrough', journeyId: 'circuit'}]},
        recordStarterEvent: (kind, id) => events.push([kind, id]),
        setStarterOpen: set('open'), setStarterBusy: set('busy'), setStarterError: set('error'),
        setActiveLessonId: set('lesson'), setLessonInitialEvent: set('initial'), setLessonsOpen: set('lessonsOpen'),
        setRobotLabWanted: set('robots'), setCadPreference: set('cadPreference'), setCadWanted: set('cad'),
        setCircuitView: set('rightView'),
        robotLabIndex: 5, cadTabIndex: 6,
        process: {env: {BW_ENABLE_CAD: cadAvailable}},
        loadCadModule: async () => ({openCadRobotProject: cad})
    };
    const stateStart = gui.indexOf(gui.includes('const retireStarter =') ? 'const retireStarter =' : 'const closeStarter =');
    const stateEnd = gui.indexOf('// Other surfaces can open', stateStart);
    const launchStart = gui.indexOf(gui.includes('const openCadJourney =') ? 'const openCadJourney =' : 'const chooseStarter =');
    const launchEnd = gui.indexOf('React.useEffect(() => {\n        const openLessonProject', launchStart);
    assert.ok(stateStart >= 0 && stateEnd > stateStart && launchStart >= 0 && launchEnd > launchStart);
    const launch = gui.slice(launchStart, launchEnd).replace(
        /import\(\/\* webpackChunkName: "cad-robot-projects" \*\/\s*'\.\.\/\.\.\/lib\/bw-cad-robot-projects\.js'\)/g,
        'loadCadModule()'
    );
    const handlers = new Function(...Object.keys(dependencies),
        `${gui.slice(stateStart, stateEnd)}\n${launch}\nreturn {chooseStarter, closeStarter};`)(...Object.values(dependencies));
    if (receive) host.addEventListener('bw-start-journey', event => { event.preventDefault(); calls.push(event.detail); });
    return {host, storage, state, events, tabs, calls, ...handlers,
        close () { for (const cleanup of cleanups.reverse()) cleanup?.(); },
        event (type, detail) { host.dispatchEvent(new CustomEvent(type, {detail})); }};
}

test('foreign project results leave Getting Started and first-run storage alone', () => {
    const f = guiFixture();
    f.event('bw-starter-result', {journeyId: 'code-example:cp1', ok: true});
    assert.equal(f.state.open, true);
    assert.equal(f.storage.has('complete'), false);
    assert.deepEqual(f.events, []);
});

test('lesson results are still forwarded without releasing a busy starter request', async () => {
    const f = guiFixture();
    const relayed = [];
    f.host.addEventListener('bw-lesson-project-result', ({detail}) => relayed.push(detail));
    const pending = f.chooseStarter(circuit);
    const lesson = {journeyId: 'lesson:signals:3', ok: true};
    f.event('bw-starter-result', lesson);
    f.event('bw-starter-result', {journeyId: 'code-example:another-project', ok: false, error: 'foreign'});
    assert.deepEqual(relayed, [lesson]);
    assert.equal(f.state.busy, true);
    assert.equal(f.state.error, '');
    f.calls[0].onResult({ok: true});
    await pending;
    assert.equal(f.state.open, false);
    assert.equal(f.state.lesson, 'walkthrough');
});

test('a duplicate click or Settings reopen cannot start another project while one is loading', async () => {
    const f = guiFixture();
    const pending = f.chooseStarter(circuit);
    f.event('bw-open-getting-started');
    await f.chooseStarter(board);
    assert.equal(f.state.busy, true);
    assert.equal(f.calls.length, 1);
    f.calls[0].onResult({ok: false, cancelled: true});
    await pending;
    assert.equal(f.state.error, 'cancelled');
    const retry = f.chooseStarter(board);
    assert.equal(f.calls.length, 2);
    f.calls[1].onResult({ok: true});
    await retry;
    assert.equal(f.storage.get('complete'), '1');
});

test('a starter without a Circuit receiver stops waiting and allows retry', async () => {
    const f = guiFixture({receive: false});
    await f.chooseStarter(circuit);
    assert.equal(f.state.open, true);
    assert.equal(f.state.busy, false);
    assert.equal(f.state.error, 'failed');
    assert.deepEqual(f.tabs, []);
});

test('refusing a project leaves the current editor selected', async () => {
    const f = guiFixture();
    const pending = f.chooseStarter(circuit);
    assert.deepEqual(f.tabs, []);
    f.calls[0].onResult({ok: false, error: 'invalid example'});
    await pending;
    assert.deepEqual(f.tabs, []);
    assert.equal(f.state.error, 'invalid example');
    assert.equal(f.storage.has('complete'), false);
});

test('dismissing Getting Started retires its outstanding load and ignores its eventual reply', async () => {
    const f = guiFixture();
    const pending = f.chooseStarter(circuit);
    f.closeStarter();
    assert.equal(f.calls[0].signal.aborted, true);
    f.calls[0].onResult({ok: true});
    await pending;
    assert.deepEqual(f.events, [['dismissed', undefined]]);
    assert.equal(f.state.lesson, undefined);
});

test('unmounting retires a starter load without writing completion', async () => {
    const f = guiFixture();
    const pending = f.chooseStarter(circuit);
    f.close();
    assert.equal(f.calls[0].signal.aborted, true);
    await pending;
    assert.equal(f.storage.has('complete'), false);
});

test('a failed Circuit editor settles its own pending starter and ignores a late success', async () => {
    const f = guiFixture();
    const pending = f.chooseStarter(circuit);
    f.event('bw-editor-error', {name: 'Code', message: 'unrelated'});
    assert.equal(f.state.busy, true);
    f.event('bw-editor-error', {name: 'Circuit', message: 'designer failed'});
    assert.equal(f.calls[0].signal.aborted, true);
    f.calls[0].onResult({ok: true});
    await pending;
    assert.equal(f.state.open, true);
    assert.equal(f.state.error, 'designer failed');
    assert.equal(f.storage.has('complete'), false);
});

test('a CAD starter declined in the native prompt does not enable CAD or switch the editor', async () => {
    const f = guiFixture({cad: async () => false});
    await f.chooseStarter(journeys.find(journey => journey.action === 'cad-robot'));
    assert.equal(f.state.error, 'cancelled');
    assert.equal(f.state.cad, undefined);
    assert.deepEqual(f.tabs, []);
});

test('opening a CAD example from Code docks it next to Code without completing onboarding', async () => {
    const f = guiFixture();
    const answer = deferred();
    f.event('bw-open-cad-code-example', {id: 'robot-tt-rover', onResult: answer.resolve});
    const result = await Promise.race([answer.promise, new Promise(resolve => setImmediate(() => resolve(null)))]);
    assert.deepEqual(result, {ok: true});
    assert.deepEqual(f.tabs, []);
    assert.deepEqual(f.state.rightView, {fullWidth: true, dock: 'cad'});
    assert.equal(f.storage.has('complete'), false);
    assert.equal(f.state.open, true);
});

const require = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = require('react');
const {act, create} = require('react-test-renderer');
const {code} = require('@babel/core').transformSync(read('starter-journeys.jsx'), {
    filename: 'starter-journeys.jsx', babelrc: false, configFile: false,
    presets: [[require.resolve('@babel/preset-react'), {runtime: 'classic'}]],
    plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')]
});
const exports = {};
new Function('require', 'exports', code)(name => {
    if (name.endsWith('.json')) return journeys;
    if (name.endsWith('.css')) return {};
    return require(name);
}, exports);

function dialogFixture (t) {
    const focusCalls = [];
    const document = {body: {}};
    const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
    Object.defineProperty(globalThis, 'document', {configurable: true, value: document});
    const control = name => ({isConnected: true, disabled: false, focus () {
        focusCalls.push(name);
        document.activeElement = this;
    }});
    const opener = control('opener');
    const first = control('first');
    const card = control('card');
    const last = control('last');
    const list = [first, card, last];
    document.activeElement = opener;
    const dialog = Object.assign(new EventTarget(), control('dialog'), {ownerDocument: document, querySelectorAll: () =>
        list.filter(item => !item.disabled), contains: item => item === dialog || list.includes(item)});
    let props = {busy: false, onChoose () {}, onClose () { focusCalls.push('close'); }, locale: 'de'};
    const element = () => React.createElement(exports.default, props);
    let draw;
    let mounted = true;
    const unmount = () => {
        if (mounted && draw) act(() => draw.unmount());
        mounted = false;
    };
    t.after(() => {
        try {
            unmount();
        } finally {
            if (original) Object.defineProperty(globalThis, 'document', original);
            else delete globalThis.document;
        }
    });
    act(() => { draw = create(element(), {createNodeMock: item => item.type === 'section' ? dialog : {}}); });
    const section = () => draw.root.findByType('section');
    return {draw, focusCalls, document, opener, first, card, last, dialog, unmount,
        update (patch) {
            props = {...props, ...patch};
            for (const item of list) item.disabled = props.busy;
            act(() => draw.update(element()));
        },
        focusCard () {
            card.focus();
            section().props.onFocus?.({target: card});
        },
        key (key, options = {}) {
            const event = Object.assign(new Event('keydown', {cancelable: true}), {key, ...options});
            act(() => {
                const handle = section().props.onKeyDown;
                if (handle) handle(event);
                else dialog.dispatchEvent(event);
            });
            return event.defaultPrevented;
        }};
}

test('the starter dialog restores the original toolbar focus when dismissed', t => {
    const f = dialogFixture(t);
    assert.equal(f.document.activeElement, f.first);
    f.unmount();
    assert.equal(f.document.activeElement, f.opener);
});

test('the starter does not steal focus already placed in another editor when it unmounts', t => {
    const f = dialogFixture(t);
    const editor = {};
    f.document.activeElement = editor;
    f.unmount();
    assert.equal(f.document.activeElement, editor);
});

test('a busy starter keeps Tab inside the modal and returns focus to the selected card on retry', t => {
    const f = dialogFixture(t);
    f.focusCard();
    f.update({busy: true});
    assert.equal(f.document.activeElement, f.dialog);
    assert.equal(f.key('Tab'), true);
    assert.equal(f.document.activeElement, f.dialog);
    assert.equal(f.key('Escape'), true);
    assert.ok(!f.focusCalls.includes('close'));
    f.update({busy: false, error: 'failed'});
    assert.equal(f.document.activeElement, f.card);
});

test('Tab wraps both ends of the starter dialog and recovers when focus was lost', t => {
    const f = dialogFixture(t);
    assert.equal(f.key('Tab', {shiftKey: true}), true);
    assert.equal(f.document.activeElement, f.last);
    assert.equal(f.key('Tab'), true);
    assert.equal(f.document.activeElement, f.first);
    f.document.activeElement = f.document.body;
    assert.equal(f.key('Tab'), true);
    assert.equal(f.document.activeElement, f.first);
});

test('the starter modal leaves IME Escape and keyboard shortcuts alone', t => {
    const f = dialogFixture(t);
    assert.equal(f.key('Escape', {isComposing: true}), false);
    assert.equal(f.key('Escape', {metaKey: true}), false);
    assert.equal(f.key('Escape', {repeat: true}), true);
    assert.ok(!f.focusCalls.includes('close'));
    assert.equal(f.key('Escape'), true);
    assert.equal(f.focusCalls.at(-1), 'close');
});

test('starter fallback failures and cancellations are announced in German', t => {
    const f = dialogFixture(t);
    const status = () => f.draw.root.findByProps({role: 'status'}).props.children;
    f.update({error: 'failed'});
    assert.match(status(), /konnte nicht geöffnet werden/);
    f.update({error: 'cancelled'});
    assert.match(status(), /abgebrochen/);
});
