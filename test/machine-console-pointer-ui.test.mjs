import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, writeFile, unlink} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {dirname, join} from 'node:path';
import {randomUUID} from 'node:crypto';

const root = dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const guiRequire = createRequire(join(root, 'packages/scratch-gui/package.json'));
const React = guiRequire('react');
const {create, act} = guiRequire('react-test-renderer');
const babel = guiRequire('@babel/core');

async function loadConsole() {
    const sourceUrl = new URL('../overlay/scratch-gui/src/components/tw-pseudocode/machine-console.jsx', import.meta.url);
    const tempUrl = new URL(`./machine-console-test-${randomUUID()}.mjs`, sourceUrl);
    const reactUrl = pathToFileURL(guiRequire.resolve('react')).href;
    const inline = async name => (await readFile(new URL(name, sourceUrl), 'utf8'))
        .replace("import React from 'react';", '').replace('export default function', 'function');
    const header = (await inline('./machine-screen-header.jsx'))
        .replace("import {browserLocale, makeT} from '../../lib/bw-i18n.js';", '');
    const exportHook = await inline('./use-machine-export.js');
    const source = (await readFile(sourceUrl, 'utf8'))
        .replace("from 'react'", `from '${reactUrl}'`)
        .replace("import {makeT} from '../../lib/bw-i18n.js';",
            "import {browserLocale, makeT} from '../../lib/bw-i18n.js';")
        .replace("import MachineScreenHeader from './machine-screen-header.jsx';", header)
        .replace("import useMachineExport from './use-machine-export.js';", exportHook);
    const transformed = babel.transformSync(source, {
        filename: 'machine-console.jsx', babelrc: false, configFile: false,
        presets: [[guiRequire.resolve('@babel/preset-react'), {runtime: 'classic'}]]
    }).code;
    await writeFile(tempUrl, transformed);
    try { return (await import(tempUrl.href)).default; }
    finally { await unlink(tempUrl); }
}

const widget = {name: 'VGA', config: {width: 640, height: 480}, state: {signal: true}};
const pointer = (x, y, button = 0) => ({
    clientX: x, clientY: y, button, pointerId: 7,
    preventDefault() { this.prevented = true; },
    currentTarget: {setPointerCapture(id) { assert.equal(id, 7); }}
});

// react-test-renderer invokes the actual component's event props. It needs
// these globals for effects, but no browser, emulator or private media.
async function withConsole(testBody) {
    const beforeDocument = globalThis.document;
    const beforeWindow = globalThis.window;
    globalThis.document = {fullscreenElement: null, addEventListener() {}, removeEventListener() {}};
    globalThis.window = {addEventListener() {}, removeEventListener() {}};
    try { await testBody(await loadConsole()); }
    finally {
        if (beforeDocument === undefined) delete globalThis.document;
        else globalThis.document = beforeDocument;
        if (beforeWindow === undefined) delete globalThis.window;
        else globalThis.window = beforeWindow;
    }
}

test('a running monitor renders its Remove action alongside the fullscreen control',
    async () => withConsole(async MachineConsole => {
        let removed = 0;
        let renderer;
        await act(async () => {
            renderer = create(React.createElement(MachineConsole, {
                widget, isFullScreen: true, onToggleFullScreen () {},
                headerActions: React.createElement('button', {onClick: () => { removed++; }}, 'Remove')
            }));
        });
        const header = renderer.root.findByType('header');
        const remove = header.findAllByType('button').find(button => button.props.children === 'Remove');
        assert.ok(remove);
        assert.equal(header.findByProps({'data-testid': 'bw-machine-fullscreen'}).props.title, 'Exit full screen');
        remove.props.onClick();
        assert.equal(removed, 1);
        await act(async () => renderer.unmount());
    }));

