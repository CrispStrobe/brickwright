import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {keyToBytes} from '../overlay/scratch-gui/src/lib/bw-debug/terminal-keys.js';
import {makeT} from '../overlay/scratch-gui/src/lib/bw-i18n.js';
import {pcSet1Bytes} from '../overlay/scratch-gui/src/lib/bw-machines/pc-scancodes.js';
import {ps2Set2Bytes} from '../overlay/scratch-gui/src/lib/bw-machines/ps2-scancodes.js';
import {spectrumKeyboardEvent} from '../overlay/scratch-gui/src/lib/bw-machines/spectrum-keyboard.js';
import {ps2ButtonBit, ps2Delta} from '../overlay/scratch-gui/src/lib/bw-machines/ps2-pointer.js';

import {createRgbaFramePainter, isRgbaFrame} from '../overlay/scratch-gui/src/lib/rgba-frame.js';

// Execute the actual component hooks and handlers without React/Babel installs.
// JSX rendering and browser event delivery are outside these focused controls.
const source = readFileSync(new URL(
    '../overlay/scratch-gui/src/components/tw-pseudocode/machine-console.jsx', import.meta.url), 'utf8');
const start = source.indexOf('export default function MachineConsole(');
const end = source.lastIndexOf('\n    return (\n');
assert.ok(start >= 0 && end > start, 'component body and JSX boundary exist');
const helpSource = source.slice(source.indexOf('const exportHelp ='), source.indexOf('export default function'));
const leaveHandler = /onPointerLeave=\{(\w+)\}/.exec(source)[1];
const pasteHandler = /onPaste=\{serialIn \? (\w+) : undefined\}/.exec(source)?.[1] || 'undefined';
const componentBody = source.slice(start, end).replace('export default ', '') +
    `\nreturn {pointerDown, pointerMove, pointerUp, pointerLeave: ${leaveHandler}, paste: ${pasteHandler}, release};\n}`;

function harness(props, canvas = null, useOwnerDocument = false) {
    const previous = {window: globalThis.window, document: globalThis.document};
    const listeners = new Map();
    const root = {focus() { document.activeElement = root; }};
    globalThis.document = {activeElement: root, fullscreenElement: null,
        addEventListener(name, fn) { listeners.set('document:' + name, new Set([fn])); },
        removeEventListener(name) { listeners.delete('document:' + name); }};
    globalThis.window = {
        addEventListener(name, fn) {
            if (!listeners.has(name)) listeners.set(name, new Set());
            listeners.get(name).add(fn);
        },
        removeEventListener(name, fn) {
            listeners.get(name)?.delete(fn);
            if (!listeners.get(name)?.size) listeners.delete(name);
        }
    };
    if (useOwnerDocument) {
        root.ownerDocument = {...document, defaultView: {...window}};
        globalThis.document = {addEventListener () {}, removeEventListener () {}};
        globalThis.window = {addEventListener () {}, removeEventListener () {}};
    }
    const refs = [], effects = [];
    let refIndex, effectIndex, pending, handlers;
    const stateUpdates = [];
    const React = {
        useRef(value) {
            const index = refIndex++;
            return refs[index] ||= {current: index === 0 ? root : index === 1 ? canvas : value};
        },
        useState: value => [value, next => { stateUpdates.push(next); }],
        useMemo: createValue => createValue(),
        useEffect(fn, deps) {
            const index = effectIndex++;
            const old = effects[index];
            if (!old || deps.some((dep, i) => !Object.is(dep, old.deps[i]))) {
                pending.push(() => {
                    old?.cleanup?.();
                    effects[index] = {deps, cleanup: fn()};
                });
            }
        }
    };
    React.useLayoutEffect = React.useEffect;
    const Component = new Function('React', 'pcSet1Bytes', 'ps2Set2Bytes', 'ps2ButtonBit', 'ps2Delta', 'useMachineExport', 'ImageData',
        'spectrumKeyboardEvent', 'keyToBytes', 'makeT', 'createRgbaFramePainter', 'isRgbaFrame', `${helpSource}
${componentBody}; return MachineConsole;`)(
        React, pcSet1Bytes, ps2Set2Bytes, ps2ButtonBit, ps2Delta, () => ({}), class {
            constructor(data, width, height) {
                if (width <= 0 || height <= 0 || data.length !== width * height * 4) throw new RangeError('Bad frame');
            }
        }, spectrumKeyboardEvent, keyToBytes, makeT, createRgbaFramePainter, isRgbaFrame);
    // The controller supplies a concrete video widget, even before a frame
    // arrives. Match its AT VGA shape so the real component can read config.
    const widget = {name: 'AT VGA', type: 'simplevga', source: 'video',
        config: {width: 640, height: 480}, state: {signal: false}};
    const render = nextProps => {
        refIndex = 0; effectIndex = 0; pending = [];
        handlers = Component({widget, ...nextProps});
        for (const effect of pending) effect();
    };
    render(props);
    const dispatch = (name, event = {}) => {
        for (const listener of listeners.get(name) || []) listener(event);
    };
    return {
        listeners, render, dispatch, stateUpdates, root, owner: root.ownerDocument || document,
        paste(text, options = {}) {
            let prevented = false;
            handlers.paste?.({target: root, clipboardData: {getData: () => text},
                preventDefault() { prevented = true; }, stopPropagation() {}, ...options});
            return prevented;
        },
        key(code, down = true, options = {}) {
            let prevented = false;
            dispatch(down ? 'keydown' : 'keyup', {
                code, preventDefault() { prevented = true; }, stopPropagation() {}, ...options
            });
            return prevented;
        },
        down(button = 0, options = {}) {
            handlers.pointerDown({clientX: 10, clientY: 20, button, pointerId: 1,
                preventDefault() {}, currentTarget: {setPointerCapture() {}}, ...options});
        },
        up(button, options = {}) { handlers.pointerUp({button, pointerId: 1, ...options}); },
        leave(options = {}) { handlers.pointerLeave({pointerId: 1, ...options}); },
        move(x, y, options = {}) { handlers.pointerMove({clientX: x, clientY: y, ...options}); },
        unmount() { for (const effect of effects) effect?.cleanup?.(); },
        restore() {
            for (const name of ['window', 'document']) {
                if (previous[name] === undefined) delete globalThis[name];
                else globalThis[name] = previous[name];
            }
        }
    };
}

