// SPDX-License-Identifier: BSD-3-Clause
import React from 'react';
import PropTypes from 'prop-types';
import {confirmAsync} from '../../lib/native-dialog.js';
import {createLiveDisplay, literalOperands, visitWorkshop, workshopTarget} from '../../lib/basic-electron-live.js';
import {inspectPixel, paintDisplay, paintDetail, electronRgbaFrame} from '../../lib/basic-electron-video.js';
import {createFrameChannel} from '../../lib/screen-session.js';

const LABELS = {
    en: {
        panel: cpu => `${cpu} debugger`, run: 'Run', resume: 'Continue', step: 'Step into', basic: 'Next BASIC',
        execution: 'Execution', source: 'Interpreter (offline)', cpuStep: 'Step 6502',
        noCompiler: 'Wasm needs an enabled build service.', noIsolation: 'Wasm needs a cross-origin isolated page with shared memory.',
        compiled: 'Starting sends the BASIC listing and any Starter clock, tour and score values to the compiler. Restore first tries one of eight builds saved in this browser, then sends the same data if needed. Click the gutter for a BASIC breakpoint. F10 stops before the next BASIC statement. F11 runs to the next 6502 instruction.',
        selectBackend: name => `Select ${name} to restore this checkpoint.`,
        stop: 'Stop', addresses: 'After PC', watches: 'On write', input: 'Input', inputHint: 'Enter input before Run. End each OSWORD line with Enter.',
        cursor: 'Cursor', calls: 'MOS calls',
        keys: 'Held keys', release: 'Release all', space: 'Space', enter: 'Return', shift: 'Shift',
        pick: 'Select a pixel with a click or the arrow keys', detail: 'Detail', blank: 'Blank line',
        open: 'Open and play', live: 'Play live', pause: 'Pause', paused: 'Paused', back: 'Step back', waiting: 'Waiting for a key',
        sendTab: 'Send Tab', checkpoint: 'Save checkpoint', saved: 'Checkpoint in project', restore: 'Restore checkpoint', forget: 'Remove checkpoint',
        restored: 'Restored', expired: 'History limit reached',
        local: 'Build saved in this browser', remote: 'Restore needs the compiler',
        saveHint: 'Include this paused run and its typed input in the project. Use File to download it.',
        work: 'Starter progress', saveWork: 'Save in project', openWork: 'Load from project',
        removeWork: 'Remove from project', exportWork: 'Export JSON', importWork: 'Import JSON',
        resetWork: 'Clear session', invalidWork: 'Could not transfer Starter progress.',
        replaceWork: 'Replace your current Starter progress?', deleteWork: 'Remove the saved Starter progress from this project?',
        workHint: 'Quit an expanded activity to keep your work here. Saves include drawings, music, messages and results. Paused checkpoints are separate.',
        playHint: 'Play from the keyboard. The Input box is for Run only.',
        focus: 'Click the display to play. Use Pause to inspect the machine.',
        patch: 'Operand updated', rejected: 'Edit refused', apply: 'Apply', operand: 'Edit operand', value: 'New byte',
        heat: 'Video writes per 256-byte page', history: 'ULA and IRQ history', stalls: 'wait ticks', flash: 'Flash phase',
        patchHint: 'Change one immediate byte in RAM and in the editor. Execution stays paused.',
        preview: 'Play tone', noAudio: 'Audio is unavailable.', base: 'Base',
        addressHint: 'Hex addresses separated by spaces or commas, e.g. &2000 &201F',
        badAddress: 'Use up to 1024 addresses with 1–4 hex digits each.',
        ready: 'Ready', running: 'Running', breakpoint: 'BASIC breakpoint', cpu: 'CPU step',
        address: 'Instruction stop', write: 'Write', end: 'Finished', line: 'Line', unmapped: 'No matching source',
        cycles: 'cycles', instructions: 'instructions', inspect: 'Inspect', listing: 'Listing', variables: 'Variables', indices: 'Indices', read: 'Read', depth: 'Depth', limited: 'Showing the first 128 arrays',
        stack: 'Stack', code: 'Code', start: 'RAM start', changed: 'Changed since assembly', originally: 'Assembled',
        toggle: 'Toggle stop after', truncated: 'Listing limited to 2048 rows', empty: 'No values yet',
        previous: 'Previous', next: 'Next', stored: 'Stored at', last: 'Last instruction',
        follow: 'Follow the stack pointer', z80Flags: ['Sign', 'Zero', 'Bit 5', 'Half carry', 'Bit 3', 'Parity / overflow', 'Subtract', 'Carry'],
        flags: 'NV–BDIZC · Negative, overflow, unused, break, decimal, interrupt disable, zero, carry'
    },
    de: {
        panel: cpu => `${cpu.replace(' ', '-')}-Debugger`, run: 'Start', resume: 'Weiter', step: 'Einzelschritt', basic: 'Weiter bis BASIC',
        execution: 'Ausführung', source: 'Interpreter (offline)', cpuStep: '6502-Einzelschritt',
        noCompiler: 'Wasm benötigt einen aktivierten Compiler-Dienst.', noIsolation: 'Wasm benötigt eine isolierte Seite mit gemeinsamem Speicher (Cross-Origin Isolation).',
        compiled: 'Beim Starten erhält der Compiler-Dienst den BASIC-Quelltext und ggf. Uhrzeit, Tour und Punktestände der Starter-Reihe. Beim Laden prüft der Browser zuerst bis zu acht lokale Programme und sendet diese Daten nur bei Bedarf. Klicke für einen BASIC-Haltepunkt an den Zeilenrand. F10 hält vor der nächsten BASIC-Anweisung. F11 führt den nächsten 6502-Befehl aus.',
        selectBackend: name => `Wähle ${name}, um diesen Stand zu laden.`,
        stop: 'Stopp', addresses: 'Nach PC', watches: 'Schreiben', input: 'Eingabe', inputHint: 'Vor dem Start eingeben. Jede OSWORD-Zeile mit der Eingabetaste abschließen.',
        cursor: 'Cursor', calls: 'MOS-Aufrufe',
        keys: 'Gedrückt', release: 'Alle lösen', space: 'Leertaste', enter: 'Eingabe', shift: 'Umschalt',
        pick: 'Pixel per Klick oder Pfeiltasten auswählen', detail: 'Ausschnitt', blank: 'Leerzeile',
        open: 'Öffnen und spielen', live: 'Live spielen', pause: 'Pause', paused: 'Pausiert', back: 'Schritt zurück', waiting: 'Wartet auf eine Taste',
        sendTab: 'Tab senden', checkpoint: 'Stand sichern', saved: 'Stand im Projekt', restore: 'Stand laden', forget: 'Stand entfernen',
        restored: 'Wiederhergestellt', expired: 'Verlaufslimit erreicht',
        work: 'Starter-Fortschritt', saveWork: 'Im Projekt sichern', openWork: 'Aus Projekt laden',
        removeWork: 'Aus Projekt entfernen', exportWork: 'JSON exportieren', importWork: 'JSON importieren',
        resetWork: 'Sitzung leeren', invalidWork: 'Starter-Fortschritt konnte nicht übertragen werden.',
        replaceWork: 'Aktuellen Starter-Fortschritt ersetzen?', deleteWork: 'Gespeicherten Starter-Fortschritt aus dem Projekt entfernen?',
        workHint: 'Beende eine erweiterte Übung, um deine Arbeit hier zu behalten. Gespeichert werden Bilder, Musik, Nachrichten und Ergebnisse. Pausenstände sind separat.',
        local: 'Programm in diesem Browser gespeichert', remote: 'Laden erfordert den Compiler',
        saveHint: 'Speichert die Pause und alle Eingaben im Projekt. Über Datei kannst du das Projekt herunterladen.',
        playHint: 'Mit der Tastatur spielen. Das Eingabefeld gilt nur für Start.',
        focus: 'Zum Spielen ins Bild klicken. Mit Pause kannst du den Rechner untersuchen.',
        patch: 'Operand geändert', rejected: 'Änderung abgelehnt', apply: 'Übernehmen', operand: 'Operand ändern', value: 'Neuer Bytewert',
        heat: 'Bildschirmspeicher · Zugriffe je 256 Byte', history: 'ULA und IRQ im Verlauf', stalls: 'Wartetakte', flash: 'Blinkphase',
        patchHint: 'Ein Byte im RAM und im Editor ändern. Das Programm bleibt angehalten.',
        preview: 'Ton abspielen', noAudio: 'Audio ist nicht verfügbar.', base: 'Basis',
        addressHint: 'Hex-Adressen mit Leerzeichen oder Komma trennen, z. B. &2000 &201F',
        badAddress: 'Bis zu 1024 Adressen mit je 1–4 Hex-Ziffern eingeben.',
        ready: 'Bereit', running: 'Läuft', breakpoint: 'BASIC-Haltepunkt', cpu: 'CPU-Schritt',
        address: 'Befehl ausgeführt', write: 'Schreibzugriff', end: 'Fertig', line: 'Zeile', unmapped: 'Kein passender Quelltext',
        cycles: 'Takte', instructions: 'Befehle', inspect: 'Anzeigen', listing: 'Listing', variables: 'Variablen', indices: 'Indizes', read: 'Lesen', depth: 'Tiefe', limited: 'Die ersten 128 Felder werden angezeigt',
        stack: 'Stapel', code: 'Code', start: 'RAM-Start', changed: 'Seit dem Assemblieren geändert', originally: 'Erzeugt',
        toggle: 'Haltepunkt umschalten nach', truncated: 'Listing auf 2048 Zeilen begrenzt', empty: 'Noch keine Werte',
        previous: 'Zurück', next: 'Weiter', stored: 'Gespeichert bei', last: 'Letzter Befehl',
        follow: 'Stapelzeiger folgen', z80Flags: ['Vorzeichen', 'Null', 'Bit 5', 'Halbübertrag', 'Bit 3', 'Parität / Überlauf', 'Subtraktion', 'Übertrag'],
        flags: 'NV–BDIZC · Negativ, Überlauf, ungenutzt, Break, Dezimalmodus, Interrupts gesperrt, Null, Übertrag'
    }
};

