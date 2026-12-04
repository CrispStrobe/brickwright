/**
 * CodeMirror 6 React wrapper for BrickWright's Code tab.
 *
 * Lazy-loaded via React.lazy() in pseudocode-importer.jsx so blocks-only
 * users never download the ~200 KB CM chunk.
 *
 * Design:
 * - CM6 is uncontrolled internally; we sync external `value` changes via
 *   dispatch and prevent feedback loops with an `_updating` flag.
 * - Controlled `highlightedLine` and imperative `setHighlightedLine(n)` for
 *   debugger positions. Edits/source replacement clear stale decorations.
 * - `onCursorChange` reports 1-based source positions; `runCommand` exposes
 *   the editor's existing search/navigation commands to the IDE toolbar.
 * - Theme follows `bw-circuit-theme` localStorage (light/dark).
 * - Language modes switch when the `lang` prop changes.
 * - Auto-indent rule: increase indent after lines ending with a colon
 *   (pseudocode structural pattern).
 */
import React from 'react';
import PropTypes from 'prop-types';

import {EditorView, keymap, lineNumbers, highlightActiveLine, highlightSpecialChars,
    drawSelection, rectangularSelection} from '@codemirror/view';
import {EditorState, Compartment} from '@codemirror/state';
import {defaultKeymap, indentWithTab, history, historyKeymap, undo, redo, selectAll, undoDepth, redoDepth} from '@codemirror/commands';
import {searchKeymap, openSearchPanel, gotoLine} from '@codemirror/search';
import {bracketMatching} from '@codemirror/language';
import {closeBrackets, closeBracketsKeymap} from '@codemirror/autocomplete';
import {indentOnInput, foldGutter, syntaxHighlighting, defaultHighlightStyle,
    indentUnit, LanguageSupport} from '@codemirror/language';
import {oneDark} from '@codemirror/theme-one-dark';

import LatestLanguageRequest from './latest-language-request.js';
import {
    immediateCodeMirrorLanguage,
    loadDeferredCodeMirrorLanguage,
    plainTextLanguage
} from './codemirror-languages.js';
import {Decoration, ViewPlugin, gutter, GutterMarker} from '@codemirror/view';
import {StateField, StateEffect, RangeSet} from '@codemirror/state';
import {activateUndoSurface, notifyUndoState, registerUndoSurface} from './global-undo.js';
import {validCodeEditorLine, codeEditorPosition, sameCodeEditorPosition} from './code-editor-state.js';

// ── Highlighted-line decoration (for debugger) ─────────────────────
const setHighlightEffect = StateEffect.define();

const highlightedLineField = StateField.define({
    create: () => Decoration.none,
    update (decos, tr) {
        // A position describes the source that ran. Mapping it through an edit
        // would imply that an unexecuted revision is stopped at that new line.
        if (tr.docChanged) decos = Decoration.none;
        for (const e of tr.effects) {
            if (e.is(setHighlightEffect)) {
                const lineNumber = validCodeEditorLine(e.value, tr.state.doc.lines);
                if (lineNumber === null) return Decoration.none;
                const line = tr.state.doc.line(lineNumber);
                const deco = Decoration.line({class: 'cm-bw-highlighted-line'}).range(line.from);
                return Decoration.set([deco]);
            }
        }
        return decos;
    },
    provide: f => EditorView.decorations.from(f)
});

// ── Source breakpoints (gutter) ───────────────────────────────────
// Positions map through edits like any document range, so a breakpoint stays
// on its statement while lines are inserted above it. Whether a line actually
// BINDS in the running image is the debug session's answer, shown per marker.
const setBreakpointsEffect = StateEffect.define();
const toggleBreakpointEffect = StateEffect.define();
const setBindingsEffect = StateEffect.define();

class BreakpointMarker extends GutterMarker {
    constructor (status, title) {
        super();
        this.status = status;
        this.title = title;
    }
    eq (other) { return other.status === this.status && other.title === this.title; }
    toDOM () {
        const dot = document.createElement('span');
        dot.className = `cm-bw-breakpoint cm-bw-breakpoint-${this.status}`;
        dot.textContent = '●';
        dot.title = this.title;
        dot.setAttribute('data-breakpoint-status', this.status);
        return dot;
    }
}
const plainBreakpoint = new BreakpointMarker('requested', 'Breakpoint');
// Sizes the gutter; CodeMirror renders it hidden. Not a breakpoint.
class BreakpointSpacer extends GutterMarker {
    toDOM () {
        const spacer = document.createElement('span');
        spacer.className = 'cm-bw-breakpoint-spacer';
        spacer.textContent = '●';
        return spacer;
    }
}

