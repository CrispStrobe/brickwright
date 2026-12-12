import React from 'react';
import {browserLocale, makeT} from '../../lib/bw-i18n.js';

const t = makeT({
    en: {reset: 'Reset', help: 'Screen help', fullScreen: 'Full screen', exitFullScreen: 'Exit full screen', exportFiles: 'Export files', exportImage: 'Save image'},
    de: {reset: 'Neustart', help: 'Hilfe zum Bildschirm', fullScreen: 'Vollbild', exitFullScreen: 'Vollbild verlassen', exportFiles: 'Dateien exportieren', exportImage: 'Abbild speichern'}
});

// The screen-face chrome (screen-face.jsx): action buttons are small keys,
// help, reset and full screen are bare glyphs in the header.
const button = {background: '#1f2937', color: '#e5e7eb', border: '1px solid #374151', borderRadius: 4,
    padding: '1px 8px', font: '600 11px system-ui, sans-serif', cursor: 'pointer', whiteSpace: 'nowrap'};
const glyph = {background: 'transparent', color: '#cbd5e1', border: 0, padding: '0 4px',
    cursor: 'pointer', font: 'inherit'};
// The accessible name stays the words; only the glyph is drawn.
const srOnly = {position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden',
    clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0};

export default function MachineScreenHeader({title, help, isFullScreen, onToggleFullScreen, onExportFiles, exportFileName, onExportImage, exportImageLabel, onImportFile, importFileLabel, onReset, exportBusy, locale = browserLocale(), children}) {
    const [helpOpen, setHelpOpen] = React.useState(false);
    return (
        <header style={{position: 'relative', display: 'flex', alignItems: 'center', gap: 6,
            padding: '3px 8px', background: '#111827', color: '#cbd5e1', fontSize: 12, flexShrink: 0}}>
            <span style={{flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'}}>{title}</span>
            {children}
            {onImportFile && (
                <button type="button" style={button} disabled={exportBusy} onClick={onImportFile}>
                    {importFileLabel}
                </button>
            )}
            {onExportFiles && (
                <button type="button" style={button} disabled={exportBusy} onClick={onExportFiles}>
                    {exportFileName || t(locale, 'exportFiles')}
                </button>
            )}
            {onExportImage && (
                <button type="button" style={button} disabled={exportBusy} onClick={onExportImage}>
                    {exportImageLabel || t(locale, 'exportImage')}
                </button>
            )}
            {onReset && (
                <button type="button" style={glyph} data-testid="bw-machine-terminal-reset"
                    aria-label={t(locale, 'reset')} title={t(locale, 'reset')} onClick={onReset}>↻</button>
            )}
            {help && (
                <button type="button" style={glyph} aria-label={t(locale, 'help')} title={t(locale, 'help')}
                    aria-expanded={helpOpen} onClick={() => setHelpOpen(!helpOpen)}>ⓘ</button>
            )}
            {onToggleFullScreen && (
                <button type="button" style={glyph} data-testid="bw-machine-fullscreen"
                    title={t(locale, isFullScreen ? 'exitFullScreen' : 'fullScreen')} onClick={onToggleFullScreen}>
                    <span aria-hidden="true">{isFullScreen ? '⤡' : '⤢'}</span>
                    <span style={srOnly}>{t(locale, isFullScreen ? 'exitFullScreen' : 'fullScreen')}</span>
                </button>
            )}
            {helpOpen && <div role="note" style={{position: 'absolute', top: '100%', right: 8, zIndex: 5,
                maxWidth: 'min(30rem, 95%)', padding: 8, borderRadius: 4, background: '#1e293b'}}>{help}</div>}
        </header>
    );
}
