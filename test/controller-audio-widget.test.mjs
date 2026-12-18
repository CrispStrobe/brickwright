// SPDX-License-Identifier: BSD-3-Clause
// EX-03: live controller audio summary widget for the W65C02 music workstation
// (AY voices + VIA port B) and the host wiring that feeds it.
import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {readFile, unlink, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {ControllerPanel} from 'bw-board/controller.js';
import {controllerFixture} from './helpers/controller-gui-effect.mjs';

const gui = '../overlay/scratch-gui/src/';
const source = name => readFileSync(new URL(`${gui}${name}`, import.meta.url), 'utf8');
const require = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));

test('the music-workstation example ships an audio summary widget in play mode', () => {
    const file = new URL('../overlay/scratch-gui/examples/w65c02-music-workstation/controller.json', import.meta.url);
    const layout = JSON.parse(readFileSync(file, 'utf8'));
    assert.equal(layout.mode, 'play');
    const widget = layout.widgets.find(w => w.type === 'audio');
    assert.ok(widget, 'controller.json declares an audio widget');
    assert.equal(widget.name, 'AY Audio');
    assert.ok(widget.layout.w > 0 && widget.layout.h > 0);
    const panel = ControllerPanel.fromJSON(layout);
    const live = panel.getWidget('AY Audio');
    assert.equal(live.type, 'audio');
    assert.deepEqual(live.state.voices, []);
    assert.equal(live.config.viaB, null);
});

test('the audio face renders the three AY voices and VIA port B marker', async t => {
    const view = source('components/tw-pseudocode/controller-panel-view.jsx');
    const start = view.indexOf('function AudioWidget(');
    const end = view.indexOf('\nfunction WidgetCard(', start);
    assert.ok(start >= 0 && end > start, 'AudioWidget is present in the Controller view');
    const babel = require('@babel/core');
    const react = pathToFileURL(require.resolve('react')).href;
    const snippet = `import React from 'react';\n${view.slice(start, end)}\nexport default AudioWidget;\n`;
    const code = babel.transformSync(snippet, {
        filename: 'AudioWidget.jsx', babelrc: false, configFile: false,
        presets: [[require.resolve('@babel/preset-react'), {runtime: 'classic'}]]
    }).code.replace(/from 'react'/g, `from '${react}'`);
    const target = new URL(`../overlay/scratch-gui/src/components/tw-pseudocode/audio-widget-test-${randomUUID()}.mjs`, import.meta.url);
    await writeFile(target, code);
    t.after(() => unlink(target));
    const AudioWidget = (await import(target.href)).default;
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    let renderer;
    act(() => {
        renderer = create(React.createElement(AudioWidget, {widget: {
            name: 'AY Audio',
            state: {voices: [
                {hz: 440, on: true, vol: 15},
                {hz: 220, on: false, vol: 0},
                {hz: 110, on: false, vol: 0}
            ], viaB: 0x10}
        }}));
    });
    const root = renderer.root.findByProps({'data-testid': 'bw-ctl-audio-AY Audio'});
    const text = node => (typeof node === 'string' ? node : (node.children || []).map(text).join(' '));
    const rendered = text(root);
    assert.match(rendered, /AY-3-8912/);
    assert.match(rendered, /440\s+Hz/);
    assert.match(rendered, /ON/);
    assert.match(rendered, /vol\s+15/);
    assert.match(rendered, /VIA B = \$\s*10/);
    act(() => renderer.unmount());

    // The AY register file renders as two rows of hex bytes.
    act(() => {
        renderer = create(React.createElement(AudioWidget, {widget: {
            name: 'AY Audio',
            state: {voices: [], viaB: 0x55, registers: [71, 0, 0, 0, 0, 0, 0, 62, 15, 0, 0, 0, 0, 0, 0, 0]}
        }}));
    });
    const regs = text(renderer.root.findByProps({'data-testid': 'bw-ctl-audio-AY Audio'}));
    assert.match(regs, /R0\s+47/);
    assert.match(regs, /R7\s+3E/);
    assert.match(regs, /R8\s+0F/);
    assert.match(regs, /R13\s+00/);
    act(() => renderer.unmount());
});

