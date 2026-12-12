// SPDX-License-Identifier: BSD-3-Clause
import {readInspectionFiles} from './code-inspection-files.js';
import {EditorView, hoverTooltip, keymap, closeHoverTooltips} from '@codemirror/view';
import {autocompletion, completionKeymap, closeCompletion, startCompletion,
    insertCompletionText, pickedCompletion} from '@codemirror/autocomplete';
import {isolateHistory} from '@codemirror/commands';
import {CodeLanguageServiceSession, codeLanguageCapabilities, sameCodeLanguageContext}
    from './code-language-service.js';

const validRange = (value, length) => Boolean(value && Number.isSafeInteger(value.from) &&
    Number.isSafeInteger(value.to) && value.from >= 0 && value.to >= value.from && value.to <= length);

/** Bind optional language services to one existing editor, never to its runner. */
export default class CodeMirrorLanguageServices {
    constructor ({getView, getContext, isReadOnly, onChange}) {
        this.getView = getView;
        this.getContext = getContext;
        this.isReadOnly = isReadOnly;
        this.onChange = onChange;
        this.back = [];
        this.forward = [];
        this.preview = null;
        this.inspectionRevision = 0;
        this.revision = 0;
        this.cursorRevision = 0;
        this.commandRevision = 0;
        this.outlineRevision = 0;
        this.outlineOpen = false;
        this.outlineReply = null;
        this.helpReply = null;
        this.helpPosition = null;
        this.loadingOutline = false;
        this.status = '';
        this.statusContext = null;
        this.disposed = false;
        this.session = new CodeLanguageServiceSession({onError: () => {
            if (!this.disposed) {
                this.status = 'unavailable';
                this.statusContext = this.context();
                this.notify();
            }
        }});
        this.completeSource = this.completeSource.bind(this);
        this.hover = this.hover.bind(this);
    }

    context () {
        const view = this.getView();
        const context = this.getContext() || {};
        const snapshot = {...context,
            sourceIdentity: context.sourceIdentity ?? null,
            language: context.language || '',
            runtime: context.runtime || '',
            profile: context.profile || '',
            environment: context.environment || '',
            active: context.active !== false,
            revision: this.revision,
            source: view ? view.state.doc.toString() : ''};
        return this.inspection && sameCodeLanguageContext(this.inspection.owner, snapshot) ?
            {...snapshot, inspectionFiles: this.inspection.files} : snapshot;
    }

    capabilities () {
        return this.disposed ? [] : codeLanguageCapabilities(this.context());
    }

    supports (operation) {
        return this.capabilities().includes(operation);
    }

    notify () {
        // A transaction may synchronously update the parent's controlled props.
        // Notify React after that stack, avoiding a reentrant EditorView update.
        if (this.notificationPending || this.disposed) return;
        this.notificationPending = true;
        Promise.resolve().then(() => {
            this.notificationPending = false;
            if (!this.disposed) this.onChange();
        });
    }

    sync ({docChanged = false, selectionChanged = false, closePopups = false} = {}) {
        if (this.disposed) return false;
        if (docChanged) this.revision++;
        if (docChanged || selectionChanged) {
            this.cursorRevision++;
            this.commandRevision++;
            this.helpReply = null;
            this.helpPosition = null;
            this.status = '';
            this.statusContext = null;
        }
        const context = this.context();
        const changed = this.session.update(context);
        if (changed) {
            this.inspectionRevision++;
            if (!context.inspectionFiles) this.inspection = null;
            this.back = [];
            this.forward = [];
            this.preview = null;
            this.navigationOwner = context;
            this.commandRevision++;
            this.outlineRevision++;
            this.outlineReply = null;
            this.helpReply = null;
            this.helpPosition = null;
            this.status = '';
            this.statusContext = null;
            this.loadingOutline = this.outlineOpen && this.supports('outline');
            clearTimeout(this.outlineTimer);
            if (this.loadingOutline) this.outlineTimer = setTimeout(() => this.requestOutline(), 120);
        }
        if (changed || docChanged || selectionChanged) this.notify();
        if (closePopups) this.closePopups();
        return changed;
    }

    closePopups () {
        // Reconfiguration can arrive inside a controlled onChange. The guards
        // below already reject acceptance; close the visible UI after dispatch.
        if (this.popupClosePending || this.disposed) return;
        this.popupClosePending = true;
        Promise.resolve().then(() => {
            this.popupClosePending = false;
            const view = this.getView();
            if (this.disposed || !view) return;
            closeCompletion(view);
            view.dispatch({effects: closeHoverTooltips});
        });
    }

    extensions () {
        return [
            autocompletion({override: [this.completeSource],
                activateOnTyping: true,
                activateOnTypingDelay: 150,
                defaultKeymap: false}),
            hoverTooltip(this.hover, {hideOnChange: true}),
            keymap.of([
                {key: 'Ctrl-Space', run: () => this.command('complete'), preventDefault: true},
                {key: 'Ctrl-Shift-Space', run: () => this.command('signature'), preventDefault: true},
                {key: 'Alt-ArrowLeft', run: () => this.command('definition-back')},
                {key: 'Alt-ArrowRight', run: () => this.command('definition-forward')},
                {key: 'F12', run: () => this.command('definition'), preventDefault: true},
                {key: 'Mod-Shift-o', run: () => this.command('outline'), preventDefault: true},
                ...completionKeymap.filter(binding => binding.key !== 'Ctrl-Space')
            ])
        ];
    }