test('Widgets console forwards ordered PS/2 movement and button transitions, releasing lost capture and blur',
    async () => withConsole(async MachineConsole => {
        const received = [];
        let renderer;
        await act(async () => {
            renderer = create(React.createElement(MachineConsole, {
                widget, mouseIn: packet => { received.push(packet); return true; }
            }));
        });
        const consoleFace = renderer.root.findByProps({'data-testid': 'bw-machine-console'});
        const surface = renderer.root.findAllByType('div').find(node =>
            typeof node.props.onPointerMove === 'function');
        assert.ok(surface, 'the rendered Widgets pointer surface exists');

        surface.props.onPointerMove(pointer(100, 100)); // establish the relative origin
        assert.deepEqual(received, []);
        surface.props.onPointerMove(pointer(106, 97));
        const left = pointer(106, 97, 0);
        surface.props.onPointerDown(left);
        assert.equal(left.prevented, true, 'press is captured by the guest console');
        surface.props.onPointerMove(pointer(109, 101));
        surface.props.onPointerDown(pointer(109, 101, 2)); // right while left is held
        surface.props.onPointerUp(pointer(109, 101, 0));
        surface.props.onLostPointerCapture();
        surface.props.onPointerMove(pointer(200, 200)); // new origin after lost capture
        surface.props.onPointerDown(pointer(200, 200, 1)); // middle
        await act(async () => { consoleFace.props.onBlur(); });
        assert.deepEqual(received, [
            {dx: 6, dy: -3, buttons: 0},
            {dx: 0, dy: 0, buttons: 1},
            {dx: 3, dy: 4, buttons: 1},
            {dx: 0, dy: 0, buttons: 3},
            {dx: 0, dy: 0, buttons: 2},
            {dx: 0, dy: 0, buttons: 0},
            {dx: 0, dy: 0, buttons: 4},
            {dx: 0, dy: 0, buttons: 0}
        ]);
        await act(async () => { renderer.unmount(); });
    }));

test('Widgets console leaves pointer input inert when no machine mouse callback is attached',
    async () => withConsole(async MachineConsole => {
        let renderer;
        await act(async () => {
            renderer = create(React.createElement(MachineConsole, {widget}));
        });
        const surface = renderer.root.findAllByType('div').find(node =>
            typeof node.props.onPointerMove === 'function');
        const down = pointer(20, 30);
        surface.props.onPointerMove(pointer(10, 10));
        surface.props.onPointerMove(pointer(20, 30));
        surface.props.onPointerDown(down);
        surface.props.onPointerUp(pointer(20, 30));
        surface.props.onLostPointerCapture();
        assert.equal(down.prevented, undefined, 'ordinary screen clicks are not intercepted');
        await act(async () => { renderer.unmount(); });
    }));


test('Widgets console distinguishes extended and keypad keys and releases both on blur and unmount',
    async () => withConsole(async MachineConsole => {
        const received = [];
        const listeners = new Map();
        window.addEventListener = (name, listener) => listeners.set(name, listener);
        window.removeEventListener = (name, listener) => {
            if (listeners.get(name) === listener) listeners.delete(name);
        };
        const focused = {};
        let renderer;
        await act(async () => {
            renderer = create(React.createElement(MachineConsole, {
                widget, keyboardSet: 'at-set1', keyIn: byte => received.push(byte)
            }), {createNodeMock: element => element.props['data-testid'] === 'bw-machine-console' ? focused : null});
        });
        const key = (code, down = true) => {
            const event = {code, preventDefault() { this.prevented = true; }, stopPropagation() {}};
            listeners.get(down ? 'keydown' : 'keyup')(event);
            return event;
        };
        assert.equal(key('ArrowLeft').prevented, undefined, 'unfocused console leaves keys alone');
        document.activeElement = focused;
        assert.equal(key('Unknown').prevented, undefined);
        assert.equal(key('ArrowLeft').prevented, true);
        key('ArrowLeft'); // repeated browser keydown does not duplicate a held make
        key('Numpad4'); // same trailing byte, distinct physical key
        key('ArrowLeft', false);
        key('Numpad4', false);
        key('ControlLeft');
        key('ControlRight');
        key('ControlLeft', false);
        await act(async () => { renderer.root.findByProps({'data-testid': 'bw-machine-console'}).props.onBlur(); });
        key('ControlRight', false); // already released on blur
        key('NumpadEnter');
        key('F12');
        const replacement = [];
        await act(async () => {
            renderer.update(React.createElement(MachineConsole, {
                widget, keyboardSet: 'at-set1', keyIn: byte => replacement.push(byte)
            }));
        });
        assert.deepEqual(replacement, [], 'held keys release into the old runner');
        key('ControlRight');
        await act(async () => { renderer.unmount(); });
        assert.deepEqual(replacement, [0xe0, 0x1d, 0xe0, 0x9d], 'new runner gets its own make and unmount break');
        assert.deepEqual(received, [
            0xe0, 0x4b, 0x4b, 0xe0, 0xcb, 0xcb,
            0x1d, 0xe0, 0x1d, 0x9d, 0xe0, 0x9d,
            0xe0, 0x1c, 0x58, 0xe0, 0x9c, 0xd8
        ]);
        assert.equal(listeners.size, 0, 'unmount removes keyboard listeners');
    }));

