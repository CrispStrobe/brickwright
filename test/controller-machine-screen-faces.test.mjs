// SPDX-License-Identifier: BSD-3-Clause
// Machine screens mirrored from a runner's video() (ZX Spectrum, the PC/DOS
// benches, CP/M TMS9918, LabWired displays), CPCBasic and the Z80 bench's
// BBC BASIC now show in the Controller's screen faces, laid out among the other
// widgets instead of taking over the panel.
import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {readFile, unlink, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {ControllerPanel} from 'bw-board/controller.js';
import {addScreenFace, isAceKimFace, isSerialFace, MACHINE_SCREEN_FACES, machineScreenAspect, machineScreenFace,
    machineScreenFaceLabel, placeClear, placeMachineScreen, SCREEN_WIDGET_HEIGHT}
    from '../overlay/scratch-gui/src/lib/controller-machine-faces.js';
import {createDisplayStore} from '../overlay/scratch-gui/src/lib/screen-session.js';
import {createKeyboardSteer} from '../overlay/scratch-gui/src/lib/bw-machines/keyboard-steer.js';
import {createMachineVideoMirror} from '../overlay/scratch-gui/src/lib/bw-machines/video-mirror.js';

const gui = '../overlay/scratch-gui/src/';
const source = name => readFileSync(new URL(`${gui}${name}`, import.meta.url), 'utf8');
const require = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));

test('a mirror payload names its face; aspect and label follow the face unless the widget declares one', () => {
    assert.deepEqual(Object.keys(MACHINE_SCREEN_FACES), ['zx', 'pc', 'tms9918']);
    assert.equal(machineScreenFace({face: 'pc', keyboardSet: 'at-set1'}), 'pc');
    assert.equal(machineScreenFace({keyboardSet: 'spectrum'}), 'zx');
    assert.equal(machineScreenFace({keyboardSet: 'xt-set1'}), null, 'a keyboard set alone does not make a PC');
    assert.equal(machineScreenFace({face: 'cpc'}), null, 'CPC/C64 are frame-channel faces');
    assert.equal(machineScreenAspect({config: {}}, 'tms9918'), 4 / 3);
    assert.equal(machineScreenAspect({config: {displayAspect: 1.6}}, 'pc'), 1.6);
    assert.equal(machineScreenAspect({config: {}}, null), null, 'a LabWired display keeps its own shape');
    assert.equal(machineScreenFaceLabel('pc', 'de'), 'PC-Bildschirm');
});

test('a new machine screen takes the screen slot or goes below the widgets; a new keyboard moves clear', () => {
    const panel = new ControllerPanel();
    panel.addWidget('PC GPIO', 'bargraph', {}, {x: 8, y: 8});
    panel.addWidget('PC switch', 'button', {}, {x: 8, y: 104});
    const screen = panel.addWidget('PC screen', 'simplevga', {width: 640, height: 400});
    placeMachineScreen(panel, screen);
    assert.deepEqual([screen.layout.x, screen.layout.y, screen.layout.h], [8, 104 + 180 + 16, SCREEN_WIDGET_HEIGHT]);
    const keyboard = panel.addWidget('PC keyboard', 'keyboard', {}, {x: 8, y: 8, w: 266});
    placeClear(panel, keyboard);
    assert.equal(keyboard.layout.y, screen.layout.y + SCREEN_WIDGET_HEIGHT + 16);
    const apart = panel.addWidget('far', 'button', {}, {x: 900, y: 8});
    placeClear(panel, apart);
    assert.equal(apart.layout.y, 8, 'a widget that overlaps nothing stays');

    const slotted = new ControllerPanel();
    const cpc = addScreenFace(slotted, 'cpc');
    slotted.setWidgetLayout(cpc.name, {x: 20, y: 40, w: 500, h: 300});
    const zx = slotted.addWidget('Spectrum', 'simplevga');
    placeMachineScreen(slotted, zx);
    assert.deepEqual([zx.layout.x, zx.layout.y, zx.layout.w, zx.layout.h], [20, 40, 500, 300],
        'only one screen runs at a time: it takes the laid-out screen slot');
    const alone = new ControllerPanel();
    const lone = alone.addWidget('display', 'simplevga');
    placeMachineScreen(alone, lone);
    assert.deepEqual([lone.layout.x, lone.layout.y, lone.layout.h], [8, 8, SCREEN_WIDGET_HEIGHT],
        'alone at the default slot it fills the panel (fitCanvas)');
});

