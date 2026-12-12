// SPDX-License-Identifier: BSD-3-Clause
// Execute the production routing methods with controlled fetch and React-state
// scheduling. These checks do not replace the real engine/browser fixture.
import {test} from 'node:test';
import {ControllerPanel} from 'bw-board/controller.js';
import {addCardiacFace, isCardiacFace, isSerialFace, isChip8Face, isMicrotronicFace, isMicrotronicFaceBound, isKim1FaceVisible, isAceKimFaceVisible, isCp1Face, isChip8FaceVisible, addChip8Face, isMicrobitSimFace,
    CODE_SCREEN_FACE, isScreenFaceVisible} from
    '../overlay/scratch-gui/src/lib/controller-machine-faces.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {confirmTrainerDraftReplacement} from '../overlay/scratch-gui/src/lib/trainer-draft-replacement.js';
import * as CardiacProject from '../overlay/scratch-gui/src/lib/cardiac-project.js';
import {circuitGalleryExample, normalizeDeviceId} from '../overlay/scratch-gui/src/lib/example-bench.js';
import {getCircuitProjectGeneration} from '../overlay/scratch-gui/src/lib/circuit-autosave-record.js';
const {CARDIAC_WORKSPACE_KEY, createCardiacWorkspace} = CardiacProject;

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx', import.meta.url), 'utf8');
const method = name => {
    const match = new RegExp(`^    (?:async )?${name} \\([^\\n]*\\) \\{[\\s\\S]*?^    \\}`, 'm').exec(source);
    assert.ok(match, `production method ${name} exists`);
    return match[0];
};
const field = name => {
    const match = new RegExp(`^    ${name} = [^\\n]*=> \\{[\\s\\S]*?^    \\};`, 'm').exec(source);
    assert.ok(match, `production handler ${name} exists`);
    return match[0];
};
const installedHandler = name => {
    const match = new RegExp(`this\\.${name} = [^\\n]*=> \\{[\\s\\S]*?^        \\};`, 'm').exec(source);
    assert.ok(match, `production mounted consumer ${name} exists`);
    return match[0];
};

const nightLight = {id: 'test-cardiac-night-light', files: {
    cardiac: 'cardiac/program.cardiac', deck: 'cardiac/input.deck', circuit: 'cardiac/circuit.json'
}};
const image = {parts: [{id: 'new-cardiac', kind: 'cardiac', params: {}}], wires: []};
const listing = 'ORG 01\nINP 80\nOUT 80\nHRS\n';

function routingFixture ({deferState = false, circuitFailure = false, initialCircuit = {parts: [], wires: []}, incomingCircuit = image, beforeFetch,
    confirmAsync = async () => true} = {}) {
    const values = new Map();
    const events = [];
    const scheduled = [];
    const localStorage = {
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, String(value)),
        removeItem: key => values.delete(key)
    };
    const browser = {dispatchEvent: event => {
        events.push(event);
        if (event.type === 'bw-machine-extracted') browser.__bwMachineExtracted = event.detail;
    }};
    const Event = class { constructor (type, options = {}) { this.type = type; this.detail = options.detail; } };
    const fetch = async path => {
        await beforeFetch?.(path);
        const failed = circuitFailure && path.endsWith('circuit.json');
        return {
            ok: !failed,
            status: failed ? 404 : 200,
            text: async () => path.endsWith('input.deck') ? '042\n' : listing,
            json: async () => path === 'examples/current/circuit.json' ?
                {parts: [{id: 'current-led', kind: 'led'}], wires: []} : structuredClone(incomingCircuit)
        };
    };
    const methods = ['activateCardiac', 'activateCp1Circuit', 'loadCardiacExample', 'loadExample', 'loadStarterJourney', 'selectKim1',
        'retireCircuitDebugger'].map(method);
    const fields = ['_onCardiacCodeSelection', '_onCp1CodeSelection', '_onKim1CodeSelection'].map(field);
    const host = new Function('window', 'localStorage', 'fetch', 'CustomEvent', ...Object.keys(CardiacProject),
        'circuitGalleryExample', 'normalizeDeviceId', 'confirmAsync', 'navigator', 'isCardiacFace', 'serializeControllerPanel',
        'confirmTrainerDraftReplacement',
        `return new class {${methods.join('\n')}\n${fields.join('\n')}};`)(
        browser, localStorage, fetch, Event, ...Object.values(CardiacProject),
        circuitGalleryExample, normalizeDeviceId, confirmAsync, {language: 'en'}, isCardiacFace, panel => panel.toJSON(),
        confirmTrainerDraftReplacement);
    host.state = {circuitData: initialCircuit, debugDock: 'top'};
    host.props = {vm: {runtime: {bwDeviceCore: 'avr'}}};
    host.setState = (patch, callback) => {
        const apply = () => {
            Object.assign(host.state, typeof patch === 'function' ? patch(host.state) : patch);
            callback?.();
        };
        if (deferState) scheduled.push(new Promise(resolve => setTimeout(() => {apply(); resolve();}, 0)));
        else apply();
    };
    host._markReactUpdate = () => {};
    host.load = async () => {};
    host.showControllerDock = () => {};
    host.showCardiacController = () => {};
    host.applyControllerLayout = async () => false;
    host.readStc = () => null;
    host.publishExampleTitle = () => {};
    host.applied = [];
    host._applyToLiveCircuit = data => host.applied.push(data);
    const install = name => {
        new Function('window', 'localStorage', ...Object.keys(CardiacProject), 'getCircuitProjectGeneration', installedHandler(name))
            .call(host, browser, localStorage, ...Object.values(CardiacProject), getCircuitProjectGeneration);
        return host[name];
    };
    return {host, browser, events, values, localStorage, install,
        flush: async () => {for (let i = 0; i < scheduled.length; i++) await scheduled[i];}};
}

