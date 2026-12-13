// History & autosave panel (menu bar ⟲ list, Settings > Autosave & history…).
// Lazy chunk: rendered into its own host by lib/bw-project-safety.js.
import React from 'react';
import ReactDOM from 'react-dom';
import PropTypes from 'prop-types';
import {makeT} from '../../lib/bw-i18n.js';
import {subscribeUndoState} from '../../lib/global-undo.js';
import {moveHistory, timeline} from '../../lib/bw-undo-coordinator.js';
import {
    subscribeAutosave, writeSettings, listVersions, saveNow, restoreVersion, readVersion, deleteVersion,
    chooseFolder, clearFolder, regrantFolder, folderPickerAvailable, fixedFolder, isAndroidApp
} from '../../lib/bw-autosave.js';
import downloadBlob from '../../lib/download-blob';

const t = makeT({en: {
    history: 'Project history', autosave: 'Autosave', autosaveLink: 'Autosave…', close: 'Close',
    cancel: 'Cancel', confirmDelete: 'Delete this saved version?', interrupted: 'History stopped after {moved} of {total} steps.',
    now: 'Now', noSteps: 'No changes yet.', older: 'Steps from before the last reload are kept as autosave versions:', showVersions: 'Show versions', undone: 'Undone: click to redo up to here', more: '… {n} more',
    enabled: 'Save versions automatically', every: 'Every', keep: 'Keep', versions: '{n} versions',
    where: 'Where', browser: 'In this browser (always)', folder: 'Also in folder: {name}',
    noFolder: 'No folder chosen', choose: 'Choose folder…', fixed: 'Also save into the app\'s Autosave folder (Files app)', change: 'Change folder…', forget: 'Stop using folder',
    regrant: 'Allow folder access again', folderUnsupported: 'This browser can only keep autosaves inside the browser. Use the desktop app or Chrome/Edge to also save into a folder.',
    androidStorage: 'Autosaves stay inside this app. Download a saved version below to keep a file.',
    saveNow: 'Save version now', saving: 'Saving…', last: 'Last saved {time}', never: 'Not saved yet',
    list: 'Saved versions', loadingVersions: 'Loading versions…', empty: 'No versions yet.', restore: 'Restore', confirm: 'Replace current project?',
    download: 'Download', remove: 'Delete', missingVersion: 'That saved version is no longer available.', restored: 'Version restored. The project before it was saved as a version.',
    reasons_auto: 'auto', reasons_manual: 'manual', reasons_hidden: 'on leave', 'reasons_before-restore': 'before restore',
    sec: '{n} s', min: '{n} min'
}, de: {
    history: 'Projektverlauf', autosave: 'Autospeichern', autosaveLink: 'Autospeichern…', close: 'Schließen',
    cancel: 'Abbrechen', confirmDelete: 'Diese gespeicherte Version löschen?', interrupted: 'Der Verlauf stoppte nach {moved} von {total} Schritten.',
    now: 'Jetzt', noSteps: 'Noch keine Änderungen.', older: 'Schritte von vor dem letzten Neuladen sind als Autospeicherungen erhalten:', showVersions: 'Versionen zeigen', undone: 'Rückgängig gemacht: klicken, um bis hier wiederherzustellen',
    more: '… {n} weitere',
    enabled: 'Versionen automatisch speichern', every: 'Alle', keep: 'Behalten', versions: '{n} Versionen',
    where: 'Speicherort', browser: 'In diesem Browser (immer)', folder: 'Zusätzlich im Ordner: {name}',
    noFolder: 'Kein Ordner gewählt', choose: 'Ordner wählen…', fixed: 'Zusätzlich im Autosave-Ordner der App speichern (Dateien-App)', change: 'Ordner ändern…', forget: 'Ordner nicht mehr verwenden',
    regrant: 'Ordnerzugriff erneut erlauben', folderUnsupported: 'Dieser Browser kann Autospeicherungen nur im Browser ablegen. Mit der Desktop-App oder Chrome/Edge auch in einem Ordner.',
    androidStorage: 'Autospeicherungen bleiben in dieser App. Lade unten eine gespeicherte Version herunter, um eine Datei zu behalten.',
    saveNow: 'Version jetzt speichern', saving: 'Speichert…', last: 'Zuletzt gespeichert {time}', never: 'Noch nicht gespeichert',
    list: 'Gespeicherte Versionen', loadingVersions: 'Versionen werden geladen…', empty: 'Noch keine Versionen.', restore: 'Wiederherstellen', confirm: 'Aktuelles Projekt ersetzen?',
    download: 'Herunterladen', remove: 'Löschen', missingVersion: 'Diese gespeicherte Version ist nicht mehr verfügbar.', restored: 'Version wiederhergestellt. Der vorherige Stand wurde als Version gesichert.',
    reasons_auto: 'automatisch', reasons_manual: 'manuell', reasons_hidden: 'beim Verlassen', 'reasons_before-restore': 'vor Wiederherstellen',
    sec: '{n} s', min: '{n} min'
}});

