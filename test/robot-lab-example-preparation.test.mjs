// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 CrispStrobe
import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
import {scopeAfter} from './helpers/js-scope.mjs';
import {queueRobotLabExample, takeRobotLabExample, robotExampleIsCurrent}
    from '../overlay/scratch-gui/src/lib/robot-lab-events.js';
const requestHost = body => new Function('takeRobotLabExample', 'robotExampleIsCurrent',
    `return class {${body}};`)(takeRobotLabExample, robotExampleIsCurrent);
const source=readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-pane.jsx',import.meta.url),'utf8');
const method=source.slice(source.indexOf('    async openShipped ('),source.indexOf('    /** The gallery uses'));
const galleryStart = source.indexOf('    async openGalleryExample (');
const galleryMethod = source.slice(galleryStart, source.indexOf('    closeExamples ()', galleryStart));
const openShipped=new Function('fetch','modelKey',`return ({${method}}).openShipped;`)(async()=>({ok:true,text:async()=> 'model text'}),m=>m.file);
const make=(mat=null)=>{
 const builds=[],events=[],busy=[],entry={file:'example.ldr',mat:'wall',example:'example.bw',title:{en:'Example'}};
 const p={lib:{MODELS:[entry]},state:{mat,status:'ready'},session:{worker:true},locale:'en',props:{onSetProjectTitle:t=>events.push(t)},pause(){events.push('pause');},setState(next,done){Object.assign(this.state,next);queueMicrotask(()=>done?.());},
  async openText(_text,_name,_key,options){if(options?.shippedRequest && this.session && (options.programLoading || this.state.status === 'running')) this.pause();if(options?.mat!==undefined)this.state.mat=options.mat;busy.push(Boolean(options?.programLoading));builds.push(this.state.mat);this.session={worker:true};this.state.status='ready';},
  async loadExample(){events.push('program');if(this.state.mat!==entry.mat){this.state.mat=entry.mat;await this.openText();}return true;},text:{exampleOffer:'offer',exampleEmpty:'The program file is empty.',exampleInvalidBlocks:'The Blocks program file is invalid.',exampleSpriteChanged:'The selected sprite changed.'},withIntro:x=>x,shippedModel:()=>entry,spikeLoaded:()=>true};
 return{p,builds,events,busy};
};
test('dropdown prepares the example mat before one model build and program import',async()=>{
 const{p,builds,events,busy}=make();await openShipped.call(p,'example.ldr',{includeProgram:true,updateTitle:true});assert.deepEqual(builds,['wall'],'no transient model on the wrong mat or second worker teardown after Blocks load');assert.deepEqual(events,['pause','program','Example']);assert.deepEqual(busy,[true],'keep controls busy across model preparation and Blocks import');
});
test('model-only API load preserves the caller mat and leaves its program alone',async()=>{
 const{p,builds,events}=make('line-oval');await openShipped.call(p,'example.ldr');assert.deepEqual(builds,['line-oval']);assert.deepEqual(events,[]);
});
test('an automatic example mat change leaves the challenge attached until scene admission',async()=>{
 const {p,builds}=make('sumo');p.state.challenge='sumo-stay';p.lib.CHALLENGES=[{id:'sumo-stay',mat:'sumo'}];let ended=0;
 p.endChallenge=()=>{ended++;p.state.challenge=null;};
 await openShipped.call(p,'example.ldr',{includeProgram:true});assert.equal(ended,0);assert.equal(p.state.challenge,'sumo-stay');assert.deepEqual(builds,['wall']);
});

for (const outcome of ['success', 'failure']) {
    test(`a superseded Robot Lab gallery ${outcome} leaves the newer open alone`, async () => {
        const requests = new Map();
        const methods = new Function('fetch', 'modelKey', `return ({${method}, ${galleryMethod}});`)(
            (file, options) => new Promise((resolve, reject) => {
                requests.set(file, {resolve, reject, signal: options?.signal});
            }), model => model.file);
        const {p, events} = make();
        p.lib.MODELS_BASE = '';
        p.lib.MODELS.push({file: 'new.ldr', title: {en: 'New model'}});
        Object.assign(p, methods, {closeExamples: () => events.push('close')});
        const old = p.openGalleryExample('example.ldr', false);
        await new Promise(resolve => setImmediate(resolve));
        const current = p.openGalleryExample('new.ldr', false);
        await new Promise(resolve => setImmediate(resolve));
        const response = {ok: true, text: async () => 'model text'};
        if (outcome === 'success') requests.get('example.ldr').resolve(response);
        else requests.get('example.ldr').reject(new Error('Old download failed'));
        const oldResult = await old;
        assert.deepEqual(events, []);
        assert.equal(oldResult, false);
        assert.equal(requests.get('example.ldr').signal?.aborted, true);
        assert.equal(requests.get('new.ldr').signal?.aborted, false);
        requests.get('new.ldr').resolve(response);
        assert.equal(await current, true);
        assert.deepEqual(events, ['New model', 'close']);
    });
}

test('a Robot Lab model-plus-program open can be retried after its sprite changes', async () => {
    const loadStart = source.indexOf('    async loadExample (');
    const loadExample = source.slice(loadStart, source.indexOf('\n    /**', loadStart));
    const blocksStart = source.indexOf('    async loadBlocksExample (');
    const loadBlocksExample = source.slice(blocksStart, source.indexOf('\n    spikeLoaded', blocksStart));
    const methods = new Function('fetch', 'modelKey', 'window', 'CustomEvent',
        `return ({${method}, ${galleryMethod}, ${loadExample}, ${loadBlocksExample}});`)(
        async path => ({ok: true, text: async () => path.endsWith('.ldr') ? 'model text' : '{"extensions":["legonxt"],"blocks":{"flag":{"opcode":"event_whenflagclicked"}}}'}),
        entry => entry.file, {dispatchEvent: event => event.detail.onComplete({ok: true})}, CustomEvent);
    const {p, events} = make();
    p.lib.MODELS[0].example = 'example.blocks.json';
    p.lib.vmBlocksOf = blocks => blocks;
    p.text.exampleGoal = {};
    p.text.exampleLoaded = 'Loaded';
    let startExtension;
    const extensionStarted = new Promise(resolve => { startExtension = resolve; });
    let finishExtension;
    let extensionLoaded = false;
    const vm = {
        editingTarget: {id: 'original'},
        extensionManager: {
            isExtensionLoaded: () => extensionLoaded,
            loadExtensionURL: () => new Promise(resolve => {
                finishExtension = () => { extensionLoaded = true; resolve(); };
                startExtension();
            })
        },
        shareBlocksToTarget: async (_blocks, target) => { events.push(target); },
        toJSON: () => '{}',
        emitWorkspaceUpdate () {}
    };
    p.props.vm = vm;
    Object.assign(p, methods, {closeExamples: () => events.push('close')});

    const opening = p.openGalleryExample('example.ldr', true);
    await extensionStarted;
    vm.editingTarget = {id: 'replacement'};
    finishExtension();
    await assert.rejects(opening, Error);
    assert.deepEqual(events, ['pause']);
    assert.equal(p.state.programLoading, false);

    assert.equal(await p.openGalleryExample('example.ldr', true), true);
    assert.deepEqual(events, ['pause', 'pause', 'replacement', 'Example', 'close']);
});

test('opening a Robot Lab model from a lesson leaves focus in the lesson', async () => {
    const closeExamples = `closeExamples () ${scopeAfter(source, '    closeExamples ()')}`;
    const methods = new Function('fetch', 'modelKey', `return ({${method}, ${galleryMethod}, ${closeExamples}});`)(
        async () => ({ok: true, text: async () => 'model text'}), entry => entry.file);
    const {p, events} = make();
    p.state.lessonKey = 'example.ldr';
    p.state.examplesOpen = false;
    p.root = {current: {querySelector: () => ({focus: () => events.push('focus-gallery')})}};
    Object.assign(p, methods);

    assert.equal(await p.openGalleryExample('example.ldr', false), true);
    assert.deepEqual(events, ['Example']);
    p.state.examplesOpen = true;
    assert.equal(await p.openGalleryExample('example.ldr', false), true);
    assert.deepEqual(events, ['Example', 'Example', 'focus-gallery']);
    assert.equal(p.state.examplesOpen, false);
});

test('closing a gallery lesson reopens the gallery while a normal lesson returns to the toolbar', () => {
    const closeLesson = new Function(`return function () ${scopeAfter(source, '    closeLesson ()')}`)();
    const toolbarFocus = [];
    const pane = {
        state: {examplesOpen: false, examplesLesson: true, lessonKey: 'example.ldr'},
        root: {current: {querySelector: selector => ({focus: () => toolbarFocus.push(selector)})}},
        setState (update, done) { Object.assign(this.state, update); done?.(); }
    };
    closeLesson.call(pane);
    assert.deepEqual(pane.state, {examplesOpen: true, examplesLesson: false, lessonKey: null});
    assert.deepEqual(toolbarFocus, []);
    pane.state.examplesOpen = false;
    pane.state.lessonKey = 'example.ldr';
    closeLesson.call(pane);
    assert.equal(pane.state.examplesOpen, false);
    assert.deepEqual(toolbarFocus, ['[data-testid="bw-sim-lab-lesson"]']);
});

test('a refused gallery model leaves the existing program and title alone', async () => {
    const textStart = source.indexOf('    async openText (');
    const openText = source.slice(textStart, source.indexOf('\n    /**', textStart));
    const methods = new Function('fetch', 'modelKey', `return ({${method}, ${galleryMethod}, ${openText}});`)(
        async () => ({ok: true, text: async () => 'new model text'}), entry => entry.file);
    const {p, events} = make('line-oval');
    const previousSession = p.session;
    const reason = 'Four model histories are retained';
    Object.assign(p, methods, {
        rememberMeasurementHistory () { throw new Error(reason); },
        async loadExample () { events.push('program'); return true; },
        closeExamples () { events.push('close'); }
    });

    await assert.rejects(p.openGalleryExample('example.ldr', true), new RegExp(reason));
    assert.deepEqual(events, []);
    assert.equal(p.session, previousSession);
    assert.equal(p.state.mat, 'line-oval', 'the original scene still owns the original mat');
});

for (const failure of ['download', 'admission']) test(`a failed gallery ${failure} leaves the active Build editor intact`, async () => {
    const textStart = source.indexOf('    async openText (');
    const openText = source.slice(textStart, source.indexOf('\n    /**', textStart));
    const methods = new Function('fetch', 'modelKey', `return ({${method}, ${galleryMethod}, ${openText}});`)(
        async () => ({ok: failure !== 'download', status: 404, text: async () => 'new model'}), entry => entry.file);
    const {p} = make();
    const editor = {model: 'unsaved build'};
    const selection = ['selected part'];
    Object.assign(p, methods, {
        editor, session: null,
        teardownEditor () { this.editor = null; },
        rememberMeasurementHistory () { throw new Error('Export a history first'); },
        t: (_key, {error}) => error
    });
    Object.assign(p.state, {mode: 'build', selection, placing: 'brick.dat'});
    await assert.rejects(p.openGalleryExample('example.ldr', false), /HTTP 404|Export a history first/);
    assert.equal(p.editor, editor);
    assert.equal(p.state.mode, 'build');
    assert.equal(p.state.status, 'ready');
    assert.equal(p.state.selection, selection);
    assert.equal(p.state.placing, 'brick.dat');
});

for (const failure of ['network', 'HTTP', 'response body']) {
    test(`a Robot Lab dropdown ${failure} failure leaves the existing model available`, async () => {
        const open = new Function('fetch', 'modelKey', `return ({${method}}).openShipped;`)(
            async () => {
                if (failure === 'network') throw new Error('Offline');
                if (failure === 'HTTP') return {ok: false, status: 404};
                return {ok: true, text: async () => { throw new Error('Connection interrupted'); }};
            }, entry => entry.file);
        const {p, builds, events} = make();
        const previousSession = p.session;
        const oldProgram = p.programRequest = new AbortController();
        p.state.programLoading = true;
        p.t = (_key, {error}) => error;

        assert.equal(await open.call(p, 'example.ldr', {includeProgram: true, updateTitle: true}), false);
        assert.match(p.state.message, /Offline|HTTP 404|Connection interrupted/);
        assert.equal(oldProgram.signal.aborted, true);
        assert.equal(p.state.programLoading, false);
        assert.equal(p.state.status, 'ready');
        assert.equal(p.session, previousSession);
        assert.deepEqual(builds, []);
        assert.deepEqual(events, [], 'refused downloads leave the running scene alone');
    });
}

for (const outcome of ['newer selection', 'newer model', 'newer route', 'current model']) {
    test(`a Robot Lab route change preserves the ${outcome}`, () => {
        const start = source.indexOf('    setRoute (');
        const code = source.slice(start, source.indexOf('\n    /**', start));
        const setRoute = new Function(`return ({${code}}).setRoute;`)();
        const reloaded = [];
        let finish;
        const pane = {
            opened: {text: 'original model', name: 'original.ldr'},
            state: {route: 'scratch', shipped: 'original'},
            setState(update, callback) { Object.assign(this.state, update); finish = callback; },
            openText: (...args) => { reloaded.push(args); }
        };
        setRoute.call(pane, 'firmware');
        if (outcome === 'newer selection') pane.shippedRequest = new AbortController();
        if (outcome === 'newer model') {
            pane.opened = {text: 'new model', name: 'new.ldr'};
            pane.state.shipped = 'new';
        }
        if (outcome === 'newer route') setRoute.call(pane, 'scratch');
        finish();
        assert.deepEqual(reloaded, outcome === 'current model'
            ? [['original model', 'original.ldr', 'original', {route: 'firmware'}]] : []);
    });
}

for (const outcome of ['newer selection', 'newer scene', 'newer mat', 'newer request', 'current scene']) {
    test(`a Robot Lab mat change keeps a ${outcome} intact`, async () => {
        const start = source.indexOf('    async setMat (');
        const code = source.slice(start, source.indexOf('    // ---- Challenges:', start));
        const setMat = new Function(`return ({${code}}).setMat;`)();
        const opened = [];
        const finishes = [];
        const pane = {
            session: {model: 'original model'},
            state: {modelFile: 'original.ldr', shipped: 'original'},
            lib: {serializeModel: model => model},
            pause() {},
            setState(update, callback) { Object.assign(this.state, update); finishes.push(callback); },
            async openText (...args) { opened.push(args); this.state.mat = args[3].mat; }
        };
        const pending = setMat.call(pane, 'line-oval');
        if (outcome === 'newer selection') pane.shippedRequest = new AbortController();
        if (outcome === 'newer scene') {
            pane.session = {model: 'new model'};
            Object.assign(pane.state, {modelFile: 'new.ldr', shipped: 'new'});
        }
        if (outcome === 'newer mat') pane.state.mat = 'wall';
        const successor = outcome === 'newer request' && setMat.call(pane, 'wall');
        finishes.forEach(finish => finish());
        assert.equal(await pending, outcome === 'current scene');
        if (successor) assert.equal(await successor, true);
        const openedMat = outcome === 'current scene' ? 'line-oval' : outcome === 'newer request' ? 'wall' : null;
        assert.deepEqual(opened, openedMat ? [['original model', 'original.ldr', 'original', {mat: openedMat, preserveRcxProgram: true}]] : []);
    });
}

test('a refused mat rebuild keeps the existing scene, mat, and challenge', async () => {
    const textStart = source.indexOf('    async openText (');
    const openText = source.slice(textStart, source.indexOf('\n    /**', textStart));
    const matStart = source.indexOf('    async setMat (');
    const setMat = source.slice(matStart, source.indexOf('    // ---- Challenges:', matStart));
    const methods = new Function(`return ({${openText}, ${setMat}});`)();
    const session = {model: 'original'};
    const pane = Object.assign({
        session, state: {status: 'ready', mat: 'sumo', challenge: 'sumo-stay'},
        lib: {serializeModel: model => model, CHALLENGES: [{id: 'sumo-stay', mat: 'sumo'}]},
        pause () {}, endChallenge () { this.state.challenge = null; },
        setState (update, done) { Object.assign(this.state, update); done?.(); },
        rememberMeasurementHistory () { throw new Error('Export a history first'); }
    }, methods);
    assert.equal(await pane.setMat('wall'), false);
    assert.equal(pane.session, session);
    assert.equal(pane.state.mat, 'sumo');
    assert.equal(pane.state.challenge, 'sumo-stay');
    assert.equal(pane.state.message, 'Export a history first');
});

