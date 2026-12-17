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
 * - Source-owned `diagnostics` use native lint markers. `revealDiagnostic`
 *   selects a current problem without changing the debugger's paused line.
 * - Theme follows `bw-circuit-theme` localStorage (light/dark).
 * - Language modes follow the editor language and eligible runtime profile.
 * - Auto-indent rule: increase indent after lines ending with a colon
 *   (pseudocode structural pattern).
 */
import {createPortal} from 'react-dom';
import React from 'react';
import PropTypes from 'prop-types';

import {EditorView, keymap, lineNumbers, highlightActiveLine, highlightSpecialChars,
    drawSelection, rectangularSelection} from '@codemirror/view';
import {EditorState, Compartment} from '@codemirror/state';
import {defaultKeymap, indentWithTab, history, historyKeymap, undo, redo, selectAll, undoDepth, redoDepth} from '@codemirror/commands';
import {searchKeymap, openSearchPanel, gotoLine} from '@codemirror/search';
import {diagnosticCount, lintGutter, setDiagnostics, setDiagnosticsEffect} from '@codemirror/lint';
import {bracketMatching} from '@codemirror/language';
import {closeBrackets, closeBracketsKeymap} from '@codemirror/autocomplete';
import {indentOnInput, foldGutter, syntaxHighlighting, defaultHighlightStyle,
    indentUnit, LanguageSupport} from '@codemirror/language';
import {oneDark} from '@codemirror/theme-one-dark';

