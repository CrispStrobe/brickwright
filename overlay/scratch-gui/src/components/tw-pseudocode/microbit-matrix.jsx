// SPDX-License-Identifier: BSD-3-Clause
import React from 'react';
import MachineMomentaryButton from './machine-momentary-button.jsx';

function MatrixButton ({label, name, setButton, title}) {
    const setPressed = React.useCallback(down => setButton(name, down), [name, setButton]);
    return <MachineMomentaryButton aria-label={title} title={title} setPressed={setPressed}>{label}</MachineMomentaryButton>;
}

// Read the hardware frame the engine publishes. The simulator owns the
// multiplexing and brightness, and the terminal only presents its pixels.
export default function MicrobitMatrix ({readFrame, setButton, locale}) {
    const canvas = React.useRef(null);
    React.useEffect(() => {
        const context = canvas.current?.getContext('2d');
        if (!context) return undefined;
        let last;
        let request;
        let active = true;
        const paint = () => {
            if (!active) return;
            // A new producer may not have a frame yet. Clear the same canvas
            // before it can keep showing LEDs from the previous firmware run.
            const frame = readFrame() ?? null;
            if (frame !== last) {
                last = frame;
                const rgba = frame?.rgba;
                const byteArray = Array.isArray(rgba) || (ArrayBuffer.isView(rgba) && rgba.BYTES_PER_ELEMENT === 1);
                if (frame?.width === 5 && frame.height === 5 && byteArray && rgba.length === 100) {
                    const pixels = rgba instanceof Uint8ClampedArray ? rgba : new Uint8ClampedArray(rgba);
                    context.putImageData(new ImageData(pixels, 5, 5), 0, 0);
                } else {
                    context.clearRect(0, 0, 5, 5);
                }
            }
            request = requestAnimationFrame(paint);
        };
        paint();
        return () => {
            active = false;
            cancelAnimationFrame(request);
        };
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
