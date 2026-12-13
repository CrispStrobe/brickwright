// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scopeAfter} from './helpers/js-scope.mjs';
import {runLiveSqlite} from '../overlay/scratch-gui/src/lib/bw-machines/sqlite-live.js';
import {createSqliteMachine} from '../overlay/scratch-gui/src/lib/bw-machines/sqlite-dos.js';
import {asciiToScancodes} from '../overlay/scratch-gui/src/lib/bw-machines/keyboard-steer.js';

const editorSource = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const runBody = scopeAfter(editorSource, 'runSqlWorksheet = async () =>');
const canRunBody = scopeAfter(editorSource, 'canRunSqlWorksheet ()');
const canRun = remote => Function('remoteMachineImagesAllowed', `return function () ${canRunBody};`)(() => remote);

function guest () {
    const input = [];
    let line = 'sqlite> ';
    let row = 19;
    const runner = {
        state: () => ({phase: 'running'}),
        readMem (_space, address, length) {
            if (address === 0x449) {
                const bda = new Uint8Array(26);
                bda[0] = 3;
                bda[1] = 80;
                bda[7] = line.length;
                bda[8] = row;
                return bda;
            }
            assert.equal(address, 0xb8000 + 160 * row);
            return [...line].flatMap(char => [char.charCodeAt(0), 7]).slice(0, length);
        },
        keyIn (scan) { input.push(scan); }
    };
    return {runner, input, setPrompt (prompt) { line = prompt; row = (row + 1) % 25; }};
}

test('live SQL keeps the attached machine and waits at SQLite continuation prompts', async () => {
    const {runner, input, setPrompt} = guest();
    const enter = asciiToScancodes(13);
    const lines = ['SELECT', '  42;'];
    let newLine = 0;
    let processed = 0;
    await runLiveSqlite(runner, lines.join('\r\n'), {isCurrent: () => true, delay: async () => {
        if (input.length === processed) return;
        const batch = input.slice(processed);
        processed = input.length;
        if (batch.length === enter.length && batch.every((v, i) => v === enter[i])) {
            setPrompt(++newLine === 1 ? '   ...> ' : 'sqlite> ');
        } else {
            setPrompt('sqlite> sample input');
        }
    }});
    assert.equal(newLine, 2);
    assert.deepEqual(input, [...lines.join('\r') + '\r'].flatMap(char => asciiToScancodes(char.charCodeAt(0))));
});

test('missing prompt, input cancellation and unsupported worksheet input do not send Enter', async () => {
    const {runner, input, setPrompt} = guest();
    setPrompt('A:\\>');
    const opts = {isCurrent: () => true, timeoutMs: 0, delay: async () => {}};
    await assert.rejects(runLiveSqlite(runner, 'SELECT 42;', opts), /ready prompt/);
    await assert.rejects(runLiveSqlite(runner, '.quit', opts), /dot commands/);
    assert.deepEqual(input, []);
    setPrompt('sqlite> ');
    let current = true;
    await assert.rejects(runLiveSqlite(runner, 'SELECT 42;', {
        isCurrent: () => current, delay: async () => { current = false; }
    }), /no longer running/);
    assert.deepEqual(input, asciiToScancodes('S'.charCodeAt(0)));
});

test('Code Run launches the pinned guest once and uses the existing SQLite session for the next run', async () => {
    const calls = [];
    const runtime = {};
    let worksheet = 'SELECT 19;';
    const editor = {
        props: {vm: {runtime}}, state: {lang: 'sql', libraryTarget: 'i80386'},
        selectedSqlProfile: () => 'sqlite-dos',
        activeCode: () => worksheet,
        canRunSqlWorksheet: canRun(true),
        codeDevice() { return this.state.libraryTarget; },
        setState (change) { Object.assign(this.state, change); },
        finishLibraryBuild (build) {
            assert.equal(this._libraryBuild, build);
            this._libraryBuild = null;
            this.state.busy = false;
        }
    };
    const dependencies = {
        remoteMachineImagesAllowed: () => true,
        async resolveGuestDownloads (id, inputs, options) {
            assert.equal(id, 'sqlite-dos');
            assert.deepEqual(inputs, []);
            assert.equal(options.web, true);
            calls.push('downloads');
            return ['boot', 'sqlite', 'dpmi', 'x87'];
        },
        readSqliteCode (...media) {
            assert.deepEqual(media, ['boot', 'sqlite', 'dpmi', 'x87']);
            return {rebuild (text) { return {config: {text}, fetcher: assert.fail}; }};
        },
        setCircuitView: layout => assert.equal(layout.dock, 'controller'),
        async runMachineConfig (config, options) {
            assert.equal(config.text, worksheet);
            assert.ok(options.awaitBoot && options.isCurrent());
            calls.push('attach');
            runtime.bwSqliteSession = {async run (text, owns) {
                assert.equal(text, 'SELECT 37;');
                assert.ok(owns());
                calls.push('live');
            }};
        }
    };
    const run = Function(...Object.keys(dependencies), `return async function () ${runBody};`)(...Object.values(dependencies));
    await run.call(editor);
    worksheet = 'SELECT 37;';
    await run.call(editor);
    assert.deepEqual(calls, ['downloads', 'attach', 'live']);
});