    current (reply, position, cursorRevision) {
        const view = this.getView();
        if (!view || this.disposed) return false;
        this.sync();
        return this.session.isCurrent(reply) &&
            (typeof position === 'undefined' || view.state.selection.main.head === position) &&
            (typeof cursorRevision === 'undefined' || this.cursorRevision === cursorRevision);
    }

    async completeSource (context) {
        const view = this.getView();
        if (!view || this.isReadOnly() || !this.supports('completion') ||
            context.state.doc !== view.state.doc) return null;
        this.sync();
        const cursorRevision = this.cursorRevision;
        let aborted = context.aborted;
        context.addEventListener('abort', () => {
            aborted = true;
        }, {onDocChange: true});
        const reply = await this.session.request('completion', {position: context.pos, explicit: context.explicit});
        if (aborted || this.isReadOnly() || !this.current(reply, context.pos, cursorRevision) ||
            !validRange(reply.value, view.state.doc.length) ||
            !Array.isArray(reply.value.options)) return null;
        const result = reply.value;
        return {
            from: result.from,
            to: result.to,
            options: result.options.filter(option => option && typeof option.label === 'string').map(option => ({
                label: option.label,
                type: option.type,
                detail: option.detail,
                info: option.info,
                apply: (activeView, completion, from, to) => {
                    // A displayed option may have survived a pending React
                    // render or have been retained by an input event handler.
                    if (activeView !== this.getView() || this.isReadOnly() ||
                        !this.current(reply, context.pos, cursorRevision) ||
                        from !== result.from || to !== result.to) return;
                    const text = typeof option.apply === 'string' ? option.apply : option.label;
                    activeView.dispatch({
                        ...insertCompletionText(activeView.state, text, from, to),
                        annotations: [pickedCompletion.of(completion), isolateHistory.of('full')],
                        userEvent: 'input.complete'
                    });
                }
            })),
            // Recompute for every revision. A cached list can otherwise carry
            // symbol positions and runtime APIs across edits or undo.
            validFor: () => false,
            update: () => null,
            map: () => null
        };
    }

    async hover (view, position, side) {
        if (view !== this.getView() || !this.supports('hover')) return null;
        this.sync();
        const cursorRevision = this.cursorRevision;
        // CodeMirror can report the right edge of the final character.
        // The Clang request needs a byte inside the token, before that edge.
        let offset = position;
        if (this.context().llvmNavigation && side < 0 && position > 0) {
            offset--;
            if (offset > 0 && /[\uDC00-\uDFFF]/.test(view.state.sliceDoc(offset, position))) offset--;
        }
        const reply = await this.session.request('hover', {position: offset});
        if (!this.current(reply, undefined, cursorRevision) || !validRange(reply.value, view.state.doc.length)) return null;
        const value = reply.value;
        if ((position === value.from && side < 0) || (position === value.to && side > 0)) return null;
        return {pos: value.from,
            end: value.to,
            above: true,
            create: () => {
                const dom = document.createElement('div');
                dom.className = 'cm-tooltip-bw-symbol';
                dom.style.cssText = 'padding:8px;max-width:28em;white-space:pre-wrap;overflow-wrap:anywhere;';
                // Tooltip creation is a separate scheduling boundary.
                if (this.current(reply, undefined, cursorRevision)) {
                    dom.textContent = [value.signature, value.text].filter(Boolean).join('\n');
                }
                return {dom};
            }};
    }

    command (name) {
        const view = this.getView();
        if (!view || this.disposed) return false;
        this.sync();
        if (name === 'definition-back') return this.move(this.back, this.forward);
        if (name === 'definition-forward') return this.move(this.forward, this.back);
        if (name === 'complete') {
            if (this.isReadOnly() || !this.supports('completion')) return false;
            view.focus();
            return startCompletion(view);
        }
        if (name === 'outline') {
            if (!this.supports('outline')) return false;
            this.outlineOpen = !this.outlineOpen;
            clearTimeout(this.outlineTimer);
            if (this.outlineOpen) this.requestOutline();
            else {
                this.outlineRevision++;
                this.loadingOutline = false;
            }
            this.notify();
            return true;
        }
        const operation = {'definition': 'definition', 'symbol-info': 'hover', 'signature': 'signature'}[name];
        if (!operation || !this.supports(operation)) return false;
        this.requestAtCursor(operation);
        return true;
    }

