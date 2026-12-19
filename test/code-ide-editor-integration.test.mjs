// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';
import {basic6502Cpu} from '../overlay/scratch-gui/src/lib/basic-6502-profiles.js';
import {codeIdeOwnsRoute, codeIdeSessionFor} from '../overlay/scratch-gui/src/lib/code-ide-session.js';
import {codeIdeRouteSummary} from '../overlay/scratch-gui/src/lib/code-ide-routes.js';
import {ACK_SOURCE_LANGUAGES} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {runCodeActionFromFlag} from '../overlay/scratch-gui/src/components/tw-pseudocode/code-toolbar-options.js';

const gui = createRequire(process.env.BW_INTEGRATED_ROOT ?
    pathToFileURL(resolve(process.env.BW_INTEGRATED_ROOT, 'package.json')) :
    new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = gui('react');
const source = readPseudocodeImporterSource();
const extract = (start, end) => {
    const first = source.indexOf(start), last = source.indexOf(end, first);
    assert.ok(first >= 0 && last > first, `production method boundary: ${start.trim()}`);
    return source.slice(first, last);
};
// Execute the actual importer methods. The shell supplies only the unrelated
// app services and React state plumbing, not a second implementation of routing,
// session lifetime, source identity, keyboard handling or toolbar construction.
const methods = extract('    bindCodeIde () {', '    setMaximizedChrome (active) {') +
    extract('    runActiveCode = event => {', '    updateCompactChrome = ') +
    extract('    syncCodeRunRoute () {', '    componentDidUpdate (prevProps, prevState) {') +
    extract('    codeActionPreference (key) {', '    setCodeActionPreference (key, selected) {') +
    extract('    codeProfileEnvironment () {', '    renderMatrixPanel () {') +
    extract('    releaseCodeStopRuntime () {', '    bindCodeStopRuntime () {') +
    extract('    componentWillUnmount () {', '    // Current-locale string table');
const labels = extract('const LANG_LABEL = ', '\n');
const generated = gui('@babel/core').transformSync(`${labels}\nclass Editor {${methods}}`, {
    filename: 'code-ide-editor-fixture.jsx', babelrc: false, configFile: false,
    presets: [gui.resolve('@babel/preset-react')]
}).code;
const Toolbar = () => null, EditTools = () => null, IdeStyle = () => null;
const createEditorClass = new Function('React', 'codeIdeOwnsRoute', 'codeIdeSessionFor', 'codeIdeRouteSummary',
    'CodeIdeDebugControls', 'CodeIdeEditTools', 'CodeIdeStyle', 'pickLocale', 'ACK_SOURCE_LANGUAGES', 'runCodeActionFromFlag', 'recordDiagnostic',
    'showCircuitDebugger', 'remoteToolchainsAllowed', 'remoteMachineImagesAllowed', 'RISCV_CC_ENDPOINT',
    'window', 'navigator', 'CustomEvent', 'DEVICE_BY_ID', 'basic6502Cpu', `${generated}\nreturn Editor;`);

const deferred = () => {
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    return {promise, resolve};
};
const flush = async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); };

function fixture ({vm = {runtime: {bwCodeRunRoute: {}}}, state = {}, policy = {remote: false, images: false}} = {}) {
    const window = new EventTarget();
    const calls = [];
    class DetailEvent extends Event {constructor (name, options) {super(name); this.detail = options.detail;}}
    const Editor = createEditorClass(React, codeIdeOwnsRoute, codeIdeSessionFor, codeIdeRouteSummary,
        Toolbar, EditTools, IdeStyle, locale => /^de/i.test(locale || '') ? 'de' : 'en', ACK_SOURCE_LANGUAGES, runCodeActionFromFlag, () => {}, () => calls.push('open-debugger'),
        () => policy.remote, () => policy.images, 'https://compiler.example/compile', window, {}, DetailEvent, {}, basic6502Cpu);
    const editor = new Editor();
    editor.props = {vm, locale: 'en', isVisible: true};
    editor.state = {lang: 'basic', basicProfile: 'bbc', pythonRunProfile: null, buffers: {basic: 'PRINT 1'},
        asmMode: 'source', codeDocument: {}, ideSnapshot: null, ideAttachedGeneration: null,
        ideAttachedRoute: null, ideAttachedVm: null, ideInspection: null, ideInspectionIdentity: null,
        ideError: '', ideStepKind: null,
        ideEditorReady: false, ideCursor: null, ideHighlightedLine: null, ideHighlightIdentity: null, ...state};
    editor._unmounted = false;
    editor.setState = update => {
        const patch = typeof update === 'function' ? update(editor.state) : update;
        if (patch) editor.state = {...editor.state, ...patch};
    };
    editor.device = null;
    editor.trainer = null;
    editor.activeTrainer = () => editor.trainer;
    editor.codeDevice = () => editor.device;
    editor.setMaximizedChrome = () => {};
    editor.disposeCodeRun = () => calls.push('dispose-host');
    editor.disposeCrispBasic = async () => {};
    editor.stopCrispBasic = () => calls.push('stop-basic');
    editor.stopCodeRun = () => calls.push('stop-host');
    editor.stopPicoSim = () => calls.push('stop-pico');
    editor.cancelLibraryBuild = () => {};
    editor.cancelLibraryProgramRun = () => {};
    editor.bindCodeIde();
    return {editor, calls, policy, window, close: () => editor.componentWillUnmount()};
}

