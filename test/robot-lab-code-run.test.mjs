// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {balancedFrom} from './helpers/js-scope.mjs';
import {ROBOT_LAB_EVENTS, robotExampleIsCurrent} from '../overlay/scratch-gui/src/lib/robot-lab-events.js';
import {requestExampleHandoff} from '../overlay/scratch-gui/src/lib/example-bench.js';

const read = file => readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/' + file, import.meta.url), 'utf8');
const paneSource = read('sim-lab-pane.jsx');
const actionSource = read('pseudocode-importer-actions.jsx');
const body = (source, signature) => {
    const start = source.indexOf(signature);
    assert.ok(start >= 0, signature);
    return balancedFrom(source, start + signature.length, '{', '}').slice(1, -1);
};

const makeScene = ({hasProgram = true, failure, route = 'scratch', model = 'sumo'} = {}) => {
    const vm = {runtime: {}};
    const window = new EventTarget();
    const modelKey = entry => entry.id;
    const runCode = body(paneSource, 'runRequestedCode = async event =>');
    const onRun = new Function('robotExampleIsCurrent', 'modelKey', 'return async function (event) {' + runCode + '}')(
        robotExampleIsCurrent, modelKey);
    const calls = [];
    const panel = {
        props: {vm}, session: {}, state: {route, status: 'ready'},
        text: {codeNeedsSimulation: 'Select the simulation.', codeModelChanged: 'Reload the example.',
            runNeedsProgram: 'No robot program is loaded.'},
        shippedModel: () => ({id: model}), hasRobotProgram: () => hasProgram,
        setState(patch) { Object.assign(this.state, patch); },
        async run({isCurrent}) {
            assert.equal(isCurrent(), true);
            calls.push('connect virtual hub and run');
            if (failure) this.state.message = failure;
            else this.state.status = 'running';
        }
    };
    window.addEventListener(ROBOT_LAB_EVENTS.runCode, onRun.bind(panel));
    return {vm, window, panel, calls};
};

const runFromCode = async scene => {
    const {vm, window} = scene;
    const robot = {id: 'sumo'};
    const views = [], statuses = [];
    const launch = new Function('window', 'ROBOT_LAB_EVENTS', 'requestExampleHandoff', 'recordDiagnostic',
        'exampleControllerNames', 'setCircuitView',
        'return async function () {' + body(actionSource, 'async runStagePseudocode ()') + '}')(
        window, ROBOT_LAB_EVENTS, requestExampleHandoff, () => {}, () => [], view => views.push(view));
    vm.start = () => assert.fail('started the Scratch VM without the robot');
    vm.greenFlag = () => assert.fail('raised the flag before the robot connected');
    await launch.call({
        props: {vm}, state: {}, L: {stError: error => error}, activeCode: () => 'DEVICE SPIKE',
        activeRobotLabCodeExample: () => robot, codeDocumentSnapshot: () => ({}), ensurePseudocodeMachine: async () => true,
        currentDevice: () => 'spike', compile: async options => {
            assert.deepEqual(options, {strict: true, scratchExample: false});
            return {isCurrent: () => true};
        },
        setState: patch => statuses.push(patch.status)
    });
    return {views, statuses};
};

test('Code Run keeps the Sumo Ring beside Code and delegates to its virtual hub', async () => {
    const scene = makeScene();
    assert.deepEqual(await runFromCode(scene), {views: [{fullWidth: true, dock: 'robots'}], statuses: []});
    assert.deepEqual(scene.calls, ['connect virtual hub and run']);
});

test('Code reports missing programs and virtual-hub connection failures', async () => {
    const missing = makeScene({hasProgram: false});
    assert.deepEqual((await runFromCode(missing)).statuses, ['No robot program is loaded.']);
    assert.deepEqual(missing.calls, []);
    assert.equal(missing.panel.state.runNeedsProgram, true);

    const hardware = makeScene({route: 'firmware'});
    assert.deepEqual((await runFromCode(hardware)).statuses, ['Select the simulation.']);
    assert.deepEqual(hardware.calls, []);

    const replaced = makeScene({model: 'line-follower'});
    assert.deepEqual((await runFromCode(replaced)).statuses, ['Reload the example.']);
    assert.deepEqual(replaced.calls, []);

    const failed = makeScene({failure: 'The virtual hub could not connect.'});
    assert.deepEqual((await runFromCode(failed)).statuses, ['The virtual hub could not connect.']);
});