const STYLE = `
    .bw-6502 {min-width:0; flex:none; overflow:auto; max-height:min(35vh,270px); margin-top:4px;
        border:1px solid rgba(127,140,141,.45); border-radius:6px; color:inherit; font-size:12px; line-height:1.4}
    .bw-6502 .row {display:flex; gap:4px 6px; flex-wrap:wrap; align-items:center}
    .bw-6502 .bar {padding:4px 6px; background:rgba(127,140,141,.08)}
    .bw-6502 .status {padding:3px 6px; border-top:1px solid rgba(127,140,141,.25); overflow-wrap:anywhere}
    .bw-6502 .status button {margin-left:auto}
    .bw-6502 input, .bw-6502 textarea, .bw-6502 button {box-sizing:border-box; border:1px solid rgba(127,140,141,.55);
        border-radius:4px; color:inherit; background:transparent; padding:3px 6px; min-height:25px; font:inherit}
    .bw-6502 button {cursor:pointer}
    .bw-6502 button:disabled {opacity:.52; cursor:default}
    .bw-6502 button:enabled:hover, .bw-6502 .active {background:rgba(76,151,255,.17)}
    .bw-6502 button[aria-pressed=true] {box-shadow:inset 0 -3px #e87925}
    .bw-6502 button.run:enabled {background:#087567; border-color:#087567; color:white}
    .bw-6502 :focus-visible {outline:2px solid #4c97ff; outline-offset:-2px}
    .bw-6502 code, .bw-6502 input, .bw-6502 textarea {font:12px/1.5 ui-monospace,monospace}
    .bw-6502 input {width:9ch; padding:2px 4px}
    .bw-6502 textarea {width:100%; resize:vertical; display:block}
    .bw-6502 [aria-invalid=true] {border-color:#dc2626}
    .bw-6502 [role=alert] {border-left:3px solid #dc2626; padding-left:6px}
    .bw-6502 .panes {display:grid; gap:6px; grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))}
    .bw-6502 .bindings {display:flex; align-items:baseline; flex-wrap:wrap; gap:4px 14px}
    .bw-6502 .bindings > code {padding:2px 5px; background:rgba(76,151,255,.10); border-radius:3px}
    .bw-6502 .bindings > div {min-width:0; flex:1 1 100%}
    .bw-6502 .pane {border-top:1px solid rgba(127,140,141,.25); min-width:0; padding:4px 6px}
    .bw-6502 .scroll {max-height:112px; overflow:auto; overflow-wrap:anywhere}
    .bw-6502 .entry {display:flex; align-items:center; gap:4px}
    .bw-6502 .entry button {padding:1px 4px; min-height:22px}
    .bw-6502 .entry .bytes {flex:1; display:flex; justify-content:space-between; gap:4px; border-color:transparent}
    .bw-6502 .changed, .bw-6502 .written {background:rgba(245,158,11,.28)}
    .bw-6502 .ram {display:grid; grid-template-columns:5ch repeat(8,2.6ch); text-align:center; width:max-content}
    .bw-6502 .pointer {outline:2px solid #4c97ff; outline-offset:-2px; font-weight:bold}
    .bw-6502 .flag {display:inline-block; padding:0 3px; border-radius:3px}
    .bw-6502 .flag.set {background:#087567; color:white; font-weight:bold}
    .bw-6502 .electron {gap:8px 16px; padding-block:6px}
    .bw-6502 .electron canvas {display:block; background:black; border-radius:2px; image-rendering:pixelated;
        box-shadow:0 0 0 1px #808080; width:160px; height:60px; margin:4px 0}
    .bw-6502 .electron .display {height:120px; cursor:crosshair; margin:0}
    .bw-6502.live {max-height:min(50vh,430px)}
    .bw-6502.live .bar {position:sticky; top:0; z-index:1; background:Canvas; color:CanvasText}
    .bw-6502 .play {padding:6px; display:flex; flex-wrap:wrap; align-items:center; gap:8px}
    .bw-6502 .play canvas {background:black; width:min(100%,400px,43vh); aspect-ratio:4/3; image-rendering:pixelated}
    .bw-6502 .play canvas:focus {outline:3px solid #4c97ff; outline-offset:1px}
    .bw-6502 .play div {flex:1 1 14ch}
    .bw-6502 summary {cursor:pointer}
    .bw-6502 .heat {display:grid; grid-template-columns:repeat(16,minmax(0,1fr)); gap:2px; margin-top:5px}
    .bw-6502 .heat button {padding:0; min-height:13px; border-radius:1px}
    .bw-6502 .patch select {font:inherit; max-width:100%}
    .bw-6502 .backend select {font:inherit; max-width:100%; min-height:25px; border-radius:4px}
    .bw-6502 .backend-note {font-size:inherit; padding:3px 6px; display:block; overflow-wrap:anywhere}
    .bw-6502 .watched {box-shadow:inset 0 -2px #e87925}
`;