for (const keyboardSet of ['at-set1', undefined]) {
    test(`window blur releases held keys/buttons and permits fresh input (${keyboardSet || 'XT'})`, () => {
        const keys = [], mouse = [];
        const ui = harness({keyboardSet, keyIn: byte => keys.push(byte), mouseIn: packet => mouse.push(packet)});
        try {
            ui.key('ArrowLeft'); ui.key('ControlLeft'); ui.down();
            ui.dispatch('blur');
            assert.deepEqual(keys, [
                ...pcSet1Bytes('ArrowLeft', true, keyboardSet === 'at-set1'), 0x1d,
                ...pcSet1Bytes('ArrowLeft', false, keyboardSet === 'at-set1'), 0x9d
            ]);
            assert.deepEqual(mouse, [{dx: 0, dy: 0, buttons: 1}, {dx: 0, dy: 0, buttons: 0}]);
            const count = keys.length;
            ui.dispatch('blur'); ui.key('ArrowLeft', false); ui.key('ControlLeft', false);
            assert.equal(keys.length, count, 'late keyup/repeated blur do not duplicate breaks');
            assert.equal(mouse.length, 2, 'repeated blur does not duplicate mouse release');
            ui.move(100, 100);
            assert.equal(mouse.length, 2, 'first movement after window blur establishes a new origin');
            ui.move(103, 98);
            assert.deepEqual(mouse.at(-1), {dx: 3, dy: -2, buttons: 0});
            ui.key('ControlLeft'); ui.key('ControlLeft', false);
            assert.deepEqual(keys.slice(count), [0x1d, 0x9d], 'normal input resumes after refocus');
        } finally { ui.unmount(); ui.restore(); }
    });
}

test('window blur also releases a mouse-only console', () => {
    const mouse = [];
    const ui = harness({mouseIn: packet => mouse.push(packet)});
    try {
        ui.down(2); ui.dispatch('blur');
        assert.deepEqual(mouse, [{dx: 0, dy: 0, buttons: 2}, {dx: 0, dy: 0, buttons: 0}]);
    } finally { ui.unmount(); ui.restore(); }
});