for (const outcome of ['newer selection', 'aborted request', 'replacement VM', 'current import']) {
    test(`a Robot Lab file read handles a ${outcome}`, async () => {
        const start = source.indexOf('    async openImported (');
        const importer = source.slice(start, source.indexOf('    async openText (', start));
        const openImported = new Function('MODEL_TITLE', `return ({${importer}}).openImported;`)('Robot Lab');
        const opened = [];
        let finishRead;
        const file = {name: 'local.ldr', arrayBuffer: () => new Promise(resolve => { finishRead = resolve; })};
        const pane = {
            state: {shipped: 'previous-example'},
            lib: {openModelFile: async () => ({text: 'local model', name: file.name, refusals: []})},
            openText: async (...args) => { opened.push(args); }
        };
        const importing = openImported.call(pane, {target: {files: [file]}});
        if (outcome === 'newer selection') pane.shippedRequest = new AbortController();
        if (outcome === 'aborted request') pane.shippedRequest.abort();
        if (outcome === 'replacement VM') pane.props = {vm: {}};
        finishRead(new ArrayBuffer(0));
        await importing;
        if (outcome !== 'current import') {
            assert.deepEqual(opened, []);
            assert.equal(pane.lastText, undefined);
        } else {
            assert.equal(opened.length, 1);
            assert.deepEqual(opened[0], ['local model', file.name, null,
                {shippedRequest: pane.shippedRequest, openInSimulate: true}]);
        }
    });
}

test('a refused Robot Lab file leaves the previous Reset source and import issues intact', async () => {
    const importStart = source.indexOf('    async openImported (');
    const textStart = source.indexOf('    async openText (', importStart);
    const importer = source.slice(importStart, textStart);
    const textLoader = source.slice(textStart, source.indexOf('\n    /**', textStart));
    const methods = new Function('MODEL_TITLE', `return ({${importer}, ${textLoader}});`)('Robot Lab');
    const originalIssues = [{message: 'Original issue'}];
    const warnings = [{message: 'Unsupported new part'}];
    const pane = Object.assign({
        state: {issues: originalIssues}, lastText: 'original model',
        lib: {
            async openModelFile () { return {text: 'new model', name: 'new.ldr', refusals: warnings}; },
            mergeImportIssues: (refusals, issues) => [...issues, ...refusals]
        },
        setState (update) { Object.assign(this.state, typeof update === 'function' ? update(this.state) : update); },
        rememberMeasurementHistory () { throw new Error('Export a history first'); }
    }, methods);
    const file = {name: 'new.ldr', arrayBuffer: async () => new ArrayBuffer(0)};
    await pane.openImported({target: {files: [file]}});
    assert.equal(pane.lastText, 'original model');
    assert.equal(pane.state.issues, originalIssues);
    assert.equal(pane.state.message, 'Export a history first');

    pane.openText = async () => { pane.loadToken = {}; };
    await pane.openImported({target: {files: [file]}});
    assert.equal(pane.lastText, 'new model');
    assert.deepEqual(pane.state.issues, [...originalIssues, ...warnings]);
});

test('a later Robot Lab program request aborts an older response body', async () => {
    const start = source.indexOf('    async loadExample (');
    const loader = source.slice(start, source.indexOf('\n    /**', start));
    const reads = [];
    const loadExample = new Function('fetch', `return ({${loader}}).loadExample;`)(async (_url, options) => ({
        ok: true, text: () => new Promise(resolve => reads.push({resolve, signal: options?.signal}))
    }));
    const imported = [];
    const entry = {example: 'bot.blocks.json'};
    const pane = {
        loadExample, shippedModel: () => entry, props: {vm: {editingTarget: {id: 'target'}}},
        state: {}, lib: {PROGRAMS_BASE: ''}, text: {exampleGoal: {}, exampleLoaded: 'Loaded'},
        withIntro: text => text, loadBlocksExample: async code => { imported.push(code); return true; },
        setState(update, done) { Object.assign(this.state, update); done?.(); }
    };
    const first = pane.loadExample();
    await new Promise(resolve => setImmediate(resolve));
    const second = pane.loadExample();
    await new Promise(resolve => setImmediate(resolve));
    reads[0].resolve('old code');
    reads[1].resolve('new code');
    assert.deepEqual(await Promise.all([first, second]), [false, true]);
    assert.deepEqual(imported, ['new code']);
    assert.equal(reads[0].signal?.aborted, true);
    assert.equal(reads[1].signal?.aborted, false);
});

for (const outcome of ['model changed', 'VM changed', 'sprite changed', 'extension failed', 'success']) {
    test(`Robot Lab Blocks import handles ${outcome} during extension loading`, async () => {
        const methodSource = (name, next) => {
            const start = source.indexOf(`    async ${name} (`);
            return source.slice(start, source.indexOf(next, start));
        };
        const loadExample = methodSource('loadExample', '\n    /**');
        const loadBlocksExample = methodSource('loadBlocksExample', '\n    spikeLoaded');
        const methods = new Function('fetch', `return ({${loadExample}, ${loadBlocksExample}});`)(async () => ({
            ok: true, text: async () => JSON.stringify({extensions: ['legonxt'], blocks: []})
        }));
        const calls = [];
        let start;
        const started = new Promise(resolve => { start = resolve; });
        let finish;
        const vm = {
            editingTarget: {id: 'original'},
            extensionManager: {
                isExtensionLoaded: () => false,
                loadExtensionURL: () => new Promise((resolve, reject) => {
                    finish = () => outcome === 'extension failed' ? reject(new Error('Extension failed')) : resolve();
                    start();
                })
            },
            shareBlocksToTarget: async (_blocks, target) => { calls.push(target); },
            emitWorkspaceUpdate: () => { calls.push('workspace'); }
        };
        const entry = {example: 'bot.blocks.json'};
        const pane = Object.assign({
            props: {vm}, lib: {vmBlocksOf: blocks => blocks}, state: {}, shippedModel: () => entry,
            setState(update, done) { Object.assign(this.state, update); done?.(); },
            text: {exampleGoal: {}, exampleLoaded: 'Loaded'}, withIntro: text => text, t: (_key, {error}) => error
        }, methods);
        const pending = pane.loadExample();
        await started;
        if (outcome === 'model changed') pane.programRequest = {};
        if (outcome === 'VM changed') {
            const previousProps = pane.props;
            pane.toolbarStarting = {};
            pane.props = {vm: {editingTarget: {id: 'replacement'}}};
            const retiredRadios = [];
            const previousRadio = pane.radioConnection = {vm};
            pane.observeConnection = retire => retire();
            pane.lib.retireLabLegacyRadio = radio => retiredRadios.push(radio);
            pane.releaseRadioConnection = paneMethod('releaseRadioConnection (', '\n    connectLegacy (');
            withRuntimeChange(pane);
            paneMethod('componentDidUpdate (', '\n    editorMenuActions (', {notifyEditorMenuActions () {}})
                .call(pane, previousProps, {...pane.state});
            assert.equal(pane.toolbarStarting, null);
            assert.equal(pane.radioConnection, null);
            assert.deepEqual(retiredRadios, [previousRadio]);
        }
        if (outcome === 'sprite changed') vm.editingTarget = {id: 'replacement'};
        finish();
        const loaded = await pending;
        assert.deepEqual(calls, outcome === 'success' ? ['original', 'workspace'] : []);
        assert.equal(loaded, outcome === 'success');
        assert.equal(pane.state.info, outcome === 'success' ? 'Loaded' : undefined);
        assert.equal(pane.state.message, outcome === 'extension failed' ? 'Extension failed' : undefined);
        if (outcome === 'VM changed') assert.equal(pane.state.programLoading, false);
    });
}

test('a Robot Lab extension rejection without an Error clears program loading and permits retry', async () => {
    const loadStart = source.indexOf('    async loadExample (');
    const loadExample = source.slice(loadStart, source.indexOf('\n    /**', loadStart));
    const blocksStart = source.indexOf('    async loadBlocksExample (');
    const loadBlocksExample = source.slice(blocksStart, source.indexOf('\n    spikeLoaded', blocksStart));
    const methods = new Function('fetch', `return ({${loadExample}, ${loadBlocksExample}});`)(async () => ({
        ok: true, text: async () => '{"extensions":["legonxt"],"blocks":[]}'
    }));
    for (const [failure, expected] of [['Extension service is offline', 'Extension service is offline'], [null, 'No details']]) {
        let attempts = 0;
        const entry = {example: 'bot.blocks.json'};
        const pane = Object.assign({
            state: {}, shippedModel: () => entry,
            setState (update, done) { Object.assign(this.state, update); done?.(); },
            text: {exampleFailedUnknown: 'No details', exampleGoal: {}, exampleLoaded: 'Loaded'},
            withIntro: text => text, t: (_key, {error}) => error, lib: {vmBlocksOf: blocks => blocks},
            props: {vm: {editingTarget: {id: 'target'}, extensionManager: {
                isExtensionLoaded: () => false,
                async loadExtensionURL () { if (!attempts++) throw failure; }
            }, async shareBlocksToTarget () {}, emitWorkspaceUpdate () {}}}
        }, methods);
        assert.equal(await pane.loadExample(), false);
        assert.equal(pane.state.message, expected);
        assert.equal(pane.state.programLoading, false);
        assert.equal(await pane.loadExample(), true);
        assert.equal(pane.state.info, 'Loaded');
    }
});

test('a Robot Lab program fetch rejection without a reason clears program loading', async () => {
    const loadStart = source.indexOf('    async loadExample (');
    const loader = source.slice(loadStart, source.indexOf('\n    /**', loadStart));
    const loadExample = new Function('fetch', `return ({${loader}}).loadExample;`)(async () => { throw null; });
    const entry = {example: 'bot.bw'};
    const pane = {
        state: {}, lib: {PROGRAMS_BASE: ''}, shippedModel: () => entry,
        text: {exampleFailedUnknown: 'No details'}, t: (_key, {error}) => error,
        setState (update) { Object.assign(this.state, update); }
    };
    assert.equal(await loadExample.call(pane), false);
    assert.deepEqual(pane.state, {programLoading: false, message: 'No details'});
});

for (const outcome of ['compile failed', 'model changed', 'VM changed', 'download superseded', 'success']) {
    test(`Code-triggered RCX example handles ${outcome}`, async () => {
        const requestStart = source.indexOf('    openRequestedCodeExample =');
        const requestBody = source.slice(requestStart, source.indexOf('\n    /**', requestStart));
        const loaderStart = source.indexOf('    async loadRcxExample (');
        const loaderBody = source.slice(loaderStart, source.indexOf('\n    /**', loaderStart));
        const request = requestHost(requestBody);
        const loader = new Function('window', 'CustomEvent', `return ({${loaderBody}}).loadRcxExample;`)(
            {dispatchEvent() {}}, class {});
        let compile;
        let download;
        const messages = [];
        let runs = 0;
        let downloads = 0;
        const runtime = {
            nqcCompile: () => new Promise(resolve => { compile = resolve; }),
            rcxDownload: () => {
                downloads++;
                return new Promise(resolve => { download = resolve; });
            }
        };
        const hub = {status: 'idle'};
        const pane = Object.assign(new request(), {
            lib: {ROBOT_LAB_RCX_TARGET: 'robot-lab', selectRcxTarget() {}}, api: {}, session: {},
            props: {vm: {runtime}}, async openGalleryExample(_key, _program, request) {
                this.shippedRequest = request;
                return true;
            }, rcxHub: () => hub,
            loadRcxExample: loader, runRcx: () => { runs++; },
            setState: update => messages.push(update.message), t: (_key, {error}) => error
        });
        const flush = () => new Promise(resolve => setImmediate(resolve));
        pane.openRequestedCodeExample({detail: {example: 'rcx-demo', source: 'task main() {}'}});
        await flush();
        if (outcome === 'model changed') pane.session = {};
        if (outcome === 'VM changed') pane.props = {vm: {runtime: {}}};
        compile(outcome === 'compile failed' ? {ok: false, log: 'Invalid program'} : {ok: true, bytes: Uint8Array.of(1)});
        await flush();
        if (outcome === 'download superseded') pane.shippedRequest = {};
        download?.(outcome === 'download superseded' ? {ok: false, log: 'Old download failed'} : {ok: true});
        await flush();
        assert.equal(downloads, ['download superseded', 'success'].includes(outcome) ? 1 : 0);
        assert.equal(runs, outcome === 'success' ? 1 : 0);
        assert.deepEqual(messages, outcome === 'compile failed' ? ['Invalid program'] : []);
    });
}

const paneMethod = (signature, end, fixtures = {}) => {
    const start = source.indexOf(`    ${signature}`);
    const body = source.slice(start, source.indexOf(end, start));
    const name = signature.replace(/^async /, '').split(' ')[0];
    return new Function(...Object.keys(fixtures), `return ({${body}}).${name};`)(...Object.values(fixtures));
};

const withRuntimeChange = pane => Object.assign(pane, {
    changeRuntime: paneMethod('changeRuntime (', '\n    /**', {takeRobotLabExample}),
    bindRuntime () {}, stopClock () {}, openRequestedCodeExample () {}
});

const gate = () => {
    let resolve, reject;
    const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
    return {promise, resolve, reject};
};

const applyState = function (patch) { Object.assign(this.state, typeof patch === 'function' ? patch(this.state) : patch); };

test('a replaced Robot Lab model does not open its old Build editor', async () => {
    const catalog = gate();
    const enterBuild = paneMethod('async enterBuild ()', '\n    /**', {fetchBuildLDraw: async () => ({})});
    let geometryReads = 0;
    const pane = {
        state: {}, lib: {
            loadFullCatalog: () => catalog.promise, CATALOG: new Map(), createEditor: () => ({}), parseLDConfig: () => [],
            createEditorView3D() { throw new Error('test has no view'); }
        },
        get catalogFiles() { geometryReads++; return {read: () => ''}; },
        pause() {}, teardown() {}, teardownEditor() {}, setState: applyState, t: (_key, {error}) => error
    };
    const building = enterBuild.call(pane);
    pane.shippedRequest = new AbortController();
    catalog.resolve();
    await building;
    assert.equal(geometryReads, 0);
});

for (const stage of ['reload', 'start', 'stop']) {
    test(`an obsolete Robot Lab firmware ${stage} leaves the replacement model alone`, async () => {
        const pending = gate();
        const key = JSON.stringify(['start']);
        let starts = 0;
        const program = {key, running: true, start: () => { starts++; return pending.promise; }, stop: () => pending.promise};
        const pane = {
            state: {route: 'firmware', status: 'ready'},
            opened: {text: 'original', name: 'original.ldr'},
            firmware: stage === 'reload' ? null : {program},
            compileFirmware: () => ({program: {instructions: ['start']}}),
            openText: () => pending.promise, text: {}, setState: applyState, t: (_key, {error}) => error
        };
        const run = paneMethod('async runFirmware ()', '\n    /**');
        const stopStart = source.includes('    async pauseFirmware ()') ? 'async pauseFirmware ()' : 'pauseFirmware ()';
        const stop = paneMethod(stopStart, '\n    /**');
        const work = stage === 'stop' ? stop.call(pane) : run.call(pane);
        const replacement = {key, start: async () => { starts++; }};
        pane.firmware = {program: replacement};
        pane.shippedRequest = new AbortController();
        pane.loadToken = {};
        pane.state.status = 'ready';
        if (stage === 'reload') pending.resolve();
        else pending.reject(new Error('Old firmware failure'));
        await work;
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(starts, stage === 'start' ? 1 : 0);
        assert.equal(pane.state.status, 'ready');
        assert.ok(!pane.state.message);
    });
}

