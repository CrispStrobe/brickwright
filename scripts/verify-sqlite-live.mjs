// SPDX-License-Identifier: BSD-3-Clause
// Headless proof using the exact package downloads and 386 media attachment.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createDebugTarget, applyMedia} from 'bw-board';
import {resolveGuestDownloads} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';
import {createSqliteMachine, exportSqliteWorksheet, sqliteSandboxWorksheet, sqliteWorksheet} from '../overlay/scratch-gui/src/lib/bw-machines/sqlite-dos.js';
import {activateConfig} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {readDosFloppyFiles} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';
import {runLiveSqlite} from '../overlay/scratch-gui/src/lib/bw-machines/sqlite-live.js';
import {requestSqlite} from '../overlay/scratch-gui/src/lib/bw-lang/sqlite-in-app.js';
import {SqliteBrowserWorker} from '../test/helpers/sqlite-browser-worker-client.mjs';

const workerOptions = {WorkerImpl: SqliteBrowserWorker, base: new URL('../overlay/scratch-gui/', import.meta.url)};
const startingDatabase = await requestSqlite({operation: 'run', source: sqliteSandboxWorksheet}, workerOptions);
const [floppy, archive, extender, x87] = await resolveGuestDownloads('sqlite-dos', [], {web: true});
console.log('Verified all four pinned Media Lab downloads.');
const {config, fetcher} = await createSqliteMachine(floppy, undefined, archive, extender, x87, new Blob([startingDatabase.database]));
const activated = await activateConfig(config, {fetcher});
console.log('Constructed the production SQLite guest.');
const {adapter, target} = await createDebugTarget('i80386', {profile: 'freedos-vga'});
const machine = adapter.machine;
const rom = async name => new Uint8Array(await readFile(new URL(`../overlay/scratch-gui/static/roms/${name}`, import.meta.url)));
const applied = applyMedia({kind:'i80386', adapter, machine}, {
    floppy: activated.bootMedia.bytes, hdd: activated.media.hdd.bytes,
    bios: await rom('free-386-bochs-bios.rom'), 'vga-rom': await rom('free-386-vgabios-lgpl.bin')
});
assert.deepEqual(applied.errors, []);
machine.reset();
const screen = () => {
    const bytes = target.readMem('mem',0xb8000,4000);
    return Array.from({length:25}, (_,i) => String.fromCharCode(...bytes.slice(160*i,160*(i+1)).filter((_,j)=>!(j%2))).trimEnd()).join('\n');
};
for (let i=0; i<1200 && !screen().includes('sqlite>'); i++) {
    adapter.advanceNs(100_000_000);
}
assert.match(screen(), /heat\|19\nlight\|54[\s\S]*sqlite>/);
const runner = {readMem:target.readMem.bind(target), keyIn:target.keyIn.bind(target), state:()=>({phase:'running'})};
const opts = {isCurrent:()=>true, delay: async ms=>adapter.advanceNs(ms*1e6), timeoutMs:5000};
await runLiveSqlite(runner, 'UPDATE readings SET value=37 WHERE id=2;\nSELECT sum(value)\nFROM readings WHERE sensor=\'light\';', opts);
assert.match(screen(), /^61$/m);
await runLiveSqlite(runner, 'SELECT value FROM readings WHERE id=2;', opts);
assert.match(screen(), /^37$/m);
await runLiveSqlite(runner, 'SELECT\n\n.5 AS half;\r\n \r\n', opts);
assert.match(screen(), /^0\.5$/m);
const image = adapter.captureFloppy();
const worksheet = 'SELECT value FROM readings WHERE id=2;';
const read = (disk, name) => readDosFloppyFiles(disk).find(file => file.name === name).bytes;
const exported = exportSqliteWorksheet(image, worksheet);
assert.deepEqual(read(exported, 'LAB.DB'), read(image, 'LAB.DB'));
assert.equal(new TextDecoder().decode(read(image, 'QUERY.SQL')).replace(/\r\n/g, '\n').trimEnd(), sqliteWorksheet);
assert.equal(new TextDecoder().decode(read(exported, 'QUERY.SQL')).trimEnd(), worksheet);
const imported = await requestSqlite({operation: 'import', database: read(exported, 'LAB.DB')}, workerOptions);
const roundtrip = await requestSqlite({operation: 'run', database: imported.database,
    source: `PRAGMA integrity_check; SELECT SUM(value) FROM readings WHERE sensor = 'light';`}, workerOptions);
assert.deepEqual(roundtrip.tables.map(table => table.rows), [[['ok']], [['61']]]);
await assert.rejects(runLiveSqlite(runner, 'SELECT 99', opts), /needs more input.*final statement/);
await assert.rejects(runLiveSqlite(runner, 'SELECT 42;', opts), /Finish or clear it in Controller/);
console.log('The in-app database booted in FreeDOS. DOS changes survived reimport into in-app SQLite.');