test('runner replacement releases into the old runner and removes obsolete blur handlers', () => {
    const oldKeys = [], newKeys = [], oldMouse = [], newMouse = [];
    const ui = harness({keyboardSet: 'at-set1', keyIn: b => oldKeys.push(b), mouseIn: p => oldMouse.push(p)});
    try {
        ui.key('ControlRight'); ui.down();
        ui.render({keyIn: b => newKeys.push(b), mouseIn: p => newMouse.push(p)});
        assert.deepEqual(oldKeys, [0xe0, 0x1d, 0xe0, 0x9d]);
        assert.deepEqual(oldMouse, [{dx: 0, dy: 0, buttons: 1}, {dx: 0, dy: 0, buttons: 0}]);
        assert.equal(ui.listeners.get('blur')?.size, 1, 'only current runner owns window blur');
        ui.key('ControlLeft'); ui.down(2); ui.dispatch('blur');
        assert.deepEqual(newKeys, [0x1d, 0x9d]);
        assert.deepEqual(newMouse, [{dx: 0, dy: 0, buttons: 2}, {dx: 0, dy: 0, buttons: 0}]);
        ui.key('ControlLeft'); ui.down();
        ui.unmount();
        assert.deepEqual(newKeys, [0x1d, 0x9d, 0x1d, 0x9d]);
        assert.deepEqual(newMouse.slice(-2), [{dx: 0, dy: 0, buttons: 1}, {dx: 0, dy: 0, buttons: 0}]);
        assert.equal(ui.listeners.size, 0, 'unmount removes all window listeners');
    } finally { ui.restore(); }
});

test('the interactive machine canvas clears the previous image when the signal drops', () => {
    const operations = [];
    const canvas = {width: 2, height: 1, getContext: () => ({
        createImageData: (width, height) => ({data: new Uint8ClampedArray(width * height * 4)}),
        putImageData() { operations.push('paint'); },
        clearRect(...bounds) { operations.push(bounds); }
    })};
    const widget = {name: 'CRT', config: {width: 2, height: 1},
        state: {rgba: new Uint8Array(8), signal: true, frame: 7}};
    const ui = harness({widget}, canvas);
    try {
        assert.deepEqual(operations, ['paint']);
        ui.render({widget: {...widget, state: {...widget.state, signal: false}}});
        assert.deepEqual(operations, ['paint', [0, 0, 2, 1]]);
    } finally { ui.unmount(); ui.restore(); }
});

test('Spectrum punctuation suppresses host Shift and releases the stored chord by physical key', () => {
    const keys = [];
    const ui = harness({keyboardSet: 'spectrum', keyIn: matrix => keys.push(matrix)});
    try {
        ui.key('ShiftLeft', true, {key: 'Shift'});
        assert.equal(ui.key('Quote', true, {key: '"', shiftKey: true}), true);
        assert.deepEqual(keys.at(-1), ['sym', 'p']);
        ui.key('Quote', false, {key: "'"});
        assert.deepEqual(keys.at(-1), ['caps']);
        ui.key('ShiftLeft', false, {key: 'Shift'});
        assert.deepEqual(keys.at(-1), []);

        ui.key('ShiftLeft', true, {key: 'Shift'});
        ui.key('Digit8', true, {key: '*', shiftKey: true});
        assert.deepEqual(keys.at(-1), ['sym', 'b']);
        ui.dispatch('blur');
        assert.deepEqual(keys.at(-1), []);
        const released = keys.length;
        ui.key('Digit8', false, {key: '8'});
        assert.equal(keys.length, released);
    } finally { ui.unmount(); ui.restore(); }
});

test('Spectrum uses the host layout, preserves explicit Symbol Shift and leaves system shortcuts alone', () => {
    const keys = [];
    const ui = harness({keyboardSet: 'spectrum', keyIn: matrix => keys.push(matrix)});
    try {
        ui.key('KeyY', true, {key: 'z'});
        assert.deepEqual(keys.at(-1), ['z']);
        ui.key('KeyY', false, {key: 'z'});
        ui.key('AltLeft', true, {key: 'Alt'});
        ui.key('KeyP', true, {key: 'π', altKey: true});
        assert.deepEqual(keys.at(-1), ['sym', 'p']);
        ui.key('AltLeft', false, {key: 'Alt'});
        ui.key('KeyP', false, {key: 'p'});
        assert.deepEqual(keys.at(-1), []);
        assert.equal(ui.key('KeyV', true, {key: 'v', metaKey: true}), false);
        assert.equal(ui.key('KeyZ', true, {key: 'y', ctrlKey: true}), false);
        assert.equal(ui.key('BracketRight', true, {key: 'Dead', isComposing: true}), false);
        assert.deepEqual(keys.at(-1), []);
        ui.key('ArrowLeft', true, {key: 'ArrowLeft'});
        assert.deepEqual(keys.at(-1), ['caps', '5']);
        ui.key('ArrowLeft', false, {key: 'ArrowLeft'});
        ui.key('Escape', true, {key: 'Escape'});
        assert.deepEqual(keys.at(-1), ['caps', 'space']);
    } finally { ui.unmount(); ui.restore(); }
});

