// SPDX-License-Identifier: BSD-3-Clause
import React from 'react';
import PropTypes from 'prop-types';

const LABELS = {
    en: {
        toolbar: 'Code IDE', find: 'Find', replace: 'Replace', goto: 'Go to line',
        pause: 'Pause', continue: 'Continue', stop: 'Stop', step: 'Step',
        over: 'Step over', out: 'Step out', inspect: 'Inspect', details: 'Targets',
        attach: 'Control this machine', advanced: 'Open debugger',
        ready: 'Ready', exited: 'Program exited', running: 'Running', stepping: 'Stepping', paused: 'Paused',
        idle: 'Stopped', building: 'Building', attaching: 'Loading', error: 'Error',
        line: 'Line', column: 'Column', block: 'Block', insn: 'Instruction', cycle: 'Cycle',
        granularity: 'Step size', noSession: 'Run a simulator program to use its debug controls here.',
        noSource: 'This runtime does not provide source stepping.',
        noSourceMap: 'Runtime line stepping; no location map for the authored source.',
        noStop: 'This runtime cannot be interrupted from Code.',
        otherSession: 'Another machine session is available. Attach to control it explicitly.',
        machine: 'Machine', code: 'Code', cursor: 'Cursor position', selected: 'selected',
        route: 'Run route', compiler: 'Build', output: 'Output', execution: 'Execution',
        buildTargets: 'Compiler targets', available: 'Available', unavailable: 'Unavailable',
        catalog: 'Not yet connected to Code', sourceExport: 'Source export',
        targetsHint: 'These are build targets. Run uses the selected route above.',
        noRoutes: 'No execution route for this language and machine.',
        registers: 'Registers', variables: 'Variables', ports: 'Special function registers', time: 'Simulated time', noValues: 'No values are exposed by this session.',
        name: 'Name', value: 'Value', inspectHint: 'Values captured while paused. Inspect again to refresh.',
        locals: 'Locals in', where: 'Where', optimised: 'optimised away', notRead: 'not readable here',
        local: 'Local', parameter: 'Value parameter', uninitialized: 'uninitialized',
        omittedValues: count => `${count} more values in this frame`,
        callers: 'Called from', function: 'Function', line: 'Line', callerRegister: 'in registers (not saved for this call)', savedRegister: 'saved from',
        elided: 'tail calls in between left no frame', shared: 'shared with the deeper call of this function',
        registerNote: 'A local held in registers (R0–R7) is exact only while the compiler keeps it live there.',
        generatedStop: 'Stopped in the generated program (not your Code text)', stopBlock: 'block',
        statement: 'Statement', cp1: 'CP1 command', 'line-over': 'Step over', 'line-out': 'Step out',
        insnOver: 'Over CALL', insnOut: 'Out of routine', runToCursor: 'Run to cursor',
        inside: 'inside line', unmapped: 'no source line here (runtime or library code)',
        diverged: 'code memory here no longer matches the compiled program',
        sourceMap: 'Source lines come from the compiler listing of the running image.',
        sourceChanged: 'The editor no longer holds the source of the running image. Run again to debug the edited program.',
        reasons: {breakpoint: 'breakpoint', step: 'step', 'run-to': 'reached', return: 'returned to caller',
            pause: 'paused', 'step-limit': 'step limit reached', error: 'error', watchpoint: 'watchpoint'}
    },
    de: {
        toolbar: 'Code-IDE', find: 'Suchen', replace: 'Ersetzen', goto: 'Gehe zu Zeile',
        pause: 'Pause', continue: 'Weiter', stop: 'Stopp', step: 'Schritt',
        over: 'Überspringen', out: 'Herausspringen', inspect: 'Inspizieren', details: 'Ziele',
        attach: 'Diese Maschine steuern', advanced: 'Debugger öffnen',
        ready: 'Bereit', exited: 'Programm beendet', running: 'Läuft', stepping: 'Einzelschritt', paused: 'Angehalten',
        idle: 'Gestoppt', building: 'Wird gebaut', attaching: 'Wird geladen', error: 'Fehler',
        line: 'Zeile', column: 'Spalte', block: 'Block', insn: 'Befehl', cycle: 'Takt',
        granularity: 'Schrittweite', noSession: 'Ein Simulatorprogramm starten, um es hier zu debuggen.',
        noSource: 'Diese Laufzeit bietet kein Debugging auf Quelltextebene.',
        noSourceMap: 'Laufzeit-Zeilenschritte; keine Zuordnung zum eingegebenen Quelltext.',
        noStop: 'Diese Laufzeit lässt sich nicht von Code aus unterbrechen.',
        otherSession: 'Eine andere Maschine ist verfügbar. Zum Steuern ausdrücklich verbinden.',
        machine: 'Maschine', code: 'Code', cursor: 'Cursorposition', selected: 'ausgewählt',
        route: 'Ausführen-Pfad', compiler: 'Erstellen', output: 'Ausgabe', execution: 'Ausführung',
        buildTargets: 'Compiler-Ziele', available: 'Verfügbar', unavailable: 'Nicht verfügbar',
        catalog: 'Noch nicht mit Code verbunden', sourceExport: 'Quelltextexport',
        targetsHint: 'Dies sind Build-Ziele. Ausführen verwendet den oben gewählten Pfad.',
        noRoutes: 'Kein Ausführen-Pfad für diese Sprache und Maschine.',
        registers: 'Register', variables: 'Variablen', ports: 'Spezialfunktionsregister', time: 'Simulierte Zeit', noValues: 'Diese Sitzung stellt keine Werte bereit.',
        name: 'Name', value: 'Wert', inspectHint: 'Werte im angehaltenen Zustand. Zum Aktualisieren erneut inspizieren.',
        locals: 'Lokale Variablen in', where: 'Ort', optimised: 'wegoptimiert', notRead: 'hier nicht lesbar',
        local: 'Lokal', parameter: 'Wertparameter', uninitialized: 'nicht initialisiert',
        omittedValues: count => `${count} weitere Werte in diesem Rahmen`,
        callers: 'Aufgerufen von', function: 'Funktion', line: 'Zeile', callerRegister: 'in Registern (für diesen Aufruf nicht gesichert)', savedRegister: 'gesichert aus',
        elided: 'dazwischen liegende Endaufrufe hinterlassen keinen Rahmen', shared: 'mit dem tieferen Aufruf dieser Funktion geteilt',
        registerNote: 'Eine lokale Variable in Registern (R0–R7) stimmt nur, solange der Compiler sie dort lebendig hält.',
        generatedStop: 'Angehalten im erzeugten Programm (nicht in deinem Code-Text)', stopBlock: 'Block',
        statement: 'Anweisung', cp1: 'CP1-Befehl', 'line-over': 'Überspringen', 'line-out': 'Herausspringen',
        insnOver: 'CALL überspringen', insnOut: 'Aus Routine', runToCursor: 'Bis Cursor ausführen',
        inside: 'innerhalb Zeile', unmapped: 'hier keine Quelltextzeile (Laufzeit- oder Bibliothekscode)',
        diverged: 'der Programmspeicher stimmt hier nicht mehr mit dem übersetzten Programm überein',
        sourceMap: 'Quelltextzeilen stammen aus dem Compiler-Listing des laufenden Programms.',
        sourceChanged: 'Der Editor enthält nicht mehr den Quelltext des laufenden Programms. Erneut ausführen, um die Änderung zu debuggen.',
        reasons: {breakpoint: 'Haltepunkt', step: 'Schritt', 'run-to': 'erreicht', return: 'zurück beim Aufrufer',
            pause: 'angehalten', 'step-limit': 'Schrittgrenze erreicht', error: 'Fehler', watchpoint: 'Überwachungspunkt'}
    }
};