test('Code Stop cancels a pending SQLite download and prevents a late guest launch', async () => {
    const cancel = scopeAfter(editorSource, 'cancelLibraryBuild ()');
    const stop = scopeAfter(editorSource, 'stopCodeRun ()');
    let completeDownload;
    let downloadSignal;
    const run = Function('remoteMachineImagesAllowed', 'resolveGuestDownloads', 'readSqliteCode',
        `return async function () ${runBody};`)(() => true, (_id, _inputs, {signal}) => {
        downloadSignal = signal;
        return new Promise(resolve => { completeDownload = resolve; });
    }, () => assert.fail('an obsolete download reached the media builder'));
    const editor = {
        props: {vm: {runtime: {}}}, state: {lang: 'sql', libraryTarget: 'i80386'},
        selectedSqlProfile: () => 'sqlite-dos',
        activeCode: () => 'SELECT 42;',
        canRunSqlWorksheet: canRun(true),
        codeDevice() { return this.state.libraryTarget; },
        setState (change) { Object.assign(this.state, change); },
        cancelLibraryBuild: Function(`return function () ${cancel};`)(),
        stopCodeRun: Function(`return function () ${stop};`)(),
        finishLibraryBuild (build) { assert.notEqual(this._libraryBuild, build); }
    };

    const pending = run.call(editor);
    assert.equal(downloadSignal.aborted, false);
    editor.stopCodeRun();
    assert.equal(downloadSignal.aborted, true);
    assert.equal(editor.state.busy, false);
    completeDownload([]);
    await pending;
});

test('SQL Run works on the selected 386 and respects media policy and active sessions', async () => {
    const run = Function(`return async function () ${runBody};`)();
    const editor = {
        props: {vm: {runtime: {}}},
        state: {lang: 'sql', target: 'i80386'},
        activeCode: () => 'SELECT 42;',
        codeDevice() { return this.state.target; },
        canRunSqlWorksheet: canRun(false),
        runLibraryProgram: assert.fail
    };
    assert.equal(editor.canRunSqlWorksheet(), false);
    editor.props.vm.runtime.bwSqliteSession = {run: assert.fail};
    assert.equal(editor.canRunSqlWorksheet(), true);
    editor.state.target = 'z80';
    assert.equal(editor.canRunSqlWorksheet(), false);
    await run.call(editor);
    editor.state.target = 'i80386';
    delete editor.props.vm.runtime.bwSqliteSession;
    editor.canRunSqlWorksheet = canRun(true);
    assert.equal(editor.canRunSqlWorksheet(), true);
    editor.state.running = true;
    assert.equal(editor.canRunSqlWorksheet(), false);
});

test('a SQLite session whose machine stopped is dropped and the example boots a fresh machine', async () => {
    const run = Function(`return async function () ${runBody};`)();
    let booted = 0;
    const editor = {
        props: {vm: {runtime: {bwSqliteSession: {alive: () => false, run: assert.fail}}}},
        state: {lang: 'sql', target: 'i80386', libraryProgram: {language: 'sql'}},
        activeCode: () => 'SELECT 42;',
        codeDevice() { return this.state.target; },
        canRunSqlWorksheet: canRun(false),
        runLibraryProgram: async () => { booted++; }
    };
    await run.call(editor);
    assert.equal(booted, 1);
    assert.equal(editor.props.vm.runtime.bwSqliteSession, null);
});