test('Spectrum AltGr punctuation works with the browser Ctrl flag set', () => {
    const keys = [];
    const ui = harness({keyboardSet: 'spectrum', keyIn: matrix => keys.push(matrix)});
    try {
        const altGraph = {altKey: true, ctrlKey: true, getModifierState: modifier => modifier === 'AltGraph'};
        ui.key('AltRight', true, {key: 'AltGraph', ...altGraph});
        assert.equal(ui.key('KeyQ', true, {key: '@', ...altGraph}), true);
        assert.deepEqual(keys.at(-1), ['sym', '2']);
        ui.key('AltRight', false, {key: 'AltGraph'});
        assert.deepEqual(keys.at(-1), ['sym', '2']);
        ui.key('KeyQ', false, {key: 'q'});
        assert.deepEqual(keys.at(-1), []);
    } finally { ui.unmount(); ui.restore(); }
});

test('switching away from Spectrum releases its held chord into the previous runner', () => {
    const spectrum = [], pc = [];
    const ui = harness({keyboardSet: 'spectrum', keyIn: matrix => spectrum.push(matrix)});
    try {
        ui.key('Quote', true, {key: '"'});
        ui.render({keyboardSet: 'at-set1', keyIn: byte => pc.push(byte)});
        assert.deepEqual(spectrum, [['sym', 'p'], []]);
        ui.key('KeyA');
        ui.key('KeyA', false);
        assert.deepEqual(pc, [0x1e, 0x9e]);
    } finally { ui.unmount(); ui.restore(); }
});

test('Controller host punctuation and layout-aware keys work in live OpenSE BASIC', {
    skip: !process.env.BW_TEST_OPENSE_KEYBOARD && 'set BW_TEST_OPENSE_KEYBOARD=1 to fetch and boot the verified ROM'
}, async () => {
    const [{createHash}, {createZ80Target}, {zxScreenText}] = await Promise.all([
        import('node:crypto'), import('bw-board/z80-target-factory.js'), import('bw-board/zx-ula.js')
    ]);
    const url = 'https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/d748cf144b6c19a9817094d688b3c0f20e50f431/opense-basic/opense.rom';
    const response = await fetch(url, {signal: AbortSignal.timeout(20000)});
    assert.ok(response.ok);
    const rom = new Uint8Array(await response.arrayBuffer());
    assert.equal(createHash('sha256').update(rom).digest('hex'),
        '7038f98c22105a03d8416f213fab0b53a248405bbb7e351366f0a7158cae4815');
    const {target, adapter} = await createZ80Target({rom, config: {
        clockHz: 3500000, ula: true, regions: [{kind: 'rom', start: 0, end: 0x3fff}]
    }});
    const {machine} = adapter;
    const ui = harness({keyboardSet: 'spectrum', keyIn: names => target.setKeys(names)});
    const type = (code, key, shifted = false) => {
        if (shifted) ui.key('ShiftLeft', true, {key: 'Shift'});
        assert.equal(ui.key(code, true, {key, shiftKey: shifted}), true, key);
        machine.advanceToMs(machine.tMs + 120);
        ui.key(code, false, {key});
        if (shifted) ui.key('ShiftLeft', false, {key: 'Shift'});
        machine.advanceToMs(machine.tMs + 120);
    };

    try {
        machine.advanceToMs(1800);
        const command = [
            ['KeyP', 'p'], ['KeyR', 'r'], ['KeyI', 'i'], ['KeyN', 'n'], ['KeyT', 't'], ['Space', ' '],
            ['Quote', '"', true], ['KeyX', 'x'], ['KeyY', 'z'], ['Quote', '"', true],
            ['Semicolon', ';'], ['Digit2', '2'], ['Digit8', '*', true], ['Digit2', '2'], ['Digit1', '1'],
            ['Enter', 'Enter']
        ];
        for (const [code, key, shifted] of command) type(code, key, shifted);
        machine.advanceToMs(machine.tMs + 200);
        const rows = zxScreenText(machine.mem);
        assert.ok(rows.includes('xz42'), rows.join('\n'));
        assert.equal(target.video().signal, true);
    } finally {
        ui.unmount();
        ui.restore();
        target.destroy?.();
    }
});

test('replacing the mouse route preserves keys still held by the same keyboard', () => {
    const keys = [], previousMouse = [];
    const keyIn = b => keys.push(b);
    const ui = harness({keyIn, mouseIn: packet => previousMouse.push(packet)});
    try {
        ui.key('KeyA');
        ui.down();
        ui.render({keyIn, mouseIn() {}});
        assert.deepEqual(keys, [0x1e]);
        assert.equal(previousMouse.at(-1).buttons, 0);
        ui.key('KeyA', false);
        assert.deepEqual(keys, [0x1e, 0x9e]);
    } finally { ui.unmount(); ui.restore(); }
});