const displayValue = value => {
    if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
        return `${value} (0x${value.toString(16).toUpperCase()})`;
    }
    try {
        return (typeof value === 'object' && value !== null
            ? JSON.stringify(value, (key, item) => typeof item === 'bigint' ? String(item) : item)
            : String(value)).slice(0, 512);
    } catch (error) { return '…'; }
};

export const CodeIdeInspection = ({value, locale}) => {
    const t = LABELS[locale];
    const registers = Object.entries(value?.registers || {}).slice(0, 64);
    const variables = Array.isArray(value?.variables) ? value.variables.slice(0, 64) :
        Object.entries(value?.variables || {}).slice(0, 64).map(([name, item]) => ({name, value: item}));
    const ports = Object.entries(value?.ports || {}).slice(0, 64).map(([name, item]) => ({name, value: item}));
    const locals = Array.isArray(value?.locals?.variables) ? value.locals.variables.slice(0, 64) : [];
    const callers = Array.isArray(value?.locals?.frames) ? value.locals.frames.slice(0, 32) : [];
    const frameValues = frame => (frame.variables || []).map(row => `${row.name} = ${row.value === null
        ? (row.home === 'registers' ? t.callerRegister : row.home === 'none' ? t.optimised :
            row.home === 'shared' ? t.shared : t.notRead)
        : `${displayValue(row.value)}${row.saved ? ` (${t.savedRegister} ${row.where})` : ''}`}`).join(', ');
    return <details open data-testid="bw-code-ide-inspection" className="bw-code-ide-details">
        <summary>{t.inspect}</summary>
        <div className="bw-code-ide-scroll">
            <p>{t.inspectHint}</p>
            {!registers.length && !variables.length && !ports.length && !locals.length ? <p>{t.noValues}</p> : null}
            {value?.timeNs ? <p data-testid="bw-code-ide-inspection-time">{t.time}: {value.timeNs} ns</p> : null}
            {[[t.registers, registers.map(([name, item]) => ({name, value: item}))], [t.ports, ports], [t.variables, variables]]
                .filter(([, rows]) => rows.length).map(([title, rows]) => <table key={title}>
                    <caption>{title}</caption><thead><tr><th>{t.name}</th><th>{t.value}</th></tr></thead>
                    <tbody>{rows.map((row, i) => <tr key={`${row.name}-${i}`}>
                        <th scope="row">{row.name}</th><td><code>{displayValue(row.value)}</code></td>
                    </tr>)}</tbody>
                </table>)}
            {locals.length ? <table data-testid="bw-code-ide-locals">
                <caption>{t.locals} <code>{value.locals.function}()</code></caption>
                <thead><tr><th>{t.name}</th><th>{t.value}</th><th>{t.where}</th></tr></thead>
                <tbody>{locals.map((row, i) => <tr key={`${row.name}-${i}`}>
                    <th scope="row">{row.name}</th>
                    <td>{row.value === null ? <em>{row.uninitialized ? t.uninitialized :
                        row.home === 'none' ? t.optimised : t.notRead}</em> :
                        <code>{displayValue(row.value)}</code>}</td>
                    <td>{row.role ? t[row.role] : row.where || ''}</td>
                </tr>)}</tbody>
            </table> : null}
            {value?.locals?.omitted > 0 ? <p>{t.omittedValues(value.locals.omitted)}</p> : null}
            {callers.length ? <table data-testid="bw-code-ide-callers">
                <caption>{t.callers}</caption>
                <thead><tr><th>{t.function}</th><th>{t.line}</th><th>{t.variables}</th></tr></thead>
                <tbody>{callers.map((frame, i) => <tr key={`${frame.function}-${i}`}>
                    <th scope="row"><code>{frame.function}()</code>{frame.elided ? <em> ({t.elided})</em> : null}</th>
                    <td>{Number.isSafeInteger(frame.line) ? frame.line : ''}</td>
                    <td>{frameValues(frame)}</td>
                </tr>)}</tbody>
            </table> : null}
            {locals.some(row => row.home === 'registers') ? <p>{t.registerNote}</p> : null}
        </div>
    </details>;
};