function machine (vm, options = {}) {
    const session = codeIdeSessionFor(vm), calls = [];
    let raw = {phase: 'paused', session: {}, capabilities: {steps: ['insn']}, ...options.state};
    const route = Object.hasOwn(options, 'route') ? options.route : vm.runtime.bwCodeRunRoute;
    const handle = session.register({target: options.target || 'z80', route,
        controls: {pause: true, continue: true, stop: true}, read: () => raw,
        execute: command => {
            calls.push(command);
            if (options.execute) return options.execute(command);
            raw = {...raw, phase: command === 'continue' ? 'running' : command === 'stop' ? 'idle' : 'paused'};
        }, ...(options.inspect ? {inspect: options.inspect} : {})});
    return {session, handle, calls, route, set: patch => {raw = {...raw, ...patch}; handle.publish(raw);}};
}

const key = (name, overrides = {}) => ({key: name, target: {closest: () => true}, prevents: 0,
    preventDefault () {this.defaultPrevented = true; this.prevents++;}, ...overrides});

test('the actual editor controls its captured route and requires explicit attachment to another machine', async () => {
    const f = fixture(), {editor} = f;
    try {
        editor.syncCodeRunRoute();
        const selectedRoute = editor.props.vm.runtime.bwCodeRunRoute;
        editor.syncCodeRunRoute();
        assert.equal(editor.props.vm.runtime.bwCodeRunRoute, selectedRoute, 'an unchanged selection retains route identity');
        const own = machine(editor.props.vm);
        assert.equal(editor.codeIdeConnected(), true);
        assert.equal(await editor.codeIdeCommand('step:insn'), true);
        assert.deepEqual(own.calls, ['step:insn']);
        const other = machine(editor.props.vm, {route: {}, target: 'other'});
        assert.equal(editor.codeIdeConnected(), false);
        assert.equal(await editor.codeIdeCommand('stop'), false);
        assert.deepEqual(other.calls, []);
        editor.attachCodeIde();
        assert.equal(editor.codeIdeConnected(), true);
        assert.equal(await editor.codeIdeCommand('step:insn'), true);
        assert.deepEqual(other.calls, ['step:insn']);
        editor.setState({lang: 'python'});
        editor.syncCodeRunRoute();
        assert.notEqual(editor.props.vm.runtime.bwCodeRunRoute, selectedRoute);
        assert.equal(editor.codeIdeConnected(), false, 'changing the selected Code route revokes manual attachment');
        assert.equal(await editor.codeIdeCommand('stop'), false);
        const replacement = machine(editor.props.vm, {route: {}});
        assert.equal(editor.codeIdeConnected(), false, 'the replacement does not inherit manual attachment');
        assert.equal(own.handle.publish({phase: 'error'}), false);
        assert.equal(editor.state.ideSnapshot.generation, replacement.handle.generation);
    } finally { f.close(); }
});