function worksheetGuest (prompts = ['sqlite> ']) {
    const fixture = guest();
    const enter = asciiToScancodes(13);
    let sentLines = 0;
    let processed = 0;
    return {...fixture, get sentLines () { return sentLines; }, options: {
        isCurrent: () => true,
        timeoutMs: 0,
        delay: async () => {
            if (fixture.input.length === processed) return;
            const batch = fixture.input.slice(processed);
            processed = fixture.input.length;
            if (batch.length === enter.length && batch.every((byte, i) => byte === enter[i])) {
                fixture.setPrompt(prompts[sentLines++] ?? 'sqlite> ');
            } else {
                fixture.setPrompt('sqlite> sample input');
            }
        }
    }};
}

const typed = text => [...text].flatMap(char => asciiToScancodes(char.charCodeAt(0)));

test('live SQLite gives a source diagnostic before contacting the guest for a non-text worksheet', async () => {
    await assert.rejects(runLiveSqlite({readMem: assert.fail}, null, {isCurrent: assert.fail}), /worksheet as text/);
});

test('a leading text-file BOM does not block a DOS SQLite worksheet', async () => {
    const fixture = worksheetGuest();
    await runLiveSqlite(fixture.runner, '\uFEFFSELECT 42;', fixture.options);
    assert.deepEqual(fixture.input, typed('SELECT 42;\r'));
});

test('trailing whitespace-only worksheet rows do not send extra Enter keys to SQLite', async () => {
    const fixture = worksheetGuest();
    await runLiveSqlite(fixture.runner, 'SELECT 42;\r\n\r\n  \r\n', fixture.options);
    assert.equal(fixture.sentLines, 1);
    assert.deepEqual(fixture.input, typed('SELECT 42;\r'));
});

test('a decimal expression on a continuation line is SQL and reaches the SQLite guest', async () => {
    const fixture = worksheetGuest(['   ...> ', 'sqlite> ']);
    await runLiveSqlite(fixture.runner, 'SELECT\n.5;', fixture.options);
    assert.deepEqual(fixture.input, typed('SELECT\r.5;\r'));
});

test('an interior empty SQLite line lets the guest consume Enter before the following character', async () => {
    const fixture = worksheetGuest(['   ...> ', '   ...> ', 'sqlite> ']);
    await runLiveSqlite(fixture.runner, 'SELECT\n\n42;', fixture.options);
    assert.equal(fixture.sentLines, 3);
    assert.deepEqual(fixture.input, typed('SELECT\r\r42;\r'));
});

test('starting at a SQLite continuation prompt calls for finishing or clearing the old statement', async () => {
    const fixture = worksheetGuest();
    fixture.setPrompt('   ...> ');
    await assert.rejects(runLiveSqlite(fixture.runner, 'SELECT 42;', fixture.options), /Finish or clear it in Controller/);
    assert.deepEqual(fixture.input, []);
});

test('an unfinished final SQLite statement gets a continuation diagnostic rather than a boot timeout', async () => {
    const fixture = worksheetGuest(['   ...> ']);
    await assert.rejects(runLiveSqlite(fixture.runner, 'SELECT 42', fixture.options), /needs more input.*final statement/);
    assert.deepEqual(fixture.input, typed('SELECT 42\r'));
});

test('a partial VGA screen read cannot masquerade as the ready SQLite prompt', async () => {
    const fixture = worksheetGuest();
    const read = fixture.runner.readMem;
    fixture.runner.readMem = (...args) => {
        const bytes = read(...args);
        return args[1] === 0x449 ? bytes : bytes.slice(0, -1);
    };
    await assert.rejects(runLiveSqlite(fixture.runner, 'SELECT 42;', fixture.options), /ready prompt/);
    assert.deepEqual(fixture.input, []);
});

test('the live SQLite keyboard retries only the refused byte of a shifted key', async () => {
    const fixture = worksheetGuest();
    const [shift, key, keyUp] = typed('S');
    const attempted = [];
    const deliver = fixture.runner.keyIn;
    let busy = true;
    fixture.runner.keyIn = scan => {
        attempted.push(scan);
        if (scan === keyUp && busy) { busy = false; return false; }
        deliver(scan);
        return true;
    };
    await runLiveSqlite(fixture.runner, 'SELECT 42;', {...fixture.options, timeoutMs: 32});
    assert.deepEqual(attempted.slice(0, 4), [shift, key, keyUp, keyUp]);
    assert.deepEqual(fixture.input, typed('SELECT 42;\r'));
});