test('a night-light load uses its newly fetched circuit before React commits pending state', async () => {
    const fixture = routingFixture({deferState: true,
        initialCircuit: {parts: [{id: 'old-cardiac', kind: 'cardiac'}], wires: []}});
    const previousBoard = {};
    fixture.host.state.board = previousBoard;
    fixture.browser.__bwMachineExtracted = {kind: 'z80'};
    let cancelled = 0;
    fixture.browser.__bwPendingMedia = {detail: {kind: 'z80', wiredZ80Board: previousBoard,
        bootCompletion: {cancel: () => { cancelled++; }}}};
    const result = await fixture.host.loadCardiacExample(nightLight);
    await fixture.flush();
    assert.equal(result.ok, true, result.error);
    assert.equal(cancelled, 1);
    assert.equal(fixture.browser.__bwPendingMedia, undefined);
    const retired = fixture.events.findIndex(event => event.type === 'bw-circuit-replaced' && event.detail.retireRunner);
    const selected = fixture.events.findIndex(event => event.type === 'bw-machine-extracted' && event.detail.kind === 'cardiac');
    assert.ok(retired >= 0 && selected > retired, 'retire the previous debugger before selecting CARDIAC');
    assert.equal(fixture.browser.__bwMachineExtracted?.config?.partId, 'new-cardiac',
        'the new source must attach to the newly loaded part, not a previous React state');
    assert.equal(fixture.host.applied.at(-1)?.parts[0].id, 'new-cardiac');
    const saved = JSON.parse(fixture.values.get(CARDIAC_WORKSPACE_KEY));
    assert.equal(saved.source, listing);
    assert.equal(saved.inputDeck, '042\n');
});

test('a wired CARDIAC starter owns both the journey result and its Controller', async () => {
    const {host, browser, values} = routingFixture();
    host.loadExamples = async () => [nightLight];
    let result;
    await host.loadStarterJourney({detail: {exampleId: nightLight.id, onResult: detail => { result = detail; }}});
    assert.deepEqual(result, {ok: true});
    assert.equal(browser.__bwMachineExtracted?.config?.partId, 'new-cardiac');
    assert.equal(JSON.parse(values.get(CARDIAC_WORKSPACE_KEY)).inputDeck, '042\n');
});

test('a failed circuit fetch cannot replace the previous CARDIAC draft', async () => {
    const fixture = routingFixture({circuitFailure: true});
    const previous = JSON.stringify(createCardiacWorkspace('ORG 10\nCLA unfinished', 'unfinished card'));
    fixture.values.set(CARDIAC_WORKSPACE_KEY, previous);
    const result = await fixture.host.loadCardiacExample(nightLight);
    assert.equal(result.ok, false);
    assert.equal(fixture.values.get(CARDIAC_WORKSPACE_KEY), previous);
    assert.equal(fixture.events.some(event => event.type === 'bw-cardiac-source-load'), false);
    assert.equal(fixture.browser.__bwMachineExtracted, undefined);
});