test('replacing the keyboard route preserves a drag on the same guest mouse', () => {
    const keys = [], mouse = [];
    const mouseIn = p => mouse.push(p);
    const ui = harness({keyIn: b => keys.push(b), mouseIn});
    try {
        ui.key('KeyA');
        ui.down();
        ui.render({keyIn() {}, mouseIn});
        assert.deepEqual(keys, [0x1e, 0x9e]);
        assert.deepEqual(mouse.map(p => p.buttons), [1]);
        ui.up(0);
        assert.deepEqual(mouse.map(p => p.buttons), [1, 0]);
    } finally { ui.unmount(); ui.restore(); }
});

for (const event of ['pagehide', 'document:visibilitychange']) {
    test(`the console releases held input on ${event}`, () => {
        const keys = [], mouse = [];
        const ui = harness({keyIn: b => keys.push(b), mouseIn: p => mouse.push(p)});
        try {
            ui.key('KeyA');
            ui.down();
            document.visibilityState = 'hidden';
            ui.dispatch(event);
            assert.deepEqual(keys, [0x1e, 0x9e]);
            assert.deepEqual(mouse.map(p => p.buttons), [1, 0]);
        } finally { ui.unmount(); ui.restore(); }
    });
}

test('a background console does not start a new guest key or mouse press', () => {
    const keys = [], mouse = [];
    const ui = harness({keyIn: b => keys.push(b), mouseIn: p => mouse.push(p)});
    try {
        document.visibilityState = 'hidden';
        assert.equal(ui.key('KeyA'), false);
        ui.down();
        assert.deepEqual(keys, []);
        assert.deepEqual(mouse, []);
    } finally { ui.unmount(); ui.restore(); }
});

test('a host auto-repeat arriving after blur cannot re-press a released physical key', () => {
    const keys = [];
    const ui = harness({keyIn: b => keys.push(b)});
    try {
        ui.key('KeyA');
        ui.dispatch('blur');
        assert.equal(ui.key('KeyA', true, {repeat: true}), false);
        ui.key('KeyA', false);
        assert.deepEqual(keys, [0x1e, 0x9e]);
    } finally { ui.unmount(); ui.restore(); }
});

test('a prevented keydown belongs to the host but a prevented keyup can still release the guest', () => {
    const keys = [];
    const ui = harness({keyIn: b => keys.push(b)});
    try {
        assert.equal(ui.key('KeyA', true, {defaultPrevented: true}), false);
        ui.key('KeyB');
        ui.key('KeyB', false, {defaultPrevented: true});
        assert.deepEqual(keys, [0x30, 0xb0]);
    } finally { ui.unmount(); ui.restore(); }
});

test('duplicate pointer press reports do not send a second button make', () => {
    const mouse = [];
    const ui = harness({mouseIn: p => mouse.push(p)});
    try {
        ui.down();
        ui.down();
        assert.deepEqual(mouse.map(p => p.buttons), [1]);
    } finally { ui.unmount(); ui.restore(); }
});

test('a final pointerup clears the whole chord when the browser reports no remaining buttons', () => {
    const mouse = [];
    const ui = harness({mouseIn: p => mouse.push(p)});
    try {
        ui.down(0);
        ui.down(2);
        ui.up(0, {buttons: 0});
        assert.deepEqual(mouse.map(p => p.buttons), [1, 3, 0]);
    } finally { ui.unmount(); ui.restore(); }
});

test('leaving the screen during capture keeps the drag until blur and then releases host capture', () => {
    const mouse = [];
    let captured = false;
    const surface = {
        setPointerCapture() { captured = true; },
        hasPointerCapture() { return captured; },
        releasePointerCapture() { captured = false; }
    };
    const ui = harness({mouseIn: p => mouse.push(p)});
    try {
        ui.down(0, {currentTarget: surface});
        ui.leave({currentTarget: surface});
        assert.deepEqual(mouse.map(p => p.buttons), [1]);
        ui.dispatch('blur');
        assert.equal(captured, false);
        assert.deepEqual(mouse.map(p => p.buttons), [1, 0]);
    } finally { ui.unmount(); ui.restore(); }
});

