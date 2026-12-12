// SPDX-License-Identifier: BSD-3-Clause
// Independent character input and Electron matrix switches.
// Acorn Electron User Guide, BASIC keywords, INKEY, p. 159.
export const switches = [
    ['Shift', -1], ['A', -66], ['Space', -99], ['Ctrl', -2], ['Return', -74], ['Escape', -113],
    ['Delete', -90], ['Copy', -106], ['Caps', -65], ['←', -26], ['↑', -58], ['↓', -42], ['→', -122],
    ['B', -101], ['C', -83], ['D', -51], ['E', -35], ['F', -68], ['G', -84], ['H', -85], ['I', -38],
    ['J', -70], ['K', -71], ['L', -87], ['M', -102], ['N', -86], ['O', -55], ['P', -56], ['Q', -17],
    ['R', -52], ['S', -82], ['T', -36], ['U', -54], ['V', -100], ['W', -34], ['X', -67], ['Y', -69], ['Z', -98],
    ['1', -49], ['2', -50], ['3', -18], ['4', -19], ['5', -20], ['6', -53], ['7', -37], ['8', -22], ['9', -39],
    ['0', -40], ['-', -24], [';', -88], [':', -73], [',', -103], ['.', -104], ['/', -105]
];

const byName = new Map(switches);
const aliases = {Shift: 'Shift', Control: 'Ctrl', CapsLock: 'Caps', Enter: 'Return',
    ' ': 'Space', Escape: 'Escape', Backspace: 'Delete', Delete: 'Delete',
    ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓'};
const special = {Enter: 13, Backspace: 127, Delete: 127, Escape: 27, Tab: 9,
    ArrowLeft: 136, ArrowRight: 137, ArrowDown: 138, ArrowUp: 139};

export function electronKey({key, code, metaKey, ctrlKey, altKey, isComposing}) {
    if (!key || isComposing || metaKey || altKey) return null;
    const name = Object.hasOwn(aliases, key) ? aliases[key] :
        /^Digit[0-9]$/.test(code) ? code.at(-1) : key.toUpperCase();
    const scan = byName.get(name);
    let input = Object.hasOwn(special, key) ? String.fromCharCode(special[key]) :
        key.length === 1 && key.charCodeAt(0) < 256 ? key : '';
    if (ctrlKey && /^[A-Z]$/.test(name)) input = String.fromCharCode(name.charCodeAt(0) & 31);
    return scan || input ? {code: scan, input} : null;
}