test('a CARDIAC circuit with no adapter fails before replacing the running bench', async () => {
    const {host, values, events} = routingFixture({incomingCircuit: {parts: [], wires: []}});
    const previousCircuit = host.state.circuitData;
    const previous = JSON.stringify(createCardiacWorkspace('My draft'));
    values.set(CARDIAC_WORKSPACE_KEY, previous);
    host.announceMachineChange = () => assert.fail('invalid example replaced the previous machine');
    const result = await host.loadCardiacExample(nightLight);
    assert.deepEqual(result, {ok: false, error: 'The CARDIAC example needs a CARDIAC adapter.'});
    assert.equal(host.state.circuitData, previousCircuit);
    assert.equal(values.get(CARDIAC_WORKSPACE_KEY), previous);
    assert.deepEqual(events, []);
});

test('declining a different CARDIAC deck preserves the draft and Controller', async () => {
    const prompts = [];
    const {host, values, events} = routingFixture({confirmAsync: async prompt => {
        prompts.push(prompt);
        return false;
    }});
    host.announceMachineChange = () => assert.fail('declined example retired the previous Controller');
    const previous = JSON.stringify(createCardiacWorkspace(listing, '009'));
    values.set(CARDIAC_WORKSPACE_KEY, previous);
    assert.deepEqual(await host.loadCardiacExample(nightLight), {ok: false, cancelled: true});
    assert.equal(values.get(CARDIAC_WORKSPACE_KEY), previous);
    assert.deepEqual(events, []);
    assert.equal(host.state.loadingExample, null);
    assert.equal(prompts.length, 1);
});

test('editing a CARDIAC draft after approval prevents the pending circuit replacement', async () => {
    const fetching = Promise.withResolvers();
    const release = Promise.withResolvers();
    const {host, values, events} = routingFixture({beforeFetch: path => {
        if (path !== 'examples/cardiac/circuit.json') return;
        fetching.resolve();
        return release.promise;
    }});
    values.set(CARDIAC_WORKSPACE_KEY, JSON.stringify(createCardiacWorkspace('Before approval')));
    const pending = host.loadCardiacExample(nightLight);
    await Promise.race([fetching.promise, pending.then(() => assert.fail('the circuit download never started'))]);
    const edited = JSON.stringify(createCardiacWorkspace('Edited after approval', '008'));
    values.set(CARDIAC_WORKSPACE_KEY, edited);
    release.resolve();
    assert.deepEqual(await pending, {ok: false, cancelled: true});
    assert.equal(values.get(CARDIAC_WORKSPACE_KEY), edited);
    assert.deepEqual(events, []);
});

const currentExample = {id: 'current', files: {circuit: 'current/circuit.json'}};

for (const [file, fails] of [['program.cardiac', false], ['input.deck', true], ['circuit.json', false]]) {
    test(`a late CARDIAC ${file} ${fails ? 'failure' : 'response'} leaves the newer gallery circuit selected`, async () => {
        const started = Promise.withResolvers();
        const release = Promise.withResolvers();
        const fixture = routingFixture({beforeFetch: async path => {
            if (path !== `examples/cardiac/${file}`) return;
            started.resolve();
            await release.promise;
            if (fails) throw new Error('late fetch failure');
        }});
        const {host, events, values} = fixture;
        host.publishExampleTitle = example => { host.title = example.id; };
        const old = host.loadExample(nightLight);
        try {
            await Promise.race([started.promise, old.then(() => assert.fail('the old request never reached the fetch'))]);
            assert.equal((await host.loadExample(currentExample)).ok, true);
        } finally {
            release.resolve();
        }
        assert.deepEqual(await old, {ok: false, cancelled: true});
        assert.equal(host.title, 'current');
        assert.equal(host.state.circuitData.parts[0].id, 'current-led');
        assert.equal(host.state.examplesError, null);
        assert.equal(host.state.loadingExample, null);
        assert.equal(values.has(CARDIAC_WORKSPACE_KEY), false);
        assert.equal(events.some(event => event.type === 'bw-cardiac-source-load'), false);
    });
}

