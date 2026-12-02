// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scopeAfter} from './helpers/js-scope.mjs';
import {runLiveSqlite} from '../overlay/scratch-gui/src/lib/bw-machines/sqlite-live.js';
import {asciiToScancodes} from '../overlay/scratch-gui/src/lib/bw-machines/keyboard-steer.js';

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
    const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
        import.meta.url), 'utf8');
    const body = scopeAfter(source, 'runSqlWorksheet = async () =>');
    const calls = [];
    const runtime = {};
    let worksheet = 'SELECT 19;';
    const editor = {
        props: {vm: {runtime}}, state: {lang: 'sql', libraryTarget: 'i80386'},
        selectedSqlProfile: () => 'sqlite-dos',
        activeCode: () => worksheet,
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
    const run = Function(...Object.keys(dependencies), `return async function () ${body};`)(...Object.values(dependencies));
    await run.call(editor);
    worksheet = 'SELECT 37;';
    await run.call(editor);
    assert.deepEqual(calls, ['downloads', 'attach', 'live']);
});

test('Code Stop cancels a pending SQLite download and prevents a late guest launch', async () => {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
        import.meta.url), 'utf8');
    const body = scopeAfter(source, 'runSqlWorksheet = async () =>');
    const cancel = scopeAfter(source, 'cancelLibraryBuild ()');
    const stop = scopeAfter(source, 'stopCodeRun ()');
    let completeDownload;
    let downloadSignal;
    const run = Function('remoteMachineImagesAllowed', 'resolveGuestDownloads', 'readSqliteCode',
        `return async function () ${body};`)(() => true, (_id, _inputs, {signal}) => {
        downloadSignal = signal;
        return new Promise(resolve => { completeDownload = resolve; });
    }, () => assert.fail('an obsolete download reached the media builder'));
    const editor = {
        props: {vm: {runtime: {}}}, state: {lang: 'sql', libraryTarget: 'i80386'},
        selectedSqlProfile: () => 'sqlite-dos',
        activeCode: () => 'SELECT 42;',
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
