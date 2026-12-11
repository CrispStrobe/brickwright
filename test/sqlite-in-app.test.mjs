// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {SqliteBrowserWorker} from './helpers/sqlite-browser-worker-client.mjs';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import test from 'node:test';
import {sqliteSandboxWorksheet} from '../overlay/scratch-gui/src/lib/bw-machines/sqlite-dos.js';
import * as sqlite from '../overlay/scratch-gui/src/lib/bw-lang/sqlite-in-app.js';

const {requestSqlite} = sqlite;

const root = new URL('../overlay/scratch-gui/', import.meta.url);
const options = {WorkerImpl: SqliteBrowserWorker, base: root};
const run = (source, database, extra) => requestSqlite({operation: 'run', source, database}, {...options, ...extra});

test('the published SQL glue and WASM have pinned digests and stay within the asset budget', () => {
    const manifest = JSON.parse(readFileSync(new URL('static/sqlite-in-app/provenance.json', root), 'utf8'));
    assert.equal(manifest.version, '1.17.0');
    const assets = Object.entries(manifest.files);
    let total = 0;
    for (const [file, digest] of assets) {
        const bytes = readFileSync(new URL(`static/sqlite-in-app/${file}`, root));
        assert.equal(createHash('sha256').update(bytes).digest('hex'), digest);
        total += bytes.length;
    }
    assert.ok(total < 5_000_000);
});

test('real browser SQL WASM executes, updates, exports and reopens without losing data', async () => {
    const first = await run(`
        CREATE TABLE measurements(id INTEGER PRIMARY KEY, label TEXT, value INTEGER);
        INSERT INTO measurements VALUES (1,'heat',19),(2,'light',54);
        SELECT label, value, NULL FROM measurements ORDER BY id;
    `);
    assert.deepEqual(first.tables[0].rows, [['heat', '19', null], ['light', '54', null]]);
    assert.equal(first.database[18], 1);
    assert.equal(first.database[19], 1);
    const updated = await run('UPDATE measurements SET value=61 WHERE id=2; SELECT value FROM measurements WHERE id=2;', first.database);
    assert.deepEqual(updated.tables[0].rows, [['61']]);
    const opened = await requestSqlite({operation: 'import', database: updated.database}, options);
    const next = await run('PRAGMA integrity_check; SELECT SUM(value) AS total FROM measurements;', opened.database);
    assert.deepEqual(next.tables.map(table => table.rows), [[['ok']], [['80']]]);
    const original = await run('SELECT value FROM measurements WHERE id=2;', first.database);
    assert.deepEqual(original.tables[0].rows, [['54']]);
});

test('a failed or aborted worksheet leaves the last completed database available', async () => {
    const first = await run('CREATE TABLE t(n); INSERT INTO t VALUES (1);');
    await assert.rejects(run('UPDATE t SET n=42; SELECT missing FROM t;', first.database), /no such column/);
    await assert.rejects(run('BEGIN; UPDATE t SET n=42;', first.database), /COMMIT or ROLLBACK/);
    const abort = new AbortController();
    const pending = run('WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n) SELECT max(i) FROM n;', first.database,
        {signal: abort.signal});
    abort.abort();
    await assert.rejects(pending, {name: 'AbortError'});
    const next = await run('SELECT n FROM t;', first.database);
    assert.deepEqual(next.tables[0].rows, [['1']]);
});

test('SQLite cancellation rejects with the supplied false reason', async () => {
    const controller = new AbortController();
    const pending = run('SELECT 1;', null, {signal: controller.signal});
    controller.abort(false);
    await assert.rejects(pending, reason => reason === false);
});

test('result limits, timeout and malformed database refusal work in the production worker', async () => {
    const large = await run('WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<300) SELECT i FROM n;');
    assert.equal(large.tables[0].rows.length, 160);
    assert.equal(large.truncated, true);
    await assert.rejects(requestSqlite({operation: 'import', database: new Uint8Array(4096)}, options), /Choose a SQLite database/);
    await assert.rejects(run('WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n) SELECT max(i) FROM n;', null,
        {timeoutMs: 200}), /timed out/);
});

