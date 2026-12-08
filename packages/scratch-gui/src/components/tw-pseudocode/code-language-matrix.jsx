import React from 'react';
import downloadBlob from '../../lib/download-blob.js';
import {exportLanguageMatrix, filterLanguageMatrix, languageMatrix, matrixMachineFilter}
    from '../../lib/bw-matrix/language-matrix.js';

const defaults = {machine: null, language: '', status: 'profiles', query: ''};
const cell = {padding: '5px 8px', border: '1px solid #bfdbfe', textAlign: 'left', verticalAlign: 'top'};
const header = {...cell, position: 'sticky', top: 0, background: '#e0edff', zIndex: 1};

export default function CodeLanguageMatrix ({
    current, environment, german, heading, stageLabel, initialFilters, onFilters, onClose, onExamples
}) {
    const t = (en, de) => german ? de : en;
    const search = React.useRef(null);
    const results = React.useRef(null);
    const [filters, setFilters] = React.useState(initialFilters || defaults);
    const [exportError, setExportError] = React.useState('');
    const [exporting, setExporting] = React.useState(false);
    const {remoteImages, remoteToolchains, riscvHosted, usbAvailable} = environment;
    const model = React.useMemo(() => languageMatrix({remoteImages, remoteToolchains, riscvHosted, usbAvailable}, stageLabel),
        [remoteImages, remoteToolchains, riscvHosted, usbAvailable, stageLabel]);
    const machine = matrixMachineFilter(model.machines, filters.machine, current);
    const kindLabels = german ?
        {browser: 'In der App', simulator: 'Simulator', hardware: 'Gerät', export: 'Export',
            conversion: 'Konvertierung', build: 'Nur Build', guest: 'Gastbetriebssystem', artifact: 'Programmdatei'} :
        {browser: 'In app', simulator: 'Simulator', hardware: 'Physical device', export: 'Export',
            conversion: 'Conversion', build: 'Build only', guest: 'Guest OS', artifact: 'Application file'};
    const activeFilters = {...filters, machine};
    const rows = filterLanguageMatrix(model.rows, activeFilters, kindLabels);
    const count = rows.reduce((total, row) => total + row.routes.length, 0);
    React.useEffect(() => search.current?.focus({preventScroll: true}), []);
    React.useLayoutEffect(() => {
        results.current.scrollTop = 0;
    }, [machine, filters.language, filters.status, filters.query]);

    const changeFilters = change => {
        const next = {...filters, ...change};
        setFilters(next);
        onFilters(next);
        setExportError('');
    };

    const download = async () => {
        const data = exportLanguageMatrix(rows, activeFilters, environment);
        setExporting(true);
        setExportError('');
        try {
            await downloadBlob('brickwright-language-matrix.json', new Blob([JSON.stringify(data, null, 2) + '\n'],
                {type: 'application/json'}), {allowBrowserShare: false});
        } catch (error) {
            setExportError(t('Could not export the matrix.', 'Die Matrix konnte nicht exportiert werden.') +
                (error.message ? ` ${error.message}` : ''));
        } finally {
            setExporting(false);
        }
    };

    return <section id="bw-language-matrix" data-testid="bw-matrix-panel" aria-label={heading}
        onKeyDown={event => {
            if (event.key === 'Escape' && !event.defaultPrevented) {
                event.preventDefault();
                event.stopPropagation();
                onClose();
            }
        }}
        style={{padding: 8, background: '#eff6ff', border: '1px solid #bfdbfe', maxHeight: '50vh',
            minHeight: 0, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 6, overflow: 'auto'}}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8}}>
            <strong>{heading}</strong>
            <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                <button type="button" onClick={download} disabled={!rows.length || exporting}
                    data-testid="bw-matrix-export">{t('Download JSON', 'JSON herunterladen')}</button>
                <button type="button" onClick={onClose} data-testid="bw-matrix-close"
                    title={t('Close matrix', 'Matrix schließen')} aria-label={t('Close matrix', 'Matrix schließen')}>×</button>
            </div>
        </div>
        <div style={{display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center'}}>
            <input ref={search} type="search" value={filters.query} data-testid="bw-matrix-search"
                aria-label={t('Search profiles', 'Profile suchen')} placeholder={t('Search profiles…', 'Profile suchen…')}
                onChange={event => changeFilters({query: event.target.value})} />
            <label>{t('Machine', 'Maschine')}{' '}
                <select data-testid="bw-matrix-machine-filter" value={machine}
                    onChange={event => changeFilters({machine: event.target.value})}>
                    <option value="">{t('All machines', 'Alle Maschinen')}</option>
                    {model.machines.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
            </label>
            <button type="button" data-testid="bw-matrix-current"
                disabled={filters.machine === null} onClick={() => changeFilters({machine: null})}>
                {t('Follow current machine', 'Aktueller Maschine folgen')}
            </button>
            <label>{t('Language', 'Sprache')}{' '}
                <select data-testid="bw-matrix-language-filter" value={filters.language}
                    onChange={event => changeFilters({language: event.target.value})}>
                    <option value="">{t('All languages', 'Alle Sprachen')}</option>
                    {model.languages.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
                </select>
            </label>
            <label>{t('Availability', 'Verfügbarkeit')}{' '}
                <select data-testid="bw-matrix-status-filter" value={filters.status}
                    onChange={event => changeFilters({status: event.target.value})}>
                    <option value="profiles">{t('All profiles', 'Alle Profile')}</option>
                    <option value="run">{t('Can run', 'Kann ausgeführt werden')}</option>
                    <option value="output">{t('Build, export or conversion only', 'Nur Build, Export oder Konvertierung')}</option>
                    <option value="unavailable">{t('Unavailable profiles', 'Nicht verfügbare Profile')}</option>
                    <option value="all">{t('All pairs, including those without profiles', 'Alle Paare, auch ohne Profil')}</option>
                </select>
            </label>
        </div>
        <div role="status" data-testid="bw-matrix-count">
            {rows.length ? t(`${count} profiles across ${rows.length} pairs`, `${count} Profile für ${rows.length} Paare`) :
                t('No matching profiles.', 'Keine passenden Profile.')}
        </div>
        {exportError && <p role="alert">{exportError}</p>}
        <div ref={results} role="region" aria-label={t('Matrix results', 'Matrix-Ergebnisse')}
            data-testid="bw-matrix-results" tabIndex={0} style={{overflow: 'auto', minHeight: 72}}>
            {rows.length > 0 && <table style={{borderCollapse: 'separate', borderSpacing: 0, width: '100%'}}>
                <thead><tr>{[t('Machine', 'Maschine'), t('Language', 'Sprache'), t('Profiles', 'Profile')]
                    .map(label => <th key={label} scope="col" style={header}>{label}</th>)}</tr></thead>
                <tbody>{rows.map(row => {
                    const key = `${row.language.id}-${row.machine.id}`;
                    return <tr key={key} data-testid={`bw-matrix-cell-${key}`}>
                        <td style={cell}>{row.machine.label}</td>
                        <th scope="row" style={cell}>
                            {row.language.label}
                            {row.routes.length > 0 && <div>
                                <button type="button" data-testid="bw-matrix-examples"
                                    aria-label={t(`Examples for ${row.language.label} on ${row.machine.label}`,
                                        `Beispiele für ${row.language.label} auf ${row.machine.label}`)}
                                    onClick={() => onExamples(row.machine.id, row.language.id)}>
                                    {t('Examples', 'Beispiele')}
                                </button>
                            </div>}
                        </th>
                        <td style={cell}>
                            {row.routes.length ? row.routes.map(route =>
                                <div key={route.id} data-profile-id={route.id} data-profile-kind={route.kind}
                                    data-profile-available={route.available} data-profile-runnable={route.runnable}>
                                    {route.label} · {kindLabels[route.kind] || route.kind}
                                    {!route.available && <> · {t('Unavailable', 'Nicht verfügbar')}
                                        {route.requirement && ` · ${route.requirement}`}</>}
                                </div>) : t('No profile', 'Kein Profil')}
                        </td>
                    </tr>;
                })}</tbody>
            </table>}
        </div>
    </section>;
}
