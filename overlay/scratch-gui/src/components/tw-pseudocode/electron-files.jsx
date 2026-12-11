// SPDX-License-Identifier: BSD-3-Clause
import React from 'react';
import {createPortal} from 'react-dom';
import downloadBlob from '../../lib/download-blob.js';
import {archiveLimit, exportPreview, importPreview} from '../../lib/bw-basic/electron-archive.js';

import {tapeProjects, tapeExport, tapeImport} from '../../lib/bw-basic/electron-tape.js';

const button = {padding: '7px 12px', borderRadius: 5, border: '1px solid #94a3b8', cursor: 'pointer'};
const line = {display: 'flex', gap: 8, alignItems: 'center'};
const actions = {...line, flexWrap: 'wrap', justifyContent: 'flex-end'};

// Mounted only alongside the gallery-owned learner selector. Keep the bytes
// and selections out of the editor's document, project and undo history.
export default class ElectronFiles extends React.Component {
    state = {};

    componentWillUnmount () {
        this.pending = null;
    }

    close = () => {
        this.pending = null;
        this.setState({plan: null, error: null});
    };

    preview (plan, importing) {
        const selected = plan.rows.map(row => row.name).filter(name => name !== 'visitors');
        this.setState({plan, importing, selected, tape: null, confirmed: false, busy: false, error: null});
    }

    options () {
        const {book, lesson: {id, api}, slot} = this.props;
        return {book, id, api, slot};
    }

    start = () => {
        try {
            this.preview(exportPreview(this.options()), false);
        } catch {
            this.preview({rows: []}, false);
            this.setState({error: this.props.german ? 'Lesefehler beim Öffnen der Lernstände.' :
                'Could not read the saved work.'});
        }
    };

    read = async event => {
        const file = event.target.files[0];
        event.target.value = '';
        if (!file) return;
        const request = this.pending = {};
        this.setState({busy: true, error: null});
        try {
            if (file.size > archiveLimit) throw Error('File too large');
            const bytes = new Uint8Array(await file.arrayBuffer());
            if (this.pending !== request) return;
            const isTape = (bytes[0] === 85 && bytes[1] === 69) || (bytes[0] === 31 && bytes[1] === 139);
            const plan = isTape ? await tapeImport(this.options(), bytes, this.props.german) :
                importPreview(this.options(), new TextDecoder('utf-8', {fatal: true}).decode(bytes));
            if (this.pending === request) this.preview(plan, true);
        } catch {
            if (this.pending !== request) return;
            // Never leave a previous valid import ready after a failed read.
            this.start();
            this.setState({error: this.props.german ?
                'Ungültige Electron-Datei oder größer als 256 KiB.' : 'Invalid Electron file or larger than 256 KiB.'});
        }
    };

    previewTape (name) {
        try {
            const tape = tapeExport(this.state.plan, name, this.props.german);
            this.setState({tape, error: null});
        } catch {
            this.setState({tape: null, error: this.props.german ?
                'Für die 32-KiB-Kassette nicht darstellbar. Mit JSON bleibt alles erhalten.' :
                'This work does not fit the 32 KiB tape format. JSON preserves the full project.'});
        }
    }

    submit = async () => {
        const {plan, selected, importing, tape} = this.state;
        const {german, slot, lesson, onImport} = this.props;
        const request = this.pending = {};
        this.setState({busy: true, error: null});
        try {
            if (importing) {
                plan.apply(selected, this.state.confirmed);
                onImport();
            } else if (tape) {
                await downloadBlob(tape.filename, new Blob([tape.bytes], {type: 'application/octet-stream'}), {
                    allowBrowserShare: false, isCurrent: () => this.pending === request
                });
            } else {
                const blob = new Blob([plan.encode(selected)], {type: 'application/json'});
                const stem = lesson.id === 'intro' ? 'learner' : lesson.id;
                await downloadBlob(`electron-${stem}-${slot}.json`, blob, {
                    allowBrowserShare: false, isCurrent: () => this.pending === request
                });
            }
            if (this.pending === request) this.close();
        } catch {
            if (this.pending === request) this.setState({busy: false, error: importing ?
                (german ? 'Import fehlgeschlagen. Speicherplatz und Änderungen in anderen Tabs prüfen, dann Datei erneut öffnen.' :
                    'Import failed. Check storage space and changes in other tabs, then reopen the file.') :
                (german ? 'Export fehlgeschlagen.' : 'Export failed.')});
        }
    };