test('the Robots play button delegates the active Sumo source back to Code once', async () => {
    const vm = {runtime: {}};
    const window = new EventTarget();
    const forwarded = [];
    window.addEventListener('bw-run-active-code', event => {
        forwarded.push(event.detail);
        event.preventDefault();
    });
    const run = new Function('window', 'modelKey',
        'return async function ({loadExample = false} = {}) {' +
        body(paneSource, 'async runFromToolbar ({loadExample = false} = {})') + '}')(
        window, entry => entry.id);
    await run.call({
        props: {vm}, session: {}, state: {route: 'scratch'},
        shippedModel: () => ({id: 'sumo'}), run: () => assert.fail('started twice')
    });
    assert.deepEqual(forwarded, [{editor: 'robots', example: 'sumo', vm}]);
});

test('the Code gallery requests the Sumo model in the right pane and records it only after import', async () => {
    const origin = "if (example.origin === 'robots')";
    const branch = body(actionSource, origin);
    const vm = {runtime: {}};
    const request = {};
    const calls = [];
    const editor = {
        props: {vm}, state: {lang: 'pseudocode', codeDocument: {target: 'spike'}},
        async applyCodeExamplePatch(_request, patch, ownsScene) {
            assert.equal(ownsScene(), true);
            assert.equal(patch.codeExampleTitle, 'Sumo Ring');
            assert.equal(_request, request);
            return true;
        },
        leaveCardiac() {}, leaveCp1() {}, disposeCodeRun() {}, replaceCatalogExample() {},
        publishGameControls() {}
    };
    const load = new Function('window', 'ROBOT_LAB_EVENTS', 'requestExampleHandoff',
        'return async function (example, exampleMachine, request, title) {' +
        'const signal = new AbortController().signal; const isCurrent = () => true;' + branch + '}')(
        {}, ROBOT_LAB_EVENTS, async (_host, event, detail) => {
            calls.push([event, detail.example, detail.device, detail.dock]);
            assert.equal(editor._robotLabCodeExample, undefined);
            assert.equal(await detail.applySource({}, () => true), true);
            return {ok: true};
        });
    assert.equal(await load.call(editor, {id: 'sumo'}, 'spike', request, 'Sumo Ring'), true);
    assert.deepEqual(calls, [[ROBOT_LAB_EVENTS.open, 'sumo', 'spike', 'robots']]);
    assert.deepEqual(editor._robotLabCodeExample, {id: 'sumo', title: 'Sumo Ring', vm, runtime: vm.runtime, target: 'spike'});
});

test('replacing Code during hub startup retires the captured robot run', async () => {
    const {window, vm, panel} = makeScene();
    let ownsCode = true;
    panel.run = async ({isCurrent}) => {
        assert.equal(isCurrent(), true);
        ownsCode = false;
        assert.equal(isCurrent(), false);
    };
    const result = await requestExampleHandoff(window, ROBOT_LAB_EVENTS.runCode, {
        vm, example: 'sumo', isCurrent: () => ownsCode
    });
    assert.deepEqual(result, {ok: false, cancelled: true});
});

test('the compiled Sumo buffers remain owned through the editor commit', () => {
    const importer = read('pseudocode-importer.jsx');
    const owns = new Function('return function (request, state = this.state) {' +
        body(importer, 'ownsCodeExampleSelection (request, state = this.state)') + '}')();
    const adopt = new Function('return function (request, patch, state) {' +
        body(importer, 'ownCodeExampleConversion (request, patch, state)') + '}')();
    const vm = {}, route = {}, buffers = {}, generated = {};
    const request = {vm, route, buffers};
    const editor = {props: {vm}, _codeExampleSelection: request, _codeRunRoute: route,
        state: {lang: 'pseudocode', buffers}, ownsCodeExampleSelection: owns};
    const patch = {lang: 'pseudocode', buffers: generated};
    const finish = adopt.call(editor, request, patch, editor.state);
    editor.state = patch;
    assert.equal(owns.call(editor, request), true, 'the compiler update must survive componentDidUpdate');
    finish();
    assert.equal(owns.call(editor, request), true);
    assert.equal(request.buffers, generated);
    editor.state = {...patch, buffers: {}};
    assert.equal(owns.call(editor, request), false, 'a later user edit retires the handoff');
});