test('a standalone CARDIAC selection supersedes an older pending circuit load', async () => {
    const started = Promise.withResolvers();
    const release = Promise.withResolvers();
    const {host, browser, values} = routingFixture({beforeFetch: async path => {
        if (path !== 'examples/current/circuit.json') return;
        started.resolve();
        await release.promise;
    }});
    host.publishExampleTitle = example => { host.title = example.id; };
    const old = host.loadExample(currentExample);
    try {
        await Promise.race([started.promise, old.then(() => assert.fail('the old request never reached the fetch'))]);
        assert.equal((await host.loadCardiacExample({id: 'echo', files: {cardiac: 'cardiac/program.cardiac'}})).ok, true);
    } finally {
        release.resolve();
    }
    assert.deepEqual(await old, {ok: false, cancelled: true});
    assert.equal(host.title, 'echo');
    assert.equal(browser.__bwMachineExtracted.kind, 'cardiac');
    assert.equal(JSON.parse(values.get(CARDIAC_WORKSPACE_KEY)).source, listing);
});

test('a confirmed CARDIAC selection cancels a pending Microtronic handoff at admission', async () => {
    const {host} = routingFixture();
    const standalone = {...nightLight, files: {...nightLight.files, circuit: undefined}};
    let cancellations = 0;
    host._cancelMicrotronicExample = () => { cancellations++; };

    assert.deepEqual(await host.loadCardiacExample(standalone, {canStart: () => false}),
        {ok: false, cancelled: true});
    assert.equal(cancellations, 0);
    const opened = host.loadCardiacExample(standalone);
    assert.equal(cancellations, 1, 'release the previous board listener before fetching CARDIAC');
    assert.deepEqual(await opened, {ok: true});
});

test('a cancelled gallery journey does not install a standalone CARDIAC workspace', async () => {
    let current = true;
    const {host, values, events} = routingFixture({beforeFetch: () => { current = false; }});
    const result = await host.loadExample({id: 'echo', files: {cardiac: 'cardiac/program.cardiac'}},
        {isCurrent: () => current});
    assert.deepEqual(result, {ok: false, cancelled: true});
    assert.equal(host.state.loadingExample, null);
    assert.equal(values.has(CARDIAC_WORKSPACE_KEY), false);
    assert.equal(events.some(event => event.type === 'bw-cardiac-source-load'), false);
});

test('choosing another device detaches CARDIAC before device-kind routing runs', () => {
    const fixture = routingFixture();
    fixture.host.activateCardiac();
    const settings = fixture.install('_settingsHandler');
    settings({detail: {key: 'bw-device-id', value: 'arduino-uno'}});
    assert.notEqual(fixture.browser.__bwMachineExtracted?.kind, 'cardiac');
    assert.equal(fixture.host.props.vm.runtime.bwDeviceCore, 'avr');
    assert.equal(fixture.events.at(-1).type, 'bw-cardiac-detached');
});

test('a disconnected CARDIAC face preserves its layout and leaves the newer machine alone', () => {
    const f = routingFixture();
    const panel = f.host.props.vm.runtime.controllerPanel = new ControllerPanel();
    const face = addCardiacFace(panel);
    panel.setWidgetLayout(face.name, {x: 118, y: 205, w: 493, h: 362});
    panel.addWidget('Other control', 'button');
    const saved = structuredClone(panel.toJSON());
    f.values.set(CARDIAC_WORKSPACE_KEY, JSON.stringify({...createCardiacWorkspace('HRS'), active: true}));
    f.host.props.vm.runtime.bwDeviceCore = 'arm';
    f.browser.__bwMachineExtracted = {kind: 'stm32f0'};
    f.host.state.machineBooted = true;
    f.host.state.debugDock = 'controller';
    f.host._onCardiacCodeSelection({detail: {active: false}});
    assert.deepEqual(panel.toJSON(), saved);
    assert.equal(f.host.props.vm.runtime.bwDeviceCore, 'arm');
    assert.equal(f.browser.__bwMachineExtracted.kind, 'stm32f0');
    assert.equal(f.host.state.machineBooted, true);
    assert.equal(JSON.parse(f.values.get(CARDIAC_WORKSPACE_KEY)).active, false);
    assert.ok(!f.events.some(event => ['bw-controller-changed', 'bw-settings-change'].includes(event.type)));
});