const hex = (n, width = 2) => n.toString(16).toUpperCase().padStart(width, '0');
const address = n => `&${hex(n, 4)}`;
const bytes = data => Array.from(data, n => hex(n)).join(' ');
const parseAddress = value => /^&?[0-9a-f]{1,4}$/i.test(value) ? parseInt(value.replace('&', ''), 16) : null;
const parseList = value => {
    if (!value.trim()) return [];
    const numbers = value.trim().split(/\s*,\s*|\s+/).map(parseAddress);
    return numbers.length > 1024 || numbers.includes(null) ? null : [...new Set(numbers)];
};

const DeviceHistory = ({frame, t, go}) => {
    const peak = Math.log1p(Math.max(1, ...frame.heat));
    return <details data-testid="bw-6502-history">
        <summary>{t.history} · {frame.history.length}</summary>
        <code>{frame.cycles} · {frame.stalls} {t.stalls} · {t.flash} {frame.flashPhase}</code>
        <div className="scroll">
            {frame.history.slice().reverse().map((row, i) => <div key={i}><code>
                {row.cycles} {row.kind}
                {row.address !== undefined && ` ${address(row.address)} ← ${hex(row.value)}`}
                {row.pc !== undefined && ` PC ${address(row.pc)}`}
                {row.status !== undefined && ` &FE00 = ${hex(row.status)}`}
            </code></div>)}
        </div>
        <strong>{t.heat}</strong>
        <div className="heat" data-testid="bw-6502-heat">
            {Array.from(frame.heat, (hits, i) => {
                const start = address(0x3000 + i * 256), title = `${start} · ${hits}`;
                return <button key={i} type="button" aria-label={title} title={title} onClick={() => go(start)}
                    style={{backgroundColor: `rgba(8,117,103,${Math.log1p(hits) / peak})`}} />;
            })}
        </div>
    </details>;
};

const Ram = ({snapshot, watches, t, z80}) => {
    const [manual, setStart] = React.useState('&2000');
    const [follow, setFollow] = React.useState(false);
    const sp = z80 ? snapshot.lastStep?.after.sp : undefined;
    // Keep SP visible across stack-page changes without wrapping into zero page.
    const stackBase = Math.min(0xffe0, Math.max(0, ((sp ?? 0xfffc) & 0xfff8) - 8));
    const start = z80 && follow ? address(stackBase) : manual;
    const go = value => {
        setFollow(false);
        setStart(value);
    };
    const writes = snapshot.lastStep?.writes || [];
    React.useEffect(() => {
        if (snapshot.reason === 'write') {
            const hit = writes.find(w => watches?.includes(w.address));
            if (hit) setStart(address(hit.address & 0xffe0));
        }
    }, [snapshot]);
    const base = parseAddress(start);
    return <div className="pane" data-testid="bw-6502-ram">
        <div className="row">
            <label>RAM <input aria-label={t.start} value={start} aria-invalid={base === null}
                onChange={e => go(e.target.value)} /></label>
            <button type="button" data-testid="bw-6502-stack" aria-pressed={z80 ? follow : undefined}
                title={z80 ? t.follow : undefined} onClick={() => {
                    if (z80 && !follow) setFollow(true);
                    else go(z80 ? start : '&01E0');
                }}>{t.stack}</button>
            <button type="button" data-testid="bw-6502-code" onClick={() => go('&2000')}>{t.code}</button>
        </div>
        {base === null ? <div role="alert">{t.start} · &0000 – &FFFF</div> :
            <div className="scroll">
                {Array.from({length: 4}, (_, i) => {
                    const row = (base + i * 8) & 0xffff;
                    return <code key={row} className="ram"><strong>{hex(row, 4)}</strong>
                        {Array.from({length: 8}, (unused, j) => {
                            const a = (row + j) & 0xffff;
                            const marked = [watches?.includes(a) && 'watched', writes.some(w => w.address === a) && 'written',
                                a === sp && 'pointer'].filter(Boolean).join(' ');
                            return <span key={a} className={marked}
                                title={`${address(a)} = ${snapshot.memory[a]}${a === sp ? ' · SP' : ''}`}>
                                {hex(snapshot.memory[a])}
                            </span>;
                        })}
                    </code>;
                })}
            </div>}
        {snapshot.electron?.heat && <DeviceHistory frame={snapshot.electron} t={t} go={go} />}
    </div>;
};

