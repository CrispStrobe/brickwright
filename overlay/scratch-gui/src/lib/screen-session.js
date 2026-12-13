// SPDX-License-Identifier: BSD-3-Clause
// The data side of the Controller screen face: one widget design for every
// program or machine screen (in-app CrispBASIC, the CrispBASIC (Controller)
// profiles, the CPC 6128 and the C64). Producers publish into a channel or a
// store; only the face subscribes, so a frame or an output chunk repaints the
// face's canvas and never re-renders the GUI or the code editor.

/** Latest-value channel for RGBA frames. Publishing is O(1); the face draws
 * the newest frame on its next animation frame and drops the ones between. */
export function createFrameChannel () {
    const listeners = new Set();
    let latest = null;
    return {
        publish (frame) {
            latest = frame;
            for (const listener of listeners) listener(frame);
        },
        subscribe (listener) {
            listeners.add(listener);
            if (latest) listener(latest);
            return () => listeners.delete(listener);
        },
        get latest () { return latest; },
        get listeners () { return listeners.size; }
    };
}

/** A small external store for a code display ({output, inputMethod, …}).
 * Updates notify subscribers synchronously; subscribers coalesce. */
export function createDisplayStore (initial = {}) {
    let value = {...initial};
    const listeners = new Set();
    return {
        get: () => value,
        set (patch) {
            value = {...value, ...patch};
            for (const listener of listeners) listener(value);
        },
        subscribe (listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        }
    };
}

/** Run `paint` at most once per animation frame with the latest value. */
export function coalesceFrames (paint, raf = globalThis.requestAnimationFrame?.bind(globalThis),
    caf = globalThis.cancelAnimationFrame?.bind(globalThis)) {
    let pending = null;
    let handle = null;
    const flush = () => {
        handle = null;
        const value = pending;
        pending = null;
        if (value) paint(value);
    };
    return {
        push (value) {
            pending = value;
            if (handle === null) {
                if (raf) handle = raf(flush);
                else flush();
            }
        },
        cancel () {
            if (handle !== null && caf) caf(handle);
            handle = null;
            pending = null;
        }
    };
}

// BBC BASIC key codes (INKEY$/GET): cursor keys 136-139, COPY 135, DEL 127.
const BBC_KEYS = {
    Enter: '\r', Backspace: '\x7f', Delete: '\x7f', Escape: '\x1b', Tab: '\t',
    ArrowLeft: '\x88', ArrowRight: '\x89', ArrowDown: '\x8a', ArrowUp: '\x8b',
    Home: '\x1e', End: '\x87'
};

/** The byte(s) a browser key sends to a BBC BASIC program, or null. */
export function bbcKeyInput (key) {
    if (Object.prototype.hasOwnProperty.call(BBC_KEYS, key)) return BBC_KEYS[key];
    if (typeof key === 'string' && key.length === 1 && key.charCodeAt(0) >= 0x20 && key.charCodeAt(0) < 0x100) {
        return key;
    }
    return null;
}

// Key tooltips by locale.
const KEY_TITLES = Object.freeze({
    en: Object.freeze({restoreBreak: 'Break out of a program (NMI)'}),
    de: Object.freeze({restoreBreak: 'Programm abbrechen (NMI)'})
});

// Machine keys the browser keyboard cannot type, per screen face.
export const SCREEN_FACE_KEYS = Object.freeze({
    cpc: Object.freeze([{label: 'ESC', key: 'Escape'}]),
    c64: Object.freeze([{label: 'RUN/STOP', key: 'Escape'}, {label: 'RESTORE', key: 'Restore', aliases: ['PageUp']},
        {label: 'RUN/STOP+RESTORE', chord: ['Escape', 'Restore'], title: KEY_TITLES.en.restoreBreak,
            titleDe: KEY_TITLES.de.restoreBreak},
        {label: 'CLR/HOME', key: 'Home'}])
});
