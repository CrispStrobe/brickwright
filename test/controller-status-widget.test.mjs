// SPDX-License-Identifier: BSD-3-Clause
// EX-03: live machine-status widget (CRTC geometry/registers, PS/2 capture
// byte) rendered in the Controller and fed by the debug boot path.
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

test('the Z80 terminal and music-workstation examples ship live status widgets', () => {
    for (const [example, name] of [
        ['z80-text-terminal', 'Machine Status'],
        ['w65c02-music-workstation', 'VIA Status']
    ]) {
        const file = new URL(`../overlay/scratch-gui/examples/${example}/controller.json`, import.meta.url);
        const layout = JSON.parse(readFileSync(file, 'utf8'));
        assert.equal(layout.mode, 'play');
        const widget = layout.widgets.find(w => w.type === 'status');
        assert.ok(widget, `${example}: controller.json declares a status widget`);
        assert.equal(widget.name, name);
        assert.ok(widget.layout.w > 0 && widget.layout.h > 0);
        const panel = ControllerPanel.fromJSON(layout);
        const live = panel.getWidget(name);
        assert.equal(live.type, 'status');
        assert.deepEqual(live.state.lines, []);
    }
});

test('the status face renders title and live status lines', async t => {
    const view = source('components/tw-pseudocode/controller-panel-view.jsx');
    const start = view.indexOf('function StatusWidget(');
    const end = view.indexOf('\nfunction WidgetCard(', start);
    assert.ok(start >= 0 && end > start, 'StatusWidget is present in the Controller view');
    const babel = require('@babel/core');
    const react = pathToFileURL(require.resolve('react')).href;
    const snippet = `import React from 'react';\n${view.slice(start, end)}\nexport default StatusWidget;\n`;
    const code = babel.transformSync(snippet, {
        filename: 'StatusWidget.jsx', babelrc: false, configFile: false,
        presets: [[require.resolve('@babel/preset-react'), {runtime: 'classic'}]]
    }).code.replace(/from 'react'/g, `from '${react}'`);
    const target = new URL(`../overlay/scratch-gui/src/components/tw-pseudocode/status-widget-test-${randomUUID()}.mjs`, import.meta.url);
    await writeFile(target, code);
    t.after(() => unlink(target));
    const StatusWidget = (await import(target.href)).default;
    const {create, act} = require('react-test-renderer');
    const React = require('react');
    let renderer;
    act(() => {
        renderer = create(React.createElement(StatusWidget, {widget: {
            name: 'Machine Status',
            config: {title: 'Z80 bench'},
            state: {lines: ['CRTC 40×25 · 8px', 'PS/2 byte: $32']}
        }}));
    });
    const root = renderer.root.findByProps({'data-testid': 'bw-ctl-status-Machine Status'});
    assert.equal(root.props['data-status-lines'], 'CRTC 40×25 · 8px\nPS/2 byte: $32');
    const text = node => (typeof node === 'string' ? node : (node.children || []).map(text).join(' '));
    assert.match(text(root), /Z80 bench/);
    assert.match(text(root), /CRTC 40×25/);
    assert.match(text(root), /\$32/);
    act(() => renderer.unmount());
});

test('the GUI polls status lines into the declared status widget and clears on stop/retire', context => {
    const panel = new ControllerPanel();
    panel.addWidget('Machine Status', 'status', {title: 'Z80 bench'});
    const updates = [];
    const original = panel.setStatusState.bind(panel);
    panel.setStatusState = (name, state) => {
        updates.push([name, state]);
        return original(name, state);
    };
    let poll = null;
    const cleared = [];
    const f = controllerFixture(context, {
        panel,
        setInterval: callback => { poll = callback; return 23; },
        clearInterval: id => { cleared.push(id); }
    });
    let lines = ['CRTC 40×25 · 8px', 'PS/2 byte: $00'];
    f.startStatus({linesFn: () => ({title: 'Machine status', lines})});
    assert.equal(updates.length, 1, 'poll runs immediately when status starts');
    assert.deepEqual(updates[0][1], {title: 'Machine status', lines});
    assert.equal(panel.getWidget('Machine Status').state.title, 'Machine status');
    lines = ['CRTC 40×25 · 8px', 'PS/2 byte: $32'];
    assert.equal(typeof poll, 'function');
    poll();
    assert.equal(updates.length, 2);
    assert.deepEqual(panel.getWidget('Machine Status').state.lines, lines);

    f.window.bwStopMachineStatus();
    assert.deepEqual(cleared, [23]);
    f.startStatus({linesFn: () => ({lines: ['x']})});
    assert.deepEqual(cleared, [23], 'a new start clears the previous meter');
    f.unmount();
    assert.equal(cleared.length, 2, 'retiring the Controller clears the active meter');
});

test('the debug boot path feeds status from passive Z80 peripheral snapshots', () => {
    const debug = source('components/tw-pseudocode/debug-panel.jsx');
    assert.match(debug, /const via = runner\.peripheralState\('via'\);/);
    assert.match(debug, /VIA A keys = \$\{hex\(via\.portA\)\}/);
    assert.match(debug, /const crtc = runner\.peripheralState\('crtc'\);/);
    assert.match(debug, /const ps2 = runner\.peripheralState\('ps2'\);/);
    assert.match(debug, /window\.bwMirrorMachineStatus\(\{linesFn: statusState\}\)/);
    const view = source('components/tw-pseudocode/controller-panel-view.jsx');
    assert.match(view, /status: \[\{ key: 'title', kind: 'text', label: 'title' \}\],/);
    assert.match(view, /'registers', 'lines'/);
    assert.match(view, /\{widget\.type === 'status' && \(\s*<StatusWidget widget=\{widget\} \/>/);
    const app = source('components/gui/gui.jsx');
    assert.match(app, /window\.bwMirrorMachineStatus = payload => startStatus\(payload\);/);
    assert.match(app, /controllerPanel\.setStatusState\(statusWidget\.name, \{/);
    assert.match(app, /const previousStatusMeter = statusMeter;/);
});

test('overlay and packaged GUI copies of status widget wiring stay identical', () => {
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