const breakpointLines = state => {
    const lines = [];
    const field = state.field(breakpointField, false);
    if (!field) return lines;
    for (let cursor = field.iter(); cursor.value; cursor.next()) lines.push(state.doc.lineAt(cursor.from).number);
    return [...new Set(lines)];
};

const breakpointField = StateField.define({
    create: () => RangeSet.empty,
    update (set, tr) {
        set = set.map(tr.changes);
        for (const effect of tr.effects) {
            if (effect.is(setBreakpointsEffect)) {
                const ranges = effect.value
                    .map(line => validCodeEditorLine(line, tr.state.doc.lines))
                    .filter(line => line !== null)
                    .sort((a, b) => a - b)
                    .map(line => plainBreakpoint.range(tr.state.doc.line(line).from));
                set = RangeSet.of(ranges, true);
            } else if (effect.is(toggleBreakpointEffect)) {
                const from = tr.state.doc.lineAt(effect.value).from;
                let present = false;
                set.between(from, from, () => { present = true; });
                set = present ? set.update({filter: start => start !== from}) :
                    set.update({add: [plainBreakpoint.range(from)], sort: true});
            }
        }
        return set;
    }
});

// line -> {status, line} from the session's binding report.
const bindingField = StateField.define({
    create: () => new Map(),
    update (value, tr) {
        if (tr.docChanged) value = new Map();
        for (const effect of tr.effects) if (effect.is(setBindingsEffect)) value = effect.value;
        return value;
    }
});

const BINDING_TITLES = {
    bound: () => 'Breakpoint (bound in the running program)',
    adjusted: binding => `Breakpoint: this line has no code; it stops at line ${binding.line}`,
    unbound: () => 'Breakpoint: no code in the running program for this line',
    refused: binding => `Breakpoint refused: ${binding.reason || 'the machine has no free breakpoint'}`
};

const breakpointGutter = gutter({
    class: 'cm-bw-breakpoint-gutter',
    markers: view => {
        const bindings = view.state.field(bindingField);
        const ranges = [];
        for (let cursor = view.state.field(breakpointField).iter(); cursor.value; cursor.next()) {
            const line = view.state.doc.lineAt(cursor.from).number;
            const binding = bindings.get(line);
            ranges.push((binding && BINDING_TITLES[binding.status]
                ? new BreakpointMarker(binding.status, BINDING_TITLES[binding.status](binding))
                : plainBreakpoint).range(cursor.from));
        }
        return RangeSet.of(ranges, true);
    },
    initialSpacer: () => new BreakpointSpacer(),
    domEventHandlers: {
        mousedown (view, line) {
            view.dispatch({effects: toggleBreakpointEffect.of(line.from)});
            return true;
        }
    }
});

const toggleBreakpointAtCursor = view => {
    view.dispatch({effects: toggleBreakpointEffect.of(view.state.selection.main.head)});
    return true;
};

// ── Auto-indent after colon (pseudocode pattern) ──────────────────
// CM6 indentOnInput handles the re-indent on typing; this adds the
// "increase after colon" rule via a simple language data facet.
// We override indent for pseudocode: if the previous non-empty line
// ends with ":", indent one level deeper.
const pseudocodeIndent = EditorView.updateListener.of(update => {
    // Only act on user input that produces a newline
    if (!update.docChanged) return;
    for (const tr of update.transactions) {
        if (!tr.isUserEvent('input')) continue;
        tr.changes.iterChanges((fromA, toA, fromB, toB, inserted) => {
            const text = inserted.toString();
            if (text !== '\n' && text !== '\r\n') return;
            // Find the line we just left (the one before the cursor)
            const pos = fromB + text.length;
            const state = update.state;
            const curLine = state.doc.lineAt(pos);
            if (curLine.number <= 1) return;
            const prevLine = state.doc.line(curLine.number - 1);
            const prevText = prevLine.text;
            const prevIndent = prevText.match(/^(\s*)/)[1];
            const trimmed = prevText.trimEnd();
            if (trimmed.endsWith(':')) {
                const newIndent = prevIndent + '  ';
                // Only add indent if the current line doesn't already have it
                if (!curLine.text.startsWith(newIndent) || curLine.text === '') {
                    update.view.dispatch({
                        changes: {from: curLine.from, to: curLine.from + curLine.text.match(/^\s*/)[0].length, insert: newIndent}
                    });
                }
            }
        });
    }
});

