// SPDX-License-Identifier: BSD-3-Clause
// Execute the importer's production methods with the real document, progress,
// grading and owned-session contracts. Only browser storage/locks, the dynamic
// pack fetch, native confirmation and worker transport are fixture boundaries.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import JSZip from 'jszip';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {scopeAfter} from './helpers/js-scope.mjs';
import {createCodeDocument, serializeCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {createCodeExecutionSession} from '../overlay/scratch-gui/src/lib/code-execution-session.js';
import * as assessment from '../overlay/scratch-gui/src/lib/academy-assessment.mjs';
import * as progress from '../overlay/scratch-gui/src/lib/academy-progress.mjs';
import * as recovery from '../overlay/scratch-gui/src/lib/academy-recovery.mjs';
import {academyDisplaySource, exportAcademySource} from '../overlay/scratch-gui/src/lib/academy-export.mjs';
import {academyLocale, academyUI} from '../overlay/scratch-gui/src/lib/academy-ui-text.mjs';
import loadProjectFile from '../overlay/scratch-gui/src/lib/bw-project-load.js';
import * as projectBundle from '../overlay/scratch-gui/src/lib/bw-project-bundle.js';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const source = readPseudocodeImporterSource();
const pack = JSON.parse(readFileSync(new URL('../overlay/scratch-gui/src/lib/academy/pack.json', import.meta.url)));
const signatures = [
    'onAcademyBeforeUnload (event) {',
    'retainAcademyWorkspace () {', 'restoreAcademyWorkspace () {',
    'academyContext (state = this.state) {', 'academyOwnsDocument (state = this.state) {',
    'async openAcademyRequest (request) {',
    'selectAcademyActivity (lessonId, activityId, {reset = false} = {}) {',
    'captureAcademyDraft (state = this.state) {', 'updateAcademyOwnership (prevProps, prevState) {',
    'persistAcademyProgress () {', 'academyCurrentAttempt (requestId = this._academyCheckRequestId) {',
    'async checkAcademyActivity () {', 'finishAcademyCheck (attempt, execution) {',
    'chooseAcademyPrediction (choiceId) {', 'checkAcademyPrediction () {',
    'revealAcademyAssistance (hintId, solution = false) {', 'async resetAcademyActivity () {', 'closeAcademy () {',
    'async exportAcademyCode (copy = false) {', 'async exportAcademyRecovery () {',
    'academyRecoveryIsCurrent (request) {', 'async previewAcademyRecovery (file) {',
    'cancelAcademyRecovery () {', 'applyAcademyRecovery () {',
    'activeCode () {', 'setActiveCode (text, onChange) {', 'writeAutosave () {', 'async saveCodeFile () {',
    'async run () {', 'stopCodeRun () {', 'disposeCodeRun ({retainBbcScreen = false, consoleAdmission} = {}) {', 'closeBbcZ80Screen () {'
];
const methods = signatures.map(signature => codeEditorMethod(source, signature)).join('\n');
const turn = () => new Promise(resolve => setImmediate(resolve));
const deferred = () => {
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    return {promise, resolve};
};

const projectVM = ({withStage = true} = {}) => ({runtime: {
    targets: withStage ? [{id: 'stage', isStage: true, isOriginal: true, onStopAll () {}}] : [],
    getTargetForStage () { return this.targets.find(target => target.isStage && target.isOriginal !== false); }
}});
const runtimeSource = readFileSync(new URL('../packages/scratch-vm/src/engine/runtime.js', import.meta.url), 'utf8');
// Execute the supplier's unchanged Stop, including its target-array rebuild.
// Only thread/event transport is supplied by the fixture, not project identity.
const actualStopAll = new Function('Runtime', `return class {${codeEditorMethod(runtimeSource, 'stopAll () {')}}`)(
    {PROJECT_STOP_ALL: 'PROJECT_STOP_ALL'}).prototype.stopAll;
const stopVM = vm => {
    Object.assign(vm.runtime, {emit () {}, sequencer: {activeThread: null}, threads: [], resetRunId () {}});
    actualStopAll.call(vm.runtime);
};
const replaceStage = vm => {
    // Deliberately retain the array and serialized Stage ID. Neither is an
    // authority for a newly deserialized project's object ownership.
    const previous = vm.runtime.getTargetForStage();
    vm.runtime.targets[vm.runtime.targets.indexOf(previous)] = {...previous};
};

function fixture (context, {storage = new Map(), original = 'print("my project")\n', confirm = async () => true,
    locks = {request: async (_key, callback) => callback()}, vm = projectVM(),
    handoffs = new WeakMap()} = {}) {
    const sessions = [];
    const downloads = [];
    let editor;
    const localStorage = {
        get length () { return storage.size; },
        key: index => [...storage.keys()][index] ?? null,
        getItem: key => storage.get(key) ?? null,
        removeItem: key => storage.delete(key),
        setItem: (key, value) => {
            if (editor.storageFailure) throw new Error('storage denied');
            storage.set(key, value);
        }
    };
    const startSession = options => {
        const entry = {options, worker: null};
        const session = createCodeExecutionSession({...options,
            createWorker () {
                const worker = {sent: [], terminated: false,
                    postMessage (message) { this.sent.push(message); },
                    terminate () { this.terminated = true; },
                    emit (type, text) { this.onmessage?.({data: {runId: session.id, type, text}}); }};
                entry.worker = worker;
                return {worker};
            }
        });
        entry.session = session;
        sessions.push(entry);
        return session;
    };
    const Editor = codeDocumentEditorClass(source, methods, {
        ...assessment, ...progress, ...recovery, academyLocale, academyUI, academyDisplaySource, exportAcademySource,
        academyWorkspaceHandoffs: handoffs,
        saveAcademyProgress: (store, record, options = {}) => progress.saveAcademyProgress(store, record, {...options, locks}),
        localStorage, BW_AUTOSAVE_KEY: 'bw-code-autosave', confirmAsync: confirm,
        createCodeExecutionSession: startSession,
        createPythonWorkerSource: () => '/* separately browser-qualified Skulpt transport */',
        JAVASCRIPT_WORKER_SOURCE: '/* JavaScript transport */',
        downloadBlob: async (filename, blob) => downloads.push({filename, text: await blob.text()}),
        navigator: {clipboard: {writeText: async text => downloads.push({filename: 'clipboard', text})}}
    });
    editor = new Editor();
    Object.assign(editor, {
        _academyRequestSerial: 0, _unmounted: false, props: {vm, locale: 'en',
            onAcademyRequestHandled: id => { editor.handled = id; }},
        state: {...editor.codeDocumentState(createCodeDocument({lang: 'python', code: original, target: null})),
            academy: null, running: false, libraryTarget: null, libraryProgram: null, basicWarnings: [],
            asmMode: 'source', authoredSources: {asm: 'KEEP ASM'}, status: '', output: null},
        loadAcademyPack: async () => pack,
        skulptSource: async () => ({core: 'Skulpt', stdlib: 'stdlib'}),
        invalidateArcadeReport () {},
        L: {stLoadingPy: 'Loading', codeConsolePython: 'Python', codeNoOutput: 'No output',
            codeTimeout: 'Timed out', codeStopped: 'Stopped', codeOutputLimit: 'Output limit'},
        setState (update, callback) {
            const previous = this.state;
            const patch = typeof update === 'function' ? update(this.state) : update;
            if (patch) {
                this.state = {...this.state, ...patch};
                this.updateAcademyOwnership(this.props, previous);
            }
            callback?.();
        }
    });
    editor.state.buffers.asm = 'KEEP ASM';
    context.after(async () => {
        editor._unmounted = true;
        if (editor._academyDraftTimer) clearTimeout(editor._academyDraftTimer);
        editor.disposeCodeRun();
        for (const entry of sessions) entry.session.dispose();
        await editor._academySaveTask;
    });
    const open = async (lesson = pack.lessons[0], resume = false) => {
        await editor.openAcademyRequest({lessonId: lesson.id, requestId: 1, resume});
        await editor._academySaveTask;
    };
    const selectCode = (index = 0, activity = 'modify') => {
        const lesson = pack.lessons[index];
        editor.selectAcademyActivity(lesson.id, `${lesson.id}.${activity}`);
        return lesson.activities.find(item => item.id === `${lesson.id}.${activity}`);
    };
    const complete = async (pending, output) => {
        await turn();
        const entry = sessions.at(-1);
        assert.ok(entry.worker, 'the real owned session dispatched its worker');
        entry.worker.emit('out', output);
        entry.worker.emit('done');
        await pending;
        await editor._academySaveTask;
        return entry;
    };
    return {editor, storage, localStorage, sessions, downloads, open, selectCode, complete};
}

test('ID-only admission preserves and restores the prior authored document and independent drafts', async context => {
    const f = fixture(context);
    const prior = f.editor.codeDocumentSnapshot();
    await f.editor.openAcademyRequest({lessonId: 'untrusted.unknown', code: 'print("injected")', requestId: 99});
    assert.equal(f.editor.state.academy, null);
    assert.equal(f.editor.activeCode(), prior.code);
    await f.open();
    assert.equal(f.editor.academyOwnsDocument(), true);
    assert.equal(f.editor.state.codeDocument.lang, 'python');
    assert.equal(f.editor.state.codeDocument.runtime, 'skulpt');
    assert.equal(f.editor.activeCode(), academyDisplaySource(pack, pack.codeAssets.find(item => item.id === pack.lessons[0].activities[0].exampleRef)));
    assert.equal(JSON.parse(f.storage.get('bw-code-autosave')).code, prior.code);
    f.editor.closeAcademy();
    await f.editor._academySaveTask;
    assert.equal(f.editor.activeCode(), prior.code);
    assert.equal(f.editor.state.buffers.asm, 'KEEP ASM');
    assert.equal(f.editor.state.academy, null);
});

test('ordinary VM Stop preserves active Academy and both pending admission boundaries', async context => {
    for (const boundary of ['active', 'pack loading', 'confirmation']) {
        const gate = deferred();
        const f = fixture(context, {confirm: boundary === 'confirmation' ? () => gate.promise : async () => true});
        if (boundary === 'pack loading') f.editor.loadAcademyPack = () => gate.promise;
        const opening = f.open();
        if (boundary === 'active') await opening;
        else await turn();
        const vm = f.editor.props.vm;
        const previousTargets = vm.runtime.targets;
        const originalStage = vm.runtime.getTargetForStage();
        stopVM(vm);
        assert.notEqual(vm.runtime.targets, previousTargets, `${boundary}: real Stop rebuilds the array`);
        assert.equal(vm.runtime.getTargetForStage(), originalStage, `${boundary}: the project Stage is unchanged`);
        if (boundary !== 'active') {
            gate.resolve(boundary === 'pack loading' ? pack : true);
            await opening;
        }
        assert.equal(f.editor.academyOwnsDocument(), true, `${boundary}: ordinary Stop is not a project replacement`);
        f.editor.closeAcademy();
        assert.equal(f.editor.activeCode(), 'print("my project")\n');
    }
});

test('admission without an original Stage refuses ownership and cleans up its pending request', async context => {
    const vm = projectVM({withStage: false});
    const f = fixture(context, {vm});
    await f.open();
    assert.equal(f.editor.state.academy, null);
    assert.equal(f.editor._academyOpening, null);
    assert.equal(f.editor.handled, 1);
    assert.equal(f.storage.get('bw-code-autosave'), undefined);
    assert.equal(f.editor.activeCode(), 'print("my project")\n');
    vm.runtime.targets.push({id: 'stage', isStage: true, isOriginal: true, onStopAll () {}});
    await f.open();
    assert.equal(f.editor.academyOwnsDocument(), true, 'a later explicit entry can bind the now-available Stage');
});

test('a cancelled replacement or changed document while confirmation waits cannot overwrite Code', async context => {
    const gate = deferred();
    const f = fixture(context, {confirm: () => gate.promise});
    const opening = f.open();
    await turn();
    f.editor.setActiveCode('print("newer")\n');
    gate.resolve(true);
    await opening;
    assert.equal(f.editor.activeCode(), 'print("newer")\n');
    assert.equal(f.editor.state.academy, null);
    const cancelled = fixture(context, {confirm: async () => false});
    await cancelled.open();
    assert.equal(cancelled.editor.state.academy, null);
});

for (const boundary of ['pack loading', 'confirmation']) {
    test(`a same-VM project replacement during ${boundary} cannot complete an old Academy opening`, async context => {
        const gate = deferred();
        const f = fixture(context, {confirm: boundary === 'confirmation' ? () => gate.promise : async () => true});
        if (boundary === 'pack loading') f.editor.loadAcademyPack = () => gate.promise;
        const opening = f.open();
        await turn();
        replaceStage(f.editor.props.vm);
        gate.resolve(boundary === 'pack loading' ? pack : true);
        await opening;
        assert.equal(f.editor.state.academy, null);
        assert.equal(f.editor.activeCode(), 'print("my project")\n');
        assert.equal(f.storage.get('bw-code-autosave'), undefined, 'the pending request must not flush a retired source');
    });
}

test('an unsaved prior document cannot be hidden by Academy after its flush fails', async context => {
    const f = fixture(context);
    f.editor.storageFailure = true;
    await f.open();
    assert.equal(f.editor.state.academy, null);
    assert.equal(f.editor.activeCode(), 'print("my project")\n');
    assert.match(f.editor.state.status, /could not be saved/);
});

test('prediction uses readonly source, gates Run, persists valid assistance and clears feedback on another choice', async context => {
    const f = fixture(context);
    await f.open();
    const before = f.editor.activeCode();
    f.editor.setActiveCode('not permitted');
    assert.equal(f.editor.activeCode(), before);
    await f.editor.run();
    assert.equal(f.sessions.length, 0);
    const activity = f.editor.academyContext().activity;
    f.editor.chooseAcademyPrediction(activity.correctChoiceId);
    f.editor.checkAcademyPrediction();
    await f.editor._academySaveTask;
    assert.equal(f.editor.state.academy.result.status, 'pass');
    assert.equal(f.editor.state.academy.result.assistance.workedExampleRevealed, false);
    assert.equal(f.editor._academyWritable, true);
    assert.deepEqual(f.editor._academyRecord.assistance[activity.id].hintIds, []);
    f.editor.chooseAcademyPrediction(activity.choices.find(choice => choice.id !== activity.correctChoiceId).id);
    assert.equal(f.editor.state.academy.result, null);
    const previousProps = f.editor.props;
    f.editor.props = {...previousProps, locale: 'de'};
    f.editor.updateAcademyOwnership(previousProps, f.editor.state);
    f.editor.chooseAcademyPrediction(activity.correctChoiceId);
    f.editor.checkAcademyPrediction();
    assert.equal(f.editor.state.academy.result.assistance.workedExampleRevealed, true);
    assert.equal(f.editor.state.academy.result.locale, 'de');
    await f.editor._academySaveTask;
    const saved = progress.loadAcademyProgress({getItem: key => f.storage.get(key) ?? null}, pack);
    assert.equal(saved.error, null);
    assert.equal(saved.record.attempts[activity.id].length, 2);
});

test('skipping to a worked example still creates saveable prediction assistance', async context => {
    const f = fixture(context);
    await f.open();
    const lesson = pack.lessons[0];
    f.editor.selectAcademyActivity(lesson.id, `${lesson.id}.example`);
    await f.editor._academySaveTask;
    assert.equal(f.editor._academyWritable, true);
    assert.equal(f.editor._academyRecord.assistance[`${lesson.id}.predict`].workedExampleRevealed, true);
});

test('Run and Check share the owned session but only Check records exact-source output evidence', async context => {
    const f = fixture(context);
    await f.open();
    const activity = f.selectCode();
    f.editor.setActiveCode('print("Ada")\nprint("Lina")\n');
    await f.complete(f.editor.run(), activity.assessment.expected);
    assert.equal(f.editor._academyRecord.attempts[activity.id], undefined);
    const clicked = f.editor.codeDocumentSnapshot();
    const entry = await f.complete(f.editor.checkAcademyActivity(), activity.assessment.expected);
    const result = f.editor.state.academy.result;
    assert.equal(result.status, 'pass');
    assert.equal(result.attempt.source, clicked.code);
    assert.equal(result.attempt.sourceRevision, clicked.revision);
    assert.equal(entry.worker.sent[0].code, clicked.code);
    f.editor.setActiveCode('print("wrong")\n');
    assert.equal(f.editor.state.academy.result.status, 'stale');
    await f.complete(f.editor.checkAcademyActivity(), 'wrong\n');
    assert.equal(f.editor.state.academy.result.status, 'fail');
});

test('edit then revert during a check cannot revive the old source revision', async context => {
    const f = fixture(context);
    await f.open();
    const activity = f.selectCode();
    const original = f.editor.activeCode();
    const revision = f.editor.state.codeDocument.revision;
    const pending = f.editor.checkAcademyActivity();
    f.editor.setActiveCode(original + '# edit\n');
    f.editor.setActiveCode(original);
    await f.complete(pending, activity.assessment.expected);
    assert.equal(f.editor.state.codeDocument.revision, revision + 2);
    assert.equal(f.editor.state.academy.result.status, 'stale');
});

test('Stop, output limit and activity replacement cannot produce a successful check', async context => {
    const f = fixture(context);
    await f.open();
    const activity = f.selectCode();
    const pending = f.editor.checkAcademyActivity();
    await turn();
    f.editor.stopCodeRun();
    await pending;
    assert.equal(f.editor.state.academy.result.status, 'cancelled');
    const limited = f.editor.checkAcademyActivity();
    await turn();
    f.sessions.at(-1).worker.emit('out', 'x'.repeat(65537));
    await limited;
    assert.equal(f.editor.state.academy.result.status, 'output-limit');
    const stale = f.editor.checkAcademyActivity();
    f.selectCode(1);
    await stale;
    assert.equal(f.editor.state.academy.result, null);
    assert.equal(f.editor._academyRecord.attempts[activity.id].at(-1).status, 'stale');
});

for (const finish of ['late output', 'close before output']) {
    test(`a same-VM project replacement retires an in-flight assessment on ${finish}`, async context => {
        const f = fixture(context);
        await f.open();
        const activity = f.selectCode();
        const draft = 'print("retained assessment draft")\n';
        f.editor.setActiveCode(draft);
        const pending = f.editor.checkAcademyActivity();
        await turn();
        const worker = f.sessions.at(-1).worker;
        replaceStage(f.editor.props.vm);
        assert.equal(f.editor.selectAcademyActivity(pack.lessons[1].id, pack.lessons[1].activities[0].id), false);
        assert.equal(f.editor.activeCode(), draft);
        if (finish === 'close before output') f.editor.closeAcademy();
        else {
            worker.emit('out', activity.assessment.expected);
            worker.emit('done');
        }
        await pending;
        await f.editor._academySaveTask;
        if (finish === 'close before output') assert.equal(f.editor.state.academy, null);
        else {
            assert.equal(f.editor.state.academy.detached, true);
            assert.equal(f.editor.state.academy.result, null);
        }
        assert.equal(f.editor._academyRecord.attempts[activity.id].at(-1).status, 'stale');
        assert.equal(f.editor.writeAutosave(), false);
        assert.equal(JSON.parse(f.storage.get('bw-code-autosave')).code, 'print("my project")\n');
        await f.editor.exportAcademyRecovery();
        assert.equal(JSON.parse(f.downloads.at(-1).text).drafts[activity.id].source, draft);
    });
}

test('new documents and replacement VMs detach Academy without restoring over the new owner', async context => {
    const f = fixture(context);
    await f.open();
    f.selectCode();
    f.editor.setActiveCode('print("academy draft")\n');
    f.editor.setState(f.editor.authoredCodeState('python', 'print("external")\n', null));
    assert.equal(f.editor.state.academy.detached, true);
    f.editor.closeAcademy();
    assert.equal(f.editor.activeCode(), 'print("external")\n');
    await f.open();
    const previousProps = f.editor.props;
    f.editor.props = {...previousProps, vm: {replacement: true}};
    f.editor.updateAcademyOwnership(previousProps, f.editor.state);
    assert.equal(f.editor.state.academy.detached, true);
    const sourceAtReplacement = f.editor.activeCode();
    f.editor.closeAcademy();
    assert.equal(f.editor.activeCode(), sourceAtReplacement);
});

test('an actual accepted-VM commit failure cannot restore retired Code or save an Academy draft as project Code', async context => {
    const f = fixture(context);
    const previousGlobals = Object.fromEntries(['localStorage', 'window'].map(key =>
        [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
    globalThis.localStorage = f.localStorage;
    globalThis.window = new EventTarget();
    let announcements = 0;
    window.addEventListener('bw-project-bundle-loaded', () => { announcements++; });
    const setItem = f.localStorage.setItem;
    context.after(() => {
        f.localStorage.setItem = setItem;
        // Reset the real module's failure latch without replacing its policy.
        projectBundle.commitBrickwrightInspection({outcome: 'loaded', acceptedState: {}}, f.localStorage);
        for (const [key, descriptor] of Object.entries(previousGlobals)) {
            if (descriptor) Object.defineProperty(globalThis, key, descriptor);
            else delete globalThis[key];
        }
    });
    await f.open();
    const activity = f.selectCode();
    await f.editor._academySaveTask;
    const draft = 'print("latest Academy work before project failure")\n';
    f.editor.setActiveCode(draft);
    const accepted = serializeCodeDocument(createCodeDocument({lang: 'python', code: 'print("accepted project")\n'}));
    const zip = new JSZip();
    zip.file('project.json', JSON.stringify({targets: [{isStage: true, costumes: []}]}));
    zip.file('brickwright/state.json', JSON.stringify({format: 'brickwright-state', version: 2,
        state: {code: JSON.parse(accepted)}}));
    let failNextCodeWrite = false;
    f.localStorage.setItem = (key, value) => {
        if (key === 'bw-code-autosave' && failNextCodeWrite) {
            failNextCodeWrite = false;
            throw new Error('storage failed during final accepted-project commit');
        }
        setItem(key, value);
    };
    const vm = f.editor.props.vm;
    const retiredTargets = vm.runtime.targets;
    const retiredStage = vm.runtime.getTargetForStage();
    vm.runtime.getTargetForStage = () => vm.runtime.targets[0];
    vm.loadProject = async () => {
        vm.runtime.targets = [{...retiredStage, sprite: {costumes: []}}];
        failNextCodeWrite = true;
    };
    await assert.rejects(loadProjectFile(vm, await zip.generateAsync({type: 'arraybuffer'}), 'accepted.sb3'),
        error => error.code === 'BRICKWRIGHT_STATE_COMMIT_FAILED' && error.vmAccepted === true &&
            error.storageRolledBack === true);
    assert.notEqual(vm.runtime.targets, retiredTargets, 'the VM really accepted a replacement project');
    assert.notEqual(vm.runtime.getTargetForStage(), retiredStage);
    assert.equal(vm.runtime.getTargetForStage().id, retiredStage.id, 'a reused Stage ID is not the same project owner');
    assert.equal(announcements, 0, 'a failed final commit publishes no successful bundle event');
    assert.equal(f.storage.get('bw-code-autosave'), accepted);
    assert.equal(f.editor.academyOwnsDocument(), false, 'the old Academy owner must be retired without a success event');
    f.editor.closeAcademy();
    await f.editor._academySaveTask;
    assert.notEqual(f.editor.activeCode(), 'print("my project")\n', 'closing cannot restore the retired prior project');
    assert.equal(f.editor.writeAutosave(), false, 'a retired Academy source is not ordinary project Code');
    assert.equal(f.storage.get('bw-code-autosave'), accepted);
    await f.editor.exportAcademyRecovery();
    assert.equal(JSON.parse(f.downloads.at(-1).text).drafts[activity.id].source, draft);
    await assert.rejects(projectBundle.attachBrickwrightState(new Blob()), error =>
        error.code === 'BRICKWRIGHT_STATE_COMMIT_FAILED', 'the existing failed-commit save refusal remains intact');
});

test('drafts, latest lesson selection and assistance survive actual storage save and a fresh editor', async context => {
    const storage = new Map();
    const f = fixture(context, {storage});
    await f.open();
    const activity = f.selectCode(2, 'independent');
    f.editor.setActiveCode('score = 7\nprint(score)\n');
    f.editor.revealAcademyAssistance(activity.hints[0].id);
    await f.editor.persistAcademyProgress();
    f.editor.closeAcademy();
    await f.editor._academySaveTask;
    const reopened = fixture(context, {storage});
    await reopened.open(pack.lessons[0], true);
    assert.equal(reopened.editor.state.academy.activityId, activity.id);
    assert.equal(reopened.editor.activeCode(), 'score = 7\nprint(score)\n');
    assert.deepEqual(reopened.editor._academyRecord.assistance[activity.id].hintIds, [activity.hints[0].id]);
    assert.equal(reopened.editor.state.academy.result, null, 'old evidence is not a new successful check');
});

test('queued local saves retain edits made while the earlier snapshot is saving', async context => {
    const gate = deferred();
    let block = false;
    const locks = {request: async (_key, callback) => { if (block) await gate.promise; return callback(); }};
    const f = fixture(context, {locks});
    await f.open();
    const activity = f.selectCode();
    await f.editor._academySaveTask;
    block = true;
    f.editor.setActiveCode('print("first")\n');
    const pending = f.editor.persistAcademyProgress();
    f.editor.setActiveCode('print("newer")\n');
    gate.resolve();
    await pending;
    const saved = JSON.parse(f.storage.get(progress.ACADEMY_PROGRESS_PREFIX + pack.id));
    assert.equal(saved.drafts[activity.id].source, 'print("newer")\n');
    assert.equal(f.editor.state.academy.saveStatus, 'saved');
});

test('a blocked save preserves source and exports recovery with independently retained notices', async context => {
    const f = fixture(context);
    await f.open();
    const activity = f.selectCode();
    await f.editor._academySaveTask;
    f.editor.storageFailure = true;
    f.editor.setActiveCode('print("not lost")\n');
    await f.editor.persistAcademyProgress();
    assert.equal(f.editor.state.academy.saveError, 'storage-full-or-denied');
    assert.equal(f.editor.state.academy.saveStatus, 'unsaved');
    assert.equal(f.editor.activeCode(), 'print("not lost")\n');
    await f.editor.exportAcademyCode();
    assert.ok(f.downloads.at(-1).text.startsWith('print("not lost")\n'));
    assert.match(f.downloads.at(-1).text, /BSD-3-Clause|Redistribution and use/);
    await f.editor.saveCodeFile();
    assert.match(f.downloads.at(-1).text, /Brickwright Academy source export/,
        'the ordinary Code File/Save route retains the same independent notices');
    await f.editor.exportAcademyRecovery();
    const recovery = JSON.parse(f.downloads.at(-1).text);
    assert.equal(recovery.drafts[activity.id].source, 'print("not lost")\n');
    assert.ok(recovery.provenance.licenseTexts);
});

test('an oversized live draft remains recoverable, never falsely saved, and survives activity navigation in memory', async context => {
    const f = fixture(context);
    await f.open();
    const activity = f.selectCode();
    await f.editor._academySaveTask;
    const oversized = '# recovery\n' + 'x'.repeat(70000);
    f.editor.setActiveCode(oversized);
    await f.editor.persistAcademyProgress();
    assert.equal(f.editor.state.academy.saveStatus, 'unsaved');
    await f.editor.exportAcademyCode();
    assert.ok(f.downloads.at(-1).text.startsWith(oversized));
    f.selectCode(1);
    await f.editor._academySaveTask;
    assert.equal(f.editor.state.academy.saveStatus, 'unsaved', 'another activity still has a memory-only draft');
    f.selectCode();
    assert.equal(f.editor.activeCode(), oversized);
    await f.editor.exportAcademyRecovery();
    assert.equal(JSON.parse(f.downloads.at(-1).text).drafts[activity.id].source, oversized);
});

test('reset is scoped to the selected activity and requires awaited confirmation', async context => {
    const f = fixture(context);
    await f.open();
    const first = f.selectCode();
    f.editor.setActiveCode('print("keep")\n');
    const second = f.selectCode(1);
    f.editor.setActiveCode('print("reset")\n');
    f.editor.revealAcademyAssistance(null, true);
    await f.editor.resetAcademyActivity();
    assert.equal(f.editor._academyRecord.drafts[first.id].source, 'print("keep")\n');
    assert.equal(f.editor._academyRecord.assistance[second.id], undefined);
    assert.equal(f.editor.activeCode(), academyDisplaySource(pack, pack.codeAssets.find(asset => asset.id === second.starterRef)));
});

test('unload warns for actual unsaved work and stops warning after an acknowledged save', async context => {
    const f = fixture(context);
    const event = () => ({prevented: false, preventDefault () { this.prevented = true; }});
    const untouched = event();
    f.editor.onAcademyBeforeUnload(untouched);
    assert.equal(untouched.prevented, false);
    await f.open();
    f.selectCode();
    await f.editor._academySaveTask;
    f.editor.setActiveCode('print("pending save")\n');
    const dirty = event();
    f.editor.onAcademyBeforeUnload(dirty);
    assert.equal(dirty.prevented, true);
    assert.equal(dirty.returnValue, '');
    await f.editor.persistAcademyProgress();
    const saved = event();
    f.editor.onAcademyBeforeUnload(saved);
    assert.equal(saved.prevented, false);
    f.editor.storageFailure = true;
    f.editor.setActiveCode('print("recovery needed")\n');
    await f.editor.persistAcademyProgress();
    f.editor.closeAcademy();
    const closedWithRecovery = event();
    f.editor.onAcademyBeforeUnload(closedWithRecovery);
    assert.equal(closedWithRecovery.prevented, true, 'closing the panel does not pretend a failed save succeeded');
});

test('a locale remount survives ordinary Stop before and after retention while awaiting the latest draft save', async context => {
    const storage = new Map();
    const handoffs = new WeakMap();
    const vm = projectVM();
    const gate = deferred();
    let block = false;
    const locks = {request: async (_key, callback) => { if (block) await gate.promise; return callback(); }};
    const old = fixture(context, {storage, vm, handoffs, locks});
    await old.open();
    const activity = old.selectCode(2, 'independent');
    await old.editor._academySaveTask;
    old.editor.revealAcademyAssistance(activity.hints[0].id);
    await old.editor._academySaveTask;
    old.editor.state.academy.result = {status: 'pass'};
    block = true;
    old.editor.setActiveCode('print("latest before language change")\n');
    old.editor.persistAcademyProgress();
    old.editor.setActiveCode('print("newest pending draft")\n');
    old.editor._unmounted = true;
    const originalStage = vm.runtime.getTargetForStage();
    const entryTargets = vm.runtime.targets;
    stopVM(vm);
    assert.notEqual(vm.runtime.targets, entryTargets);
    assert.equal(vm.runtime.getTargetForStage(), originalStage);
    old.editor.retainAcademyWorkspace();
    const retainedTargets = vm.runtime.targets;
    stopVM(vm);
    assert.notEqual(vm.runtime.targets, retainedTargets);
    assert.equal(vm.runtime.getTargetForStage(), originalStage);
    old.editor.disposeCodeRun();
    const replacement = fixture(context, {storage, vm, handoffs, locks});
    replacement.editor.props.locale = 'de';
    const restore = replacement.editor.restoreAcademyWorkspace();
    await turn();
    assert.equal(replacement.editor.state.academy, null, 'new writes wait for the old acknowledged revision');
    const pendingUnload = {prevented: false, preventDefault () { this.prevented = true; }};
    replacement.editor.onAcademyBeforeUnload(pendingUnload);
    assert.equal(pendingUnload.prevented, true, 'the replacement warns while the retained owner is still saving');
    gate.resolve();
    assert.equal(await restore, true);
    await replacement.editor._academySaveTask;
    assert.equal(replacement.editor.activeCode(), 'print("newest pending draft")\n');
    assert.equal(replacement.editor.state.academy.result, null);
    assert.equal(replacement.editor.state.academy.choiceId, '');
    assert.equal(replacement.editor._academyCheckRequestId, null);
    assert.equal(replacement.editor._academyWritable, true);
    assert.deepEqual(replacement.editor._academyRecord.assistance[activity.id].hintIds, [activity.hints[0].id]);
    const saved = JSON.parse(storage.get(progress.ACADEMY_PROGRESS_PREFIX + pack.id));
    assert.equal(saved.revision, replacement.editor._academyRecord.revision);
    assert.equal(saved.drafts[activity.id].source, 'print("newest pending draft")\n');
    assert.equal(saved.drafts[activity.id].locale, 'de');
    replacement.editor.closeAcademy();
    assert.equal(replacement.editor.activeCode(), 'print("my project")\n');
    assert.equal(replacement.editor.state.buffers.asm, 'KEEP ASM');
});

test('locale handoff keeps oversized drafts without pretending they were saved', async context => {
    const storage = new Map();
    const handoffs = new WeakMap();
    const vm = projectVM();
    const old = fixture(context, {storage, vm, handoffs});
    await old.open();
    const activity = old.selectCode();
    const oversized = '# locale recovery\n' + 'x'.repeat(70000);
    old.editor.setActiveCode(oversized);
    old.editor._unmounted = true;
    old.editor.retainAcademyWorkspace();
    const replacement = fixture(context, {storage, vm, handoffs});
    assert.equal(await replacement.editor.restoreAcademyWorkspace(), true);
    await replacement.editor._academySaveTask;
    assert.equal(replacement.editor.activeCode(), oversized);
    assert.equal(replacement.editor.state.academy.saveStatus, 'unsaved');
    await replacement.editor.exportAcademyRecovery();
    assert.equal(JSON.parse(replacement.downloads.at(-1).text).drafts[activity.id].source, oversized);
});

test('project replacement before locale unmount persists the latest draft without retaining its retired document', async context => {
    const storage = new Map();
    const handoffs = new WeakMap();
    const vm = projectVM();
    const old = fixture(context, {storage, vm, handoffs});
    await old.open();
    const activity = old.selectCode(2, 'independent');
    await old.editor._academySaveTask;
    const draft = 'print("latest before failed-project remount")\n';
    old.editor.setActiveCode(draft);
    replaceStage(vm);
    old.editor._unmounted = true;
    old.editor.retainAcademyWorkspace();
    old.editor.disposeCodeRun();
    await old.editor._academySaveTask;
    assert.equal(handoffs.has(vm), false, 'the retired owner must not bind its handoff to the new project');
    const replacement = fixture(context, {storage, vm, handoffs, original: 'print("new project")\n'});
    replacement.editor.props.locale = 'de';
    assert.equal(await replacement.editor.restoreAcademyWorkspace(), false);
    assert.equal(replacement.editor.state.academy, null);
    assert.equal(replacement.editor.activeCode(), 'print("new project")\n');
    await replacement.open(pack.lessons[0], true);
    assert.equal(replacement.editor.state.academy.activityId, activity.id);
    assert.equal(replacement.editor.activeCode(), draft, 'an explicit new entry can recover the independently saved draft');
    replacement.editor.closeAcademy();
    assert.equal(replacement.editor.activeCode(), 'print("new project")\n');
});

for (const replacementKind of ['project', 'source', 'vm', 'reload']) {
    test(`a ${replacementKind} replacement cannot auto-resume an old Academy handoff`, async context => {
        const storage = new Map();
        const handoffs = new WeakMap();
        const vm = projectVM();
        const old = fixture(context, {storage, vm, handoffs});
        await old.open();
        old.selectCode();
        old.editor.setActiveCode('print("academy")\n');
        old.editor._unmounted = true;
        old.editor.retainAcademyWorkspace();
        if (replacementKind === 'project') replaceStage(vm);
        const replacement = fixture(context, {storage, vm: replacementKind === 'vm' ? projectVM() : vm,
            handoffs: replacementKind === 'reload' ? new WeakMap() : handoffs});
        if (replacementKind === 'source') replacement.editor.setActiveCode('print("new ordinary owner")\n');
        const ordinary = replacement.editor.activeCode();
        assert.equal(await replacement.editor.restoreAcademyWorkspace(), false);
        assert.equal(replacement.editor.state.academy, null);
        assert.equal(replacement.editor.activeCode(), ordinary);
    });
}

test('the real GUI handoff selects Code in either layout and carries only built-in selection metadata', () => {
    const gui = readFileSync(new URL('../overlay/scratch-gui/src/components/gui/gui.jsx', import.meta.url), 'utf8');
    const body = scopeAfter(gui, 'const openAcademy = React.useCallback(lessonId =>');
    for (const [upper, expected] of [['blocks-canvas', 3], ['code', 0]]) {
        const requests = [];
        const visibility = [];
        const activations = [];
        const open = new Function('setAcademyRequest', 'setLessonsOpen', 'props', 'academyRequestSerial',
            'CODE_TAB_INDEX', `return lessonId => ${body};`)(request => requests.push(request),
            value => visibility.push(value), {paneLayout: {middle: {upper}},
                onActivateTab: index => activations.push(index)}, {current: 0}, 3);
        open(pack.lessons[0].id);
        assert.deepEqual(activations, [expected]);
        assert.deepEqual(visibility, [false]);
        assert.deepEqual(requests, [{lessonId: pack.lessons[0].id, resume: true, requestId: 1}]);
    }
});

test('the actual lazy host activates for a pending Academy request and retains it until the child acknowledges it', () => {
    const lazy = readFileSync(new URL('../overlay/scratch-gui/src/containers/lazy-pseudocode-importer.jsx', import.meta.url), 'utf8');
    const constructor = codeEditorMethod(lazy, 'constructor (props) {');
    const update = codeEditorMethod(lazy, 'componentDidUpdate (previousProps) {');
    const Base = class {
        constructor (props) { this.props = props; }
        setState (patch) { this.state = {...this.state, ...patch}; }
    };
    const Host = new Function('Base', 'createLazyImporter', `return class extends Base {${constructor}\n${update}}`)(
        Base, () => function Child () {});
    const request = {lessonId: pack.lessons[0].id, resume: true, requestId: 1};
    const before = {isVisible: false, academyRequest: null, vm: {}};
    const host = new Host(before);
    assert.equal(host.state.activated, false);
    host.props = {...before, academyRequest: request};
    host.componentDidUpdate(before);
    assert.equal(host.state.activated, true);
    assert.equal(host.props.academyRequest, request);
    assert.equal(new Host({...before, academyRequest: request}).state.activated, true);
});

const recoveryFile = text => new Blob([text], {type: 'application/json'});
const recoveryText = async f => {
    await f.editor.exportAcademyRecovery();
    return f.downloads.at(-1).text;
};
const saveCurrentDraft = async f => {
    f.editor.captureAcademyDraft();
    await f.editor.persistAcademyProgress();
};

test('recovery preview, explicit restore and reload retain exact drafts and assistance without granting a pass', async context => {
    const donor = fixture(context);
    await donor.open();
    const activity = donor.selectCode(2, 'independent');
    donor.editor.setActiveCode('print(15)\nprint(8)\n');
    donor.editor.revealAcademyAssistance(activity.hints[0].id);
    donor.editor.revealAcademyAssistance(null, true);
    await donor.complete(donor.editor.checkAcademyActivity(), '15\n8\n');
    const text = await recoveryText(donor);
    const f = fixture(context);
    await f.open();
    f.selectCode(2, 'independent');
    f.editor.setActiveCode('print("current local draft")\n');
    await saveCurrentDraft(f);
    const beforeSource = f.editor.activeCode();
    const beforeRevision = f.editor._academyRecord.revision;
    const workers = f.sessions.length;
    assert.equal(await f.editor.previewAcademyRecovery(recoveryFile(text)), true);
    assert.equal(f.editor.activeCode(), beforeSource, 'a preview cannot replace the editor');
    assert.deepEqual(f.editor.state.academy.recoveryPreview.conflictActivityIds, [activity.id]);
    assert.equal(f.editor.state.academy.recoveryPreview.importedHistoryCount, 1);
    const previewRecord = f.editor._academyRecord;
    await f.editor.exportAcademyRecovery();
    assert.equal(f.editor._academyRecord, previewRecord, 'the optional current-work backup does not invalidate its preview');
    assert.equal(await f.editor.applyAcademyRecovery(), true);
    await f.editor._academySaveTask;
    assert.equal(f.editor.activeCode(), 'print(15)\nprint(8)\n');
    assert.equal(f.sessions.length, workers, 'restoration never executes the source');
    assert.equal(f.editor.state.academy.result, null);
    assert.equal(f.editor.state.academy.choiceId, '');
    assert.equal(f.editor._academyCheckRequestId, null);
    const imported = f.editor._academyRecord.attempts[activity.id][0];
    assert.equal(imported.kind, 'imported');
    assert.equal(imported.status, 'unverified');
    assert.equal(imported.reportedEvidence.status, 'pass', 'the original claim remains inspectable');
    assert.equal(f.editor._academyRecord.assistance[activity.id].solutionRevealed, true);
    assert(f.editor._academyRecord.revision > beforeRevision);
    const restored = fixture(context, {storage: f.storage});
    await restored.open(pack.lessons[0], true);
    assert.equal(restored.editor.activeCode(), 'print(15)\nprint(8)\n');
    assert.equal(restored.editor.state.academy.result, null);
    await restored.complete(restored.editor.checkAcademyActivity(), '15\n8\n');
    assert.equal(restored.editor.state.academy.result.status, 'pass', 'only a fresh owned check supplies current feedback');
    assert.equal(restored.editor.state.academy.result.attempt.assistance.solutionRevealed, true);
    restored.editor.closeAcademy();
    assert.equal(restored.editor.activeCode(), 'print("my project")\n');
    assert.equal(restored.editor.state.buffers.asm, 'KEEP ASM');
});

test('cancelling recovery leaves acknowledged local work and history unchanged and permits the same file again', async context => {
    const f = fixture(context);
    await f.open();
    f.selectCode();
    f.editor.setActiveCode('print("backup")\n');
    const file = recoveryFile(await recoveryText(f));
    f.editor.setActiveCode('print("keep current")\n');
    await saveCurrentDraft(f);
    assert.equal(await f.editor.previewAcademyRecovery(file), true);
    const record = f.editor._academyRecord;
    const stored = f.storage.get(progress.ACADEMY_PROGRESS_PREFIX + pack.id);
    f.editor.cancelAcademyRecovery();
    assert.equal(f.editor.activeCode(), 'print("keep current")\n');
    assert.equal(f.editor._academyRecord, record);
    assert.equal(f.storage.get(progress.ACADEMY_PROGRESS_PREFIX + pack.id), stored);
    assert.equal(f.editor.state.academy.recoveryPreview, null);
    assert.equal(await f.editor.previewAcademyRecovery(file), true);
});

test('malformed, incompatible, overlarge and unreadable recovery files cannot mutate the current work', async context => {
    const f = fixture(context);
    await f.open();
    f.selectCode();
    await f.editor._academySaveTask;
    const original = await recoveryText(f);
    const wrong = JSON.parse(original);
    wrong.packId = 'other.pack';
    const future = JSON.parse(original);
    future.schemaVersion = 2;
    const cases = [
        [recoveryFile('{'), 'recovery-invalid'],
        [new Blob([new Uint8Array([123, 34, 255, 34, 125])]), 'recovery-invalid'],
        [recoveryFile(JSON.stringify(wrong)), 'recovery-pack'],
        [recoveryFile(JSON.stringify(future)), 'recovery-version'],
        [{size: recovery.ACADEMY_RECOVERY_MAX_BYTES + 1, arrayBuffer () { assert.fail('oversized file must not be read'); }},
            'recovery-too-large'],
        [{size: 1, arrayBuffer: async () => { throw new Error('read denied'); }}, 'recovery-read-failed']
    ];
    const record = f.editor._academyRecord;
    const document = f.editor.state.codeDocument;
    const stored = f.storage.get(progress.ACADEMY_PROGRESS_PREFIX + pack.id);
    for (const [file, expected] of cases) {
        assert.equal(await f.editor.previewAcademyRecovery(file), false);
        assert.equal(f.editor.state.academy.notice, expected);
        assert.equal(f.editor._academyRecord, record);
        assert.equal(f.editor.state.codeDocument, document);
        assert.equal(f.storage.get(progress.ACADEMY_PROGRESS_PREFIX + pack.id), stored);
    }
});

for (const boundary of ['edit', 'edit-revert', 'activity', 'locale', 'project', 'close-reopen', 'unmount']) {
    test('recovery refuses a ' + boundary + ' change while file reading waits', async context => {
        const f = fixture(context);
        await f.open();
        f.selectCode();
        await f.editor._academySaveTask;
        const text = await recoveryText(f);
        const gate = deferred();
        const before = f.editor.activeCode();
        const reading = f.editor.previewAcademyRecovery({size: text.length, arrayBuffer: () => gate.promise});
        if (boundary === 'edit' || boundary === 'edit-revert') {
            f.editor.setActiveCode('print("newer edit")\n');
            if (boundary === 'edit-revert') f.editor.setActiveCode(before);
        } else if (boundary === 'activity') f.selectCode(1);
        else if (boundary === 'locale') {
            const previous = f.editor.props;
            f.editor.props = {...previous, locale: 'de'};
            f.editor.updateAcademyOwnership(previous, f.editor.state);
        } else if (boundary === 'project') replaceStage(f.editor.props.vm);
        else if (boundary === 'close-reopen') {
            f.editor.closeAcademy();
            await f.open();
        } else f.editor._unmounted = true;
        const newer = f.editor.state.codeDocument;
        gate.resolve(new TextEncoder().encode(text).buffer);
        assert.equal(await reading, false);
        assert.equal(f.editor.state.codeDocument, newer);
        assert.equal(f.editor._academyRecoveryRequest, null);
    });
}

test('a newer recovery selection supersedes a delayed file read without losing its own preview', async context => {
    const f = fixture(context);
    await f.open();
    f.selectCode();
    await f.editor._academySaveTask;
    const text = await recoveryText(f);
    const gate = deferred();
    const old = f.editor.previewAcademyRecovery({size: text.length, arrayBuffer: () => gate.promise});
    assert.equal(await f.editor.previewAcademyRecovery(recoveryFile(text)), true);
    const current = f.editor._academyRecoveryRequest;
    gate.resolve(new TextEncoder().encode(text).buffer);
    assert.equal(await old, false);
    assert.equal(f.editor._academyRecoveryRequest, current);
    assert(f.editor.state.academy.recoveryPreview);
});

for (const boundary of ['edit-revert', 'activity', 'assistance', 'locale', 'project', 'close-reopen']) {
    test('recovery preview cannot overwrite a subsequent ' + boundary + ' change', async context => {
        const f = fixture(context);
        await f.open();
        const activity = f.selectCode();
        await f.editor._academySaveTask;
        const before = f.editor.activeCode();
        assert.equal(await f.editor.previewAcademyRecovery(recoveryFile(await recoveryText(f))), true);
        if (boundary === 'edit-revert') {
            f.editor.setActiveCode('print("intervening")\n');
            f.editor.setActiveCode(before);
        } else if (boundary === 'activity') f.selectCode(1);
        else if (boundary === 'assistance') f.editor.revealAcademyAssistance(activity.hints[0].id);
        else if (boundary === 'locale') {
            const previous = f.editor.props;
            f.editor.props = {...previous, locale: 'de'};
            f.editor.updateAcademyOwnership(previous, f.editor.state);
        } else if (boundary === 'project') replaceStage(f.editor.props.vm);
        else {
            f.editor.closeAcademy();
            await f.open();
        }
        const newer = f.editor.state.codeDocument;
        assert.equal(await f.editor.applyAcademyRecovery(), false);
        assert.equal(f.editor.state.codeDocument, newer);
        assert.equal(f.editor._academyRecoveryRequest, null);
    });
}

test('recovery drains pending saves and uses the live local revision instead of the exported browser revision', async context => {
    let gate = null;
    const locks = {request: async (_key, callback) => { if (gate) await gate.promise; return callback(); }};
    const f = fixture(context, {locks});
    await f.open();
    const activity = f.selectCode();
    await f.editor._academySaveTask;
    const archive = JSON.parse(await recoveryText(f));
    archive.revision = 987654321;
    archive.drafts[activity.id].source = 'print("restored")\n';
    gate = deferred();
    f.editor.setActiveCode('print("pending save")\n');
    const saving = f.editor.persistAcademyProgress();
    const reading = f.editor.previewAcademyRecovery(recoveryFile(JSON.stringify(archive)));
    await turn();
    const previewWhileSaving = f.editor.state.academy.recoveryPreview;
    gate.resolve();
    await saving;
    assert.equal(previewWhileSaving, null);
    assert.equal(await reading, true);
    assert.equal(await f.editor.applyAcademyRecovery(), true);
    await f.editor._academySaveTask;
    assert.equal(f.editor.activeCode(), 'print("restored")\n');
    assert(f.editor._academyRecord.revision < 100, 'the foreign revision never becomes the local CAS token');
    const saved = JSON.parse(f.storage.get(progress.ACADEMY_PROGRESS_PREFIX + pack.id));
    assert.equal(saved.revision, f.editor._academyRecord.revision);
    assert.equal(saved.drafts[activity.id].source, 'print("restored")\n');
});

test('an edit while recovery waits for the storage lock wins and is saved after the refused import', async context => {
    let gate = null;
    const locks = {request: async (_key, callback) => { if (gate) await gate.promise; return callback(); }};
    const f = fixture(context, {locks});
    await f.open();
    const activity = f.selectCode();
    await f.editor._academySaveTask;
    const archive = JSON.parse(await recoveryText(f));
    archive.drafts[activity.id].source = 'print("backup")\n';
    assert.equal(await f.editor.previewAcademyRecovery(recoveryFile(JSON.stringify(archive))), true);
    gate = deferred();
    const importing = f.editor.applyAcademyRecovery();
    await turn();
    f.editor.setActiveCode('print("newer during lock")\n');
    const currentSave = f.editor.persistAcademyProgress();
    gate.resolve();
    assert.equal(await importing, false);
    await currentSave;
    await f.editor._academySaveTask;
    assert.equal(f.editor.activeCode(), 'print("newer during lock")\n');
    assert.equal(JSON.parse(f.storage.get(progress.ACADEMY_PROGRESS_PREFIX + pack.id)).drafts[activity.id].source,
        'print("newer during lock")\n');
    assert.equal(f.editor.state.academy.notice, 'recovery-stale');
});

test('project replacement or unmount during the recovery write wait cannot install the restored document', async context => {
    for (const boundary of ['project', 'unmount']) {
        let gate = null;
        const locks = {request: async (_key, callback) => { if (gate) await gate.promise; return callback(); }};
        const f = fixture(context, {locks});
        await f.open();
        const activity = f.selectCode();
        await f.editor._academySaveTask;
        const archive = JSON.parse(await recoveryText(f));
        archive.drafts[activity.id].source = 'print("archived source must not be published")\n';
        assert.equal(await f.editor.previewAcademyRecovery(recoveryFile(JSON.stringify(archive))), true);
        const document = f.editor.state.codeDocument;
        const key = progress.ACADEMY_PROGRESS_PREFIX + pack.id;
        const stored = f.storage.get(key);
        const before = JSON.parse(stored);
        const writes = [];
        const store = f.storage.set.bind(f.storage);
        f.storage.set = (name, value) => {
            if (name === key) writes.push(JSON.parse(value));
            return store(name, value);
        };
        gate = deferred();
        const importing = f.editor.applyAcademyRecovery();
        await turn();
        if (boundary === 'project') replaceStage(f.editor.props.vm);
        else f.editor._unmounted = true;
        gate.resolve();
        assert.equal(await importing, false);
        assert.equal(f.editor.state.codeDocument, document);
        if (boundary === 'project') {
            // Detachment independently preserves the current Academy draft.
            // Its ordinary save may advance the local CAS revision, but no
            // recovery candidate may be published, even temporarily.
            assert.equal(f.editor.state.academy.detached, true);
            assert(writes.length > 0, 'ownership loss preserves the current draft');
            for (const written of writes) {
                assert.deepEqual({...written, revision: before.revision}, before,
                    'every write retains the complete current progress, never the archived draft');
                assert(written.revision > before.revision);
            }
            const saved = JSON.parse(f.storage.get(key));
            assert.deepEqual({...saved, revision: before.revision}, before);
        } else {
            assert.equal(writes.length, 0);
            assert.equal(f.storage.get(key), stored);
        }
    }
});

test('another tab, denied storage and future or corrupt records retain current source and refuse recovery publication', async context => {
    for (const boundary of ['other-tab', 'quota', 'future', 'corrupt']) {
        const f = fixture(context);
        await f.open();
        f.selectCode();
        await f.editor._academySaveTask;
        assert.equal(await f.editor.previewAcademyRecovery(recoveryFile(await recoveryText(f))), true);
        const record = f.editor._academyRecord;
        const document = f.editor.state.codeDocument;
        const key = progress.ACADEMY_PROGRESS_PREFIX + pack.id;
        if (boundary === 'other-tab') f.storage.set(key, JSON.stringify({...record, revision: record.revision + 1}));
        else if (boundary === 'quota') f.editor.storageFailure = true;
        else if (boundary === 'future') f.storage.set(key, '{"schemaVersion":99}');
        else f.storage.set(key, '{broken');
        const stored = f.storage.get(key);
        assert.equal(await f.editor.applyAcademyRecovery(), false);
        assert.equal(f.editor.state.codeDocument, document);
        assert.equal(f.editor._academyRecord, record);
        assert.equal(f.storage.get(key), stored);
        assert.equal(f.editor.state.academy.saveStatus, 'unsaved');
        assert.equal(f.editor.state.academy.notice, 'recovery-save-failed');
    }
});

test('recovery-only sources restore exactly as transient drafts and remain downloadable after navigation', async context => {
    const f = fixture(context);
    await f.open();
    const activity = f.selectCode();
    await f.editor._academySaveTask;
    const archive = JSON.parse(await recoveryText(f));
    const oversized = '# recovered source\n' + 'x'.repeat(70000);
    archive.drafts[activity.id].source = oversized;
    assert.equal(await f.editor.previewAcademyRecovery(recoveryFile(JSON.stringify(archive))), true);
    assert.equal(f.editor.state.academy.recoveryPreview.transientDraftCount, 1);
    assert.equal(await f.editor.applyAcademyRecovery(), true);
    await f.editor._academySaveTask;
    assert.equal(f.editor.activeCode(), oversized);
    assert.equal(f.editor.state.academy.saveStatus, 'unsaved');
    assert.equal(f.editor._academyTransientDrafts[activity.id].source, oversized);
    f.selectCode(1);
    f.selectCode();
    await f.editor._academySaveTask;
    assert.equal(f.editor.activeCode(), oversized);
    const exported = JSON.parse(await recoveryText(f));
    assert.equal(exported.drafts[activity.id].source, oversized);
    assert.equal(exported.provenance.packDigest, pack.packDigest);
});

test('an active worker refuses import and its eventual result cannot be supplied by a recovery file', async context => {
    const f = fixture(context);
    await f.open();
    const activity = f.selectCode();
    await f.editor._academySaveTask;
    const file = recoveryFile(await recoveryText(f));
    const checking = f.editor.checkAcademyActivity();
    await turn();
    assert.equal(await f.editor.previewAcademyRecovery(file), false);
    assert.equal(f.editor.state.academy.notice, 'recovery-running');
    await f.complete(checking, activity.assessment.expected);
    assert.equal(f.editor.state.academy.result.status, 'pass');
    assert.equal(f.editor._academyRecoveryRequest, undefined);
});

test('a locale remount drains a refused recovery write before handing off the latest local draft', async context => {
    const storage = new Map();
    const handoffs = new WeakMap();
    const vm = projectVM();
    const gate = deferred();
    let block = false;
    const locks = {request: async (_key, callback) => { if (block) await gate.promise; return callback(); }};
    const old = fixture(context, {storage, vm, handoffs, locks});
    await old.open();
    const activity = old.selectCode(2, 'independent');
    old.editor.setActiveCode('print("current local draft")\n');
    await saveCurrentDraft(old);
    const archive = JSON.parse(await recoveryText(old));
    archive.drafts[activity.id].source = 'print("backup must not replace the newer owner")\n';
    assert.equal(await old.editor.previewAcademyRecovery(recoveryFile(JSON.stringify(archive))), true);
    block = true;
    const importing = old.editor.applyAcademyRecovery();
    await turn();
    old.editor.setActiveCode('print("newest local draft before remount")\n');
    old.editor._unmounted = true;
    stopVM(vm);
    old.editor.retainAcademyWorkspace();
    old.editor.disposeCodeRun();
    const replacement = fixture(context, {storage, vm, handoffs, locks});
    replacement.editor.props.locale = 'de';
    const restoring = replacement.editor.restoreAcademyWorkspace();
    await turn();
    const waitingAcademy = replacement.editor.state.academy;
    gate.resolve();
    assert.equal(await importing, false, 'the retired import is refused at its write boundary');
    assert.equal(waitingAcademy, null, 'the new owner waits for the ordinary draft save behind the refused import');
    assert.equal(await restoring, true);
    await replacement.editor._academySaveTask;
    assert.equal(replacement.editor.activeCode(), 'print("newest local draft before remount")\n');
    assert.equal(replacement.editor.state.academy.result, null);
    assert.equal(replacement.editor._academyWritable, true);
    const saved = JSON.parse(storage.get(progress.ACADEMY_PROGRESS_PREFIX + pack.id));
    assert.equal(saved.revision, replacement.editor._academyRecord.revision);
    assert.equal(saved.drafts[activity.id].source, replacement.editor.activeCode());
    assert.equal(saved.drafts[activity.id].locale, 'de');
    replacement.editor.closeAcademy();
    assert.equal(replacement.editor.activeCode(), 'print("my project")\n');
    assert.equal(replacement.editor.state.buffers.asm, 'KEEP ASM');
});