    render () {
        const {german: de, slot, labels, lesson: {id}, book} = this.props;
        const {plan, selected, importing, busy, confirmed, error, tape} = this.state;
        const title = (de ? 'Lernstand' : 'Saved work') + ' · ' + labels.basicLearner + ' ' + slot + ' · ' +
            (id === 'intro' ? (de ? 'Alle Aktivitäten' : 'All activities') : id.toUpperCase());
        const replace = importing && plan?.rows.some(row => row.replaces && selected.includes(row.name));
        const available = book.persistent || Boolean(book.temporaryStore);
        const ready = !busy && (tape || selected?.length > 0) && (!replace || confirmed) && (!importing || available);
        return <>
            <button type="button" data-testid="bw-electron-files" title={title} onClick={this.start}>
                {de ? 'Lernstand übertragen…' : 'Transfer work…'}
            </button>
            {plan && createPortal(<dialog aria-label={title} data-testid="bw-electron-dialog"
                ref={node => { if (node && !node.open) node.showModal(); }}
                onCancel={this.close} onKeyDown={event => event.stopPropagation()}
                style={{boxSizing: 'border-box', width: 510, maxWidth: '95vw', maxHeight: '94vh',
                    border: '1px solid #94a3b8', borderRadius: 10, color: '#1e293b', background: '#fff',
                    font: '14px/1.45 system-ui, sans-serif', padding: 20}}>
                <div style={{display: 'grid', gap: 14}}>
                    <strong style={{fontSize: 17}}>{title}</strong>
                    <div style={actions}>
                        <input type="file" hidden accept=".json,.uef,.uef.gz,application/json,application/gzip" data-testid="bw-electron-file"
                            ref={node => { this.input = node; }} onChange={this.read} />
                        {(importing || tape) && <button type="button" disabled={busy} style={button}
                            onClick={() => tape ? this.setState({tape: null, error: null}) : this.start()}>
                            {de ? 'Zurück' : 'Back'}
                        </button>}
                        <button type="button" data-testid="bw-electron-choose" style={button}
                            disabled={busy || !available} onClick={() => this.input.click()}>
                            {de ? 'JSON oder UEF öffnen…' : 'Open JSON or UEF…'}
                        </button>
                    </div>
                    {!book.persistent && <span>{labels.basicProgressTemporary} {available ?
                        (de ? 'Vor dem Neuladen exportieren.' : 'Export before reloading.') :
                        (de ? 'Speicherfehler. Nur Export möglich.' : 'Storage error. Export only.')}</span>}
                    {error && <strong role="alert" style={{color: '#991b1b'}}>{error}</strong>}
                    {(plan.notice || tape) && <div role="status" style={{padding: 10, background: '#f0f7ff'}}>
                        <strong>{tape ? tape.filename : 'Acorn Electron · UEF'}</strong>
                        <div>{tape?.notice || plan.notice}</div>
                        {tape && <div>{de ? 'Projektversion starten. ! drücken (bei TURTLE auch Enter), dann L.' :
                            'In the project edition press ! (also Enter for TURTLE), then L.'}</div>}
                    </div>}
                    {!tape && <span>{importing ? (de ? 'Aus der Datei übernehmen' : 'Import from file') :
                        (de ? 'Als JSON-Datei speichern' : 'Save to JSON file')}</span>}
                    {!plan.rows.length && <span role="status">{importing ?
                        (de ? 'Keine passenden Daten. INTRO zeigt alle Aktivitäten.' :
                            'No matching records. Open INTRO to see all activities.') :
                        (de ? 'Noch nichts gespeichert.' : 'No saved work yet.')}</span>}
                    {!tape && plan.rows.length > 0 && <div style={{maxHeight: '42vh', overflow: 'auto'}}>
                        {plan.rows.map(({name, count, visitors, scores, replaces}) => {
                            const personal = name === 'visitors';
                            const summary = personal ? labels.basicWorkCount('greeter', visitors) :
                                scores ? labels.basicProgress(name, scores) : labels.basicWorkCount(name, count);
                            const checked = selected.includes(name);
                            return <div key={name} style={{...line, padding: '7px 3px', borderBottom: '1px solid #e2e8f0',
                                background: personal ? '#fffbeb' : 'transparent'}}>
                                <label style={{...line, flex: 1}}><input type="checkbox" disabled={busy} checked={checked} data-testid={'bw-file-' + name}
                                    onChange={() => this.setState({confirmed: false, selected: checked ?
                                        selected.filter(n => n !== name) : [...selected, name]})} />
                                <span style={{flex: 1}}>{personal ?
                                    (de ? 'GREETER · Private Namen und Antworten' : 'GREETER · Private names and replies') :
                                    name.toUpperCase()} · {summary}</span></label>
                                {!importing && tapeProjects.includes(name) &&
                                    <button type="button" style={button} data-testid={'bw-tape-' + name} disabled={busy}
                                        title={de ? 'Als Electron-Kassette speichern' : 'Save as Electron cassette'}
                                        aria-label={name.toUpperCase() + ' · UEF'} onClick={() => this.previewTape(name)}>
                                        UEF…
                                    </button>}
                                {replaces && <strong>{de ? 'Schon gespeichert' : 'Saved here'}</strong>}
                            </div>;
                        })}
                    </div>}
                    {!tape && selected.includes('visitors') && <strong>{de ?
                        'Gästedaten sind im Klartext lesbar. Nur mit Erlaubnis übertragen.' :
                        'Visitor details are plain text. Transfer only with permission.'}</strong>}
                    {replace && <label style={line}><input type="checkbox" data-testid="bw-electron-replace"
                        checked={confirmed} onChange={e => this.setState({confirmed: e.target.checked})} />
                        {de ? `Ausgewählte Daten von Person ${slot} überschreiben` :
                            `Replace selected saved work for learner ${slot}`}</label>}
                    <div style={actions}>
                        <button type="button" style={button} onClick={this.close} data-testid="bw-electron-cancel">
                            {de ? 'Abbrechen' : 'Cancel'}
                        </button>
                        <button type="button" data-testid={importing ? 'bw-electron-import' : 'bw-electron-export'}
                            disabled={!ready} onClick={this.submit}
                            style={{...button, color: 'white', background: ready ? '#075985' : '#64748b'}}>
                            {importing ? (de ? 'Importieren' : 'Import') : tape ? (de ? 'UEF speichern' : 'Save UEF') : (de ? 'JSON exportieren' : 'Export JSON')}
                            {!tape && ' (' + selected.length + ')'}
                        </button>
                    </div>
                </div>
            </dialog>, document.body)}
        </>;
    }
}