test('a stale Robot Lab reset does not arm a challenge for the replacement model', async () => {
    const pending = gate();
    let armed = 0;
    const reset = paneMethod('async reset (', '\n    setManualOverride');
    const pane = {
        session: {}, state: {shipped: 'old', challenge: 'line'}, hub: {},
        openShipped() { this.shippedRequest = new AbortController(); return pending.promise; },
        armChallenge() { armed++; }
    };
    const resetting = reset.call(pane);
    pane.shippedRequest = new AbortController();
    pending.resolve();
    await resetting;
    assert.equal(armed, 0);
});

test('a refused Robot Lab reset does not arm a fresh challenge on the retained scene', async () => {
    const reset = paneMethod('async reset (', '\n    setManualOverride');
    const scene = {};
    let armed = 0;
    const pane = {
        state: {status: 'ready', shipped: 'example', challenge: 'line'},
        session: scene, hub: {},
        async openShipped() { return false; },
        armChallenge() { armed++; }
    };
    await reset.call(pane);
    assert.equal(pane.session, scene);
    assert.equal(armed, 0);
});

test('an earlier Robot Lab challenge setup does not arm the newer challenge', async () => {
    const pending = gate();
    let armed = 0;
    const startChallenge = paneMethod('async startChallenge (id)', '\n    /**');
    const pane = {
        state: {mat: 'plain'}, session: {},
        setState(patch, callback) { applyState.call(this, patch); callback?.(); },
        lib: {CHALLENGES: [{id: 'line', mat: 'line-oval'}]},
        setMat: () => pending.promise, armChallenge() { armed++; }
    };
    const starting = startChallenge.call(pane, 'line');
    await Promise.resolve();
    pane.challengeStart = {};
    pane.state.challenge = 'another';
    pending.resolve(true);
    await starting;
    assert.equal(armed, 0);
});

test('a same-mat Robot Lab challenge arms once after its selection is committed', async () => {
    let armed = 0;
    const commit = gate();
    const startChallenge = paneMethod('async startChallenge (id)', '\n    /**');
    const reset = paneMethod('async reset (', '\n    setManualOverride');
    const pane = {
        state: {mat: 'line-oval', shipped: 'example'}, session: {}, hub: {},
        lib: {CHALLENGES: [{id: 'line', mat: 'line-oval'}]},
        setState(patch, callback) {
            commit.resolve(() => { applyState.call(this, typeof patch === 'function' ? patch(this.state) : patch); callback(); });
        },
        async openShipped() { assert.equal(this.state.challenge, undefined); },
        armChallenge() { armed++; }, reset
    };
    const starting = startChallenge.call(pane, 'line');
    assert.equal(armed, 0);
    const show = await commit.promise;
    assert.equal(pane.state.challenge, undefined);
    show();
    await starting;
    assert.equal(armed, 1);
});

test('Simulate restores the previous model after Robot Lab Build fails before creating an editor', async () => {
    const exitBuild = paneMethod('async exitBuild ()', '\n    /**', {MODEL_TITLE: 'Robot Lab', isStorableName: name => Boolean(name)});
    const opened = [];
    const pane = {
        state: {mode: 'build', shipped: 'example'}, opened: {text: 'retained model', name: 'retained.ldr'},
        measurements: [],
        openText: async (...args) => { opened.push(args); }
    };
    await exitBuild.call(pane);
    assert.deepEqual(opened, [['retained model', 'retained.ldr', 'example', {measurements: [], openInSimulate: true}]]);
});

test('Robot Lab reports a failed model export without starting a download', async () => {
    const save = paneMethod('async saveAs (format)', '\n    /**', {
        isStorableName: () => true, MODEL_TITLE: 'Robot Lab'
    });
    const pane = {
        state: {menu: 'file', modelFile: 'model.ldr'}, session: {model: {}}, setState: applyState,
        lib: {async saveModelFile() { throw new Error('Export unavailable'); }},
        t: (key, {error}) => `${key}: ${error}`
    };
    await save.call(pane, 'io');
    assert.equal(pane.state.menu, null);
    assert.equal(pane.state.message, 'saveModelFailed: Export unavailable');
});

for (const outcome of ['replacement editor', 'newer part']) {
    test(`a delayed catalogue part does not change the ${outcome}'s placing tool`, async () => {
        const add = paneMethod('async addCatalogPart (part)', '\n    /**');
        const older = gate();
        const tools = [];
        const tool = {setTool: part => tools.push(part)};
        const pane = {
            editor: {}, editView: tool, state: {mode: 'build', recent: []},
            lib: {addCatalogPart: part => part === 'old.dat' ? older.promise : Promise.resolve(part),
                pushRecent: (recent, part) => [...recent, part]},
            requestThumb() {}, compact: () => false,
            setState(patch) { applyState.call(this, typeof patch === 'function' ? patch(this.state) : patch); }
        };
        const pending = add.call(pane, 'old.dat');
        if (outcome === 'replacement editor') pane.editor = {};
        else await add.call(pane, 'new.dat');
        older.resolve('old.dat');
        assert.equal(await pending, 'old.dat');
        assert.deepEqual(tools, outcome === 'replacement editor' ? [] : ['new.dat']);
    });
}

test('Robot Lab export keeps the author of the current model', async () => {
    let options;
    const save = paneMethod('async saveAs (format)', '\n    /**', {
        isStorableName: () => true, MODEL_TITLE: 'Robot Lab',
        downloadBlob: () => {}
    });
    const pane = {
        state: {modelFile: 'current.ldr'}, session: {model: {}}, setState: applyState,
        opened: {text: '0 Author: Current author\n'}, lastText: '0 Author: Old author\n',
        lib: {async saveModelFile(_model, _format, metadata) {
            options = metadata;
            return {data: '', filename: 'current.ldr', mime: 'text/plain'};
        }}
    };
    await save.call(pane, 'ldr');
    assert.equal(options.author, 'Current author');
});

test('queued Robot Lab previews do not transfer to a replacement palette', async () => {
    const preview = paneMethod('cataloguePreview (part)', '\n    /**');
    const running = gate();
    const calls = [];
    const pane = {
        catalogFiles: {files: new Map()},
        thumbs: {restore: () => running.promise}
    };
    const previews = Array.from({length: 5}, (_, index) => preview.call(pane, `part-${index}.dat`));
    pane.thumbs = {restore: async part => { calls.push(part); return 'replacement'; }};
    running.resolve('old image');
    assert.deepEqual(await Promise.all(previews), [null, null, null, null, null]);
    assert.deepEqual(calls, []);
});

test('Robot Lab does not report an example ready after its required mat rebuild is cancelled', async () => {
    const start = source.indexOf('    async loadExample (');
    const body = source.slice(start, source.indexOf('\n    /**', start));
    const load = new Function('fetch', `return ({${body}}).loadExample;`)(async () => ({ok: true, text: async () => '{}'}));
    const entry = {example: 'bot.blocks.json', mat: 'line-oval'};
    const pane = {
        state: {mat: null}, props: {vm: {editingTarget: {}}}, lib: {}, shippedModel: () => entry,
        loadBlocksExample: async () => true, setMat: async () => false,
        text: {exampleGoal: {}, exampleLoaded: 'Loaded'}, withIntro: text => text,
        setState(patch, callback) { applyState.call(this, patch); callback?.(); }
    };
    assert.equal(await load.call(pane), false);
    assert.equal(pane.state.info, undefined);
    assert.equal(pane.state.programLoading, false);
});

for (const outcome of ['replacement', 'current scene']) {
    test(`Robot Lab toolbar Run handles the ${outcome} after preparing an example`, async () => {
        const run = paneMethod('async runFromToolbar', '\n    /**');
        const pending = gate();
        let starts = 0;
        const entry = {example: 'bot.blocks.json'};
        const session = {};
        const pane = {
            state: {}, session, props: {vm: {}}, shippedModel: () => entry, setState: applyState,
            loadExample(options) { options.onReady?.({session}); return pending.promise; },
            hasRobotProgram: () => true, run: async () => { starts++; }
        };
        const opening = run.call(pane, {loadExample: true});
        if (outcome === 'replacement') pane.session = {};
        pending.resolve(true);
        await opening;
        assert.equal(starts, outcome === 'current scene' ? 1 : 0);
    });
}

test('a replaced Robot Lab scene can start its example before the old example settles', async () => {
    const run = paneMethod('async runFromToolbar', '\n    /**');
    const sessions = [{id: 'original'}, {id: 'replacement'}];
    const entry = {example: 'bot.blocks.json'};
    const loads = [];
    const starts = [];
    const pane = {
        state: {}, session: sessions[0], props: {vm: {}}, shippedModel: () => entry, setState: applyState,
        loadExample (options) {
            const pending = gate();
            options.onReady({session: this.session});
            loads.push(pending);
            return pending.promise;
        },
        hasRobotProgram: () => true,
        async run () { starts.push(this.session.id); }
    };
    const original = run.call(pane, {loadExample: true});
    pane.session = sessions[1];
    const current = run.call(pane, {loadExample: true});
    assert.equal(loads.length, 2);
    loads[0].resolve(true);
    await original;
    const duplicate = run.call(pane, {loadExample: true});
    assert.equal(loads.length, 2, 'late completion cannot remove the replacement lock');
    await duplicate;
    loads[1].resolve(true);
    await current;
    assert.deepEqual(starts, ['replacement']);
});

test('running a prepared replacement scene retires an older Robot Lab toolbar start', async () => {
    const run = paneMethod('async runFromToolbar', '\n    /**');
    const pending = gate();
    const entry = {example: 'bot.blocks.json'};
    let ready;
    let starts = 0;
    const pane = {
        state: {}, session: {}, props: {vm: {}}, shippedModel: () => entry, setState: applyState,
        loadExample (options) { ready = options.onReady; return pending.promise; },
        hasRobotProgram: () => true,
        async run () { starts++; }
    };
    const original = run.call(pane, {loadExample: true});
    // The first import can rebuild the scene for its preferred mat before acknowledging readiness.
    pane.session = {};
    await run.call(pane);
    assert.equal(starts, 1, 'the replacement runs before the old example reports readiness');
    ready({session: pane.session});
    pending.resolve(true);
    await original;
    assert.equal(starts, 1);
});

test('a failed local Robot Lab file read releases the canceled program loading state', async () => {
    const openImported = paneMethod('async openImported (event)', '    async openText (');
    const oldProgram = new AbortController();
    const session = {};
    const pane = {
        programRequest: oldProgram, session, state: {status: 'ready', programLoading: true},
        text: {fileErrors: {}}, setState: applyState, t: (_key, {error}) => error
    };
    const file = {name: 'local.ldr', async arrayBuffer () { throw new Error('File unavailable'); }};
    await openImported.call(pane, {target: {files: [file]}});
    assert.equal(oldProgram.signal.aborted, true);
    assert.equal(pane.state.programLoading, false);
    assert.equal(pane.session, session);
    assert.equal(pane.state.status, 'ready');
    assert.equal(pane.state.message, 'File unavailable');
});

test('entering Robot Lab Build clears loading for the program request it cancels', async () => {
    const ready = gate();
    const enterBuild = paneMethod('async enterBuild ()', '\n    /**');
    const oldProgram = new AbortController();
    const pane = {
        programRequest: oldProgram, session: {model: {}}, state: {programLoading: true},
        lib: {loadFullCatalog: () => ready.promise}, pause () {}, teardown () {}, teardownEditor () {},
        setState: applyState
    };
    const building = enterBuild.call(pane);
    pane.disposed = true;
    ready.resolve();
    await building;
    assert.equal(oldProgram.signal.aborted, true);
    assert.equal(pane.state.mode, 'build');
    assert.equal(pane.state.programLoading, false);
});

test('a refused switch to Simulate retains unsaved Robot Lab edits and their previous Reset source', async () => {
    const exitBuild = paneMethod('async exitBuild ()', '\n    /**', {MODEL_TITLE: 'Robot Lab', isStorableName: name => Boolean(name)});
    const openText = paneMethod('async openText (', '\n    /**');
    const editor = {model: 'unsaved build'};
    const pane = {
        editor, openText, lastText: 'original model',
        state: {status: 'ready', mode: 'build', selection: ['brick'], placing: 'part.dat'},
        lib: {serializeModel: model => model}, setState: applyState,
        teardownEditor () { this.editor = null; },
        rememberMeasurementHistory () { throw new Error('Export a history first'); }
    };
    await exitBuild.call(pane);
    assert.equal(pane.editor, editor);
    assert.equal(pane.state.mode, 'build');
    assert.deepEqual(pane.state.selection, ['brick']);
    assert.equal(pane.state.placing, 'part.dat');
    assert.equal(pane.lastText, 'original model');
    assert.equal(pane.state.message, 'Export a history first');
});

test('a refused stored Robot Lab model preserves the active mat, Reset source and notes', async () => {
    const record = {ldraw: 'replacement', name: 'replacement.ldr', mat: 'wall'};
    const openStored = paneMethod('async openStored ()', '\n    /**', {
        simLabSaveFailure: () => null,
        readSimLabStorage: () => ({record, refusals: [{message: 'Replacement note'}]}),
        SIM_LAB_STORAGE_KEY: 'test-model',
        localStorage: {getItem: () => null}
    });
    const pane = {
        state: {status: 'ready', mat: 'sumo', issues: [{message: 'Active note'}]}, lastText: 'original', lib: {},
        setState (update) { Object.assign(this.state, typeof update === 'function' ? update(this.state) : update); },
        openText: paneMethod('async openText (', '\n    /**'),
        rememberMeasurementHistory () { throw new Error('Export a history first'); }
    };
    await openStored.call(pane);
    assert.equal(pane.state.mat, 'sumo');
    assert.equal(pane.lastText, 'original');
    assert.deepEqual(pane.state.issues, [{message: 'Active note'}]);
    assert.equal(pane.state.message, 'Export a history first');

    pane.openText = async (_text, _name, _shipped, {mat}) => { pane.state.mat = mat; };
    await openStored.call(pane);
    assert.equal(pane.state.mat, 'wall');
    assert.equal(pane.lastText, 'replacement');
    assert.deepEqual(pane.state.issues, [{message: 'Replacement note'}, {message: 'Active note'}]);
});

test('a refused inline Robot Lab model releases the canceled program loading state', async () => {
    const openText = paneMethod('async openText (', '\n    /**');
    const oldProgram = new AbortController();
    const session = {};
    const pane = {
        state: {status: 'ready', programLoading: true}, session, programRequest: oldProgram,
        setState: applyState, rememberMeasurementHistory () { throw new Error('Export a history first'); }
    };
    assert.equal(await openText.call(pane, 'replacement', 'replacement.ldr'), false);
    assert.equal(oldProgram.signal.aborted, true);
    assert.equal(pane.state.programLoading, false);
    assert.equal(pane.programRequest, null);
    assert.equal(pane.session, session);
});

test('a refused Robot Lab route change preserves the retained scene and its route', async () => {
    const setRoute = paneMethod('setRoute (route)', '\n    /**');
    const session = {};
    const pane = {
        state: {status: 'ready', route: 'scratch', shipped: 'original'},
        opened: {text: 'original model', name: 'original.ldr'}, session,
        setState (update, done) { Object.assign(this.state, update); done?.(); },
        openText: paneMethod('async openText (', '\n    /**'),
        rememberMeasurementHistory () { throw new Error('Export a history first'); }
    };
    setRoute.call(pane, 'firmware');
    assert.equal(pane.state.route, 'scratch');
    assert.equal(pane.session, session);
    assert.equal(pane.state.message, 'Export a history first');
});