test('legacy Widgets keyboard ignores AT aliases while original keys remain held',
    async () => withConsole(async MachineConsole => {
        const received = [];
        const listeners = new Map();
        window.addEventListener = (name, listener) => listeners.set(name, listener);
        window.removeEventListener = name => listeners.delete(name);
        const focused = {};
        let renderer;
        await act(async () => {
            renderer = create(React.createElement(MachineConsole, {
                widget, keyIn: byte => received.push(byte)
            }), {createNodeMock: element => element.props['data-testid'] === 'bw-machine-console' ? focused : null});
        });
        document.activeElement = focused;
        const key = (code, down = true) => {
            const event = {code, preventDefault() { this.prevented = true; }, stopPropagation() {}};
            listeners.get(down ? 'keydown' : 'keyup')(event);
            return event;
        };
        key('ControlLeft');
        key('ArrowLeft');
        for (const code of ['ControlRight', 'AltRight', 'Numpad4', 'NumpadEnter', 'NumpadDivide', 'F11', 'F12']) {
            assert.equal(key(code).prevented, undefined, code);
            assert.equal(key(code, false).prevented, undefined, code);
        }
        assert.deepEqual(received, [0x1d, 0x4b], 'ignored aliases do not release the held original keys');
        key('ArrowLeft', false);
        await act(async () => { renderer.unmount(); });
        assert.deepEqual(received, [0x1d, 0x4b, 0xcb, 0x9d]);
    }));

test('serial machine screens send printable keys, CR and editing controls as ASCII',
    async () => withConsole(async MachineConsole => {
        const received = [];
        const listeners = new Map();
        window.addEventListener = (name, listener) => listeners.set(name, listener);
        const focused = {};
        let renderer;
        await act(async () => {
            renderer = create(React.createElement(MachineConsole, {
                widget, serialIn: byte => received.push(byte)
            }), {createNodeMock: element => element.props['data-testid'] === 'bw-machine-console' ? focused : null});
        });
        const input = (key, extras = {}, name = 'keydown') => {
            const event = {key, preventDefault() { this.prevented = true; }, stopPropagation() {}, ...extras};
            listeners.get(name)(event);
            return event.prevented;
        };
        assert.equal(input('A'), undefined);
        document.activeElement = focused;
        assert.equal(input('A'), true);
        assert.equal(input('A', {}, 'keyup'), undefined);
        assert.equal(input('Enter'), true);
        assert.equal(input('Backspace'), true);
        assert.equal(input('c', {ctrlKey: true}), true);
        assert.equal(input('Tab'), undefined);
        assert.equal(input('é'), undefined);
        assert.deepEqual(received, [65, 13, 8, 3]);
        await act(async () => { renderer.unmount(); });
    }));

test('Widgets console forwards mouse-button chords reported through pointer moves',
    async () => withConsole(async MachineConsole => {
        const received = [];
        let renderer;
        await act(async () => {
            renderer = create(React.createElement(MachineConsole, {
                widget, mouseIn: packet => received.push(packet)
            }));
        });
        try {
            const surface = renderer.root.findAllByType('div').find(node => typeof node.props.onPointerMove === 'function');
            surface.props.onPointerDown(pointer(100, 100, 0));
            surface.props.onPointerMove({...pointer(100, 100, 2), buttons: 3});
            surface.props.onPointerMove({...pointer(104, 100, 0), buttons: 2});
            surface.props.onPointerUp(pointer(104, 100, 2));
            assert.deepEqual(received, [
                {dx: 0, dy: 0, buttons: 1},
                {dx: 0, dy: 0, buttons: 3},
                {dx: 4, dy: 0, buttons: 2},
                {dx: 0, dy: 0, buttons: 0}
            ]);
        } finally { await act(async () => { renderer.unmount(); }); }
    }));

