// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const guiRoot = process.env.BW_INTEGRATED_ROOT || resolve(root, 'packages/scratch-gui');

// Render the shipping React component and real CodeMirror state/view in a DOM
// host, including the shipping language dispatcher and real language modes.
// Babel resolves deferred imports against the same GUI dependency instance;
// only the app's global undo registry is doubled. Legacy jsdom keeps a timer
// alive, so bound each host in a child process and close it after assertions.
function inEditor (assertions, initialProps = {}) {
    const script = `
        (async () => {
            const assert = require('node:assert/strict');
            const {readFileSync} = require('node:fs');
            const {pathToFileURL} = require('node:url');
            const gui = require('node:module').createRequire(${JSON.stringify(resolve(guiRoot, 'package.json'))});
            const jsdom = gui('jsdom');
            const document = jsdom.jsdom ? jsdom.jsdom('<div id="app"></div>') :
                new jsdom.JSDOM('<div id="app"></div>', {pretendToBeVisual: true}).window.document;
            const window = document.defaultView;
            globalThis.window = window;
            globalThis.Window = window.Window;
            globalThis.document = document;
            Object.defineProperty(globalThis, 'navigator', {value: window.navigator, configurable: true});
            // These geometry/observer shims only serve the DOM host; edits and
            // selections below run through CodeMirror's actual transactions.
            globalThis.MutationObserver = window.MutationObserver || class {
                observe () {} disconnect () {} takeRecords () { return []; }
            };
            // jsdom 9 has no native Selection; CodeMirror transactions still
            // own and expose the source selection exercised by these checks.
            if (!document.getSelection) document.getSelection = () => null;
            if (!document.createRange) document.createRange = () => ({
                setStart () {}, setEnd () {}, getClientRects: () => [],
                getBoundingClientRect: () => ({left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0})
            });
            window.requestAnimationFrame = callback => setTimeout(() => callback(Date.now()), 16);
            window.cancelAnimationFrame = clearTimeout;
            if (window.Range) {
                window.Range.prototype.getClientRects = () => [];
                window.Range.prototype.getBoundingClientRect = () =>
                    ({left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0});
            }
            const React = gui('react'), ReactDOM = gui('react-dom');
            const editorPath = ${JSON.stringify(resolve(root, 'overlay/scratch-gui/src/lib/codemirror-editor.jsx'))};
            const state = await import(pathToFileURL(${JSON.stringify(resolve(root, 'overlay/scratch-gui/src/lib/code-editor-state.js'))}));
            const request = await import(pathToFileURL(${JSON.stringify(resolve(root, 'overlay/scratch-gui/src/lib/latest-language-request.js'))}));
            const languageModules = new Map();
            const loadLanguageModule = name => {
                const path = require('node:path');
                const filename = path.resolve(${JSON.stringify(resolve(root, 'overlay/scratch-gui/src/lib'))}, name);
                if (languageModules.has(filename)) return languageModules.get(filename);
                const code = gui('@babel/core').transformSync(readFileSync(filename, 'utf8'), {
                    filename, babelrc: false, configFile: false,
                    plugins: [gui.resolve('@babel/plugin-transform-dynamic-import'),
                        gui.resolve('@babel/plugin-transform-modules-commonjs')]
                }).code;
                const module = {exports: {}};
                new Function('require', 'module', 'exports', code)(
                    dependency => dependency.startsWith('.') ?
                        loadLanguageModule(path.resolve(path.dirname(filename), dependency)) : gui(dependency),
                    module, module.exports);
                languageModules.set(filename, module.exports);
                return module.exports;
            };
            const languages = loadLanguageModule('./codemirror-languages.js');
            const code = gui('@babel/core').transformSync(readFileSync(editorPath, 'utf8'), {
                filename: 'codemirror-editor.jsx', babelrc: false, configFile: false,
                presets: [gui.resolve('@babel/preset-react')],
                plugins: [gui.resolve('@babel/plugin-transform-modules-commonjs')]
            }).code;
            const module = {exports: {}};
            new Function('require', 'module', 'exports', code)(name => {
                if (name === './code-editor-state.js') return state;
                if (name === './latest-language-request.js') return {__esModule: true, default: request.default};
                if (name === './codemirror-languages.js') return languages;
                if (name === './codemirror-language-services.js') return loadLanguageModule(name);
                if (name === './global-undo.js') return {activateUndoSurface () {}, notifyUndoState () {},
                    registerUndoSurface: () => () => {}};
                return gui(name);
            }, module, module.exports);
            const Component = module.exports.default;
            const positions = [], changes = [];
            const settle = () => new Promise(resolve => setTimeout(resolve, 0));
            const until = async predicate => {
                for (let attempt = 0; attempt < 100; attempt++) {
                    if (predicate()) return;
                    await new Promise(resolve => setTimeout(resolve, 10));
                }
                assert.ok(predicate(), 'the asynchronous editor result did not arrive');
            };
            let instance;
            let props = {value: 'one\\ntwo\\nthree', lang: 'basic', isVisible: true,
                sourceIdentity: 'first:1', highlightedLine: 2,
                onChange: text => changes.push(text), onCursorChange: value => positions.push(value),
                ...${JSON.stringify(initialProps)}};
            const app = document.getElementById('app');
            const update = patch => {
                props = {...props, ...patch};
                ReactDOM.render(React.createElement(Component, {...props, ref: value => { instance = value; }}), app);
            };
            const highlighted = () => Array.from(app.querySelectorAll('.cm-bw-highlighted-line')).map(node => node.textContent);
            update({});
            ${assertions}
            ReactDOM.unmountComponentAtNode(app);
            window.close();
            process.exit(0);
        // Write straight to stderr: an assertion block may have replaced console.error.
        })().catch(error => { process.stderr.write(String(error?.stack || error) + '\\n'); process.exit(1); });
    `;
    // Node process warnings (typeless-package ESM on Node 22, localStorage on later
    // releases) arrive through console.error, which the editor-error assertions
    // collect; none of them is an editor error.
    try { execFileSync(process.execPath, ['--no-warnings', '-e', script], {timeout: 30000, stdio: 'pipe'}); }
    catch (error) { throw new Error(error.stderr?.toString() || error.message); }
}