// Keep the live bytes separate from the original source link. A patch can
// invalidate a CPU source mapping even when the original listing still exists.
const Listing = ({snapshot, addresses, toggle, onLine, t}) => {
    const rows = snapshot.listing;
    const pc = snapshot.lastStep?.before.pc;
    const size = 64;
    const [page, setPage] = React.useState(0);
    const active = React.useRef(null);
    const offset = Math.min(page, Math.max(0, Math.floor((rows.length - 1) / size))) * size;
    React.useEffect(() => {
        const index = rows.findIndex(row => row.dest === pc);
        if (index >= 0) setPage(Math.floor(index / size));
    }, [snapshot]);
    React.useEffect(() => {
        const el = active.current;
        if (!el) return;
        const container = el.parentNode;
        container.scrollTop += el.getBoundingClientRect().top - container.getBoundingClientRect().top -
            (container.clientHeight - el.clientHeight) / 2;
    }, [snapshot, offset]);
    return <div className="pane" data-testid="bw-6502-listing">
        <div className="row">
            <strong>{t.listing} · {rows.length}</strong>
            {offset > 0 && <button type="button" onClick={() => setPage(offset / size - 1)}>{t.previous}</button>}
            {offset + size < rows.length && <button type="button" onClick={() => setPage(offset / size + 1)}>{t.next}</button>}
            {snapshot.truncated && <span>{t.truncated}</span>}
        </div>
        {!rows.length && t.empty}
        <div className="scroll">
            {rows.slice(offset, offset + size).map(row => {
                const live = bytes(snapshot.memory.subarray(row.dest, row.dest + row.bytes.length));
                const source = `${t.line} ${row.line} · P% ${address(row.pc)} · OPT ${row.opt}`;
                return <div key={row.dest} ref={pc === row.dest ? active : null}
                    className={`entry${pc === row.dest ? ' active' : ''}${row.changed ? ' changed' : ''}`}>
                    <button type="button" title={`${t.toggle} ${address(row.dest)}`}
                        aria-pressed={Boolean(addresses?.includes(row.dest))}
                        disabled={!addresses || (addresses.length >= 1024 && !addresses.includes(row.dest))}
                        onClick={() => toggle(row.dest)}><code>{address(row.dest)}</code></button>
                    <button type="button" className="bytes" onClick={() => onLine(row.line)}
                        title={`${source} · ${t.stored} ${address(row.dest)} · ${t.originally} ${bytes(row.bytes)}`}>
                        <code>{row.changed && '* '}{live}</code><span>{t.line} {row.line}</span>
                    </button>
                </div>;
            })}
        </div>
        {rows.some(row => row.changed) && <small>* {t.changed}</small>}
    </div>;
};

// The compiler returns decimal text so 64-bit integers never pass through
// JavaScript's number conversion. Quote BASIC strings, including empty ones.
const binding = (name, value) => value === null ? '–' : name.endsWith('$') ? JSON.stringify(value) : String(value);

const ArrayInspector = ({name, array, t, cell, read}) => {
    const [text, setText] = React.useState(array.bounds.map(() => '0').join(','));
    const indices = text.split(',').map(token => /^\s*\d+\s*$/.test(token) ? Number(token) : NaN);
    const valid = indices.length === array.bounds.length && indices.every((n, i) => n <= array.bounds[i]);
    return <div>
        <code>{name}({array.bounds.join(', ')}) = [{array.values.map(value => binding(name, value)).join(', ')}
            {array.partial ? ', …' : ''}]</code>
        <div className="row">
            <label>{t.indices} <input aria-label={`${name} · ${t.indices}`} value={text} aria-invalid={!valid}
                maxLength={384} onChange={e => setText(e.target.value)} /></label>
            <button type="button" disabled={!valid} onClick={() => read({name, indices})}>{t.read}</button>
            {cell?.name === name && <code data-testid="bw-6502-array-cell">
                {name}({cell.indices.join(', ')}) = {binding(name, cell.value)}
            </code>}
        </div>
    </div>;
};

const Variables = ({snapshot, t, read}) => {
    const variables = Object.entries(snapshot.variables);
    const arrays = Object.entries(snapshot.arrays);
    const compiled = snapshot.backend && snapshot.backend !== 'source';
    return <div className="pane" data-testid="bw-6502-variables">
        <strong>{t.variables}</strong>
        <div className={compiled ? 'scroll bindings' : 'scroll'}>
            {!variables.length && !arrays.length && t.empty}
            {variables.map(([name, value]) => compiled ?
                <code key={name}>{name} = {binding(name, value)}</code> :
                <div key={name}><code>{name} = {JSON.stringify(value)}</code></div>)}
            {arrays.map(([name, array]) => compiled ?
                <ArrayInspector key={`${name}()`} name={name} array={array} cell={snapshot.arrayCell} read={read} t={t} /> :
                <div key={`${name}()`}>
                    <code>{name}({array.bounds.join(', ')}) = {JSON.stringify(array.values)}</code>
                </div>)}
            {snapshot.arraysTruncated && <small>{t.limited}</small>}
        </div>
    </div>;
};

const z80Registers = ['pc', 'sp', 'ix', 'iy', 'af', 'bc', 'de', 'hl', 'af_', 'bc_', 'de_', 'hl_', 'i', 'r'];
const z80Flags = ['S', 'Z', '5', 'H', '3', 'P/V', 'N', 'C'];

const Z80Registers = ({cpu, t}) => <>
    {z80Registers.map(key => {
        const name = key.toUpperCase().replace('_', '′');
        const mark = key.endsWith('_') ? '′' : '';
        const pair = /^(af|bc|de|hl)/.test(key);
        const title = pair ? `${name[0]}${mark} = &${hex(cpu[key] >> 8)} · ${name[1]}${mark} = &${hex(cpu[key] & 255)}` : undefined;
        return <code key={key} title={title}>
            {name} <strong>{hex(cpu[key], key === 'i' || key === 'r' ? 2 : 4)}</strong>
        </code>;
    })}
    <code data-testid="bw-6502-flags">
        {z80Flags.map((name, i) => {
            const set = Boolean(cpu.f & (128 >> i));
            const title = `${t.z80Flags[i]} · ${Number(set)}`;
            return <span key={name} title={title} aria-label={title}
                className={set ? 'flag set' : 'flag'}>{name}</span>;
        })}
    </code>
