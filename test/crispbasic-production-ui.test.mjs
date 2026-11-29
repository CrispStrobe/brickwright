// SPDX-License-Identifier: BSD-3-Clause
// Exercise the real browser-gate predicates and public-tab sequence. This is a
// gate regression test; the full production application still runs in Chromium
// in the dedicated production job.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CrispBasicOutput} from '../overlay/scratch-gui/src/lib/crispbasic-runner.js';
import {prepareSource} from '../packages/crisp-basic/src/source.mjs';

const source = readFileSync(new URL('../scripts/verify-crispbasic-production.mjs', import.meta.url), 'utf8');
function section(text, start, end) {
    const first = text.indexOf(start), last = text.indexOf(end, first);
    assert.ok(first >= 0 && last > first, `gate boundary: ${start}`);
    return text.slice(first, last);
}
const statusMethods = section(source, 'async function codeStatus (', 'async function runSource (');
const cadMethod = section(source, 'async function openCadRobot (', 'async function connectCadSource (');
const selectBrowserBasic = new Function('assert', section(source,
    'async function selectBrowserBasic (', 'async function editSource (') + '\nreturn selectBrowserBasic;')(assert);

test('production chooses the public browser profile without rewriting a firmware target', async () => {
    for (const original of ['bbc-c99', 'pico-bbcbasic', 'crispbasic']) {
        let selected = original;
        const calls = [];
        const profile = {
            async waitFor(options) { assert.equal(options.state, 'visible'); },
            locator(selector) {
                assert.equal(selector, 'option[value="crispbasic"]');
                return {async count() { return 1; }};
            },
            async selectOption(value) { calls.push(value); selected = value; },
            async inputValue() { return selected; }
        };
        await selectBrowserBasic({getByTestId(id) { assert.equal(id, 'bw-basic-profile'); return profile; }});
        assert.deepEqual(calls, ['crispbasic']);
        assert.equal(selected, 'crispbasic');
    }
    const profile = {async waitFor() {}, locator() { return {async count() { return 0; }}; },
        async inputValue() { return 'bbc'; }};
    await selectBrowserBasic({getByTestId: () => profile});
    profile.inputValue = async () => 'i8086';
    await assert.rejects(selectBrowserBasic({getByTestId: () => profile}), /bbc/,
        'the gate cannot silently qualify a different runtime when no browser option exists');
});

test('portable production journey opens and closes public Code help around the controller disclosure', async () => {
    const prefix = section(source,
        "scenario('production portable source round trip survives reopening and preserves its required runtime',",
        "        await page.getByTestId('bw-basic-portable-library').check();");
    const run = async text => {
        let helpOpen = false, disclosed = false, scenarioBody;
        const events = [], record = {};
        const labels = ['STM32F030', 'ESP8266', '6502', 'PyBadge', 'STC15',
            ...Array.from({length: 13}, (_, index) => `Controller ${index}`)];
        const page = {
            getByTestId(id) {
                if (id === 'bw-code-info') return {async click(options) {
                    assert.equal(options, undefined, 'help must open with an ordinary public click');
                    helpOpen = !helpOpen; events.push('help:open');
                }};
                assert.equal(id, 'bw-crispbasic-controller-list');
                return {locator(selector) {
                    if (selector === 'summary') return {async click(options) {
                        assert.equal(options, undefined, 'the disclosure must not bypass visibility');
                        assert.equal(helpOpen, true, 'controller disclosure is inside Code help');
                        disclosed = !disclosed; events.push('controllers:' + (disclosed ? 'open' : 'close'));
                    }};
                    assert.equal(selector, 'li');
                    return {async count() {
                        assert.equal(helpOpen && disclosed, true);
                        return labels.length;
                    }, async allTextContents() {
                        assert.equal(helpOpen && disclosed, true);
                        return labels;
                    }};
                }};
            },
            getByRole(role, options) {
                assert.equal(role, 'button');
                assert.deepEqual(options, {name: 'Close Code help', exact: true});
                return {async click() {
                    assert.equal(helpOpen, true); assert.equal(disclosed, false);
                    helpOpen = false; events.push('help:close');
                }};
            }
        };
        new Function('scenario', 'openCircuit', 'codeTab', 'assert', text + '\n    });')(
            (_name, body) => { scenarioBody = body; },
            async actual => assert.equal(actual, page), async actual => assert.equal(actual, page), assert);
        await scenarioBody(page, {}, record);
        assert.equal(helpOpen, false, 'Code help must close before the next editor controls');
        assert.deepEqual(record.controllers, labels);
        return events;
    };
    assert.deepEqual(await run(prefix), ['help:open', 'controllers:open', 'controllers:close', 'help:close']);
    for (const needle of [
        "        await page.getByTestId('bw-code-info').click();\n",
        "        await page.getByRole('button', {name: 'Close Code help', exact: true}).click();\n"
    ]) {
        const changed = prefix.replace(needle, '');
        assert.notEqual(changed, prefix, 'negative control must change the actual production journey');
        await assert.rejects(run(changed), assert.AssertionError);
    }
});