test('manual attachment and inspection cannot cross VM identity even when generations and missing routes coincide', () => {
    const first = {runtime: {}}, second = {runtime: {}};
    const f = fixture({vm: first}), {editor} = f;
    try {
        const a = machine(first, {route: {}, target: 'first'});
        editor.attachCodeIde();
        assert.equal(editor.codeIdeConnected(), true);
        editor.setState({ideInspection: {registers: {pc: 1}}});
        const b = machine(second, {route: {}, target: 'second'});
        assert.equal(a.handle.generation, b.handle.generation, 'exercise the coincident-generation case');
        editor.props = {...editor.props, vm: second};
        editor.bindCodeIde();
        assert.equal(editor.codeIdeConnected(), false, 'manual consent belongs to the old VM');
        assert.equal(editor.state.ideInspection, null);
        a.set({phase: 'running'});
        assert.equal(editor.state.ideSnapshot.target, 'second', 'old VM notifications are unsubscribed');
        editor.props = {...editor.props, vm: null};
        editor.bindCodeIde();
        assert.equal(editor.codeIdeConnected(), false);
        assert.equal(editor.state.ideInspection, null);
    } finally { f.close(); }
});

test('queued subscriber state updates cannot outlive their VM binding or the editor', () => {
    const first = {runtime: {bwCodeRunRoute: {}}}, second = {runtime: {bwCodeRunRoute: {}}};
    const f = fixture({vm: first}), {editor} = f;
    try {
        const a = machine(first, {target: 'first'}), b = machine(second, {target: 'second'});
        const applyState = editor.setState, queued = [];
        editor.setState = update => queued.push(update);
        a.set({phase: 'running'});
        assert.equal(queued.length, 1, 'a React state update is pending');
        const oldUpdate = queued.shift(), stateBeforeRebind = editor.state;
        editor.props = {...editor.props, vm: second};
        editor.bindCodeIde();
        applyState(oldUpdate);
        assert.equal(editor.state, stateBeforeRebind, 'the old binding returns no patch when React evaluates it later');
        queued.splice(0).forEach(applyState);
        assert.equal(editor.state.ideSnapshot.target, 'second');
        assert.equal(editor.state.ideSnapshot.phase, 'paused');
        a.set({phase: 'error', message: 'old owner'});
        assert.equal(queued.length, 0, 'unsubscription blocks new old-VM notifications');
        b.set({phase: 'running'});
        assert.equal(queued.length, 1);
        const stateBeforeUnmount = editor.state;
        f.close();
        queued.splice(0).forEach(applyState);
        assert.equal(editor.state, stateBeforeUnmount, 'an already queued callback cannot update an unmounted editor');
    } finally { if (!editor._unmounted) f.close(); }
});

test('host workers take priority over machine controls and Shift+F5 stops the host owner', async () => {
    const f = fixture(), {editor} = f;
    try {
        const m = machine(editor.props.vm);
        for (const host of [{crispBasicActive: true}, {codeSessionRunning: true, codeRunLabel: 'Python console'}, {picoSimRunning: true}]) {
            editor.setState({crispBasicActive: false, codeSessionRunning: false, picoSimRunning: false, ...host});
            editor._codeSession = host.codeSessionRunning ? {stop () {}} : null;
            editor._picoSimRequest = host.picoSimRunning ? {} : null;
            assert.equal(editor.codeIdeConnected(), false);
            editor.attachCodeIde();
            assert.equal(editor.state.ideAttachedGeneration, null);
            assert.equal(await editor.codeIdeCommand('stop'), false);
            const event = key('F5', {shiftKey: true});
            editor.onCodeIdeKeyDown(event);
            assert.equal(event.prevents, 1);
        }
        assert.deepEqual(m.calls, []);
        assert.deepEqual(f.calls, ['stop-basic', 'stop-host', 'stop-host']);
    } finally { f.close(); }
});

test('legacy host execution hides unrelated machine controls without advertising a nonexistent Stop owner', () => {
    const f = fixture({state: {lang: 'javascript', running: true, codeRunLabel: 'Classic JavaScript'}}), {editor} = f;
    try {
        const m = machine(editor.props.vm);
        editor._codeRunRequest = {};
        assert.equal(editor.codeIdeConnected(), false);
        const toolbar = editor.codeIdeDebugElement();
        assert.equal(toolbar.props.hostRunLabel, 'Classic JavaScript');
        assert.equal(toolbar.props.hostCanStop, false);
        const event = key('F5', {shiftKey: true});
        editor.onCodeIdeKeyDown(event);
        assert.equal(event.prevents, 0);
        assert.deepEqual(m.calls, []);
        assert.deepEqual(f.calls, []);
    } finally { f.close(); }
});

