// Browser KeyboardEvent.code -> PS/2 Code Set 2 make/break bytes.
//
// The Z80 terminal bench carries a real PS/2 keyboard interface on its I/O
// map, so the screen face must send Set 2 frames, not PC Set 1 bytes. Key
// names and scan codes come from bw-board's PS/2 model (one source of truth);
// this module only names which browser key is which key.
import {SCAN_CODES, SCAN_CODES_E0} from 'bw-board/ps2.js';

export const PS2_KEY_BY_CODE = Object.freeze({
    Escape: 'escape', Digit1: '1', Digit2: '2', Digit3: '3', Digit4: '4',
    Digit5: '5', Digit6: '6', Digit7: '7', Digit8: '8', Digit9: '9',
    Digit0: '0', Minus: 'minus', Equal: 'equals', Backspace: 'backspace',
    Tab: 'tab', KeyQ: 'q', KeyW: 'w', KeyE: 'e', KeyR: 'r', KeyT: 't',
    KeyY: 'y', KeyU: 'u', KeyI: 'i', KeyO: 'o', KeyP: 'p',
    BracketLeft: 'lbracket', BracketRight: 'rbracket', Enter: 'enter',
    ControlLeft: 'lctrl', KeyA: 'a', KeyS: 's', KeyD: 'd', KeyF: 'f',
    KeyG: 'g', KeyH: 'h', KeyJ: 'j', KeyK: 'k', KeyL: 'l',
    Semicolon: 'semicolon', Quote: 'quote', Backquote: 'backtick',
    ShiftLeft: 'lshift', Backslash: 'backslash', KeyZ: 'z', KeyX: 'x',
    KeyC: 'c', KeyV: 'v', KeyB: 'b', KeyN: 'n', KeyM: 'm',
    Comma: 'comma', Period: 'period', Slash: 'slash', ShiftRight: 'rshift',
    AltLeft: 'lalt', Space: 'space', CapsLock: 'capslock',
    F1: 'f1', F2: 'f2', F3: 'f3', F4: 'f4', F5: 'f5', F6: 'f6',
    F7: 'f7', F8: 'f8', F9: 'f9', F10: 'f10', F11: 'f11', F12: 'f12',
    ControlRight: 'rctrl', AltRight: 'ralt',
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    Insert: 'insert', Delete: 'delete', Home: 'home', End: 'end',
    PageUp: 'pageup', PageDown: 'pagedown'
});

/** Return the Set 2 byte sequence for a browser key press/release, or null. */
export const ps2Set2Bytes = (code, down = true) => {
    const key = typeof code === 'string' ? PS2_KEY_BY_CODE[code] : null;
    if (!key) return null;
    const extended = Object.hasOwn(SCAN_CODES_E0, key);
    const make = extended ? SCAN_CODES_E0[key] : SCAN_CODES[key];
    if (make == null) return null;
    if (down) return extended ? [0xe0, make] : [make];
    return extended ? [0xe0, 0xf0, make] : [0xf0, make];
};

export default ps2Set2Bytes;

/** Queue browser PS/2 Set 2 bytes into a wired board's keyboard device. */
export const createPs2BoardKeyIn = board => {
    if (!board) return null;
    const parts = typeof board.getParts === 'function' ? board.getParts() : (board.parts || []);
    const part = parts.find(candidate => candidate?.kind === 'ps2');
    const state = part && typeof board.getDeviceState === 'function' ? board.getDeviceState(part.id) : null;
    const keyboard = state?._kbd;
    if (!keyboard || !Array.isArray(keyboard.fifo)) return null;
    return byte => {
        if (typeof byte !== 'number' || !Number.isFinite(byte)) return false;
        keyboard.fifo.push(byte & 0xff);
        return true;
    };
};