</>;

const ElectronKeys = ({keys, onChange, busy, t}) => {
    const choices = [[-1, t.shift], [-66, 'A'], [-82, 'S'], [-98, 'Z'], [-67, 'X'], [-99, t.space],
        [-74, t.enter], [-26, '←'], [-58, '↑'], [-42, '↓'], [-122, '→']];
    return <div className="row status" role="group" aria-label={t.keys}>
        <strong>{t.keys}</strong>
        {choices.map(([scan, name]) => <button key={scan} type="button" disabled={busy}
            data-testid={`bw-6502-key${scan}`} title={`${name} · INKEY(${scan})`}
            onClick={() => onChange(keys.includes(scan) ? keys.filter(n => n !== scan) : [...keys, scan])}
            aria-pressed={keys.includes(scan)}>{name}</button>)}
        <button type="button" data-testid="bw-6502-release" disabled={busy || !keys.length}
            onClick={() => onChange([])}>{t.release}</button>
    </div>;
};

// The paused ULA describes pitch. Preview a bounded square wave on a user
// gesture only. Never leave a note playing while the debugger is stopped.
const Tone = ({hz, t}) => {
    const audio = React.useRef(null);
    const [error, setError] = React.useState(false);
    const stop = () => {
        const context = audio.current;
        audio.current = null;
        if (context && context.state !== 'closed') context.close().catch(() => {});
    };
    React.useEffect(() => stop, [hz]);
    const play = async () => {
        stop();
        setError(false);
        let context;
        try {
            const Audio = window.AudioContext || window.webkitAudioContext;
            context = new Audio();
            audio.current = context;
            await context.resume();
            if (context !== audio.current) return;
            const wave = context.createOscillator();
            const gain = context.createGain();
            wave.type = 'square';
            wave.frequency.value = hz;
            wave.connect(gain);
            gain.connect(context.destination);
            const now = context.currentTime;
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(.045, now + .01);
            gain.gain.setValueAtTime(.045, now + .36);
            gain.gain.linearRampToValueAtTime(0, now + .4);
            wave.onended = () => { if (context === audio.current) stop(); };
            wave.start(now);
            wave.stop(now + .4);
        } catch {
            if (!context || audio.current === context) {
                stop();
                setError(true);
            }
        }
    };
    return <>
        <button type="button" onClick={play} data-testid="bw-6502-preview" disabled={hz > 20000}>
            {t.preview} · {hz.toFixed(2)} Hz
        </button>
        {error && <span role="alert">{t.noAudio}</span>}
    </>;
};

const ElectronDisplay = ({snapshot, t}) => {
    const frame = snapshot.electron;
    const {width, height, sound} = frame;
    const display = React.useRef(null), detail = React.useRef(null);
    const [selection, setSelection] = React.useState(null);
    const {x, y, colour, addr} = inspectPixel(frame, snapshot.lastStep?.writes || [],
        selection?.frame === frame ? selection : null);
    React.useLayoutEffect(() => {
        if (display.current) paintDisplay(display.current, frame);
    }, [frame]);
    React.useLayoutEffect(() => {
        if (detail.current) paintDetail(detail.current, display.current, x, y);
    }, [frame, x, y]);
    const pick = e => {
        const bounds = e.currentTarget.getBoundingClientRect();
        setSelection({frame, x: Math.floor((e.clientX - bounds.left) * width / bounds.width),
            y: Math.floor((e.clientY - bounds.top) * height / bounds.height)});
    };
    const move = e => {
        const delta = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key];
        if (!delta) return;
        e.preventDefault();
        setSelection({frame, x: x + delta[0], y: y + delta[1]});
    };
    return <div className="row status electron" data-testid="bw-6502-electron">
        <canvas className="display" ref={display} width={width} height={height} tabIndex={0}
            data-testid="bw-6502-electron-canvas" onClick={pick} onKeyDown={move}
            title={t.pick} aria-label={t.pick} />
        <div>
            <strong>{t.detail} · ({x}, {y})</strong>
            <canvas ref={detail} width={32} height={12} aria-label={t.detail} data-testid="bw-6502-detail" />
            <code data-testid="bw-6502-pixel">{addr === null ? t.blank : `${address(addr)} = ${hex(snapshot.memory[addr])}`}
                {` · RGB ${colour}`}</code>
        </div>
        <div>
            <strong>MODE {frame.mode} · {width}×{height}</strong>
            <div><code>{t.base} {address(frame.base)} · IRQ {Number(frame.irq)}</code></div>
            <div><code>{t.keys} {frame.keys.join(', ') || '–'}</code></div>
            {sound.enabled && <Tone hz={sound.hz} t={t} />}
        </div>
    </div>;
};

const LiveScreen = ({frame, player, waiting, t}) => {
    const canvas = React.useRef(null);
    const frames = React.useMemo(createFrameChannel, []);
    const [mirrored, setMirrored] = React.useState(false);
    React.useLayoutEffect(() => {
        const send = (key, pressed) => player.key({key, preventDefault () {}, stopPropagation () {}}, pressed);
        const release = globalThis.window?.bwMountScreenSession?.({face: 'electron', title: 'Acorn Electron', frames,
            keyDown: key => send(key, true), keyUp: key => send(key, false), help: t.focus});
        setMirrored(Boolean(release));
        if (!release) canvas.current?.focus();
        return () => release?.();
    }, [frames, player, t.focus]);
    React.useLayoutEffect(() => {
        const away = () => player.pause();
        globalThis.window?.addEventListener('blur', away);
        return () => globalThis.window?.removeEventListener('blur', away);
    }, [player]);
    React.useLayoutEffect(() => {
        if (frame && mirrored) frames.publish(electronRgbaFrame(frame));
        else if (frame && canvas.current) paintDisplay(canvas.current, frame);
    }, [frame, frames, mirrored]);
    return <div className="play">
        {!mirrored && <canvas ref={canvas} width={frame?.width || 320} height={frame?.height || 256} tabIndex={0}
            aria-label={t.focus} data-testid="bw-6502-live-screen"
            onKeyDown={event => player.key(event, true)} onKeyUp={event => player.key(event, false)}
            onBlur={player.release} />}
        <div>
            <strong data-testid="bw-6502-live-state">{waiting ? t.waiting : t.running}</strong>
            <p>{t.focus}</p>
            <button type="button" data-testid="bw-6502-send-tab" onClick={() => {
                player.sendTab();
                canvas.current?.focus();
            }}>{t.sendTab}</button>
            {frame && <code>{t.keys} {frame.keys.join(', ') || '–'}</code>}
        </div>
    </div>;
};