const localeOf = locale => /^de/i.test(locale || '') ? 'de' : 'en';

// 16px stroke icons; every control is an icon button whose name is its label.
const ICONS = {
    find: <><circle cx="6.5" cy="6.5" r="4.25" /><path d="M9.75 9.75 14 14" /></>,
    replace: <path d="M2 5h10M9.5 2.5 12 5 9.5 7.5M14 11H4M6.5 8.5 4 11l2.5 2.5" />,
    goto: <path d="M2 3h12M2 8h6M2 13h12M10.5 5.5 13 8l-2.5 2.5" />,
    pause: <path d="M5 3v10M11 3v10" strokeWidth="2.5" />,
    continue: <path d="M4.5 2.5v11l9-5.5z" fill="currentColor" />,
    step: <path d="M8 2v8M5 7l3 3 3-3M4 14h8" />,
    'line-over': <><path d="M2.5 10A5.5 5.5 0 0 1 13 7.5M13.5 4v4h-4" /><circle cx="8" cy="13" r="1.2" fill="currentColor" /></>,
    'line-out': <path d="M8 14V5M5 8l3-3 3 3M4 2h8" />,
    over: <><path d="M2.5 10A5.5 5.5 0 0 1 13 7.5M13.5 4v4h-4" /><circle cx="8" cy="13" r="1.2" fill="currentColor" /></>,
    out: <path d="M8 14V5M5 8l3-3 3 3M4 2h8" />,
    'run-to-cursor': <><path d="M3 3l6 5-6 5z" fill="currentColor" /><path d="M12.5 3v10" /></>,
    stop: <rect x="3.5" y="3.5" width="9" height="9" rx="1" fill="currentColor" />,
    inspect: <><path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z" /><circle cx="8" cy="8" r="2" /></>,
    attach: <path d="M6.5 9.5l3-3M7 4.5l1.5-1.5a2.5 2.5 0 0 1 3.5 3.5L10.5 8M9 11.5 7.5 13A2.5 2.5 0 0 1 4 9.5L5.5 8" />,
    debugger: <><ellipse cx="8" cy="9.5" rx="3.5" ry="4.5" /><path d="M8 6v8M1.5 9.5h3M11.5 9.5h3M2.5 5.5l2 1.5M13.5 5.5l-2 1.5M2.5 13.5l2-1.5M13.5 13.5l-2-1.5M6.5 3.5 7.2 5M9.5 3.5 8.8 5" /></>
};