for (const [label, invalid] of [
    ['zero width', {config: {width: 0, height: 1}, rgba: new Uint8Array(8)}],
    ['short RGBA', {config: {width: 2, height: 1}, rgba: new Uint8Array(4)}]
]) {
    test(`a frame with ${label} blanks the canvas and the next valid frame paints`, () => {
        const operations = [];
        const canvas = {width: 2, height: 1, getContext: () => ({
            createImageData: (width, height) => ({data: new Uint8ClampedArray(width * height * 4)}),
        putImageData() { operations.push('paint'); },
            clearRect() { operations.push('clear'); }
        })};
        const widget = {name: 'CRT', config: {width: 2, height: 1}, state: {rgba: new Uint8Array(8), signal: true}};
        const ui = harness({widget}, canvas);
        try {
            assert.doesNotThrow(() => ui.render({widget: {...widget, config: invalid.config,
                state: {rgba: invalid.rgba, signal: true}}}));
            ui.render({widget});
            assert.deepEqual(operations, ['paint', 'clear', 'paint']);
        } finally { ui.unmount(); ui.restore(); }
    });
}

test('Ctrl+V opens the host paste route without injecting a CP/M control byte', () => {
    const sent = [];
    const ui = harness({serialIn: data => sent.push(data)});
    try {
        assert.equal(ui.key('KeyV', true, {key: 'v', ctrlKey: true}), false);
        assert.equal(ui.key('KeyC', true, {key: 'c', ctrlKey: true}), true);
        assert.deepEqual(sent, [3]);
    } finally { ui.unmount(); ui.restore(); }
});

test('pasting serial source preserves order and sends one carriage return per line', () => {
    const sent = [];
    const ui = harness({serialIn: data => sent.push(data)});
    try {
        assert.equal(ui.paste('10 PRINT 42\r\n20 END\nRUN\r'), true);
        assert.deepEqual(sent, ['10 PRINT 42\r20 END\rRUN\r']);
    } finally { ui.unmount(); ui.restore(); }
});

test('a non-ASCII paste sends no partial command and explains the refusal', () => {
    const ui = harness({serialIn: () => assert.fail('No partial command')});
    try {
        assert.equal(ui.paste('PRINT "café"\n'), true);
        assert.match(ui.stateUpdates.at(-1), /plain ASCII/);
    } finally { ui.unmount(); ui.restore(); }
});

test('serial paste reports a refused write and clears the feedback on the next accepted paste', () => {
    const sent = [];
    const ui = harness({serialIn: data => { sent.push(data); return sent.length !== 1; }});
    try {
        assert.equal(ui.paste('PRINT 42'), true);
        assert.match(ui.stateUpdates.at(-1), /could not accept/);
        assert.equal(ui.paste('PRINT 43'), true);
        assert.equal(ui.stateUpdates.at(-1), '');
        assert.deepEqual(sent, ['PRINT 42', 'PRINT 43']);
    } finally { ui.unmount(); ui.restore(); }
});

test('serial clipboard handling ignores a blank or another focused control', () => {
    const ui = harness({serialIn: () => assert.fail('Only focused nonempty pastes belong to the guest')});
    try {
        assert.equal(ui.paste(''), false);
        assert.equal(ui.paste('other control', {target: {}}), false);
        document.activeElement = {};
        assert.equal(ui.paste('unfocused'), false);
    } finally { ui.unmount(); ui.restore(); }
});

test('a refused serial keystroke explains the failure and the next accepted key clears it', () => {
    const sent = [];
    const ui = harness({serialIn: byte => { sent.push(byte); return sent.length !== 1; }});
    try {
        assert.equal(ui.key('KeyC', true, {key: 'c', ctrlKey: true}), true);
        assert.match(ui.stateUpdates.at(-1), /could not accept that keystroke/);
        assert.equal(ui.key('Escape', true, {key: 'Escape'}), true);
        assert.equal(ui.stateUpdates.at(-1), '');
        assert.deepEqual(sent, [0x03, 0x1b]);
    } finally { ui.unmount(); ui.restore(); }
});

test('a retired serial route throwing on a key does not escape the screen handler', () => {
    const ui = harness({locale: 'de', serialIn: () => { throw new Error('retired'); }});
    try {
        assert.equal(ui.key('KeyA', true, {key: 'a'}), true);
        assert.match(ui.stateUpdates.at(-1), /Tastendruck nicht annehmen/);
    } finally { ui.unmount(); ui.restore(); }
});

test('a WebView that refuses pointer capture still releases outside the screen', () => {
    const packets = [];
    const ui = harness({mouseIn: packet => packets.push(packet)});
    try {
        ui.down(0, {pointerId: 7, currentTarget: {setPointerCapture () { throw new Error('not supported'); }}});
        ui.dispatch('pointerup', {pointerId: 8, button: 0, buttons: 0});
        assert.deepEqual(packets.map(packet => packet.buttons), [1]);
        ui.dispatch('pointerup', {pointerId: 7, button: 0, buttons: 0});
        assert.deepEqual(packets.map(packet => packet.buttons), [1, 0]);
        ui.up(0, {pointerId: 7, buttons: 0});
        assert.deepEqual(packets.map(packet => packet.buttons), [1, 0]);
    } finally { ui.unmount(); ui.restore(); }
});

