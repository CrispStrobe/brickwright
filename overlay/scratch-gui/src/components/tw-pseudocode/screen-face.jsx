// SPDX-License-Identifier: BSD-3-Clause
// The Controller screen face: one compact widget for every program or machine
// screen (in-app CrispBASIC, the CrispBASIC (Controller) profiles, the CPC 6128
// and the C64). The screen dominates; the chrome is the CHIP-8/KIM-1 dark
// header plus, where a machine needs them, one row of keys the browser
// keyboard cannot type. Frames are painted from a channel on animation frames,
// outside React state.
import React from 'react';
import MachineMomentaryButton from './machine-momentary-button.jsx';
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

// A disconnected guest can refuse input or throw while being torn down.
export function tryScreenInput (send, ...args) {
    try {
        return send(...args) !== false;
    } catch {
        return false;
    }
}

function JoystickButton ({state, direction, label, title}) {
    const setPressed = React.useCallback(pressed => {
        const source = `pad-${direction}`;
        if (pressed) state.press(source, direction);
        else state.release(source);
    }, [state, direction]);
    return <MachineMomentaryButton setPressed={setPressed} preventPointerFocus
        style={{...key, padding: '2px 6px'}} data-testid={`bw-joystick-${direction}`}
        aria-label={title} title={title}>{label}</MachineMomentaryButton>;
}