test('late command completion cannot overwrite a newly selected route status', async () => {
    const f = fixture(), {editor} = f, completion = deferred();
    try {
        machine(editor.props.vm, {execute: () => completion.promise});
        const running = editor.codeIdeCommand('step:insn');
        editor.props.vm.runtime.bwCodeRunRoute = {};
        editor.setState({ideError: 'The new route has its own status.'});
        completion.resolve({accepted: true});
        await running;
        assert.equal(editor.state.ideError, 'The new route has its own status.');
    } finally { f.close(); }
});

test('inspection uses paused values and drops late results after a host run starts', async () => {
    const f = fixture(), {editor} = f;
    try {
        let next = {registers: {pc: 256}, variables: [{name: 'counter', value: 7}]};
        const m = machine(editor.props.vm, {inspect: () => next});
        await editor.inspectCodeIde();
        assert.deepEqual(editor.state.ideInspection, next);
        editor.setState({codeSessionRunning: true, codeRunLabel: 'JavaScript console'});
        assert.equal(editor.codeIdeDebugElement().props.inspection, null, 'existing machine values stay hidden behind a host run');
        editor.setState({codeSessionRunning: false});
        m.set({phase: 'running'});
        assert.equal(editor.state.ideInspection, null);
        await editor.inspectCodeIde();
        assert.equal(editor.state.ideInspection, null);
        m.set({phase: 'paused'});
        const completion = deferred();
        next = completion.promise;
        const inspecting = editor.inspectCodeIde();
        editor.setState({codeSessionRunning: true, codeRunLabel: 'JavaScript console'});
        completion.resolve({registers: {pc: 257}});
        await inspecting;
        assert.equal(editor.state.ideInspection, null, 'a machine result must not appear over the new host owner');
    } finally { f.close(); }
});

test('paused inspection follows source revisions while cursor movement preserves visible values', async () => {
    const f = fixture(), {editor} = f;
    try {
        let next = {registers: {pc: 256}, variables: [{name: 'counter', value: 7}]};
        machine(editor.props.vm, {inspect: () => next});
        await editor.inspectCodeIde();
        assert.deepEqual(editor.codeIdeDebugElement().props.inspection, next);
        editor.onCodeIdeCursor({line: 1, column: 2, lines: 1, selectedChars: 0});
        assert.deepEqual(editor.codeIdeDebugElement().props.inspection, next, 'cursor movement does not revise the source');
        editor.setState({buffers: {basic: 'PRINT 2'}});
        assert.equal(editor.codeIdeDebugElement().props.inspection, null, 'old paused values must disappear after a source edit');
        editor.setState({buffers: {basic: 'PRINT 1'}});
        assert.equal(editor.codeIdeDebugElement().props.inspection, null, 'restoring old text must not revive its inspection');
        next = {registers: {pc: 257}, variables: [{name: 'counter', value: 8}]};
        await editor.inspectCodeIde();
        assert.deepEqual(editor.codeIdeDebugElement().props.inspection, next, 'an explicit new inspection binds to the current source revision');
    } finally { f.close(); }
});

test('pending inspection cannot publish after authored source is edited and reverted on the same route', async () => {
    const f = fixture(), {editor} = f, completion = deferred();
    try {
        const m = machine(editor.props.vm, {inspect: () => completion.promise});
        const route = editor.props.vm.runtime.bwCodeRunRoute;
        const inspecting = editor.inspectCodeIde();
        editor.setState({buffers: {basic: 'PRINT 2'}});
        editor.codeIdeDebugElement();
        editor.setState({buffers: {basic: 'PRINT 1'}});
        editor.codeIdeDebugElement();
        assert.equal(editor.props.vm.runtime.bwCodeRunRoute, route);
        assert.equal(m.session.read().canInspect, true, 'the paused execution owner itself has not changed');
        completion.resolve({registers: {pc: 256}});
        await inspecting;
        assert.equal(editor.state.ideInspection, null, 'a stale async result must not be stored for the revised source');
        assert.equal(editor.codeIdeDebugElement().props.inspection, null);
    } finally { completion.resolve(null); f.close(); }
});

test('all inline BASIC processors route F5, F10, F11 and Shift+F5 to their own debugger', () => {
    for (const basicProfile of ['bbc6502', 'bbcw65c02', 'bbcz80asm']) {
        const f = fixture({state: {basicProfile}});
        const {editor, calls} = f;
        try {
            editor.commandBasic6502 = command => calls.push(command);
            editor.stopBasic6502 = () => calls.push('stop');
            for (const event of [key('F5'), key('F10'), key('F11'), key('F5', {shiftKey: true})]) {
                editor.onCodeIdeKeyDown(event);
                assert.equal(event.prevents, 1);
            }
            assert.deepEqual(calls, ['continue', 'basic', 'step', 'stop']);
        } finally { f.close(); }
    }
});

