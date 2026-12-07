// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const guiRoot = process.env.BW_INTEGRATED_ROOT || resolve(root, 'packages/scratch-gui');

// Render the shipping React component and real CodeMirror state/view in a DOM
// host. Grammar loading and the app's global undo registry are the independent
// boundary doubles. Legacy jsdom keeps a timer alive, so bound each host in a
// child process and close it explicitly after the synchronous assertions.
function inEditor (assertions) {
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
            const code = gui('@babel/core').transformSync(readFileSync(editorPath, 'utf8'), {
                filename: 'codemirror-editor.jsx', babelrc: false, configFile: false,
                presets: [gui.resolve('@babel/preset-react')],
                plugins: [gui.resolve('@babel/plugin-transform-modules-commonjs')]
            }).code;
            const module = {exports: {}};
            new Function('require', 'module', 'exports', code)(name => {
                if (name === './code-editor-state.js') return state;
                if (name === './latest-language-request.js') return {__esModule: true, default: request.default};
                if (name === './codemirror-languages.js') return {
                    immediateCodeMirrorLanguage: () => [], loadDeferredCodeMirrorLanguage: async () => [],
                    plainTextLanguage: []
                };
                if (name === './global-undo.js') return {activateUndoSurface () {}, notifyUndoState () {},
                    registerUndoSurface: () => () => {}};
                return gui(name);
            }, module, module.exports);
            const Component = module.exports.default;
            const positions = [], changes = [];
            let instance;
            let props = {value: 'one\\ntwo\\nthree', lang: 'basic', isVisible: true,
                sourceIdentity: 'first:1', highlightedLine: 2,
                onChange: text => changes.push(text), onCursorChange: value => positions.push(value)};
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
        })().catch(error => { console.error(error); process.exit(1); });
    `;
    try { execFileSync(process.execPath, ['-e', script], {timeout: 30000, stdio: 'pipe'}); }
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