test('the SQL worksheet refuses an embedded NUL before executing a partial source', async () => {
    const original = await run('CREATE TABLE t(n); INSERT INTO t VALUES (1);');
    await assert.rejects(run('UPDATE t SET n=42;\0 SELECT n FROM t;', original.database), /NUL/);
    const reopened = await run('SELECT n FROM t;', original.database);
    assert.deepEqual(reopened.tables[0].rows, [['1']]);
});

test('the SQL worksheet size limit counts UTF-8 bytes', async () => {
    const source = `-- ${'€'.repeat(21840)}\nSELECT '£';`;
    const padding = 64 * 1024 - new TextEncoder().encode(source).length;
    const atLimit = source + ' '.repeat(padding);
    assert.deepEqual((await run(atLimit)).tables[0].rows, [['£']]);
    await assert.rejects(run(atLimit + ' '), /64 KiB/);
});


test('the starter worksheet is runnable from empty and can be repeated', async () => {
    const first = await run(sqliteSandboxWorksheet);
    assert.deepEqual(first.tables[0].rows, [['heat', '19'], ['light', '54']]);
    const second = await run(sqliteSandboxWorksheet, first.database);
    assert.deepEqual(second.tables[0].rows, first.tables[0].rows);
});

test('the Code editor lazily runs the in-app profile and discards a late result after Stop', async () => {
    const source = readFileSync(new URL('src/components/tw-pseudocode/pseudocode-importer.jsx', root), 'utf8');
    const methods = ['selectedSqlProfile () {', 'stopInAppSql = () => {', 'clearInAppSql = () => {',
        'executeInAppSql = async (operation, file) => {']
        .map(signature => codeEditorMethod(source, signature)).join('\n')
        .replace("import('../../lib/bw-lang/sqlite-in-app.js')", 'loadSqlRunner()');
    let loads = 0;
    let completeRun;
    let startRun;
    let started = new Promise(resolve => { startRun = resolve; });
    const loadSqlRunner = async () => {
        loads++;
        return {requestSqlite: (_request, {signal}) => new Promise(resolve => {
            completeRun = () => resolve({database: Uint8Array.of(61), tables: [], truncated: false});
            startRun(signal);
        })};
    };
    const Editor = codeDocumentEditorClass(source, methods, {loadSqlRunner});
    const editor = Object.assign(new Editor(), {
        props: {vm: {}},
        state: {lang: 'sql'},
        activeCode: () => 'SELECT 61;',
        setState(change) { Object.assign(this.state, change); }
    });
    assert.equal(editor.selectedSqlProfile(), 'sqlite-in-app');
    editor.state.codeDocument = {lang: 'sql', target: 'i80386'};
    assert.equal(editor.selectedSqlProfile(), 'sqlite-dos');
    editor.state.codeDocument = {lang: 'sql', target: null};
    assert.equal(editor.selectedSqlProfile(), 'sqlite-in-app');
    assert.equal(loads, 0);
    const first = editor.executeInAppSql('run');
    await started;
    completeRun();
    await first;
    assert.deepEqual(editor._sqliteDatabase, Uint8Array.of(61));
    started = new Promise(resolve => { startRun = resolve; });
    const second = editor.executeInAppSql('run');
    const signal = await started;
    const committed = editor._sqliteDatabase;
    editor.stopInAppSql();
    assert.equal(signal.aborted, true);
    completeRun();
    await second;
    assert.equal(editor._sqliteDatabase, committed);
    editor.clearInAppSql();
    assert.equal(editor._sqliteDatabase, null);
    assert.equal(editor.state.sqliteHasDatabase, false);
});

function fakeResult (tables = []) {
    return {type: 'done', database: new Uint8Array(512), tables, truncated: false};
}

class ForbiddenWorker {
    constructor () { assert.fail('invalid request started a worker'); }
}

const preflight = request => async () => requestSqlite(request, {...options, WorkerImpl: ForbiddenWorker});