// ── Theme styles ──────────────────────────────────────────────────
const bwLightTheme = EditorView.theme({
    // Fill the flex container so CM6's own scroller handles overflow
    '&': {fontSize: '13px', fontFamily: 'ui-monospace,SFMono-Regular,Menlo,monospace', height: '100%'},
    '.cm-scroller': {overflow: 'auto'},
    '.cm-content': {padding: '8px 0'},
    '.cm-gutters': {background: '#f8fafc', borderRight: '1px solid #e2e8f0', color: '#94a3b8'},
    '.cm-activeLine': {background: 'hsla(215, 100%, 95%, 0.5)'},
    '.cm-bw-highlighted-line': {background: 'hsla(45, 100%, 85%, 0.6)'},
    '.cm-bw-breakpoint-gutter .cm-gutterElement': {cursor: 'pointer', padding: '0 2px', minWidth: '14px'},
    '.cm-bw-breakpoint': {color: '#dc2626', fontSize: '11px', lineHeight: 'inherit'},
    '.cm-bw-breakpoint-requested': {color: '#f87171'},
    '.cm-bw-breakpoint-adjusted': {color: '#d97706'},
    '.cm-bw-breakpoint-unbound, .cm-bw-breakpoint-refused': {color: '#94a3b8'},
    '&.cm-focused': {outline: '2px solid #4c97ff'},
    '.cm-selectionBackground': {background: 'hsla(215, 100%, 85%, 0.4) !important'}
});

const bwDarkTheme = EditorView.theme({
    '.cm-bw-highlighted-line': {background: 'hsla(45, 80%, 30%, 0.5)'}
}, {dark: true});


class CodeMirrorEditor extends React.Component {
    constructor (props) {
        super(props);
        this._ref = React.createRef();
        this._view = null;
        this._updating = false; // prevent feedback loop
        this._langCompartment = new Compartment();
        this._themeCompartment = new Compartment();
        this._readOnlyCompartment = new Compartment();
        this._breakpointCompartment = new Compartment();
        this._onSettingsChange = this._onSettingsChange.bind(this);
        this._onMenuCommand = this._onMenuCommand.bind(this);
        this._languageRequest = new LatestLanguageRequest({
            getImmediate: immediateCodeMirrorLanguage,
            loadDeferred: loadDeferredCodeMirrorLanguage,
            fallback: plainTextLanguage,
            apply: extension => {
                if (!this._view) return;
                this._view.dispatch({
                    effects: this._langCompartment.reconfigure(extension)
                });
            },
            onError: (error, language) => {
                // Highlighting is optional. The editor stays usable as plain
                // text, and selecting the language again retries the chunk.
                console.warn(`CodeMirror ${language} grammar failed to load`, error);
            }
        });
    }

