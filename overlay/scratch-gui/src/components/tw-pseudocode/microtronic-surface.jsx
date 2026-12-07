// SPDX-License-Identifier: BSD-3-Clause
import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {MicrotronicPanel} from 'bw-circuit-ui/components/MicrotronicPanel.jsx';
import {watchTrainerExamples} from '../../lib/trainer-example-input.js';

export default function MicrotronicSurface({vm, partId, variant, locale, Editor}) {
    const [, redraw] = useState(0);
    const codeRoot = useRef(null);
    useLayoutEffect(() => variant === 'code' ?
        watchTrainerExamples(codeRoot, 'microtronic', 'mic', partId) : undefined, [partId, variant]);
    useEffect(() => {
        const sync = () => redraw(value => value + 1);
        window.addEventListener('bw-board-ready', sync);
        const timer = variant === 'front' ? setInterval(sync, 100) : null;
        return () => {
            window.removeEventListener('bw-board-ready', sync);
            if (timer !== null) clearInterval(timer);
        };
    }, [vm, partId, variant]);

    const board = vm?.runtime?.circuitBoard;
    const part = vm?.runtime?.circuitModel?.getPart?.(partId);
    if (part?.kind !== 'busch-microtronic' || !board?.getDeviceState?.(partId)) return null;
    const control = detail => window.dispatchEvent(new CustomEvent('bw-microtronic-control', {
        detail: {board, partId, ...detail}
    }));
    return <div ref={codeRoot} style={{display: 'contents'}}>
        {variant === 'code' && <style>{`
            [data-microtronic-view="code"] .microtronic-editor > label,
            [data-microtronic-view="code"] .microtronic-editor-actions { display: none; }
        `}</style>}
        {variant === 'front' && <style>{`
            [data-microtronic-view="front"] { padding: 8px; }
            [data-microtronic-view="front"] header strong { display: none; }
            [data-microtronic-view="front"] header,
            [data-microtronic-view="front"] .microtronic-actions { margin-bottom: 6px; }
            [data-microtronic-view="front"] details { margin-top: 6px; }
        `}</style>}
        <MicrotronicPanel board={board} part={part} lang={locale}
        variant={variant} Editor={Editor} onProgramChange={(id, program) => control({program})}
        onExecutionModeChange={(id, executionMode) => control({executionMode})}
        onRunClock={() => control({run: true})} /></div>;
}