test('the mirrored machine screen is a face among the widgets, full screen on its own, with no Screen/Widgets switch', () => {
    const view = source('components/tw-pseudocode/controller-panel-view.jsx');
    assert.doesNotMatch(view, /<option value="screen">Screen<\/option>/);
    assert.doesNotMatch(view, /machineWidget/);
    assert.match(view, /\{w === screen \? \(\s*<section aria-label=\{w\.layout\.label \|\| w\.name\}\s*data-testid=\{`bw-screen-face-\$\{this\.props\.machineConsole\.face \|\| 'machine'\}`\}/);
    assert.match(view, /<MachineConsole widget=\{w\}/);
    // Regression (browser): the screen is a `simplevga` widget; laid out as a card it was
    // measured at its natural size and scaled to the box, collapsing to a 139 px sliver
    // with a zero-height canvas. As a face it fills its box like the `machine` faces.
    assert.match(view, /const machine = widget\.type === 'machine' \|\| face;/);
    assert.match(view, /widget=\{w\}\s*face=\{w === screen\}/);
    const widgetStart = view.indexOf('function PositionedWidget(');
    const widgetEnd = view.indexOf('function WidgetInspector(', widgetStart);
    const positioned = view.slice(widgetStart, widgetEnd);
    const scaleStart = positioned.search(/\n    (?:const|let) sx = /);
    const scaleEnd = positioned.indexOf('\n    const begin = ', scaleStart);
    assert.ok(widgetStart >= 0 && widgetEnd > widgetStart && scaleStart >= 0 && scaleEnd > scaleStart);
    const measure = new Function('machine', 'widget', 'L', 'natural',
        `${positioned.slice(scaleStart, scaleEnd)} return [sx, sy];`);
    const widget = {type: 'simplevga'};
    const layout = {w: 500, h: 300};
    const natural = {w: 640, h: 400};
    assert.deepEqual(measure(true, widget, layout, natural), [1, 1], 'faces keep their own scale');
    assert.deepEqual(measure(false, widget, layout, natural), [500 / 640, 300 / 400], 'cards fit their slots');
    assert.match(positioned, /width: machine \? '100%' : [^,]+, height: machine \? '100%' : undefined/);
    const start = view.indexOf('        const consoleWidget =');
    const end = view.indexOf('        const toggleMachineFullScreen =', start);
    assert.ok(start > 0 && end > start);
    const surfaces = new Function('mode', 'widgets', 'hasSimulator', 'chip8Widget', 'screenWidget', 'aceKimMachine',
        'isSerialFace', 'isAceKimFace',
        `${view.slice(start, end)} return {screen, immersiveWidget, machineFullScreen};`);
    const display = {name: 'PC screen', type: 'simplevga'};
    const keyboard = {name: 'PC keyboard', type: 'keyboard'};
    const run = (props, mode = 'play', widgets = [display, keyboard]) => surfaces.call({props, state: {}}, mode, widgets,
        false, null, null, null, isSerialFace, isAceKimFace);
    const console = {widget: display, face: 'pc'};
    assert.deepEqual(run({machineConsole: console}), {screen: display, immersiveWidget: null, machineFullScreen: false},
        'the keyboard and the screen are both laid out');
    assert.deepEqual(run({machineConsole: console, isFullScreen: true}),
        {screen: display, immersiveWidget: display, machineFullScreen: true});
    assert.equal(run({machineConsole: console}, 'edit').screen, null, 'edit mode lays the widget out as a VGA card');
});

test('gui places a screen the mirror creates and keeps a new keyboard clear of it; runs name their faces', () => {
    const app = source('components/gui/gui.jsx');
    const start = app.slice(app.indexOf('        const start = payload => {'), app.indexOf('        const onStart = e => start'));
    assert.match(start, /setScreenSession\(null\)/, 'a machine screen unbinds a CPC/C64 face');
    assert.match(start, /placeMachineScreen\(controllerPanel, mirror\.widget\)/);
    assert.match(start, /setMachineConsole\(\{widget: mirror\.widget, face,/);
    const debug = source('components/tw-pseudocode/debug-panel.jsx');
    assert.match(debug, /face: spectrum \? 'zx' : \['i8086', 'i80286', 'i80386'\]\.includes\(nextKind\) \? 'pc' :\s*machinePreset === 'CPM64K_TMS9918' \? 'tms9918' : undefined/);
    assert.match(debug, /\.\.\.\(keyboardSet \? \{face: 'pc'\} : \{\}\)/, 'LabWired PC screens');
});

test('GUI auto-places the actual guest screen and keyboard when their names are already taken', () => {
    const app = source('components/gui/gui.jsx');
    const methods = app.slice(app.indexOf('        const startKbd = payload => {'),
        app.indexOf('        const onStart = e => start'));
    const panel = new ControllerPanel();
    const savedScreenName = panel.addWidget('PC screen', 'button', {}, {x: 8, y: 8, h: 90});
    const savedKeyboardName = panel.addWidget('PC keyboard', 'button', {}, {x: 8, y: 114, h: 90});
    const args = ['controllerPanel', 'createKeyboardSteer', 'createMachineVideoMirror',
        'placeClear', 'placeMachineScreen', 'machineScreenFace', 'setMachineConsole',
        'setScreenSession', 'setCodeDisplay', 'stop', 'stopKbd', 'current'];
    const make = new Function(...args, `let steer, mirror; ${methods}
        return {start, startKbd, close: () => {steer?.stop(); mirror?.stop();}};`);
    const schedule = () => 1;
    const cancel = () => {};
    let activeScreen;
    const gui = make(panel, opts => createKeyboardSteer({...opts, schedule, cancel}),
        opts => createMachineVideoMirror({...opts, schedule, cancel}), placeClear, placeMachineScreen,
        machineScreenFace, console => { activeScreen = console.widget; }, () => {}, () => {}, () => {}, () => {}, () => true);

    try {
        gui.start({name: 'PC screen', videoFn: () => null, focusController: false});
        assert.equal(activeScreen.name, 'PC screen (2)');
        assert.equal(activeScreen.layout.y, 220);
        gui.startKbd({name: 'PC keyboard', keyInFn () {}});
        const keyboard = panel.getWidget('PC keyboard (2)');
        assert.equal(keyboard?.type, 'keyboard');
        assert.equal(keyboard.layout.y, activeScreen.layout.y + activeScreen.layout.h + 16);
    } finally { gui.close(); }
    assert.equal(panel.getWidget('PC screen'), savedScreenName);
    assert.equal(panel.getWidget('PC keyboard'), savedKeyboardName);
    assert.equal(panel.getWidget('PC screen (2)'), null);
    assert.equal(panel.getWidget('PC keyboard (2)'), null);
});

test('CPCBasic draws into the CPC face and the Z80 bench BBC BASIC into the code-screen face', () => {
    const editor = source('components/tw-pseudocode/pseudocode-importer.jsx');
    const cpcbasic = editor.slice(editor.indexOf("        if (profile === 'cpcbasic') {"), editor.indexOf('        if (selection.openSe)'));
    assert.match(cpcbasic, /window\.bwMountScreenSession\?\.\(\{\s*face: 'cpc'/);
    assert.match(cpcbasic, /if \(release\) frames\.publish\(cpcFrame\);\s*else this\.setState\(\(\) => this\.ownsCodeConsole\(request\) \? \{cpcFrame\} : null\);/);
    // The screen outlives the program (#2647 kept the frame, B1): release only
    // when nothing was drawn, and only for the run that still owns it.
    assert.match(cpcbasic, /\.finally\(\(\) => \{\s*if \(release && this\._retroScreenRelease === release && !frames\.latest\) this\.closeRetroScreen\(\);/);
    assert.match(editor, /closeRetroScreen \(\) \{\s*const release = this\._retroScreenRelease;/);
    // The PicoBB terminal reached this branch with #2648: isBbc also covers pico.
    const bbc = editor.slice(editor.indexOf('            const isBbc = profile === \'bbc\' || Boolean(pico);'), editor.indexOf('    // Fetch examples/index.json once'));
    assert.match(bbc, /bwMountCodeDisplay\?\.\(\{vdu: true, output: '', inputMethod: null,/);
    assert.match(bbc, /keyDown: key => live\.keyDown\(key\), keyUp: key => live\.keyUp\(key\)/);
    assert.match(bbc, /display\?\.update\(\{output: runner\.programRaw, inputMethod: runner\.inputMethod\}\)/);
    assert.match(bbc, /display \? \{maxSteps: Infinity, interactive: true\}/);
});

async function loadFace (t) {
    const babel = require('@babel/core');
    const react = pathToFileURL(require.resolve('react')).href;
    const dir = new URL(`${gui}components/tw-pseudocode/`, import.meta.url);
    const compiled = [];
    let href;
    for (const name of ['machine-momentary-button.jsx', 'screen-face.jsx', 'code-screen-face.jsx']) {
        const text = await readFile(new URL(name, dir), 'utf8');
        let code = babel.transformSync(text.replace(/from 'react'/g, `from '${react}'`), {
            filename: name, babelrc: false, configFile: false,
            presets: [[require.resolve('@babel/preset-react'), {runtime: 'classic'}]]
        }).code;
        for (const [local, url] of compiled) code = code.replaceAll(`'./${local}'`, `'${url}'`);
        const target = new URL(`./${name.replace('.jsx', '')}-mstest-${randomUUID()}.mjs`, dir);
        await writeFile(target, code);
        t.after(() => unlink(target));
        compiled.push([name, target.href]);
        href = target.href;
    }
    return (await import(href)).default;
}

test('the code-screen face forwards held keys for INKEY(-n) and shows a note when the program runs elsewhere', async t => {
    const CodeScreenFace = await loadFace(t);
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    const events = [];
    const store = createDisplayStore({vdu: true, output: '', title: 'BBC BASIC (Z80)', keyboard: {
        sendKey: bytes => events.push(['key', bytes]), sendLine () {},
        keyDown: key => events.push(['down', key]), keyUp: key => events.push(['up', key])}});
    const faceNode = {focus () {}, contains: () => false};
    let renderer;
    act(() => {
        renderer = create(React.createElement(CodeScreenFace, {display: {store, owner: {}}, mode: 'play', locale: 'en'}),
            {createNodeMock: element => element.props['data-testid'] === 'bw-screen-face' ? faceNode : {focus () {}}});
    });
    const face = renderer.root.findByProps({'data-testid': 'bw-screen-face'});
    face.props.onKeyDown({key: 'z', target: faceNode, preventDefault () {}});
    face.props.onKeyUp({key: 'z', target: faceNode, preventDefault () {}});
    assert.deepEqual(events, [['down', 'z'], ['key', 'z'], ['up', 'z']]);
    act(() => renderer.unmount());

    const noted = createDisplayStore({note: 'The program runs in its own window.'});
    act(() => { renderer = create(React.createElement(CodeScreenFace, {display: {store: noted, owner: {}}, mode: 'play'})); });
    assert.equal(renderer.root.findByProps({'data-testid': 'bw-screen-face-note'}).props.children,
        'The program runs in its own window.');
    act(() => renderer.unmount());
});
