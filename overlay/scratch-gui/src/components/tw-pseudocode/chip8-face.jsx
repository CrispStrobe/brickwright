import React from 'react';
import {chip8Height, chip8Width, startChip8Clock} from '../../lib/bw-machines/chip8.js';

const keypad = [1, 2, 3, 12, 4, 5, 6, 13, 7, 8, 9, 14, 10, 0, 11, 15];
const keyboard = new Map([...Array.from('1234qwerasdfzxcv', (key, index) => [key, keypad[index]]), ['arrowright', 9]]);
const activateKey = event => event.key === 'Enter' || event.key === ' ';

export default function Chip8Face ({session, locale}) {
    const canvas = React.useRef(null);
    const face = React.useRef(null);
    const heldKeys = React.useRef(new Set());
    const [trap, setTrap] = React.useState(null);
    const failure = trap?.session === session ? trap.message : null;
    const german = /^de/i.test(locale || '');
    const releaseKeys = React.useCallback(() => {
        heldKeys.current.clear();
        session.releaseKeys();
    }, [session]);
    React.useEffect(() => {
        const context = canvas.current?.getContext('2d');
        const host = face.current?.ownerDocument?.defaultView || globalThis.window;
        let stop = releaseKeys;
        if (!failure && context) {
            const frame = context.createImageData(chip8Width, chip8Height);
            stop = startChip8Clock(session, pixels => {
                for (let index = 0; index < pixels.length; index++) {
                    const offset = index * 4;
                    const lit = pixels[index] !== 0;
                    frame.data[offset] = lit ? 219 : 12;
                    frame.data[offset + 1] = lit ? 247 : 31;
                    frame.data[offset + 2] = lit ? 224 : 25;
                    frame.data[offset + 3] = 255;
                }
                context.putImageData(frame, 0, 0);
            }, error => setTrap({session, message: error.message}));
        }
        host?.addEventListener('blur', releaseKeys);
        return () => {
            host?.removeEventListener('blur', releaseKeys);
            heldKeys.current.clear();
            stop();
        };
    }, [session, failure, releaseKeys]);
    const key = (event, pressed) => {
        const name = event.key.toLowerCase();
        const code = event.nativeEvent?.code || event.code;
        const source = `key-${code && code !== 'Unidentified' ? code : name}`;
        if (!pressed) {
            if (!heldKeys.current.delete(source)) return;
            event.preventDefault();
            session.release(source);
            return;
        }
        if (failure || !keyboard.has(name) || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
        event.preventDefault();
        if (event.repeat || heldKeys.current.has(source)) return;
        heldKeys.current.add(source);
        session.press(source, keyboard.get(name));
    };
    const reset = () => {
        heldKeys.current.clear();
        session.reset();
        setTrap(null);
    };
    return <div ref={face} data-testid="bw-chip8-face" tabIndex={0} aria-label="CHIP-8"
        onKeyDown={event => key(event, true)} onKeyUp={event => key(event, false)}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) releaseKeys(); }}
        style={{flex: '1 1 0', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 6, padding: 8}}>
        <div style={{flex: '1 1 0', minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: '#0c1f19', borderRadius: 4}}>
            <canvas ref={canvas} width={chip8Width} height={chip8Height}
                onPointerDown={() => face.current?.focus()}
                aria-label={german ? 'CHIP-8-Bildschirm' : 'CHIP-8 screen'}
                style={{width: '100%', height: '100%', objectFit: 'contain', imageRendering: 'pixelated'}} />
        </div>
        {failure && <div role="alert">{failure}</div>}
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8}}>
            <div aria-label={german ? 'CHIP-8-Tastenfeld' : 'CHIP-8 keypad'}
                style={{display: 'grid', gridTemplateColumns: 'repeat(4, minmax(28px, 1fr))', gap: 3}}>
                {keypad.map(value => {
                    const pointerSource = event => `pad-${value}-pointer-${event.pointerId}`;
                    const keySource = name => `pad-${value}-key-${name}`;
                    const releasePointer = event => session.release(pointerSource(event));
                    return <button key={value} type="button" style={{touchAction: 'none'}} disabled={Boolean(failure)}
                        onPointerDown={event => {
                            if (failure || event.button !== 0) return;
                            try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* not an active pointer */ }
                            session.press(pointerSource(event), value);
                        }}
                        onPointerUp={releasePointer} onPointerCancel={releasePointer} onLostPointerCapture={releasePointer}
                        onKeyDown={event => {
                            if (!activateKey(event) || failure) return;
                            event.preventDefault();
                            if (!event.repeat) session.press(keySource(event.key), value);
                        }}
                        onKeyUp={event => {
                            if (!activateKey(event)) return;
                            event.preventDefault();
                            session.release(keySource(event.key));
                        }}
                        onBlur={() => {
                            session.release(keySource('Enter'));
                            session.release(keySource(' '));
                        }}>{value.toString(16).toUpperCase()}</button>;
                })}
            </div>
            <button type="button" onClick={reset}>{german ? 'Zurücksetzen' : 'Reset'}</button>
        </div>
    </div>;
}
