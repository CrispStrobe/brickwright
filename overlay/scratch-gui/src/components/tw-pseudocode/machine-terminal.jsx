import React from 'react';
import MachineScreenHeader from './machine-screen-header.jsx';
import MicrobitMatrix from './microbit-matrix.jsx';
import useMachineExport from './use-machine-export.js';
import {browserLocale, makeT} from '../../lib/bw-i18n.js';

const LinuxTerminal = React.lazy(() =>
    import(/* webpackChunkName: "bw-xterm" */ './linux-terminal.jsx')
);

const FirmwareVduDisplay = React.lazy(() =>
    import(/* webpackChunkName: "bw-firmware-vdu" */ './firmware-vdu-display.jsx')
);
const graphicsT = makeT({
    en: {open: 'Show firmware graphics', close: 'Hide firmware graphics', loading: 'Opening graphics…'},
    de: {open: 'Firmware-Grafik zeigen', close: 'Firmware-Grafik ausblenden', loading: 'Grafik wird geöffnet…'}
});

const serialT = makeT({
    en: {inputBlocked: 'The console could not send that line. Try again.'},
    de: {inputBlocked: 'Die Konsole konnte die Zeile nicht senden. Bitte versuche es erneut.'}
});

const pinsT = makeT({
    en: {group: 'PyBadge GPIO', hold: 'Hold to pull D5 low', button: 'D5 button'},
    de: {group: 'PyBadge-GPIO', hold: 'Gedrückt halten, um D5 auf Low zu ziehen', button: 'D5-Taster'}
});

function PybadgePins({gpio}) {
    const locale = browserLocale();
    const [pins, setPins] = React.useState(null);
    React.useEffect(() => {
        const unsubscribe = gpio.subscribe(setPins);
        const release = () => gpio.setPressed(false);
        window.addEventListener('blur', release);
        return () => {
            unsubscribe();
            window.removeEventListener('blur', release);
            release();
        };
    }, [gpio]);
    if (!pins) return null;
    const keyPress = (event, pressed) => {
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        gpio.setPressed(pressed);
    };
    return (
        <div role="group" aria-label={pinsT(locale, 'group')} style={{display: 'flex', flexWrap: 'wrap',
            alignItems: 'center', gap: '6px 12px', padding: '6px 8px', background: '#161d29'}}>
            <button type="button" disabled={!pins.canPress} aria-pressed={pins.pressed}
                title={pinsT(locale, 'hold')}
                onPointerDown={event => {
                    if (event.button !== 0 || !event.isPrimary) return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    gpio.setPressed(true);
                }}
                onPointerUp={() => gpio.setPressed(false)}
                onPointerCancel={() => gpio.setPressed(false)}
                onLostPointerCapture={() => gpio.setPressed(false)}
                onKeyDown={event => keyPress(event, true)}
                onKeyUp={event => keyPress(event, false)}
                onBlur={() => gpio.setPressed(false)}>{pinsT(locale, 'button')}</button>
            {['d5', 'd13'].map(pin => (
                <span key={pin} data-testid={`bw-pybadge-${pin}-output`}>
                    <span aria-hidden="true" style={{color: pins[pin] ? '#ff6363' : '#8291a4'}}>● </span>
                    {pin.toUpperCase()} {pins[pin] === null ? 'input' : pins[pin] ? 'on' : 'off'}
                </span>
            ))}
        </div>
    );
}

function NrfPins({gpio, locale}) {
    const [pins, setPins] = React.useState(null);
    React.useEffect(() => gpio.subscribe(setPins), [gpio]);
    if (!pins) return null;
    const german = /^de/i.test(locale || '');
    const board = gpio.kind === 'calliope' ? 'Calliope mini' : 'micro:bit';
    return (
        <div role="group" aria-label={`${board} GPIO`} style={{display: 'flex', flexWrap: 'wrap',
            gap: '6px 12px', padding: '6px 8px', background: '#161d29'}}>
            {Object.entries(pins).map(([pin, high]) => (
                <span key={pin} data-testid={`bw-${gpio.kind}-${pin}-output`}>
                    <span aria-hidden="true" style={{color: high ? '#ff6363' : '#8291a4'}}>● </span>
                    {pin.toUpperCase()} {high === null ? (german ? 'Eingang' : 'input') : high ? 'high' : 'low'}
                </span>
            ))}
        </div>
    );
}

