// SPDX-License-Identifier: BSD-3-Clause
import React from 'react';

function MatrixButton ({label, name, setButton, title}) {
    const key = (event, pressed) => {
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        setButton(name, pressed);
    };
    return <button type="button" aria-label={title} title={title}
        onPointerDown={event => {
            if (event.button !== 0 || !event.isPrimary) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            setButton(name, true);
        }}
        onLostPointerCapture={() => setButton(name, false)}
        onKeyDown={event => key(event, true)}
        onKeyUp={event => key(event, false)}
        onBlur={() => setButton(name, false)}>{label}</button>;
}

// Read the hardware frame the engine publishes. The simulator owns the
// multiplexing and brightness, and the terminal only presents its pixels.
export default function MicrobitMatrix ({readFrame, setButton, locale}) {
    const canvas = React.useRef(null);
    React.useEffect(() => {
        if (!setButton) return undefined;
        const release = () => {
            setButton('button_a', false);
            setButton('button_b', false);
        };
        window.addEventListener('blur', release);
        return () => {
            window.removeEventListener('blur', release);
            release();
        };
    }, [setButton]);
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