for (const failure of ['refused start', 'fault', 'fault without a code']) {
    test(`a current Robot Lab firmware ${failure} makes Run available again`, () => {
        const publish = paneMethod('onFirmwareProgram (control)', '\n    frame (');
        const control = {
            running: false,
            idle: true,
            failed: failure === 'refused start' ? new Error('START refused') : null,
            stateName: failure === 'refused start' ? 'ready' : 'fault',
            fault: failure === 'fault' ? 7 : null
        };
        const pane = {
            firmware: {program: control}, state: {status: 'running'}, setState: applyState,
            text: {exampleFailedUnknown: 'no details'}, t: (key, {error}) => `${key}: ${error}`
        };
        publish.call(pane, control);
        assert.equal(pane.state.status, 'paused');
        assert.equal(pane.state.message, failure === 'refused start' ? 'firmwareControlFailed: START refused' :
            `firmwareFault: ${control.fault ?? 'no details'}`);
    });
}

test('a stale Robot Lab firmware fault cannot change the active program', () => {
    const publish = paneMethod('onFirmwareProgram (control)', '\n    frame (');
    const pane = {firmware: {program: {}}, state: {status: 'running'}, setState: applyState};
    publish.call(pane, {stateName: 'fault', fault: 7, idle: true});
    assert.deepEqual(pane.state, {status: 'running'});
});

test('a Robot Lab firmware retry keeps stepping until the new START is answered', () => {
    const publish = paneMethod('onFirmwareProgram (control)', '\n    frame (');
    const control = {stateName: 'fault', fault: null, idle: false, running: false};
    const pane = {firmware: {program: control}, state: {status: 'running', message: ''}, setState: applyState};
    publish.call(pane, control);
    assert.deepEqual(pane.state, {status: 'running', message: ''});
});

test('Reset stops the current Robot Lab program before waiting for a model download', async () => {
    const reset = paneMethod('async reset (', '\n    setManualOverride');
    const download = gate();
    const events = [];
    const original = {};
    const pane = {
        session: original, state: {status: 'running', shipped: 'example'}, hub: {},
        pause () { events.push('pause'); this.state.status = 'paused'; },
        openShipped () { events.push('download'); return download.promise; },
        armChallenge () { assert.fail('a failed download must not rearm the scene'); }
    };
    const resetting = reset.call(pane);
    const ordered = [...events];
    download.resolve(false);
    await resetting;
    assert.deepEqual(ordered, ['pause', 'download']);
    assert.equal(pane.state.status, 'paused');
    assert.equal(pane.session, original);
});

for (const mat of ['wall', 'line-oval']) {
    test(`a refused Robot Lab challenge ${mat === 'wall' ? 'mat change' : 'reset'} leaves the current result in place`, async () => {
        const startChallenge = paneMethod('async startChallenge (id)', '\n    /**');
        const admission = gate();
        const activeRun = {};
        const result = {status: 'done'};
        const pane = {
            session: {}, challengeRun: activeRun,
            state: {mat, challenge: 'original', challengeResult: result},
            lib: {CHALLENGES: [{id: 'replacement', mat: 'line-oval'}]},
            reset: () => admission.promise, setMat: () => admission.promise,
            armChallenge () { assert.fail('a refused challenge must not arm'); },
            setState(value, done) { Object.assign(this.state, value); done?.(); }
        };
        const starting = startChallenge.call(pane, 'replacement');
        await Promise.resolve();
        const whileOpening = {challenge: pane.state.challenge, result: pane.state.challengeResult};
        admission.resolve(false);
        await starting;
        assert.deepEqual(whileOpening, {challenge: 'original', result});
        assert.equal(pane.state.challenge, 'original');
        assert.equal(pane.state.challengeResult, result);
        assert.equal(pane.challengeRun, activeRun);
    });
}

test('an RCX compiler rejection without an error clears the bundled example busy state', async () => {
    const loadStart = source.indexOf('    async loadExample (');
    const example = source.slice(loadStart, source.indexOf('\n    /**', loadStart));
    const loadExample = new Function('fetch', `return ({${example}}).loadExample;`)(async () => ({
        ok: true, text: async () => 'task main() {}'
    }));
    const loadRcxExample = paneMethod('async loadRcxExample (', '\n    /**', {
        window: {dispatchEvent () {}}, CustomEvent: class {}
    });
    const entry = {example: 'bot.nqc'};
    const pane = {
        state: {}, lib: {PROGRAMS_BASE: ''}, shippedModel: () => entry,
        props: {vm: {runtime: {async nqcCompile () { throw null; }, rcxDownload () { assert.fail('failed compiler'); }}}},
        loadExample, loadRcxExample, text: {exampleFailedUnknown: 'No details'}, t: (_key, {error}) => error,
        setState (update) { Object.assign(this.state, update); }
    };
    assert.equal(await pane.loadExample(), false);
    assert.deepEqual(pane.state, {programLoading: false, message: 'No details'});
});

test('a shipped Robot Lab model cannot import its program into a replacement VM', async () => {
    const building = gate();
    const {p, events} = make();
    p.props.vm = {};
    p.openText = async (_text, _name, _key, options) => {
        p.state.programLoading = options.programLoading;
        await building.promise;
    };
    const opening = openShipped.call(p, 'example.ldr', {includeProgram: true, updateTitle: true});
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(p.state.programLoading, true);
    p.props.vm = {};
    building.resolve();
    assert.equal(await opening, false);
    assert.equal(p.state.programLoading, false);
    assert.deepEqual(events, []);
});

const requestedExampleStart = source.indexOf('    openRequestedCodeExample =');
const RequestedExampleHost = requestHost(source.slice(requestedExampleStart, source.indexOf('\n    /**', requestedExampleStart)));
const guiSource = readFileSync(new URL('../overlay/scratch-gui/src/components/gui/gui.jsx', import.meta.url), 'utf8');
const guiStart = guiSource.indexOf('        const onOpen = event => {\n            const detail');
const guiListener = guiSource.slice(guiStart, guiSource.indexOf('        window.addEventListener(ROBOT_LAB_OPEN_EVENT, onOpen)', guiStart));
const guiListeners = new Function('props', 'setRobotLabWanted', 'robotLabIndex',
    'queueRobotLabExample', 'takeRobotLabExample', 'robotExampleIsCurrent', 'setCircuitView',
    `const runtime = props.vm?.runtime; ${guiListener} return {onOpen, onError};`);
const makeGuiListeners = (props, wanted, index, setCircuitView = () => {}) =>
    guiListeners(props, wanted, index, queueRobotLabExample, takeRobotLabExample, robotExampleIsCurrent, setCircuitView);
const makeGuiListener = (...args) => makeGuiListeners(...args).onOpen;

for (const paneFirst of [true, false]) {
    test(`a mounted Robot Lab consumes each example once with the ${paneFirst ? 'pane' : 'GUI'} listener first`, async () => {
        const vm = {runtime: {}};
        queueRobotLabExample(vm.runtime, {example: 'obsolete'});
        const events = new EventTarget();
        const opened = [];
        const activated = [];
        const pane = Object.assign(new RequestedExampleHost(), {api: {}, lib: {}, props: {vm},
            async openGalleryExample(key, includeProgram, request) {
                this.shippedRequest = request;
                opened.push([key, includeProgram]);
                return true;
            }});
        const gui = makeGuiListener({vm, onActivateTab: tab => activated.push(tab)}, () => {}, 5);
        for (const listener of paneFirst ? [pane.openRequestedCodeExample, gui] : [gui, pane.openRequestedCodeExample]) {
            events.addEventListener('bw-open-robot-lab', listener);
        }
        for (const example of ['first', 'second']) {
            events.dispatchEvent(new CustomEvent('bw-open-robot-lab', {cancelable: true, detail: {example}}));
            assert.equal(vm.runtime.bwRobotLabCodeExample, undefined);
        }
        pane.openRequestedCodeExample();
        assert.deepEqual(opened, [['first', true], ['second', true]]);
        assert.deepEqual(activated, [5, 5]);
    });
}

test('a cold Robot Lab consumes only the latest queued example on startup', () => {
    const vm = {runtime: {}};
    const opened = [];
    const gui = makeGuiListener({vm}, () => {}, 5);
    for (const example of ['obsolete', 'latest']) gui(new CustomEvent('bw-open-robot-lab', {cancelable: true, detail: {example}}));
    const pane = Object.assign(new RequestedExampleHost(), {api: {}, lib: {}, props: {vm},
        async openGalleryExample(key, includeProgram, request) {
            this.shippedRequest = request;
            opened.push([key, includeProgram]);
            return true;
        }});
    pane.openRequestedCodeExample();
    pane.openRequestedCodeExample();
    assert.deepEqual(opened, [['latest', true]]);
});

for (const outcome of ['resolve', 'reject']) {
    test(`a superseded Code handoff cannot ${outcome === 'resolve' ? 'compile or run RCX' : 'show its error'}`, async () => {
        const opening = gate();
        const pane = Object.assign(new RequestedExampleHost(), {api: {}, lib: {}, props: {vm: {runtime: {}}},
            openGalleryExample(_key, _program, request) {
                this.shippedRequest = request;
                return opening.promise;
            },
            rcxHub: () => assert.fail('superseded handoff selected the new hub'),
            setState: () => assert.fail('superseded handoff displayed an error')});
        pane.openRequestedCodeExample({detail: {example: 'old', source: 'task main() {}'}});
        pane.shippedRequest = new AbortController();
        opening[outcome](outcome === 'resolve' ? true : new Error('Old failure'));
        await new Promise(resolve => setImmediate(resolve));
    });
}

for (const stage of ['download', 'scene preparation']) {
    test(`changing VMs during Robot Lab ${stage} suppresses the previous open`, async () => {
        const download = gate();
        const scene = gate();
        const admitted = gate();
        const {p, events} = make();
        p.props.vm = {};
        Object.assign(p, new Function('fetch', 'modelKey', `return ({${method}, ${galleryMethod}});`)(
            () => download.promise, entry => entry.file), {
            openText () {
                assert.equal(stage, 'scene preparation');
                admitted.resolve();
                return scene.promise;
            },
            closeExamples: () => assert.fail('old gallery request closed the current view')
        });
        const opening = p.openGalleryExample('example.ldr', false);
        if (stage === 'scene preparation') {
            download.resolve({ok: true, text: async () => 'model'});
            await admitted.promise;
        }
        p.props.vm = {};
        if (stage === 'download') download.resolve({ok: true, text: async () => 'model'});
        else scene.resolve();
        assert.equal(await opening, false);
        assert.deepEqual(events, []);
    });
}

test('changing the Robot Lab VM aborts both in-flight model and program transfers', () => {
    const update = paneMethod('componentDidUpdate (', '\n    editorMenuActions ()', {notifyEditorMenuActions () {}});
    const previousVm = {};
    const model = new AbortController();
    const program = new AbortController();
    const pane = {
        props: {vm: {}}, state: {programLoading: true}, shippedRequest: model, programRequest: program,
        releaseRadioConnection () {}, setState: applyState
    };
    update.call(withRuntimeChange(pane), {vm: previousVm}, {...pane.state});
    assert.equal(model.signal.aborted, true);
    assert.equal(program.signal.aborted, true);
    assert.equal(pane.state.programLoading, false);
});

test('stopping a Robot Lab example releases it without waiting for the Code editor', async () => {
    const delivered = gate();
    const entry = {example: 'pending.bw', file: 'robot.ldr'};
    const loadExample = paneMethod('async loadExample (', '\n    /**', {
        fetch: async () => ({ok: true, text: async () => 'SAY 42'}),
        window: {dispatchEvent: event => { delivered.resolve(event.detail); }}
    });
    const pane = {
        props: {vm: {}}, state: {}, lib: {PROGRAMS_BASE: ''}, shippedModel: () => entry,
        setState: applyState
    };
    const loading = loadExample.call(pane);
    const request = await delivered.promise;
    assert.equal(request.isCurrent(), true);
    pane.programRequest.abort();
    assert.equal(await loading, false);
    assert.equal(request.signal.aborted, true);
    assert.equal(request.isCurrent(), false);
});

test('closing a lesson during download leaves the reopened gallery alone', async () => {
    const downloading = gate();
    const delivered = gate();
    const request = new AbortController();
    const {p, events} = make();
    Object.assign(p, new Function('fetch', 'modelKey', `return ({${method}, ${galleryMethod}});`)(
        () => { delivered.resolve(); return downloading.promise; }, entry => entry.file), {
        openText: () => assert.fail('closed lesson installed a model'),
        closeExamples: () => assert.fail('closed lesson dismissed the gallery')
    });
    const opening = p.openGalleryExample('example.ldr', false, request);
    await delivered.promise;
    request.abort();
    p.state.examplesOpen = true;
    downloading.resolve({ok: true, text: async () => 'model text'});
    assert.equal(await opening, false);
    assert.deepEqual(events, []);
    assert.equal(p.state.examplesOpen, true);
});

for (const superseded of [false, true]) {
    test(`closing a lesson ${superseded ? 'preserves a newer' : 'aborts its own'} program load`, async () => {
        const {p, events} = make();
        const request = new AbortController();
        let program;
        const started = gate();
        const loading = gate();
        const newer = new AbortController();
        p.loadExample = ({request: incoming}) => {
            program = p.programRequest = incoming ?? new AbortController();
            p.state.programLoading = true;
            started.resolve();
            return loading.promise;
        };
        const opening = openShipped.call(p, 'example.ldr', {includeProgram: true, updateTitle: true, request});
        await started.promise;
        if (superseded) p.programRequest = newer;
        request.abort();
        assert.equal(program.signal.aborted, true);
        assert.equal(newer.signal.aborted, false);
        assert.equal(p.state.programLoading, superseded);
        loading.resolve(false);
        assert.equal(await opening, false);
        assert.deepEqual(events, ['pause']);
    });
}

test('closing a lesson during scene preparation prevents its program from starting', async () => {
    const {p, events} = make();
    const request = new AbortController();
    const started = gate();
    const building = gate();
    p.openText = async (_text, _name, _key, options) => {
        p.state.programLoading = options.programLoading;
        started.resolve();
        await building.promise;
    };
    p.loadExample = () => assert.fail('closed lesson installed a program');
    const opening = openShipped.call(p, 'example.ldr', {includeProgram: true, updateTitle: true, request});
    await started.promise;
    request.abort();
    building.resolve();
    await opening;
    assert.equal(p.state.programLoading, false);
    assert.deepEqual(events, []);
});

for (const selection of ['missing', 'blocked', 'aborted']) {
    test(`a refused (${selection}) model selection leaves the active scene and program alone`, async () => {
        const {p, events} = make();
        const scene = p.shippedRequest = new AbortController();
        const program = p.programRequest = new AbortController();
        const request = new AbortController();
        p.state.status = 'running';
        p.state.programLoading = true;
        if (selection === 'blocked') p.lib.MODELS[0].blocked = true;
        if (selection === 'aborted') request.abort();
        await openShipped.call(p, selection === 'missing' ? 'unknown.ldr' : 'example.ldr',
            {includeProgram: true, request});
        assert.equal(scene.signal.aborted, false);
        assert.equal(program.signal.aborted, false);
        assert.equal(p.state.programLoading, true);
        assert.equal(p.state.status, 'running');
        assert.deepEqual(events, []);
    });
}

test('Robot Lab leaves a running model alone until the replacement file is ready', async () => {
    const download = gate();
    const {p, events} = make();
    p.state.status = 'running';
    const methods = new Function('fetch', 'modelKey', `return ({${method}, ${galleryMethod}});`)(
        () => download.promise, entry => entry.file);
    Object.assign(p, methods, {closeExamples () { events.push('close'); }});
    const opening = p.openGalleryExample('example.ldr', true);
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(events, []);
    download.resolve({ok: true, text: async () => 'model contents'});
    assert.equal(await opening, true);
    assert.deepEqual(events, ['pause', 'program', 'Example', 'close']);
});