test('keyboard commands respect editor focus, modifiers, capability and the committed Run route', async () => {
    const f = fixture(), {editor} = f;
    try {
        const m = machine(editor.props.vm, {state: {capabilities: {steps: ['insn']}}});
        for (const extra of [{defaultPrevented: true}, {repeat: true}, {ctrlKey: true}, {metaKey: true},
            {altKey: true}, {target: {closest: () => false}}]) {
            const event = key('F11', extra);
            editor.onCodeIdeKeyDown(event);
            assert.equal(event.prevents, 0);
        }
        editor.props.isVisible = false;
        editor.onCodeIdeKeyDown(key('F11'));
        assert.deepEqual(m.calls, []);
        editor.props.isVisible = true;
        const unsupported = key('F11', {shiftKey: true});
        editor.onCodeIdeKeyDown(unsupported);
        assert.equal(unsupported.prevents, 0);
        const instruction = key('F11');
        editor.onCodeIdeKeyDown(instruction);
        await flush();
        assert.equal(instruction.prevents, 1);
        assert.deepEqual(m.calls, ['step:insn']);
        const resume = key('F5');
        editor.onCodeIdeKeyDown(resume);
        await flush();
        assert.deepEqual(m.calls, ['step:insn', 'continue']);
        const unavailable = key('F11');
        editor.onCodeIdeKeyDown(unavailable);
        assert.equal(unavailable.prevents, 0);
        m.handle.release();
        let runs = 0;
        editor._committedCodeRun = {language: 'basic', device: null,
            choice: {id: 'real-run', disabled: false, action: () => runs++}};
        const run = key('F5');
        editor.onCodeIdeKeyDown(run);
        assert.equal(run.prevents, 1);
        assert.equal(runs, 1);
        editor._committedCodeRun = {...editor._committedCodeRun, language: 'python'};
        editor.onCodeIdeKeyDown(key('F5'));
        assert.equal(runs, 1, 'a stale language selection cannot invoke the committed action');
        editor._committedCodeRun = {...editor._committedCodeRun, language: 'basic',
            choice: {...editor._committedCodeRun.choice, explicit: true}};
        const explicit = key('F5');
        editor.onCodeIdeKeyDown(explicit);
        assert.equal(explicit.prevents, 0);
        assert.equal(runs, 1, 'physical/deployment actions still require their explicit control');
    } finally { f.close(); }
});

test('F5 cannot restart an active connected machine or bypass its pending command', async () => {
    const f = fixture(), {editor} = f, completion = deferred();
    try {
        let runs = 0;
        editor._committedCodeRun = {language: 'basic', device: null,
            choice: {id: 'real-run', disabled: false, action: () => runs++}};
        const m = machine(editor.props.vm, {execute: () => completion.promise});
        for (const phase of ['building', 'attaching', 'running', 'stepping', 'paused']) {
            m.set({phase, controls: {pause: true, continue: false, stop: true}});
            assert.equal(editor.codeIdeConnected(), true);
            const event = key('F5');
            editor.onCodeIdeKeyDown(event);
            assert.equal(event.prevents, 0, `${phase} has no available Continue command`);
            assert.equal(runs, 0, `${phase} must not fall through to a fresh Run action`);
        }
        m.set({phase: 'paused', controls: {pause: true, continue: true, stop: true}});
        const stepping = editor.codeIdeCommand('step:insn');
        assert.equal(m.session.read().pending, true);
        const pending = key('F5');
        editor.onCodeIdeKeyDown(pending);
        assert.equal(pending.prevents, 0);
        assert.equal(runs, 0, 'the command owner must finish before another Run can start');
        assert.deepEqual(m.calls, ['step:insn']);
        completion.resolve({accepted: true});
        assert.equal(await stepping, true);
    } finally { completion.resolve({accepted: false}); f.close(); }
});

