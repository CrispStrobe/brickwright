// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {SqliteBrowserWorker} from './helpers/sqlite-browser-worker-client.mjs';
import {importPackageSource} from './helpers/package-source.mjs';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {requestSqlite} from '../overlay/scratch-gui/src/lib/bw-lang/sqlite-in-app.js';
import {resolveGuestDownloads} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';
import {readSqliteCode} from '../overlay/scratch-gui/src/lib/bw-machines/sqlite-dos.js';
import {activateConfig} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {runLiveSqlite} from '../overlay/scratch-gui/src/lib/bw-machines/sqlite-live.js';

const appRoot = new URL('../overlay/scratch-gui/', import.meta.url);
const expected = {
    expression: [['42']], strings: [['sensor-A']], values: [['red', '1'], ['green', '2'], ['blue', '3']], where: [['12'], ['19']],
    order: [['21'], ['16']], average: [['3', '12']], group: [['A', '12'], ['B', '7']],
    join: [['heat', '19'], ['light', '24']], case: [['4', 'low'], ['11', 'high']],
    recursive: [['1', '1'], ['2', '4'], ['3', '9'], ['4', '16'], ['5', '25']],
    rank: [['heat', '1'], ['pressure', '1'], ['light', '2']],
    missing: [['fan', 'missing'], ['heat', '18'], ['light', 'missing']]
};
const scope = machine => examplesForCode.filter(example => matchesCodeExampleScope(example, {machine, language: 'sql'}));
const stage = scope('stage');
const dos = scope('i80386');
const worksheet = id => expected[id.replace(/^sql-/, '').replace(/-stage$/, '')];

test('SQL galleries have twelve self-contained worksheets in each exact profile', () => {
    for (const [machine, route, examples] of [[null, 'sqlite-in-app', stage], ['i80386', 'sqlite-dos', dos]]) {
        assert.equal(codeLanguageRoutes('sql', machine)[0].id, route);
        assert.equal(examples.length, 12);
        assert.ok(examples.every(example => example.routes.length === 1 && example.routes[0] === route));
        for (const locale of ['en', 'de']) assert.equal(new Set(examples.map(example => example.title[locale])).size, 12);
    }
    assert.deepEqual(stage.map(example => example.source), dos.map(example => example.source));
});

test('the bundled SQLite WebAssembly worker runs all twelve gallery worksheets', async () => {
    for (const {id, source} of stage) {
        const result = await requestSqlite({operation: 'run', source}, {WorkerImpl: SqliteBrowserWorker, base: appRoot});
        assert.equal(result.tables.length, 1, id);
        assert.deepEqual(result.tables[0].rows, worksheet(id), id);
    }
});

test('the publisher-pinned DOS SQLite guest runs all twelve gallery worksheets',
    {skip: process.env.BW_VERIFY_RETRO_GRAPHICS_GALLERY !== '1' && 'set BW_VERIFY_RETRO_GRAPHICS_GALLERY=1 to run the publisher-pinned DOS SQLite guest'}, async () => {
        const {createDebugTarget, applyMedia} = await importPackageSource('bw-board/index.js');
        const downloads = await resolveGuestDownloads('sqlite-dos', [], {web: true});
        const {config, fetcher} = await readSqliteCode(...downloads).rebuild(dos[0].source);
        const activated = await activateConfig(config, {fetcher});
        const {adapter, target} = await createDebugTarget('i80386', {profile: 'freedos-vga'});
        const machine = adapter.machine;
        const rom = name => readFileSync(new URL(`static/roms/${name}`, appRoot));
        const media = applyMedia({kind: 'i80386', adapter, machine}, {
            floppy: activated.bootMedia.bytes, hdd: activated.media.hdd.bytes,
            bios: rom('free-386-bochs-bios.rom'), 'vga-rom': rom('free-386-vgabios-lgpl.bin')
        });
        assert.deepEqual(media.errors, []);
        machine.reset();
        const screen = () => {
            const bytes = target.readMem('mem', 0xb8000, 4000);
            return Array.from({length: 25}, (_, row) => String.fromCharCode(...bytes.slice(160 * row, 160 * (row + 1))
                .filter((_byte, index) => index % 2 === 0)).trimEnd()).filter(Boolean);
        };
        for (let frame = 0; frame < 1200 && !screen().includes('sqlite>'); frame++) adapter.advanceNs(100_000_000);
        assert.equal(screen().at(-1), 'sqlite>');
        const runner = {readMem: target.readMem.bind(target), keyIn: target.keyIn.bind(target), state: () => ({phase: 'running'})};
        const options = {isCurrent: () => true, delay: async ms => adapter.advanceNs(ms * 1e6), timeoutMs: 5000};
        for (const {id, source} of dos) {
            try {
                await runLiveSqlite(runner, source, options);
            } catch (error) {
                throw new Error(`${id}: ${error.message}\n${screen().join('\n')}`, {cause: error});
            }
            const rows = id === 'sql-average' ? ['3|12.0'] : worksheet(id).map(columns => columns.join('|'));
            assert.deepEqual(screen().slice(-rows.length - 1), [...rows, 'sqlite>'], id);
        }
    });