test('reactivating CARDIAC reuses the saved face and Run respects its removal', () => {
    const f = routingFixture();
    const panel = f.host.props.vm.runtime.controllerPanel = new ControllerPanel();
    const face = addCardiacFace(panel);
    const placement = {x: 99, y: 88, w: 400, h: 350};
    panel.setWidgetLayout(face.name, placement);
    f.host.showCardiacController = new Function('CIRCUIT_DOCKS', 'addCardiacFace',
        `return ({${method('showCardiacController')}}).showCardiacController;`)(new Set(['top']), addCardiacFace);
    f.host.activateCardiac();
    f.host._onCardiacCodeSelection({detail: {active: false}});
    f.host.activateCardiac();
    assert.deepEqual(panel.getWidgetNames(), [face.name]);
    for (const [key, value] of Object.entries(placement)) assert.equal(panel.getWidget(face.name).layout[key], value);

    panel.removeWidget(face.name);
    let dock = false;
    f.host.showControllerDock = () => { dock = true; };
    const flag = new Function('window', `return new class {${field('_onCardiacRunRequest')}}`)(f.browser);
    Object.assign(flag, {state: f.host.state, props: f.host.props,
        showControllerDock: f.host.showControllerDock, showCardiacController: f.host.showCardiacController});
    flag._onCardiacRunRequest();
    assert.equal(dock, true);
    assert.deepEqual(panel.getWidgetNames(), []);
});

test('opening standalone CARDIAC from a CP1 session restores the real previous core on exit', async () => {
    const fixture = routingFixture();
    fixture.host.activateCp1Circuit({parts: [{id: 'cp1', kind: 'kosmos-cp1'}]});
    const result = await fixture.host.loadCardiacExample({id: 'echo', files: {cardiac: 'cardiac/program.cardiac'}});
    assert.equal(result.ok, true, result.error);
    assert.equal(fixture.host.props.vm.runtime.bwDeviceCore, 'cardiac');
    assert.deepEqual(fixture.events.find(event => event.type === 'bw-activate-tab')?.detail, {tab: 'code'});
    fixture.host._onCardiacCodeSelection({detail: {active: false}});
    assert.equal(fixture.host.props.vm.runtime.bwDeviceCore, 'avr',
        'CP1 must be released before CARDIAC remembers the normal device core');
});

test('opening a CP1 circuit from CARDIAC cannot restore a phantom CARDIAC core on exit', () => {
    const fixture = routingFixture();
    fixture.host.activateCardiac();
    fixture.host.activateCp1Circuit({parts: [{id: 'cp1', kind: 'kosmos-cp1'}]});
    assert.equal(fixture.host.props.vm.runtime.bwDeviceCore, 'cp1');
    fixture.host._onCp1CodeSelection({detail: {active: false}});
    assert.equal(fixture.host.props.vm.runtime.bwDeviceCore, 'avr',
        'CARDIAC must be released before CP1 remembers the normal device core');
});

test('selecting CP1 activates the already seated circuit even without a suspended runner', () => {
    const parts = [{id: 'parked', kind: 'kosmos-cp1', params: {expansion: true}}];
    const f = routingFixture({initialCircuit: {parts, wires: []}});
    f.host._onCp1CodeSelection({detail: {active: true}});
    assert.equal(f.browser.__bwMachineExtracted?.kind, 'cp1');
    assert.equal(f.browser.__bwMachineExtracted?.config.partId, 'parked');
    assert.equal(f.browser.__bwMachineExtracted?.config.expansion, true);
});

test('a CARDIAC history selection reconnects the named part on the current board', () => {
    const f = routingFixture();
    const board = {getParts: () => [{id: 'restored', kind: 'cardiac'}]};
    f.host.props.vm.runtime.circuitBoard = board;
    f.host.activateCardiac();
    f.host._onCardiacCodeSelection({detail: {active: true, partId: 'restored'}});
    assert.equal(f.browser.__bwMachineExtracted?.config.partId, 'restored');
    assert.equal(f.host._cardiacAttachedBoard, board);
    f.host._onCardiacCodeSelection({detail: {active: true, partId: null}});
    assert.equal(f.browser.__bwMachineExtracted?.config.partId, undefined);
    assert.equal(f.host._cardiacAttachedBoard, null);
});

