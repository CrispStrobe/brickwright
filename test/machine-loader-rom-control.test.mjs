import {importPackageSource, packageSourceFile} from './helpers/package-source.mjs';
/** P6a: the existing UI route can put an 8086 fixture behind Machine Loader. */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFileSync} from 'node:fs';
import {SOURCE, REPO} from './helpers/bw-integrated.mjs';
import {
    require8086OnBoard,
    requireTimerdemoDelivery
} from '../scripts/verify-machine-loader-rom-control.mjs';

import {selectRightPaneView} from '../scripts/lib/right-pane-view.mjs';

const fixture = JSON.parse(readFileSync(path.join(REPO, 'test/fixtures/reseat/e4-reseated-8086.json'), 'utf8'));
const {extract8086Machine} = await importPackageSource('bw-board/i8086-extract.js');

test('the uploaded fixture is a complete extractable 8086 machine', () => {
    const result = extract8086Machine(fixture);
    assert.equal(result.ok, true, (result.reasons || []).join('; '));
    assert.ok(fixture.parts.some(part => part.kind === 'i8086'), 'fixture lost the CPU that exposes Machine Loader');
    assert.ok(result.chips.some(chip => chip.kind === 'ppi'), 'fixture lost its programmable 8255');
    assert.equal(require8086OnBoard(fixture), true);

    const withoutCpu = structuredClone(fixture);
    withoutCpu.parts = withoutCpu.parts.filter(part => part.kind !== 'i8086');
    assert.equal(extract8086Machine(withoutCpu).ok, false,
        'mutation without the CPU still extracted, so the fixture no longer proves the loader precondition');
    assert.throws(() => require8086OnBoard(withoutCpu), /no 8086 on the board/);
});

test('the real File menu route and timerdemo dispatch seam remain connected', () => {
    const menu = readFileSync(path.join(SOURCE, 'src/components/menu-bar/menu-bar.jsx'), 'utf8');
    const designer = readFileSync(packageSourceFile('bw-circuit-ui/components/CircuitDesigner.jsx'), 'utf8');
    const panel = readFileSync(path.join(SOURCE, 'src/components/tw-pseudocode/debug-panel.jsx'), 'utf8');

    assert.match(menu, /CustomEvent\('bw-circuit-file', \{detail: \{action: 'load'\}\}\)/,
        'File > Open circuit no longer emits the load action used by the gate');
    // bw-circuit-ui 8e66977 (pinned via 9eda735d): the menu load goes through handleFileLoad, which is
    // handleLoad plus the host's onCircuitFileLoaded notification.
    assert.match(designer, /action === 'load'[\s\S]*?input\.type = 'file'[\s\S]*?handleFileLoad\(JSON\.parse/,
        'Circuit Designer no longer turns the menu action into a JSON circuit load');
    assert.match(designer, /const handleFileLoad = useCallback\(data => \{\s*const loaded = handleLoad\(data\);/,
        'the menu file load no longer reaches the designer circuit load');
    assert.match(designer, /id: 'timerdemo'[\s\S]*?rom: 'i8086-timer-demo\.bin'[\s\S]*?profile: 'timerdemo'/,
        'the landed timerdemo test id no longer describes the expected ROM/profile');
    assert.match(designer, /CustomEvent\('bw-machine-media-load'/,
        'Machine Loader no longer dispatches its public media event');
    assert.match(panel, /addEventListener\('bw-machine-media-load', this\._onMediaLoad\)/,
        'the debugger no longer consumes Machine Loader media');
    // Start goes through _startRunner (start ownership, #2450), which awaits runner.start.
    assert.match(panel, /async _onMediaLoad[\s\S]*?await this\._startRunner\(runner, /,
        'the debugger consumer no longer creates and starts the media-backed runner');
});

test('the shared success verdict fails closed and names the missing preset', () => {
    const good = {status: 200, event: {profile: 'timerdemo', name: 'i8086-timer-demo.bin',
        kind: 'i8086', slotId: 'rom', byteLength: 32768, romAt: 0xf8000}, panelState: 'empty'};
    assert.equal(requireTimerdemoDelivery(good), true);
    assert.throws(() => requireTimerdemoDelivery({...good, status: 404, event: null}),
        /timerdemo preset fetch failed: HTTP 404/);
    assert.throws(() => requireTimerdemoDelivery({...good, event: {...good.event, romAt: 0xf0000}}),
        /does not reach the 8086 reset vector/);
    assert.throws(() => requireTimerdemoDelivery({...good, panelState: 'none'}),
        /did not reach an empty debugger collector: no collector/);
});

for (const compact of [false, true]) {
    test(`the ${compact ? 'compact' : 'wide'} Stage header selects its actual Debugger control`, async () => {
        const calls = [];
        const button = {click: async () => calls.push('debugger button')};
        const picker = {
            or: alternative => {
                assert.equal(alternative, button);
                return {first: () => ({waitFor: async () => calls.push('header ready')})};
            },
            isVisible: async () => compact,
            selectOption: async options => {
                assert.deepEqual(options, {label: 'Debugger'});
                calls.push('debugger option');
            }
        };
        const pane = {
            getByTestId: id => {
                assert.equal(id, 'bw-right-pane-view');
                return picker;
            },
            getByRole: (role, options) => {
                assert.equal(role, 'button');
                assert.deepEqual(options, {name: 'Debugger', exact: true});
                return button;
            }
        };
        await selectRightPaneView({locator: selector => {
            assert.equal(selector, '[data-right-pane]');
            return pane;
        }}, 'Debugger');
        assert.deepEqual(calls, ['header ready', compact ? 'debugger option' : 'debugger button']);
    });
}