const Icon = ({name}) => <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"
    fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{ICONS[name]}</svg>;
Icon.propTypes = {name: PropTypes.string.isRequired};

const iconButton = (id, label, action, enabled, title = label, extra = {}) =>
    <button key={id} type="button" data-testid={`bw-code-ide-${id}`} onClick={action} disabled={!enabled}
        title={title} aria-label={label} className="bw-code-ide-icon" {...extra}><Icon name={extra.icon || id} /></button>;

const STYLE = `
    .bw-code-ide-tools {display:inline-flex; align-items:center; gap:2px; flex-shrink:0}
    .bw-code-ide-icon {display:inline-flex; align-items:center; justify-content:center; width:28px; height:28px; padding:0;
        border:1px solid transparent; border-radius:4px; background:transparent; color:inherit; cursor:pointer}
    .bw-code-ide-icon:hover:not(:disabled) {border-color:currentColor}
    .bw-code-ide-icon:disabled {opacity:.35; cursor:default}
    .bw-code-ide-icon:focus-visible, .bw-code-ide summary:focus-visible {outline:2px solid #4c97ff; outline-offset:1px}
    .bw-code-ide-icon[data-active] {color:#2ecc71}
    .bw-code-ide-cursor {padding:0 6px; font-size:11px; opacity:.75; font-variant-numeric:tabular-nums; white-space:nowrap}
    .bw-code-ide {font-size:12px; color:inherit}
    .bw-code-ide-row {display:flex; align-items:center; flex-wrap:wrap; gap:2px; padding:2px 0}
    .bw-code-ide select {font:inherit; border:1px solid currentColor; border-radius:4px; background:transparent; color:inherit; height:26px; padding:0 4px}
    .bw-code-ide-status {margin-left:auto; padding-left:6px; overflow-wrap:anywhere; font-variant-numeric:tabular-nums}
    .bw-code-ide-pc {display:inline-block; margin-inline-start:6px; padding:1px 5px; border:1px solid currentColor; border-radius:4px}
    .bw-code-ide-alert {padding:2px 4px; font-size:11px; color:#e74c3c}
    .bw-code-ide-details {padding:3px 0; border-top:1px solid rgba(127,140,141,.4)}
    .bw-code-ide-details summary {cursor:pointer; padding:3px 0}
    .bw-code-ide-scroll {max-height:230px; overflow:auto}
    .bw-code-ide table {border-collapse:collapse; width:100%; text-align:left; font-size:11px; margin:6px 0}
    .bw-code-ide th, .bw-code-ide td {padding:4px 6px; border-bottom:1px solid rgba(127,140,141,.3); vertical-align:top}
    .bw-code-ide caption {text-align:left; font-weight:600; padding:4px 6px}
    .bw-code-ide code {white-space:pre-wrap; overflow-wrap:anywhere}
    .bw-code-ide-excerpt {margin:2px 0 6px; padding:4px 6px; border:1px solid rgba(127,140,141,.4); border-radius:4px; font-size:11px; overflow:auto; max-height:120px}
    .bw-code-ide-excerpt [data-current] {background:hsla(45,100%,60%,.35); display:block}
`;
export const CodeIdeStyle = () => <style>{STYLE}</style>;