    async requestAtCursor (operation) {
        const view = this.getView();
        const position = view.state.selection.main.head;
        const cursorRevision = this.cursorRevision;
        const context = this.context();
        const commandRevision = ++this.commandRevision;
        this.helpReply = null;
        this.status = '';
        this.statusContext = null;
        this.notify();
        const reply = await this.session.request(operation, {position, explicit: true});
        if (this.disposed || commandRevision !== this.commandRevision || cursorRevision !== this.cursorRevision ||
            !this.getView() || this.getView().state.selection.main.head !== position ||
            !sameCodeLanguageContext(context, this.context())) return false;
        if (!reply || !this.current(reply, position, cursorRevision)) {
            if (commandRevision !== this.commandRevision) return false;
            if (this.status !== 'unavailable') {
                this.status = operation === 'definition' ? 'no-definition' : 'no-info';
            }
            this.statusContext = context;
            this.notify();
            return false;
        }
        if (operation === 'definition') return this.reveal(reply, reply.value);
        this.helpReply = reply;
        this.helpPosition = position;
        this.notify();
        return true;
    }

    async requestOutline () {
        clearTimeout(this.outlineTimer);
        if (this.disposed || !this.outlineOpen || !this.supports('outline')) return;
        this.sync();
        const request = ++this.outlineRevision;
        this.loadingOutline = true;
        this.notify();
        const reply = await this.session.request('outline', {});
        if (this.disposed || request !== this.outlineRevision || !this.outlineOpen) return;
        this.loadingOutline = false;
        this.outlineReply = this.current(reply) && Array.isArray(reply.value) ? reply : null;
        this.notify();
    }

    async inspect (selection) {
        this.sync();
        const context = this.context();
        if (this.disposed || !context.llvmNavigation || !this.supports('definition')) return false;
        const revision = ++this.inspectionRevision;
        const valid = () => !this.disposed && revision === this.inspectionRevision &&
            sameCodeLanguageContext(context, this.context());
        try {
            const files = selection ? await readInspectionFiles(selection, context) : null;
            if (!valid()) return false;
            this.inspection = files ? {files, owner: {...context, inspectionFiles: undefined}} : null;
            this.sync({closePopups: true});
            return true;
        } catch {
            if (valid()) {
                this.status = 'invalid-files';
                this.statusContext = context;
                this.notify();
            }
            return false;
        }
    }

    selection () {
        const {anchor, head} = this.getView().state.selection.main;
        return this.preview || {anchor, head};
    }

    move (from, to) {
        if (!from.length || !sameCodeLanguageContext(this.navigationOwner, this.context())) return false;
        const previous = this.selection();
        const target = from.pop();
        to.push(previous);
        this.activate(target);
        return true;
    }

    activate (location) {
        // Local navigation dispatches only a selection, so undo still edits
        // source. A foreign target opens its own read-only inspection pane.
        this.commandRevision++;
        this.helpReply = null;
        this.status = '';
        this.preview = location.file ? location : null;
        if (!this.preview) {
            const view = this.getView();
            view.dispatch({selection: {anchor: location.anchor, head: location.head},
                effects: EditorView.scrollIntoView(location.anchor, {y: 'center'})});
            view.focus();
        }
        this.notify();
    }

    reveal (reply, location) {
        if (!this.current(reply)) return false;
        const length = location.file ? reply.context.inspectionFiles?.[location.file]?.length :
            this.getView().state.doc.length;
        if (!validRange(location, length)) return false;
        if (reply.operation === 'outline' && (!this.outlineOpen || !reply.value.includes(location))) return false;
        if (reply.operation !== 'outline' && location !== reply.value) return false;
        if (reply.context.llvmNavigation && reply.operation === 'definition') {
            this.back.push(this.selection());
            if (this.back.length > 32) this.back.shift();
            this.forward = [];
        }
        this.activate({anchor: location.from, head: location.to, file: location.file});
        return true;
    }

    dismissHelp () {
        this.commandRevision++;
        this.helpReply = null;
        this.status = '';
        this.statusContext = null;
        this.notify();
    }

    read () {
        const context = this.context();
        const current = reply => reply && sameCodeLanguageContext(reply.context, context) &&
            this.session.isCurrent(reply);
        const outline = current(this.outlineReply) ? this.outlineReply : null;
        const help = current(this.helpReply) &&
            this.getView()?.state.selection.main.head === this.helpPosition ? this.helpReply : null;
        const navigation = context.llvmNavigation && sameCodeLanguageContext(context, this.navigationOwner);
        return {capabilities: this.capabilities(),
            navigation: navigation ? {back: Boolean(this.back.length), forward: Boolean(this.forward.length),
                files: Object.keys(context.inspectionFiles || {}), preview: this.preview,
                text: this.preview && context.inspectionFiles?.[this.preview.file]} : null,
            outlineOpen: this.outlineOpen,
            outline,
            help,
            status: sameCodeLanguageContext(this.statusContext, context) ? this.status : '',
            loadingOutline: this.loadingOutline};
    }

    dispose () {
        this.disposed = true;
        clearTimeout(this.outlineTimer);
        this.session.dispose();
        this.inspection = this.navigationOwner = this.preview = null;
        this.outlineReply = null;
        this.helpReply = null;
    }
}
