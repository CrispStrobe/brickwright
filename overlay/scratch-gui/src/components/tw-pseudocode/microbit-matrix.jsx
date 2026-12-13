// SPDX-License-Identifier: BSD-3-Clause
import React from 'react';

function MatrixButton ({label, name, setButton, title}) {
    const button = React.useRef(null);
    const held = React.useRef(new Set());
    const setHeld = (source, pressed) => {
        const before = held.current.size > 0;
        if (pressed) held.current.add(source);
        else held.current.delete(source);
        const after = held.current.size > 0;
        if (before !== after) setButton(name, after);
    };
    React.useEffect(() => {
        const host = button.current?.ownerDocument?.defaultView || globalThis.window;
        const release = () => {
            if (!held.current.size) return;
            held.current.clear();
            setButton(name, false);
        };
        host?.addEventListener('blur', release);
        return () => {
            host?.removeEventListener('blur', release);
            release();
        };
    }, [name, setButton]);
    const keySource = key => `key-${key}`;
    const pointerSource = event => `pointer-${event.pointerId}`;
    const releasePointer = event => setHeld(pointerSource(event), false);
    const keyboard = (event, pressed) => {
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        if (!pressed || !event.repeat) setHeld(keySource(event.key), pressed);
    };
    return <button ref={button} type="button" aria-label={title} title={title}
        onPointerDown={event => {
            if (event.button !== 0) return;
            try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* not an active pointer */ }
            setHeld(pointerSource(event), true);
        }}
        onPointerUp={releasePointer} onPointerCancel={releasePointer} onLostPointerCapture={releasePointer}
        onKeyDown={event => keyboard(event, true)}
        onKeyUp={event => keyboard(event, false)}
        onBlur={() => {
            setHeld(keySource(' '), false);
            setHeld(keySource('Enter'), false);
        }}>{label}</button>;
}

// Read the hardware frame the engine publishes. The simulator owns the
// multiplexing and brightness, and the terminal only presents its pixels.
export default function MicrobitMatrix ({readFrame, setButton, locale}) {
    const canvas = React.useRef(null);
    React.useEffect(() => {
        const context = canvas.current.getContext('2d');
        if (!context) return undefined;
        let last;
        let request;
        const paint = () => {
            // A new producer may not have a frame yet. Clear the same canvas
            // before it can keep showing LEDs from the previous firmware run.
            const frame = readFrame() ?? null;
            if (frame !== last) {
                last = frame;
                if (frame?.width === 5 && frame.height === 5 && frame.rgba?.length === 100) {
                    const image = new ImageData(frame.rgba, 5, 5);
                    context.putImageData(image, 0, 0);
                } else {
                    context.clearRect(0, 0, 5, 5);
                }
            }
            request = requestAnimationFrame(paint);
        };
        paint();
        return () => cancelAnimationFrame(request);
    }, [readFrame]);
    const german = /^de/i.test(locale || '');
    const button = label => setButton && <MatrixButton label={label} name={`button_${label.toLowerCase()}`}
        setButton={setButton} title={german ? `micro:bit Taste ${label}` : `micro:bit button ${label}`} />;
    return <div style={{display: 'flex', justifyContent: 'center', alignItems: 'center',
        flexShrink: 0, gap: 12, margin: '6px 0'}}>
        {button('A')}
        <canvas ref={canvas} width={5} height={5} role="img"
            aria-label={german ? 'micro:bit LED-Matrix' : 'micro:bit LED matrix'}
            data-testid="bw-microbit-basic-matrix"
            style={{width: 80, height: 80, imageRendering: 'pixelated', background: '#000'}} />
        {button('B')}
    </div>;
}
