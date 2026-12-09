// SPDX-License-Identifier: BSD-3-Clause
// Focused fixture: the shipping editor, service owner and provider are real.
// This does not mount Brickwright's assembled GUI or replace its run owners.
import React from 'react';
import ReactDOM from 'react-dom';
import {undoDepth, redoDepth} from '@codemirror/commands';
import {diagnosticCount} from '@codemirror/lint';
import {CompletionContext} from '@codemirror/autocomplete';
import CodeMirrorEditor from '../../../overlay/scratch-gui/src/lib/codemirror-editor.jsx';

const host = document.getElementById('app');
let editor = null;
let props = null;
let sequence = 0;
let heldCompletion = null;
let archivedCompletion = null;
const changes = [];

const render = () => ReactDOM.render(React.createElement(CodeMirrorEditor, {
    ...props, ref: value => { editor = value; }
}), host);

function mount ({source = '', lang = 'javascript', profile = 'owned-console-v1',
    runtime = 'javascript-console', environment = 'console', isVisible = true,
    readOnly = false, locale = 'en', controlled = false, breakpoints = [], highlightedLine = null,
    diagnostic = null} = {}) {
    ReactDOM.unmountComponentAtNode(host);
    changes.length = 0;
    heldCompletion = null;
    archivedCompletion = null;
    const sourceIdentity = `language-browser-${++sequence}`;
    props = {
        value: source, lang, sourceIdentity, locale, isVisible, readOnly,
        languageServiceContext: {language: lang, runtime, profile, environment},
        breakpoints, highlightedLine,
        diagnostics: diagnostic ? [{...diagnostic, sourceIdentity, language: lang}] : [],
        onChange: value => {
            changes.push(value);
            props = {...props, value,
                ...(controlled ? {sourceIdentity: `${sourceIdentity}:${changes.length}`} : {})};
            // Mirror the real importer: source edits synchronously produce a
            // new buffer identity and controlled React props.
            if (controlled) render();
        },
        onBreakpointsChange: lines => { props = {...props, breakpoints: lines}; }
    };
    render();
}

function update (patch) {
    props = {...props, value: editor._view.state.doc.toString(), ...patch};
    render();
}

function snapshot () {
    const state = editor._view.state;
    return {
        text: state.doc.toString(), selection: state.selection.toJSON(),
        selected: state.doc.sliceString(state.selection.main.from, state.selection.main.to),
        breakpoints: editor.getBreakpoints(),
        highlighted: [...document.querySelectorAll('.cm-bw-highlighted-line')].map(node => node.textContent),
        diagnosticCount: diagnosticCount(state),
        undoDepth: undoDepth(state), redoDepth: redoDepth(state), changes: [...changes]
    };
}

// Only timing is delayed here: the actual provider and ownership checks run.
function holdCompletion () {
    const services = editor._editorServices;
    const actual = services.session.request.bind(services.session);
    let release;
    const gate = new Promise(done => { release = done; });
    const held = {ready: false, finished: false, reply: null, result: null, release};
    heldCompletion = held;
    services.session.request = async (operation, options) => {
        services.session.request = actual;
        const reply = await actual(operation, options);
        held.reply = reply;
        held.ready = true;
        await gate;
        return reply;
    };
    const view = editor._view;
    services.completeSource(new CompletionContext(view.state, view.state.selection.main.head, true, view))
        .then(result => { held.result = result; held.finished = true; });
}

window.ideLanguageBrowser = {
    mount, update, snapshot,
    select: (anchor, head = anchor) => editor._view.dispatch({selection: {anchor, head}}),
    edit: (from, to, insert) => editor._view.dispatch({changes: {from, to, insert}, userEvent: 'input.type'}),
    command: name => editor.runCommand(name),
    position: pos => editor._view.coordsAtPos(pos),
    editor: () => editor,
    holdCompletion,
    releaseCompletion: () => heldCompletion.release(),
    heldCompletion: () => ({ready: heldCompletion?.ready, finished: heldCompletion?.finished,
        empty: heldCompletion?.result === null,
        current: editor._editorServices.session.isCurrent(heldCompletion?.reply)}),
    archiveCompletion: async () => {
        const view = editor._view;
        archivedCompletion = await editor._editorServices.completeSource(
            new CompletionContext(view.state, view.state.selection.main.head, true, view));
        return archivedCompletion?.options.map(option => option.label);
    },
    applyArchivedCompletion: label => {
        const result = archivedCompletion;
        const option = result?.options.find(candidate => candidate.label === label);
        if (!option) throw new Error('No archived completion ' + label);
        option.apply(editor._view, option, result.from, result.to);
    }
};
mount({lang: 'unsupported', runtime: null});
