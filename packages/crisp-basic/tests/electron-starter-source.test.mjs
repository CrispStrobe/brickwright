// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import test from 'node:test';
import {prepareSource} from '../src/source.mjs';

const root = new URL('../examples/electron-starter/', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'));
const implemented = ['intro', 'keyboard', 'sketch', 'piano', 'dodgems', 'biorhythms', 'clock', 'gomoku',
    'message', 'patterns', 'marslander', 'bugzap', 'island', 'planets', 'greeter', 'rivergame', 'turtle', 'solver'];

test('starter manifest distinguishes 19 identified names from 18 implemented prototypes', async () => {
    assert.equal(manifest.license, 'BSD-3-Clause');
    assert.deepEqual(manifest.implementation, {
        status: 'functional-prototypes',
        visualFidelity: 'not-original-screen-reproductions'
    });
    const inventory = manifest.historicalInventory;
    assert.equal(inventory.advertisedCount, 19);
    assert.equal(inventory.identifiedCount, 19);
    assert.equal(inventory.implementedCount, 18);
    assert.equal(inventory.mainCount, 15);
    assert.equal(inventory.bookCount, 4);
    assert.equal(inventory.reconciled, true);
    assert.equal(inventory.physicalTapeEditionVerified, false);
    assert.deepEqual(inventory.identifiedButUnimplemented, [
        {id: 'bye', historicalName: 'BYE', group: 'main', status: 'unimplemented'}
    ]);
    const identified = [...manifest.programs, ...inventory.identifiedButUnimplemented];
    assert.equal(identified.length, inventory.identifiedCount);
    assert.equal(new Set(identified.map(p => p.id)).size, inventory.identifiedCount);
    assert.equal(identified.filter(p => p.group === 'main').length, inventory.mainCount);
    assert.equal(identified.filter(p => p.group === 'book').length, inventory.bookCount);
    assert.equal(manifest.programs.length, inventory.implementedCount);
    assert.deepEqual(manifest.programs.map(p => p.id).sort(), implemented.slice().sort());
    assert.deepEqual((await readdir(root)).filter(p => p.endsWith('.bas')).sort(), implemented.map(p => p + '.bas').sort());
    assert.equal(manifest.targets['original-electron'], 'unqualified');
});

for (const program of manifest.programs) test(`${program.id}: source, specification and licence survive source preparation`, async () => {
    assert.equal(program.status, 'implemented');
    assert.equal(program.file, `${program.id}.bas`);
    const source = await readFile(new URL(program.file, root), 'utf8');
    assert.match(source, /^REM SPDX-License-Identifier: BSD-3-Clause\r?\n/);
    assert.match(source, /^PROCmain\r?\nEND$/m);
    assert.match(source, /^DEF PROCmain\b/m);
    assert.ok(prepareSource(source, {filename: program.file}).lines.length > 10);
    assert.ok((await readFile(new URL(program.specification, root), 'utf8')).length > 100);
});