test('a late-mounted editor paints the controlled pause line and rejects invalid positions', () => {
    inEditor(`
        assert.deepEqual(highlighted(), ['two']);
        for (const line of [0, -1, 4, 1.5, '2', NaN, Infinity, undefined]) {
            assert.equal(instance.setHighlightedLine(line), false);
            assert.deepEqual(highlighted(), []);
            assert.equal(instance.setHighlightedLine(3), true);
            assert.deepEqual(highlighted(), ['three']);
        }
        update({highlightedLine: 99});
        assert.deepEqual(highlighted(), [], 'overflow must not highlight the final line');
        update({highlightedLine: null});
        assert.deepEqual(highlighted(), []);
    `);
});

test('editing or replacing the source clears the old execution position', () => {
    inEditor(`
        instance._view.dispatch({changes: {from: 0, insert: 'new\\n'}});
        assert.equal(changes.at(-1), 'new\\none\\ntwo\\nthree');
        assert.deepEqual(highlighted(), [], 'an execution position must not move through a source edit');
        update({value: changes.at(-1)});
        assert.deepEqual(highlighted(), [], 'the unchanged controlled line is still from the old revision');
        instance.setHighlightedLine(1);
        update({sourceIdentity: 'second:1'});
        assert.deepEqual(highlighted(), [], 'a same-text document replacement invalidates an imperative position');
        instance.setHighlightedLine(2);
        update({lang: 'python'});
        assert.deepEqual(highlighted(), [], 'switching language invalidates the old source mapping');
        update({highlightedLine: 3});
        assert.deepEqual(highlighted(), ['two']);
        update({value: 'short'});
        assert.deepEqual(highlighted(), [], 'external replacement also clears rather than clamping');
    `);
});

test('cursor changes reach the IDE status once per distinct position or document size', () => {
    inEditor(`
        assert.deepEqual(positions, [{line: 1, column: 1, selectedChars: 0, lines: 3}]);
        instance._view.dispatch({selection: {anchor: 4, head: 7}});
        assert.deepEqual(positions.at(-1), {line: 2, column: 4, selectedChars: 3, lines: 3});
        const count = positions.length;
        instance._view.dispatch({selection: {anchor: 4, head: 7}});
        assert.equal(positions.length, count);
        instance._view.dispatch({changes: {from: instance._view.state.doc.length, insert: '\\nlast'}});
        assert.deepEqual(positions.at(-1), {line: 2, column: 4, selectedChars: 3, lines: 4});
        const replacement = [];
        update({onCursorChange: position => replacement.push(position)});
        assert.deepEqual(replacement, [], 'an inline parent callback must not trigger another render cycle');
        instance._view.dispatch({selection: {anchor: 0}});
        assert.deepEqual(replacement, [{line: 1, column: 1, selectedChars: 0, lines: 4}]);
    `);
});

test('IDE commands use the actual search/navigation panels and refuse hidden editors', () => {
    inEditor(`
        assert.equal(instance.runCommand('find'), true);
        assert.ok(app.querySelector('.cm-search'));
        // A second invocation uses CodeMirror's explicit focus path; old
        // jsdom's input.select() does not focus like the browser method does.
        assert.equal(instance.runCommand('find'), true);
        assert.equal(document.activeElement.getAttribute('name'), 'search');
        assert.equal(instance.runCommand('go-to-line'), true);
        const lineInput = app.querySelector('input[name="line"]');
        assert.ok(lineInput);
        lineInput.value = '3';
        lineInput.form.dispatchEvent(new window.Event('submit', {bubbles: true, cancelable: true}));
        await Promise.resolve();
        await Promise.resolve();
        assert.equal(instance._view.state.doc.lineAt(instance._view.state.selection.main.head).number, 3);
        const before = document.activeElement;
        update({isVisible: false});
        assert.equal(instance.runCommand('find'), false);
        assert.equal(document.activeElement, before);
        update({isVisible: true, readOnly: true});
        assert.equal(instance.runCommand('replace'), false);
        assert.equal(instance.runCommand('__proto__'), false);
        assert.equal(instance.runCommand('unknown'), false);
        assert.equal(instance.runCommand('select-all'), true);
        assert.equal(instance._view.state.selection.main.to, instance._view.state.doc.length);
    `);
});

test('source breakpoints follow their statement through edits and show the session binding', () => {
    inEditor(`
        const reported = [];
        const markers = () => Array.from(app.querySelectorAll('.cm-bw-breakpoint'))
            .map(node => node.getAttribute('data-breakpoint-status'));
        assert.equal(app.querySelector('.cm-bw-breakpoint-gutter'), null, 'no gutter without a binding owner');
        update({onBreakpointsChange: lines => reported.push(lines), breakpoints: [2]});
        assert.ok(app.querySelector('.cm-bw-breakpoint-gutter'));
        assert.deepEqual(instance.getBreakpoints(), [2]);
        assert.deepEqual(markers(), ['requested']);
        // An insertion above moves the breakpoint with its statement.
        instance._view.dispatch({changes: {from: 0, insert: 'zero\\n'}});
        assert.deepEqual(instance.getBreakpoints(), [3]);
        assert.deepEqual(reported.at(-1), [3]);
        update({value: changes.at(-1), breakpoints: [3],
            breakpointBindings: [{requested: 3, status: 'adjusted', line: 4}]});
        assert.deepEqual(markers(), ['adjusted']);
        assert.match(app.querySelector('.cm-bw-breakpoint').title, /stops at line 4/);
        update({breakpoints: [1, 3]});
        assert.deepEqual(instance.getBreakpoints(), [1, 3]);
        // Replacing the whole document reapplies the owner's lines instead of
        // collapsing every marker onto line 1.
        update({value: 'a\\nb\\nc\\nd', breakpoints: [2, 4]});
        assert.deepEqual(instance.getBreakpoints(), [2, 4]);
        update({onBreakpointsChange: undefined});
        assert.equal(app.querySelector('.cm-bw-breakpoint-gutter'), null);
    `);
});