for (const outcome of ['loaded', 'refused', 'replaced']) {
    test(`toolbar Run waits while the dropdown downloads a model and its program, then ${outcome}`, async () => {
        const program = gate();
        const {p} = make();
        let runs = 0;
        const methods = new Function('fetch', 'modelKey', `return ({${method}});`)(
            path => path.endsWith('.bw') ? program.promise : Promise.resolve({ok: true, text: async () => 'model text'}),
            entry => entry.file);
        Object.assign(p, methods, {
            setState: applyState, t: (_key, {error}) => error, openSelectedModel: paneMethod('async openSelectedModel', '\n    openExamples ('),
            runFromToolbar: paneMethod('async runFromToolbar', '\n    /**'),
            hasRobotProgram: () => true, run: async () => { runs++; }
        });
        const opening = p.openSelectedModel('example.ldr');
        await new Promise(resolve => setImmediate(resolve));
        await p.runFromToolbar();
        assert.equal(runs, 0, 'Run would start the robot that is about to be replaced');
        assert.ok(p.state.modelOpening);

        let newer;
        if (outcome === 'replaced') {
            newer = p.openSelectedModel('example.ldr');
            await new Promise(resolve => setImmediate(resolve));
        }
        program.resolve(outcome === 'refused' ? {ok: false, status: 503} : {ok: true, text: async () => 'program'});
        await Promise.all([opening, newer]);
        assert.equal(p.state.modelOpening, null);
        await p.runFromToolbar();
        assert.equal(runs, 1);
    });
}

test('opening a Code example leaves a gallery opened during its download visible', async () => {
    const {p: base, events} = make();
    const download = gate();
    const opening = gate();
    const requestStart = source.indexOf('    openRequestedCodeExample =');
    const requestBody = source.slice(requestStart, source.indexOf('\n    /**', requestStart));
    const RequestHost = requestHost(requestBody);
    const p = Object.assign(new RequestHost(), base, {api: {}, props: {...base.props, vm: {runtime: {}}}});
    const methods = new Function('fetch', 'modelKey', `return ({${method}, ${galleryMethod}});`)(
        () => download.promise, entry => entry.file);
    p.openShipped = methods.openShipped;
    p.openGalleryExample = async (...args) => {
        try { return await methods.openGalleryExample.apply(p, args); }
        finally { opening.resolve(); }
    };
    p.closeExamples = () => assert.fail('Code handoff closed the gallery');
    p.openRequestedCodeExample({detail: {example: 'example.ldr'}});
    p.state.examplesOpen = true;
    download.resolve({ok: true, text: async () => 'model contents'});
    await opening.promise;
    assert.equal(p.state.examplesOpen, true);
    assert.deepEqual(events, ['pause', 'program', 'Example']);
});

const importFile = (name = 'robot.ldr') => ({target: {files: [{name, arrayBuffer: async () => new ArrayBuffer(0)}]}});
const importMethod = (fixtures = {}) => paneMethod('async openImported (event)', '    async openText (', {MODEL_TITLE: 'Robot Lab', ...fixtures});

test('superseded LDD imports do not prepare the extended catalog', async () => {
    const entered = gate();
    const decoded = gate();
    const load = importMethod();
    let catalogLoads = 0;
    const pane = {
        props: {vm: {}},
        lib: {
            fetchLDrawClosure: async () => ({read: () => ''}),
            openModelFile (_name, _bytes, {prepareCatalog}) {
                entered.resolve(prepareCatalog);
                return decoded.promise;
            },
            catalogFor () { catalogLoads++; }
        },
        openText: () => assert.fail('superseded model reached the scene')
    };
    const pending = load.call(pane, importFile('robot.lxf'));
    const prepareCatalog = await entered.promise;
    pane.props = {vm: {}};
    await prepareCatalog(['32523.dat']);
    decoded.resolve({text: 'new', name: 'robot.ldr', refusals: []});
    await pending;
    assert.equal(catalogLoads, 0);
});

test('a scene loader exception is reported as a file error', async () => {
    const pane = {
        state: {}, lastText: 'original', text: {fileErrors: {}}, setState: applyState,
        t: (_key, {name, error}) => `${name}: ${error}`,
        lib: {openModelFile: async () => ({text: 'new', name: 'robot.ldr', refusals: []})},
        openText: async () => { throw new Error('Physics failed'); }
    };
    await importMethod().call(pane, importFile());
    assert.equal(pane.state.message, 'robot.ldr: Physics failed');
    assert.equal(pane.lastText, 'original');
});

test('queued import notes are only applied to the scene that was imported', async () => {
    const warnings = [{code: 'unknown-part'}];
    const pane = {
        state: {issues: []}, lib: {
            openModelFile: async () => ({text: 'new', name: 'robot.ldr', refusals: warnings}),
            mergeImportIssues: (imported, issues) => [...imported, ...issues]
        },
        async openText () { this.loadToken = {}; },
        setState (update) { this.queued = update; }
    };
    await importMethod().call(pane, importFile());
    assert.deepEqual(pane.queued(pane.state), {issues: warnings});
    pane.loadToken = {};
    assert.equal(pane.queued(pane.state), null);
});

test('a physics-refused model keeps the previous scene identity and unsaved Build edits', async () => {
    const original = {text: 'original', name: 'original.ldr'};
    const editor = {model: 'work in progress'};
    const pane = {
        state: {mode: 'build', modelFile: original.name, selection: ['brick'], mat: 'sumo'},
        opened: original, editor, measurementModels: new Map(),
        lib: {
            catalogFor: async () => {},
            SimSession: {fromText: async () => ({session: null, model: {}, issues: [{message: 'Invalid model'}]})},
            runBlockers: () => []
        },
        rememberMeasurementHistory () {}, clearReplay () {}, teardown () {}, physicsClient () {},
        teardownEditor () { this.editor = null; },
        setState: applyState, t: (_key, {error}) => error
    };
    const open = paneMethod('async openText (', '\n    /**');
    assert.equal(await open.call(pane, 'replacement', 'new.ldr', null, {mat: 'wall', openInSimulate: true}), false);
    assert.equal(pane.state.status, 'failed');
    assert.equal(pane.state.message, 'Invalid model');
    assert.equal(pane.opened, original);
    assert.equal(pane.state.modelFile, original.name);
    assert.equal(pane.state.mat, 'sumo');
    assert.equal(pane.editor, editor);
    assert.equal(pane.state.mode, 'build');
    assert.deepEqual(pane.state.selection, ['brick']);
});

test('the gallery accepts a working Robot Lab scene with a renderer warning', async () => {
    const methods = new Function('fetch', 'modelKey', `return ({${method}, ${galleryMethod}});`)(
        async () => ({ok: true, text: async () => 'model text'}), entry => entry.file);
    const {p, events} = make();
    const open = p.openText.bind(p);
    Object.assign(p, methods, {
        async openText (...args) {
            await open(...args);
            this.state.message = 'WebGL unavailable. Showing the 2D view.';
        },
        closeExamples: () => events.push('close')
    });
    assert.equal(await p.openGalleryExample('example.ldr', false), true);
    assert.deepEqual(events, ['Example', 'close']);
    assert.match(p.state.message, /Showing the 2D view/);
});

test('only the current Robot Lab export can report its error', async () => {
    const old = gate();
    const current = gate();
    const requests = [old, current];
    const save = paneMethod('async saveAs (format)', '\n    /**', {isStorableName: () => true, MODEL_TITLE: 'Robot Lab'});
    const pane = {
        state: {modelFile: 'robot.ldr'}, session: {model: {}}, setState: applyState,
        lib: {saveModelFile: () => requests.shift().promise}, t: (_key, {error}) => error
    };
    const previousExport = save.call(pane, 'ldr');
    const latestExport = save.call(pane, 'io');
    current.reject('Could not write archive');
    await latestExport;
    old.reject(new Error('Old failure'));
    await previousExport;
    assert.equal(pane.state.message, 'Could not write archive');
});

test('firmware stays stopped after the replacement scene refuses to load', async () => {
    let starts = 0;
    const instructions = ['start'];
    const pane = {
        state: {route: 'firmware', status: 'ready'},
        opened: {text: 'original', name: 'original.ldr'}, text: {}, setState: applyState,
        compileFirmware: () => ({program: {instructions}}),
        async openText () {
            this.firmware = {program: {key: JSON.stringify(instructions), start: async () => { starts++; }}};
            this.state.status = 'failed';
            return false;
        }
    };
    await paneMethod('async runFirmware ()', '\n    /**').call(pane);
    assert.equal(starts, 0);
    assert.equal(pane.state.status, 'failed');
});

test('leaving Build keeps the model filename and reports a serialization failure without dropping edits', async () => {
    const exitBuild = paneMethod('async exitBuild ()', '\n    /**', {MODEL_TITLE: 'Robot Lab', isStorableName: Boolean});
    const editor = {model: 'edited'};
    const pane = {
        state: {mode: 'build', modelFile: 'my-robot.ldr'}, editor, setState: applyState, t: (_key, {error}) => error,
        lib: {serializeModel: () => { throw new Error('Invalid placement'); }},
        openText: () => assert.fail('invalid model reached Simulate')
    };
    await exitBuild.call(pane);
    assert.equal(pane.editor, editor);
    assert.equal(pane.state.message, 'Invalid placement');
    pane.lib.serializeModel = (_model, {name}) => { assert.equal(name, 'my-robot.ldr'); return 'edited'; };
    pane.openText = async (_text, name) => assert.equal(name, 'my-robot.ldr');
    await exitBuild.call(pane);
    assert.equal(pane.lastText, 'edited');
});

test('exporting from Build uses the original filename and the edited model’s author', async () => {
    const save = paneMethod('async saveAs (format)', '\n    /**', {
        isStorableName: Boolean, MODEL_TITLE: 'Robot Lab',
        downloadBlob: () => {}
    });
    const pane = {
        state: {modelFile: 'my-robot.ldr'}, editor: {model: {attribution: {author: 'Model Author'}}},
        opened: {text: '0 Author: Previous Author\n'}, setState: applyState,
        lib: {async saveModelFile (_model, _format, {name, author}) {
            assert.equal(name, 'my-robot.ldr');
            assert.equal(author, 'Model Author');
            return {data: '', filename: name, mime: 'text/plain'};
        }}
    };
    await save.call(pane, 'ldr');
    assert.equal(pane.state.message, undefined);
});

test('closing Challenges while a scene loads does not reopen the panel or arm the judge', async () => {
    const pending = gate();
    const start = paneMethod('async startChallenge (id)', '\n    /**');
    const close = paneMethod('closeChallenges ()', '\n    /**');
    const pane = {
        state: {mat: 'plain', challengesOpen: true}, session: {},
        lib: {CHALLENGES: [{id: 'line', mat: 'line-oval'}]}, setMat: () => pending.promise,
        armChallenge () { assert.fail('closed panel armed a challenge'); },
        setState (update, done) { Object.assign(this.state, typeof update === 'function' ? update(this.state) : update); done?.(); }
    };
    const opening = start.call(pane, 'line');
    close.call(pane);
    pending.resolve(true);
    await opening;
    assert.equal(pane.state.challengesOpen, false);
    assert.equal(pane.state.challenge, undefined);
});

test('closing Challenges also cancels a queued React update that would have reopened it', async () => {
    const queued = gate();
    const start = paneMethod('async startChallenge (id)', '\n    /**');
    const close = paneMethod('closeChallenges ()', '\n    /**');
    const pane = {
        state: {mat: 'plain', challengesOpen: true}, session: {},
        lib: {CHALLENGES: [{id: 'line', mat: 'line-oval'}]}, async setMat(mat) { this.state.mat = mat; return true; },
        armChallenge () { assert.fail('closed panel armed a challenge'); },
        setState (update, done) {
            if (typeof update === 'function') queued.resolve(() => { Object.assign(this.state, update(this.state)); done(); });
            else Object.assign(this.state, update);
        }
    };
    const opening = start.call(pane, 'line');
    const apply = await queued.promise;
    close.call(pane);
    apply();
    await opening;
    assert.equal(pane.state.challengesOpen, false);
    assert.equal(pane.state.challenge, undefined);
});

test('an unexpected challenge setup failure is displayed without replacing the active challenge', async () => {
    const pane = {
        state: {mat: 'plain', challenge: 'original'}, session: {},
        lib: {CHALLENGES: [{id: 'line', mat: 'line-oval'}]}, setMat: async () => { throw new Error('Physics unavailable'); },
        t: (_key, {error}) => error, setState: applyState
    };
    await paneMethod('async startChallenge (id)', '\n    /**').call(pane, 'line');
    assert.equal(pane.state.message, 'Physics unavailable');
    assert.equal(pane.state.challenge, 'original');
});

test('a catalogue preview for the same part shares one slot and marks the image transient', async () => {
    const preview = paneMethod('cataloguePreview (part)', '\n    /**');
    const running = gate();
    const calls = [];
    const pane = {catalogFiles: {files: new Map()}, thumbs: {
        restore(part, color, options) { calls.push([part, color, options]); return running.promise; }
    }};
    const one = preview.call(pane, 'beam.dat');
    const two = preview.call(pane, 'BEAM.DAT');
    assert.equal(one, two);
    assert.deepEqual(calls, [['beam.dat', undefined, {transient: true}]]);
    running.resolve('cached');
    assert.equal(await two, 'cached');
});

test('cancelled Build previews settle queued rows and the replacement starts before old downloads finish', async () => {
    const preview = paneMethod('cataloguePreview (part)', '\n    /**');
    const cancel = paneMethod('cancelCataloguePreviews ()', '\n    /**');
    const gateThumb = gate();
    const pane = {catalogFiles: {files: new Map()}, thumbs: {restore: () => gateThumb.promise}};
    const old = Array.from({length: 5}, (_, i) => preview.call(pane, `old-${i}.dat`));
    cancel.call(pane);
    pane.thumbs = {restore: async () => 'new'};
    assert.equal(await old[4], null);
    assert.equal(await preview.call(pane, 'new.dat'), 'new');
    gateThumb.resolve('old');
    assert.deepEqual(await Promise.all(old), [null, null, null, null, null]);
});

test('a rejected thumbnail cache restore falls back to the draw queue without forcing a failed-paint update', async () => {
    const request = paneMethod('requestThumb (part)', '\n    /**');
    const draw = paneMethod('drawThumbs ()', '\n    /**');
    let updates = 0;
    const pane = {thumbQueue: new Set(), thumbRestores: new Set(), state: {thumbTick: 0},
        thumbs: {has: () => false, restore: () => Promise.reject(new Error('cache disabled')), render: () => null},
        setState() { updates++; }};
    request.call(pane, 'beam.dat');
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual([...pane.thumbQueue], ['beam.dat']);
    assert.equal(pane.thumbRestores.size, 0);
    draw.call(pane);
    assert.equal(updates, 0);
    pane.thumbs.render = () => 'drawn';
    pane.thumbQueue.add('beam.dat');
    draw.call(pane);
    assert.equal(updates, 1);
});

for (const paneFirst of [true, false]) {
    test(`an acknowledged Robot Lab open stays on Code with the ${paneFirst ? 'pane' : 'GUI'} listener first`, async () => {
        const vm = {runtime: {}};
        const host = new EventTarget();
        const loaded = gate();
        const result = gate();
        const activated = [];
        const wanted = [];
        const views = [];
        let opens = 0;
        const pane = Object.assign(new RequestedExampleHost(), {
            api: {}, props: {vm},
            async openGalleryExample(key, includeProgram, request, {handoff}) {
                opens++;
                this.shippedRequest = request;
                assert.equal(key, 'driving-base.ldr');
                assert.equal(includeProgram, true);
                assert.equal(handoff.isCurrent(), true);
                return loaded.promise;
            }
        });
        const gui = makeGuiListener({vm, onActivateTab: tab => activated.push(tab)}, value => wanted.push(value), 5,
            value => views.push(value));
        for (const listener of paneFirst ? [pane.openRequestedCodeExample, gui] : [gui, pane.openRequestedCodeExample]) {
            host.addEventListener('bw-open-robot-lab', listener);
        }
        const event = new CustomEvent('bw-open-robot-lab', {cancelable: true, detail: {
            example: 'driving-base.ldr', dock: 'robots', onResult: result.resolve
        }});
        assert.equal(host.dispatchEvent(event), false);
        assert.equal(opens, 1);
        assert.equal(vm.runtime.bwRobotLabCodeExample, undefined);
        assert.deepEqual(wanted, [true]);
        assert.deepEqual(views, [{fullWidth: true, dock: 'robots'}]);
        assert.deepEqual(activated, []);
        loaded.resolve(true);
        assert.deepEqual(await result.promise, {ok: true});
        assert.deepEqual(activated, []);
    });
}