for (const handler of ['onPointerLeave', 'onPointerCancel']) {
    test(`Widgets console resets its motion origin and releases buttons on ${handler}`,
        async () => withConsole(async MachineConsole => {
            const received = [];
            let renderer;
            await act(async () => {
                renderer = create(React.createElement(MachineConsole, {
                    widget, mouseIn: packet => received.push(packet)
                }));
            });
            try {
                const surface = renderer.root.findAllByType('div').find(node =>
                    typeof node.props.onPointerMove === 'function');
                const down = pointer(100, 100, 0);
                down.currentTarget.setPointerCapture = () => { throw new Error('Capture unavailable'); };
                surface.props.onPointerDown(down);
                surface.props[handler]?.();
                surface.props.onLostPointerCapture();
                surface.props.onPointerUp(pointer(200, 200, 0));
                surface.props.onPointerMove({...pointer(200, 200), buttons: 0});
                surface.props.onPointerMove({...pointer(201, 202), buttons: 0});
                assert.deepEqual(received, [
                    {dx: 0, dy: 0, buttons: 1},
                    {dx: 0, dy: 0, buttons: 0},
                    {dx: 1, dy: 2, buttons: 0}
                ]);
            } finally { await act(async () => { renderer.unmount(); }); }
        }));
}

test('the VGA Controller saves its hard-disk image through the rendered Save image action',
    async () => withConsole(async MachineConsole => {
        const downloads = [];
        const bytes = Uint8Array.of(1, 2, 3);
        const oldAnchor = globalThis.HTMLAnchorElement;
        globalThis.HTMLAnchorElement = class Anchor {};
        globalThis.HTMLAnchorElement.prototype.download = '';
        let pending;
        let renderer;
        try {
            window.URL = {
                createObjectURL(blob) { pending = blob; return 'blob:minix-disk'; },
                revokeObjectURL() {}
            };
            window.setTimeout = callback => callback();
            document.body = {appendChild() {}, removeChild() {}};
            document.createElement = () => ({
                click () { downloads.push({name: this.download, blob: pending}); }
            });
            await act(async () => {
                renderer = create(React.createElement(MachineConsole, {
                    widget: {...widget, config: {...widget.config, diskImageFileName: 'minix204-session.img'}},
                    captureDisk: async () => bytes
                }));
            });
            const save = renderer.root.findAllByType('button').find(button => button.children.join('') === 'Save image');
            assert.ok(save);
            await act(async () => { await save.props.onClick(); });
            assert.equal(downloads[0].name, 'minix204-session.img');
            assert.deepEqual(new Uint8Array(await downloads[0].blob.arrayBuffer()), bytes);
        } finally {
            if (renderer) await act(async () => { renderer.unmount(); });
            if (oldAnchor) globalThis.HTMLAnchorElement = oldAnchor;
            else delete globalThis.HTMLAnchorElement;
        }
    }));

test('Spectrum Controller saves .z80 bytes and retires a pending export on machine switch',
    async () => withConsole(async MachineConsole => {
        const downloads = [];
        window.__TAURI__ = {core: {invoke: async (method, args) => {
            if (method === 'is_mobile') return false;
            if (method === 'write_temp_project') downloads.push(args);
            if (method === 'share_file_native') return true;
            return '/tmp/mock-export';
        }}};
        const screen = renderer => renderer.root.findAllByType('button')
            .find(button => button.props.children === 'Save snapshot');
        const bytes = Uint8Array.of(3, 5, 8);
        let renderer;
        let settle;
        const pending = new Promise(resolve => { settle = resolve; });
        try {
            await act(async () => {
                renderer = create(React.createElement(MachineConsole, {
                    widget, locale: 'en', captureSpectrumSnapshot: () => bytes
                }));
            });
            assert.ok(screen(renderer));
            await act(async () => { await screen(renderer).props.onClick(); });
            assert.deepEqual(downloads, [{filename: 'spectrum-session.z80', bytes: [...bytes]}]);

            await act(async () => {
                renderer.update(React.createElement(MachineConsole, {
                    widget, locale: 'en', captureSpectrumSnapshot: () => { throw new Error('Try after reset'); }
                }));
            });
            await act(async () => { await screen(renderer).props.onClick(); });
            assert.equal(renderer.root.findByProps({role: 'alert'}).props.children, 'Try after reset');

            await act(async () => {
                renderer.update(React.createElement(MachineConsole, {
                    widget, locale: 'en', captureSpectrumSnapshot: () => pending
                }));
            });
            let exportRequest;
            await act(async () => { exportRequest = screen(renderer).props.onClick(); });
            assert.equal(screen(renderer).props.disabled, true);
            await act(async () => { renderer.update(React.createElement(MachineConsole, {widget})); });
            await act(async () => { settle(bytes); await exportRequest; });
            assert.equal(screen(renderer), undefined);
            assert.equal(downloads.length, 1);
        } finally { await act(async () => renderer?.unmount()); }
    }));

