// SPDX-License-Identifier: BSD-3-Clause
// The Controller screen face: one compact widget for every program or machine
// screen (in-app CrispBASIC, the CrispBASIC (Controller) profiles, the CPC 6128
// and the C64). The screen dominates; the chrome is the CHIP-8/KIM-1 dark
// header plus, where a machine needs them, one row of keys the browser
// keyboard cannot type. Frames are painted from a channel on animation frames,
// outside React state.
import React from 'react';
import {coalesceFrames} from '../../lib/screen-session.js';

const key = {background: '#1f2937', color: '#e5e7eb', border: '1px solid #374151', borderRadius: 4,
    padding: '2px 8px', font: '600 11px system-ui, sans-serif', cursor: 'pointer', touchAction: 'none'};

/** Paints RGBA frames from `frames` (a channel) into a canvas sized to them. */
export function FrameCanvas ({frames, label, onPointerDown}) {
    const canvas = React.useRef(null);
    const [aspect, setAspect] = React.useState(null);
    React.useEffect(() => {
        if (!frames) return undefined;
        let image = null;
        let shownAspect = null;
        const painter = coalesceFrames(frame => {
            const node = canvas.current;
            if (!node) return;
            if (node.width !== frame.width || node.height !== frame.height) {
                node.width = frame.width;
                node.height = frame.height;
                image = null;
            }
            const context = node.getContext('2d');
            if (!image) image = context.createImageData(frame.width, frame.height);
            image.data.set(frame.pixels);
            context.putImageData(image, 0, 0);
            const next = frame.aspect || frame.width / frame.height;
            if (next !== shownAspect) {
                shownAspect = next;
                setAspect(next);
            }
        });
        const unsubscribe = frames.subscribe(frame => painter.push(frame));
        return () => {
            unsubscribe();
            painter.cancel();
        };
    }, [frames]);
    const ratio = aspect || 4 / 3;
    return <canvas ref={canvas} data-testid="bw-screen-face-canvas" aria-label={label}
        onPointerDown={onPointerDown}
        style={{display: 'block', width: `min(100cqw, calc(100cqh * ${ratio}))`, aspectRatio: String(ratio),
            height: 'auto', imageRendering: 'pixelated', background: '#000'}} />;
}

/**
 * @param {object} props
 * @param {string} props.title
 * @param {'play'|'edit'} props.mode
 * @param {{subscribe: Function}} [props.frames] RGBA frame channel
 * @param {(key: string, down: boolean) => void} [props.onKey] typing into the screen
 * @param {{label: string, key: string}[]} [props.keys] machine keys row
 * @param {React.ReactNode} [props.children] screen content other than frames
 * @param {React.ReactNode} [props.footer]
 */
export default function ScreenFace ({title, help, locale, mode = 'play', frames, onKey, keys,
    isFullScreen, onToggleFullScreen, children, footer, autoFocus = true, testId = 'bw-screen-face'}) {
    const face = React.useRef(null);
    const down = React.useRef(new Set());
    const german = /^de/i.test(locale || '');
    const [helpOpen, setHelpOpen] = React.useState(false);
    const play = mode === 'play';
    React.useEffect(() => {
        if (play && autoFocus && onKey) face.current?.focus({preventScroll: true});
    }, [play, autoFocus, frames]);
    const releaseAll = () => {
        for (const name of down.current) onKey?.(name, false);
        down.current.clear();
    };
    React.useEffect(() => releaseAll, []);
    const keyEvent = (event, pressed) => {
        if (!play || !onKey || event.target !== face.current) return;
        if (pressed && (event.metaKey || event.ctrlKey || event.altKey)) return;
        event.preventDefault();
        if (pressed) down.current.add(event.key);
        else down.current.delete(event.key);
        onKey(event.key, pressed);
    };
    const tap = name => {
        onKey?.(name, true);
        onKey?.(name, false);
        face.current?.focus({preventScroll: true});
    };
    const headerButton = {background: 'transparent', color: '#cbd5e1', border: 0, padding: '0 4px',
        cursor: 'pointer', font: 'inherit'};
    return <div ref={face} data-testid={testId} tabIndex={onKey ? 0 : undefined} aria-label={title}
        onKeyDown={event => keyEvent(event, true)} onKeyUp={event => keyEvent(event, false)}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) releaseAll(); }}
        style={{flex: '1 1 0', minHeight: 0, display: 'flex', flexDirection: 'column', background: '#0b1016',
            outline: 'none', pointerEvents: play ? undefined : 'none'}}>
        <header style={{position: 'relative', display: 'flex', alignItems: 'center', gap: 6, padding: '3px 8px',
            background: '#111827', color: '#cbd5e1', fontSize: 12, flexShrink: 0}}>
            <span style={{flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}>
                {title}
            </span>
            {help && <button type="button" style={headerButton} aria-expanded={helpOpen}
                aria-label={german ? 'Hilfe' : 'Help'} title={help} onClick={() => setHelpOpen(!helpOpen)}>ⓘ</button>}
            {onToggleFullScreen && <button type="button" style={headerButton} data-testid="bw-machine-fullscreen"
                aria-label={isFullScreen ? (german ? 'Vollbild verlassen' : 'Exit full screen') : (german ? 'Vollbild' : 'Full screen')}
                title={isFullScreen ? (german ? 'Vollbild verlassen' : 'Exit full screen') : (german ? 'Vollbild' : 'Full screen')}
                onClick={onToggleFullScreen}>{isFullScreen ? '⤡' : '⤢'}</button>}
            {helpOpen && <div role="note" style={{position: 'absolute', top: '100%', right: 6, zIndex: 5,
                maxWidth: 'min(30rem, 95%)', padding: 8, borderRadius: 4, background: '#1e293b'}}>{help}</div>}
        </header>
        <div data-testid="bw-screen-face-screen" onPointerDown={() => face.current?.focus({preventScroll: true})}
            style={{flex: '1 1 0', minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                containerType: 'size', overflow: 'hidden', background: '#000'}}>
            {frames ? <FrameCanvas frames={frames} label={title} /> : children}
        </div>
        {footer}
        {play && keys?.length ? <div style={{display: 'flex', alignItems: 'center', gap: 6,
            padding: '4px 8px', background: '#111827', flexShrink: 0, flexWrap: 'wrap'}}>
            {(keys || []).map(item => <button key={item.label} type="button" style={key}
                onPointerDown={event => event.preventDefault()} onClick={() => tap(item.key)}>{item.label}</button>)}
        </div> : null}
    </div>;
}
