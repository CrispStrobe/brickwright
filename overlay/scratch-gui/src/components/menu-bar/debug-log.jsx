// SPDX-License-Identifier: BSD-3-Clause
import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
    clearDiagnostics, diagnosticCaptureEnabled, diagnosticEntries, formatDiagnosticEntry,
    setDiagnosticCapture, subscribeToDiagnostics
} from '../../lib/bw-diagnostic-log.js';

export default function DebugLog ({initiallyOpen = false}) {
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
        try {
            await navigator.clipboard.writeText(text);
            setStatus('Copied.');
        } catch {
            transcript.current.focus();
            transcript.current.select();
            setStatus('Log selected. Press Ctrl+C or Command+C to copy.');
        }
    };

    return createPortal(<dialog ref={dialog} aria-labelledby="bw-debug-log-title" onClose={() => setOpen(false)}
        data-testid="bw-debug-log" style={{width: 'min(900px, 92vw)', padding: '1rem'}}>
        <h2 id="bw-debug-log-title">Debug log</h2>
        <div style={{display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center'}}>
            <label><input type="checkbox" checked={diagnosticCaptureEnabled()}
                onChange={event => setDiagnosticCapture(event.target.checked)} /> Capture diagnostics</label>
            <label>Filter <input type="search" value={filter} onChange={event => setFilter(event.target.value)} /></label>
            <button type="button" onClick={copy} disabled={!text}>Copy</button>
            <button type="button" onClick={() => { clearDiagnostics(); setStatus(''); }}>Clear</button>
            <form method="dialog"><button type="submit">Close</button></form>
        </div>
        <textarea ref={transcript} readOnly aria-label="Diagnostic log entries" value={text}
            placeholder="Enable capture and reproduce the issue."
            style={{width: '100%', minHeight: '45vh', marginTop: '0.75rem', fontFamily: 'monospace', boxSizing: 'border-box'}} />
        <div role="status">{status}</div>
    </dialog>, document.body);
}
