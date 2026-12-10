// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import test from 'node:test';
import {germanStarterSource} from '../scripts/electron-starter-locale.mjs';
import {prepareSource} from '../src/source.mjs';
import {compileSource} from '../src/compiler/index.mjs';

const root = new URL('../examples/electron-starter/', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'));
const implemented = ['intro', 'keyboard', 'sketch', 'piano', 'dodgems', 'biorhythms', 'clock', 'gomoku',
    'message', 'patterns', 'marslander', 'bugzap', 'island', 'planets', 'bye', 'greeter', 'rivergame', 'turtle', 'solver'];

test('starter manifest includes all 19 identified activities', async () => {
    assert.equal(manifest.license, 'BSD-3-Clause');
    assert.deepEqual(manifest.implementation, {
        status: 'functional-prototypes',
        visualFidelity: 'not-original-screen-reproductions'
    });
    const inventory = manifest.historicalInventory;
    assert.equal(inventory.advertisedCount, 19);
    assert.equal(inventory.identifiedCount, 19);
    assert.equal(inventory.implementedCount, 19);
    assert.equal(inventory.mainCount, 15);
    assert.equal(inventory.bookCount, 4);
    assert.equal(inventory.reconciled, true);
    assert.equal(inventory.physicalTapeEditionVerified, false);
    assert.deepEqual(inventory.identifiedButUnimplemented, []);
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

for (const program of manifest.programs.filter(p => p.id !== 'intro')) {
    test(`${program.id}: standalone source still emits for the Brickwright WASM application target`, async () => {
        const source = await readFile(new URL(program.file, root), 'utf8');
        // A dormant CHAIN still causes a compile refusal. Menu return belongs
        // in generated native SDL companions, never these standalone sources.
        assert.doesNotThrow(() => compileSource(source, {filename: program.file, target: 'wasm32-brickwright'}));
    });
}

// Exercise both editions without relying on a native build or generated files.
test('German activities keep standalone WASM emission and the same BASIC statements', async () => {
    const cards = JSON.parse(await readFile(new URL('de/activities.json', root), 'utf8'));
    const skeleton = source => source.replace(/"(?:[^"\r\n]|"")*"/g, '""');
    for (const {id, file} of manifest.programs) {
        const source = await readFile(new URL(file, root), 'utf8');
        const dictionary = JSON.parse(await readFile(new URL(`de/${id}.json`, root), 'utf8'));
        const translated = germanStarterSource(source, id, dictionary, manifest.programs, cards);
        assert.notEqual(translated, source, id);
        assert.equal(skeleton(translated), skeleton(source), id);
        if (id !== 'intro') compileSource(translated, {filename: 'de-' + file, target: 'wasm32-brickwright'});
    }
});
