// SPDX-License-Identifier: BSD-3-Clause
// The Controller screen face: one compact widget for every program or machine
// screen (in-app CrispBASIC, the CrispBASIC (Controller) profiles, the CPC 6128
// and the C64). The screen dominates; the chrome is the CHIP-8/KIM-1 dark
// header plus, where a machine needs them, one row of keys the browser
// keyboard cannot type. Frames are painted from a channel on animation frames,
// outside React state.
import React from 'react';
import {coalesceFrames} from '../../lib/screen-session.js';
import {createRgbaFramePainter} from '../../lib/rgba-frame.js';

const key = {background: '#1f2937', color: '#e5e7eb', border: '1px solid #374151', borderRadius: 4,
    padding: '2px 8px', font: '600 11px system-ui, sans-serif', cursor: 'pointer', touchAction: 'none'};

/** Paints RGBA frames from `frames` (a channel) into a canvas sized to them. */
export function FrameCanvas ({frames, label, onPointerDown}) {
    const canvas = React.useRef(null);
    const [aspect, setAspect] = React.useState(null);
    React.useLayoutEffect(() => {
        const node = canvas.current;
        if (!node) return undefined;
        const drawing = createRgbaFramePainter(node);
        drawing.clear();
        setAspect(null);
        if (!frames) return undefined;
        let active = true;
        let shownAspect = null;
        const painter = coalesceFrames(({frame}) => {
            if (!active) return;
            const painted = drawing.paint(frame?.width, frame?.height, frame?.pixels);
            const next = painted ? (Number.isFinite(frame.aspect) && frame.aspect > 0 ?
                frame.aspect : frame.width / frame.height) : null;
            if (next !== shownAspect) {
                shownAspect = next;
                setAspect(next);
            }
        });
        // Keep explicit null frames distinct from the coalescer's empty queue.
        const unsubscribe = frames.subscribe(frame => { if (active) painter.push({frame}); });
        return () => {
            active = false;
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

// Joystick bits (bw_joystick / chips' *_JOYSTICK_*) and the browser keys that
// drive them while the joystick is switched on.
const JOY_BITS = {up: 1, down: 2, left: 4, right: 8, fire: 16};
const JOY_KEYS = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', ' ': 'fire'};

/** The joystick state of a face: one mask per port, set from pad and keys. */
export function joystickState (set) {
    const held = new Map();     // source (key or pad button) -> direction
    let port = null;
    const mask = () => [...held.values()].reduce((m, dir) => m | JOY_BITS[dir], 0);
    return {
        press (source, dir) { held.set(source, dir); if (port !== null) set(port, mask()); },
        release (source) { if (held.delete(source) && port !== null) set(port, mask()); },
        releaseAll () { held.clear(); if (port !== null) set(port, 0); },
        setPort (next) {
            if (port !== null && port !== next) set(port, 0);
            port = next;
            set(port, mask());
        },
        get mask () { return mask(); }
    };
}

// "Joystick" is the same word in English and German.
const JOYSTICK_LABEL = 'Joystick';

/** An on-screen stick: four directions and fire, held while pressed. */
export function JoystickPad ({state, german}) {
    const pad = (dir, label, title) => {
        const pointerSource = event => `pad-${dir}-pointer-${event.pointerId}`;
        const keySource = name => `pad-${dir}-key-${name}`;
        const releasePointer = event => state.release(pointerSource(event));
        const keyboard = (event, pressed) => {
            if (event.key !== ' ' && event.key !== 'Enter') return;
            event.preventDefault();
            if (pressed) {
                if (!event.repeat) state.press(keySource(event.key), dir);
            } else state.release(keySource(event.key));
        };
        return <button key={dir} type="button" style={{...key, padding: '2px 6px'}}
            data-testid={`bw-joystick-${dir}`} aria-label={title} title={title}
            onPointerDown={event => {
                if (event.button !== 0) return;
                event.preventDefault();
                try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* not an active pointer */ }
                state.press(pointerSource(event), dir);
            }}
            onPointerUp={releasePointer} onPointerCancel={releasePointer} onLostPointerCapture={releasePointer}
            onKeyDown={event => keyboard(event, true)} onKeyUp={event => keyboard(event, false)}
            onBlur={() => {
                state.release(keySource(' '));
                state.release(keySource('Enter'));
            }}>{label}</button>;
    };
    return <span role="group" aria-label={JOYSTICK_LABEL} style={{display: 'inline-flex', gap: 3}}>
        {pad('left', '◀', german ? 'Links' : 'Left')}
        {pad('up', '▲', german ? 'Hoch' : 'Up')}
        {pad('down', '▼', german ? 'Runter' : 'Down')}
        {pad('right', '▶', german ? 'Rechts' : 'Right')}
        {pad('fire', german ? 'Feuer' : 'Fire', german ? 'Feuer' : 'Fire')}
    </span>;
}

/**
 * @param {object} props
 * @param {string} props.title
 * @param {'play'|'edit'} props.mode
 * @param {{subscribe: Function}} [props.frames] RGBA frame channel
 * @param {(key: string, down: boolean) => void} [props.onKey] typing into the screen
 * @param {object} [props.inputOwner] stable identity when the keyboard can rebind without changing frames
 * @param {{label: string, key?: string, aliases?: string[], chord?: string[]}[]} [props.keys] machine keys row
 *   (a chord presses its keys in order and releases them in reverse: RUN/STOP + RESTORE)
 * @param {{ports: number[], set: (port: number, mask: number) => void}} [props.joystick]
 *   a joystick: an on-screen pad, and while it is switched on the arrow keys and Space
 * @param {React.ReactNode} [props.children] screen content other than frames
 * @param {React.ReactNode} [props.footer]
 */
export default function ScreenFace ({title, help, locale, mode = 'play', frames, onKey, inputOwner, keys, joystick,
    isFullScreen, onToggleFullScreen, children, footer, autoFocus = true, testId = 'bw-screen-face'}) {
    const face = React.useRef(null);
    const down = React.useRef(new Map());
    const german = /^de/i.test(locale || '');
    const [helpOpen, setHelpOpen] = React.useState(false);
    const play = mode === 'play';
    const hasKeyboard = Boolean(onKey);
    const [joyOn, setJoyOn] = React.useState(false);
    const [joyPort, setJoyPort] = React.useState(joystick?.ports?.[0] ?? null);
    const joy = React.useMemo(() => (joystick ? joystickState((port, mask) => joystick.set(port, mask)) : null),
        [joystick]);
    React.useEffect(() => {
        if (!joy) return;
        const first = joystick.ports?.[0] ?? 1;
        setJoyPort(first);
        joy.setPort(first);
    }, [joy]);
    React.useEffect(() => {
        if (play && autoFocus && onKey) face.current?.focus({preventScroll: true});
    }, [play, autoFocus, frames]);
    const releaseAll = React.useCallback(() => {
        const held = down.current;
        down.current = new Map();
        for (const key of held.values()) key.release();
        joy?.releaseAll();
    }, [joy]);
    React.useEffect(() => {
        // Dropping host-window focus can leave the face as the active element.
        const host = face.current?.ownerDocument?.defaultView || globalThis.window;
        if (play && (hasKeyboard || joy)) host?.addEventListener('blur', releaseAll);
        return () => {
            host?.removeEventListener('blur', releaseAll);
            releaseAll();
        };
    }, [frames, inputOwner, hasKeyboard, play, joy, releaseAll]);
    const keyEvent = (event, pressed) => {
        // The text can change between down and up, for example when Shift
        // is released first. Keep the key and input route from the press.
        const code = event.nativeEvent?.code || event.code;
        const identity = code && code !== 'Unidentified' ? code : event.key;
        const held = down.current.get(identity);
        if (!pressed) {
            if (!held) return;
            event.preventDefault();
            down.current.delete(identity);
            held.release();
            return;
        }
        if (!play || !onKey || event.target !== face.current || event.key === 'Tab' ||
            event.metaKey || event.ctrlKey || event.altKey) return;
        event.preventDefault();
        if (held) {
            held.repeat?.();
            return;
        }
        if (event.repeat) return;
        const name = event.key;
        if (joy && joyOn && JOY_KEYS[name]) {
            const source = `key-${identity}`;
            down.current.set(identity, {release: () => joy.release(source)});
            joy.press(source, JOY_KEYS[name]);
        } else {
            const press = () => onKey(name, true);
            const guestKey = keys?.find(item => item.aliases?.includes(name))?.key || name;
            down.current.set(identity, {guestKey, repeat: press, release: () => onKey(name, false)});
            press();
        }
    };
    const tap = item => {
        // A virtual chord only releases keys it pressed. A matching physical
        // key (including an alias such as Page Up) still owns its own hold.
        const held = new Set([...down.current.values()].map(input => input.guestKey));
        const tapped = (item.chord || [item.key]).filter(name => !held.has(name));
        for (const name of tapped) onKey?.(name, true);
        for (const name of tapped.reverse()) onKey?.(name, false);
        face.current?.focus({preventScroll: true});
    };
    const showRow = play && (keys?.length || joy);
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
        {showRow ? <div style={{display: 'flex', alignItems: 'center', gap: 6,
            padding: '4px 8px', background: '#111827', flexShrink: 0, flexWrap: 'wrap'}}>
            {(keys || []).map(item => <button key={item.label} type="button" style={key}
                title={german ? item.titleDe || item.title : item.title}
                onPointerDown={event => event.preventDefault()} onClick={() => tap(item)}>{item.label}</button>)}
            {joy && <span style={{display: 'inline-flex', alignItems: 'center', gap: 6, marginLeft: 'auto'}}>
                <button type="button" data-testid="bw-joystick-toggle" aria-pressed={joyOn}
                    style={{...key, ...(joyOn ? {background: '#2563eb', borderColor: '#3b82f6'} : {})}}
                    title={german ? 'Joystick: Pfeiltasten und Leertaste steuern den Joystick statt zu tippen' :
                        'Joystick: the arrow keys and Space drive the joystick instead of typing'}
                    onPointerDown={event => event.preventDefault()}
                    onClick={() => {
                        if (joyOn) joy.releaseAll();
                        setJoyOn(!joyOn);
                        face.current?.focus({preventScroll: true});
                    }}>Joystick</button>
                {joyOn && joystick.ports?.length > 1 && <button type="button" data-testid="bw-joystick-port" style={key}
                    title={german ? 'Joystick-Port wechseln' : 'Switch the joystick port'}
                    onPointerDown={event => event.preventDefault()}
                    onClick={() => {
                        const ports = joystick.ports;
                        const next = ports[(ports.indexOf(joyPort) + 1) % ports.length];
                        joy.setPort(next);
                        setJoyPort(next);
                    }}>{`Port ${joyPort}`}</button>}
                {joyOn && <JoystickPad state={joy} german={german} />}
            </span>}
        </div> : null}
    </div>;
}