/** Editor commands for the Code top bar: Find, Replace, Go to line, cursor. */
const EDIT_COMMANDS = [['find', 'find'], ['replace', 'replace'], ['goto', 'go-to-line']];
const commandEnabled = (id, editorReady, readOnly) => editorReady && !(id === 'replace' && readOnly);

/**
 * Find, Replace, Go to line and the cursor for the Code top bar. With
 * `commands` false only the cursor shows: the commands are in the ⋯ menu.
 */
export function CodeIdeEditTools ({locale, cursor, onEditorCommand, editorReady, readOnly, commands = true}) {
    const t = LABELS[localeOf(locale)];
    const selected = cursor?.selectedChars ? ` · ${cursor.selectedChars}` : '';
    const spoken = cursor ? `${t.cursor}: ${t.line} ${cursor.line}, ${t.column} ${cursor.column}` +
        (cursor.selectedChars ? `, ${cursor.selectedChars} ${t.selected}` : '') : t.cursor;
    return <span className="bw-code-ide-tools" role="group" aria-label={t.toolbar} data-testid="bw-code-ide-edit">
        {commands && EDIT_COMMANDS.map(([id, command]) => iconButton(id, t[id], () => onEditorCommand(command),
            commandEnabled(id, editorReady, readOnly), id === 'find' ? `${t.find} (Ctrl/Cmd+F)` : undefined))}
        <span className="bw-code-ide-cursor" aria-label={spoken} title={spoken} data-testid="bw-code-ide-cursor">
            {cursor ? `L${cursor.line} C${cursor.column}${selected}` : ''}
        </span>
    </span>;
}

/** The same editor commands as ⋯ menu entries, for a top bar without room for them. */
export function CodeIdeEditMenuItems ({locale, onEditorCommand, editorReady, readOnly, itemStyle, onDone}) {
    const t = LABELS[localeOf(locale)];
    return EDIT_COMMANDS.map(([id, command]) => <button key={id} type="button" data-overflow-action style={itemStyle}
        data-testid={`bw-code-ide-${id}-menu`} disabled={!commandEnabled(id, editorReady, readOnly)}
        onClick={() => { onDone?.(); onEditorCommand(command); }}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="none"
            stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{ICONS[id]}</svg>
        {t[id]}
    </button>);
}

/** The Code run's routes and compiler targets, for the Code info popover. */
export function CodeIdeTargets ({locale, summary}) {
    const lang = localeOf(locale);
    const t = LABELS[lang];
    return <details className="bw-code-ide bw-code-ide-details" data-testid="bw-code-ide-targets">
        <summary>{t.details} · {summary.languageLabel} · {summary.deviceLabel[lang]}</summary>
        <div className="bw-code-ide-scroll">
            {!summary.routes.length ? <p>{t.noRoutes}</p> : <table>
                <thead><tr><th>{t.route}</th><th>{t.compiler}</th><th>{t.output}</th><th>{t.execution}</th></tr></thead>
                <tbody>{summary.routes.map(route => <tr key={route.id} data-route-id={route.id}>
                    <th scope="row">{typeof route.label === 'string' ? route.label : route.label?.[lang] || route.id}{!route.available ? ` · ${t.unavailable}` : ''}</th>
                    <td>{route.compiler[lang]}</td><td>{route.output[lang]}</td><td>{route.execution[lang]}</td>
                </tr>)}</tbody>
            </table>}
            {summary.buildTargets.length ? <details data-testid="bw-code-ide-build-targets">
                <summary>{t.buildTargets} ({summary.buildTargets.length})</summary>
                <p>{t.targetsHint}</p>
                <table><thead><tr><th>{t.details}</th><th>{t.compiler}</th><th>{t.output}</th><th>{t.execution}</th></tr></thead>
                    <tbody>{summary.buildTargets.map(target => <tr key={target.id} data-target-id={target.id}>
                        <th scope="row">{target.label || target.id}<br />
                            {!target.integrated ? t.catalog : !target.available ? t.unavailable :
                                target.output.kind === 'source' ? t.sourceExport : t.available}</th>
                        <td>{target.compiler[lang]}</td><td>{target.output[lang]}</td><td>{target.execution[lang]}</td>
                    </tr>)}</tbody>
                </table>
            </details> : null}
        </div>
    </details>;
}

