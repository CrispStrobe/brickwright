// SPDX-License-Identifier: BSD-3-Clause
/* global importScripts, initSqlJs, self */
importScripts('./sql-wasm-browser.js');

const maxDatabaseBytes = 512 * 1024;
const maxSourceBytes = 64 * 1024;
const maxRows = 160;
const maxTables = 12;
const maxColumns = 24;
const maxText = 384;

function formatValue(value, truncation) {
    if (value === null) return null;
    if (value instanceof Uint8Array) return `BLOB (${value.length} bytes)`;
    const text = String(value);
    if (text.length <= maxText) return text;
    truncation.truncated = true;
    const last = text.charCodeAt(maxText - 1);
    const end = last >= 0xd800 && last <= 0xdbff ? maxText - 1 : maxText;
    return text.slice(0, end) + '…';
}

function readResults(db, source) {
    const tables = [];
    let remaining = maxRows;
    const result = {tables, truncated: false};
    const format = value => formatValue(value, result);
    for (const statement of db.iterateStatements(source)) {
        const columns = statement.getColumnNames();
        const table = columns.length && tables.length < maxTables
            ? {columns: columns.slice(0, maxColumns).map(format), rows: []} : null;
        if (table) tables.push(table);
        if (columns.length && (!table || columns.length > maxColumns)) result.truncated = true;
        while (statement.step()) {
            if (table && remaining) {
                table.rows.push(statement.get(null, {useBigInt: true}).slice(0, maxColumns).map(format));
                remaining--;
            } else {
                result.truncated = true;
            }
        }
    }
    return result;
}

function validateDatabase(bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.length < 512 || bytes.length > maxDatabaseBytes ||
        String.fromCharCode(...bytes.subarray(0, 16)) !== 'SQLite format 3\0' ||
        bytes[18] !== 1 || bytes[19] !== 1) {
        throw new Error('Choose a SQLite database up to 512 KiB in rollback journal format.');
    }
    const size = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint16(16);
    const pageSize = size === 1 ? 65536 : size;
    if (pageSize < 512 || (pageSize & (pageSize - 1)) || bytes.length % pageSize) {
        throw new Error('The SQLite database page size or file length is invalid.');
    }
}

function validateSource(source) {
    if (typeof source !== 'string' || source.length > maxSourceBytes || !source.trim() ||
        new TextEncoder().encode(source).length > maxSourceBytes) {
        throw new Error('Enter nonempty SQL up to 64 KiB.');
    }
    if (source.includes('\0')) throw new Error('SQL source cannot contain NUL characters.');
}

self.onmessage = async ({data}) => {
    let db;
    try {
        const {operation, source, database} = data;
        if (!['import', 'run'].includes(operation)) throw new Error('Unknown SQLite request.');
        if (database != null || operation === 'import') validateDatabase(database);
        if (operation === 'run') validateSource(source);
        const sqlite = await initSqlJs({locateFile: name => new URL(name, self.location.href).href});
        db = new sqlite.Database(database || undefined);
        db.run('PRAGMA trusted_schema=OFF');
        const pageSize = db.exec('PRAGMA page_size')[0].values[0][0];
        db.run(`PRAGMA max_page_count=${Math.floor(maxDatabaseBytes / pageSize)}`);
        if (operation === 'import' && db.exec('PRAGMA quick_check(1)')[0]?.values?.[0]?.[0] !== 'ok') {
            throw new Error('SQLite could not verify this database.');
        }

        const result = operation === 'run' ? readResults(db, source) : {tables: [], truncated: false};
        // A worksheet must finish any explicit transaction before publishing its bytes.
        try {
            db.run('BEGIN');
        } catch {
            throw new Error('Finish the worksheet transaction with COMMIT or ROLLBACK.');
        }
        db.run('ROLLBACK');
        db.run('PRAGMA journal_mode=DELETE');
        let snapshot = db.export();
        if (!snapshot.length) {
            db.run('PRAGMA user_version=0');
            snapshot = db.export();
        }
        validateDatabase(snapshot);
        self.postMessage({type: 'done', database: snapshot, ...result}, [snapshot.buffer]);
    } catch (error) {
        self.postMessage({type: 'error', message: error.message || String(error)});
    } finally {
        db?.close();
    }
};