const outputMethods = section(source, 'function observeCrispBasicOutput (', 'async function appPage (');
function outputFixture () {
    const window = {}, sent = [];
    const document = {baseURI: 'https://example.test/workbench/'};
    class Worker {
        listeners = [];
        addEventListener(type, listener) { assert.equal(type, 'message'); this.listeners.push(listener); }
        postMessage(command, ...options) { sent.push({worker: this, command, options}); return 'forwarded'; }
        emit(data) { for (const listener of this.listeners) listener({data}); }
    }
    const api = new Function('window', 'document', 'Worker', 'assert', 'CrispBasicOutput', 'prepareSource',
        outputMethods + '\nreturn {observeCrispBasicOutput, graphicsOutput};')(
        window, document, Worker, assert, CrispBasicOutput, prepareSource);
    api.observeCrispBasicOutput();
    const view = {visible: true, textPanels: 0};
    const evidence = {workers: []};
    const page = {
        getByTestId(id) {
            if (id === 'bw-vdu-terminal') return {locator(selector) {
                assert.equal(selector, 'canvas');
                return {async waitFor(options) {
                    assert.deepEqual(options, {state: 'visible'});
                    assert.equal(view.visible, true, 'the public VDU must be visible');
                }};
            }};
            assert.equal(id, 'bw-basic-output');
            return {async count() { return view.textPanels; }, async textContent() {
                throw new Error('graphics do not render the duplicate bw-basic-output panel');
            }};
        },
        async evaluate(read) { return read(); }
    };
    return {...api, page, view, evidence, window, Worker, sent,
        start(code, {moduleURL = 'https://example.test/workbench/static/crispbasic/wasm/crispbasic.mjs'} = {}) {
            const worker = new Worker();
            const command = {type: 'start', version: 1, moduleURL, runId: evidence.workers.length + 1,
                source: prepareSource(code).numberedSource, input: new Uint8Array([7])};
            const transfer = [command.input.buffer];
            assert.equal(worker.postMessage(command, transfer), 'forwarded');
            assert.equal(sent.at(-1).worker, worker);
            assert.equal(sent.at(-1).command, command, 'the exact command object must reach the native method');
            assert.equal(sent.at(-1).options[0], transfer, 'transfer options must be forwarded unchanged');
            evidence.workers.push('https://example.test/workbench/static/crispbasic/src/wasm-worker.mjs');
            return {worker, command};
        }};
}

const graphicsProgram = 'PRINT 2\nGCOL 0,2\nEND\n';
const graphicsBytes = new Uint8Array([...Buffer.from('         2\r\n'), 18, 0, 2]);
function completeOutput(worker, bytes = graphicsBytes) {
    // Split the VDU's argument bytes across messages, as the real worker may.
    const first = {version: 1, type: 'output', bytes: bytes.slice(0, -1)};
    worker.emit(first);
    worker.emit({version: 1, type: 'output', bytes: bytes.slice(-1)});
    worker.emit({version: 1, type: 'result', status: 'completed', exitCode: 0});
    return first;
}

test('graphics qualification observes unchanged real-worker bytes and decodes each current run independently', async () => {
    const f = outputFixture();
    const first = f.start(graphicsProgram);
    const commandBefore = structuredClone(first.command);
    const message = completeOutput(first.worker), bytesBefore = message.bytes.slice();
    assert.equal(await f.graphicsOutput(f.page, f.evidence, 1, graphicsProgram), '         2\r\n');
    assert.deepEqual(first.command, commandBefore);
    assert.deepEqual(message.bytes, bytesBefore, 'observing must not consume, detach or rewrite output');
    const secondCode = graphicsProgram.replace('2\nGCOL', '3\nGCOL');
    const second = f.start(secondCode);
    completeOutput(second.worker, new Uint8Array([...Buffer.from('         3\r\n'), 18, 0, 2]));
    assert.equal(await f.graphicsOutput(f.page, f.evidence, 2, secondCode), '         3\r\n');
    assert.equal(f.evidence.basicOutput.runs.length, 2);
    assert.deepEqual(f.evidence.basicOutput.runs[0].bytes, [...graphicsBytes]);
});