const INTERVALS = [15, 30, 60, 120, 300, 600];
const KEEPS = [10, 30, 50, 100, 200];
const SHOW_STEPS = 100;
const button = {minHeight: 36, padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: 6,
    background: '#fff', color: '#0f172a', fontSize: 12, cursor: 'pointer'};
const row = {display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap'};

const stepRow = (current, undone) => ({display: 'block', width: '100%', textAlign: 'left', border: 0, borderRadius: 4,
    padding: '4px 8px', minHeight: 26, fontSize: 12, cursor: current ? 'default' : 'pointer', whiteSpace: 'nowrap',
    overflow: 'hidden', textOverflow: 'ellipsis', boxSizing: 'border-box', flexShrink: 0,
    background: current ? '#e0f2fe' : 'transparent', color: undone ? '#94a3b8' : '#0f172a',
    fontWeight: current ? 600 : 400, fontStyle: undone ? 'italic' : 'normal'});
const linkButton = {border: 0, background: 'none', color: '#0369a1', fontSize: 12, cursor: 'pointer', padding: '2px 4px'};
// A dropdown under the menu-bar History button (top right when it is not there).
const historyButton = () => document.querySelector('[data-testid="bw-global-history"]');
const anchor = () => {
    const width = Math.min(340, Math.max(0, window.innerWidth - 16));
    const rect = historyButton()?.getBoundingClientRect();
    const below = rect?.width ? rect.bottom + 4 : 56;
    const top = window.innerHeight - below < 160 ? 8 : below;
    const horizontal = rect?.width ?
        {left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))} : {right: 8};
    return {top, ...horizontal, width, maxHeight: Math.max(0, window.innerHeight - top - 8)};
};

const localeOf = () => {
    try {
        return window.__brickwrightStore.getState().locales.locale;
    } catch (e) {
        return 'en';
    }
};