test('Spectrum Controller skips native sharing when the machine changes during snapshot staging',
    async () => withConsole(async MachineConsole => {
        const commands = [];
        let startWrite;
        let finishWrite;
        const writeStarted = new Promise(resolve => { startWrite = resolve; });
        const pendingWrite = new Promise(resolve => { finishWrite = resolve; });
        window.__TAURI__ = {core: {invoke: async method => {
            commands.push(method);
            if (method === 'write_temp_project') {
                startWrite();
                return pendingWrite;
            }
            return false;
        }}};

        let renderer;
        try {
            await act(async () => {
                renderer = create(React.createElement(MachineConsole, {
                    widget, locale: 'en', captureSpectrumSnapshot: () => Uint8Array.of(3, 5, 8)
                }));
            });
            const save = renderer.root.findAllByType('button').find(button => button.props.children === 'Save snapshot');
            let request;
            await act(async () => {
                request = save.props.onClick();
                await writeStarted;
            });
            await act(async () => { renderer.update(React.createElement(MachineConsole, {widget})); });
            await act(async () => {
                finishWrite('/tmp/mock-export');
                await request;
            });
            assert.deepEqual(commands, ['is_mobile', 'write_temp_project']);
        } finally { await act(async () => renderer?.unmount()); }
    }));