test('graphics qualification refuses an unobserved, wrong-module or stale interpreter run', async () => {
    for (const wrongURL of ['https://example.test/other/crispbasic.mjs',
        'https://other.test/workbench/static/crispbasic/wasm/crispbasic.mjs']) {
        const f = outputFixture(), {worker} = f.start(graphicsProgram, {moduleURL: wrongURL});
        completeOutput(worker);
        assert.equal(worker.listeners.length, 0, 'unrelated workers must not be observed');
        await assert.rejects(f.graphicsOutput(f.page, f.evidence, 1, graphicsProgram), /no missing, extra or stale/);
    }
    const f = outputFixture(), {worker} = f.start(graphicsProgram); completeOutput(worker);
    await assert.rejects(f.graphicsOutput(f.page, f.evidence, 2, graphicsProgram), /actual interpreter worker/);
    f.evidence.workers.push(f.evidence.workers[0]);
    await assert.rejects(f.graphicsOutput(f.page, f.evidence, 2, graphicsProgram), /no missing, extra or stale/);
    delete f.window.__crispBasicOutputProbe;
    await assert.rejects(f.graphicsOutput(f.page, {workers: [f.evidence.workers[0]]}, 1, graphicsProgram),
        /real interpreter output must be observed/);
});

test('graphics qualification refuses another listing, failed completion and malformed or late output', async () => {
    for (const change of [
        (f, worker) => { f.window.__crispBasicOutputProbe.runs[0].source = '10 PRINT 99\n'; },
        (f, worker) => { f.window.__crispBasicOutputProbe.runs[0].result.exitCode = 73; },
        (f, worker) => { f.window.__crispBasicOutputProbe.runs[0].result.status = 'error'; },
        (f, worker) => worker.emit({version: 2, type: 'output', bytes: new Uint8Array([65])}),
        (f, worker) => worker.emit({version: 1, type: 'output', bytes: new Uint8Array([65])}),
        (f, worker) => worker.postMessage(f.sent[0].command)
    ]) {
        const f = outputFixture(), {worker} = f.start(graphicsProgram); completeOutput(worker);
        change(f, worker);
        await assert.rejects(f.graphicsOutput(f.page, f.evidence, 1, graphicsProgram), assert.AssertionError);
    }
});

test('graphics output evidence cannot replace the visible public VDU or admit a duplicate text panel', async () => {
    const f = outputFixture(), {worker} = f.start(graphicsProgram); completeOutput(worker);
    f.view.visible = false;
    await assert.rejects(f.graphicsOutput(f.page, f.evidence, 1, graphicsProgram), /public VDU must be visible/);
    f.view.visible = true; f.view.textPanels = 1;
    await assert.rejects(f.graphicsOutput(f.page, f.evidence, 1, graphicsProgram), /visible VDU only/);
});

test('the actual round-trip read rejects the former missing-panel route and retains its exact text assertion', async () => {
    const read = section(source, '        const originalOutput =',
        "        await page.getByTestId('bw-code-editor').getByRole('button', {name: '🧩 Pseudo'");
    const run = async (text, bytes = graphicsBytes) => {
        const f = outputFixture(), {worker} = f.start(graphicsProgram); completeOutput(worker, bytes);
        const readOutput = new Function('graphicsOutput', 'assert', 'page', 'evidence', 'original',
            `return (async () => {${text}\nreturn originalOutput;})();`);
        return readOutput(f.graphicsOutput, assert, f.page, f.evidence, graphicsProgram);
    };
    assert.equal(await run(read), '         2\r\n');
    const old = read.replace('graphicsOutput(page, evidence, 1, original)',
        "page.getByTestId('bw-basic-output').textContent()");
    assert.notEqual(old, read, 'the negative control changes the actual production read');
    await assert.rejects(run(old), /graphics do not render the duplicate bw-basic-output panel/);
    await assert.rejects(run(read, new Uint8Array([...Buffer.from('         3\r\n'), 18, 0, 2])),
        assert.AssertionError, 'an unrelated successful run cannot satisfy the unchanged exact output assertion');
});