test('pseudocode Enter inserts its indentation in one change and one undo step', () => {
    inEditor(`
        const {insertNewlineAndIndent, undo, redo, undoDepth} = gui('@codemirror/commands');
        const view = instance._view;
        view.dispatch({selection: {anchor: view.state.doc.length}});
        assert.equal(undoDepth(view.state), 0);
        assert.equal(insertNewlineAndIndent(view), true);
        assert.equal(view.state.doc.toString(), 'WHEN flag clicked:\\n  ');
        assert.equal(changes.length, 1, 'Enter must not dispatch a second edit from an update listener');
        assert.equal(undoDepth(view.state), 1);
        assert.equal(undo(view), true);
        assert.equal(view.state.doc.toString(), 'WHEN flag clicked:');
        assert.equal(undoDepth(view.state), 0);
        assert.equal(redo(view), true);
        assert.equal(view.state.doc.toString(), 'WHEN flag clicked:\\n  ');
    `, {value: 'WHEN flag clicked:', lang: 'pseudocode', highlightedLine: null});
});

test('pseudocode indentation respects nested lines, comments, strings and a split line', () => {
    inEditor(`
        const {insertNewlineAndIndent} = gui('@codemirror/commands');
        const cases = [
            ['  IF ready:', '  IF ready:\\n    '],
            ['  move 10', '  move 10\\n  '],
            ['WHEN flag clicked: # start', 'WHEN flag clicked: # start\\n  '],
            ['# a comment:', '# a comment:\\n'],
            ['say "a colon:"', 'say "a colon:"\\n'],
            ['say "unfinished:', 'say "unfinished:\\n'],
            ['say "text" # a comment:', 'say "text" # a comment:\\n'],
            ['WHEN "a # label":', 'WHEN "a # label":\\n  ']
        ];
        for (const [source, expected] of cases) {
            update({value: source});
            const view = instance._view;
            view.dispatch({selection: {anchor: view.state.doc.length}});
            assert.equal(insertNewlineAndIndent(view), true);
            assert.equal(view.state.doc.toString(), expected, source);
        }
        update({value: 'WHEN flag clicked:move 10'});
        instance._view.dispatch({selection: {anchor: 'WHEN flag clicked:'.length}});
        insertNewlineAndIndent(instance._view);
        assert.equal(instance._view.state.doc.toString(), 'WHEN flag clicked:\\n  move 10');
        update({value: '  call foo()'});
        instance._view.dispatch({selection: {anchor: 11}});
        insertNewlineAndIndent(instance._view);
        assert.equal(instance._view.state.doc.toString(), '  call foo(\\n  \\n  )',
            'paired brackets retain the original line indentation');
    `, {value: '', lang: 'pseudocode', highlightedLine: null});
});

test('BASIC, ASM, Pascal and plain text never inherit pseudocode colon indentation', () => {
    inEditor(`
        const {insertNewlineAndIndent} = gui('@codemirror/commands');
        for (const lang of ['basic', 'ack-basic', 'asm', 'pascal', 'logo', 'modula2', 'unknown']) {
            const source = lang + '_label:';
            update({lang, value: source});
            const view = instance._view;
            view.dispatch({selection: {anchor: view.state.doc.length}});
            insertNewlineAndIndent(view);
            assert.equal(view.state.doc.toString(), source + '\\n', lang);
        }
    `, {value: '', lang: 'pseudocode', highlightedLine: null});
});

test('switching languages preserves source, selection, breakpoints and undo history', () => {
    inEditor(`
        const {insertNewlineAndIndent, undo, undoDepth} = gui('@codemirror/commands');
        update({breakpoints: [2], onBreakpointsChange () {}});
        const view = instance._view;
        view.dispatch({changes: {from: view.state.doc.length, insert: '!'},
            selection: {anchor: 4, head: 8}, userEvent: 'input.type'});
        const text = view.state.doc.toString();
        const depth = undoDepth(view.state);
        for (const lang of ['basic', 'asm', 'pascal', 'unknown', 'pseudocode']) {
            instance.setHighlightedLine(2);
            update({lang});
            assert.equal(view.state.doc.toString(), text, lang);
            assert.equal(view.state.selection.main.anchor, 4, lang);
            assert.equal(view.state.selection.main.head, 8, lang);
            assert.deepEqual(instance.getBreakpoints(), [2], lang);
            assert.equal(undoDepth(view.state), depth, lang);
            assert.deepEqual(highlighted(), [], 'a language change invalidates the old pause position');
        }
        view.dispatch({selection: {anchor: view.state.doc.line(1).to}});
        insertNewlineAndIndent(view);
        assert.equal(view.state.doc.toString(), 'WHEN flag clicked:\\n  \\nmove 10!');
        assert.deepEqual(instance.getBreakpoints(), [3]);
        assert.equal(undo(view), true);
        assert.equal(view.state.doc.toString(), text);
        assert.deepEqual(instance.getBreakpoints(), [2]);
    `, {value: 'WHEN flag clicked:\nmove 10', lang: 'pseudocode', highlightedLine: null});
});

test('the deferred Python grammar retains its own indentation', () => {
    inEditor(`
        await new Promise(setImmediate);
        const {insertNewlineAndIndent} = gui('@codemirror/commands');
        const view = instance._view;
        view.dispatch({selection: {anchor: view.state.doc.length}});
        insertNewlineAndIndent(view);
        assert.equal(view.state.doc.toString(), 'if True:\\n  ');
    `, {value: 'if True:', lang: 'python', highlightedLine: null});
});