test('an unsupported SQLite operation is rejected before the worker loads', async () => {
    await assert.rejects(preflight({operation: 'export'}), /Unknown SQLite request/);
});

test('in-app SQLite validates binary input size and type before creating or posting to a worker', async () => {
    for (const database of [null, 512, new Uint8Array(511), new Uint8Array(512 * 1024 + 1), new DataView(new ArrayBuffer(512))]) {
        await assert.rejects(preflight({operation: 'import', database}), /Choose a SQLite database up to 512 KiB/);
    }
});

test('in-app SQL checks source text and NULs before loading WASM', async () => {
    for (const source of [null, '', '€'.repeat(22000)]) {
        await assert.rejects(preflight({operation: 'run', source}), /nonempty SQL up to 64 KiB/);
    }
    await assert.rejects(preflight({operation: 'run', source: 'SELECT 1;\0'}), /NUL characters/);
});

test('invalid SQLite timeout values cannot wrap into immediate browser timers', async () => {
    for (const timeoutMs of [NaN, -1, Infinity, 2 ** 31]) {
        await assert.rejects(async () => requestSqlite({operation: 'run', source: 'SELECT 1'},
            {...options, WorkerImpl: ForbiddenWorker, timeoutMs}), /Invalid SQLite execution timeout/);
    }
});

test('running the real SQLite worker with an ArrayBuffer leaves the caller’s database attached', async () => {
    const first = await run('CREATE TABLE saved(n); INSERT INTO saved VALUES(42);');
    const source = first.database.slice().buffer;
    const before = new Uint8Array(source).slice();
    const result = await run('SELECT n FROM saved;', source);
    assert.deepEqual(result.tables[0].rows, [['42']]);
    assert.equal(source.byteLength, before.length);
    assert.deepEqual(new Uint8Array(source), before);
});

test('an abort during SQLite worker construction retires the worker without posting source', async () => {
    const controller = new AbortController();
    let stops = 0;
    let posts = 0;
    class AbortingWorker {
        constructor () { controller.abort(false); }
        postMessage () { posts++; }
        terminate () { stops++; }
    }
    await assert.rejects(run('SELECT 1;', null, {WorkerImpl: AbortingWorker, signal: controller.signal, timeoutMs: 5}),
        reason => reason === false);
    assert.equal(posts, 0);
    assert.equal(stops, 1);
});

test('a rejected SQLite worker cleanup cannot swallow a completed result', async () => {
    const reply = fakeResult();
    class CleanupThrows {
        postMessage () { this.onmessage({data: reply}); }
        terminate () { throw new Error('worker already retired'); }
    }
    const result = await Promise.race([run('SELECT 1;', null, {WorkerImpl: CleanupThrows}),
        new Promise(resolve => setImmediate(() => resolve('unsettled')))]);
    assert.equal(result, reply);
});

test('SQLite rejects a worker result with invalid database length or a malformed table', async () => {
    const cases = [
        {...fakeResult(), database: new Uint8Array(1)},
        {...fakeResult(), truncated: undefined},
        fakeResult([null]),
        fakeResult([{columns: ['a'], rows: [['one', 'two']]}]),
        fakeResult([{columns: ['a'], rows: [[{}]]}]),
        fakeResult([{columns: ['a'], rows: Array(1)}]),
        fakeResult([{columns: ['a'], rows: Array.from({length: 161}, () => ['value'])}])
    ];
    for (const reply of cases) {
        class MalformedWorker {
            postMessage () { this.onmessage({data: reply}); }
            terminate () {}
        }
        await assert.rejects(run('SELECT 1;', null, {WorkerImpl: MalformedWorker}), /invalid result/);
    }
});

test('SQLite detaches all worker callbacks when a request fails to post', async () => {
    const original = new Error('worker channel closed');
    let worker;
    let stops = 0;
    class ClosedChannel {
        constructor () { worker = this; }
        postMessage () { throw original; }
        terminate () { stops++; }
    }
    await assert.rejects(run('SELECT 1;', null, {WorkerImpl: ClosedChannel}), error => error === original);
    assert.equal(stops, 1);
    assert.equal(worker.onmessage, null);
    assert.equal(worker.onerror, null);
    assert.equal(worker.onmessageerror, null);
});