function statusFixture(text = statusMethods) {
    const editor = {dataset: {codeOperationStatus: 'Completed.'}};
    const run = {disabled: false};
    let stop = null, runPresent = true;
    const document = {querySelector(selector) {
        if (selector === '[data-testid="bw-code-editor"]') return editor;
        if (selector === '[data-testid="bw-basic-run"]') return runPresent ? run : null;
        if (selector === '[data-testid="bw-crispbasic-stop"]') return stop;
        return null; // Info is closed: no bw-code-status element is mounted.
    }};
    const page = {
        getByTestId(id) {
            assert.equal(id, 'bw-code-editor');
            return {async getAttribute(name) {
                assert.equal(name, 'data-code-operation-status');
                return editor.dataset.codeOperationStatus ?? null;
            }};
        },
        async waitForFunction(predicate, argument) { return Boolean(predicate(argument)); }
    };
    // Functions are declarations in the context; return them without changing
    // their browser predicates or giving them an alternate state source.
    const api = new Function('document', `${text}\nreturn {codeStatus, waitForCodeStatus, finished};`)(document);
    return {...api, page, editor, run, setStop(value) { stop = value; },
        setRunPresent(value) { runPresent = value; }};
}

test('production completion observes the published status with Info closed and requires idle controls', async () => {
    const f = statusFixture();
    let result;
    f.page.waitForFunction = async predicate => { result = Boolean(predicate()); };
    await f.finished(f.page); assert.equal(result, true);
    f.run.disabled = true;
    await f.finished(f.page); assert.equal(result, false);
    f.run.disabled = false; f.setStop({});
    await f.finished(f.page); assert.equal(result, false);
    f.setStop(null); f.editor.dataset.codeOperationStatus = 'CrispBASIC is running.';
    await f.finished(f.page); assert.equal(result, false);
    f.editor.dataset.codeOperationStatus = 'CrispBASIC stopped.';
    await f.finished(f.page); assert.equal(result, true);
    delete f.editor.dataset.codeOperationStatus;
    await f.finished(f.page); assert.equal(result, false);
});

test('completion retains every Run, Stop and terminal-status combination with Info closed', async () => {
    const statuses = [
        ['Completed.', true], ['CrispBASIC stopped.', true],
        ['CrispBASIC could not run.', true], ['CrispBASIC reached its output limit.', true],
        ['CrispBASIC is running.', false], ['', false], ['Unexpected error.', false], ['Completedness', false]
    ];
    const f = statusFixture(); let observed, cases = 0;
    f.page.waitForFunction = async predicate => { observed = Boolean(predicate()); };
    for (const present of [false, true]) for (const disabled of [false, true]) for (const stop of [false, true]) {
        for (const [status, terminal] of statuses) {
            f.setRunPresent(present); f.run.disabled = disabled; f.setStop(stop ? {} : null);
            f.editor.dataset.codeOperationStatus = status;
            await f.finished(f.page);
            assert.equal(observed, present && !disabled && !stop && terminal,
                JSON.stringify({present, disabled, stop, status}));
            cases++;
        }
    }
    assert.equal(cases, 64);
});

test('production refusal waits and result reads use the same current operation status', async () => {
    const f = statusFixture();
    let result;
    f.page.waitForFunction = async (predicate, argument) => { result = Boolean(predicate(argument)); };
    f.editor.dataset.codeOperationStatus = 'To blocks cannot preserve PROCdigitalToggle';
    await f.waitForCodeStatus(f.page, /To blocks cannot preserve/); assert.equal(result, true);
    assert.match(await f.codeStatus(f.page), /PROCdigitalToggle/);
    await f.waitForCodeStatus(f.page, 'Blocks loaded.'); assert.equal(result, false);
    f.editor.dataset.codeOperationStatus = 'Blocks loaded.';
    await f.waitForCodeStatus(f.page, 'Blocks loaded.'); assert.equal(result, true);
    await f.waitForCodeStatus(f.page, /To blocks cannot preserve/); assert.equal(result, false);
    delete f.editor.dataset.codeOperationStatus;
    await f.waitForCodeStatus(f.page, 'roundtrip.bas'); assert.equal(result, false);
});

