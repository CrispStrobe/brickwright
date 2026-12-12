// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {CompileError, compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';
import {prepareCompiledBasic, crispBasicSourceTargets} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {createCodeDocument, editCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {conversionFailure} from '../overlay/scratch-gui/src/lib/bw-conversion-error.js';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const importer = readPseudocodeImporterSource();
const methods = ['async compileCrispBasic ({runOnBoard = false, chooseTarget = false, download = false} = {}) {',
    'cancelBasicCompilation () {', 'syncCodeRunRoute () {', 'activeCode () {',
    'crispBasicDiagnostic (error, filename) {']
    .map(signature => codeEditorMethod(importer, signature)).join('\n');
const authored = 'REM physical line one\nPRINT USR(0)\n';
const compiled = {c: '/* CrispBASIC C99 target: arduino-uno */\nint main(void) { return 0; }\n',
    target: 'arduino-uno'};
const refusal = message => new CompileError(message, {line: 2, column: 7}, 'lesson.bas');
const deferred = () => {
    let resolve, reject;
    const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
    return {promise, resolve, reject};
};

/** Execute the actual importer and document methods; only compiler/VM edges are supplied. */
function fixture (compile, bindings = {}) {
    const Editor = codeDocumentEditorClass(importer, methods, {prepareCompiledBasic: compile,
        crispBasicSourceTargets, pickLocale: locale => locale || 'en', ...bindings});
    const editor = new Editor();
    editor.props = {vm: {runtime: {}}, isVisible: false};
    editor.L = {basicC99Compiling: 'compiling', basicC99Ready: 'ready', basicC99Pico: 'SDK required'};
    editor.state = {lang: 'basic', basicProfile: 'bbc', basicEngine: 'crispbasic', basicFilename: 'lesson.bas',
        basicGenerationFailed: false, basicResetting: false, running: false, busy: false,
        basicLineNumbers: false, libraryTarget: null, authoredSources: {}, driverMode: 'shim',
        asyncMode: false, eventsMode: false, codeProblems: null, ideHighlightedLine: 1,
        buffers: {basic: authored}, codeDocument: createCodeDocument({lang: 'basic', code: authored,
            target: 'arduino-uno', generationOptions: {basicProfile: 'bbc', basicLineNumbers: false}})};
    let queued = false, syncing = false;
    const updates = [];
    const commit = (update, done) => {
        const patch = typeof update === 'function' ? update(editor.state) : update;
        if (patch) editor.state = {...editor.state, ...patch};
        if (!syncing) {
            syncing = true;
            try { editor.syncCodeRunRoute(); } finally { syncing = false; }
        }
        done?.();
    };
    editor.setState = (update, done) => queued ? updates.push([update, done]) : commit(update, done);
    editor.queueUpdates = () => { queued = true; };
    editor.flushUpdates = () => {
        queued = false;
        while (updates.length) commit(...updates.shift());
    };
    editor.highlights = [];
    editor.setHighlightedLine = line => editor.highlights.push(line);
    editor.syncCodeRunRoute();
    return editor;
}

const editSource = (editor, source) => {
    editor.state = {...editor.state, buffers: {...editor.state.buffers, basic: source},
        codeDocument: editCodeDocument(editor.state.codeDocument, {lang: 'basic', code: source})};
};

test('the real locked BASIC compiler failure becomes an authored Problem without changing source or pause markers', async () => {
    const received = [];
    const editor = fixture(options => {
        received.push(options);
        return prepareCompiledBasic({...options,
            baseURL: new URL('../packages/crisp-basic/', import.meta.url).href,
            loadCompiler: async () => ({compileSource})});
    });
    const document = editor.state.codeDocument;
    editor.state.output = 'previous console output\n';
    await editor.compileCrispBasic();
    assert.equal(received.length, 1);
    assert.equal(received[0].source, authored);
    assert.equal(received[0].filename, 'lesson.bas');
    const [problem] = editor.visibleCodeProblems();
    assert.ok(problem, editor.state.status);
    assert.match(problem.message, /native calls are not portable/);
    assert.equal(problem.producer, 'crispbasic-compiler');
    assert.equal(problem.sourceKind, 'authored');
    assert.equal(problem.filename, 'lesson.bas');
    assert.equal(problem.line, 2);
    assert.equal(problem.column, 7);
    assert.equal(problem.from, authored.indexOf('USR'));
    assert.equal(problem.to, problem.from);
    assert.equal(problem.locationKind, 'point');
    assert.equal(editor.state.codeDocument, document);
    assert.equal(editor.state.lang, 'basic');
    assert.equal(editor.state.buffers.basic, authored);
    assert.equal(editor.state.buffers.c, undefined);
    assert.equal(editor.state.ideHighlightedLine, 1);
    assert.deepEqual(editor.highlights, [], 'compiler locations do not replace execution-line highlighting');
    assert.equal(editor.state.busy, false);
    assert.equal(editor.state.output, 'previous console output\n', 'a logless source refusal preserves existing output');
});

test('a queued compiler failure is rejected at commit after an edit and revert', async () => {
    const pending = deferred();
    const editor = fixture(() => pending.promise);
    const work = editor.compileCrispBasic();
    editor.queueUpdates();
    pending.reject(refusal('old queued failure'));
    await work;
    editSource(editor, 'PRINT "changed"\n');
    editSource(editor, authored);
    editor.flushUpdates();
    assert.deepEqual(editor.visibleCodeProblems(), []);
    assert.doesNotMatch(editor.state.status || '', /old queued failure/);
    assert.equal(editor.state.buffers.basic, authored);
    assert.equal(editor.state.busy, false);
});

test('replacing a document with identical source and revision rejects the old compiler result', async () => {
    const pending = deferred();
    const editor = fixture(() => pending.promise);
    const work = editor.compileCrispBasic();
    const oldDocument = editor.state.codeDocument;
    editor.state = {...editor.state, codeDocument: createCodeDocument({lang: 'basic', code: authored,
        target: oldDocument.target, generationOptions: oldDocument.generationOptions})};
    assert.equal(editor.state.codeDocument.revision, oldDocument.revision);
    assert.equal(editor.state.codeDocument.code, oldDocument.code);
    pending.reject(refusal('replaced document'));
    await work;
    assert.deepEqual(editor.visibleCodeProblems(), []);
    assert.doesNotMatch(editor.state.status || '', /replaced document/);
});

test('changing BASIC profile aborts the old request and cannot publish its later refusal', async () => {
    const pending = deferred();
    let signal;
    const editor = fixture(options => { signal = options.signal; return pending.promise; });
    const work = editor.compileCrispBasic();
    editor.setState({basicProfile: 'bbc-c99'});
    assert.equal(signal.aborted, true);
    pending.reject(refusal('old profile failure'));
    await work;
    assert.deepEqual(editor.visibleCodeProblems(), []);
    assert.doesNotMatch(editor.state.status || '', /old profile failure/);
    assert.equal(editor.state.busy, false);
});

test('a cancelled request cannot replace a newer build failure', async () => {
    const pending = deferred();
    let calls = 0;
    const editor = fixture(() => ++calls === 1 ? pending.promise : Promise.reject(refusal('new build failure')));
    const old = editor.compileCrispBasic();
    editor.cancelBasicCompilation();
    await editor.compileCrispBasic();
    const current = editor.visibleCodeProblems();
    assert.equal(current.length, 1);
    assert.equal(current[0].message, 'new build failure');
    pending.reject(refusal('cancelled build failure'));
    await old;
    assert.equal(editor.visibleCodeProblems(), current);
    assert.match(editor.state.status, /new build failure/);
    assert.equal(editor.state.busy, false);
});

test('a late successful cancelled request cannot clear a newer failure or generate C', async () => {
    const pending = deferred();
    let calls = 0;
    const editor = fixture(() => ++calls === 1 ? pending.promise : Promise.reject(refusal('latest refusal')));
    const old = editor.compileCrispBasic();
    editor.cancelBasicCompilation();
    await editor.compileCrispBasic();
    pending.resolve(compiled);
    await old;
    assert.equal(editor.visibleCodeProblems()[0].message, 'latest refusal');
    assert.equal(editor.state.buffers.c, undefined);
    assert.equal(editor.state.lang, 'basic');
});

test('a successful current compile clears the previous Problems batch', async () => {
    let calls = 0;
    const editor = fixture(async () => {
        if (++calls === 1) throw refusal('initial failure');
        return compiled;
    });
    await editor.compileCrispBasic();
    assert.equal(editor.visibleCodeProblems().length, 1);
    await editor.compileCrispBasic();
    assert.deepEqual(editor.visibleCodeProblems(), []);
    assert.equal(editor.state.buffers.c, compiled.c);
    assert.equal(editor.state.codeDocument.lang, 'basic');
    assert.equal(editor.state.codeDocument.code, authored);
    assert.equal(editor.state.busy, false);
});

test('a downstream C compiler error retains its raw log and stays unlocated in the authored BASIC document', async () => {
    const error = Object.assign(new Error('generated C refused'), {
        name: 'CompileError', filename: 'main.c', line: 2, column: 7,
        log: 'main.c:2:7: error: generated C refused\n'});
    const editor = fixture(async () => compiled, {
        requestCompiledBasicBuild: async () => { throw error; }
    });
    const document = editor.state.codeDocument;
    await editor.compileCrispBasic({runOnBoard: true});
    const [problem] = editor.visibleCodeProblems();
    assert.ok(problem, editor.state.status);
    assert.equal(problem.filename, 'main.c');
    assert.equal(problem.sourceKind, 'generated');
    assert.equal(problem.from, null);
    assert.equal(problem.to, null);
    assert.equal(problem.locationKind, null);
    assert.equal(editor.state.codeDocument, document);
    assert.equal(editor.state.buffers.basic, authored);
    assert.equal(editor.state.output, error.log);
    assert.deepEqual(editor.highlights, []);
});

test('visible Problems expire when an independent buffer revision changes', async () => {
    const editor = fixture(async () => { throw refusal('previous source'); });
    await editor.compileCrispBasic();
    assert.equal(editor.visibleCodeProblems().length, 1);
    const document = editor.state.codeDocument;
    editor.state = {...editor.state, buffers: {...editor.state.buffers}};
    assert.equal(editor.state.codeDocument, document);
    assert.deepEqual(editor.visibleCodeProblems(), []);
});

test('Problem navigation accepts only the current row and rejects a profile change before route synchronization', async () => {
    const editor = fixture(async () => { throw refusal('source failure'); });
    await editor.compileCrispBasic();
    const [problem] = editor.visibleCodeProblems();
    const revealed = [];
    editor.props.isVisible = true;
    editor._cmEditor = {revealDiagnostic: value => { revealed.push(value); return true; }};
    assert.equal(editor.revealCodeProblem(problem), true);
    assert.equal(editor.revealCodeProblem({...problem}), false);
    const route = editor._codeRunRoute;
    editor.state = {...editor.state, basicProfile: 'bbc-c99'};
    assert.equal(editor._codeRunRoute, route, 'test the render before the componentDidUpdate route synchronization');
    assert.equal(editor.revealCodeProblem(problem), false);
    assert.deepEqual(revealed, [problem]);
});

test('editing and reverting during compiler target selection cannot start an obsolete build', async () => {
    const selection = deferred();
    let calls = 0;
    const editor = fixture(async () => { calls++; throw refusal('obsolete selection'); });
    editor.chooseCodeTarget = () => selection.promise;
    const work = editor.compileCrispBasic({chooseTarget: true});
    editSource(editor, 'PRINT "changed during target selection"\n');
    editSource(editor, authored);
    selection.resolve('arduino-uno');
    await work;
    assert.equal(calls, 0);
    assert.deepEqual(editor.visibleCodeProblems(), []);
    assert.equal(editor.state.busy, false);
});

/** Real conversion readers/parsers fail before any project loading is permitted. */
function conversionFixture (language, source) {
    const conversionMethods = [
        'async compile ({strict = false, pseudocode = null, scratchExample = false, preserveHistory = false, sourceIsCurrent} = {}) {',
        'async lib () {', 'convertedSource ({pseudocode, warnings = []}) {', 'activeCode () {'
    ].map(signature => codeEditorMethod(importer, signature)).join('\n');
    const Editor = codeDocumentEditorClass(importer, conversionMethods, {conversionFailure, DOS_LANG: {}});
    const editor = new Editor();
    editor.props = {vm: {runtime: {getTargetForStage: () => ({id: 'stage'})},
        loadProject: () => assert.fail('a failed source must not replace the loaded project')}};
    editor.state = {lang: language, buffers: {[language]: source}, uploads: [],
        basicProfile: 'bbc', basicLineNumbers: false, driverMode: 'shim', asyncMode: false, eventsMode: false,
        codeDocument: createCodeDocument({lang: language, code: source}), busy: false, codeProblems: null};
    editor.L = {stCompiling: 'compiling', stError: message => `Error: ${message}`};
    editor.setState = (update, done) => {
        const patch = typeof update === 'function' ? update(editor.state) : update;
        if (patch) editor.state = {...editor.state, ...patch};
        done?.();
    };
    return editor;
}

test('actual To blocks preserves Python reader diagnostics and their authored spans', async () => {
    const source = 'title = "😀"\r\nx = 5 // 2\r\nwhile x:\r\n    break\r\n';
    const editor = conversionFixture('python', source);
    const document = editor.state.codeDocument;
    await editor.compile();
    const problems = editor.visibleCodeProblems();
    assert.deepEqual(problems.map(problem => problem.code), ['python-floor-division', 'python-break']);
    assert.deepEqual(problems.map(problem => [problem.line, problem.column]), [[2, 1], [4, 5]]);
    const displayed = source.replace(/\r\n?/g, '\n');
    assert.deepEqual(problems.map(problem => displayed.slice(problem.from, problem.to)), ['x = 5 // 2', 'break']);
    assert.ok(problems.every(problem => problem.sourceKind === 'authored' && problem.producer === 'python-to-blocks'));
    assert.equal(editor.state.codeDocument, document);
    assert.equal(editor.state.buffers.python, source);
    assert.equal(editor.state.conversionReport.preserved, false);
    assert.equal(editor.state.busy, false);
});

const malformedPseudocode = 'SPRITE Main:\r\nWHEN flag clicked:\r\n\tIF n = 1:\r\n\t\tsay 111\r\n';

test('actual To blocks publishes the pseudocode parser refusal on its physical source lines', async () => {
    const editor = conversionFixture('pseudocode', malformedPseudocode);
    const document = editor.state.codeDocument;
    await editor.compile();
    const problems = editor.visibleCodeProblems();
    assert.deepEqual(problems.map(problem => problem.line), [3, 4]);
    assert.ok(problems.every(problem => problem.sourceKind === 'authored' &&
        problem.producer === 'pseudocode-to-blocks' && problem.locationKind === 'line'));
    assert.match(problems[0].message, /malformed IF/);
    const displayed = malformedPseudocode.replace(/\r\n?/g, '\n');
    assert.deepEqual(problems.map(problem => displayed.slice(problem.from, problem.to)), ['\tIF n = 1:', '\t\tsay 111']);
    assert.equal(editor.state.codeDocument, document);
    assert.equal(editor.state.buffers.pseudocode, malformedPseudocode);
    assert.equal(editor.state.busy, false);
});

test('a failed generated pseudocode override cannot point into the visible authored program', async () => {
    const source = 'SPRITE Main:\nWHEN flag clicked:\n  say "authored source"\n';
    const editor = conversionFixture('pseudocode', source);
    const document = editor.state.codeDocument;
    await editor.compile({pseudocode: malformedPseudocode});
    const problems = editor.visibleCodeProblems();
    assert.deepEqual(problems.map(problem => problem.line), [3, 4]);
    assert.ok(problems.every(problem => problem.sourceKind === 'generated' && problem.filename === 'generated.bw' &&
        problem.from === null && problem.to === null && problem.locationKind === null));
    assert.equal(editor.state.codeDocument, document);
    assert.equal(editor.state.buffers.pseudocode, source);
    assert.equal(editor.state.busy, false);
});