test('a saturated SQLite keyboard reports the failure and never sends Enter', async () => {
    const fixture = worksheetGuest();
    const attempted = [];
    fixture.runner.keyIn = scan => { attempted.push(scan); return false; };
    await assert.rejects(runLiveSqlite(fixture.runner, 'SELECT 42;', fixture.options), /keyboard is busy/);
    assert.deepEqual(attempted, [typed('S')[0]]);
});

test('switching machines during a keyboard chord stops delivery inside that chord', async () => {
    const fixture = worksheetGuest();
    let current = true;
    const deliver = fixture.runner.keyIn;
    fixture.runner.keyIn = scan => { deliver(scan); current = false; };
    await assert.rejects(runLiveSqlite(fixture.runner, 'SELECT 42;', {...fixture.options, isCurrent: () => current}),
        /no longer running/);
    assert.deepEqual(fixture.input, [typed('S')[0]]);
});

test('SQLite prompt timeouts account for a slow or suspended host timer', async () => {
    const fixture = worksheetGuest();
    fixture.setPrompt('A:\\>');
    let now = 0;
    let sleeps = 0;
    await assert.rejects(runLiveSqlite(fixture.runner, 'SELECT 42;', {...fixture.options, timeoutMs: 64,
        now: () => now, delay: async () => { now += 1_000; sleeps++; }}), /ready prompt/);
    assert.equal(sleeps, 1);
});

const openDatabase = (database, signal) => createSqliteMachine({get size () { assert.fail('floppy read before database validation'); }},
    signal, null, null, null, database);

function rollbackDatabase (size = 512) {
    const bytes = new Uint8Array(size);
    bytes.set(new TextEncoder().encode('SQLite format 3\0'));
    const header = new DataView(bytes.buffer);
    header.setUint16(16, 512);
    bytes[18] = bytes[19] = 1;
    return bytes;
}

test('a saved SQLite database is checked before preparing floppy and archive media', async () => {
    const bytes = rollbackDatabase();
    bytes[19] = 2;
    await assert.rejects(openDatabase(new Blob([bytes])), /rollback journal format/);
});

test('a truncated saved SQLite read gives a database diagnostic before looking at header bytes', async () => {
    const file = {size: 512, arrayBuffer: async () => new ArrayBuffer(16)};
    await assert.rejects(openDatabase(file), /completed SQLite database up to 512 KiB/);
});

test('a saved SQLite read that grew after selection cannot bypass the 512 KiB limit', async () => {
    const file = {size: 512, arrayBuffer: async () => rollbackDatabase(513 * 1024).buffer};
    await assert.rejects(openDatabase(file), /completed SQLite database up to 512 KiB/);
});

test('a saved SQLite database must return a binary file read', async () => {
    const file = {size: 512, arrayBuffer: async () => [...rollbackDatabase()]};
    await assert.rejects(openDatabase(file), /completed SQLite database up to 512 KiB/);
});

test('SQLite database read failures identify the selected database and retain the I/O error', async () => {
    const cause = new Error('device ejected');
    const file = {size: 512, arrayBuffer: async () => { throw cause; }};
    await assert.rejects(openDatabase(file), {message: 'Could not read the selected SQLite database.', cause});
});

test('cancelling while reading the saved SQLite database preserves the cancellation reason', async () => {
    const owner = new AbortController();
    const reason = new Error('worksheet switched');
    const file = {size: 512, arrayBuffer: async () => { owner.abort(reason); throw new Error('read aborted'); }};
    await assert.rejects(openDatabase(file, owner.signal), error => error === reason);
});

test('a saved SQLite database cannot spoof an ArrayBuffer with a toStringTag', async () => {
    const fake = {byteLength: 512, [Symbol.toStringTag]: 'ArrayBuffer'};
    const file = {size: 512, arrayBuffer: async () => fake};
    await assert.rejects(openDatabase(file), /completed SQLite database up to 512 KiB/);
});