    componentDidMount () {
        const dark = this._isDark();
        const initialLanguage = immediateCodeMirrorLanguage(this.props.lang);
        const extensions = [
            breakpointField,
            bindingField,
            this._breakpointCompartment.of(this._breakpointExtensions()),
            lineNumbers(),
            highlightActiveLine(),
            highlightSpecialChars(),
            history(),
            drawSelection(),
            rectangularSelection(),
            bracketMatching(),
            closeBrackets(),
            indentOnInput(),
            indentUnit.of('  '),
            foldGutter(),
            syntaxHighlighting(defaultHighlightStyle, {fallback: true}),
            keymap.of([
                // On macOS, CodeMirror's defaultKeymap binds Ctrl-a to the
                // emacs "cursor to line start" command (Mod-a / Cmd-a is
                // select-all there). Web users — and cross-platform tooling —
                // expect Ctrl-a to select all everywhere, so bind it explicitly
                // ahead of the defaults on every OS.
                {key: 'Ctrl-a', run: selectAll, preventDefault: true},
                ...closeBracketsKeymap,
                ...defaultKeymap,
                ...historyKeymap,
                ...searchKeymap,
                indentWithTab
            ]),
            highlightedLineField,
            pseudocodeIndent,
            this._langCompartment.of(
                initialLanguage || plainTextLanguage
            ),
            this._themeCompartment.of(dark ? [oneDark, bwDarkTheme] : [bwLightTheme]),
            this._readOnlyCompartment.of(EditorState.readOnly.of(!!this.props.readOnly)),
            EditorView.updateListener.of(update => {
                if (update.docChanged && !this._updating && this.props.onChange) {
                    this._updating = true;
                    this.props.onChange(update.state.doc.toString());
                    this._updating = false;
                }
                if (update.docChanged) {
                    this._trackHistoryNames(update);
                    notifyUndoState();
                }
                if (update.docChanged || update.selectionSet) this._notifyCursorChange();
                this._notifyBreakpoints(update);
            }),
            EditorView.lineWrapping
        ];

        this._view = new EditorView({
            state: EditorState.create({
                doc: this.props.value || '',
                extensions
            }),
            parent: this._ref.current
        });
        this._undoNames = [];
        this._redoNames = [];
        this._unregisterUndo = registerUndoSurface('code', {
            label: 'Code',
            canUndo: () => !!this._view && undoDepth(this._view.state) > 0,
            canRedo: () => !!this._view && redoDepth(this._view.state) > 0,
            depth: () => (this._view ? {undo: undoDepth(this._view.state), redo: redoDepth(this._view.state)} :
                {undo: 0, redo: 0}),
            steps: () => ({past: this._undoNames.slice(), future: this._redoNames.slice().reverse()}),
            undo: () => !!this._view && undo(this._view),
            redo: () => !!this._view && redo(this._view)
        });
        if (this.props.isVisible) activateUndoSurface('code');

        if (initialLanguage === undefined) {
            this._languageRequest.select(this.props.lang);
        }

        window.addEventListener('bw-settings-change', this._onSettingsChange);
        window.addEventListener('bw-code-editor-command', this._onMenuCommand);
        // The lazy editor may mount after a paused position was published.
        this.setHighlightedLine(this.props.highlightedLine ?? null);
        this._applyBreakpointProps();
        this._notifyCursorChange();
    }

    // History list names for CodeMirror's history events (typing merges into
    // one event, so a name is added only when the undo depth grows).
    _trackHistoryNames (update) {
        if (!this._undoNames) {
            this._undoNames = [];
            this._redoNames = [];
        }
        const before = undoDepth(update.startState), after = undoDepth(update.state);
        const isUndo = update.transactions.some(tr => tr.isUserEvent('undo'));
        const isRedo = update.transactions.some(tr => tr.isUserEvent('redo'));
        if (isUndo && after < before) {
            for (let i = before - after; i > 0 && this._undoNames.length; i--) this._redoNames.push(this._undoNames.pop());
        } else if (isRedo && after > before) {
            for (let i = after - before; i > 0 && this._redoNames.length; i--) this._undoNames.push(this._redoNames.pop());
        } else if (after > before) {
            const tr = update.transactions[update.transactions.length - 1];
            const kinds = [['input.paste', 'Paste'], ['input.drop', 'Drop'], ['input.type', 'Type'],
                ['input.complete', 'Complete'], ['delete', 'Delete'], ['move', 'Move'], ['input', 'Edit']];
            const kind = kinds.find(([event]) => tr && tr.isUserEvent(event));
            for (let i = after - before; i > 0; i--) this._undoNames.push(kind ? kind[1] : 'Change');
            this._redoNames = [];
        }
        // Keep the names aligned with CodeMirror's own (capped or reset) history.
        if (this._undoNames.length > after) this._undoNames.splice(0, this._undoNames.length - after);
        const redoAfter = redoDepth(update.state);
        if (this._redoNames.length > redoAfter) this._redoNames.splice(0, this._redoNames.length - redoAfter);
    }