test('the KIM-1 selection is scoped to the current VM and the restored part', () => {
    const {host, browser, events} = routingFixture();
    const part = {id: 'mounted', kind: 'kim-1'};
    const vm = host.props.vm;
    vm.runtime.circuitModel = {getPart: id => id === part.id ? part : null};

    host._onKim1CodeSelection({detail: {vm: {}, partId: part.id}});
    assert.deepEqual(events, []);
    host._onKim1CodeSelection({detail: {vm, partId: part.id}});
    assert.equal(browser.__bwMachineExtracted?.config.partId, part.id);
    host._onKim1CodeSelection({detail: {vm, partId: null}});
    assert.equal(browser.__bwMachineExtracted, undefined);
});

test('extracting another machine releases a stale CARDIAC core but preserves a newly assigned core', () => {
    for (const replacementCore of [null, 'z80']) {
        const fixture = routingFixture();
        fixture.values.set(CARDIAC_WORKSPACE_KEY, JSON.stringify(createCardiacWorkspace('HRS')));
        fixture.host.activateCardiac();
        if (replacementCore) fixture.host.props.vm.runtime.bwDeviceCore = replacementCore;
        fixture.install('_machineExtractedHandler')({detail: {kind: 'z80', config: {regions: []}}});
        assert.equal(fixture.browser.__bwMachineExtracted?.kind, 'z80');
        assert.equal(fixture.host.props.vm.runtime.bwDeviceCore, replacementCore || 'avr');
        assert.equal(JSON.parse(fixture.values.get(CARDIAC_WORKSPACE_KEY)).active, false);
    }
});

test('reopening an explicit CP1 circuit wins over either active or inactive CARDIAC drafts', () => {
    for (const active of [true, false]) {
        const fixture = routingFixture();
        fixture.values.set('bw-circuit-autosave', JSON.stringify({parts: [{id: 'cp1', kind: 'kosmos-cp1'}], wires: []}));
        fixture.values.set(CARDIAC_WORKSPACE_KEY, JSON.stringify({...createCardiacWorkspace('ORG 01\nHRS'), active}));
        const restore = fixture.install('_onBundleLoaded');
        restore({detail: {outcome: 'loaded'}});
        assert.equal(fixture.browser.__bwMachineExtracted?.kind, 'cp1');
        assert.equal(fixture.browser.__bwMachineExtracted?.config?.partId, 'cp1');
        assert.equal(fixture.host.props.vm.runtime.bwDeviceCore, 'cp1');
    }
});

test('an inactive CARDIAC draft cannot steal a normal circuit project on reopen', () => {
    const fixture = routingFixture();
    fixture.values.set('bw-circuit-autosave', JSON.stringify({parts: [{id: 'mcu', kind: 'arduino-uno'}], wires: []}));
    fixture.values.set(CARDIAC_WORKSPACE_KEY, JSON.stringify({...createCardiacWorkspace('ORG 01\nHRS'), active: false}));
    fixture.install('_onBundleLoaded')({detail: {outcome: 'loaded'}});
    assert.notEqual(fixture.browser.__bwMachineExtracted?.kind, 'cardiac');
    assert.equal(fixture.host.props.vm.runtime.bwDeviceCore, 'avr');
    assert.equal(fixture.events.some(event => event.type === 'bw-cardiac-selected'), false);
});

test('an explicitly active standalone workspace reopens without needing a circuit part', () => {
    const fixture = routingFixture();
    fixture.values.set(CARDIAC_WORKSPACE_KEY, JSON.stringify({...createCardiacWorkspace('ORG 01\nHRS'), active: true}));
    fixture.install('_onBundleLoaded')({detail: {outcome: 'loaded'}});
    assert.equal(fixture.browser.__bwMachineExtracted?.kind, 'cardiac');
    assert.equal(fixture.browser.__bwMachineExtracted?.config?.partId, undefined);
    assert.equal(fixture.host.props.vm.runtime.bwDeviceCore, 'cardiac');
    assert.equal(fixture.events.some(event => /run-request|cardiac-run$/.test(event.type)), false);
});

