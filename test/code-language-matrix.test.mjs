import {test} from 'node:test';
import assert from 'node:assert/strict';
import {matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {exportLanguageMatrix, filterLanguageMatrix, languageMatrix, matrixMachineFilter}
    from '../overlay/scratch-gui/src/lib/bw-matrix/language-matrix.js';

const environment = {remoteImages: true, remoteToolchains: true, riscvHosted: true, usbAvailable: true};
const matrix = languageMatrix(environment, 'In-app stage');
const kinds = {browser: 'In app', simulator: 'Simulator', guest: 'Guest OS', export: 'Export', hardware: 'Physical device'};
const filter = scope => filterLanguageMatrix(matrix.rows, scope, kinds);
const row = (machine, language) => matrix.rows.find(entry => entry.machine.id === machine && entry.language.id === language);

test('the matrix projects each real selector profile once and keeps ACK BASIC under BASIC', () => {
    assert.equal(matrix.rows.length, matrix.machines.length * matrix.languages.length);
    assert.ok(!matrix.languages.some(language => language.id === 'ack-basic'));
    assert.equal(matrix.machines[0].label, 'In-app stage');
    for (const entry of matrix.rows) {
        const original = codeLanguageRoutes(entry.language.id, entry.machine.device, environment);
        assert.deepEqual(entry.routes.map(route => route.id), original.map(route => route.id));
        assert.equal(new Set(entry.routes.map(route => route.id)).size, entry.routes.length);
    }
    assert.ok(row('stage', 'basic').routes.some(route => route.id.startsWith('ack:')));
});

test('the selected machine can follow the editor, opt into all machines or recover from a retired ID', () => {
    assert.equal(matrixMachineFilter(matrix.machines, null, 'pico'), 'pico');
    assert.equal(matrixMachineFilter(matrix.machines, null, null), 'stage');
    assert.equal(matrixMachineFilter(matrix.machines, '', 'pico'), '');
    assert.equal(matrixMachineFilter(matrix.machines, 'microbit', 'pico'), 'microbit');
    assert.equal(matrixMachineFilter(matrix.machines, 'retired-machine', 'pico'), '');
    assert.equal(matrixMachineFilter(matrix.machines, null, 'retired-machine'), '');
});

test('profiles can be filtered to just runnable, output-only, unavailable or all pairs', () => {
    const run = filter({status: 'run'});
    const output = filter({status: 'output'});
    const offline = languageMatrix({...environment, remoteToolchains: false}, 'In-app stage');
    const unavailable = filterLanguageMatrix(offline.rows, {status: 'unavailable'}, kinds);
    const all = filter({status: 'all'});
    assert.ok(run.length && output.length && unavailable.length);
    assert.ok(run.every(row => row.routes.every(route => route.available && route.runnable)));
    assert.ok(output.every(row => row.routes.every(route => route.available && !route.runnable)));
    assert.ok(unavailable.every(row => row.routes.every(route => !route.available)));
    assert.ok(filter({status: 'profiles'}).every(row => row.routes.length));
    assert.equal(all.length, matrix.rows.length);
    assert.ok(all.some(row => !row.routes.length));
});

test('search combines machine, language, route and localized kind without including unrelated profiles', () => {
    const found = filter({query: 'microbit   basic   hex', status: 'profiles'});
    assert.equal(found.length, 1);
    assert.equal(found[0].machine.id, 'microbit');
    assert.equal(found[0].language.id, 'basic');
    assert.ok(found[0].routes.every(route => route.label.includes('HEX')));
    assert.equal(filter({machine: 'pico', query: 'microbit basic hex'}).length, 0);
    const guest = filter({query: 'guest OS DPMI', status: 'profiles'});
    assert.ok(guest.length);
    assert.ok(guest.every(row => row.routes.every(route => route.kind === 'guest')));
});

test('the Wasm file is output-only while its matching in-app interpreter can run', () => {
    const available = row('stage', 'basic').routes;
    const wasm = available.find(route => route.id === 'crispbasic-wasm-file');
    assert.equal(wasm?.kind, 'artifact');
    assert.equal(wasm.runnable, false);
    assert.ok(filter({machine: 'stage', language: 'basic', status: 'output'})[0].routes.some(route => route.id === wasm.id));
    assert.ok(!filter({machine: 'stage', language: 'basic', status: 'run'})[0].routes.some(route => route.id === wasm.id));
    assert.ok(available.some(route => route.kind === 'browser' && route.runnable));
});

test('the matrix distinguishes ACK interpreted in app, a guest operating system and a CPU simulator', () => {
    assert.ok(row('stage', 'c').routes.some(route => route.id === 'ack:em22' && route.kind === 'browser'));
    assert.ok(row('stage', 'c').routes.some(route => route.id === 'ack:cpm' && route.kind === 'simulator'));
    assert.ok(row('pdp11-v7', 'c').routes.some(route => route.id === 'ack:pdpv7' && route.kind === 'guest'));
});

test('JSON uses the actual filtered groups, policy and normalized availability fields', () => {
    const filters = {machine: 'stage', language: 'basic', status: 'output', query: 'Wasm graphics'};
    const rows = filter(filters);
    const exported = exportLanguageMatrix(rows, filters, environment);
    assert.equal(exported.schema, 1);
    assert.deepEqual(exported.filters, filters);
    assert.deepEqual(exported.environment, environment);
    assert.equal(exported.pairs.length, 1);
    assert.equal(exported.pairs[0].machine.id, 'stage');
    assert.equal(exported.pairs[0].language.id, 'basic');
    assert.deepEqual(exported.pairs[0].profiles.map(route => route.id), rows[0].routes.map(route => route.id));
    assert.ok(exported.pairs[0].profiles.every(route => route.available && !route.runnable));
});

test('the full Examples library can include ACK BASIC within BASIC without widening the quick profile picker', () => {
    const example = {language: 'ack-basic', machine: 'stage', source: '10 PRINT 42'};
    const basic = {language: 'basic', machine: 'stage'};
    assert.equal(matchesCodeExampleScope(example, basic), false);
    assert.equal(matchesCodeExampleScope(example, {...basic, includeBasicDialects: true}), true);
    assert.equal(matchesCodeExampleScope(example, {...basic, includeBasicDialects: true, machine: 'pico'}), false);
});