test('cancelling an active pointer outside the console releases the guest button', () => {
    const packets = [];
    const ui = harness({mouseIn: packet => packets.push(packet)});
    try {
        ui.down(2, {pointerId: 2});
        ui.dispatch('pointercancel', {pointerId: 1});
        assert.deepEqual(packets.map(packet => packet.buttons), [2]);
        ui.dispatch('pointercancel', {pointerId: 2});
        assert.deepEqual(packets.map(packet => packet.buttons), [2, 0]);
    } finally { ui.unmount(); ui.restore(); }
});

test('a queued pointer release from the previous guest cannot clear the new guest’s press', () => {
    const first = [];
    const second = [];
    const ui = harness({mouseIn: packet => first.push(packet.buttons)});
    try {
        const [lateRelease] = ui.listeners.get('pointerup');
        ui.down();
        ui.render({mouseIn: packet => second.push(packet.buttons)});
        ui.down();
        lateRelease({pointerId: 1, button: 0, buttons: 0});
        assert.deepEqual(first, [1, 0]);
        assert.deepEqual(second, [1]);
        ui.dispatch('pointerup', {pointerId: 1, button: 0, buttons: 0});
        assert.deepEqual(second, [1, 0]);
    } finally { ui.unmount(); ui.restore(); }
});

test('a failed mouse packet is reported and later input clears the message', () => {
    let count = 0;
    const ui = harness({mouseIn () {
        if (count++ === 0) throw new Error('guest closed the mouse');
    }});
    try {
        ui.down();
        assert.match(ui.stateUpdates.at(-1), /could not accept mouse input/);
        ui.up(0, {buttons: 0});
        assert.equal(ui.stateUpdates.at(-1), '');
    } finally { ui.unmount(); ui.restore(); }
});

test('a failed guest key release cannot block other breaks or the mouse release', () => {
    const keys = [];
    const packets = [];
    const ui = harness({keyIn (byte) {
        keys.push(byte);
        if (byte === 0x9e) throw new Error('retired keyboard transport');
    }, mouseIn: packet => packets.push(packet.buttons)});
    try {
        ui.key('KeyA');
        ui.key('KeyB');
        ui.down();
        ui.dispatch('blur');
        assert.deepEqual(keys, [0x1e, 0x30, 0x9e, 0xb0]);
        assert.deepEqual(packets, [1, 0]);
        ui.dispatch('blur');
        assert.equal(keys.length, 4);
        assert.equal(packets.length, 2);
    } finally { ui.unmount(); ui.restore(); }
});

test('a refused keyboard byte appears in Controller and the next accepted key clears it', () => {
    const ui = harness({keyIn: byte => byte !== 0x1e});
    try {
        ui.key('KeyA');
        assert.match(ui.stateUpdates.at(-1), /could not accept that keystroke/);
        ui.key('KeyA', false);
        assert.equal(ui.stateUpdates.at(-1), '');
    } finally { ui.unmount(); ui.restore(); }
});

test('Spectrum keyboard transport failure reports cleanly and blur clears the guest chord', () => {
    const received = [];
    const ui = harness({keyboardSet: 'spectrum', keyIn (names) {
        received.push(names);
        if (names.length) throw new Error('guest input refused');
    }});
    try {
        ui.key('KeyA', true, {key: 'a'});
        assert.match(ui.stateUpdates.at(-1), /could not accept that keystroke/);
        ui.dispatch('blur');
        assert.deepEqual(received, [['a'], []]);
    } finally { ui.unmount(); ui.restore(); }
});

test('key releases reach the guest even if focus has already moved outside the screen', () => {
    const keys = [];
    const ui = harness({keyIn: byte => keys.push(byte)});
    try {
        ui.key('KeyA');
        ui.owner.activeElement = {};
        assert.equal(ui.key('KeyA', false), false);
        ui.key('KeyB');
        assert.deepEqual(keys, [0x1e, 0x9e]);
    } finally { ui.unmount(); ui.restore(); }
});

test('keyboard and pointer listeners use the console’s own WebView document', () => {
    const received = [];
    const ui = harness({serialIn: byte => received.push(byte)}, null, true);
    try {
        assert.equal(ui.key('KeyA', true, {key: 'a'}), true);
        ui.owner.hidden = true;
        assert.equal(ui.key('KeyB', true, {key: 'b'}), false);
        assert.deepEqual(received, [97]);
    } finally { ui.unmount(); ui.restore(); }
});