    componentDidUpdate (prevProps) {
        if (!this._view) return;
        if (this.props.isVisible && !prevProps.isVisible) activateUndoSurface('code');

        // External value change (tab switch, example load, from-blocks, etc.)
        if (this.props.value !== prevProps.value && !this._updating) {
            const current = this._view.state.doc.toString();
            if (this.props.value !== current) {
                this._updating = true;
                // A whole-document replacement would collapse every marker to
                // line 1; the owner's line list is reapplied instead.
                this._applyingBreakpoints = true;
                this._view.dispatch({
                    changes: {from: 0, to: current.length, insert: this.props.value || ''},
                    effects: setBreakpointsEffect.of(Array.isArray(this.props.breakpoints) ? this.props.breakpoints : [])
                });
                this._applyingBreakpoints = false;
                this._lastBreakpoints = breakpointLines(this._view.state);
                this._updating = false;
            }
        }

        // Language change
        if (this.props.lang !== prevProps.lang) {
            this._languageRequest.select(this.props.lang);
        }

        if (Boolean(this.props.onBreakpointsChange) !== Boolean(prevProps.onBreakpointsChange)) {
            this._view.dispatch({effects: this._breakpointCompartment.reconfigure(this._breakpointExtensions())});
        }
        if (this.props.breakpoints !== prevProps.breakpoints ||
            this.props.breakpointBindings !== prevProps.breakpointBindings) this._applyBreakpointProps();

        const sourceChanged = this.props.sourceIdentity !== prevProps.sourceIdentity ||
            this.props.lang !== prevProps.lang;
        if (sourceChanged) this.setHighlightedLine(null);
        // An unchanged number from the previous source is not a new position.
        // A caller can publish a fresh position after clearing the old one.
        if (this.props.highlightedLine !== prevProps.highlightedLine) {
            this.setHighlightedLine(this.props.highlightedLine ?? null);
        }
        // Inline callback identities may change on every parent render. A
        // forced notification for each would create a parent/child render loop.
        if ((typeof this.props.onCursorChange === 'function' && typeof prevProps.onCursorChange !== 'function') ||
            (this.props.isVisible && !prevProps.isVisible)) this._notifyCursorChange(true);

        // ReadOnly change
        if (this.props.readOnly !== prevProps.readOnly) {
            this._view.dispatch({
                effects: this._readOnlyCompartment.reconfigure(
                    EditorState.readOnly.of(!!this.props.readOnly)
                )
            });
        }
    }

    componentWillUnmount () {
        window.removeEventListener('bw-settings-change', this._onSettingsChange);
        window.removeEventListener('bw-code-editor-command', this._onMenuCommand);
        this._languageRequest.dispose();
        if (this._unregisterUndo) this._unregisterUndo();
        if (this._view) {
            this._view.destroy();
            this._view = null;
        }
    }

    _onMenuCommand (event) {
        // Other embedded editors can share this wrapper without owning the
        // app's Code menu. Only the explicitly visible Code surface handles it.
        if (!this.props.isVisible) return false;
        return this.runCommand(event.detail && event.detail.command);
    }

    /** The menu and IDE toolbar share commands and keep search-panel focus. */
    runCommand (name) {
        // Tabs stay mounted when hidden. Never edit or focus an inactive editor.
        if (!this._view || this.props.isVisible === false) return false;
        const commands = {find: openSearchPanel, replace: openSearchPanel,
            'go-to-line': gotoLine, gotoLine, 'select-all': selectAll};
        if (!Object.prototype.hasOwnProperty.call(commands, name)) return false;
        if (name === 'replace' && this.props.readOnly) return false;
        // Focus before invoking: search and line panels must keep their own focus.
        this._view.focus();
        return commands[name](this._view);
    }

    /** The gutter exists only where the owner can bind breakpoints. */
    _breakpointExtensions () {
        return typeof this.props.onBreakpointsChange === 'function'
            ? [breakpointGutter, keymap.of([{key: 'F9', run: toggleBreakpointAtCursor, preventDefault: true}])]
            : [];
    }

    /** Lines carrying a breakpoint marker, after edits have moved them. */
    getBreakpoints () {
        return this._view ? breakpointLines(this._view.state) : [];
    }

