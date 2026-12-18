// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import {withCrispBasicCircuitLibraries} from '../overlay/scratch-gui/src/lib/crisplib-basic-library.js';
import {CRISP_CIRCUIT_API} from '../overlay/scratch-gui/src/lib/crisplib-circuit-api.js';
import EXTENSION_MENU_ARGS from '../overlay/scratch-gui/src/lib/extension-menu-table.js';

const ROOT = join(import.meta.dirname, '..');

test('CrispLib BASIC expands REM USE CRISPLIB nrf24 and nrf24l01 alias', () => {
    const expanded = withCrispBasicCircuitLibraries('REM USE CRISPLIB nrf24\nPRINT 1\n');
    assert.match(expanded, /clCircuitSpiReady%=0/);
    assert.match(expanded, /DEF FNclNrf|DEF PROCclNrf/i);
    const viaAlias = withCrispBasicCircuitLibraries('REM USE CRISPLIB nrf24l01\nPRINT 1\n');
    assert.equal(viaAlias, expanded);
});

test('CRISP_CIRCUIT_API exposes nrf24 operations', () => {
    assert.ok(Array.isArray(CRISP_CIRCUIT_API.nrf24), 'nrf24 circuit API present');
    assert.ok(CRISP_CIRCUIT_API.nrf24.length >= 7, 'nrf24 exposes core radio operations');
});

test('devices extension bundle and menu table expose nRF24L01+ radio blocks', () => {
    const src = readFileSync(
        join(ROOT, 'overlay/scratch-vm/src/extensions/crispstrobe/devices/index.js'),
        'utf8'
    );
    for (const op of ['rfchannel', 'rfsend', 'rfsendnoack', 'rflisten', 'rfavailable', 'rfread', 'rfcarrier']) {
        assert.ok(src.includes(`\\"${op}\\"`) || src.includes(`"${op}"`), `devices bundle includes ${op}`);
    }
    assert.equal(EXTENSION_MENU_ARGS.devices_rflisten?.STATE, 'onoffMenu');
});