test('a refused bundle leaves the currently selected CARDIAC machine intact', () => {
    const fixture = routingFixture();
    fixture.host.activateCardiac('current-card');
    const current = fixture.browser.__bwMachineExtracted;
    const restore = fixture.install('_onBundleLoaded');
    for (const outcome of ['future', 'invalid', 'storage-failed']) restore({detail: {outcome}});
    assert.equal(fixture.browser.__bwMachineExtracted, current);
    assert.equal(fixture.host.applied.length, 0);
});

test('the Controller hides a saved CARDIAC face until its workspace is active again', () => {
    const view = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/controller-panel-view.jsx',
        import.meta.url), 'utf8');
    const renderSetup = view.match(/^    render\(\) \{\n(        const panel = this\._getPanel\(\);[\s\S]*?^        const cardiacWidget = widgets\.find\(isCardiacFace\);)/m)?.[1];
    assert.ok(renderSetup, 'read the production Controller render setup');
    const helpers = {isCardiacFace, isSerialFace, isChip8Face, isMicrotronicFace, isMicrotronicFaceBound, isKim1FaceVisible, isAceKimFaceVisible, isCp1Face, isChip8FaceVisible, isMicrobitSimFace,
        CODE_SCREEN_FACE, isScreenFaceVisible};
    const visibleWidgets = new Function(...Object.keys(helpers),
        `return function () { ${renderSetup}\n return {widgets, cardiacWidget}; }`)(...Object.values(helpers));

    const panel = new ControllerPanel();
    const cardiac = addCardiacFace(panel);
    const button = panel.addWidget('Other control', 'button');
    assert.ok(cardiac && button);
    const context = {_getPanel: () => panel, props: {cardiacWidgetSlot: null}};
    panel.setMode('play');
    const hidden = visibleWidgets.call(context);
    assert.deepEqual(hidden.widgets.map(widget => widget.id), [button.id]);
    assert.equal(hidden.cardiacWidget, undefined);
    // Edit mode does not reveal it either (42ca7a807): a face shows only
    // while its machine is active.
    panel.setMode('edit');
    assert.deepEqual(visibleWidgets.call(context).widgets, [button]);
    panel.setMode('play');

    context.props.cardiacWidgetSlot = {partId: 'cardiac'};
    const restored = visibleWidgets.call(context);
    assert.deepEqual(restored.widgets.map(widget => widget.id), [cardiac.id, button.id]);
    assert.equal(restored.cardiacWidget.id, cardiac.id);
});

test('the Controller hides a stopped CHIP-8 face so switching machines leaves no stale panel', () => {
    const view = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/controller-panel-view.jsx',
        import.meta.url), 'utf8');
    const renderSetup = view.match(/^    render\(\) \{\n(        const panel = this\._getPanel\(\);[\s\S]*?^        const cardiacWidget = widgets\.find\(isCardiacFace\);)/m)?.[1];
    assert.ok(renderSetup, 'read the production Controller render setup');
    const helpers = {isCardiacFace, isSerialFace, isChip8Face, isMicrotronicFace, isMicrotronicFaceBound, isKim1FaceVisible, isAceKimFaceVisible, isCp1Face, isChip8FaceVisible, isMicrobitSimFace,
        CODE_SCREEN_FACE, isScreenFaceVisible};
    const visibleWidgets = new Function(...Object.keys(helpers),
        `return function () { ${renderSetup}\n return {widgets}; }`)(...Object.values(helpers));
    const panel = new ControllerPanel();
    const face = addChip8Face(panel);
    const button = panel.addWidget('Other control', 'button');
    const context = {_getPanel: () => panel, props: {chip8Session: null}};
    panel.setMode('play');
    assert.deepEqual(visibleWidgets.call(context).widgets.map(widget => widget.id), [button.id]);
    panel.setMode('edit');
    assert.deepEqual(visibleWidgets.call(context).widgets, [button], 'edit mode does not reveal it (42ca7a807)');
    panel.setMode('play');
    context.props.chip8Session = {};
    assert.deepEqual(visibleWidgets.call(context).widgets.map(widget => widget.id), [face.id, button.id]);
});