test('a cold Robot Lab cancels the superseded queued request and claims the latest one after restoration', async () => {
    const vm = {runtime: {}};
    const out = [];
    const gui = makeGuiListener({vm, onActivateTab: () => assert.fail('activated before receipt')}, () => {}, 5);
    for (const example of ['old.ldr', 'latest.ldr']) {
        const event = new CustomEvent('bw-open-robot-lab', {cancelable: true, detail: {
            example, onResult: reply => out.push([example, reply])
        }});
        gui(event);
        assert.equal(event.defaultPrevented, true);
    }
    const pane = Object.assign(new RequestedExampleHost(), {api: {}, props: {vm}, startingExampleHost: true,
        async openGalleryExample(key, includeProgram, request) {
            assert.equal(key, 'latest.ldr');
            assert.equal(includeProgram, true);
            this.shippedRequest = request;
            return true;
        }});
    await pane.openRequestedCodeExample();
    assert.deepEqual(out, [['old.ldr', {ok: false, cancelled: true}]]);
    pane.startingExampleHost = false;
    await pane.openRequestedCodeExample();
    assert.deepEqual(out, [['old.ldr', {ok: false, cancelled: true}], ['latest.ldr', {ok: true}]]);
});

test('closing the Code picker removes a cold Robot Lab request from the project', () => {
    const vm = {runtime: {}};
    const out = [];
    const controller = new AbortController();
    const gui = makeGuiListener({vm}, () => {}, 5);
    gui(new CustomEvent('bw-open-robot-lab', {cancelable: true, detail: {
        example: 'driving-base.ldr', signal: controller.signal, onResult: reply => out.push(reply)
    }}));
    controller.abort();
    assert.equal(vm.runtime.bwRobotLabCodeExample, undefined);
    assert.deepEqual(out, [{ok: false, cancelled: true}]);
});

for (const failure of ['GUI chunk', 'simulation import']) {
    test(`a cold Robot Lab reports a failed ${failure} to Code`, async () => {
        const vm = {runtime: {}};
        const result = gate();
        const gui = makeGuiListeners({vm}, () => {}, 5);
        const reason = `Unavailable ${failure}`;
        gui.onOpen(new CustomEvent('bw-open-robot-lab', {cancelable: true, detail: {
            example: 'driving-base.ldr', onResult: result.resolve
        }}));
        if (failure === 'GUI chunk') gui.onError({detail: {name: 'Robots', message: reason}});
        else {
            const pane = Object.assign(new RequestedExampleHost(), {props: {vm}, exampleHostError: reason});
            await pane.openRequestedCodeExample();
        }
        assert.deepEqual(await result.promise, {ok: false, error: reason});
        assert.equal(vm.runtime.bwRobotLabCodeExample, undefined);
    });
}

for (const cancelledBy of ['Code', 'a replacement scene']) {
    test(`cancellation by ${cancelledBy} settles a running handoff once while the old load drains`, async () => {
        const controller = new AbortController();
        const loading = gate();
        const replies = [];
        const pane = Object.assign(new RequestedExampleHost(), {api: {}, props: {vm: {runtime: {}}},
            openGalleryExample(_key, _program, request) {
                this.shippedRequest = request;
                return loading.promise;
            },
            setState: () => assert.fail('cancelled request reported an error')});
        const opening = pane.openRequestedCodeExample({detail: {
            example: 'driving-base.ldr', signal: controller.signal, onResult: reply => replies.push(reply)
        }});
        (cancelledBy === 'Code' ? controller : pane.shippedRequest).abort();
        assert.deepEqual(replies, [{ok: false, cancelled: true}]);
        loading.reject(new Error('Late failure'));
        await opening;
        assert.equal(replies.length, 1);
    });
}

for (const outcome of ['cancelled during preparation', 'scene refused']) {
    test(`Code handoff preserves the active scene when the candidate is ${outcome}`, async () => {
        const openText = paneMethod('async openText (', '\n    /**');
        const preparing = gate();
        const catalogue = gate();
        const signal = new AbortController();
        const session = {};
        const pane = {
            shippedRequest: signal, session, state: {status: 'ready', route: 'scratch'},
            rememberMeasurementHistory () {},
            measurementModels: new Map(),
            clearReplay: () => assert.fail('replaced the old replay'),
            teardown: () => assert.fail('disposed the active scene'),
            setState: applyState, t: (_key, {error}) => error,
            lib: {
                catalogFor () { preparing.resolve(); return catalogue.promise; },
                prepareModel () {
                    assert.equal(outcome, 'scene refused');
                    return {mechanism: null, issues: [{message: 'Invalid model'}]};
                },
                SimSession: {fromText: () => assert.fail('refused scene reached the physics worker')}
            }
        };
        const opening = openText.call(pane, 'replacement', 'replacement.ldr', 'replacement.ldr', {
            shippedRequest: signal, handoff: {isCurrent: () => !signal.signal.aborted}
        });
        await preparing.promise;
        assert.equal(pane.state.status, 'ready');
        if (outcome === 'cancelled during preparation') signal.abort();
        catalogue.resolve();
        assert.equal(Boolean(await opening), false);
        assert.equal(pane.session, session);
        assert.equal(pane.state.status, 'ready');
        if (outcome === 'scene refused') assert.equal(pane.state.message, 'Invalid model');
    });
}

for (const canSend of [true, false]) {
    test(`a Code gallery RCX load ${canSend ? 'publishes source after download' : 'leaves the draft alone on download failure'}`, async () => {
        const loadRcxExample = paneMethod('async loadRcxExample (', '\n    /**', {
            window: {dispatchEvent: () => assert.fail('source published before RCX download')}, CustomEvent: class {}
        });
        const order = [];
        const pane = {
            lib: {selectRcxTarget: () => order.push('target')},
            props: {vm: {runtime: {
                async nqcCompile () { order.push('compile'); return {ok: true, bytes: Uint8Array.of(1)}; },
                async rcxDownload () { order.push('download'); return {ok: canSend, log: 'Download failed'}; }
            }}},
            setState: ({message}) => order.push(message),
            t: (_key, {error}) => error
        };
        assert.equal(await loadRcxExample.call(pane, 'task main() {}', () => true, async () => {
            order.push('source');
            return true;
        }), canSend);
        assert.deepEqual(order, ['compile', 'target', 'download', canSend ? 'source' : 'Download failed']);
    });
}

test('a queued Code example prepares the Robot Lab tab without switching away from Code', () => {
    const tab = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/robot-lab-tab.jsx', import.meta.url), 'utf8');
    const constructor = scopeAfter(tab, '    constructor (props)');
    const onOpen = scopeAfter(tab, '    onOpen (event)');
    const take = scopeAfter(tab, '    take ()');
    const events = [];
    const Tab = new Function('Component', 'robotExampleIsCurrent', 'window', `return class extends Component {
        constructor (props) ${constructor}
        onOpen (event) ${onOpen}
        take () ${take}
        onRelease () {}
    };`)(class {
        constructor (props) { this.props = props; }
        setState (change) { Object.assign(this.state, change); }
    }, robotExampleIsCurrent, {dispatchEvent: event => events.push(event)});
    const vm = {runtime: {}};
    const detail = {example: 'driving-base.ldr', onResult () {}};
    queueRobotLabExample(vm.runtime, detail);
    const cold = new Tab({vm, isVisible: false, tabIndex: 5});
    assert.equal(cold.state.opened, true);
    const warm = new Tab({vm: {runtime: {}}, isVisible: false, tabIndex: 5});
    warm.onOpen({detail: {...detail, isCurrent: () => false}});
    assert.equal(warm.state.opened, false);
    warm.onOpen({detail});
    assert.equal(warm.state.opened, true);
    assert.deepEqual(events, []);
    warm.onOpen({});
    assert.equal(events.at(-1).detail.index, 5);
});

test('Code recipes choose their shipped Blocks route instead of inheriting a previous firmware session', async () => {
    const {p} = make();
    p.state.route = 'firmware';
    p.openGalleryExample = paneMethod('async openGalleryExample (', '    closeExamples ()', {modelKey: entry => entry.file});
    p.openShipped = async (_key, {route, handoff}) => {
        assert.equal(route, 'scratch');
        assert.equal(handoff.isCurrent(), true);
        return true;
    };
    assert.equal(await p.openGalleryExample('example.ldr', true, new AbortController(), {
        closeGallery: false, handoff: {isCurrent: () => true}
    }), true);
});

for (const [label, filename, response, expected] of [
    ['unavailable program', 'example.bw', async () => ({ok: false, status: 404}), /example.bw: HTTP 404/],
    ['interrupted program body', 'example.nqc', async () => ({ok: true, text: async () => { throw new Error('Connection interrupted'); }}),
        /Connection interrupted/],
    ['blank program', 'example.bw', async () => ({ok: true, text: async () => '  \r\n'}), /program file is empty/],
    ['invalid Blocks JSON', 'example.blocks.json', async () => ({ok: true, text: async () => '{'}), /Blocks program file is invalid/],
    ['malformed Blocks extensions', 'example.blocks.json',
        async () => ({ok: true, text: async () => '{"blocks":{"flag":{"opcode":"event_whenflagclicked"}},"extensions":17}'}),
        /Blocks program file is invalid/],
    ['empty Blocks project', 'example.blocks.json', async () => ({ok: true, text: async () => '{"blocks":{}}'}),
        /Blocks program file is invalid/]
]) {
    test(`opening an example with an ${label} preserves the running scene`, async () => {
        const {p, events, builds} = make('plain');
        const original = p.session;
        p.state.status = 'running';
        p.props.vm = {editingTarget: {id: 'sprite'}};
        p.lib.MODELS[0].example = filename;
        p.lib.MODELS_BASE = 'models/';
        p.lib.PROGRAMS_BASE = 'programs/';
        p.t = (_key, {error}) => error;
        const requested = [];
        const loader = new Function('fetch', 'modelKey', `return ({${method}}).openShipped;`)(
            url => {
                requested.push(url);
                return url.startsWith('models/') ? {ok: true, text: async () => 'replacement model'} : response();
            }, entry => entry.file);
        assert.equal(await loader.call(p, 'example.ldr', {includeProgram: true, updateTitle: true}), false);
        assert.deepEqual(requested, ['models/example.ldr', 'programs/' + filename]);
        assert.equal(p.session, original);
        assert.equal(p.state.status, 'running');
        assert.equal(p.state.mat, 'plain');
        assert.deepEqual(builds, []);
        assert.deepEqual(events, []);
        assert.match(p.state.message, expected);
    });
}

test('a Blocks example downloaded for one sprite cannot replace its model after the sprite changes', async () => {
    const {p, builds} = make('plain');
    const original = p.session;
    const body = gate();
    const reading = gate();
    p.props.vm = {editingTarget: {id: 'original'}};
    p.lib.MODELS[0].example = 'example.blocks.json';
    p.lib.MODELS_BASE = 'models/';
    p.lib.PROGRAMS_BASE = 'programs/';
    p.t = (_key, {error}) => error;
    const loader = new Function('fetch', 'modelKey', `return ({${method}}).openShipped;`)(
        url => url.startsWith('models/') ? {ok: true, text: async () => 'replacement model'} :
            {ok: true, text: () => { reading.resolve(); return body.promise; }}, entry => entry.file);
    const opening = loader.call(p, 'example.ldr', {includeProgram: true});
    assert.equal(await Promise.race([reading.promise.then(() => 'reading'), opening]), 'reading');
    p.props.vm.editingTarget = {id: 'current'};
    body.resolve('{"blocks":{"flag":{"opcode":"event_whenflagclicked"}}}');
    assert.equal(await opening, false);
    assert.deepEqual(builds, []);
    assert.equal(p.session, original);
    assert.match(p.state.message, /selected sprite changed/);
});

for (const refusal of ['missing parts catalogue', 'invalid geometry', 'cancelled during preparation']) {
    test(`a regular model open preserves the previous scene after ${refusal}`, async () => {
        const original = {model: 'original'};
        const catalog = gate();
        const started = gate();
        const request = new AbortController();
        const pane = {
            props: {vm: {}}, shippedRequest: request, session: original, measurementModels: new Map(),
            state: {status: 'running', route: 'scratch', mat: 'plain'},
            lib: {
                catalogFor () { started.resolve(); return catalog.promise; },
                prepareModel () { return {issues: [{message: 'Invalid model'}]}; },
                SimSession: {fromText () { assert.fail('invalid or cancelled model reached the worker'); }}
            },
            rememberMeasurementHistory () {}, clearReplay () {}, teardown () { this.session = null; },
            setState: applyState, t: (_key, {error}) => error, pause () { this.state.status = 'paused'; }
        };
        const open = paneMethod('async openText (', '\n    /**');
        const opening = open.call(pane, 'replacement', 'new.ldr', 'new.ldr', {shippedRequest: request});
        await started.promise;
        try {
            assert.equal(pane.session, original);
            assert.equal(pane.state.status, 'running');
        } finally {
            if (refusal === 'missing parts catalogue') catalog.reject(new Error('Parts catalogue unavailable'));
            else {
                if (refusal === 'cancelled during preparation') request.abort();
                catalog.resolve();
            }
        }
        assert.equal(Boolean(await opening), false);
        assert.equal(pane.session, original);
        assert.equal(pane.state.status, 'running');
        if (refusal === 'missing parts catalogue') assert.match(pane.state.message, /catalogue unavailable/);
        if (refusal === 'invalid geometry') assert.match(pane.state.message, /Invalid model/);
    });
}

for (const reason of ['replacement scene', 'replacement project', 'replacement editor', 'newer save']) {
    test(`a model export from a ${reason} cannot publish stale bytes`, async () => {
        const first = gate();
        const saves = [];
        const archive = {data: 'old bytes', filename: 'old.io', mime: 'application/zip'};
        let legacyBlob;
        const save = paneMethod('async saveAs (format)', '\n    /**', {
            isStorableName: Boolean, MODEL_TITLE: 'Robot Lab',
            URL: {createObjectURL: blob => { legacyBlob = blob; return 'blob:legacy'; }, revokeObjectURL () {}},
            document: {createElement: () => ({click () { saves.push([this.download, legacyBlob.size]); }})},
            setTimeout: () => {},
            downloadBlob: async (name, blob, {isCurrent}) => {
                assert.equal(isCurrent(), true);
                saves.push([name, await blob.text()]);
            }
        });
        const unexpected = [];
        const pane = {
            state: {modelFile: 'old.ldr'}, session: {model: {}}, props: {vm: {}}, loadToken: {},
            lib: {saveModelFile: () => first.promise}, setState: applyState,
            t: (_key, {error}) => { unexpected.push(error); return error; }
        };
        const opening = save.call(pane, 'io');
        if (reason === 'replacement scene') pane.session = {model: {}};
        if (reason === 'replacement project') pane.props.vm = {};
        if (reason === 'replacement editor') pane.editor = {model: {}};
        if (reason === 'newer save') {
            pane.lib.saveModelFile = async () => ({...archive, filename: 'new.io', data: 'new bytes'});
            await save.call(pane, 'io');
        }
        first.resolve(archive);
        await opening;
        assert.deepEqual(saves, reason === 'newer save' ? [['new.io', 'new bytes']] : []);
        assert.deepEqual(unexpected, []);
    });
}