async function runCadSequence(text = cadMethod, {
    bindingFrames = [{motors: ['left', 'right'], joints: ['drive-a', 'drive-b']}],
    onBindingCheck = () => {}, onBindingRead = () => {}
} = {}) {
    const actions = [];
    assert.ok(bindingFrames.length > 0);
    let bindingFrame = 0, bindingProbes = 0;
    const rendered = () => bindingFrames[bindingFrame];
    const inputs = values => (values || []).map(value => Object.defineProperty({}, 'value', {
        get: () => value,
        set: () => assert.fail('the readiness observer must not write select values')
    }));
    const document = {querySelector(selector) {
        assert.equal(selector, '[data-testid="bw-cad-circuit-panel"]');
        bindingProbes++;
        if (rendered().panel === false) return null;
        return {querySelectorAll(selector) {
            assert.ok(['select[aria-label="Circuit motor"]', 'select[aria-label="CAD joint"]'].includes(selector));
            return inputs(selector.includes('Circuit motor') ? rendered().motors : rendered().joints);
        }};
    }};
    const gui = {vm: {runtime: {circuitBoard: {parts: []}, circuitModel: {}}}};
    const window = {__circuit: {}, __board: gui.vm.runtime.circuitBoard,
        __brickwrightStore: {getState: () => ({scratchGui: gui})},
        __bwCad: {editor: {session: {state: {document: {id: 'robot-tt-rover'}, revision: 2},
            serialize: () => 'unchanged CAD document'}, whenIdle: async () => {}}}};
    let uploaded = false, blocksSelected = false;
    const control = {async click() {}, async waitFor() {}, first() { return this; },
        async evaluateAll() { throw new Error('use a named real control'); }};
    const page = {
        getByRole(role, {name, selected}) {
            assert.equal(role, 'tab');
            return {async click() {
                actions.push(`tab:${String(name)}`);
                if (String(name) === '/Circuit/' && uploaded) {
                    assert.equal(blocksSelected, true, 'Circuit reopened before visible Blocks selection');
                    gui.vm.runtime.circuitBoard = {parts: ['uno', 'left', 'right'].map(id => ({id}))};
                    window.__board = gui.vm.runtime.circuitBoard;
                }
            }, async waitFor({state}) {
                assert.equal(name, 'Blocks'); assert.equal(selected, true); assert.equal(state, 'visible');
                assert.equal(uploaded, true, 'the upload must finish before its Blocks selection');
                actions.push('selected:Blocks'); blocksSelected = true;
            }};
        },
        getByTestId() { return {...control, getByRole(role, {name}) {
            return {...control, async evaluateAll(callback) {
                assert.ok(['Circuit motor', 'CAD joint'].includes(name));
                const values = name === 'Circuit motor' ? rendered().motors : rendered().joints;
                onBindingRead(name, values);
                return callback(inputs(values));
            }};
        }}; },
        getByText() { return control; },
        async waitForEvent() { return {async setFiles() {
            actions.push('upload'); uploaded = true;
            gui.projectTitle = 'scout-encoder';
            gui.projectState = {loadingState: 'SHOWING_WITHOUT_ID'};
            gui.vm.runtime.circuitBoard = null; window.__board = null;
        }}; },
        async waitForFunction(predicate, argument, options) {
            const before = bindingProbes;
            let complete = Boolean(predicate(argument));
            if (bindingProbes === before) {
                assert.equal(complete, true, 'gate waited before opening the replacement Circuit');
                return;
            }
            assert.equal(options, undefined, 'binding readiness retains the existing page deadline');
            onBindingCheck(complete);
            while (!complete && bindingFrame + 1 < bindingFrames.length) {
                await Promise.resolve(); // the next rendered catalog delivery, without a fixed sleep
                bindingFrame++;
                complete = Boolean(predicate(argument));
                onBindingCheck(complete);
            }
            assert.equal(complete, true, 'CAD binding readiness never reached exact rendered selections');
        },
        async evaluate(predicate) { return predicate(); }
    };
    const open = new Function('window', 'document', 'assert', 'cadPayload', 'codeTab', `${text}\nreturn openCadRobot;`)(
        window, document, assert, async () => ({project: Buffer.from('uploaded archive'), source: 'PRINT "CAD"'}),
        async () => actions.push('tab:Code'));
    const result = await open(page);
    assert.equal(result.design.text, 'unchanged CAD document');
    return actions;
}

test('CAD qualification reopens Circuit after the successful SB3 upload before requiring its live board', async () => {
    assert.deepEqual(await runCadSequence(), ['tab:/Circuit/', 'upload', 'selected:Blocks', 'tab:/Circuit/', 'tab:CAD', 'tab:Code']);
});