/**
 * Source-level stepper for the Debugger pane. It renders nothing until a Code
 * run, an attachable machine or an error gives it something to control.
 */
export default function CodeIdeDebugControls ({locale, snapshot, connected, canAttach, onAttach,
    onCommand, onInspect, inspection, error, cursor, hostRunLabel, hostCanStop, onHostStop,
    stepKind, onStepKind, sourceState = null, onRunToCursor}) {
    const lang = localeOf(locale);
    const t = LABELS[lang];
    if (!connected && !hostRunLabel && !canAttach && !error) return null;
    const commands = new Set(connected ? snapshot?.commands || [] : []);
    const steps = connected ? ['line', 'statement', 'cp1', 'block', 'insn', 'cycle'].filter(kind => (snapshot?.steps || []).includes(kind)) : [];
    const selectedStep = steps.includes(stepKind) ? stepKind : steps[0];
    const sourceCalls = connected && snapshot.steps.includes('line-over');
    const generated = connected && snapshot.phase === 'paused' && snapshot.sourceText && snapshot.line ?
        snapshot.sourceText.split('\n').map((text, i) => ({number: i + 1, text}))
            .slice(Math.max(0, snapshot.line - 3), snapshot.line + 2) : null;
    const stopText = connected && snapshot.phase === 'paused' && sourceState === 'match' ? [
        snapshot.line ? `Ln ${snapshot.line}${snapshot.exact ? '' : ` (${t.inside})`}` : snapshot.diverged ? t.diverged : t.unmapped,
        snapshot.stopReason ? t.reasons[snapshot.stopReason] || snapshot.stopReason : null
    ].filter(Boolean).join(' · ') : '';
    const activeLabel = hostRunLabel || (connected ? `${t.machine}: ${snapshot.target}` : '');
    // What the session can and cannot do is the status tooltip, not a text line.
    const help = hostRunLabel ? `${t.noSource}${hostCanStop ? '' : ` ${t.noStop}`}` : connected ?
        (sourceState === 'changed' ? t.sourceChanged : sourceState === 'match' ? t.sourceMap :
            steps.includes('line') ? (snapshot.source ? t.line : t.noSourceMap) :
            steps.length ? `${t.granularity}: ${steps.map(kind => t[kind]).join(', ')}` : t.noSource)
        : canAttach ? t.otherSession : '';
    const pc = connected && /^PC=\$[0-9a-f]+$/i.test(snapshot.message) ? snapshot.message.slice(3) : '';
    const statusDetail = [help, pc && `PC ${pc}`, stopText].filter(Boolean).join(' · ');
    const stepLabel = selectedStep ? `${t.step} · ${t[selectedStep]}` : t.step;
    return <section className="bw-code-ide" data-testid="bw-code-ide"
        data-debug-connected={connected || undefined} data-debug-phase={connected ? snapshot.phase : undefined}
        aria-label={`${t.toolbar} · ${t.code}`}>
        <CodeIdeStyle />
        <div className="bw-code-ide-row" role="toolbar" aria-label={`${t.toolbar} · ${t.code}`}>
            {iconButton('pause', t.pause, () => onCommand('pause'), commands.has('pause'))}
            {iconButton('continue', t.continue, () => onCommand('continue'), commands.has('continue'), `${t.continue} (F5)`)}
            {iconButton('step', stepLabel, () => onCommand(`step:${selectedStep}`), commands.has(`step:${selectedStep}`),
                selectedStep ? `${stepLabel} (F11)` : t.noSource)}
            {sourceCalls ? iconButton('line-over', t['line-over'], () => onCommand('step:line-over'), commands.has('step:line-over'), `${t['line-over']} (F10)`) : null}
            {sourceCalls ? iconButton('line-out', t['line-out'], () => onCommand('step:line-out'), commands.has('step:line-out'), `${t['line-out']} (Shift+F11)`) : null}
            {connected && snapshot.steps.includes('over') ? iconButton('over', sourceCalls ? t.insnOver : t.over, () => onCommand('step:over'), commands.has('step:over'),
                sourceCalls ? t.insnOver : `${t.over} (F10)`) : null}
            {connected && snapshot.steps.includes('out') ? iconButton('out', sourceCalls ? t.insnOut : t.out, () => onCommand('step:out'), commands.has('step:out'),
                sourceCalls ? t.insnOut : `${t.out} (Shift+F11)`) : null}
            {connected && snapshot.canRunToLine && onRunToCursor ? iconButton('run-to-cursor', t.runToCursor, onRunToCursor,
                sourceState === 'match' && Boolean(cursor), cursor ? `${t.runToCursor}: Ln ${cursor.line}` : t.runToCursor) : null}
            {iconButton('stop', t.stop, hostRunLabel ? onHostStop : () => onCommand('stop'),
                hostRunLabel ? hostCanStop : commands.has('stop'), `${t.stop} (Shift+F5)`)}
            {iconButton('inspect', t.inspect, onInspect, connected && snapshot.canInspect)}
            {canAttach ? iconButton('attach', t.attach, onAttach, true, `${t.attach}: ${snapshot.target}`) : null}
            {steps.length > 1 ? <select aria-label={t.granularity} title={t.granularity} data-testid="bw-code-ide-step-kind"
                value={selectedStep} onChange={event => onStepKind(event.target.value)}>
                {steps.map(kind => <option key={kind} value={kind}>{t[kind]}</option>)}
            </select> : null}
            <span className="bw-code-ide-status" role="status" data-testid="bw-code-ide-state" title={statusDetail || undefined}>
                {activeLabel}{connected ? ` · ${t[snapshot.phase] || snapshot.phase}` : ''}
                {stopText ? <span data-testid="bw-code-ide-stop-reason" data-stop-id={snapshot.stopId ?? undefined}> · {stopText}</span> : null}
                {pc && snapshot.phase === 'paused' ? <code className="bw-code-ide-pc">PC {pc}</code> : null}
            </span>
        </div>
        {error ? <div role="alert" className="bw-code-ide-alert">{error}</div> : null}
        {connected && snapshot.message && !pc ? <div className="bw-code-ide-alert" style={{color: 'inherit'}}>{snapshot.message}</div> : null}
        {generated ? <figure data-testid="bw-code-ide-generated-stop" style={{margin: 0, fontSize: 11}}>
            <figcaption>{t.generatedStop}: Ln {snapshot.line}
                {snapshot.stopReason ? ` · ${t.reasons[snapshot.stopReason] || snapshot.stopReason}` : ''}
                {snapshot.stopBlock ? ` · ${t.stopBlock} ${snapshot.stopBlock}` : ''}</figcaption>
            <pre className="bw-code-ide-excerpt"><code>{generated.map(({number, text}) => <span key={number}
                {...(number === snapshot.line ? {'data-current': true} : {})}>{`${String(number).padStart(4)}  ${text}\n`}</span>)}</code></pre>
        </figure> : null}
        {inspection ? <CodeIdeInspection value={inspection} locale={lang} /> : null}
    </section>;
}