test('pasting a newline into pseudocode preserves the pasted text exactly', () => {
    inEditor(`
        const view = instance._view;
        view.dispatch({changes: {from: view.state.doc.length, insert: '\\n'}, userEvent: 'input.paste'});
        assert.equal(view.state.doc.toString(), 'WHEN flag clicked:\\n');
        assert.deepEqual(changes, ['WHEN flag clicked:\\n']);
    `, {value: 'WHEN flag clicked:', lang: 'pseudocode', highlightedLine: null});
});

test('native diagnostics navigate exact ranges independently of paused lines, breakpoints and history', () => {
    inEditor(`
        const {diagnosticCount, forEachDiagnostic} = gui('@codemirror/lint');
        const {undoDepth, redoDepth} = gui('@codemirror/commands');
        const problem = {id: 'bad-word', sourceIdentity: 'first:1', language: 'basic',
            producer: 'crispbasic-compiler', severity: 'error', message: 'Unknown statement', from: 8, to: 13};
        update({diagnostics: [problem], breakpoints: [1], onBreakpointsChange () {}});
        const view = instance._view;
        // jsdom 9 does not treat contenteditable as focusable by default.
        // The real-browser proof uses the unmodified shipping DOM.
        view.contentDOM.tabIndex = 0;
        const before = {text: view.state.doc.toString(), undo: undoDepth(view.state), redo: redoDepth(view.state)};
        assert.equal(diagnosticCount(view.state), 1);
        const actual = [];
        forEachDiagnostic(view.state, (row, from, to) => actual.push({message: row.message, from, to}));
        assert.deepEqual(actual, [{message: 'Unknown statement', from: 8, to: 13}]);
        assert.equal(app.querySelector('.cm-lintRange-error').textContent, 'three');
        assert.ok(app.querySelector('.cm-lint-marker-error'));
        assert.equal(instance.revealDiagnostic(problem), true);
        assert.deepEqual([view.state.selection.main.from, view.state.selection.main.to], [8, 13]);
        assert.equal(document.activeElement === view.contentDOM, true, 'navigation focuses the source editor');
        assert.deepEqual(highlighted(), ['two'], 'error navigation must not become a paused execution location');
        assert.deepEqual(instance.getBreakpoints(), [1]);
        assert.deepEqual({text: view.state.doc.toString(), undo: undoDepth(view.state), redo: redoDepth(view.state)}, before);
        update({diagnostics: []});
        assert.equal(diagnosticCount(view.state), 0);
        assert.deepEqual(highlighted(), ['two']);
        assert.equal(instance.revealDiagnostic(problem), false, 'a removed result is not navigable');
    `);
});

test('editing clears diagnostics in the editing transaction and undo cannot revive obsolete batches', () => {
    inEditor(`
        const {diagnosticCount} = gui('@codemirror/lint');
        const {undo, undoDepth} = gui('@codemirror/commands');
        const {StateEffect} = gui('@codemirror/state');
        const {EditorView} = gui('@codemirror/view');
        const problem = {sourceIdentity: 'first:1', message: 'Bad statement', severity: 'error', from: 4, to: 7};
        const batch = [problem];
        update({diagnostics: batch});
        const view = instance._view;
        const updates = [];
        view.dispatch({effects: StateEffect.appendConfig.of(EditorView.updateListener.of(value => updates.push(value)))});
        updates.length = 0;
        view.dispatch({changes: {from: 0, insert: 'X'}, userEvent: 'input.type'});
        assert.equal(updates.length, 1, 'clearing lint must not dispatch another transaction');
        assert.equal(updates[0].transactions.length, 1);
        assert.equal(diagnosticCount(updates[0].state), 0, 'the same update already has no stale markers');
        assert.equal(undoDepth(view.state), 1);
        assert.equal(instance.revealDiagnostic(problem), false);
        assert.equal(undo(view), true);
        assert.equal(view.state.doc.toString(), 'one\\ntwo\\nthree');
        assert.equal(diagnosticCount(view.state), 0);
        update({diagnostics: undefined});
        update({diagnostics: batch});
        assert.equal(diagnosticCount(view.state), 0, 'an unrelated rerender cannot republish the invalidated array');
        update({diagnostics: [...batch]});
        assert.equal(diagnosticCount(view.state), 0, 'copying the array cannot revive the same obsolete rows');
        const fresh = {...problem, id: 'checked-again'};
        update({diagnostics: [fresh]});
        assert.equal(diagnosticCount(view.state), 1, 'a fresh result for the current source can be published');
        assert.equal(instance.revealDiagnostic(fresh), true);
    `, {highlightedLine: null});
});

test('source and language changes reject stale diagnostics but accept a new replacement result', () => {
    inEditor(`
        const {diagnosticCount} = gui('@codemirror/lint');
        const old = {sourceIdentity: 'first:1', language: 'basic', message: 'Old result', from: 4, to: 7};
        const batch = [old];
        update({diagnostics: batch});
        update({lang: 'asm'});
        assert.equal(diagnosticCount(instance._view.state), 0);
        assert.equal(instance.revealDiagnostic(old), false);
        update({lang: 'basic', diagnostics: [...batch]});
        assert.equal(diagnosticCount(instance._view.state), 0);
        const next = {sourceIdentity: 'replacement:1', language: 'python', message: 'Fresh result', from: 0, to: 3};
        update({value: 'bad\\npass', sourceIdentity: 'replacement:1', lang: 'python', diagnostics: [next]});
        assert.equal(diagnosticCount(instance._view.state), 1,
            'replacing the source and publishing its result together must not invalidate the new batch');
        assert.equal(instance.revealDiagnostic(next), true);
        assert.equal(instance._view.state.sliceDoc(0, 3), 'bad');
        update({sourceIdentity: 'replacement:2', diagnostics: [{...next}]});
        assert.equal(diagnosticCount(instance._view.state), 0, 'the old source identity is not current');
    `);
});

