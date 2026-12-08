// SPDX-License-Identifier: BSD-3-Clause
import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const requireGui = createRequire(process.env.BW_INTEGRATED_ROOT ?
    pathToFileURL(resolve(process.env.BW_INTEGRATED_ROOT, 'package.json')) :
    new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = requireGui('react'), babel = requireGui('@babel/core'), jsdom = requireGui('jsdom');
const document = jsdom.JSDOM ? new jsdom.JSDOM('<!doctype html><body></body>').window.document : jsdom.jsdom('<!doctype html><body></body>');
globalThis.window = document.defaultView;
globalThis.document = document;
Object.defineProperty(globalThis, 'navigator', {value: window.navigator, configurable: true});
window.requestAnimationFrame = callback => setTimeout(callback, 0);
window.cancelAnimationFrame = clearTimeout;
const messageChannel = globalThis.MessageChannel;
globalThis.MessageChannel = undefined;
const ReactDOM = requireGui('react-dom'), {act, Simulate} = requireGui('react-dom/test-utils');
globalThis.MessageChannel = messageChannel;
after(() => window.close());

// Compile the real palette and its info component; only catalogue I/O is controlled.
const component = filename => {
    const source = readFileSync(new URL(`../overlay/scratch-gui/src/components/tw-pseudocode/${filename}`, import.meta.url), 'utf8');
    const code = babel.transformSync(source, {filename, babelrc: false, configFile: false,
        presets: [requireGui.resolve('@babel/preset-react')],
        plugins: [requireGui.resolve('@babel/plugin-transform-modules-commonjs')]}).code;
    const module = {exports: {}};
    const require = name => name === './sim-lab-info.jsx' ? component('sim-lab-info.jsx') : requireGui(name);
    new Function('require', 'module', 'exports', code)(require, module, module.exports);
    return module.exports;
};
const Palette = component('sim-lab-palette.jsx').default;
const deferred = () => {
    let resolve, reject;
    const promise = new Promise((yes, no) => {resolve = yes; reject = no;});
    return {promise, resolve, reject};
};
const mount = (props = {}) => {
    const requests = [], container = document.createElement('div');
    document.body.appendChild(container);
    let instance;
    act(() => {instance = ReactDOM.render(React.createElement(Palette, {
        locale: 'en', recent: [], thumbs: new Map(), requestThumb () {},
        text: {parts: 'Parts', helpParts: 'Help', paletteHelp: 'Choose parts', search: 'Search',
            catalogueOpen: 'Open catalogue', catalogueTitle: 'Catalogue', catalogueBack: 'Back',
            catalogueLoading: 'Loading catalogue', catalogueRetry: 'Retry catalogue', catalogueUnavailable: 'Catalogue unavailable: {error}',
            catalogueAbout: '{total} catalogue parts', catalogueAdded: 'Added {name}'},
        lib: {CATALOG: new Map(), CATALOGUE_PARTS: true, paletteFrom: () => [],
            searchCatalogue: () => ({results: [], total: 0})},
        onOpenCatalogue () {const request = deferred(); requests.push(request); return request.promise;},
        ...props
    }), container);});
    return {container, requests, instance,
        click (id) {act(() => Simulate.click(container.querySelector(`[data-testid="${id}"]`)));},
        status () {return [...container.querySelectorAll('[role="status"]')].map(el => el.textContent);},
        async finish (index, error) {
            await act(async () => {error ? requests[index].reject(new Error(error)) : requests[index].resolve([]);});
        },
        close () {act(() => {ReactDOM.unmountComponentAtNode(container);}); container.remove();}};
};

test('reopening a failed catalogue reports loading while its retry is pending, then shows the result', async () => {
    const view = mount();
    try {
        view.click('bw-sim-lab-catalogue-open');
        assert.deepEqual(view.status(), ['Loading catalogue']);
        await view.finish(0, 'Offline');
        assert.deepEqual(view.status(), ['Catalogue unavailable: Offline']);
        view.click('bw-sim-lab-catalogue-back');
        view.click('bw-sim-lab-catalogue-open');
        assert.equal(view.requests.length, 2);
        assert.deepEqual(view.status(), ['Loading catalogue']);
        await view.finish(1);
        assert.deepEqual(view.status(), []);
        assert.match(view.container.textContent, /0 catalogue parts/);
    } finally {view.close();}
});

test('a failed retry reports the new error; a successful cached catalogue opens without another request', async () => {
    const view = mount();
    try {
        view.click('bw-sim-lab-catalogue-open');
        await view.finish(0, 'First failure');
        view.click('bw-sim-lab-catalogue-back');
        view.click('bw-sim-lab-catalogue-open');
        await view.finish(1, 'Retry failed');
        assert.deepEqual(view.status(), ['Catalogue unavailable: Retry failed']);
        view.click('bw-sim-lab-catalogue-back');
        view.click('bw-sim-lab-catalogue-open');
        await view.finish(2);
        view.click('bw-sim-lab-catalogue-back');
        view.click('bw-sim-lab-catalogue-open');
        assert.equal(view.requests.length, 3);
        assert.deepEqual(view.status(), []);
        assert.match(view.container.textContent, /0 catalogue parts/);
    } finally {view.close();}
});

test('closing and reopening a pending catalogue reuses its request', async () => {
    const view = mount();
    try {
        view.click('bw-sim-lab-catalogue-open');
        view.click('bw-sim-lab-catalogue-back');
        view.click('bw-sim-lab-catalogue-open');
        assert.equal(view.requests.length, 1);
        assert.deepEqual(view.status(), ['Loading catalogue']);
        await view.finish(0, 'Still offline');
        assert.deepEqual(view.status(), ['Catalogue unavailable: Still offline']);
    } finally {view.close();}
});

test('catalogue previews observe the palette scroll container', () => {
    const root = {};
    const row = {dataset: {part: 'beam.dat'}};
    let options;
    const previous = globalThis.IntersectionObserver;
    globalThis.IntersectionObserver = class {
        constructor(_callback, settings) { options = settings; }
        observe() {}
    };
    try {
        const palette = new Palette({onCataloguePreview() {}});
        palette.scroller.current = root;
        palette.observeRow(row);
        assert.equal(options.root, root);
    } finally { globalThis.IntersectionObserver = previous; }
});

for (const withObserver of [false, true]) {
    test(`the catalogue sweep uses the correct thumbnail path ${withObserver ? 'with' : 'without'} an observer`, () => {
        const previous = globalThis.IntersectionObserver;
        globalThis.IntersectionObserver = withObserver ? class {} : undefined;
        try {
            const calls = [];
            const row = (part, top) => ({dataset: {part}, closest: () => null,
                getBoundingClientRect: () => ({top, bottom: top + 20, height: 20})});
            const palette = new Palette({thumbs: new Map(), requestThumb: part => calls.push(['palette', part]),
                onCataloguePreview() {}});
            palette.state.catalogue = true;
            palette.scroller.current = {getBoundingClientRect: () => ({top: 0, bottom: 100}),
                querySelectorAll: () => [row('near.dat', 120), row('far.dat', 700)]};
            palette.preview = part => calls.push(['catalogue', part]);
            palette.sweep();
            assert.deepEqual(calls, withObserver ? [] : [['catalogue', 'near.dat']]);
        } finally { globalThis.IntersectionObserver = previous; }
    });
}

test('a catalogue row requests just one preview when observers fire in the same update', async () => {
    const gate = deferred();
    let requests = 0;
    const view = mount({onCataloguePreview() { requests++; return gate.promise; }});
    try {
        view.click('bw-sim-lab-catalogue-open');
        await view.finish(0);
        act(() => {
            view.instance.preview('beam.dat');
            view.instance.preview('beam.dat');
        });
        await act(async () => { gate.resolve('picture'); });
        assert.equal(requests, 1);
        assert.equal(view.instance.state.catThumbs.get('beam.dat'), 'picture');
    } finally { view.close(); }
});

for (const reopen of [true, false]) test(`a part added from a ${reopen ? 'previous' : 'current'} catalogue visit updates the correct view`, async () => {
    const gate = deferred();
    const view = mount({onAddCatalogPart: () => gate.promise});
    try {
        view.click('bw-sim-lab-catalogue-open');
        await view.finish(0);
        let adding;
        act(() => { adding = view.instance.addFromCatalogue('beam.dat'); });
        if (reopen) {
            view.click('bw-sim-lab-catalogue-back');
            view.click('bw-sim-lab-catalogue-open');
        }
        await act(async () => {
            gate.resolve({meta: {name: 'Beam'}});
            await adding;
        });
        assert.equal(view.instance.state.catalogue, reopen);
        assert.equal(view.instance.state.adding, null);
        assert.equal(view.instance.state.note?.text, reopen ? undefined : 'Added Beam');
    } finally { view.close(); }
});

test('a late catalogue list response does not write state after unmount', async () => {
    const view = mount();
    view.click('bw-sim-lab-catalogue-open');
    view.close();
    const writes = [];
    view.instance.setState = update => writes.push(update);
    await view.finish(0);
    assert.deepEqual(writes, []);
});

test('a synchronous catalogue error shows status and the retry button requests a fresh list', async () => {
    let attempts = 0;
    const view = mount({onOpenCatalogue() {
        if (++attempts === 1) throw new Error('Connection unavailable');
        return [];
    }});
    try {
        await act(async () => view.click('bw-sim-lab-catalogue-open'));
        assert.deepEqual(view.status(), ['Catalogue unavailable: Connection unavailable']);
        await act(async () => view.click('bw-sim-lab-catalogue-retry'));
        assert.equal(attempts, 2);
        assert.deepEqual(view.status(), []);
        assert.match(view.container.textContent, /0 catalogue parts/);
    } finally { view.close(); }
});

test('a failed picture can be retried on reopening, while repeated visibility notifications do not spin', async () => {
    let requests = 0;
    const view = mount({onCataloguePreview: async () => ++requests === 1 ? null : 'repaired'});
    try {
        view.click('bw-sim-lab-catalogue-open');
        await view.finish(0);
        await act(async () => { await view.instance.preview('beam.dat'); });
        await act(async () => { await view.instance.preview('beam.dat'); });
        assert.equal(requests, 1);
        assert.equal(view.instance.state.catThumbs.has('beam.dat'), false);
        view.click('bw-sim-lab-catalogue-back');
        view.click('bw-sim-lab-catalogue-open');
        await act(async () => { await view.instance.preview('beam.dat'); });
        assert.equal(view.instance.state.catThumbs.get('beam.dat'), 'repaired');
        assert.equal(requests, 2);
    } finally { view.close(); }
});

test('a delayed thumbnail from a closed catalogue visit cannot overwrite the reopened visit', async () => {
    const reads = [deferred(), deferred()];
    let requests = 0;
    const view = mount({onCataloguePreview: () => reads[requests++].promise});
    try {
        view.click('bw-sim-lab-catalogue-open');
        await view.finish(0);
        let old, latest;
        act(() => { old = view.instance.preview('beam.dat'); });
        view.click('bw-sim-lab-catalogue-back');
        view.click('bw-sim-lab-catalogue-open');
        act(() => { latest = view.instance.preview('beam.dat'); });
        await act(async () => { reads[1].resolve('new'); await latest; });
        await act(async () => { reads[0].resolve('old'); await old; });
        assert.equal(view.instance.state.catThumbs.get('beam.dat'), 'new');
    } finally { view.close(); }
});

test('without an intersection observer palette refs wait for a viewport sweep', () => {
    const previous = globalThis.IntersectionObserver;
    globalThis.IntersectionObserver = undefined;
    const requested = [];
    try {
        const palette = new Palette({thumbs: new Map(), requestThumb: part => requested.push(part)});
        const tile = (part, top) => ({dataset: {part}, closest: () => null,
            getBoundingClientRect: () => ({height: 20, top, bottom: top + 20})});
        const visible = tile('beam.dat', 50), below = tile('panel.dat', 700);
        palette.observe(visible);
        palette.observe(below);
        assert.deepEqual(requested, []);
        palette.scroller.current = {querySelectorAll: () => [visible, below],
            getBoundingClientRect: () => ({top: 0, bottom: 100})};
        palette.sweep();
        assert.deepEqual(requested, ['beam.dat']);
    } finally { globalThis.IntersectionObserver = previous; }
});

test('changing the catalogue query retires detached-row observers and reobserves rows reused by React', () => {
    const previous = globalThis.IntersectionObserver;
    const observers = [];
    globalThis.IntersectionObserver = class {
        constructor(callback) {
            this.callback = callback;
            this.observed = [];
            this.disconnected = false;
            observers.push(this);
        }
        observe(row) { this.observed.push(row); }
        unobserve() {}
        disconnect() { this.disconnected = true; }
    };
    try {
        const past = [], row = {dataset: {part: 'beam.dat'}};
        const palette = new Palette({onCataloguePreview() {}});
        palette.catalogueVisit = {};
        palette.scroller.current = {querySelectorAll: () => [row]};
        palette.setState = (patch, next) => { Object.assign(palette.state, patch); next(); };
        palette.preview = part => past.push(part);
        palette.observeRow(row);
        palette.previewMisses.add('beam.dat');
        palette.setCatalogueQuery('beam');
        assert.equal(observers.length, 2);
        assert.equal(observers[0].disconnected, true);
        assert.deepEqual(observers[1].observed, [row]);
        assert.equal(palette.previewMisses.has('beam.dat'), false);
        observers[0].callback([{isIntersecting: true, target: row}]);
        observers[1].callback([{isIntersecting: true, target: row}]);
        assert.deepEqual(past, ['beam.dat']);
    } finally { globalThis.IntersectionObserver = previous; }
});

test('late stock palette intersections are ignored after its observer is disconnected', () => {
    const previous = globalThis.IntersectionObserver;
    let notify, disconnected = false;
    globalThis.IntersectionObserver = class {
        constructor(callback) { notify = callback; }
        disconnect() { disconnected = true; }
        unobserve() {}
    };
    try {
        const requested = [];
        const palette = new Palette({thumbs: new Map(), requestThumb: part => requested.push(part)});
        palette.componentDidMount();
        const entry = {isIntersecting: true, target: {dataset: {part: 'beam.dat'}}};
        notify([entry]);
        palette.componentWillUnmount();
        notify([entry]);
        assert.equal(disconnected, true);
        assert.deepEqual(requested, ['beam.dat']);
    } finally { globalThis.IntersectionObserver = previous; }
});