test('the Robot Lab example stays busy through mat preparation and reports a late build failure', async () => {
    const rebuilding = gate();
    const ready = gate();
    const start = paneMethod('async loadExample (', '\n    /**', {
        fetch: async () => ({ok: true, text: async () => '{}'})
    });
    const pane = {
        props: {vm: {editingTarget: {}}}, state: {mat: 'plain'}, lib: {PROGRAMS_BASE: ''},
        text: {exampleGoal: {}}, shippedModel: () => model,
        loadBlocksExample: async () => true,
        setMat () { ready.resolve(this.state.programLoading); return rebuilding.promise; },
        setState (update, done) { applyState.call(this, update); done?.(); },
        t: (_key, {error}) => error
    };
    const model = {example: 'bot.blocks.json', mat: 'wall'};
    const loading = start.call(pane, {onReady: () => assert.fail('failed mat reported ready')});
    const busy = await ready.promise;
    rebuilding.reject(new Error('Worker could not open the mat'));
    const result = await loading.catch(error => error);
    assert.equal(busy, true);
    assert.equal(result, false);
    assert.equal(pane.state.programLoading, false);
    assert.match(pane.state.message, /could not open the mat/);
});

test('a scene retired by a pause listener leaves the working simulation in place', async () => {
    const request = new AbortController();
    const previous = {model: 'original'};
    const pane = {
        props: {vm: {}}, shippedRequest: request, session: previous, measurementModels: new Map(),
        state: {status: 'running', route: 'scratch'},
        lib: {catalogFor: async () => {}, prepareModel: () => ({mechanism: {}}),
            SimSession: {fromText () { assert.fail('superseded scene reached the worker'); }}},
        rememberMeasurementHistory () {}, clearReplay () {}, teardown () { this.session = null; },
        pause () { request.abort(); }, setState: applyState
    };
    const open = paneMethod('async openText (', '\n    /**');
    assert.equal(await open.call(pane, 'replacement', 'new.ldr', 'new.ldr', {shippedRequest: request}), false);
    assert.equal(pane.session, previous);
});

test('Meridian model and source are fetched once and passed intact to scene and program admission', async () => {
    const {p, events} = make();
    const base = new URL('../overlay/scratch-gui/static/sim-lab/', import.meta.url);
    const model = 'models/meridian-linkage.mpd';
    const program = 'programs/meridian-linkage.bw';
    const modelText = readFileSync(new URL(model, base), 'utf8');
    const sourceText = readFileSync(new URL(program, base), 'utf8');
    p.lib.MODELS[0].file = 'meridian-linkage.mpd';
    p.lib.MODELS[0].example = 'meridian-linkage.bw';
    p.lib.MODELS_BASE = 'models/';
    p.lib.PROGRAMS_BASE = 'programs/';
    const open = p.openText.bind(p);
    p.openText = async (text, ...args) => {
        assert.equal(text, modelText);
        assert.deepEqual(events, [model, program]);
        return open(text, ...args);
    };
    p.loadExample = async ({preparedProgram}) => {
        assert.equal(preparedProgram.code, sourceText);
        return true;
    };
    const loader = new Function('fetch', 'modelKey', `return ({${method}}).openShipped;`)(
        url => { events.push(url); return {ok: true, text: async () => readFileSync(new URL(url, base), 'utf8')}; },
        entry => entry.file);
    assert.notEqual(await loader.call(p, 'meridian-linkage.mpd', {includeProgram: true, updateTitle: true}), false);
    assert.deepEqual(events, [model, program, 'pause', 'Example']);
});

test('a queued Code example is visible before notifying the outgoing picker', () => {
    const runtime = {};
    const replies = [];
    const latest = {example: 'latest'};
    queueRobotLabExample(runtime, {example: 'old', onResult (reply) {
        replies.push(['old', reply]);
        queueRobotLabExample(runtime, latest);
    }});
    const middle = {example: 'middle', onResult: reply => replies.push(['middle', reply])};
    assert.equal(queueRobotLabExample(runtime, middle), false);
    assert.equal(takeRobotLabExample(runtime), latest);
    assert.deepEqual(replies, [['old', {ok: false, cancelled: true}], ['middle', {ok: false, cancelled: true}]]);
});

for (const invalidatedBy of ['abort', 'selection change']) {
    test(`a queued Code example settles when the outgoing picker triggers ${invalidatedBy}`, () => {
        const runtime = {};
        const controller = new AbortController();
        const results = [];
        let current = true;
        queueRobotLabExample(runtime, {example: 'old', onResult () {
            if (invalidatedBy === 'abort') controller.abort();
            else current = false;
        }});
        const detail = {example: 'replacement', signal: controller.signal, isCurrent: () => current,
            onResult: reply => results.push(reply)};
        assert.equal(queueRobotLabExample(runtime, detail), false);
        assert.equal(takeRobotLabExample(runtime), null);
        assert.deepEqual(results, [{ok: false, cancelled: true}]);
    });
}

test('repeating a queued Code request keeps one abort listener and delivers one reply', () => {
    const runtime = {};
    const controller = new AbortController();
    const results = [];
    const detail = {example: 'same', signal: controller.signal, onResult: reply => results.push(reply)};
    assert.equal(queueRobotLabExample(runtime, detail), true);
    assert.equal(queueRobotLabExample(runtime, detail), true);
    assert.deepEqual(results, []);
    controller.abort();
    assert.equal(takeRobotLabExample(runtime), null);
    assert.deepEqual(results, [{ok: false, cancelled: true}]);
});

test('a detached Code abort handler cannot cancel a later queue record using the same detail', () => {
    const runtime = {};
    const listeners = [];
    const replies = [];
    const detail = {example: 'same', signal: {addEventListener: (_name, listener) => listeners.push(listener),
        removeEventListener () {}}, onResult: reply => replies.push(reply)};
    queueRobotLabExample(runtime, detail);
    takeRobotLabExample(runtime);
    queueRobotLabExample(runtime, detail);
    listeners[0]();
    assert.equal(runtime.bwRobotLabCodeExample?.detail, detail);
    assert.deepEqual(replies, []);
    listeners[1]();
    assert.equal(takeRobotLabExample(runtime), null);
    assert.deepEqual(replies, [{ok: false, cancelled: true}]);
});

test('a stale unclaimed Code event leaves the newer queued selection available', async () => {
    const runtime = {};
    const replies = [];
    const latest = {example: 'latest', onResult: reply => replies.push(['latest', reply])};
    queueRobotLabExample(runtime, latest);
    const pane = Object.assign(new RequestedExampleHost(), {api: {}, props: {vm: {runtime}},
        openGalleryExample: () => assert.fail('an obsolete example reached the gallery')});
    await pane.openRequestedCodeExample({detail: {example: 'old', isCurrent: () => false,
        onResult: reply => replies.push(['old', reply])}});
    assert.equal(takeRobotLabExample(runtime), latest);
    assert.deepEqual(replies, [['old', {ok: false, cancelled: true}]]);
});

test('a repeated live handoff opens the scene and acknowledges Code once', async () => {
    const waiting = gate();
    const opened = [];
    const replies = [];
    const detail = {example: 'scene', onResult: reply => replies.push(reply)};
    const pane = Object.assign(new RequestedExampleHost(), {api: {}, props: {vm: {runtime: {}}},
        openGalleryExample (key, _program, request) {
            opened.push(key);
            this.shippedRequest = request;
            return waiting.promise;
        }});
    const first = pane.openRequestedCodeExample({detail});
    const repeated = pane.openRequestedCodeExample({detail});
    waiting.resolve(true);
    await Promise.all([first, repeated]);
    assert.deepEqual(opened, ['scene']);
    assert.deepEqual(replies, [{ok: true}]);
});

for (const [outcome, expected] of [
    ['compile failed', {ok: false, error: 'Bad RCX source'}],
    ['no hub', {ok: false, error: 'An RCX is required'}],
    ['replaced runtime', {ok: false, cancelled: true}],
    ['replaced hub on run', {ok: false, cancelled: true}]
]) {
    test(`a Code request receives the actual RCX result when the scene reports ${outcome}`, async () => {
        const waiting = gate();
        const replies = [];
        const vm = {runtime: {}};
        let hub = outcome === 'no hub' ? null : {status: 'idle'};
        let runs = 0;
        const pane = Object.assign(new RequestedExampleHost(), {api: {}, props: {vm}, session: {},
            rcxHub: () => hub,
            text: {rcxExampleNeedsHub: 'An RCX is required', exampleFailedUnknown: 'No details'},
            setState: applyState, state: {},
            async openGalleryExample (_key, _program, request) { this.shippedRequest = request; return true; },
            loadRcxExample (_source, _current, _publish, onFailure) {
                if (outcome === 'compile failed') {
                    onFailure?.('Bad RCX source');
                    return false;
                }
                return waiting.promise;
            },
            runRcx () { runs++; hub = {status: 'idle'}; }});
        const opening = pane.openRequestedCodeExample({detail: {example: 'rcx-demo', source: 'task main() {}',
            onResult: reply => replies.push(reply)}});
        await Promise.resolve();
        if (outcome === 'replaced runtime') vm.runtime = {};
        waiting.resolve(true);
        await opening;
        assert.deepEqual(replies, [expected]);
        assert.equal(runs, outcome === 'replaced hub on run' ? 1 : 0);
    });
}

for (const mode of ['gallery', 'dropdown', 'file import', 'inline']) {
    test(`opening via ${mode} cannot overwrite a model and program opened by an outgoing cancellation`, async () => {
        const old = new AbortController();
        const latest = new AbortController();
        const latestProgram = new AbortController();
        const {p, builds} = make();
        const previousProgram = new AbortController();
        const opens = [];
        p.props.vm = {runtime: {}};
        p.shippedRequest = old;
        p.programRequest = previousProgram;
        p.loadToken = {};
        p.memoryWrites = 0;
        p.rememberMeasurementHistory = () => { p.memoryWrites++; throw new Error('obsolete open'); };
        p.openShipped = async () => { opens.push('gallery'); return true; };
        p.closeExamples = () => opens.push('close');
        p.text = {...p.text, fileErrors: {}};
        p.t = (_key, {error}) => error;
        old.signal.addEventListener('abort', () => {
            p.shippedRequest = latest;
            p.programRequest = latestProgram;
            p.loadToken = {};
        });
        if (mode === 'gallery') {
            const open = paneMethod('async openGalleryExample (', '    closeExamples ()', {modelKey: entry => entry.file});
            await open.call(p, 'example.ldr', false);
        } else if (mode === 'dropdown') {
            await openShipped.call(p, 'example.ldr');
        } else if (mode === 'file import') {
            const open = paneMethod('async openImported (event)', '    async openText (');
            await open.call(p, {target: {files: [{name: 'model.ldr', arrayBuffer: async () => {
                opens.push('read');
                return new ArrayBuffer(0);
            }}]}});
        } else {
            const open = paneMethod('async openText (', '\n    /**');
            await open.call(p, 'model', 'scene.ldr');
        }
        assert.equal(p.shippedRequest, latest);
        assert.equal(p.programRequest, latestProgram);
        assert.equal(latestProgram.signal.aborted, false);
        assert.equal(previousProgram.signal.aborted, true);
        assert.deepEqual(opens, []);
        assert.deepEqual(builds, []);
        assert.equal(p.memoryWrites, 0);
    });
}

test('a program load stops before fetching if cancellation started a newer program', async () => {
    const old = new AbortController();
    const latest = new AbortController();
    const entry = {example: 'old.blocks.json'};
    const fetched = [];
    const start = paneMethod('async loadExample (', '\n    /**', {fetch: async url => {
        fetched.push(url);
        return {ok: true, text: async () => '{}'};
    }});
    const pane = {programRequest: old, props: {vm: {runtime: {}}}, lib: {PROGRAMS_BASE: ''},
        state: {programLoading: true}, setState: applyState, shippedModel: () => entry,
        loadBlocksExample: async () => false};
    old.signal.addEventListener('abort', () => { pane.programRequest = latest; });
    assert.equal(await start.call(pane), false);
    assert.equal(pane.programRequest, latest);
    assert.equal(pane.state.programLoading, true);
    assert.deepEqual(fetched, []);
});

test('trying to load a model with no example leaves the pending program alone', async () => {
    const pending = new AbortController();
    const start = paneMethod('async loadExample (', '\n    /**');
    const pane = {programRequest: pending, shippedModel: () => ({})};
    assert.equal(await start.call(pane), false);
    assert.equal(pane.programRequest, pending);
    assert.equal(pending.signal.aborted, false);
});

test('an invalid Code editor acknowledgement fails the example and clears the loading state', async () => {
    const start = paneMethod('async loadExample (', '\n    /**', {CustomEvent, window: {
        dispatchEvent: event => event.detail.onComplete(undefined)
    }});
    const entry = {example: 'scene.bw'};
    const pane = {props: {vm: {}}, state: {}, text: {exampleFailedUnknown: 'No details'},
        setState: applyState, shippedModel: () => entry, t: (_key, {error}) => error};
    assert.equal(await start.call(pane, {preparedProgram: {code: 'DEVICE SPIKE'}}), false);
    assert.deepEqual(pane.state, {programLoading: false, message: 'No details'});
});

test('changing the runtime while model data arrives prevents the old model from reaching the scene', async () => {
    const waiting = gate();
    const {p, builds} = make();
    p.props.vm = {runtime: {}};
    const open = paneMethod('async openShipped (', '\n    /**', {modelKey: entry => entry.file,
        fetch: () => waiting.promise});
    const opening = open.call(p, 'example.ldr');
    p.props.vm.runtime = {};
    waiting.resolve({ok: true, text: async () => 'model text'});
    await opening;
    assert.deepEqual(builds, []);
});

test('an RCX target listener that replaces the scene prevents sending the compiled image', async () => {
    const sends = [];
    let current = true;
    const load = paneMethod('async loadRcxExample (', '\n    /**', {
        CustomEvent, window: {dispatchEvent () {}}
    });
    const pane = {props: {vm: {runtime: {
        nqcCompile: async () => ({ok: true, bytes: Uint8Array.of(1)}),
        rcxDownload: async (bytes, options) => { sends.push([bytes, options]); return {ok: true}; }
    }}}, lib: {ROBOT_LAB_RCX_TARGET: 'lab', selectRcxTarget () { current = false; }}};
    assert.equal(await load.call(pane, 'task main() {}', () => current), false);
    assert.deepEqual(sends, []);
});

test('closing a lesson cannot abort a newer standalone program started during its own load', async () => {
    const {p} = make();
    const lesson = new AbortController();
    const latest = new AbortController();
    const loading = gate();
    const started = gate();
    p.loadExample = ({request} = {}) => {
        p.programRequest = latest;
        p.state.programLoading = true;
        started.resolve(request);
        return loading.promise;
    };
    const opening = openShipped.call(p, 'example.ldr', {includeProgram: true, request: lesson});
    const program = await started.promise;
    lesson.abort();
    assert.equal(latest.signal.aborted, false);
    assert.equal(program?.signal.aborted, true);
    assert.equal(p.state.programLoading, true);
    loading.resolve(false);
    assert.equal(await opening, false);
});

for (const action of ['Pause', 'block Stop', 'change route', 'disconnect']) {
    test(`${action} cancels the exact program being prepared by toolbar Run`, async () => {
        const run = paneMethod('async runFromToolbar', '\n    /**');
        const cancel = source.includes('    cancelToolbarStart (') ? paneMethod('cancelToolbarStart (', '\n    /**') : undefined;
        const stop = {
            Pause: ['pause (', '\n    async reset ('],
            'block Stop': ['apiStop (', '\n    /**'],
            'change route': ['selectConnection (', '\n    disconnectConnection ('],
            disconnect: ['disconnectConnection (', '\n    /**']
        }[action];
        const done = gate();
        const entry = {example: 'bot.bw'};
        const session = {};
        const starts = [];
        let controller;
        const pane = {
            state: {}, session, props: {vm: {}}, rcxHub: () => null, shippedModel: () => entry,
            setState: applyState, stopClock () {}, hub: {backend: {cancel () {}}},
            spikeLoaded: () => false, robotLabLoaded: () => false, hubExtension: () => null, btProfile: () => null,
            observeConnection () {}, releaseRadioConnection () {}, cancelToolbarStart: cancel,
            hasRobotProgram: () => true, run: () => starts.push('run'),
            loadExample ({request, onReady}) {
                controller = this.programRequest = request ?? new AbortController();
                onReady({session, programRequest: controller});
                return done.promise;
            }
        };
        const starting = run.call(pane, {loadExample: true});
        paneMethod(...stop).call(pane, {});
        done.resolve(true);
        await starting;
        assert.equal(controller.signal.aborted, true);
        assert.deepEqual(starts, []);
    });
}

