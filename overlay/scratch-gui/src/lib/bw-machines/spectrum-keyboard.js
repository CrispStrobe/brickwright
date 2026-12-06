// SPDX-License-Identifier: BSD-3-Clause
const shiftKeys = new Set(['ShiftLeft', 'ShiftRight']);
const specialKeys = new Map([
    ['ShiftLeft', ['caps']], ['ShiftRight', ['caps']],
    ['AltLeft', ['sym']], ['AltRight', ['sym']],
    ['Enter', ['enter']], ['NumpadEnter', ['enter']], ['Space', ['space']],
    ['Backspace', ['caps', '0']], ['Escape', ['caps', 'space']],
    ['ArrowLeft', ['caps', '5']], ['ArrowDown', ['caps', '6']],
    ['ArrowUp', ['caps', '7']], ['ArrowRight', ['caps', '8']]
]);

// The single-character Symbol Shift combinations, as marked on the Spectrum.
const symbolKeys = new Map(Object.entries({
    '!': '1', '@': '2', '#': '3', '$': '4', '%': '5', '&': '6', "'": '7',
    '(': '8', ')': '9', '_': '0',
    '<': 'r', '>': 't', ';': 'o', '"': 'p', '^': 'h', '-': 'j', '+': 'k', '=': 'l',
    ':': 'z', '£': 'x', '?': 'c', '/': 'v', '*': 'b', ',': 'n', '.': 'm'
}));

function spectrumChord (event) {
    const {code, key} = event;
    const special = specialKeys.get(code);
    if (special) return {names: special};
    const symbol = symbolKeys.get(key);
    if (symbol) return {names: ['sym', symbol], literalSymbol: true};
    if (/^[A-Za-z0-9]$/.test(key)) return {names: [key.toLowerCase()]};
    // An explicit Option/Alt chord can produce a character the Spectrum does
    // not have. Use the physical key for that chord or when the browser only
    // supplies a code.
    if (!key || key === 'Unidentified' || event.altKey) {
        const physical = /^(?:Key|Digit)([A-Z0-9])$/.exec(code);
        if (physical) return {names: [physical[1].toLowerCase()]};
    }
    return null;
}

export function spectrumKeyboardEvent (held, event, down) {
    const {code} = event;
    if (!code) return null;
    if (down) {
        const altGraph = event.getModifierState?.('AltGraph');
        if (event.isComposing || event.metaKey || (event.ctrlKey && !altGraph)) return null;
        if (!held.has(code)) {
            const chord = spectrumChord(event);
            if (!chord) return null;
            held.set(code, chord);
        }
    } else if (!held.delete(code)) return null;

    // Apply host Shift only outside direct punctuation. For example, Shift+8
    // produces '*' on a US keyboard, which is Symbol Shift+B on the Spectrum.
    const literal = [...held.values()].some(chord => chord.literalSymbol);
    const names = new Set();
    for (const [heldCode, chord] of held) {
        if (literal && shiftKeys.has(heldCode)) continue;
        for (const name of chord.names) names.add(name);
    }
    return [...names];
}
