import React from 'react';
import MachineScreenHeader from './machine-screen-header.jsx';
import MicrobitMatrix from './microbit-matrix.jsx';
import MachineMomentaryButton from './machine-momentary-button.jsx';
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
    en: {
        input: 'Serial input', send: 'Send',
        inputBlocked: 'The console could not send that line. Try again.',
        interruptFailed: 'The console could not interrupt the program. Try again.'
    },
    de: {
        input: 'Serielle Eingabe', send: 'Senden',
        inputBlocked: 'Die Konsole konnte die Zeile nicht senden. Bitte versuche es erneut.',
        interruptFailed: 'Die Konsole konnte das Programm nicht unterbrechen. Bitte versuche es erneut.'
    }
});

const pinsT = makeT({
    en: {group: 'PyBadge GPIO', hold: 'Hold to pull D5 low', button: 'D5 button'},
    de: {group: 'PyBadge-GPIO', hold: 'Gedrückt halten, um D5 auf Low zu ziehen', button: 'D5-Taster'}
});

function usePinSnapshot(gpio) {
    const [snapshot, setSnapshot] = React.useState(null);
    React.useLayoutEffect(() => {
        setSnapshot(null);
        let active = true;
        const unsubscribe = gpio.subscribe(pins => {
            if (active) setSnapshot({gpio, pins});
        });
        return () => {
            active = false;
            unsubscribe();
        };
    }, [gpio]);
    return snapshot?.gpio === gpio ? snapshot.pins : null;
}

function PybadgePins({gpio}) {
    const locale = browserLocale();
    const pins = usePinSnapshot(gpio);
    const setPressed = React.useCallback(down => gpio.setPressed(down), [gpio]);
    if (!pins) return null;
    return (
        <div role="group" aria-label={pinsT(locale, 'group')} style={{display: 'flex', flexWrap: 'wrap',
            alignItems: 'center', gap: '6px 12px', padding: '6px 8px', background: '#161d29'}}>
            <MachineMomentaryButton disabled={!pins.canPress} aria-pressed={pins.pressed}
                title={pinsT(locale, 'hold')} setPressed={setPressed}>{pinsT(locale, 'button')}</MachineMomentaryButton>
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
    const pins = usePinSnapshot(gpio);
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
    const [serialError, setSerialError] = React.useState(null);
    const composing = React.useRef(false);
    const followingOutput = React.useRef(true);
    const activeSession = React.useRef(null);
    const clearInput = () => {
        setLine('');
        setSerialError(null);
        composing.current = false;
    };
    const [graphicsSession, setGraphicsSession] = React.useState(null);
    const graphicsOpen = graphicsSession === session;
    const graphicsLabel = graphicsT(locale, graphicsOpen ? 'close' : 'open');
    const output = React.useRef(null);
    const {runExport, cancelExport, exportBusy, exportError, fileInput, pickerKey, openFilePicker, takeFile} =
        useMachineExport(session);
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
        activeSession.current = session;
        clearInput();
        followingOutput.current = true;
        setGraphicsSession(null);
        return () => { activeSession.current = null; };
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
                onReset={session.reset && (() => {
                    if (activeSession.current !== session || !cancelExport()) return;
                    clearInput();
                    void runExport(() => session.reset());
                })}
                importFileLabel={session.importFileLabel}
                onImportFile={session.importFile && openFilePicker}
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
                <input hidden key={pickerKey} ref={fileInput} type="file" accept=".bas,.txt,text/plain"
                    aria-label={session.importFileLabel} onChange={event => {
                        const file = takeFile(event.currentTarget);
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
                    {session.send && serialError && <div role="status" style={{padding: '4px 8px', color: '#f5bc63'}}>
                        {serialT(locale, serialError)}
                    </div>}
                    {session.send && (
                        <form onSubmit={event => {
                            event.preventDefault();
                            if (activeSession.current !== session || composing.current || event.nativeEvent?.isComposing) return;
                            try {
                                if (session.send(line)) {
                                    clearInput();
                                    return;
                                }
                            } catch { /* The disconnected guest can refuse by throwing. */ }
                            setSerialError('inputBlocked');
                        }} style={{display: 'flex', gap: 4, padding: '4px 8px', background: '#111827', flexShrink: 0}}>
                            <input type="text" data-testid="bw-serial-input" aria-label={session.inputLabel || serialT(locale, 'input')}
                                value={line} autoComplete="off" spellCheck={false}
                                onChange={event => { setLine(event.target.value); setSerialError(null); }}
                                onCompositionStart={() => { composing.current = true; }}
                                onCompositionEnd={() => { composing.current = false; }}
                                onKeyDown={event => {
                                    if (activeSession.current !== session || composing.current ||
                                        event.nativeEvent?.isComposing || event.keyCode === 229) return;
                                    if (event.key !== 'Escape' || !session.interrupt) return;
                                    try {
                                        if (!session.interrupt()) return;
                                        if (serialError === 'interruptFailed') setSerialError(null);
                                    } catch {
                                        setSerialError('interruptFailed');
                                    }
                                    event.preventDefault();
                                    event.stopPropagation();
                                }}
                                style={{flex: 1, minWidth: 0, font: '12px ui-monospace, Menlo, monospace', background: '#0b1016',
                                    color: '#e5e7eb', border: '1px solid #374151', borderRadius: 4, padding: '2px 6px'}} />
                            <button type="submit" data-testid="bw-serial-send" style={{background: '#1f2937', color: '#e5e7eb',
                                border: '1px solid #374151', borderRadius: 4, font: '600 11px system-ui, sans-serif'}}
                                aria-label={serialT(locale, 'send')} title={serialT(locale, 'send')}>↵</button>
                        </form>
                    )}
                </React.Fragment>
            )}
        </section>
    );
}
