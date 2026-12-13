// SPDX-License-Identifier: BSD-3-Clause
import {guestWebMedia} from './guest-downloads.js';
import {createFreedosGuest, dosText, readFreedosGuestPackage} from './freedos-guest.js';
import {readCwsdpmi, readDjgppCoprocessor} from './freedos-djgpp.js';
import {writeDosFloppyFiles} from './kim1-xkim-fat.js';
import {sqliteWorksheetLines} from './sqlite-worksheet.js';

export const sqliteDownload = 'https://fd.lod.bz/repos/latest/devel/sqlite.zip';
export const sqliteLicense = 'https://sqlite.org/copyright.html';
export const sqliteDatabaseName = 'LAB.DB';
export const sqliteWorksheetName = 'QUERY.SQL';
export const sqliteWorksheet = [
    '-- Read the totals from the sensor database.',
    'SELECT sensor, sum(value) AS total',
    'FROM readings GROUP BY sensor ORDER BY sensor;'
].join('\n');

const databaseSignature = new TextEncoder().encode('SQLite format 3\0');

const release = {
    title: 'FreeDOS SQLite 3.46.1r1', name: 'SQLite', size: 26141648,
    sha256: '5719e6d077291b6838cc1662e3c1a62510c5fbc04a26c6e339cbec16f5a8cb90',
    variants: [guestWebMedia.sqlite],
    directory: 'DEVEL/SQLITE', files: ['SQLITE3.EXE', 'LICENSE.md', 'notes.txt']
};

async function readDatabase (file, signal) {
    const message = 'Choose a completed SQLite database up to 512 KiB with rollback journal format.';
    const size = file?.size;
    if (!Number.isSafeInteger(size) || size < 512 || size > 512 * 1024 || typeof file?.arrayBuffer !== 'function') {
        throw new Error(message);
    }
    let buffer;
    try {
        buffer = await file.arrayBuffer();
    } catch (error) {
        signal?.throwIfAborted();
        throw new Error('Could not read the selected SQLite database.', {cause: error});
    }
    signal?.throwIfAborted();
    if (Object.prototype.toString.call(buffer) !== '[object ArrayBuffer]' || buffer.byteLength !== size) {
        throw new Error(message);
    }
    const bytes = new Uint8Array(buffer);
    const pageSize = new DataView(buffer).getUint16(16);
    const actualPageSize = pageSize === 1 ? 65536 : pageSize;
    if (!databaseSignature.every((byte, index) => byte === bytes[index]) ||
        actualPageSize < 512 || (actualPageSize & (actualPageSize - 1)) || bytes.length % actualPageSize ||
        bytes[18] !== 1 || bytes[19] !== 1) throw new Error(message);
    return bytes;
}

const readingsTable = 'readings(id INTEGER PRIMARY KEY, sensor TEXT NOT NULL, value INTEGER NOT NULL)';
const readingsRows = "INTO readings VALUES (1,'light',24),(2,'light',30),(3,'heat',19);";
const initialSql = [
    'BEGIN;',
    `CREATE TABLE ${readingsTable};`,
    `INSERT ${readingsRows}`,
    'CREATE INDEX readings_sensor ON readings(sensor);',
    'COMMIT;'
];

export const sqliteSandboxWorksheet = [
    `CREATE TABLE IF NOT EXISTS ${readingsTable};`,
    `INSERT OR IGNORE ${readingsRows}`,
    'CREATE INDEX IF NOT EXISTS readings_sensor ON readings(sensor);',
    sqliteWorksheet
].join('\n');

export async function createSqliteMachine (floppy, signal, archive, extender, coprocessor, database, source = sqliteWorksheet) {
    signal?.throwIfAborted();
    const lines = sqliteWorksheetLines(source);
    const savedDatabase = database == null ? null : await readDatabase(database, signal);
    const media = await createFreedosGuest(floppy, {
        title: 'SQLite (DOS)',
        hardDiskLabel: 'SQLITE LAB',
        async readHardDiskFiles () {
            const [program, [binary, notice], x87] = await Promise.all([
                readFreedosGuestPackage(archive, release, signal), readCwsdpmi(extender, signal), readDjgppCoprocessor(coprocessor, signal)
            ]);
            return [...program, {...binary, name: 'CWSDPMI.EXE'}, notice, ...x87];
        },
        async readFiles () {
            const files = [
                {name: 'LAB.SQL', bytes: dosText(['.bail on', 'PRAGMA journal_mode=MEMORY;',
                    ...(savedDatabase ? [] : initialSql), `.read ${sqliteWorksheetName}`])},
                {name: sqliteWorksheetName, bytes: dosText(lines)}
            ];
            if (savedDatabase) files.push({name: sqliteDatabaseName, bytes: savedDatabase});
            return files;
        },
        startup: ['C:', 'SET LFN=N', 'SET 387=N', 'SET EMU387=C:\\EMU387.DXE', 'CWSDPMI -p -s-',
            'A:', 'ECHO Starting SQLite...', `C:\\SQLITE3 -init LAB.SQL ${sqliteDatabaseName}`]
    }, signal);
    media.config.widgets[0].name = 'SQLite · VGA';
    media.config.widgets[0].config.floppyExportFile = sqliteDatabaseName;
    return media;
}

export function exportSqliteWorksheet (floppy, source) {
    return writeDosFloppyFiles(floppy, [
        {name: sqliteWorksheetName, bytes: dosText(sqliteWorksheetLines(source))}
    ]);
}

export function readSqliteCode (floppy, archive, extender, coprocessor, database) {
    return {
        language: 'sql', machine: 'i80386', title: 'SQLite (DOS)', text: sqliteWorksheet,
        rebuild: (source, signal) => createSqliteMachine(floppy, signal, archive, extender, coprocessor, database, source)
    };
}