test('a nested composition event does not send an unfinished PC keystroke', () => {
    const received = [];
    const ui = harness({keyIn: byte => received.push(byte)});
    try {
        assert.equal(ui.key('Enter', true, {key: 'Enter', nativeEvent: {isComposing: true}}), false);
        assert.deepEqual(received, []);
    } finally { ui.unmount(); ui.restore(); }
});

test('a late native key callback does not send input after the guest is replaced', () => {
    const first = [];
    const second = [];
    const ui = harness({keyIn: byte => first.push(byte)});
    try {
        const [lateKey] = ui.listeners.get('keydown');
        ui.render({keyIn: byte => second.push(byte)});
        lateKey({code: 'KeyA', preventDefault () {}, stopPropagation () {}});
        ui.key('KeyB');
        assert.deepEqual(first, []);
        assert.deepEqual(second, [0x30]);
    } finally { ui.unmount(); ui.restore(); }
});

test('a WebView that throws when checking pointer capture still clears the press', () => {
    const packets = [];
    const ui = harness({mouseIn: packet => packets.push(packet.buttons)});
    try {
        ui.down(0, {currentTarget: {
            setPointerCapture () {},
            hasPointerCapture () { throw new Error('capture is no longer available'); }
        }});
        ui.leave();
        assert.deepEqual(packets, [1, 0]);
        ui.down();
        ui.dispatch('blur');
        assert.deepEqual(packets, [1, 0, 1, 0]);
    } finally { ui.unmount(); ui.restore(); }
});

test('the machine canvas recovers if a WebView rejects putImageData for one frame', () => {
    const operations = [];
    let unavailable = true;
    const canvas = {width: 2, height: 1, getContext: () => ({
        createImageData: (width, height) => ({data: new Uint8ClampedArray(width * height * 4)}),
        putImageData() {
            if (unavailable) throw new RangeError('canvas backing store unavailable');
            operations.push('paint');
        },
        clearRect() { operations.push('clear'); }
    })};
    const widget = {name: 'CRT', config: {width: 2, height: 1}, state: {rgba: new Uint8Array(8), signal: true, frame: 1}};
    const ui = harness({widget}, canvas);
    try {
        unavailable = false;
        ui.render({widget: {...widget, state: {...widget.state, frame: 2}}});
        assert.deepEqual(operations, ['clear', 'paint']);
    } finally { ui.unmount(); ui.restore(); }
});

test('the machine canvas safely reuses frame storage until the video mode changes', () => {
    const allocations = [];
    const colors = [];
    const canvas = {width: 2, height: 1, getContext: () => ({
        createImageData (width, height) {
            allocations.push([width, height]);
            return {data: new Uint8ClampedArray(width * height * 4)};
        },
        putImageData(image) { colors.push(image.data[0]); },
        clearRect () {}
    })};
    const widget = {name: 'CRT', config: {width: 2, height: 1}, state: {rgba: new Uint8Array(8).fill(3), signal: true}};
    const ui = harness({widget}, canvas);
    try {
        ui.render({widget: {...widget, state: {...widget.state, rgba: new Uint8Array(8).fill(7)}}});
        ui.render({widget: {...widget, config: {width: 1, height: 2},
            state: {...widget.state, rgba: new Uint8Array(8).fill(9)}}});
        assert.deepEqual(allocations, [[2, 1], [1, 2]]);
        assert.deepEqual(colors, [3, 7, 9]);
    } finally { ui.unmount(); ui.restore(); }
});


test('PS/2 screen keyboard sends Set 2 frames and releases held keys on blur without serial duplication', () => {
    const keys = [], serial = [];
    const ui = harness({keyboardSet: 'ps2-set2', keyIn: byte => { keys.push(byte); return true; },
        serialIn: null});
    try {
        ui.key('ShiftLeft'); ui.key('Digit8');
        assert.deepEqual(keys, [...ps2Set2Bytes('ShiftLeft', true), ...ps2Set2Bytes('Digit8', true)]);
        assert.deepEqual(serial, [], 'screen typing does not leak into the serial input path');
        ui.down();
        const beforeBlur = keys.length;
        ui.dispatch('blur');
        assert.deepEqual(keys.slice(beforeBlur), [
            ...ps2Set2Bytes('ShiftLeft', false), ...ps2Set2Bytes('Digit8', false),
        ]);
        const released = keys.length;
        ui.dispatch('blur');
        assert.equal(keys.length, released, 'repeated blur does not duplicate key-up frames');
        assert.deepEqual(serial, []);
    } finally { ui.restore(); }
});
