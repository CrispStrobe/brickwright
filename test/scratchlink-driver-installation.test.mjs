import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const repo = path.resolve(import.meta.dirname, '..');
const gui = process.env.BW_INTEGRATED_ROOT || path.join(repo, 'packages/scratch-gui');
const installedVm = path.join(gui, 'node_modules/scratch-vm');
const checkedInVm = path.join(repo, 'packages/scratch-vm');
const read = (root, file) => readFileSync(path.join(root, file), 'utf8');

test('Scratch Link driver installation uses the GUI-pinned Scratch VM', () => {
    const guiPackage = JSON.parse(read(repo, 'packages/scratch-gui/package.json'));
    const installedPackage = JSON.parse(read(installedVm, 'package.json'));
    assert.equal(installedPackage.name, 'scratch-vm');
    assert.equal(installedPackage.version, guiPackage.dependencies['scratch-vm']);
});

for (const [device, file] of [
    ['micro:bit driver', 'extensions/scratch3_microbit/index.js'],
    ['EV3 driver', 'extensions/scratch3_ev3/index.js'],
    ['BOOST driver', 'extensions/scratch3_boost/index.js'],
    ['WeDo 2.0 driver', 'extensions/scratch3_wedo2/index.js'],
    ['Go Direct driver', 'extensions/scratch3_gdx_for/index.js'],
    ['shared BLE client', 'io/ble.js'],
    ['shared Classic client', 'io/bt.js'],
    ['shared JSON-RPC client', 'util/jsonrpc.js'],
    ['shared device lifecycle', 'util/scratch-link-device.js']
]) {
    test(`the integrated Scratch VM ships the checked-in ${device}`, () => {
        const source = `src/${file}`;
        // Report the driver path without dumping a full vendored source diff.
        const sameSource = read(installedVm, source) === read(checkedInVm, source);
        assert.ok(sameSource, `${source} differs after VM integration. Run scripts/apply-vm-overlay.mjs.`);
    });
}