export default function MachineTerminal({session, title = session.title, isFullScreen, onToggleFullScreen, locale}) {
    const [transcript, setTranscript] = React.useState(null);
    const text = transcript?.session === session ? transcript.text : '';
    const [line, setLine] = React.useState('');
    const [inputBlocked, setInputBlocked] = React.useState(false);
    const composing = React.useRef(false);
    const followingOutput = React.useRef(true);
    const clearInput = () => {
        setLine('');
        setInputBlocked(false);
        composing.current = false;
    };
    const [graphicsSession, setGraphicsSession] = React.useState(null);
    const graphicsOpen = graphicsSession === session;
    const graphicsLabel = graphicsT(locale, graphicsOpen ? 'close' : 'open');
    const output = React.useRef(null);
    const fileInput = React.useRef(null);
    const {runExport, exportBusy, exportError} = useMachineExport(session);
    React.useLayoutEffect(() => {
        setTranscript(null);
        if (session.raw) return;
        let active = true;
        const unsubscribe = session.subscribe(value => {
            if (active) setTranscript({session, text: value});
        });
        return () => {
            active = false;
            unsubscribe();
        };
    }, [session]);
    React.useLayoutEffect(() => {
        clearInput();
        followingOutput.current = true;
        setGraphicsSession(null);
    }, [session]);
    React.useLayoutEffect(() => {
        if (output.current && followingOutput.current) output.current.scrollTop = output.current.scrollHeight;
    }, [session, text]);
    return (
        <section aria-label={title} data-testid="bw-machine-terminal"
            style={{height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column',
                background: '#0b1016', color: '#e5e7eb'}}>
            <MachineScreenHeader locale={locale} title={title} help={session.help}
                isFullScreen={isFullScreen} onToggleFullScreen={onToggleFullScreen}
                onReset={session.reset && (() => { clearInput(); session.reset(); })}
                importFileLabel={session.importFileLabel}
                onImportFile={session.importFile && (() => fileInput.current.click())}
                exportFileName={session.exportFileName}
                onExportFiles={session.exportFiles && (() => runExport(session.exportFiles))}
                exportImageLabel={session.exportImageLabel}
                onExportImage={session.exportImage && (() => runExport(session.exportImage))} exportBusy={exportBusy}>
                {session.vdu && <button type="button" aria-pressed={graphicsOpen}
                    data-testid="bw-firmware-vdu-toggle" onClick={() => setGraphicsSession(graphicsOpen ? null : session)}
                    aria-label={graphicsLabel} title={graphicsLabel}
                    style={{background: 'transparent', border: 0, color: 'inherit', cursor: 'pointer'}}>▣</button>}
            </MachineScreenHeader>
            {session.vdu && graphicsOpen && <React.Suspense fallback={<div role="status">{graphicsT(locale, 'loading')}</div>}>
                <FirmwareVduDisplay source={session.vdu} locale={locale} />
            </React.Suspense>}
            {session.microbitMatrix && <MicrobitMatrix readFrame={session.microbitMatrix}
                setButton={session.microbitButton} locale={locale} />}
            {session.gpio && (session.gpio.kind === 'pybadge' ? <PybadgePins gpio={session.gpio} /> :
                <NrfPins gpio={session.gpio} locale={locale} />)}
            {session.importFile && (
                <input hidden ref={fileInput} type="file" accept=".bas,.txt,text/plain"
                    aria-label={session.importFileLabel} onChange={event => {
                        const [file] = event.target.files;
                        event.target.value = '';
                        if (file) runExport(async (current, signal) => {
                            await session.importFile(file, signal);
                            if (current()) clearInput();
                        });
                    }} />
            )}
            {exportError && <div role="alert" style={{padding: '4px 8px'}}>{exportError}</div>}
            {session.raw ? (
                <div style={{flex: 1, minHeight: 0, overflow: 'auto'}}>
                    <React.Suspense fallback={<div data-testid="bw-linux-terminal-loading">…</div>}>
                        <LinuxTerminal key={session.raw.id} terminal={session.raw} locale={locale} />
                    </React.Suspense>
                </div>
            ) : (
                <React.Fragment>
                    <pre ref={output} data-testid="bw-serial-console" aria-label={title}
                        onScroll={event => {
                            const {scrollHeight, clientHeight, scrollTop} = event.currentTarget;
                            followingOutput.current = scrollHeight - clientHeight - scrollTop <= 2;
                        }}
                        style={{flex: 1, minHeight: 0, margin: 0, padding: 8, overflow: 'auto', background: '#000',
                            font: '14px ui-monospace, Menlo, monospace', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'}}>{text}</pre>
                    {session.send && inputBlocked && <div role="status" style={{padding: '4px 8px', color: '#f5bc63'}}>
                        {serialT(locale, 'inputBlocked')}
                    </div>}
                    {session.send && (
                        <form onSubmit={event => {
                            event.preventDefault();
                            if (composing.current) return;
                            if (session.send(line)) clearInput();
                            else setInputBlocked(true);
                        }} style={{display: 'flex', gap: 4, padding: '4px 8px', background: '#111827', flexShrink: 0}}>
                            <input type="text" data-testid="bw-serial-input" aria-label={session.inputLabel}
                                value={line} autoComplete="off" spellCheck={false}
                                onChange={event => { setLine(event.target.value); setInputBlocked(false); }}
                                onCompositionStart={() => { composing.current = true; }}
                                onCompositionEnd={() => { composing.current = false; }}
                                onKeyDown={event => {
                                    if (composing.current || event.nativeEvent?.isComposing || event.keyCode === 229) return;
                                    if (event.key === 'Escape' && session.interrupt?.()) {
                                        event.preventDefault();
                                        event.stopPropagation();
                                    }
                                }}
                                style={{flex: 1, minWidth: 0, font: '12px ui-monospace, Menlo, monospace', background: '#0b1016',
                                    color: '#e5e7eb', border: '1px solid #374151', borderRadius: 4, padding: '2px 6px'}} />
                            <button type="submit" data-testid="bw-serial-send" style={{background: '#1f2937', color: '#e5e7eb',
                                border: '1px solid #374151', borderRadius: 4, font: '600 11px system-ui, sans-serif'}}
                                aria-label={session.inputLabel} title={session.inputLabel}>↵</button>
                        </form>
                    )}
                </React.Fragment>
            )}
        </section>
    );
}
