// SPDX-License-Identifier: BSD-3-Clause
import React, {useEffect, useRef, useState} from 'react';
import PropTypes from 'prop-types';
import {connect} from 'react-redux';
import {createPortal} from 'react-dom';
import {makeT} from '../../lib/bw-i18n.js';
import {
    clearDiagnostics, diagnosticCaptureEnabled, diagnosticEntries, filterDiagnosticEntries, formatDiagnosticEntry,
    setDiagnosticCapture, subscribeToDiagnostics
} from '../../lib/bw-diagnostic-log.js';

// Our component, so a local table rather than react-intl — see lib/bw-i18n.js.
const DEBUG_LOG_L10N = {
    en: {
        title: 'Debug log',
        capture: 'Capture diagnostics',
        filter: 'Filter',
        level: 'Severity',
        allLevels: 'All levels',
        trace: 'Trace',
        debug: 'Debug',
        info: 'Info',
        warn: 'Warning',
        error: 'Error',
        noMatches: 'No entries match the filters.',
        waiting: 'Waiting for an event.',
        copy: 'Copy',
        clear: 'Clear',
        close: 'Close',
        copied: 'Copied.',
        selected: 'Log selected. Press Ctrl+C or Command+C to copy.',
        entries: 'Diagnostic log entries',
        empty: 'Enable capture and reproduce the issue.'
    },
    de: {
        title: 'Debug-Protokoll',
        capture: 'Diagnosedaten erfassen',
        filter: 'Filtern',
        level: 'Schweregrad',
        allLevels: 'Alle Stufen',
        trace: 'Ablauf',
        debug: 'Debug',
        info: 'Info',
        warn: 'Warnung',
        error: 'Fehler',
        noMatches: 'Keine Einträge passen zu den Filtern.',
        waiting: 'Warte auf ein Ereignis.',
        copy: 'Kopieren',
        clear: 'Leeren',
        close: 'Schließen',
        copied: 'Kopiert.',
        selected: 'Protokoll markiert. Zum Kopieren Strg+C oder Befehl+C drücken.',
        entries: 'Einträge des Diagnoseprotokolls',
        empty: 'Erfassung aktivieren und das Problem erneut herbeiführen.'
    }
};
const dt = makeT(DEBUG_LOG_L10N);

// settings-menu.jsx loads this panel lazily on the first open request and mounts it already open.
function DebugLog ({initiallyOpen = false, locale}) {
    const t = key => dt(locale, key);
    const [open, setOpen] = useState(initiallyOpen);
    const [filter, setFilter] = useState('');
    const [level, setLevel] = useState('');
    const [status, setStatus] = useState('');
    const [, refresh] = useState(0);
    const dialog = useRef(null);
    const transcript = useRef(null);
    const copyRevision = useRef(0);
    const resetCopy = () => {
        copyRevision.current++;
        setStatus('');
    };

    useEffect(() => {
        const show = () => {
            copyRevision.current++;
            setStatus('');
            setFilter('');
            setLevel('');
            setOpen(true);
        };
        window.addEventListener('bw-open-debug-log', show);
        return () => window.removeEventListener('bw-open-debug-log', show);
    }, []);
    useEffect(() => {
        if (!open) return undefined;
        if (!dialog.current.open) dialog.current.showModal();
        const update = () => refresh(previous => previous + 1);
        const stop = subscribeToDiagnostics(update);
        update();
        return stop;
    }, [open]);

    if (!open) return null;
    const rows = diagnosticEntries();
    const text = filterDiagnosticEntries(rows, {query: filter, level}).map(formatDiagnosticEntry).join('\n');
    const capture = diagnosticCaptureEnabled();
    const empty = rows.length ? t('noMatches') : capture ? t('waiting') : t('empty');
    const copy = async () => {
        const source = transcript.current;
        if (!source || !text) return;
        const revision = ++copyRevision.current;
        setStatus('');
        const current = () => transcript.current === source && copyRevision.current === revision && source.value === text;
        try {
            await navigator.clipboard.writeText(text);
            if (current()) setStatus(t('copied'));
        } catch {
            if (!current()) return;
            source.focus();
            source.select();
            setStatus(t('selected'));
        }
    };

    return createPortal(<dialog ref={dialog} aria-labelledby="bw-debug-log-title" onClose={() => { resetCopy(); setOpen(false); }}
        data-testid="bw-debug-log" style={{width: 'min(900px, 92vw)', padding: '1rem'}}>
        <h2 id="bw-debug-log-title">{t('title')}</h2>
        <div style={{display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center'}}>
            <label><input type="checkbox" checked={capture}
                onChange={event => setDiagnosticCapture(event.target.checked)} /> {t('capture')}</label>
            <label>{t('filter')} <input type="search" value={filter}
                onChange={event => { resetCopy(); setFilter(event.target.value); }} /></label>
            <label>{t('level')} <select value={level}
                onChange={event => { resetCopy(); setLevel(event.target.value); }}>
                <option value="">{t('allLevels')}</option>
                {['trace', 'debug', 'info', 'warn', 'error'].map(id => <option key={id} value={id}>{t(id)}</option>)}
            </select></label>
            <button type="button" onClick={copy} disabled={!text}>{t('copy')}</button>
            <button type="button" onClick={() => { resetCopy(); clearDiagnostics(); }} disabled={!rows.length}>{t('clear')}</button>
            <form method="dialog"><button type="submit">{t('close')}</button></form>
        </div>
        <textarea ref={transcript} readOnly aria-label={t('entries')} value={text}
            placeholder={empty}
            style={{width: '100%', minHeight: '45vh', marginTop: '0.75rem', fontFamily: 'monospace', boxSizing: 'border-box'}} />
        <div role="status">{status}</div>
    </dialog>, document.body);
}

DebugLog.propTypes = {
    initiallyOpen: PropTypes.bool,
    locale: PropTypes.string
};

const mapStateToProps = state => ({
    locale: state.locales && state.locales.locale
});

export default connect(mapStateToProps)(DebugLog);