    _applyBreakpointProps () {
        if (!this._view) return;
        const effects = [];
        const wanted = Array.isArray(this.props.breakpoints) ? this.props.breakpoints : [];
        const current = breakpointLines(this._view.state);
        if (wanted.length !== current.length || wanted.some(line => !current.includes(line))) {
            effects.push(setBreakpointsEffect.of(wanted));
        }
        const bindings = new Map((this.props.breakpointBindings || [])
            .filter(binding => Number.isSafeInteger(binding?.requested))
            .map(binding => [binding.requested, binding]));
        effects.push(setBindingsEffect.of(bindings));
        this._applyingBreakpoints = true;
        this._view.dispatch({effects});
        this._applyingBreakpoints = false;
        this._lastBreakpoints = breakpointLines(this._view.state);
    }

    _notifyBreakpoints (update) {
        if (this._applyingBreakpoints || typeof this.props.onBreakpointsChange !== 'function') return;
        const changed = update.docChanged || update.transactions.some(tr =>
            tr.effects.some(effect => effect.is(toggleBreakpointEffect) || effect.is(setBreakpointsEffect)));
        if (!changed) return;
        const lines = breakpointLines(update.state);
        const previous = this._lastBreakpoints || [];
        if (lines.length === previous.length && lines.every((line, i) => line === previous[i])) return;
        this._lastBreakpoints = lines;
        this.props.onBreakpointsChange(lines);
    }

    _notifyCursorChange (force = false) {
        if (!this._view || typeof this.props.onCursorChange !== 'function') return;
        const position = codeEditorPosition(this._view.state);
        if (!force && sameCodeEditorPosition(this._lastCursorPosition, position)) return;
        this._lastCursorPosition = position;
        this.props.onCursorChange(position);
    }

    _isDark () {
        try { return localStorage.getItem('bw-circuit-theme') === 'dark'; } catch { return false; }
    }

    _onSettingsChange (e) {
        if (!e.detail || e.detail.key !== 'bw-circuit-theme' || !this._view) return;
        const dark = e.detail.value === 'dark';
        this._view.dispatch({
            effects: this._themeCompartment.reconfigure(
                dark ? [oneDark, bwDarkTheme] : [bwLightTheme]
            )
        });
    }

    /** Imperative API for the debugger: highlight line n (1-based), or null to clear. */
    setHighlightedLine (n) {
        if (!this._view) return false;
        const lineNumber = validCodeEditorLine(n, this._view.state.doc.lines);
        this._view.dispatch({
            effects: setHighlightEffect.of(lineNumber)
        });
        // Scroll the highlighted line into view
        if (lineNumber !== null && this.props.isVisible !== false) {
            const line = this._view.state.doc.line(lineNumber);
            this._view.dispatch({
                effects: EditorView.scrollIntoView(line.from, {y: 'center'})
            });
        }
        return lineNumber !== null;
    }

    /** Insert an authoring resource at the user's selection as one undoable edit. */
    insertText (text) {
        if (!this._view || this.props.readOnly) return false;
        this._view.dispatch(this._view.state.replaceSelection(text));
        this._view.focus();
        return true;
    }

    /** Imperative API: focus the editor. */
    focus () {
        if (this._view) this._view.focus();
    }

    render () {
        // flex:1 + minHeight:0 is the classic flex column trick: it makes
        // this container take remaining space, and minHeight:0 overrides
        // the default min-height:auto that prevents shrinking below content.
        // CM6's .cm-editor gets height:100% so its .cm-scroller scrolls.
        const style = {
            flex: '1 1 0',
            minHeight: 0,
            width: '100%',
            border: this.props.readOnly ? '1px solid #e2e8f0' : '1px solid #cbd5e1',
            borderRadius: 8,
            overflow: 'hidden'
        };
        return <div ref={this._ref} style={style} data-testid="bw-codemirror"
            onPointerDown={() => activateUndoSurface('code')} />;
    }
}

CodeMirrorEditor.propTypes = {
    value: PropTypes.string,
    onChange: PropTypes.func,
    readOnly: PropTypes.bool,
    lang: PropTypes.string,
    isVisible: PropTypes.bool,
    highlightedLine: PropTypes.number,
    sourceIdentity: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    onCursorChange: PropTypes.func,
    /** Requested source breakpoint lines (1-based). */
    breakpoints: PropTypes.arrayOf(PropTypes.number),
    /** The running image's answer per requested line: bound/adjusted/unbound/refused. */
    breakpointBindings: PropTypes.arrayOf(PropTypes.object),
    onBreakpointsChange: PropTypes.func
};

export default CodeMirrorEditor;