test('diagnostic ranges are validated and navigation remains available in a read-only visible editor', () => {
    inEditor(`
        const {diagnosticCount} = gui('@codemirror/lint');
        const base = {sourceIdentity: 'first:1', message: 'Point location', from: 7, to: 7};
        const invalid = [
            {from: null, to: null}, {from: -1}, {to: 99}, {from: 9, to: 8}, {from: '4'},
            {to: NaN}, {from: Infinity}, {sourceIdentity: 'old'}, {sourceIdentity: undefined}, {language: 'python'}
        ].map(patch => ({...base, ...patch}));
        update({diagnostics: [...invalid, base], readOnly: true});
        const view = instance._view;
        assert.equal(diagnosticCount(view.state), 1, 'only a current bounded UTF-16 range reaches native lint');
        for (const problem of invalid) assert.equal(instance.revealDiagnostic(problem), false);
        assert.equal(instance.revealDiagnostic({...base}), false, 'an unpublished object cannot claim a current range');
        assert.equal(instance.revealDiagnostic(base), true);
        assert.equal(view.state.selection.main.head, 7);
        assert.ok(app.querySelector('.cm-lintPoint-error'));
        view.dispatch({selection: {anchor: 0}});
        update({isVisible: false});
        assert.equal(instance.revealDiagnostic(base), false);
        assert.equal(view.state.selection.main.head, 0, 'a hidden editor keeps its selection');
        update({isVisible: true});
        assert.equal(instance.revealDiagnostic(base), true);
    `);
});

const javascriptServiceProps = {lang: 'javascript', value: 'console.lo', highlightedLine: null,
    languageServiceContext: {language: 'javascript', runtime: 'javascript-console', profile: 'classic', environment: 'console'}};

test('language completion inserts one undoable edit and stale retained options cannot edit a new revision', () => {
    inEditor(`
        const {CompletionContext} = gui('@codemirror/autocomplete');
        const {undo, undoDepth} = gui('@codemirror/commands');
        const service = instance._editorServices;
        service.session._loadProvider = async () => ({id: 'test-console', capabilities: ['completion'],
            completion: context => ({from: 8, to: context.source.length,
                options: [{label: 'log', type: 'function', detail: 'console.log(...values)'}]})});
        const view = instance._view;
        view.dispatch({selection: {anchor: view.state.doc.length}});
        const result = await service.completeSource(new CompletionContext(view.state, 10, true, view));
        assert.ok(result);
        const option = result.options[0];
        option.apply(view, option, result.from, result.to);
        assert.equal(view.state.doc.toString(), 'console.log');
        assert.equal(undoDepth(view.state), 1);
        assert.equal(changes.at(-1), 'console.log');
        undo(view);
        assert.equal(view.state.doc.toString(), 'console.lo');
        option.apply(view, option, result.from, result.to);
        assert.equal(view.state.doc.toString(), 'console.lo', 'undo does not revive an accepted option');
        const fresh = await service.completeSource(new CompletionContext(view.state, 10, true, view));
        update({languageServiceContext: {...props.languageServiceContext, profile: 'owned-console-v1'}});
        fresh.options[0].apply(view, fresh.options[0], fresh.from, fresh.to);
        assert.equal(view.state.doc.toString(), 'console.lo', 'same-text profile replacement invalidates acceptance');
    `, javascriptServiceProps);
});

test('pending completion rejects edit-and-undo, cursor movement, read-only and hidden editors', () => {
    inEditor(`
        const {CompletionContext} = gui('@codemirror/autocomplete');
        const {undo} = gui('@codemirror/commands');
        const service = instance._editorServices, view = instance._view;
        let release, started;
        const waitStarted = () => new Promise(resolve => { started = resolve; });
        service.session._loadProvider = async () => ({id: 'test-console', capabilities: ['completion'],
            completion: context => { started(); return new Promise(resolve => {
                release = () => resolve({from: 8, to: context.source.length, options: [{label: 'log'}]});
            }); }});
        view.dispatch({selection: {anchor: 10}});
        let began = waitStarted();
        let pending = service.completeSource(new CompletionContext(view.state, 10, true, view));
        await began;
        view.dispatch({changes: {from: 10, insert: 'g'}, userEvent: 'input.type'});
        undo(view);
        release();
        assert.equal(await pending, null, 'identical restored source still has a newer edit revision');
        began = waitStarted();
        pending = service.completeSource(new CompletionContext(view.state, 10, true, view));
        await began;
        view.dispatch({selection: {anchor: 0}});
        view.dispatch({selection: {anchor: 10}});
        release();
        assert.equal(await pending, null, 'a move away and back invalidates a cursor-bound request');
        began = waitStarted();
        pending = service.completeSource(new CompletionContext(view.state, 10, true, view));
        await began;
        update({readOnly: true});
        release();
        assert.equal(await pending, null, 'read-only changes reject a pending completion too');
        update({readOnly: false});
        began = waitStarted();
        pending = service.completeSource(new CompletionContext(view.state, 10, true, view));
        await began;
        update({isVisible: false});
        release();
        assert.equal(await pending, null);
        assert.equal(instance.runCommand('complete'), false);
        update({isVisible: true, readOnly: true});
        assert.equal(await service.completeSource(new CompletionContext(view.state, 10, true, view)), null);
        assert.equal(instance.runCommand('complete'), false);
        update({readOnly: false});
        began = waitStarted();
        pending = service.completeSource(new CompletionContext(view.state, 10, true, view));
        await began;
        ReactDOM.unmountComponentAtNode(app);
        release();
        assert.equal(await pending, null, 'unmount cannot publish or edit a disposed editor');
    `, javascriptServiceProps);
});