test('SQLite reports shortened cell and column text as a truncated result', async () => {
    const result = await run(`SELECT '${'x'.repeat(400)}' AS "${'y'.repeat(400)}";`);
    assert.equal(result.truncated, true);
    assert.equal(result.tables[0].columns[0], 'y'.repeat(384) + '…');
    assert.equal(result.tables[0].rows[0][0], 'x'.repeat(384) + '…');
});

test('SQLite truncation does not cut a surrogate pair in the results table', async () => {
    const result = await run(`SELECT '${'x'.repeat(383)}🌱Z';`);
    assert.equal(result.tables[0].rows[0][0], 'x'.repeat(383) + '…');
});

test('SQLite import checks actual bytes before constructing a database view', async () => {
    for (const buffer of [new ArrayBuffer(511), new ArrayBuffer(512 * 1024 + 1), new Uint8Array(512)]) {
        await assert.rejects(async () => sqlite.readSqliteDatabaseFile({size: 512, arrayBuffer: async () => buffer}),
            /Choose a SQLite database up to 512 KiB/);
    }
});

test('SQLite identifies database file-read failures and preserves their cause', async () => {
    const cause = new Error('device ejected');
    const file = {size: 512, arrayBuffer: async () => { throw cause; }};
    await assert.rejects(async () => sqlite.readSqliteDatabaseFile(file),
        {message: 'Could not read the selected SQLite database.', cause});
});

test('SQLite import preserves cancellation after an asynchronous file read', async () => {
    const controller = new AbortController();
    const reason = new Error('opened another project');
    const file = {size: 512, arrayBuffer: async () => { controller.abort(reason); return new ArrayBuffer(512); }};
    await assert.rejects(async () => sqlite.readSqliteDatabaseFile(file, controller.signal), error => error === reason);
});

function sqliteEditor (loadSqlRunner) {
    const source = readFileSync(new URL('src/components/tw-pseudocode/pseudocode-importer.jsx', root), 'utf8');
    const methods = ['selectedSqlProfile () {', 'stopInAppSql = () => {', 'executeInAppSql = async (operation, file) => {']
        .map(signature => codeEditorMethod(source, signature)).join('\n')
        .replace("import('../../lib/bw-lang/sqlite-in-app.js')", 'loadSqlRunner()');
    const Editor = codeDocumentEditorClass(source, methods, {loadSqlRunner});
    return Object.assign(new Editor(), {props: {vm: {}}, state: {lang: 'sql'}, activeCode: () => 'SELECT 42;',
        setState(change) { Object.assign(this.state, change); }});
}

test('two SQL Run clicks before React commits busy state can start only one worker', async () => {
    let starts = 0;
    const replies = [];
    const editor = sqliteEditor(async () => ({requestSqlite: () => new Promise(resolve => {
        starts++;
        replies.push(resolve);
    })}));
    const changes = [];
    editor.setState = change => changes.push(change);
    const first = editor.executeInAppSql('run');
    const second = editor.executeInAppSql('run');
    await new Promise(resolve => setImmediate(resolve));
    for (const reply of replies) reply(fakeResult());
    await Promise.all([first, second]);
    assert.equal(starts, 1);
    assert.equal(changes.filter(change => change.busy === true).length, 1);
});

test('an equal-text replacement Code document cannot receive the old SQL run’s result', async () => {
    let complete;
    const editor = sqliteEditor(async () => ({requestSqlite: () => new Promise(resolve => { complete = resolve; })}));
    const original = Uint8Array.of(17);
    editor._sqliteDatabase = original;
    editor.state.codeDocument = {lang: 'sql', revision: 1};
    const run = editor.executeInAppSql('run');
    await new Promise(resolve => setImmediate(resolve));
    editor.state.codeDocument = {lang: 'sql', revision: 1};
    complete(fakeResult());
    await run;
    assert.equal(editor._sqliteDatabase, original);
    assert.equal(editor.state.busy, false);
});