test('preparing the toolbar program can pause an old running program and still start the new one', async () => {
    const run = paneMethod('async runFromToolbar', '\n    /**');
    const load = paneMethod('async loadExample (', '\n    /**', {
        fetch: async () => ({ok: true, text: async () => '{}'})
    });
    const pause = paneMethod('pause (', '\n    async reset (');
    const cancel = source.includes('    cancelToolbarStart (') ? paneMethod('cancelToolbarStart (', '\n    /**') : undefined;
    const effects = [];
    const entry = {example: 'bot.blocks.json'};
    const pane = {
        props: {vm: {editingTarget: {}}}, state: {status: 'running'}, session: {},
        lib: {PROGRAMS_BASE: ''}, text: {exampleGoal: {}}, hub: {backend: {cancel () {}}},
        setState (change, done) { applyState.call(this, change); done?.(); },
        rcxHub: () => null, radioHub: () => null, spikeLoaded: () => false,
        robotLabLoaded: () => false, hubExtension: () => null, btProfile: () => null,
        shippedModel: () => entry, withIntro: text => text, hasRobotProgram: () => true,
        pause, cancelToolbarStart: cancel, loadExample: load,
        stopClock: () => effects.push('stopped previous program'),
        loadBlocksExample: async () => { effects.push('imported new program'); return true; },
        run: () => effects.push('started new program')
    };
    await run.call(pane, {loadExample: true});
    assert.deepEqual(effects, ['stopped previous program', 'imported new program', 'started new program']);
    assert.equal(pane.programRequest.signal.aborted, false);
});

test('Stop preserves the newer Run scheduled by cancellation of an earlier toolbar program', async () => {
    const run = paneMethod('async runFromToolbar', '\n    /**');
    const cancel = source.includes('    cancelToolbarStart (') ? paneMethod('cancelToolbarStart (', '\n    /**') : undefined;
    const stop = paneMethod('apiStop (', '\n    /**');
    const loading = gate();
    const newer = {};
    const effects = [];
    const entry = {example: 'bot.bw'};
    const pane = {
        state: {status: 'ready'}, session: {}, props: {vm: {}}, shippedModel: () => entry,
        setState: applyState, cancelToolbarStart: cancel, stopClock: () => effects.push('stopped newer clock'),
        loadExample ({request}) {
            request?.signal.addEventListener('abort', () => { this.runConnection = newer; });
            return loading.promise;
        }
    };
    const started = run.call(pane, {loadExample: true});
    stop.call(pane);
    loading.resolve(false);
    await started;
    assert.equal(pane.runConnection, newer);
    assert.deepEqual(effects, []);
    assert.equal(pane.state.status, 'ready');
});

test('toolbar preparation from an older runtime cannot run the new project', async () => {
    const run = paneMethod('async runFromToolbar', '\n    /**');
    const loaded = gate();
    const effects = [];
    const entry = {example: 'robot.blocks.json'};
    const pane = {
        state: {}, session: {}, props: {vm: {runtime: {}}}, shippedModel: () => entry, setState: applyState,
        loadExample ({onReady}) { onReady({session: this.session}); return loaded.promise; },
        hasRobotProgram: () => true, run: () => effects.push('green flag')
    };
    const started = run.call(pane, {loadExample: true});
    pane.props.vm.runtime = {};
    loaded.resolve(true);
    await started;
    assert.deepEqual(effects, []);
});

test('firmware Run does not send START if the first recording sample switches projects', async () => {
    const run = paneMethod('async runFirmware ()', '\n    /**');
    const vm = {runtime: {}};
    const starts = [];
    const key = JSON.stringify(['start']);
    const pane = {
        props: {vm}, state: {status: 'ready', route: 'firmware'}, session: {},
        firmware: {program: {key, start: async () => starts.push('start')}},
        compileFirmware: () => ({program: {instructions: ['start']}}),
        record () { vm.runtime = {}; }, setState: applyState
    };
    await run.call(pane);
    assert.deepEqual(starts, []);
    assert.equal(pane.state.status, 'ready');
});

for (const command of ['Start', 'Stop']) {
    test(`a delayed firmware ${command} failure leaves the replacement runtime alone`, async () => {
        const run = paneMethod('async runFirmware ()', '\n    /**');
        const stopStart = source.includes('    async pauseFirmware ()') ? 'async pauseFirmware ()' : 'pauseFirmware ()';
        const stop = paneMethod(stopStart, '\n    /**');
        const waiting = gate();
        const vm = {runtime: {}};
        const program = {running: true, key: JSON.stringify(['start']), start: () => waiting.promise, stop: () => waiting.promise};
        const pane = {
            props: {vm}, state: {route: 'firmware', status: 'ready'}, firmware: {program}, setState: applyState,
            compileFirmware: () => ({program: {instructions: ['start']}}), t: (_key, {error}) => error
        };
        const action = (command === 'Start' ? run : stop).call(pane);
        vm.runtime = {};
        pane.state = {route: 'firmware', status: 'ready', message: 'Replacement'};
        waiting.reject(new Error('Obsolete command failed'));
        await action;
        await new Promise(resolve => setImmediate(resolve));
        assert.deepEqual(pane.state, {route: 'firmware', status: 'ready', message: 'Replacement'});
    });
}

for (const stateName of ['complete', 'stopped']) {
    test(`firmware ${stateName} makes Run available once its mailbox is idle`, () => {
        const publish = paneMethod('onFirmwareProgram (control)', '\n    frame (');
        const control = {stateName, idle: false, running: false};
        const pane = {state: {status: 'running'}, firmware: {program: control}, setState: applyState};
        publish.call(pane, control);
        assert.equal(pane.state.status, 'running');
        control.idle = true;
        publish.call(pane, control);
        assert.equal(pane.state.status, 'paused');
    });
}

test('a firmware snapshot queued before Retry cannot apply to the newer command', () => {
    const publish = paneMethod('onFirmwareProgram (control)', '\n    frame (');
    const control = {failed: new Error('Old reply'), idle: true, running: false};
    const pending = [];
    const pane = {state: {status: 'running'}, firmware: {program: control}, firmwareControl: {},
        t: (_key, {error}) => error, setState: value => pending.push(value)};
    publish.call(pane, control);
    pane.firmwareControl = {};
    for (const change of pending) applyState.call(pane, change);
    assert.deepEqual(pane.state, {status: 'running'});
});

test('firmware compilation for an earlier model cannot start its replacement', async () => {
    const run = paneMethod('async runFirmware ()', '\n    /**');
    const starts = [];
    const key = JSON.stringify(['start']);
    const program = {key, start: async () => starts.push('start')};
    const pane = {
        state: {status: 'ready', route: 'firmware'}, firmware: {program}, session: {name: 'earlier'},
        compileFirmware () {
            this.session = {name: 'replacement'};
            this.firmware = {program};
            return {program: {instructions: ['start']}};
        },
        record () {}, setState: applyState
    };
    await run.call(pane);
    assert.deepEqual(starts, []);
    assert.equal(pane.state.status, 'ready');
});

test('firmware Run reports a sampling failure before sending START', async () => {
    const run = paneMethod('async runFirmware ()', '\n    /**');
    const starts = [];
    const key = JSON.stringify(['start']);
    const pane = {
        state: {status: 'ready', route: 'firmware'}, firmware: {program: {key, start: () => starts.push('start')}},
        session: {}, compileFirmware: () => ({program: {instructions: ['start']}}),
        record () { throw new Error('Sample unavailable'); },
        setState: applyState, t: (_key, {error}) => error
    };
    const outcome = await run.call(pane).then(() => null, error => error);
    assert.equal(outcome, null);
    assert.deepEqual(starts, []);
    assert.equal(pane.state.status, 'paused');
    assert.equal(pane.state.message, 'Sample unavailable');
});

test('repeated clicks on one challenge share its pending setup, and it can be restarted afterward', async () => {
    const start = paneMethod('async startChallenge (id)', '\n    /**');
    const waiting = gate();
    const setups = [];
    const armed = [];
    const pane = {
        props: {vm: {runtime: {}}}, session: {}, state: {mat: 'wall'},
        lib: {CHALLENGES: [{id: 'wall-stop', mat: 'wall'}]},
        reset ({challengeRequest}) { setups.push(challengeRequest); return waiting.promise; },
        armChallenge () { armed.push(this.state.challenge); },
        setState (change, done) { applyState.call(this, change); done?.(); }
    };
    const first = start.call(pane, 'wall-stop');
    const repeat = start.call(pane, 'wall-stop');
    waiting.resolve(true);
    await Promise.all([first, repeat]);
    assert.equal(setups.length, 1);
    assert.deepEqual(armed, ['wall-stop']);
    await start.call(pane, 'wall-stop');
    assert.equal(setups.length, 2);
    assert.deepEqual(armed, ['wall-stop', 'wall-stop']);
});

for (const scenario of ['wrong mat', 'runtime replaced', 'runtime replaced after failure']) {
    test(`challenge preparation is fenced when it reports ${scenario}`, async () => {
        const start = paneMethod('async startChallenge (id)', '\n    /**');
        const pending = gate();
        const vm = {runtime: {}};
        const armed = [];
        const pane = {
            props: {vm}, session: {}, state: {mat: 'sumo', message: 'Latest'},
            lib: {CHALLENGES: [{id: 'wall-stop', mat: 'wall'}]},
            setMat: () => pending.promise,
            setState(change, done) { applyState.call(this, change); done?.(); },
            t: (_key, {error}) => error, armChallenge () { armed.push(this.state.challenge); }
        };
        const selection = start.call(pane, 'wall-stop');
        if (scenario.startsWith('runtime')) {
            pane.state.mat = 'wall';
            vm.runtime = {};
        }
        if (scenario.endsWith('failure')) pending.reject(new Error('Stale failure'));
        else pending.resolve(true);
        await selection;
        assert.deepEqual(armed, []);
        assert.equal(pane.state.challenge, undefined);
        assert.equal(pane.state.message, 'Latest');
    });
}

test('the setup error queued for an older challenge does not replace newer feedback', async () => {
    const start = paneMethod('async startChallenge (id)', '\n    /**');
    const queued = [];
    const pane = {
        props: {vm: {runtime: {}}}, session: {}, state: {mat: 'plain', message: 'New selection'},
        lib: {CHALLENGES: [{id: 'wall-stop', mat: 'wall'}]},
        setMat: async () => { throw new Error('Old failure'); },
        t: (_key, {error}) => error, setState: update => queued.push(update)
    };
    await start.call(pane, 'wall-stop');
    pane.challengeStart = {id: 'sumo-stay'};
    for (const apply of queued) applyState.call(pane, apply);
    assert.equal(pane.state.message, 'New selection');
});

for (const operation of ['reset', 'mat']) {
    test(`a challenge already retired before ${operation} cannot touch the retained world`, async () => {
        const methods = {
            reset: paneMethod('async reset (', '\n    setManualOverride'),
            mat: paneMethod('async setMat (', '\n    // ---- Challenges:')
        };
        const effects = [];
        const pane = {
            challengeStart: {}, state: {status: 'running', shipped: 'example'}, session: {model: {}},
            hub: {stopAll: () => effects.push('stop')}, lib: {serializeModel: () => 'model'},
            openShipped: async () => { effects.push('shipped'); return false; },
            openText: async () => { effects.push('inline'); return false; },
            pause: () => effects.push('pause'), setState (_value, done) { done?.(); }
        };
        const options = {challengeRequest: {}};
        if (operation === 'mat') assert.equal(await methods.mat.call(pane, 'wall', options), false);
        else assert.equal(await methods.reset.call(pane, options), false);
        assert.deepEqual(effects, []);
    });
}

test('switching runtimes during a mat pause prevents the old mat load from reaching the new project', async () => {
    const setMat = paneMethod('async setMat (', '\n    // ---- Challenges:');
    const vm = {runtime: {}};
    const effects = [];
    const pane = {
        props: {vm}, session: {model: {}}, state: {mat: 'plain'},
        lib: {serializeModel: () => 'model'}, setState (_value, done) { done?.(); },
        pause () { vm.runtime = {}; },
        openText: async () => { effects.push('open'); return false; }
    };
    assert.equal(await setMat.call(pane, 'wall'), false);
    assert.deepEqual(effects, []);
});

test('Reset refuses to load its old model if pausing selects a different session', async () => {
    const reset = paneMethod('async reset (', '\n    setManualOverride');
    const effects = [];
    const pane = {
        state: {shipped: 'example', status: 'running'}, session: {}, hub: {stopAll: () => effects.push('stop')},
        openShipped: async () => { effects.push('open'); return false; },
        pause () { this.session = {}; }
    };
    assert.equal(await reset.call(pane), false);
    assert.deepEqual(effects, []);
});

test('a plain Reset retires the pending challenge but keeps its active selection', async () => {
    const reset = paneMethod('async reset (', '\n    setManualOverride');
    const active = {id: 'wall-stop'};
    const pane = {
        state: {shipped: 'example', status: 'ready', challenge: active.id}, session: {}, hub: {},
        challengeStart: {id: 'sumo-stay'}, challengeRun: active,
        openShipped: async () => true, armChallenge () {}
    };
    assert.equal(await reset.call(pane), true);
    assert.equal(pane.challengeStart, null);
    assert.equal(pane.state.challenge, active.id);
});

test('bringing up a different VM retires its previous challenge setup and result', () => {
    const retire = paneMethod('endChallenge (', '\n    /**');
    const old = {runtime: {}};
    const pane = withRuntimeChange({
        props: {vm: {runtime: {}}}, session: {}, state: {challenge: 'wall-stop', challengeResult: {stars: 3}},
        challengeStart: {id: 'sumo-stay'}, challengeRun: {},
        releaseRadioConnection () {}, setState: applyState, endChallenge: retire
    });
    pane.changeRuntime(old);
    assert.equal(pane.challengeStart, null);
    assert.equal(pane.challengeRun, null);
    assert.equal(pane.state.challenge, null);
    assert.equal(pane.state.challengeResult, null);
});

test('opening a Blocks lesson waits for Code to accept the imported project', async () => {
    const effects = [];
    let acknowledge;
    const dispatched = gate();
    const snapshot = '{"targets":[]}';
    const start = paneMethod('async loadExample (', '\n    /**', {CustomEvent, window: {
        dispatchEvent: event => {
            assert.equal(event.type, 'bw-load-pseudocode');
            assert.equal(event.detail.lang, 'blocks');
            assert.equal(event.detail.code, snapshot);
            acknowledge = event.detail.onComplete;
            dispatched.resolve();
        }
    }});
    const entry = {file: 'lesson.ldr', example: 'lesson.blocks.json'};
    const target = {};
    const pane = {props: {vm: {editingTarget: target, toJSON: () => snapshot}}, state: {},
        text: {exampleGoal: {}}, rcxHub: () => null, btProfile: () => null, radioHub: () => null,
        setState (change, done) { applyState.call(this, change); done?.(); },
        shippedModel: () => entry, withIntro: text => text,
        loadBlocksExample: async () => { effects.push('blocks imported'); return true; }};
    const opening = start.call(pane, {syncCode: true, preparedProgram: {code: '{}', target},
        onReady: () => effects.push('ready')});
    await dispatched.promise;
    assert.deepEqual(effects, ['blocks imported']);
    assert.equal(pane.state.programLoading, true);
    acknowledge({ok: true});
    assert.equal(await opening, true);
    assert.deepEqual(effects, ['blocks imported', 'ready']);
});