CodeIdeInspection.propTypes = {value: PropTypes.object, locale: PropTypes.oneOf(['en', 'de']).isRequired};
CodeIdeEditTools.propTypes = {
    commands: PropTypes.bool,
    locale: PropTypes.string, cursor: PropTypes.object, onEditorCommand: PropTypes.func.isRequired,
    editorReady: PropTypes.bool, readOnly: PropTypes.bool
};
CodeIdeTargets.propTypes = {locale: PropTypes.string, summary: PropTypes.object.isRequired};
CodeIdeDebugControls.propTypes = {
    locale: PropTypes.string, snapshot: PropTypes.object, connected: PropTypes.bool, canAttach: PropTypes.bool,
    onAttach: PropTypes.func.isRequired, onCommand: PropTypes.func.isRequired, onInspect: PropTypes.func.isRequired,
    inspection: PropTypes.object, error: PropTypes.string, cursor: PropTypes.object,
    hostRunLabel: PropTypes.string, hostCanStop: PropTypes.bool, onHostStop: PropTypes.func.isRequired,
    stepKind: PropTypes.string, onStepKind: PropTypes.func.isRequired,
    sourceState: PropTypes.oneOf(['match', 'changed', null]), onRunToCursor: PropTypes.func
};
CodeIdeEditMenuItems.propTypes = {
    locale: PropTypes.string, onEditorCommand: PropTypes.func.isRequired, editorReady: PropTypes.bool,
    readOnly: PropTypes.bool, itemStyle: PropTypes.object, onDone: PropTypes.func
};