test('CAD qualification awaits both exact rendered binding lists after delayed catalog delivery', async () => {
    const checked = [], read = [];
    const bindingFrames = [
        {motors: ['', ''], joints: ['', '']},
        {motors: ['left', 'right'], joints: ['', '']},
        {motors: ['left', 'right'], joints: ['drive-a', 'drive-b']}
    ];
    await runCadSequence(cadMethod, {bindingFrames,
        onBindingCheck: value => checked.push(value),
        onBindingRead: (name, values) => read.push([name, values])});
    assert.deepEqual(checked, [false, false, true]);
    assert.deepEqual(read, [['Circuit motor', ['left', 'right']], ['CAD joint', ['drive-a', 'drive-b']]]);
    assert.deepEqual(bindingFrames[0], {motors: ['', ''], joints: ['', '']});
    assert.deepEqual(bindingFrames[1], {motors: ['left', 'right'], joints: ['', '']});
});

test('CAD binding readiness refuses absent panels and missing motor or joint controls', async () => {
    for (const frame of [
        {panel: false, motors: ['left', 'right'], joints: ['drive-a', 'drive-b']},
        {motors: [], joints: ['drive-a', 'drive-b']},
        {motors: ['left'], joints: ['drive-a', 'drive-b']},
        {motors: ['left', 'right'], joints: []},
        {motors: ['left', 'right'], joints: ['drive-a']}
    ]) {
        await assert.rejects(runCadSequence(cadMethod, {bindingFrames: [frame],
            onBindingRead: () => assert.fail('binding assertions must wait for complete controls')}),
        /CAD binding readiness never reached exact rendered selections/);
    }
});

test('CAD binding readiness refuses wrong, reversed, duplicated and extra selections', async () => {
    for (const frame of [
        {motors: ['right', 'left'], joints: ['drive-a', 'drive-b']},
        {motors: ['left', 'left'], joints: ['drive-a', 'drive-b']},
        {motors: ['left', 'unknown'], joints: ['drive-a', 'drive-b']},
        {motors: ['left', 'right', 'extra'], joints: ['drive-a', 'drive-b']},
        {motors: ['left', 'right'], joints: ['drive-b', 'drive-a']},
        {motors: ['left', 'right'], joints: ['drive-a', 'drive-a']},
        {motors: ['left', 'right'], joints: ['drive-a', 'unknown']},
        {motors: ['left', 'right'], joints: ['drive-a', 'drive-b', 'extra']}
    ]) {
        await assert.rejects(runCadSequence(cadMethod, {bindingFrames: [frame],
            onBindingRead: () => assert.fail('binding assertions must wait for the expected selections')}),
        /CAD binding readiness never reached exact rendered selections/);
    }
});

test('the CAD regression detects removing the binding wait before the unchanged assertions', async () => {
    const wait = section(cadMethod, '    // The drawer can render before',
        "    assert.deepEqual(await panel.getByRole('combobox', {name: 'Circuit motor'");
    const mutated = cadMethod.replace(wait, '');
    assert.notEqual(mutated, cadMethod);
    await assert.rejects(runCadSequence(mutated, {bindingFrames: [
        {motors: ['', ''], joints: ['', '']},
        {motors: ['left', 'right'], joints: ['drive-a', 'drive-b']}
    ]}), /Expected values to be strictly deep-equal/);
});

test('the CAD gate regression control detects omitting the post-upload Circuit activation', async () => {
    const start = cadMethod.indexOf("    await (await chooser).setFiles(");
    const old = "    await page.getByRole('tab', {name: /Circuit/}).click();\n";
    const mutated = cadMethod.slice(0, start) + cadMethod.slice(start).replace(old, '');
    assert.notEqual(mutated, cadMethod);
    await assert.rejects(runCadSequence(mutated), /before opening the replacement Circuit/);
});

test('the CAD gate regression control waits for the rendered post-upload Blocks selection', async () => {
    // gate-shapes-allow: this is the exact source needle removed by a negative control, not a browser appearance verdict.
    const wait = "    await page.getByRole('tab', {name: 'Blocks', exact: true, selected: true}).waitFor({state: 'visible'});\n";
    const mutated = cadMethod.replace(wait, '');
    assert.notEqual(mutated, cadMethod);
    await assert.rejects(runCadSequence(mutated), /before visible Blocks selection/);
});