class HistoryPanel extends React.Component {
    constructor (props) {
        super(props);
        this.state = {view: props.view, undo: null, timeline: null, autosave: null, versions: [], confirm: null,
            versionsLoading: true, versionsError: '', message: '', busy: false, position: anchor()};
        this.root = React.createRef();
        this.opener = document.activeElement;
        this.running = false;
        this.versionRequest = 0;
        this.handleResize = () => this.setState({position: anchor()});
        // A dropdown: a press anywhere else closes it (the History button toggles it).
        this.handleOutside = event => {
            const target = event.target;
            if (this.root.current && !this.root.current.contains(target) &&
                !(target.closest && target.closest('[data-testid="bw-global-history"]'))) this.close(false);
        };
        this.list = React.createRef();
        this.handleKey = event => {
            if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
                event.altKey || event.ctrlKey || event.metaKey ||
                (event.target !== document.body && !this.root.current?.contains(event.target))) return;
            event.preventDefault();
            if (this.state.confirm && !this.running) this.cancelConfirmation();
            else this.close();
        };
        // Arrow keys walk the steps, Home/End jump to the newest/oldest; Enter
        // and Space press the focused step like any button.
        this.handleListKey = event => {
            if (event.defaultPrevented || event.isComposing || event.nativeEvent?.isComposing ||
                event.altKey || event.ctrlKey || event.metaKey || !this.list.current) return;
            const steps = Array.from(this.list.current.querySelectorAll('button:not([disabled])'));
            const at = steps.indexOf(document.activeElement);
            const next = {ArrowDown: at + 1, ArrowUp: at < 0 ? steps.length - 1 : at - 1,
                Home: 0, End: steps.length - 1}[event.key];
            if (next === undefined || !steps.length) return;
            event.preventDefault();
            steps[Math.max(0, Math.min(steps.length - 1, next))].focus();
        };
    }
    componentDidMount () {
        this.unsubscribeUndo = subscribeUndoState(undo => this.setState({undo, timeline: timeline('workspace')}));
        document.addEventListener('pointerdown', this.handleOutside, true);
        this.unsubscribeAutosave = subscribeAutosave(autosave => {
            const revision = autosave.versionsRevision ?? autosave.lastSavedId ?? 0;
            const changed = revision !== this.versionsRevision;
            this.versionsRevision = revision;
            this.setState({autosave});
            if (changed) this.refreshVersions();
        });
        document.addEventListener('keydown', this.handleKey);
        window.addEventListener('resize', this.handleResize);
        this.focusPanel();
    }
    componentDidUpdate (prevProps, prevState) {
        // Keep "Now" in view when the list first appears (long redo tails push it down).
        const shown = Boolean(prevState.timeline) !== Boolean(this.state.timeline) || prevState.view !== this.state.view;
        if (shown && this.list.current) {
            const now = this.list.current.querySelector('[aria-selected="true"]');
            if (now && now.scrollIntoView) now.scrollIntoView({block: 'nearest'});
        }
        if (prevProps.view !== this.props.view || prevProps.opened !== this.props.opened) {
            this.setState({view: this.props.view, confirm: null, message: ''}, () => this.focusPanel());
        } else if (prevState.view !== this.state.view) {
            this.focusPanel();
        }
    }
    componentWillUnmount () {
        this.versionRequest++;
        this.unsubscribeUndo();
        this.unsubscribeAutosave();
        document.removeEventListener('keydown', this.handleKey);
        document.removeEventListener('pointerdown', this.handleOutside, true);
        window.removeEventListener('resize', this.handleResize);
    }
    close (returnFocus = true) {
        this.props.onClose();
        if (returnFocus) {
            const opener = this.opener?.isConnected && this.opener.getClientRects().length &&
                this.opener !== document.body ? this.opener : historyButton();
            opener?.focus({preventScroll: true});
        }
    }

    focusPanel () {
        this.root.current?.querySelector('[data-testid="bw-history-close"]')?.focus({preventScroll: true});
    }

    changeView (view) {
        this.setState({view, confirm: null, message: ''});
    }

    confirmVersion (id, action, trigger) {
        this.confirmTrigger = trigger;
        this.setState({confirm: {id, action}}, () =>
            this.root.current?.querySelector('[data-testid="bw-autosave-cancel-confirm"]')?.focus());
    }

    cancelConfirmation () {
        const {id, action} = this.state.confirm;
        this.setState({confirm: null}, () => {
            const trigger = this.confirmTrigger?.isConnected ? this.confirmTrigger :
                this.root.current?.querySelector(`[data-version-id="${id}"] [data-autosave-action="${action}"]`);
            trigger?.focus();
        });
    }

    async refreshVersions () {
        const request = ++this.versionRequest;
        if (!this.state.versions.length) this.setState({versionsLoading: true, versionsError: ''});
        try {
            const versions = await listVersions();
            if (request !== this.versionRequest) return;
            const {confirm} = this.state;
            const expired = confirm && !versions.some(version => version.id === confirm.id);
            const focusLost = expired && document.activeElement?.closest?.('[data-version-id]')?.dataset.versionId ===
                String(confirm.id);
            if (expired) this.confirmTrigger = null;
            this.setState({versions, versionsLoading: false, versionsError: '', ...(expired ? {confirm: null} : {})}, () => {
                if (focusLost && document.activeElement === document.body) this.focusPanel();
            });
        } catch (error) {
            if (request === this.versionRequest) {
                this.setState({versionsLoading: false, versionsError: String(error?.message || error)});
            }
        }
    }

    async run (work) {
        if (this.running) return;
        this.running = true;
        this.setState({busy: true, message: ''});
        try {
            const message = await work();
            if (this.root.current) this.setState({message: typeof message === 'string' ? message : ''});
        } catch (error) {
            if (this.root.current) this.setState({message: String(error?.message || error)});
        } finally {
            this.running = false;
            if (this.root.current) this.setState({busy: false});
        }
    }

    renderHistory (L) {
        const {timeline, busy} = this.state;
        if (!timeline) return null;
        const {past, future} = timeline;
        // Undo steps live in memory; after a reload the autosave versions are the way back.
        if (!past.length && !future.length) {
            return <p style={{fontSize: 12, margin: '4px 8px'}}>{t(L, 'noSteps')}
                {this.state.versions.length ? <> {t(L, 'older')} <button type="button" style={linkButton}
                    data-testid="bw-history-show-versions" onClick={() => this.changeView('autosave')}>
                    {t(L, 'showVersions')}</button></> : null}</p>;
        }
        const shownFuture = future.slice(0, SHOW_STEPS);
        const jump = steps => this.run(async () => {
            const moved = await moveHistory(steps, 'workspace');
            const total = Math.abs(steps);
            return moved === total ? '' : t(L, 'interrupted', {moved, total});
        });
        return <div role="listbox" aria-label={t(L, 'history')} data-testid="bw-history-list" ref={this.list}
            onKeyDown={this.handleListKey}
            style={{maxHeight: 340, overflow: 'auto', display: 'flex', flexDirection: 'column'}}>
            {future.length > SHOW_STEPS ? <span style={stepRow(false, true)}>{t(L, 'more', {n: future.length - SHOW_STEPS})}</span> : null}
            {shownFuture.map((label, i) => ({label, distance: i + 1})).reverse().map(({label, distance}) =>
                <button key={`f${distance}`} type="button" role="option" aria-selected={false} disabled={busy}
                    data-testid={`bw-history-step-${distance}`} title={t(L, 'undone')}
                    style={stepRow(false, true)} onClick={() => jump(distance)}>{label}</button>)}
            <span role="option" aria-selected style={stepRow(true, false)}>● {t(L, 'now')}</span>
            {past.slice(0, SHOW_STEPS).map((label, i) =>
                <button key={`p${i}`} type="button" role="option" aria-selected={false} disabled={busy}
                    data-testid={`bw-history-step--${i + 1}`} style={stepRow(false, false)}
                    onClick={() => jump(-(i + 1))}>{label}</button>)}
            {past.length > SHOW_STEPS ? <span style={stepRow(false, true)}>{t(L, 'more', {n: past.length - SHOW_STEPS})}</span> : null}
        </div>;
    }

    renderAutosave (L) {
        const {autosave, versions, confirm, busy, versionsLoading, versionsError} = this.state;
        if (!autosave) return null;
        const {settings, folder} = autosave;
        const lastSavedAt = versions[0]?.at || ((versionsLoading || versionsError) ? autosave.lastSavedAt : 0);
        const label = s => (s < 60 ? t(L, 'sec', {n: s}) : t(L, 'min', {n: s / 60}));
        return <div style={{display: 'grid', gap: 10, fontSize: 12}}>
            <label style={row}><input type="checkbox" checked={settings.enabled} data-testid="bw-autosave-enabled"
                onChange={event => writeSettings({enabled: event.target.checked})} /> {t(L, 'enabled')}</label>
            <div style={row}>
                <label>{t(L, 'every')} <select value={settings.intervalSec} data-testid="bw-autosave-interval"
                    onChange={event => writeSettings({intervalSec: Number(event.target.value)})}>
                    {INTERVALS.concat(INTERVALS.includes(settings.intervalSec) ? [] : [settings.intervalSec])
                        .map(s => <option key={s} value={s}>{label(s)}</option>)}</select></label>
                <label>{t(L, 'keep')} <select value={settings.keep} data-testid="bw-autosave-keep"
                    onChange={event => writeSettings({keep: Number(event.target.value)})}>
                    {KEEPS.concat(KEEPS.includes(settings.keep) ? [] : [settings.keep])
                        .map(n => <option key={n} value={n}>{t(L, 'versions', {n})}</option>)}</select></label>
            </div>
            <div style={{display: 'grid', gap: 6}}>
                <strong>{t(L, 'where')}</strong>
                <span>✓ {t(L, 'browser')}</span>
                {folderPickerAvailable() ? <>
                    <span data-testid="bw-autosave-folder">{folder ? `✓ ${t(L, 'folder', {name: folder.name})}` : t(L, 'noFolder')}</span>
                    <div style={row}>
                        {folder && fixedFolder() ? null : <button type="button" style={button} disabled={busy}
                            data-testid="bw-autosave-choose-folder" onClick={() => this.run(() => chooseFolder().then(() => ''))}>
                            {t(L, fixedFolder() ? 'fixed' : folder ? 'change' : 'choose')}</button>}
                        {folder ? <button type="button" style={button} disabled={busy}
                            onClick={() => this.run(() => clearFolder().then(() => ''))}>{t(L, 'forget')}</button> : null}
                        {folder && folder.kind === 'browser' && autosave.folderError ? <button type="button" style={button}
                            disabled={busy} onClick={() => this.run(() => regrantFolder().then(() => ''))}>{t(L, 'regrant')}</button> : null}
                    </div>
                </> : <span>{t(L, isAndroidApp() ? 'androidStorage' : 'folderUnsupported')}</span>}
                {autosave.folderError ? <span role="alert" style={{color: '#b91c1c'}}>{autosave.folderError}</span> : null}
            </div>
            <div style={row}>
                <button type="button" style={button} disabled={busy || autosave.saving} data-testid="bw-autosave-save-now"
                    onClick={() => this.run(() => saveNow('manual').then(() => ''))}>
                    {autosave.saving ? t(L, 'saving') : t(L, 'saveNow')}</button>
                <span>{lastSavedAt ? t(L, 'last', {time: new Date(lastSavedAt).toLocaleTimeString()}) :
                    (!versionsLoading && !versionsError && t(L, 'never'))}</span>
            </div>
            {autosave.lastError ? <span role="alert" style={{color: '#b91c1c'}}>{autosave.lastError}</span> : null}
            <strong>{t(L, 'list')}</strong>
            {versionsError ? <span role="alert" style={{color: '#b91c1c'}}>{versionsError}</span> : null}
            {versions.length ? <div style={{display: 'grid', gap: 4, maxHeight: 260, overflow: 'auto'}} data-testid="bw-autosave-versions">
                {versions.map(version => <div key={version.id} data-version-id={version.id} style={{...row, justifyContent: 'space-between',
                    borderBottom: '1px solid #e2e8f0', paddingBottom: 4}}>
                    <span>{new Date(version.at).toLocaleString()} · {version.title} · {Math.max(1, Math.round(version.size / 1024))} KB
                        {version.reason ? ` · ${t(L, `reasons_${version.reason}`)}` : ''}</span>
                    <span style={row}>
                        {confirm?.id === version.id ? <>
                            <span>{t(L, confirm.action === 'restore' ? 'confirm' : 'confirmDelete')}</span>
                            <button type="button" style={button} disabled={busy}
                                data-testid="bw-autosave-cancel-confirm" onClick={() => this.cancelConfirmation()}>
                                {t(L, 'cancel')}</button>
                            {confirm.action === 'restore' ? <button type="button" style={{...button, borderColor: '#f59e0b'}}
                                disabled={busy} data-testid="bw-autosave-confirm-restore"
                                onClick={() => this.run(async () => {
                                    await restoreVersion(version.id);
                                    if (this.root.current && this.state.confirm) {
                                        this.setState({confirm: null}, () => this.focusPanel());
                                    }
                                    return t(L, 'restored');
                                })}>{t(L, 'restore')}</button> :
                                <button type="button" style={{...button, borderColor: '#f59e0b'}} disabled={busy}
                                    data-testid="bw-autosave-confirm-delete"
                                    onClick={() => this.run(async () => {
                                        await deleteVersion(version.id);
                                        if (this.root.current && this.state.confirm) {
                                            this.setState({confirm: null}, () => this.focusPanel());
                                        }
                                    })}>{t(L, 'remove')}</button>}
                        </> : <>
                            <button type="button" style={button} disabled={busy} data-testid="bw-autosave-restore"
                                data-autosave-action="restore"
                                onClick={event => this.confirmVersion(version.id, 'restore', event.currentTarget)}>
                                {t(L, 'restore')}</button>
                            <button type="button" style={button} disabled={busy} onClick={() => this.run(async () => {
                                const record = await readVersion(version.id);
                                if (!record) throw new Error(t(L, 'missingVersion'));
                                downloadBlob(`${record.title} ${new Date(record.at).toISOString().slice(0, 16).replace(':', '-')}.sb3`, record.blob);
                            })}>{t(L, 'download')}</button>
                            <button type="button" style={button} disabled={busy} aria-label={t(L, 'remove')}
                                data-autosave-action="delete"
                                onClick={event => this.confirmVersion(version.id, 'delete', event.currentTarget)}>✕</button>
                        </>}
                    </span>
                </div>)}
            </div> : !versionsError && <span role="status">{t(L, versionsLoading ? 'loadingVersions' : 'empty')}</span>}
        </div>;
    }
    render () {
        const L = localeOf();
        const {view, message, undo} = this.state;
        const autosave = view === 'autosave';
        return <div ref={this.root} data-testid="bw-history-panel" role="dialog"
            aria-label={t(L, autosave ? 'autosave' : 'history')} aria-busy={this.state.busy} style={{...this.state.position, position: 'fixed',
                zIndex: 2147482000, overflow: 'auto', background: '#fff',
                color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,.18)',
                padding: 6, font: '13px system-ui, sans-serif', boxSizing: 'border-box'}}>
            <div style={{...row, justifyContent: 'space-between', padding: '2px 4px 6px', borderBottom: '1px solid #e2e8f0',
                marginBottom: 4}}>
                <strong>{t(L, autosave ? 'autosave' : 'history')}</strong>
                <span style={row}>
                    <button type="button" style={linkButton} disabled={this.state.busy} data-testid={`bw-history-tab-${autosave ? 'history' : 'autosave'}`}
                        onClick={() => this.changeView(autosave ? 'history' : 'autosave')}>
                        {t(L, autosave ? 'history' : 'autosaveLink')}</button>
                    <button type="button" style={linkButton} aria-label={t(L, 'close')} data-testid="bw-history-close"
                        onClick={() => this.close()}>✕</button>
                </span>
            </div>
            {autosave ? <div style={{padding: '0 4px'}}>{this.renderAutosave(L)}</div> : this.renderHistory(L)}
            {!autosave && undo && undo.error ? <p role="alert" style={{color: '#b91c1c', fontSize: 12, margin: '4px 8px'}}>{undo.error}</p> : null}
            {message ? <p role="status" style={{fontSize: 12, margin: '4px 8px'}}>{message}</p> : null}
        </div>;
    }
}

HistoryPanel.propTypes = {
    onClose: PropTypes.func.isRequired,
    opened: PropTypes.number,
    view: PropTypes.oneOf(['history', 'autosave'])
};

let opened = 0;
const panels = new WeakMap();

// The toolbar toggles History. Settings always opens the saved-version view.
export const renderHistoryPanel = (host, view) => {
    const wanted = view === 'autosave' ? 'autosave' : 'history';
    const panel = panels.get(host);
    const close = () => {
        panels.delete(host);
        ReactDOM.unmountComponentAtNode(host);
    };
    if (panel?.state.view === wanted) {
        if (wanted === 'history') panel.close();
        else {
            panel.focusPanel();
            if (panel.state.versionsError) panel.refreshVersions();
        }
        return;
    }
    const mounted = ReactDOM.render(<HistoryPanel opened={++opened} view={wanted} onClose={close} />, host);
    panels.set(host, mounted);
};
