// SPDX-License-Identifier: BSD-3-Clause
import React from 'react';
import PropTypes from 'prop-types';

const LABELS = {
    en: {
        toolbar: 'Code IDE', find: 'Find', replace: 'Replace', goto: 'Go to line',
        pause: 'Pause', continue: 'Continue', stop: 'Stop', step: 'Step',
        over: 'Step over', out: 'Step out', inspect: 'Inspect', details: 'Targets',
        attach: 'Control this machine', advanced: 'Open debugger',
        ready: 'Ready', running: 'Running', stepping: 'Stepping', paused: 'Paused',
        idle: 'Stopped', building: 'Building', attaching: 'Loading', error: 'Error',
        line: 'Line', block: 'Block', insn: 'Instruction', cycle: 'Cycle',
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
        ready: 'Bereit', running: 'Läuft', stepping: 'Einzelschritt', paused: 'Angehalten',
        idle: 'Gestoppt', building: 'Wird gebaut', attaching: 'Wird geladen', error: 'Fehler',
        line: 'Zeile', block: 'Block', insn: 'Befehl', cycle: 'Takt',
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
                    <td>{row.value === null ? <em>{row.home === 'none' ? t.optimised : t.notRead}</em> :
                        <code>{displayValue(row.value)}</code>}</td>
                    <td>{row.where || ''}</td>
                </tr>)}</tbody>
            </table> : null}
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