test('outline navigation and symbol help keep source, history, diagnostics and the paused line intact', () => {
    inEditor(`
        const {undoDepth} = gui('@codemirror/commands');
        const {diagnosticCount} = gui('@codemirror/lint');
        const service = instance._editorServices, view = instance._view;
        service.session._loadProvider = async () => ({id: 'test-console',
            capabilities: ['outline', 'definition', 'hover', 'signature'],
            outline: () => [{name: 'twice', kind: 'function', from: 9, to: 14, detail: 'twice(value)'}],
            definition: () => ({name: 'twice', kind: 'function', from: 9, to: 14}),
            hover: () => ({from: 43, to: 48, signature: 'twice(value)', text: 'Local function.'}),
            signature: () => ({from: 43, to: 48, label: 'twice(value)', parameters: ['value'],
                activeParameter: 0, text: 'Local function.'})});
        const problem = {sourceIdentity: props.sourceIdentity, language: 'javascript', from: 0, to: 8,
            severity: 'warning', message: 'A current diagnostic.'};
        update({diagnostics: [problem], breakpoints: [2], onBreakpointsChange () {}});
        const original = view.state.doc.toString(), depth = undoDepth(view.state);
        assert.equal(instance.runCommand('outline'), true);
        await until(() => service.read().outline);
        await settle();
        const reply = service.read().outline, row = reply.value[0];
        const link = app.querySelector('[data-testid="bw-code-outline-symbol"]');
        assert.ok(link && link.tagName === 'BUTTON');
        assert.match(link.textContent, /twice.*Line 1/);
        assert.equal(service.reveal(reply, row), true);
        assert.equal(view.state.sliceDoc(view.state.selection.main.from, view.state.selection.main.to), 'twice');
        view.dispatch({selection: {anchor: 46}});
        await service.requestAtCursor('signature');
        await settle();
        const help = app.querySelector('[data-testid="bw-code-language-help"]');
        assert.ok(help);
        assert.match(help.textContent, /twice\\(value\\).*Parameter 1: value/);
        assert.equal(help.getAttribute('data-active-parameter'), '0');
        await service.requestAtCursor('definition');
        assert.equal(view.state.selection.main.from, 9);
        assert.equal(view.state.selection.main.to, 14);
        assert.equal(view.state.doc.toString(), original);
        assert.equal(undoDepth(view.state), depth);
        assert.deepEqual(instance.getBreakpoints(), [2]);
        assert.equal(diagnosticCount(view.state), 1);
        assert.deepEqual(highlighted(), ['twice(21);']);
        update({sourceIdentity: 'different-document', diagnostics: []});
        assert.equal(service.reveal(reply, row), false, 'a retained outline row cannot navigate another document');
        assert.equal(service.read().help, null);
    `, {...javascriptServiceProps, value: 'function twice(value) { return value * 2; }\ntwice(21);', highlightedLine: 2});
});

test('hover creation and unavailable routes reject old language results without loading a provider', () => {
    inEditor(`
        const service = instance._editorServices, view = instance._view;
        let loads = 0;
        service.session._loadProvider = async () => { loads++; return {id: 'test-console', capabilities: ['hover'],
            hover: () => ({from: 0, to: 7, signature: 'console', text: 'Console output.'})}; };
        const tooltip = await service.hover(view, 3, 1);
        assert.ok(tooltip);
        assert.match(tooltip.create().dom.textContent, /Console output/);
        update({languageServiceContext: {...props.languageServiceContext, runtime: null}});
        assert.equal(tooltip.create().dom.textContent, '', 'late tooltip creation cannot show another runtime');
        assert.equal(await service.hover(view, 3, 1), null);
        assert.equal(instance.runCommand('outline'), false);
        assert.equal(instance.runCommand('symbol-info'), false);
        assert.equal(app.querySelector('[data-testid="bw-code-language-tools"]'), null);
        assert.equal(loads, 1, 'unsupported routes do not load a service');
        update({lang: 'python', languageServiceContext: {...props.languageServiceContext, runtime: 'javascript-console'}});
        assert.equal(instance.runCommand('complete'), false);
        assert.equal(loads, 1);
    `, javascriptServiceProps);
});

test('language service failures preserve the source, show a retry hint and clear on source replacement', () => {
    inEditor(`
        const service = instance._editorServices, view = instance._view;
        view.dispatch({selection: {anchor: 3}});
        service.session._loadProvider = async () => { throw new Error('Optional chunk unavailable'); };
        await service.requestAtCursor('hover');
        await settle();
        assert.match(app.querySelector('[data-testid="bw-code-language-help"]').textContent,
            /Code assistance is unavailable. Try again./);
        assert.equal(view.state.doc.toString(), 'console.lo');
        update({sourceIdentity: 'replacement'});
        assert.equal(service.read().status, '');
        service.session._loadProvider = async () => ({id: 'test-console', capabilities: ['hover'],
            hover: () => ({from: 0, to: 7, signature: 'console', text: 'Console output.'})});
        await service.requestAtCursor('hover');
        await settle();
        assert.match(app.querySelector('[data-testid="bw-code-language-help"]').textContent, /Console output/);
        assert.equal(service.read().status, '');
    `, javascriptServiceProps);
});