test('the machine screen face shows its face title, keeps the face aspect and draws the full-screen glyph', async () => {
    await withConsole(async MachineConsole => {
        let renderer;
        act(() => {
            renderer = create(React.createElement(MachineConsole, {
                widget: {name: 'Spectrum screen', config: {width: 320, height: 240}, state: {signal: true}},
                title: 'ZX Spectrum', displayAspect: 4 / 3, locale: 'en', isFullScreen: false,
                onToggleFullScreen() {}
            }));
        });
        const header = renderer.root.findByType('header');
        assert.ok(header.findAllByType('span').some(node => node.props.children === 'ZX Spectrum'));
        const canvas = renderer.root.findByProps({'data-testid': 'bw-machine-canvas'});
        assert.match(canvas.props.style.width, /min\(100cqw, 133\.3/);
        const full = renderer.root.findByProps({'data-testid': 'bw-machine-fullscreen'});
        const [glyph, words] = full.findAllByType('span');
        assert.deepEqual([glyph.props['aria-hidden'], glyph.props.children, words.props.children], ['true', '⤢', 'Full screen'],
            'a glyph like the screen face, the words for screen readers and existing checks');
        assert.equal(full.props.style.background, 'transparent');
        act(() => renderer.unmount());
    });
});
for (const [name, modifiers] of [
    ['OS shortcuts', {metaKey: true}],
    ['IME composition', {isComposing: true}],
    ['composition confirmation', {keyCode: 229}]
]) {
    test(`the PC display leaves ${name} to the host without leaving a held guest key`, async () =>
        withConsole(async MachineConsole => {
            const received = [];
            const listeners = new Map();
            window.addEventListener = (name, listener) => listeners.set(name, listener);
            const focused = {};
            const event = (name, extras = {}) => {
                const key = {code: 'KeyA', preventDefault() { this.prevented = true; }, stopPropagation() {}, ...extras};
                listeners.get(name)(key);
                return key.prevented;
            };
            let renderer;
            await act(async () => {
                renderer = create(React.createElement(MachineConsole, {
                    widget, keyboardSet: 'at-set1', keyIn: byte => received.push(byte)
                }), {createNodeMock: element => element.props['data-testid'] === 'bw-machine-console' ? focused : null});
            });
            try {
                document.activeElement = focused;
                assert.equal(event('keydown', modifiers), undefined);
                assert.equal(event('keyup', modifiers), undefined);
                assert.deepEqual(received, []);
                assert.equal(event('keydown'), true);
                event('keyup', modifiers);
                assert.deepEqual(received, [0x1e, 0x9e]);
            } finally { await act(async () => { renderer.unmount(); }); }
        }));
}

for (const [name, exercise] of [
    ['an auxiliary host-only button does not capture the pointer or send a guest packet', (surface, received) => {
        const back = pointer(10, 10, 3);
        surface.props.onPointerDown(back);
        assert.equal(back.prevented, undefined);
        assert.deepEqual(received, []);
    }],
    ['a second pointer cannot move the guest cursor during a captured drag', (surface, received) => {
        surface.props.onPointerDown(pointer(0, 0));
        surface.props.onPointerMove({...pointer(200, 200), pointerId: 8, buttons: 0});
        surface.props.onPointerMove({...pointer(3, 5), buttons: 1});
        assert.deepEqual(received, [{dx: 0, dy: 0, buttons: 1}, {dx: 3, dy: 5, buttons: 1}]);
    }],
    ['cancelling another pointer leaves the held guest button active', (surface, received) => {
        surface.props.onPointerDown(pointer(0, 0));
        surface.props.onPointerUp({...pointer(0, 0), pointerId: 8});
        surface.props.onPointerCancel({...pointer(0, 0), pointerId: 8});
        surface.props.onLostPointerCapture({...pointer(0, 0), pointerId: 8});
        assert.deepEqual(received, [{dx: 0, dy: 0, buttons: 1}]);
        surface.props.onPointerUp(pointer(0, 0));
        assert.deepEqual(received.at(-1), {dx: 0, dy: 0, buttons: 0});
    }],
    ['changing the hovering pointer establishes a fresh relative origin', (surface, received) => {
        surface.props.onPointerMove(pointer(0, 0));
        surface.props.onPointerMove({...pointer(100, 100), pointerId: 8});
        surface.props.onPointerMove({...pointer(104, 97), pointerId: 8});
        assert.deepEqual(received, [{dx: 4, dy: -3, buttons: 0}]);
    }],
    ['non-finite host movement cannot corrupt the PS/2 packet or its next origin', (surface, received) => {
        surface.props.onPointerMove(pointer(1, 1));
        surface.props.onPointerMove(pointer(NaN, 10));
        surface.props.onPointerMove(pointer(5, 6));
        assert.deepEqual(received, [{dx: 4, dy: 5, buttons: 0}]);
    }]
]) {
    test(name, async () => withConsole(async MachineConsole => {
        const received = [];
        let renderer;
        await act(async () => {
            renderer = create(React.createElement(MachineConsole, {widget, mouseIn: packet => received.push(packet)}));
        });
        try {
            const surface = renderer.root.findAllByType('div').find(node => typeof node.props.onPointerMove === 'function');
            exercise(surface, received);
        } finally { await act(async () => { renderer.unmount(); }); }
    }));
}

test('CP/M disk selections stay with their original drive when the picker for the new drive opens',
    async () => withConsole(async MachineConsole => {
        const nodes = [];
        const loaded = [];
        const drive = name => ({open: file => loaded.push([name, file.name])});
        const render = cpmDrive => React.createElement(MachineConsole, {widget, cpmDrive});
        let view;
        await act(async () => { view = create(render(drive('first')), {createNodeMock: element => {
            if (element.props.type !== 'file') return null;
            const input = {click () {}};
            nodes.push(input);
            return input;
        }}); });
        try {
            const open = () => act(() => {
                view.root.findAllByType('button').find(button => button.props.children === 'Open disk').props.onClick();
            });
            open();
            const old = nodes.at(-1);
            act(() => view.update(render(drive('second'))));
            open();
            const change = async (input, name) => {
                input.files = [{name}];
                input.value = name;
                await act(async () => {
                    view.root.findByProps({type: 'file'}).props.onChange({currentTarget: input});
                });
                assert.equal(input.value, '');
            };
            await change(old, 'first.img');
            assert.deepEqual(loaded, []);
            await change(nodes.at(-1), 'second.img');
            assert.deepEqual(loaded, [['second', 'second.img']]);
        } finally { act(() => view.unmount()); }
    }));

test('changing a CP/M drive aborts its pending open even if the snapshot callback stays the same',
    async () => withConsole(async MachineConsole => {
        const pending = Promise.withResolvers();
        let node;
        let signal;
        const captureSpectrumSnapshot = () => Uint8Array.of(1);
        const render = cpmDrive => React.createElement(MachineConsole, {widget, cpmDrive, captureSpectrumSnapshot});
        let view;
        await act(async () => { view = create(render({open (_file, _owns, requestSignal) {
            signal = requestSignal;
            return pending.promise;
        }}), {createNodeMock: element => element.props.type === 'file' ? (node = {click () {}}) : null}); });
        try {
            act(() => {
                view.root.findAllByType('button').find(button => button.props.children === 'Open disk').props.onClick();
                node.files = [{name: 'disk.img'}];
                view.root.findByProps({type: 'file'}).props.onChange({currentTarget: node});
            });
            act(() => view.update(render({open: assert.fail})));
            assert.equal(signal.aborted, true);
            await act(async () => { pending.reject(new Error('retired disk read')); });
            assert.equal(view.root.findAllByProps({role: 'alert'}).length, 0);
        } finally { act(() => view.unmount()); }
    }));