export default function CodeIdeToolbar ({locale, snapshot, connected, canAttach, onAttach,
    onCommand, onInspect, onOpenDebugger, inspection, error, cursor, onEditorCommand,
    editorReady, readOnly, summary, hostRunLabel, hostCanStop, onHostStop, stepKind, onStepKind,
    sourceState = null, onRunToCursor}) {
    const lang = /^de/i.test(locale || '') ? 'de' : 'en';
    const t = LABELS[lang];
    const commands = new Set(connected ? snapshot?.commands || [] : []);
    const steps = connected ? ['line', 'statement', 'cp1', 'block', 'insn', 'cycle'].filter(kind => (snapshot?.steps || []).includes(kind)) : [];
    const selectedStep = steps.includes(stepKind) ? stepKind : steps[0];
    const sourceCalls = connected && snapshot.steps.includes('line-over');
    // A generated program's exact text around its stop (micro:bit trace mode).
    const generated = connected && snapshot.phase === 'paused' && snapshot.sourceText && snapshot.line ?
        snapshot.sourceText.split('\n').map((text, i) => ({number: i + 1, text}))
            .slice(Math.max(0, snapshot.line - 3), snapshot.line + 2) : null;
    // Where the session stopped, and why, in the editor's own terms.
    const stopText = connected && snapshot.phase === 'paused' && sourceState === 'match' ? [
        snapshot.line ? `Ln ${snapshot.line}${snapshot.exact ? '' : ` (${t.inside})`}` : snapshot.diverged ? t.diverged : t.unmapped,
        snapshot.stopReason ? t.reasons[snapshot.stopReason] || snapshot.stopReason : null
    ].filter(Boolean).join(' · ') : '';
    const activeLabel = hostRunLabel || (connected ? `${t.machine}: ${snapshot.target}` : t.ready);
    const help = hostRunLabel ? `${t.noSource}${hostCanStop ? '' : ` ${t.noStop}`}` : connected ?
        (sourceState === 'changed' ? t.sourceChanged : sourceState === 'match' ? t.sourceMap :
            steps.includes('line') ? (snapshot.source ? t.line : t.noSourceMap) :
            steps.length ? `${t.granularity}: ${steps.map(kind => t[kind]).join(', ')}` : t.noSource)
        : canAttach ? t.otherSession : t.noSession;
    const button = (id, label, action, enabled, title = label) =>
        <button type="button" data-testid={`bw-code-ide-${id}`} onClick={action} disabled={!enabled}
            title={title} aria-label={label}>{label}</button>;
    return <section className="bw-code-ide" data-testid="bw-code-ide"
        data-debug-connected={connected || undefined} data-debug-phase={connected ? snapshot.phase : undefined}
        aria-label={t.toolbar}>
        <style>{`
            .bw-code-ide {flex-shrink:0; margin:4px 0; border:1px solid #cbd5e1; border-radius:6px; font-size:12px; color:#334155; background:#f8fafc}
            .bw-code-ide-row {display:flex; align-items:center; flex-wrap:wrap; gap:4px; padding:4px 6px}
            .bw-code-ide button,.bw-code-ide select {font:inherit; border:1px solid #cbd5e1; border-radius:4px; background:#fff; color:inherit; min-height:28px; padding:3px 7px}
            .bw-code-ide button:disabled,.bw-code-ide select:disabled {opacity:.5; cursor:default}
            .bw-code-ide button:not(:disabled) {cursor:pointer}
            .bw-code-ide button:focus-visible,.bw-code-ide summary:focus-visible {outline:2px solid #4c97ff; outline-offset:1px}
            .bw-code-ide-status {margin-left:auto; overflow-wrap:anywhere; font-variant-numeric:tabular-nums}
            .bw-code-ide-help {padding:2px 8px 5px; font-size:11px}
            .bw-code-ide-details {padding:3px 8px; border-top:1px solid #e2e8f0}
            .bw-code-ide-details summary {cursor:pointer; padding:3px 0}
            .bw-code-ide-scroll {max-height:230px; overflow:auto}
            .bw-code-ide table {border-collapse:collapse; width:100%; text-align:left; font-size:11px; margin:6px 0}
            .bw-code-ide th,.bw-code-ide td {padding:5px 7px; border-bottom:1px solid #e2e8f0; vertical-align:top}
            .bw-code-ide caption {text-align:left; font-weight:600; padding:4px 7px}
            .bw-code-ide code {white-space:pre-wrap; overflow-wrap:anywhere}
            .bw-code-ide-excerpt {margin:2px 8px 6px; padding:4px 6px; background:#fff; border:1px solid #e2e8f0; border-radius:4px; font-size:11px; overflow:auto; max-height:120px}
            .bw-code-ide-excerpt [data-current] {background:hsla(45,100%,85%,.8); display:block}
        `}</style>
        <div className="bw-code-ide-row" role="toolbar" aria-label={t.toolbar}>
            {button('find', t.find, () => onEditorCommand('find'), editorReady, `${t.find} (Ctrl/Cmd+F)`)}
            {button('replace', t.replace, () => onEditorCommand('replace'), editorReady && !readOnly)}
            {button('goto', t.goto, () => onEditorCommand('go-to-line'), editorReady)}
            <span className="bw-code-ide-status" aria-label={t.cursor} data-testid="bw-code-ide-cursor">
                {cursor ? `Ln ${cursor.line}, Col ${cursor.column}${cursor.selectedChars ? ` · ${cursor.selectedChars} ${t.selected}` : ''}` : '—'}
            </span>
        </div>
        <div className="bw-code-ide-row" role="toolbar" aria-label={`${t.toolbar} · ${t.machine}`}>
            {button('pause', t.pause, () => onCommand('pause'), commands.has('pause'))}
            {button('continue', t.continue, () => onCommand('continue'), commands.has('continue'), `${t.continue} (F5)`)}
            {steps.length > 1 ? <select aria-label={t.granularity} data-testid="bw-code-ide-step-kind"
                value={selectedStep} onChange={event => onStepKind(event.target.value)}>
                {steps.map(kind => <option key={kind} value={kind}>{t[kind]}</option>)}
            </select> : null}
            {button('step', selectedStep ? `${t.step} · ${t[selectedStep]}` : t.step,
                () => onCommand(`step:${selectedStep}`), commands.has(`step:${selectedStep}`),
                selectedStep ? `${t.step} · ${t[selectedStep]} (F11)` : t.noSource)}
            {sourceCalls ? button('line-over', t['line-over'], () => onCommand('step:line-over'), commands.has('step:line-over'), `${t['line-over']} (F10)`) : null}
            {sourceCalls ? button('line-out', t['line-out'], () => onCommand('step:line-out'), commands.has('step:line-out'), `${t['line-out']} (Shift+F11)`) : null}
            {connected && snapshot.steps.includes('over') ? button('over', sourceCalls ? t.insnOver : t.over, () => onCommand('step:over'), commands.has('step:over'),
                sourceCalls ? t.insnOver : `${t.over} (F10)`) : null}
            {connected && snapshot.steps.includes('out') ? button('out', sourceCalls ? t.insnOut : t.out, () => onCommand('step:out'), commands.has('step:out'),
                sourceCalls ? t.insnOut : `${t.out} (Shift+F11)`) : null}
            {connected && snapshot.canRunToLine && onRunToCursor ? button('run-to-cursor', t.runToCursor, onRunToCursor,
                sourceState === 'match' && Boolean(cursor), cursor ? `${t.runToCursor}: Ln ${cursor.line}` : t.runToCursor) : null}
            {button('stop', t.stop, hostRunLabel ? onHostStop : () => onCommand('stop'),
                hostRunLabel ? hostCanStop : commands.has('stop'), `${t.stop} (Shift+F5)`)}
            {button('inspect', t.inspect, onInspect, connected && snapshot.canInspect)}
            {canAttach ? button('attach', t.attach, onAttach, true, `${t.attach}: ${snapshot.target}`) : null}
            {button('debugger', t.advanced, onOpenDebugger, true)}
            <span className="bw-code-ide-status" role="status" data-testid="bw-code-ide-state">
                {activeLabel}{connected ? ` · ${t[snapshot.phase] || snapshot.phase}` : ''}
                {stopText ? <span data-testid="bw-code-ide-stop-reason" data-stop-id={snapshot.stopId ?? undefined}> · {stopText}</span> : null}
            </span>
        </div>
        <div className="bw-code-ide-help" data-testid="bw-code-ide-help">{help}</div>
        {error ? <div role="alert" className="bw-code-ide-help">{error}</div> : null}
        {connected && snapshot.message ? <div className="bw-code-ide-help">{snapshot.message}</div> : null}
        {generated ? <figure className="bw-code-ide-help" data-testid="bw-code-ide-generated-stop" style={{margin: 0}}>
            <figcaption>{t.generatedStop}: Ln {snapshot.line}
                {snapshot.stopReason ? ` · ${t.reasons[snapshot.stopReason] || snapshot.stopReason}` : ''}
                {snapshot.stopBlock ? ` · ${t.stopBlock} ${snapshot.stopBlock}` : ''}</figcaption>
            <pre className="bw-code-ide-excerpt"><code>{generated.map(({number, text}) => <span key={number}
                {...(number === snapshot.line ? {'data-current': true} : {})}>{`${String(number).padStart(4)}  ${text}\n`}</span>)}</code></pre>
        </figure> : null}
        {inspection ? <CodeIdeInspection value={inspection} locale={lang} /> : null}
        <details className="bw-code-ide-details" data-testid="bw-code-ide-targets">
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
        </details>
    </section>;
}

CodeIdeInspection.propTypes = {value: PropTypes.object, locale: PropTypes.oneOf(['en', 'de']).isRequired};
CodeIdeToolbar.propTypes = {
    locale: PropTypes.string, snapshot: PropTypes.object, connected: PropTypes.bool, canAttach: PropTypes.bool,
    onAttach: PropTypes.func.isRequired, onCommand: PropTypes.func.isRequired, onInspect: PropTypes.func.isRequired,
    onOpenDebugger: PropTypes.func.isRequired, inspection: PropTypes.object, error: PropTypes.string,
    cursor: PropTypes.object, onEditorCommand: PropTypes.func.isRequired, editorReady: PropTypes.bool,
    readOnly: PropTypes.bool, summary: PropTypes.object.isRequired, hostRunLabel: PropTypes.string, hostCanStop: PropTypes.bool,
    onHostStop: PropTypes.func.isRequired, stepKind: PropTypes.string, onStepKind: PropTypes.func.isRequired,
    sourceState: PropTypes.oneOf(['match', 'changed', null]), onRunToCursor: PropTypes.func
};
