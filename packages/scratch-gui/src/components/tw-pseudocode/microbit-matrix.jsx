// SPDX-License-Identifier: BSD-3-Clause
import React from 'react';

// Read the hardware frame the engine publishes. The simulator owns the
// multiplexing and brightness, and the terminal only presents its pixels.
export default function MicrobitMatrix ({readFrame, locale}) {
    const canvas = React.useRef(null);
    React.useEffect(() => {
        const context = canvas.current.getContext('2d');
        if (!context) return undefined;
        let last = null;
        let request;
        const paint = () => {
            const frame = readFrame();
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
    return <canvas ref={canvas} width={5} height={5} role="img"
        aria-label={german ? 'micro:bit LED-Matrix' : 'micro:bit LED matrix'}
        data-testid="bw-microbit-basic-matrix"
        style={{width: 80, height: 80, imageRendering: 'pixelated', background: '#000',
            alignSelf: 'center', flexShrink: 0, margin: '6px 0'}} />;
}