import LatestLanguageRequest from './latest-language-request.js';
import CodeMirrorLanguageServices from './codemirror-language-services.js';
import {
    codeMirrorMode,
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

// Compiler/conversion results describe one source revision. Clear them in the
// editing transaction instead of letting lint's default mapping make an old
// result look current, or dispatching a second edit from an update listener.
const clearEditedDiagnostics = EditorState.transactionExtender.of(transaction =>
    transaction.docChanged && diagnosticCount(transaction.startState)
        ? {effects: setDiagnosticsEffect.of([])} : null);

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
        this.state = {languageToolsVersion: 0};
        this._ref = React.createRef();
        this._view = null;
        this._updating = false; // prevent feedback loop
        this._langCompartment = new Compartment();
        this._themeCompartment = new Compartment();
        this._readOnlyCompartment = new Compartment();
        this._breakpointCompartment = new Compartment();
        this._diagnosticBatch = null;
        this._diagnosticRows = new Set();
        this._invalidatedDiagnosticBatches = new WeakSet();
        this._invalidatedDiagnosticRows = new WeakSet();
        this._onSettingsChange = this._onSettingsChange.bind(this);
        this._onMenuCommand = this._onMenuCommand.bind(this);
        this._editorServices = new CodeMirrorLanguageServices({
            getView: () => this._view,
            getContext: () => ({...this.props.languageServiceContext,
                language: this.props.lang, sourceIdentity: this.props.sourceIdentity,
                active: this.props.isVisible !== false}),
            isReadOnly: () => Boolean(this.props.readOnly),
            onChange: () => this.setState(state => ({languageToolsVersion: state.languageToolsVersion + 1}))
        });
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
        const mode = codeMirrorMode(this.props);
        const initialLanguage = immediateCodeMirrorLanguage(mode);
        const extensions = [
            breakpointField,
            bindingField,
            this._breakpointCompartment.of(this._breakpointExtensions()),
            lintGutter(),
            clearEditedDiagnostics,
            this._editorServices.extensions(),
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
            this._langCompartment.of(
                initialLanguage || plainTextLanguage
            ),
            this._themeCompartment.of(dark ? [oneDark, bwDarkTheme] : [bwLightTheme]),
            this._readOnlyCompartment.of(EditorState.readOnly.of(!!this.props.readOnly)),
            EditorView.updateListener.of(update => {
                // Invalidate before onChange can synchronously render new props.
                if (update.docChanged) this._invalidateDiagnostics();
                this._editorServices.sync({docChanged: update.docChanged, selectionChanged: update.selectionSet});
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
            this._languageRequest.select(mode);
        }

        window.addEventListener('bw-settings-change', this._onSettingsChange);
        window.addEventListener('bw-code-editor-command', this._onMenuCommand);
        // The lazy editor may mount after a paused position was published.
        this.setHighlightedLine(this.props.highlightedLine ?? null);
        this._applyBreakpointProps();
        this._applyDiagnostics();
        this._editorServices.sync();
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

        const sourceChanged = this.props.sourceIdentity !== prevProps.sourceIdentity ||
            this.props.lang !== prevProps.lang;
        const serviceChanged = ['language', 'runtime', 'profile', 'environment', 'llvmManifest', 'llvmNavigation'].some(field =>
            this.props.languageServiceContext?.[field] !== prevProps.languageServiceContext?.[field]);
        this._editorServices.sync({closePopups: serviceChanged ||
            (sourceChanged && this.props.value === prevProps.value) ||
            this.props.isVisible !== prevProps.isVisible || this.props.readOnly !== prevProps.readOnly});
        if (this._activePreview !== this._editorServices.preview) {
            this._activePreview = this._editorServices.preview;
            if (this._activePreview) {
                this._previewToken?.focus();
                this._previewToken?.scrollIntoView?.({block: 'center'});
            }
        }
        if (sourceChanged) {
            this._invalidateDiagnostics();
            if (diagnosticCount(this._view.state)) this._view.dispatch(setDiagnostics(this._view.state, []));
        }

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

        const mode = codeMirrorMode(this.props);
        if (mode !== codeMirrorMode(prevProps)) {
            this._languageRequest.select(mode);
        }

        if (Boolean(this.props.onBreakpointsChange) !== Boolean(prevProps.onBreakpointsChange)) {
            this._view.dispatch({effects: this._breakpointCompartment.reconfigure(this._breakpointExtensions())});
        }
        if (this.props.breakpoints !== prevProps.breakpoints ||
            this.props.breakpointBindings !== prevProps.breakpointBindings) this._applyBreakpointProps();

        if (sourceChanged) this.setHighlightedLine(null);
        if (sourceChanged || this.props.diagnostics !== prevProps.diagnostics) this._applyDiagnostics();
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
        this._editorServices.dispose();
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
        if (['complete', 'symbol-info', 'signature', 'outline', 'definition', 'definition-back', 'definition-forward'].includes(name)) {
            return this._editorServices.command(name);
        }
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

    _invalidateDiagnostics () {
        if (this._diagnosticBatch) this._invalidatedDiagnosticBatches.add(this._diagnosticBatch);
        for (const problem of this._diagnosticRows) this._invalidatedDiagnosticRows.add(problem);
        this._diagnosticBatch = null;
        this._diagnosticRows.clear();
    }

    _validDiagnosticRange (problem) {
        return Boolean(problem && problem.sourceIdentity != null &&
            problem.sourceIdentity === this.props.sourceIdentity &&
            (problem.language == null || problem.language === this.props.lang) &&
            Number.isSafeInteger(problem.from) && Number.isSafeInteger(problem.to) &&
            problem.from >= 0 && problem.to >= problem.from && problem.to <= this._view.state.doc.length);
    }

    _applyDiagnostics () {
        const batch = this.props.diagnostics;
        const current = Array.isArray(batch) && !this._invalidatedDiagnosticBatches.has(batch);
        const rows = current ? batch.filter(problem => !this._invalidatedDiagnosticRows.has(problem) &&
            this._validDiagnosticRange(problem) &&
            typeof problem.message === 'string') : [];
        this._diagnosticBatch = current ? batch : null;
        this._diagnosticRows = new Set(rows);
        this._view.dispatch(setDiagnostics(this._view.state, rows.map(problem => ({
            from: problem.from, to: problem.to,
            severity: ['error', 'warning', 'info', 'hint'].includes(problem.severity) ? problem.severity : 'error',
            message: problem.message
        }))));
    }

    /** Select a current Problems row's exact UTF-16 range; never a pause marker. */
    revealDiagnostic (problem) {
        if (!this._view || this.props.isVisible === false || !this._diagnosticRows.has(problem) ||
            !this._validDiagnosticRange(problem)) return false;
        this._view.dispatch({
            selection: {anchor: problem.from, head: problem.to},
            effects: EditorView.scrollIntoView(problem.from, {y: 'center'})
        });
        this._view.focus();
        return true;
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

    renderLanguageTools () {
        const service = this._editorServices.read();
        if (!service.capabilities.length) return null;
        const de = String(this.props.locale || '').startsWith('de');
        const labels = de ? {
            tools: 'Sprachwerkzeuge', complete: 'Vervollständigen', info: 'Symbolinfo', signature: 'Parameter',
            back: 'Zurück', forward: 'Vorwärts', inspect: 'Dateien untersuchen', remove: 'Dateien entfernen',
            scope: 'Nur Symbolinfo und Definition bis zur nächsten Änderung. Die Dateien werden weder ausgeführt noch gespeichert.',
            'invalid-files': 'Bitte kleine UTF-8-Quelldateien und Header mit eindeutigen Namen auswählen.',
            definition: 'Definition', outline: 'Gliederung', loading: 'Gliederung wird geladen …',
            empty: 'Keine unterstützten lokalen Symbole verfügbar.', line: 'Zeile', close: 'Schließen',
            parameter: 'Parameter', 'no-info': 'Für diese Position sind keine Symbolinformationen verfügbar.',
            'no-definition': 'Für dieses Symbol ist keine lokale Definition verfügbar.',
            unavailable: 'Die Codehilfe ist nicht verfügbar. Erneut versuchen.'
        } : {
            tools: 'Language tools', complete: 'Complete', info: 'Symbol info', signature: 'Parameters',
            back: 'Back', forward: 'Forward', inspect: 'Inspect files', remove: 'Remove files',
            scope: 'Symbol info and definition only, until the next edit. These files are never run or saved.',
            'invalid-files': 'Select small UTF-8 source files and headers with distinct names.',
            definition: 'Definition', outline: 'Outline', loading: 'Loading outline …',
            empty: 'No supported local symbols available.', line: 'Line', close: 'Close',
            parameter: 'Parameter', 'no-info': 'No symbol information is available at this position.',
            'no-definition': 'No local definition is available for this symbol.',
            unavailable: 'Code assistance is unavailable. Try again.'
        };
        const button = {font: 'inherit', fontSize: 12, padding: '3px 7px', cursor: 'pointer'};
        const help = service.help?.value;
        const nav = service.navigation;
        const preview = nav?.preview;
        return <React.Fragment>
            <div data-testid="bw-code-language-tools" role="group" aria-label={labels.tools}
                style={{display: 'flex', flexWrap: 'wrap', gap: 4, padding: '4px 6px', borderBottom: '1px solid #94a3b8'}}>
                {service.capabilities.includes('completion') ? <button type="button" style={button}
                    data-testid="bw-code-complete" title={`${labels.complete} (Ctrl+Space)`}
                    disabled={this.props.readOnly} onClick={() => this.runCommand('complete')}>{labels.complete}</button> : null}
                {service.capabilities.includes('hover') ? <button type="button" style={button}
                    data-testid="bw-code-symbol-info" onClick={() => this.runCommand('symbol-info')}>{labels.info}</button> : null}
                {service.capabilities.includes('signature') ? <button type="button" style={button}
                    data-testid="bw-code-signature" title={`${labels.signature} (Ctrl+Shift+Space)`}
                    onClick={() => this.runCommand('signature')}>{labels.signature}</button> : null}
                {service.capabilities.includes('definition') ? <button type="button" style={button}
                    data-testid="bw-code-definition" title={`${labels.definition} (F12)`}
                    onClick={() => this.runCommand('definition')}>{labels.definition}</button> : null}
                {nav ? <React.Fragment>
                    <button type="button" style={button} disabled={!nav.back} data-testid="bw-code-definition-back"
                        onClick={() => this.runCommand('definition-back')}>{labels.back}</button>
                    <button type="button" style={button} disabled={!nav.forward} data-testid="bw-code-definition-forward"
                        onClick={() => this.runCommand('definition-forward')}>{labels.forward}</button>
                    <input type="file" hidden multiple accept=".c,.cc,.cpp,.h,.hh,.hpp"
                        data-testid="bw-code-inspection-files" ref={node => { this._inspectionInput = node; }}
                        onChange={event => {
                            const files = Array.from(event.target.files || []);
                            event.target.value = '';
                            if (files.length) this._editorServices.inspect(files);
                        }} />
                    <button type="button" style={button} title={labels.scope} data-testid="bw-code-inspect"
                        onClick={() => this._inspectionInput.click()}>{labels.inspect}</button>
                    {nav.files.length ? <React.Fragment>
                        <button type="button" style={button} onClick={() => this._editorServices.inspect(null)}>
                            {labels.remove}</button>
                        <small style={{overflowWrap: 'anywhere'}}>{nav.files.join(', ')} · {labels.scope}</small>
                    </React.Fragment> : null}
                </React.Fragment> : null}
                {service.capabilities.includes('outline') ? <button type="button" style={button}
                    data-testid="bw-code-outline-toggle" aria-expanded={service.outlineOpen}
                    title={`${labels.outline} (Ctrl/Cmd+Shift+O)`}
                    onClick={() => this.runCommand('outline')}>{labels.outline}</button> : null}
            </div>
            {preview ? <div data-testid="bw-code-definition-preview" role="region" aria-label={preview.file}
                style={{maxHeight: '45%', overflow: 'auto', padding: 6, borderBottom: '1px solid #94a3b8'}}
                onKeyDown={event => {
                    if (event.key === 'Escape' || (event.altKey && event.key === 'ArrowLeft')) {
                        event.preventDefault();
                        this.runCommand('definition-back');
                    } else if (event.altKey && event.key === 'ArrowRight' && nav.forward) {
                        event.preventDefault();
                        this.runCommand('definition-forward');
                    }
                }}>
                <strong>{preview.file}</strong>
                <pre style={{margin: 0}}>{nav.text.slice(0, preview.anchor)}<mark tabIndex={-1}
                    ref={node => { this._previewToken = node; }}>{nav.text.slice(preview.anchor, preview.head)}</mark>{
                    nav.text.slice(preview.head)}</pre>
            </div> : null}
            {service.outlineOpen ? <div data-testid="bw-code-outline" role="region" aria-label={labels.outline}
                style={{fontSize: 12, maxHeight: 160, overflow: 'auto', borderBottom: '1px solid #94a3b8'}}>
                {service.loadingOutline ? <div role="status" style={{padding: 6}}>{labels.loading}</div> : null}
                {!service.loadingOutline && !service.outline?.value.length ?
                    <div style={{padding: 6}}>{labels.empty}</div> : null}
                {service.outline ? <ul style={{listStyle: 'none', margin: 0, padding: 4}}>
                    {service.outline.value.map((symbol, index) => <li key={`${symbol.from}:${index}`}>
                        <button type="button" data-testid="bw-code-outline-symbol"
                            style={{...button, display: 'block', width: '100%', textAlign: 'left', overflowWrap: 'anywhere',
                                paddingLeft: 7 + Math.min(8, Math.max(0, symbol.depth || 0)) * 12}}
                            onClick={() => this._editorServices.reveal(service.outline, symbol)}>
                            <strong>{symbol.name}</strong>{' '}
                            <span>{symbol.detail || symbol.kind} · {labels.line}{' '}
                                {this._view.state.doc.lineAt(symbol.from).number}</span>
                        </button>
                    </li>)}
                </ul> : null}
            </div> : null}
            {help || service.status ? <div data-testid="bw-code-language-help" role="status" aria-live="polite"
                data-active-parameter={help?.activeParameter}
                style={{fontSize: 12, maxHeight: 150, overflow: 'auto', padding: 6, borderBottom: '1px solid #94a3b8',
                    overflowWrap: 'anywhere'}}>
                <button type="button" style={{...button, float: 'right', marginLeft: 6}}
                    aria-label={labels.close} onClick={() => this._editorServices.dismissHelp()}>×</button>
                {help ? <React.Fragment>
                    {help.label || help.signature ? <div><code>{help.activeRange ? <React.Fragment>
                        {help.label.slice(0, help.activeRange.from)}
                        <mark>{help.label.slice(help.activeRange.from, help.activeRange.to)}</mark>
                        {help.label.slice(help.activeRange.to)}
                    </React.Fragment> : help.label || help.signature}</code></div> : null}
                    {help.parameters?.[help.activeParameter] ? <div><strong>{labels.parameter}{' '}
                        {help.activeParameter + 1}: {help.parameters[help.activeParameter]}</strong></div> : null}
                    {help.text ? <div style={{whiteSpace: 'pre-wrap'}}>{help.text}</div> : null}
                </React.Fragment> : labels[service.status]}
            </div> : null}
        </React.Fragment>;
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
            display: 'flex',
            flexDirection: 'column',
            border: this.props.readOnly ? '1px solid #e2e8f0' : '1px solid #cbd5e1',
            borderRadius: 8,
            overflow: 'hidden'
        };
        const tools = this.renderLanguageTools();
        return <div style={style} data-testid="bw-codemirror" onPointerDown={() => activateUndoSurface('code')}>
            {tools && (this.props.languageToolsHost ? createPortal(tools, this.props.languageToolsHost, 'language-tools') : tools)}
            {/* auto basis, not 0: inside a parent whose height comes from content (the
                Microtronic and KIM-1 Code panels) a zero basis collapsed the editor to nothing.
                In a fixed-height pane it still grows to fill and minHeight 0 lets it shrink. */}
            <div ref={this._ref} style={{flex: '1 1 auto', minHeight: 0, overflow: 'hidden'}} />
        </div>;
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
    languageServiceContext: PropTypes.object,
    languageToolsHost: PropTypes.object,
    locale: PropTypes.string,
    onCursorChange: PropTypes.func,
    /** Normalized problems belonging to the current source identity. */
    diagnostics: PropTypes.arrayOf(PropTypes.object),
    /** Requested source breakpoint lines (1-based). */
    breakpoints: PropTypes.arrayOf(PropTypes.number),
    /** The running image's answer per requested line: bound/adjusted/unbound/refused. */
    breakpointBindings: PropTypes.arrayOf(PropTypes.object),
    onBreakpointsChange: PropTypes.func
};

export default CodeMirrorEditor;