test('the GUI polls voices and VIA B into the declared audio widget and clears on stop/retire', context => {
    const panel = new ControllerPanel();
    panel.addWidget('AY Audio', 'audio');
    const updates = [];
    const original = panel.setAudioState.bind(panel);
    panel.setAudioState = (name, state) => {
        updates.push([name, state]);
        return original(name, state);
    };
    let poll = null;
    const cleared = [];
    const f = controllerFixture(context, {
        panel,
        setInterval: callback => { poll = callback; return 17; },
        clearInterval: id => { cleared.push(id); }
    });
    let voices = [{hz: 440, on: true, vol: 15}];
    let viaB = 0x10;
    let registers = [71, 0, 0, 0, 0, 0, 0, 62, 15, 0, 0, 0, 0, 0, 0, 0];
    const peripheralFn = kind => kind === 'via' ? {portB: viaB} : kind === 'psg8912' ? {registers} : null;
    f.startAudio({audioFn: () => voices, peripheralFn});
    assert.equal(updates.length, 1, 'poll runs immediately when playback starts');
    assert.deepEqual(updates[0][1], {voices, viaB: 0x10, registers});
    assert.equal(panel.getWidget('AY Audio').state.viaB, 0x10);
    assert.equal(panel.getWidget('AY Audio').state.registers[8], 15);
    assert.equal(panel.getValue('AY Audio'), 440);

    voices = [{hz: 568, on: true, vol: 15}];
    viaB = 0x12;
    registers = registers.with(8, 12);
    assert.equal(typeof poll, 'function');
    poll();
    assert.equal(updates.length, 2);
    assert.equal(panel.getWidget('AY Audio').state.viaB, 0x12);
    assert.equal(panel.getWidget('AY Audio').state.registers[8], 12);
    assert.equal(panel.getValue('AY Audio'), 568);

    f.window.bwStopMachineAudio();
    assert.deepEqual(cleared, [17]);
    assert.ok(f.stops.includes('audio'));
    f.startAudio({audioFn: () => [], readViaFn: () => 0x55});
    assert.deepEqual(cleared, [17], 'a new start clears the previous meter');
    f.unmount();
    assert.equal(cleared.length, 2, 'retiring the Controller clears the active meter');
});

test('the debug boot path feeds the audio face through passive peripheral snapshots', () => {
    const debug = source('components/tw-pseudocode/debug-panel.jsx');
    assert.match(debug, /window\.bwPlayMachineAudio\(\{audioFn: \(\) => runner\.audio\(\), peripheralFn: audioPeripheral\}\)/);
    assert.match(debug, /runner\.peripheralState\(kind\)/);
    const runner = source('lib/bw-debug/debug-runner.js');
    assert.match(runner, /peripheralState: kind => \(target && typeof target\.peripheralState === 'function'/);

    const view = source('components/tw-pseudocode/controller-panel-view.jsx');
    assert.match(view, /audio: \[\],/);
    assert.match(view, /'voices', 'viaB', 'registers'/);
    assert.match(view, /data-audio-regs/);
    assert.match(view, /\{widget\.type === 'audio' && \(\s*<AudioWidget widget=\{widget\} \/>/);
    const app = source('components/gui/gui.jsx');
    assert.match(app, /const audioWidget = p\.widget && typeof p\.widget\.name === 'string'/);
    assert.match(app, /const peripheralFn = typeof p\.peripheralFn === 'function' \? p\.peripheralFn : null;/);
    assert.match(app, /controllerPanel\.setAudioState\(audioWidget\.name, \{voices, viaB, registers\}\)/);
    assert.match(app, /if \(previousMeter != null && typeof clearInterval === 'function'\) clearInterval\(previousMeter\)/);
});

test('overlay and packaged GUI copies of the audio widget wiring stay identical', () => {
    for (const name of [
        'components/tw-pseudocode/controller-panel-view.jsx',
        'components/tw-pseudocode/debug-panel.jsx',
        'components/gui/gui.jsx',
        'lib/bw-debug/debug-runner.js'
    ]) {
        assert.equal(source(name),
            readFileSync(new URL(`../packages/scratch-gui/src/${name}`, import.meta.url), 'utf8'),
            `${name} must be synced from overlay/scratch-gui`);
    }
});