const OperandEditor = ({source, snapshot, onApply, t}) => {
    const operands = literalOperands(source, snapshot.listing);
    const [index, setIndex] = React.useState(0);
    const [edit, setEdit] = React.useState(null);
    if (!operands.length) return null;
    const selected = operands[index] || operands[0];
    const value = edit ?? selected.value;
    const valid = /^(?:&[a-f0-9]{1,2}|\d{1,3})$/i.test(value) && Number(value.replace('&', '0x')) < 256;
    return <div className="row pane patch" title={t.patchHint}>
        <label>{t.operand} <select data-testid="bw-6502-operand" value={selected.line} onChange={e => {
            setIndex(e.target.selectedIndex);
            setEdit(null);
        }}>
            {operands.map(field => <option key={field.line} value={field.line}>
                {t.line} {field.line} · {field.opcode} #{field.value}
            </option>)}
        </select></label>
        <label>#<input aria-label={t.value} data-testid="bw-6502-byte" value={value} aria-invalid={!valid}
            maxLength={3} onChange={e => setEdit(e.target.value)} /></label>
        <button type="button" data-testid="bw-6502-apply" disabled={!valid || value === selected.value}
            onClick={() => onApply(selected.replace(value))}>{t.apply}</button>
    </div>;
};

const Basic6502Debugger = React.forwardRef(function Basic6502Debugger (
    {snapshot, busy, locale, cpuLabel = 'NMOS 6502', machine, source, exampleInput, lessons, checkpoint, localCheckpoint, compilerAvailable,
        onWorkshop, onResume, onStop, onLine, onBackendChange, starterState, savedStarter, onStarter, liveDisplay}, ref
) {
    const t = LABELS[/^de/i.test(locale || '') ? 'de' : 'en'];
    const electron = machine === 'electron';
    // This is a local choice, never inferred from a project or its saved history.
    const [selection, setSelection] = React.useState('source');
    const backend = electron ? selection : 'source';
    const compiled = backend !== 'source';
    const backends = {source: t.source, 'wasm32-wasi': 'Wasm · WASI', 'wasm32-brickwright': 'Wasm · Brickwright'};
    const isolated = globalThis.crossOriginIsolated === true && typeof SharedArrayBuffer === 'function';
    const unavailable = [!compilerAvailable && t.noCompiler, !isolated && t.noIsolation].filter(Boolean).join(' ');
    const savedBackend = checkpoint?.backend || 'source';
    const [keys, setKeys] = React.useState([]);
    const [pcText, setPC] = React.useState('');
    const [watchText, setWatch] = React.useState('');
    const [input, setInput] = React.useState('');
    const [showInput, setShowInput] = React.useState(false);
    const [inspect, setInspect] = React.useState(true);
    const [playing, setPlaying] = React.useState(false);
    const [silent, setSilent] = React.useState(false);
    const [liveStop, setLiveStop] = React.useState(null);
    const player = React.useRef(null), visits = React.useRef(0);
    const starterInput = React.useRef(null);
    const [transferError, setTransferError] = React.useState(false);
    const [reading, setReading] = React.useState(false);
    const transferOwner = React.useRef(null);
    const transferContext = React.useRef(null);
    React.useLayoutEffect(() => {
        transferContext.current = {source, starterState};
    }, [source, starterState]);
    React.useLayoutEffect(() => () => {transferOwner.current = null;}, []);
    const transfer = async (action, file) => {
        if (transferOwner.current || busy || playing || paused) return;
        const owner = {};
        const context = transferContext.current;
        transferOwner.current = owner;
        setTransferError(false);
        setReading(true);
        try {
            const question = action === 'remove' ? t.deleteWork :
                starterState && ['reset', 'load', 'import'].includes(action) ? t.replaceWork : null;
            if (question && !await confirmAsync(question)) return;
            if (transferOwner.current !== owner || transferContext.current !== context) return;
            const mask = await onStarter(action, visits.current, file);
            if (transferOwner.current === owner && Number.isInteger(mask)) visits.current = mask;
        } catch (error) {
            if (transferOwner.current === owner) setTransferError(true);
        } finally {
            if (transferOwner.current === owner) {
                transferOwner.current = null;
                setReading(false);
            }
        }
    };
    React.useEffect(() => () => {
        player.current?.pause();
        player.current = null;
    }, []);
    React.useEffect(() => {
        if (!snapshot && !busy && !playing) player.current?.pause();
    }, [snapshot, busy, playing]);
    // A new gallery selection seeds this panel once. Editing and resuming
    // the current program must leave the learner's keyboard buffer intact.
    React.useEffect(() => {
        if (exampleInput) {
            setKeys([]);
            setInput(exampleInput.value);
            setShowInput(Boolean(exampleInput.value));
        }
    }, [exampleInput]);
    React.useEffect(() => {
        if (snapshot?.reason !== 'restored' || !checkpoint) return;
        setPC(checkpoint.addresses.map(n => address(n)).join(' '));
        setWatch(checkpoint.watches.map(n => address(n)).join(' '));
        setKeys(checkpoint.keys);
        visits.current = checkpoint.visits;
    }, [snapshot, checkpoint]);
    const screen = !busy && cpuLabel !== 'Z80' && snapshot?.screen;
    const addresses = parseList(pcText);
    const watches = parseList(watchText);
    const paused = snapshot && snapshot.reason !== 'end';
    const cannotBuild = compiled && !paused && Boolean(unavailable);
    const canRestore = savedBackend === backend && !cannotBuild;
    const last = snapshot?.lastStep;
    const z80 = cpuLabel === 'Z80';
    const cpu = last?.after;
    const event = snapshot?.event;
    const line = event?.kind === 'basic' ? event.line : event?.step?.source?.line;
    const next = electron && onWorkshop && workshopTarget(lessons, source, snapshot);
    const livePause = electron && paused && snapshot.live;
    const reason = busy ? 'running' : ['input', 'slice'].includes(snapshot?.reason) ? 'paused' : snapshot?.reason || 'ready';
    const resume = (command, patch) => {
        if (busy || playing || !addresses || !watches || cannotBuild) return;
        const options = {addresses, watches, input, ...(electron && {keys, backend})};
        if (command === 'checkpoint') options.starterVisits = visits.current;
        // Run and F11 also start a live session when using the Wasm worker.
        if (!paused && electron && (command === 'live' ||
            (compiled && ['continue', 'step', 'basic'].includes(command)))) {
            const {visited, starterVisits} = visitWorkshop(lessons, source, visits.current);
            visits.current = visited;
            if (starterVisits !== undefined) options.starterVisits = starterVisits;
        }
        // Compiled frames also support checkpoints during an ordinary trace.
        // Keep Continue in the debugger unless that run entered the live display.
        const resumeDisplay = livePause && (!compiled || liveDisplay);
        if (command === 'live' || (resumeDisplay && command === 'continue')) {
            if (!electron || (paused && !livePause)) return;
            if (!player.current) player.current = createLiveDisplay(setLiveStop);
            const active = player.current;
            setLiveStop(livePause ? snapshot : null);
            setSilent(!active.start(livePause ? snapshot.electron : undefined, keys));
            setPlaying(true);
            setInspect(true);
            return Promise.resolve(onResume('live', {...options, player: active})).finally(() => {
                if (player.current === active) {
                    setPlaying(false);
                    setLiveStop(null);
                }
            });
        }
        return onResume(command, {...options, ...(patch && {patch})});
    };
    React.useImperativeHandle(ref, () => ({resume}));
    const toggle = dest => setPC((addresses.includes(dest) ? addresses.filter(a => a !== dest) :
        [...addresses, dest]).map(address).join(' '));
    const command = (id, name, key) => <button type="button" data-testid={`bw-6502-${id}`}
        className={id === 'continue' ? 'run' : ''} disabled={busy || cannotBuild || !addresses || !watches}
        title={`${name} (${key})`} onClick={() => resume(id)}>{name}</button>;
    return <section className={playing ? 'bw-6502 live' : 'bw-6502'} data-testid="bw-6502-debugger" aria-label={t.panel(cpuLabel)}>
        <style>{STYLE}</style>
        <div className="row bar">
            <strong>{cpuLabel}</strong>
            {electron && <label className="backend">{t.execution} <select data-testid="bw-6502-backend"
                value={backend} disabled={busy || playing || Boolean(paused)}
                onChange={e => {
                    setSelection(e.target.value);
                    onBackendChange?.(e.target.value);
                }}>
                {Object.entries(backends).map(([id, name]) => <option key={id} value={id}
                    disabled={id !== 'source' && Boolean(unavailable)}>{name}</option>)}
            </select></label>}
            {playing ? <button type="button" className="run" data-testid="bw-6502-pause"
                onClick={() => player.current.pause()}>{t.pause}</button> : <>
                {next && <button type="button" className="run" data-testid="bw-6502-next-workshop"
                    disabled={busy || cannotBuild} onClick={() => onWorkshop(next)}>{t.open} · {next.title[/^de/i.test(locale || '') ? 'de' : 'en']}</button>}
                {command('continue', paused ? t.resume : t.run, 'F5')}
                {electron && (!paused || (compiled && livePause && !liveDisplay)) &&
                    <button type="button" data-testid="bw-6502-live" title={t.playHint}
                    disabled={busy || cannotBuild || !addresses || !watches} onClick={() => resume('live')}>{t.live}</button>}
                {command('step', compiled ? t.cpuStep : t.step, 'F11')}
                {command('basic', t.basic, 'F10')}
                {livePause && source && <button type="button" data-testid="bw-6502-checkpoint"
                    disabled={busy || !snapshot.canCheckpoint || !addresses || !watches}
                    title={t.saveHint} onClick={() => resume('checkpoint')}>
                    {snapshot.canCheckpoint ? t.checkpoint : t.expired}</button>}
                {electron && source && checkpoint && <>
                    {!paused && <button type="button" data-testid="bw-6502-restore"
                        disabled={busy || !canRestore} onClick={() => {
                            if (!busy && canRestore) return compiled ? onResume('restore', {backend}) : onResume('restore');
                        }}>{t.restore}</button>}
                    <span data-testid="bw-6502-saved" title={t.saveHint}>{t.saved}
                        {typeof localCheckpoint === 'boolean' && ` · ${localCheckpoint ? t.local : t.remote}`}
                    </span>
                    {!paused && savedBackend !== backend && <span>{t.selectBackend(backends[savedBackend])}</span>}
                    <button type="button" data-testid="bw-6502-forget" disabled={busy}
                        onClick={() => onResume('forget')}>{t.forget}</button>
                </>}
                {livePause && <button type="button" data-testid="bw-6502-back"
                    disabled={busy || !snapshot.canBack || !addresses || !watches}
                    onClick={() => resume('back')}>{t.back}</button>}
            </>}
            <button type="button" data-testid="bw-6502-stop" disabled={!busy && !paused}
                title={`${t.stop} (Shift+F5)`} onClick={onStop}>{t.stop}</button>
            {playing && silent && <span role="alert">{t.noAudio}</span>}
            {!playing && <>
            <label title={t.addressHint}>{t.addresses} <input data-testid="bw-6502-addresses" value={pcText}
                aria-invalid={!addresses} disabled={busy} onChange={e => setPC(e.target.value)} placeholder="&2000" /></label>
            <label title={t.addressHint}>{t.watches} <input data-testid="bw-6502-watches" value={watchText}
                aria-invalid={!watches} disabled={busy} onChange={e => setWatch(e.target.value)} placeholder={z80 ? '&2023' : electron ? '&3000' : '&201F'} /></label>
            <button type="button" data-testid="bw-6502-toggle-input" aria-expanded={showInput}
                onClick={() => setShowInput(!showInput)}>{t.input}</button>
            {showInput && <textarea data-testid="bw-6502-input" aria-label={t.inputHint}
                placeholder={t.inputHint} rows={2} maxLength={65536} disabled={Boolean(busy || paused)}
                value={input} onChange={e => setInput(e.target.value)} />}
            {(!addresses || !watches) && <div role="alert">{t.badAddress} {t.addressHint}</div>}
            </>}
        </div>
        {electron && !playing && !paused && onStarter && source && (starterState || savedStarter ||
            lessons?.some(row => row.source === source && row.id.startsWith('basic-electron6502-starter-') &&
                row.id.endsWith('-expanded'))) && <details data-testid="bw-6502-progress">
            <summary>{t.work}</summary>
            <span className="backend-note">{t.workHint}</span>
            <div className="row">
                {starterState && <>
                    <button type="button" data-testid="bw-6502-save-work" disabled={busy || reading}
                        onClick={() => transfer('save')}>{t.saveWork}</button>
                    <button type="button" data-testid="bw-6502-export-work" disabled={busy || reading}
                        onClick={() => transfer('export')}>{t.exportWork}</button>
                </>}
                <button type="button" data-testid="bw-6502-import-work" disabled={busy || reading}
                    onClick={() => starterInput.current.click()}>{t.importWork}</button>
                <input type="file" hidden ref={starterInput} accept=".json,application/json" onChange={event => {
                    const file = event.target.files[0];
                    event.target.value = '';
                    if (file) transfer('import', file);
                }} />
                {savedStarter && <>
                    <button type="button" data-testid="bw-6502-load-work" disabled={busy || reading}
                        onClick={() => transfer('load')}>{t.openWork}</button>
                    <button type="button" data-testid="bw-6502-remove-work" disabled={busy || reading}
                        onClick={() => transfer('remove')}>{t.removeWork}</button>
                </>}
                {starterState && <button type="button" data-testid="bw-6502-reset-work" disabled={busy || reading}
                    onClick={() => transfer('reset')}>{t.resetWork}</button>}
                {transferError && <span role="alert">{t.invalidWork}</span>}
            </div>
        </details>}
        {electron && !playing && !paused && (unavailable || compiled) &&
            <span className="backend-note" data-testid="bw-6502-backend-note">{unavailable || t.compiled}</span>}
        {playing ? <LiveScreen player={player.current} frame={liveStop?.electron} waiting={liveStop?.reason === 'input'} t={t} /> : <>
        {electron && <ElectronKeys keys={keys} onChange={setKeys} busy={busy} t={t} />}
        {snapshot && <div className="row status">
            <span role="status" data-testid="bw-6502-status" data-reason={reason} data-line={line}>
                <strong>{reason === 'basic' ? 'BASIC' : t[reason]}</strong>
                {line ? ` · ${t.line} ${line}` : event?.kind === 'cpu' && ` · ${last.service || t.unmapped}`}
                {event?.kind === 'basic' && Number.isInteger(event.depth) &&
                    ` · BASIC ${event.basicLine} · ${t.depth} ${event.depth}`}
                {reason === 'rejected' && <span role="alert"> {snapshot.message}</span>}
                {reason === 'write' && last.writes.map(w => ` · ${address(w.address)} ← ${hex(w.value)}`)}
                {` · ${snapshot.instructions} ${t.instructions} · ${snapshot.cycles} ${z80 ? 'T' : t.cycles}`}
            </span>
            <button type="button" aria-expanded={inspect} onClick={() => setInspect(!inspect)}>
                {inspect ? '▾ ' : '▸ '}{t.inspect}
            </button>
        </div>}
        {snapshot && inspect && <>
            {cpu && <div className="row status" data-testid="bw-6502-registers">
                <code title={t.last}>{address(last.before.pc)} {last.text.replace(/\$/g, '&')} (+{cpu.cycles - last.before.cycles}{z80 && ' T'})</code>
                {z80 ? <Z80Registers cpu={cpu} t={t} /> : <>
                    {['pc', 'a', 'x', 'y', 'p', 's'].map(name => <code key={name}>
                        {name.toUpperCase()} <strong>{hex(cpu[name], name === 'pc' ? 4 : 2)}</strong>
                    </code>)}
                    <code title={t.flags}>{Array.from('NV–BDIZC', (flag, i) =>
                        i !== 2 && (cpu.p & (128 >> i)) ? flag : '·').join('')}</code>
                </>}
            </div>}
            {snapshot.backend && snapshot.backend !== 'source' && event?.kind === 'basic' &&
                <Variables snapshot={snapshot} t={t} read={element => onResume('inspect', {backend, element})} />}
            {screen && <div className="row status" data-testid="bw-6502-screen">
                <strong>MODE {screen.mode}</strong>
                <code>{screen.width}×{screen.height} · {t.cursor} ({screen.x}, {screen.y}) · {t.calls} {screen.calls}</code>
            </div>}
            {electron && snapshot.electron && <ElectronDisplay snapshot={snapshot} t={t} />}
            {livePause && !busy && source && <OperandEditor source={source} snapshot={snapshot}
                t={t} onApply={edited => resume('patch', edited)} />}
            <div className="panes">
                <Listing snapshot={snapshot} addresses={addresses} toggle={toggle} onLine={onLine} t={t} />
                <Ram snapshot={snapshot} watches={watches} t={t} z80={z80} />
                {(!snapshot.backend || snapshot.backend === 'source') && <Variables snapshot={snapshot} t={t} />}
            </div>
        </>}
        </>}
    </section>;
});

Basic6502Debugger.propTypes = {
    snapshot: PropTypes.object,
    liveDisplay: PropTypes.bool,
    busy: PropTypes.bool.isRequired,
    locale: PropTypes.string,
    cpuLabel: PropTypes.string,
    machine: PropTypes.string,
    compilerAvailable: PropTypes.bool,
    onBackendChange: PropTypes.func,
    source: PropTypes.string,
    lessons: PropTypes.array,
    checkpoint: PropTypes.object,
    localCheckpoint: PropTypes.bool,
    starterState: PropTypes.object,
    savedStarter: PropTypes.object,
    onStarter: PropTypes.func,
    onWorkshop: PropTypes.func,
    exampleInput: PropTypes.shape({value: PropTypes.string.isRequired}),
    onResume: PropTypes.func.isRequired,
    onStop: PropTypes.func.isRequired,
    onLine: PropTypes.func.isRequired
};

export default Basic6502Debugger;