test('automatic completion survives controlled parent revisions and Enter uses the completion keymap', () => {
    inEditor(`
        const editorErrors = [];
        console.error = (...parts) => editorErrors.push(parts.map(String).join(' '));
        const {currentCompletions, completionStatus} = gui('@codemirror/autocomplete');
        const {runScopeHandlers} = gui('@codemirror/view');
        const service = instance._editorServices, view = instance._view;
        service.session._loadProvider = async () => ({id: 'test-console', capabilities: ['completion'],
            completion: context => ({from: 8, to: context.source.length, options: [{label: 'log'}]})});
        let revision = 0;
        update({onChange: value => { changes.push(value); update({value, sourceIdentity: 'controlled-' + ++revision}); }});
        view.dispatch({selection: {anchor: view.state.doc.length}});
        view.dispatch({changes: {from: 9, insert: 'o'}, selection: {anchor: 10}, userEvent: 'input.type'});
        await until(() => currentCompletions(view.state).some(option => option.label === 'log'));
        assert.equal(completionStatus(view.state), 'active');
        await new Promise(resolve => setTimeout(resolve, 100));
        const event = new window.KeyboardEvent('keydown', {key: 'Enter', keyCode: 13, bubbles: true});
        assert.equal(runScopeHandlers(view, event, 'editor'), true);
        assert.equal(view.state.doc.toString(), 'console.log', 'Enter accepts rather than inserting a newline');
        assert.equal(changes.at(-1), 'console.log');
        assert.deepEqual(editorErrors, [], 'controlled callbacks cannot cause reentrant editor exceptions');
    `, {...javascriptServiceProps, value: 'console.l'});
});

test('same-language profile switches install and remove the mixed 6502 grammar and provider together', () => {
    inEditor(`
        const {CompletionContext} = gui('@codemirror/autocomplete');
        const {language} = gui('@codemirror/language');
        const {undo, undoDepth} = gui('@codemirror/commands');
        const view = instance._view, service = instance._editorServices;
        const grammar = () => view.state.facet(language)?.name;
        const ordinary = grammar();
        const context = {language: 'basic', runtime: 'bbc6502', profile: 'bbc6502'};
        const cursor = props.value.indexOf('LD') + 2;
        view.dispatch({selection: {anchor: cursor}});
        assert.equal(instance.runCommand('complete'), false);
        update({languageServiceContext: context});
        await until(() => grammar() === 'bbc6502');
        const completion = () => service.completeSource(new CompletionContext(view.state, cursor, true, view));
        const result = await completion();
        assert.ok(result);
        const option = result.options.find(row => row.label === 'LDA');
        option.apply(view, option, result.from, result.to);
        assert.equal(view.state.doc.toString(), props.value.replace('LD', 'LDA'));
        assert.equal(undoDepth(view.state), 1);
        undo(view);
        assert.equal(view.state.doc.toString(), props.value);
        view.dispatch({selection: {anchor: props.value.length}});
        assert.equal(await service.requestAtCursor('definition'), true);
        const selection = view.state.selection.main;
        assert.equal(view.state.sliceDoc(selection.from, selection.to), '.entry');
        view.dispatch({selection: {anchor: cursor}});
        const pending = await completion();
        update({languageServiceContext: {...context, profile: 'basic'}});
        assert.equal(grammar(), ordinary);
        assert.equal(instance.runCommand('complete'), false);
        pending.options[0].apply(view, pending.options[0], pending.from, pending.to);
        assert.equal(view.state.doc.toString(), props.value);
        assert.equal(view.state.selection.main.head, cursor);
        assert.equal(undoDepth(view.state), 0);
        update({languageServiceContext: context});
        update({languageServiceContext: null});
        await settle();
        assert.equal(grammar(), ordinary, 'a late 6502 import cannot take over a different BASIC profile');
    `, {value: '[.entry LD #42:RTS]\nCALL entry', lang: 'basic', highlightedLine: null});
});

test('switching processor on unchanged source invalidates a pending W65C02 completion', () => {
    inEditor(`
        const {CompletionContext} = gui('@codemirror/autocomplete');
        const {language} = gui('@codemirror/language');
        const view = instance._view, service = instance._editorServices;
        const switchCpu = async profile => {
            update({languageServiceContext: {language: 'basic', runtime: profile, profile}});
            await until(() => view.state.facet(language)?.name === profile);
        };
        const cursor = props.value.indexOf('ST') + 2;
        view.dispatch({selection: {anchor: cursor}});
        const complete = () => service.completeSource(new CompletionContext(view.state, cursor, true, view));
        await switchCpu('bbcw65c02');
        const pending = await complete();
        const stz = pending.options.find(option => option.label === 'STZ');
        assert.ok(stz);
        await switchCpu('bbc6502');
        assert.ok(!(await complete()).options.some(option => option.label === 'STZ'));
        stz.apply(view, stz, pending.from, pending.to);
        assert.equal(view.state.doc.toString(), props.value);
        await switchCpu('bbcw65c02');
        const current = await complete();
        const replacement = current.options.find(option => option.label === 'STZ');
        replacement.apply(view, replacement, current.from, current.to);
        assert.equal(view.state.doc.toString(), props.value.replace('ST ', 'STZ '));
    `, {value: '[.entry ST &70:RTS]\nCALL entry', lang: 'basic', highlightedLine: null});
});

