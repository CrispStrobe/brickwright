// SPDX-License-Identifier: BSD-3-Clause
// A Code-tab program screen (in-app CrispBASIC, the CrispBASIC (Controller)
// profiles, compiled Wasm and console programs) inside the shared screen face.
// The display's output lives in a store; only this component re-renders on it.
import React from 'react';
import ScreenFace, {tryScreenInput} from './screen-face.jsx';
import {bbcKeyInput} from '../../lib/screen-session.js';

const VduTerminal = React.lazy(() => import(/* webpackChunkName: "bw-vdu-terminal" */ './vdu-terminal.jsx'));

const EMPTY_DISPLAY = Object.freeze({});

/** Subscribe to a display store, re-rendering at most once per animation frame. */
export function useDisplayStore (store) {
    const [snapshot, setSnapshot] = React.useState(() => ({store, value: store?.get()}));
    React.useLayoutEffect(() => {
        if (!store) return undefined;
        let active = true;
        let frame = null;
        const raf = globalThis.requestAnimationFrame;
        const read = () => {
            if (active) setSnapshot({store, value: store.get()});
        };
        const unsubscribe = store.subscribe(() => {
            if (!active || frame !== null) return;
            if (raf) {
                frame = raf(() => {
                    frame = null;
                    read();
                });
            } else read();
        });
        read();
        return () => {
            active = false;
            unsubscribe();
            if (frame !== null) globalThis.cancelAnimationFrame?.(frame);
        };
    }, [store]);
    return (snapshot.store === store ? snapshot.value : store?.get()) || EMPTY_DISPLAY;
}

function LineInput ({store, owner, keyboard, german}) {
    const [text, setText] = React.useState('');
    const [failed, setFailed] = React.useState(false);
    const input = React.useRef(null);
    const composing = React.useRef(false);
    React.useLayoutEffect(() => {
        composing.current = false;
        setFailed(false);
        setText('');
        input.current?.focus({preventScroll: true});
    }, [store, owner, keyboard]);
    return <form data-testid="bw-screen-face-line" onSubmit={event => {
        event.preventDefault();
        if (composing.current || event.nativeEvent?.isComposing) return;
        const sent = tryScreenInput(() => keyboard.sendLine(text));
        setFailed(!sent);
        if (sent) setText('');
    }} style={{display: 'flex', flexWrap: 'wrap', gap: 4, padding: '4px 8px', background: '#111827', flexShrink: 0}}>
        <input ref={input} value={text} onChange={event => setText(event.target.value)} autoComplete="off"
            onCompositionStart={() => { composing.current = true; }}
            onCompositionEnd={() => { composing.current = false; }}
            onKeyDown={event => {
                if (event.key === 'Enter' && (composing.current || event.nativeEvent?.isComposing ||
                    event.keyCode === 229)) event.stopPropagation();
            }}
            spellCheck={false} aria-label={german ? 'Eingabezeile' : 'Input line'}
            style={{flex: 1, minWidth: 0, font: '12px ui-monospace, Menlo, monospace', background: '#0b1016',
                color: '#e5e7eb', border: '1px solid #374151', borderRadius: 4, padding: '2px 6px'}} />
        <button type="submit" aria-label={german ? 'Zeile senden' : 'Send line'} style={{background: '#1f2937',
            color: '#e5e7eb', border: '1px solid #374151', borderRadius: 4, font: '600 11px system-ui, sans-serif'}}>↵</button>
        {keyboard.endInput && <button type="button" onClick={() => setFailed(!tryScreenInput(() => keyboard.endInput()))}
            data-testid="bw-screen-face-end-input" style={{background: '#1f2937', color: '#cbd5e1',
                border: '1px solid #374151', borderRadius: 4, font: '600 11px system-ui, sans-serif'}}>
            {german ? 'Eingabe beenden' : 'End input'}
        </button>}
        {failed && <small role="status" style={{flexBasis: '100%', color: '#fca5a5'}}>
            {german ? 'Die Eingabe wurde nicht angenommen.' : 'The program did not accept the input.'}
        </small>}
    </form>;
}

export default function CodeScreenFace ({display, title, locale, mode, isFullScreen, onToggleFullScreen}) {
    const value = useDisplayStore(display.store);
    const german = /^de/i.test(locale || '');
    const keyboard = mode === 'edit' ? null : value.keyboard;
    const lineInput = keyboard && value.inputMethod === 'line';
    const onKey = keyboard ? (key, down) => {
        // Held keys for INKEY(-n), where the program's interpreter reads them.
        if (!down) return keyboard.keyUp?.(key);
        keyboard.keyDown?.(key);
        const bytes = bbcKeyInput(key);
        return bytes === null ? undefined : keyboard.sendKey(bytes);
    } : undefined;
    const help = keyboard ? (german ? 'Klicke auf den Bildschirm und tippe: INKEY$, GET und INPUT lesen diese Tasten.' :
        'Click the screen and type: INKEY$, GET and INPUT read these keys.') : null;
    return <ScreenFace title={value.title || title} locale={locale} mode={mode} help={help}
        onKey={lineInput ? undefined : onKey} inputOwner={keyboard} autoFocus={Boolean(keyboard && !lineInput)}
        isFullScreen={isFullScreen} onToggleFullScreen={onToggleFullScreen}
        footer={lineInput ? <LineInput german={german} store={display.store} owner={display.owner}
            keyboard={keyboard} /> : null}>
        {value.note && !value.url && !value.vdu && !value.canvas && !value.console &&
            <p role="status" data-testid="bw-screen-face-note" style={{margin: 0, padding: 16, maxWidth: '32rem',
                color: '#cbd5e1', font: '13px system-ui, sans-serif', textAlign: 'center'}}>{value.note}</p>}
        {value.url && <iframe key={value.url} title={title || 'SDL'} data-testid="bw-controller-code-display"
            src={value.url} allow="cross-origin-isolated"
            style={{width: '100%', height: '100%', border: 0, display: 'block', background: '#000'}} />}
        {value.vdu && <section data-testid="bw-controller-code-display" aria-label={german ? 'BBC-BASIC-Bildschirm' : 'BBC BASIC screen'}
            style={{width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
                containerType: 'size'}}>
            <React.Suspense fallback={null}>
                <VduTerminal output={value.output} resetKey={display.owner} fit />
            </React.Suspense>
        </section>}
        {value.canvas && <div data-testid="bw-controller-wasm-canvas" style={{maxWidth: '100%', maxHeight: '100%'}}
            ref={host => { if (host && !host.contains(value.canvas)) host.replaceChildren(value.canvas); }} />}
        {value.console && <pre data-testid="bw-controller-wasm-console" aria-label={german ? 'Konsole' : 'Console'}
            style={{margin: 0, width: '100%', height: '100%', overflow: 'auto', padding: 8, whiteSpace: 'pre-wrap',
                background: '#101820', color: '#eaf1f6', boxSizing: 'border-box'}}>{value.output}</pre>}
    </ScreenFace>;
}