/** An on-screen stick: four directions and fire, held while pressed. */
export function JoystickPad ({state, german}) {
    const pad = (direction, label, title) =>
        <JoystickButton state={state} direction={direction} label={label} title={title} />;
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
    const [inputFailed, setInputFailed] = React.useState(false);
    const play = mode === 'play';
    const hasKeyboard = Boolean(onKey);
    const [enabledJoystick, setEnabledJoystick] = React.useState(null);
    const joyOn = Boolean(joystick && enabledJoystick === joystick);
    const [joyPort, setJoyPort] = React.useState(joystick?.ports?.[0] ?? null);
    const joy = React.useMemo(() => (joystick ? joystickState((port, mask) =>
        tryScreenInput(() => joystick.set(port, mask))) : null), [joystick]);
    const inputRoute = inputOwner ?? onKey;
    const scope = React.useMemo(() => ({}), [frames, inputRoute, play, hasKeyboard, joy]);
    const activeScope = React.useRef(null);
    const canFocus = play && (hasKeyboard || Boolean(joy));
    React.useEffect(() => {
        setEnabledJoystick(previous => previous === joystick ? previous : null);
        if (!joy) return;
        const first = joystick.ports?.[0] ?? 1;
        setJoyPort(first);
        joy.setPort(first);
    }, [joy, joystick]);
    React.useEffect(() => {
        if (canFocus && autoFocus) face.current?.focus({preventScroll: true});
    }, [canFocus, autoFocus, frames, inputRoute]);
    const releaseAll = React.useCallback(() => {
        const inputs = new Set(down.current.values());
        down.current.clear();
        for (const input of inputs) input.release();
        joy?.releaseAll();
    }, [joy]);
    React.useLayoutEffect(() => {
        const document = face.current?.ownerDocument;
        const host = document?.defaultView || globalThis.window;
        const releaseIfHidden = () => { if (document?.hidden) releaseAll(); };
        activeScope.current = scope;
        setInputFailed(false);
        if (canFocus) {
            host?.addEventListener('blur', releaseAll);
            host?.addEventListener('pagehide', releaseAll);
            document?.addEventListener?.('visibilitychange', releaseIfHidden);
        }
        return () => {
            activeScope.current = null;
            host?.removeEventListener('blur', releaseAll);
            host?.removeEventListener('pagehide', releaseAll);
            document?.removeEventListener?.('visibilitychange', releaseIfHidden);
            releaseAll();
        };
    }, [scope, canFocus, releaseAll]);
    React.useLayoutEffect(() => { setHelpOpen(false); }, [scope, title, help]);

    const keyEvent = (event, pressed) => {
        if (activeScope.current !== scope) return;
        // The text can change between down and up, for example when Shift
        // is released first. Keep the key and input route from the press.
        const code = event.nativeEvent?.code || event.code;
        const name = event.key;
        const identity = code && code !== 'Unidentified' ? code : name;
        const held = down.current.get(identity);
        if (!pressed) {
            if (!held) return;
            if (event.target === face.current) event.preventDefault();
            down.current.delete(identity);
            if (![...down.current.values()].includes(held)) held.release();
            return;
        }
        const direction = joy && joyOn && Object.hasOwn(JOY_KEYS, name) ? JOY_KEYS[name] : null;
        if (!play || (!onKey && !direction && !held) || event.target !== face.current ||
            face.current?.ownerDocument?.hidden || event.defaultPrevented || event.isComposing ||
            event.nativeEvent?.isComposing || event.keyCode === 229 ||
            !name || ['Tab', 'Dead', 'Unidentified', 'Process'].includes(name) ||
            event.metaKey || event.ctrlKey || event.altKey) return;
        event.preventDefault();
        if (held) {
            if (event.repeat && held.repeat) setInputFailed(!held.repeat());
            return;
        }
        if (event.repeat) return;
        if (direction) {
            const source = `key-${identity}`;
            down.current.set(identity, {release: () => joy.release(source)});
            joy.press(source, direction);
            return;
        }
        const guestKey = keys?.find(item => item.aliases?.includes(name))?.key || name;
        const existing = [...down.current.values()].find(input => input.guestKey === guestKey);
        if (existing) {
            down.current.set(identity, existing);
            return;
        }
        const press = () => tryScreenInput(onKey, name, true);
        down.current.set(identity, {guestKey, repeat: press, release: () => tryScreenInput(onKey, name, false)});
        setInputFailed(!press());
    };
    const tap = item => {
        if (activeScope.current !== scope || !onKey) return;
        // A matching physical key, including an alias, retains its hold.
        const held = new Set([...down.current.values()].map(input => input.guestKey));
        const tapped = [...new Set(item.chord || [item.key])].filter(name => name && !held.has(name));
        let sent = true;
        for (const name of tapped) if (!tryScreenInput(onKey, name, true)) sent = false;
        for (const name of tapped.reverse()) if (!tryScreenInput(onKey, name, false)) sent = false;
        if (tapped.length) setInputFailed(!sent);
        face.current?.focus({preventScroll: true});
    };
    const showRow = play && (keys?.length || joy);
    const headerButton = {background: 'transparent', color: '#cbd5e1', border: 0, padding: '0 4px',
        cursor: 'pointer', font: 'inherit'};
    return <div ref={face} data-testid={testId} tabIndex={canFocus ? 0 : undefined} aria-label={title}
        onKeyDown={event => keyEvent(event, true)} onKeyUp={event => keyEvent(event, false)}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) releaseAll(); }}
        style={{flex: '1 1 0', minHeight: 0, display: 'flex', flexDirection: 'column', background: '#0b1016',
            outline: 'none', pointerEvents: play ? undefined : 'none'}}>
        <header style={{position: 'relative', display: 'flex', alignItems: 'center', gap: 6, padding: '3px 8px',
            background: '#111827', color: '#cbd5e1', fontSize: 12, flexShrink: 0}}>
            <span style={{flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}>
                {title}
            </span>
            {play && help && <button type="button" style={headerButton} aria-expanded={helpOpen}
                aria-label={german ? 'Hilfe' : 'Help'} title={help} onClick={() => setHelpOpen(!helpOpen)}>ⓘ</button>}
            {play && onToggleFullScreen && <button type="button" style={headerButton} data-testid="bw-machine-fullscreen"
                aria-label={isFullScreen ? (german ? 'Vollbild verlassen' : 'Exit full screen') : (german ? 'Vollbild' : 'Full screen')}
                title={isFullScreen ? (german ? 'Vollbild verlassen' : 'Exit full screen') : (german ? 'Vollbild' : 'Full screen')}
                onClick={() => { releaseAll(); onToggleFullScreen(); }}>{isFullScreen ? '⤡' : '⤢'}</button>}
            {play && help && helpOpen && <div role="note" style={{position: 'absolute', top: '100%', right: 6, zIndex: 5,
                maxWidth: 'min(30rem, 95%)', padding: 8, borderRadius: 4, background: '#1e293b'}}>{help}</div>}
        </header>
        <div data-testid="bw-screen-face-screen" onPointerDown={event => {
            const selector = 'button,input,textarea,select,iframe,a[href],[contenteditable]:not([contenteditable="false"])';
            if (canFocus && !event?.target?.closest?.(selector)) face.current?.focus({preventScroll: true});
        }}
            style={{flex: '1 1 0', minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                containerType: 'size', overflow: 'hidden', background: '#000'}}>
            {frames ? <FrameCanvas frames={frames} label={title} /> : children}
        </div>
        {inputFailed && play && <small role="status" style={{padding: '3px 8px', color: '#fca5a5'}}>
            {german ? 'Die Tasteneingabe wurde nicht angenommen.' : 'The program did not accept the key input.'}
        </small>}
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
                        setEnabledJoystick(joyOn ? null : joystick);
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