test('Clang F12, local inspection, back and forward preserve CodeMirror undo and reject late navigation', () => {
    inEditor(`
        const {undoDepth} = gui('@codemirror/commands');
        const view = instance._view, service = instance._editorServices;
        const element = id => app.querySelector('[data-testid="bw-code-' + id + '"]');
        assert.equal(element('definition'), null, 'released adapter still has signature help only');
        assert.equal(element('inspect'), null);
        const context = {...props.languageServiceContext, llvmManifest: 'a'.repeat(64), llvmNavigation: true};
        update({languageServiceContext: context});
        await until(() => element('inspect'));
        const body = '/* ' + 'x'.repeat(64) + ' */ int scale(int n){return n*7;}';
        const file = new File([body], 'calc.c');
        const token = body.indexOf('scale');
        const here = {from: 4, to: 9, name: 'scale', kind: 'FunctionDecl'};
        const there = {...here, file: 'calc.c', from: token, to: token + 5};
        let resolve;
        let definition = () => here;
        service.session._loadProvider = async () => ({capabilities: ['definition', 'hover'],
            definition: context => definition(context),
            hover: () => ({from: 4, to: 9, signature: 'scale · int (int)', text: 'FunctionDecl · calc.h:1'})});
        const tooltip = await service.hover(view, 9, -1);
        assert.match(tooltip.create().dom.textContent, /calc.h:1/);
        view.dispatch({selection: {anchor: 6}});
        assert.equal(tooltip.create().dom.textContent, '', 'a delayed tooltip cannot cross a selection change');
        await service.requestAtCursor('hover');
        await until(() => element('language-help'));
        assert.match(element('language-help').textContent, /int \\(int\\)/);
        assert.equal(await service.requestAtCursor('definition'), true);
        assert.equal(view.state.sliceDoc(view.state.selection.main.from, view.state.selection.main.to), 'scale');
        assert.ok(instance.runCommand('definition-back'));
        assert.equal(view.state.selection.main.head, 6);
        assert.ok(await service.inspect([file]));
        assert.ok(!instance.runCommand('definition-forward'), 'changing inspected sources clears history');
        definition = context => { assert.equal(context.inspectionFiles['calc.c'], body); return there; };
        assert.equal(await service.requestAtCursor('definition'), true);
        await until(() => element('definition-preview'));
        assert.equal(element('definition-preview').querySelector('mark').textContent, 'scale');
        assert.equal(view.state.doc.toString(), props.value);
        assert.ok(instance.runCommand('definition-back'));
        await until(() => !element('definition-preview'));
        assert.equal(view.state.selection.main.head, 6);
        assert.ok(instance.runCommand('definition-forward'));
        await until(() => element('definition-preview'));
        assert.equal(undoDepth(view.state), 0);
        assert.ok(instance.runCommand('definition-back'));
        definition = () => new Promise(done => { resolve = done; });
        const pending = service.requestAtCursor('definition');
        await until(() => resolve);
        view.dispatch({selection: {anchor: 7}});
        view.dispatch({selection: {anchor: 6}});
        resolve(there);
        assert.equal(await pending, false, 'moving the cursor away and back invalidates the reply');
        view.dispatch({changes: {from: 0, insert: ' '}});
        await settle();
        assert.equal(service.context().inspectionFiles, undefined);
        assert.equal(instance.runCommand('definition-forward'), false);
        const loading = service.inspect([file]);
        update({languageServiceContext: {...context, profile: 'wasm32-wasi-console'}});
        assert.equal(await loading, false);
        assert.equal(service.context().inspectionFiles, undefined);
        assert.equal(element('definition-preview'), null);
    `, {lang: 'c', value: 'int scale(int);', sourceIdentity: 'c:1', highlightedLine: null,
        languageServiceContext: {language: 'c', runtime: 'crispllvm', profile: 'wasm32-freestanding', llvmSignature: true}});
});

test('editor assertion failures remain visible while a scenario captures console.error', () => {
    assert.throws(() => inEditor(`
        console.error = () => {};
        assert.equal('actual', 'expected', 'editor failure reporting control');
    `), /editor failure reporting control/);
});

test('controlled source callbacks preserve current diagnostics, pause markers and undo', () => {
    inEditor(`
        const editorErrors = [];
        console.error = (...parts) => editorErrors.push(parts.map(String).join(' '));
        const {diagnosticCount, forEachDiagnostic} = gui('@codemirror/lint');
        const {undo, undoDepth} = gui('@codemirror/commands');
        const {EditorState, StateEffect} = gui('@codemirror/state');
        const {EditorView} = gui('@codemirror/view');
        const view = instance._view;
        const edits = [];
        view.dispatch({effects: StateEffect.appendConfig.of(EditorView.updateListener.of(value => {
            if (value.docChanged) edits.push(value);
        }))});
        const old = {sourceIdentity: props.sourceIdentity, language: 'basic',
            message: 'Old result', from: 4, to: 7};
        const fresh = {sourceIdentity: 'edited:1', language: 'basic',
            message: 'Current result', from: 5, to: 8};
        update({diagnostics: [old], breakpoints: [2], onBreakpointsChange () {}});
        update({onChange: value => {
            changes.push(value);
            update({value, sourceIdentity: 'edited:1', diagnostics: [fresh], readOnly: true});
            // A second parent render must retain the first source transition.
            update({highlightedLine: 3});
        }});
        view.dispatch({changes: {from: 0, insert: 'X'}, userEvent: 'input.type'});
        assert.equal(edits.length, 1, 'controlled callbacks do not cause another source edit');
        assert.equal(diagnosticCount(edits[0].state), 0, 'old diagnostics clear in the editing transaction');
        assert.equal(instance.revealDiagnostic(old), false, 'old navigation retires immediately');
        await settle();
        assert.deepEqual(editorErrors, [], 'controlled callbacks cannot raise editor exceptions');
        assert.equal(view.state.doc.toString(), 'Xone\\ntwo\\nthree');
        assert.deepEqual(changes, ['Xone\\ntwo\\nthree']);
        assert.equal(undoDepth(view.state), 1);
        assert.deepEqual(instance.getBreakpoints(), [2]);
        assert.deepEqual(highlighted(), ['three'], 'the new controlled pause location is applied');
        assert.equal(view.state.facet(EditorState.readOnly), true);
        const actual = [];
        forEachDiagnostic(view.state, (row, from, to) => actual.push({message: row.message, from, to}));
        assert.deepEqual(actual, [{message: 'Current result', from: 5, to: 8}]);
        assert.equal(instance.revealDiagnostic(fresh), true);
        update({readOnly: false, onChange: value => changes.push(value)});
        assert.equal(undo(view), true);
        assert.equal(view.state.doc.toString(), 'one\\ntwo\\nthree');
        assert.equal(diagnosticCount(view.state), 0);
        assert.deepEqual(highlighted(), []);
    `);
});