test('source identity tracks revisions and cannot revive an old highlight after edit-and-revert', () => {
    const f = fixture(), {editor} = f;
    try {
        const initial = editor.ideEditorIdentity();
        editor.setHighlightedLine(1);
        assert.equal(editor.state.ideHighlightIdentity, initial);
        assert.equal(editor.ideEditorIdentity(), initial);
        editor.setState({ideCursor: {line: 1, column: 2}});
        assert.equal(editor.ideEditorIdentity(), initial, 'cursor movement is not a source revision');
        editor.setState({buffers: {basic: 'PRINT 2'}});
        const edited = editor.ideEditorIdentity();
        assert.notEqual(edited, initial);
        editor.setState({buffers: {basic: 'PRINT 1'}});
        assert.notEqual(editor.ideEditorIdentity(), initial);
        assert.notEqual(editor.ideEditorIdentity(), editor.state.ideHighlightIdentity);
        const beforeLanguage = editor.ideEditorIdentity();
        editor.setState({lang: 'python'});
        assert.notEqual(editor.ideEditorIdentity(), beforeLanguage);
        const beforeVm = editor.ideEditorIdentity();
        editor.props = {...editor.props, vm: {runtime: {}}};
        assert.notEqual(editor.ideEditorIdentity(), beforeVm);
    } finally { f.close(); }
});

test('the real Code IDE constructors receive current policy, language, machine and editor callbacks', () => {
    const f = fixture(), {editor} = f;
    // The top bar's edit tools. The Debugger opens from the right pane and the ⋯ menu, not from here.
    const editTools = (readOnly, commands) => {
        const children = React.Children.toArray(editor.renderCodeIdeEditTools(readOnly, commands).props.children);
        assert.equal(children.some(child => child.props?.['data-testid'] === 'bw-code-ide-debugger'), false);
        return {tools: children.find(child => child.type === EditTools)};
    };
    try {
        assert.equal(editor.codeIdeDebugElement().type, Toolbar);
        let summary = editor.codeIdeSummary();
        assert.equal(summary.language, 'basic');
        let {tools} = editTools(false);
        assert.equal(tools.props.commands, true);
        assert.equal(tools.props.editorReady, false);
        const commands = [];
        editor.captureCodeIdeEditor({runCommand: command => commands.push(command)});
        editor.onCodeIdeCursor({line: 3, column: 4, selectedChars: 0, lines: 7});
        ({tools} = editTools(true, false));
        assert.equal(tools.props.commands, false, 'a narrow bar keeps only the cursor');
        assert.equal(editor.codeIdeSummary(), summary, 'cursor changes reuse immutable route metadata');
        assert.equal(tools.props.editorReady, true);
        assert.equal(tools.props.readOnly, true);
        assert.equal(tools.props.cursor.line, 3);
        assert.equal(editor.codeIdeDebugElement().props.cursor.line, 3);
        tools.props.onEditorCommand('find');
        assert.deepEqual(commands, ['find']);
        editor.setState({lang: 'pascal'}); editor.device = 'z80';
        summary = editor.codeIdeSummary();
        assert.equal(summary.language, 'pascal');
        assert.equal(summary.device, 'z80');
        assert.deepEqual(summary, codeIdeRouteSummary('pascal', 'z80', {
            remoteToolchains: false, remoteImages: false, riscvHosted: false, usbAvailable: false}));
        editor.trainer = 'cardiac';
        assert.equal(editor.codeIdeSummary().language, 'cardiac');
        editor.trainer = null;
        f.policy.remote = true;
        assert.notEqual(editor.codeIdeSummary(), summary);
    } finally { f.close(); }
});

test('actual unmount cleanup unsubscribes and ignores late cursor/editor callbacks', () => {
    const f = fixture(), {editor} = f;
    const m = machine(editor.props.vm);
    f.close();
    const state = editor.state;
    m.set({phase: 'error', message: 'late'});
    editor.onCodeIdeCursor({line: 99, column: 1, lines: 100, selectedChars: 0});
    editor.captureCodeIdeEditor({});
    assert.equal(editor.state, state);
    assert.equal(editor._unsubscribeCodeIde, null);
});

