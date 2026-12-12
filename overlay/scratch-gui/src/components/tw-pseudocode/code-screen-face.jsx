// SPDX-License-Identifier: BSD-3-Clause
// A Code-tab program screen (in-app CrispBASIC, the CrispBASIC (Controller)
// profiles, compiled Wasm and console programs) inside the shared screen face.
// The display's output lives in a store; only this component re-renders on it.
import React from 'react';
import ScreenFace from './screen-face.jsx';
import {bbcKeyInput} from '../../lib/screen-session.js';

const VduTerminal = React.lazy(() => import(/* webpackChunkName: "bw-vdu-terminal" */ './vdu-terminal.jsx'));

/** Subscribe to a display store, re-rendering at most once per animation frame. */
export function useDisplayStore (store) {
    const [value, setValue] = React.useState(() => store?.get() || {});
    React.useEffect(() => {
        if (!store) return undefined;
        setValue(store.get());
        let frame = null;
        const raf = globalThis.requestAnimationFrame;
        const unsubscribe = store.subscribe(() => {
            if (frame !== null) return;
            if (!raf) {
                setValue(store.get());
                return;
            }
            frame = raf(() => {
                frame = null;
                setValue(store.get());
            });
        });
        return () => {
            unsubscribe();
            if (frame !== null) globalThis.cancelAnimationFrame?.(frame);
        };
    }, [store]);
    return value;
}

function LineInput ({onSend, onEndInput, german}) {
    const [text, setText] = React.useState('');
    const input = React.useRef(null);
    React.useEffect(() => { input.current?.focus({preventScroll: true}); }, []);
    return <form data-testid="bw-screen-face-line" onSubmit={event => {
        event.preventDefault();
        onSend(text);
        setText('');
    }} style={{display: 'flex', gap: 4, padding: '4px 8px', background: '#111827', flexShrink: 0}}>
        <input ref={input} value={text} onChange={event => setText(event.target.value)} autoComplete="off"
            spellCheck={false} aria-label={german ? 'Eingabezeile' : 'Input line'}
            style={{flex: 1, minWidth: 0, font: '12px ui-monospace, Menlo, monospace', background: '#0b1016',
                color: '#e5e7eb', border: '1px solid #374151', borderRadius: 4, padding: '2px 6px'}} />
        <button type="submit" style={{background: '#1f2937', color: '#e5e7eb', border: '1px solid #374151',
            borderRadius: 4, font: '600 11px system-ui, sans-serif'}}>↵</button>
        {onEndInput && <button type="button" onClick={onEndInput} data-testid="bw-screen-face-end-input"
            style={{background: '#1f2937', color: '#cbd5e1', border: '1px solid #374151',
                borderRadius: 4, font: '600 11px system-ui, sans-serif'}}>
            {german ? 'Eingabe beenden' : 'End input'}
        </button>}
    </form>;
}

export default function CodeScreenFace ({display, title, locale, mode, isFullScreen, onToggleFullScreen}) {
    const value = useDisplayStore(display.store);
    const german = /^de/i.test(locale || '');
    const keyboard = value.keyboard;
    const lineInput = keyboard && value.inputMethod === 'line';
    const onKey = keyboard ? (key, down) => {
        // Held keys for INKEY(-n), where the program's interpreter reads them.
        if (down) keyboard.keyDown?.(key);
        else keyboard.keyUp?.(key);
        if (!down) return;
        const bytes = bbcKeyInput(key);
        if (bytes !== null) keyboard.sendKey(bytes);
    } : undefined;
    const help = keyboard ? (german ? 'Klicke auf den Bildschirm und tippe: INKEY$, GET und INPUT lesen diese Tasten.' :
        'Click the screen and type: INKEY$, GET and INPUT read these keys.') : null;
    return <ScreenFace title={value.title || title} locale={locale} mode={mode} help={help}
        onKey={lineInput ? undefined : onKey} inputOwner={keyboard} autoFocus={Boolean(keyboard && !lineInput)}
        isFullScreen={isFullScreen} onToggleFullScreen={onToggleFullScreen}
        footer={lineInput ? <LineInput german={german} onEndInput={keyboard.endInput}
            onSend={line => keyboard.sendLine(line)} /> : null}>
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
