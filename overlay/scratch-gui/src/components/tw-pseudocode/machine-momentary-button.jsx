// SPDX-License-Identifier: BSD-3-Clause
import React from 'react';

const activationKeys = [' ', 'Enter'];
const keySource = key => `key-${key}`;
const pointerSource = event => `pointer-${event.pointerId}`;

export default function MachineMomentaryButton ({setPressed, disabled, preventPointerFocus, children, ...props}) {
    const button = React.useRef(null);
    const held = React.useRef(new Set());
    const setHeld = React.useCallback((source, down) => {
        const wasPressed = held.current.size > 0;
        if (down) held.current.add(source);
        else held.current.delete(source);
        const pressed = held.current.size > 0;
        if (wasPressed !== pressed) setPressed(pressed);
    }, [setPressed]);
    const releasePointer = React.useCallback(event => setHeld(pointerSource(event), false), [setHeld]);

    React.useLayoutEffect(() => {
        if (disabled) return undefined;
        const document = button.current?.ownerDocument;
        const host = document?.defaultView || globalThis.window;
        const release = () => {
            if (!held.current.size) return;
            held.current.clear();
            setPressed(false);
        };
        const releaseIfHidden = () => { if (document?.hidden) release(); };
        host?.addEventListener('blur', release);
        host?.addEventListener('pagehide', release);
        // Pointer capture can be unavailable or rejected by the webview.
        host?.addEventListener('pointerup', releasePointer, true);
        host?.addEventListener('pointercancel', releasePointer, true);
        document?.addEventListener?.('visibilitychange', releaseIfHidden);
        return () => {
            host?.removeEventListener('blur', release);
            host?.removeEventListener('pagehide', release);
            host?.removeEventListener('pointerup', releasePointer, true);
            host?.removeEventListener('pointercancel', releasePointer, true);
            document?.removeEventListener?.('visibilitychange', releaseIfHidden);
            release();
        };
    }, [disabled, releasePointer, setPressed]);

    const canPress = event => !disabled && !event.defaultPrevented && !button.current?.ownerDocument?.hidden;
    return (
        <button {...props} ref={button} type="button" disabled={disabled}
            onPointerDown={event => {
                if (event.button !== 0 || !canPress(event)) return;
                if (preventPointerFocus) event.preventDefault();
                try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch { /* inactive pointer */ }
                setHeld(pointerSource(event), true);
            }}
            onPointerUp={releasePointer} onPointerCancel={releasePointer} onLostPointerCapture={releasePointer}
            onKeyDown={event => {
                if (!activationKeys.includes(event.key) || !canPress(event) || event.isComposing ||
                    event.nativeEvent?.isComposing ||
                    event.keyCode === 229 || event.altKey || event.ctrlKey || event.metaKey) return;
                event.preventDefault();
                if (!event.repeat) setHeld(keySource(event.key), true);
            }}
            onKeyUp={event => {
                if (!activationKeys.includes(event.key) || !held.current.has(keySource(event.key))) return;
                event.preventDefault();
                setHeld(keySource(event.key), false);
            }}
            onBlur={() => {
                for (const key of activationKeys) setHeld(keySource(key), false);
            }}>{children}</button>
    );
}
