// SPDX-License-Identifier: BSD-3-Clause
import React, {useEffect, useRef, useState} from 'react';
import PropTypes from 'prop-types';
import {connect} from 'react-redux';
import {createPortal} from 'react-dom';
import {makeT} from '../../lib/bw-i18n.js';
import {
    clearDiagnostics, diagnosticCaptureEnabled, diagnosticEntries, formatDiagnosticEntry,
    setDiagnosticCapture, subscribeToDiagnostics
} from '../../lib/bw-diagnostic-log.js';

// Our component, so a local table rather than react-intl — see lib/bw-i18n.js.
const DEBUG_LOG_L10N = {
    en: {
        title: 'Debug log',
        capture: 'Capture diagnostics',
        filter: 'Filter',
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
    const [status, setStatus] = useState('');
    const [, refresh] = useState(0);
    const dialog = useRef(null);
    const transcript = useRef(null);

    useEffect(() => {
        const show = () => { setStatus(''); setOpen(true); };
        window.addEventListener('bw-open-debug-log', show);
        return () => window.removeEventListener('bw-open-debug-log', show);
    }, []);
    useEffect(() => {
        if (!open) return undefined;
        dialog.current.showModal();
        const stop = subscribeToDiagnostics(() => refresh(previous => previous + 1));
        return stop;
    }, [open]);

    if (!open) return null;
    const text = diagnosticEntries().map(formatDiagnosticEntry)
        .filter(line => line.toLowerCase().includes(filter.trim().toLowerCase())).join('\n');
    const copy = async () => {
        const source = transcript.current;
        if (!source) return;
        try {
            await navigator.clipboard.writeText(text);
            if (transcript.current === source) setStatus(t('copied'));
        } catch {
            if (transcript.current !== source) return;
            source.focus();
            source.select();
            setStatus(t('selected'));
        }
    };

    return createPortal(<dialog ref={dialog} aria-labelledby="bw-debug-log-title" onClose={() => setOpen(false)}
        data-testid="bw-debug-log" style={{width: 'min(900px, 92vw)', padding: '1rem'}}>
        <h2 id="bw-debug-log-title">{t('title')}</h2>
        <div style={{display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center'}}>
            <label><input type="checkbox" checked={diagnosticCaptureEnabled()}
                onChange={event => setDiagnosticCapture(event.target.checked)} /> {t('capture')}</label>
            <label>{t('filter')} <input type="search" value={filter} onChange={event => setFilter(event.target.value)} /></label>
            <button type="button" onClick={copy} disabled={!text}>{t('copy')}</button>
            <button type="button" onClick={() => { clearDiagnostics(); setStatus(''); }}>{t('clear')}</button>
            <form method="dialog"><button type="submit">{t('close')}</button></form>
        </div>
        <textarea ref={transcript} readOnly aria-label={t('entries')} value={text}
            placeholder={t('empty')}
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