test('the stepper follows the visible pane when Controller and Debugger switch without remounting', () => {
    const {editor} = fixture();
    const observers = [];
    const saved = globalThis.IntersectionObserver, savedDocument = globalThis.document;
    globalThis.IntersectionObserver = class {
        constructor (callback) { this.callback = callback; this.nodes = new Set(); observers.push(this); }
        observe (node) { this.nodes.add(node); }
        unobserve (node) { this.nodes.delete(node); }
        disconnect () { this.nodes.clear(); }
    };
    // The Debugger pane's slot also hosts the Electron debugger (data-bw-code-debugger-slot);
    // the stepper must still follow visibility, while that host stays in the Debugger slot.
    const element = attributes => ({
        isConnected: true, offsetParent: null, dataset: {}, parentNode: null, children: [],
        hasAttribute: name => attributes.includes(name),
        appendChild (child) { child.parentNode = this; this.children.push(child); return child; },
        remove () { this.parentNode = null; }
    });
    globalThis.document = {createElement: () => element([])};
    try {
        const slot = (visible, attributes = ['data-bw-code-debug-slot']) =>
            Object.assign(element(attributes), {offsetParent: visible ? {} : null});
        const debuggerSlot = slot(false, ['data-bw-code-debug-slot', 'data-bw-code-debugger-slot']);   // mounted first, while hidden
        const controllerSlot = slot(true);
        const announce = (node, mounted = true) => editor.onCodeDebugSlot({detail: {node, mounted}});
        announce(debuggerSlot);
        announce(controllerSlot);
        assert.equal(editor.state.ideDebugSlot, controllerSlot);
        const [observer] = observers;
        assert.deepEqual([...observer.nodes], [debuggerSlot, controllerSlot]);
        assert.equal(editor.codeDebuggerHost().parentNode, debuggerSlot);

        // Open debugger: the panes swap visibility and nothing remounts.
        controllerSlot.offsetParent = null;
        debuggerSlot.offsetParent = {};
        observer.callback([]);
        assert.equal(editor.state.ideDebugSlot, debuggerSlot);

        announce(controllerSlot, false);
        assert.deepEqual([...observer.nodes], [debuggerSlot]);
        assert.equal(editor.codeDebuggerHost().parentNode, debuggerSlot);
    } finally {
        globalThis.IntersectionObserver = saved;
        globalThis.document = savedDocument;
    }
});

test('the Code top bar steps its overflow tier by what actually overflows', async () => {
    const {codeEditorMethod} = await import('./helpers/code-document-editor.mjs');
    const observers = [];
    class FakeResizeObserver {
        constructor (callback) { this.callback = callback; this.nodes = []; observers.push(this); }
        observe (node) { this.nodes.push(node); }
        disconnect () { this.disconnected = true; }
    }
    const Host = new Function('ResizeObserver', `return class {
        ${codeEditorMethod(source, 'observeCodeBar = node => {')}
        ${codeEditorMethod(source, 'fitCodeBar () {')} }`)(FakeResizeObserver);
    // The scrolling part of the bar needs 900 px at tier 0, 780 at tier 1, 640 at tier 2;
    // the bar is 40 px wider than its scroller (the fixed trailing actions sit outside it).
    const needs = [900, 780, 640, 780];
    let width = 1400;
    const host = Object.assign(new Host(), {state: {codeBarTier: 0}, renders: 0,
        setState (patch) { this.renders++; Object.assign(this.state, patch); }});
    const row = {get scrollWidth () { return Math.max(needs[host.state.codeBarTier], width - 40); },
        get clientWidth () { return width - 40; }};
    const bar = {getBoundingClientRect: () => ({width}), querySelector: () => row};
    host.observeCodeBar(bar);
    // React calls an inline ref with null and then the same node on every render.
    host.observeCodeBar(null);
    host.observeCodeBar(bar);
    await Promise.resolve();
    assert.equal(observers.length, 1, 'the same root is observed once across re-renders');
    assert.equal(observers[0].disconnected, undefined, 'a re-render does not drop the observer');
    // Each render re-measures (componentDidUpdate does it in the next frame).
    const settle = next => {
        width = next;
        for (let i = 0; i < 4; i++) observers[0].callback([]);
    };
    for (const [next, tier] of [[1400, 0], [940, 0], [938, 1], [820, 1], [818, 2], [400, 2],
        [132, 2], [120, 3], [131, 3], [132, 2], [820, 1], [940, 0]]) {
        settle(next);
        assert.equal(host.state.codeBarTier, tier, `${next}px`);
    }
    const renders = host.renders;
    settle(1300);
    width = 0;
    observers[0].callback([]);
    assert.equal(host.renders, renders, 'a bar that fits, or a hidden (0 px) bar, does not re-render');
    host.observeCodeBar(null);
    await Promise.resolve();
    assert.equal(observers[0].disconnected, true, 'unmounting the bar stops observing it');
});
