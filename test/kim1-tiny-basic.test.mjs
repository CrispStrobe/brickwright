// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createLibraryKim1TinyBasic, libraryMedia, libraryLicenseUrl, localizedMedia, kim1TinyBasicListing} from
    '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';

const item = libraryMedia.find(entry => entry.id === 'kim1-tiny-basic');

test('Tiny BASIC is an immutable GPL KIM-1 entry with the corresponding source', () => {
    assert.equal(item.machine, 'kim1');
    assert.equal(item.license, 'GPL-3.0-only');
    assert.match(item.revision, /^[0-9a-f]{40}$/);
    assert.match(item.kim1Basic.sha256, /^[0-9a-f]{64}$/);
    const path = '/' + item.revision + '/projects/kim1-tiny-basic/';
    assert.ok(new URL(libraryLicenseUrl(item)).pathname.endsWith(path + 'COPYING'));
    assert.ok(new URL(item.supportSource.url).pathname.endsWith(path + 'tinybasic-source.zip'));
    assert.match(localizedMedia(item, 'de').summary, /LIST und RUN/);
});

test('the BASIC terminal rejects corrupt downloaded bytes and forwards cancellation', async t => {
    const controller = new AbortController();
    const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.ok(new URL(url).pathname.endsWith('/projects/kim1-tiny-basic/tinybasic.bin'));
        assert.equal(options.signal, controller.signal);
        return new Response(new Uint8Array(item.kim1Basic.size));
    });
    await assert.rejects(createLibraryKim1TinyBasic(item, 'en', controller.signal), /sha256 mismatch/);
    controller.abort();
    await assert.rejects(createLibraryKim1TinyBasic(item, 'en', controller.signal), {name: 'AbortError'});
    assert.equal(fetch.mock.callCount(), 1);
});

test('Save BASIC extracts the latest guest LIST and keeps the original source text', () => {
    const earlier = 'KIM> 0200 G\r\nTiny BASIC\r\n> LIST\r\r\n10 END\r\n> ';
    const listing = '10 LET A=7\n20 REM >LIST\n30 PRINT "TOTAL";A*7\n40 END\n';
    assert.equal(kim1TinyBasicListing(earlier + 'LIST\r\r\n' + listing.replace(/\n/g, '\r\n') + '> '), listing);
    assert.equal(kim1TinyBasicListing('opped old history\r\n> LIST\r\r\n> '), '');
    assert.throws(() => kim1TinyBasicListing('> LIST\r\r\nError 6\r\n> '), /did not return a BASIC listing/);
    assert.throws(() => kim1TinyBasicListing('> RUN\r\r\nTOTAL49\r\n> '), /did not return a BASIC listing/);
    assert.throws(() => kim1TinyBasicListing('> LIST\r\r\n10 END\r\n'), /did not return a BASIC listing/);
});

test('Tiny BASIC export owns the serial command and cancels it when the terminal closes', async () => {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-machines/kim1-tty.js', import.meta.url), 'utf8');
    const scheduler = new Set();
    const writes = [];
    const saves = [];
    let returnPrompt = false;
    const engine = {
        createKim1Machine: () => ({cpu: {cycles: 0}, running: true, ttyOutput: '', frontPanel: {incoming: []}}),
        controlKim1Machine (machine, verb, input) {
            if (verb === 'sendTty') {
                writes.push(input);
                machine.input = input;
            }
            return true;
        },
        stepKim1Machine (machine) {
            machine.cpu.cycles += 100_000;
            if (!machine.ttyOutput) machine.ttyOutput = 'KIM>';
            if (machine.input === '0200 G') machine.ttyOutput += ' Tiny BASIC\r\n> ';
            if (machine.input === 'LIST\r') machine.ttyOutput += 'LIST\r\r\n10 END\r\n';
            if (returnPrompt) {
                machine.ttyOutput += '> ';
                returnPrompt = false;
            }
            machine.input = null;
            return 100_000;
        }
    };
    const factory = source.replace(/^import .*;$/m, '').replace('export async function', 'async function')
        .replace(/await import\(\/\*[^]*?\*\/ 'bw-board\/kim1-machine\.js'\)/, 'engine');
    const create = Function('engine', 'setTimeout', 'clearTimeout', `${factory}\nreturn createKim1Tty;`)(
        engine, callback => { scheduler.add(callback); return callback; }, callback => scheduler.delete(callback)
    );
    const runTimer = () => {
        const [callback] = scheduler;
        assert.ok(scheduler.delete(callback));
        callback();
    };
    const terminal = await create({
        setup () {},
        boot: '0200 G',
        bootPrompt: /Tiny BASIC[\s\S]*\r\n>\s*$/,
        textExport: {label: 'Save BASIC', command: 'LIST', ready: /\r\n>\s*$/, notReady: 'Wait for BASIC',
            save: transcript => { saves.push(kim1TinyBasicListing(transcript)); }}
    });
    await assert.rejects(terminal.exportFiles(), /Wait for BASIC/);
    terminal.start();
    runTimer();
    runTimer();
    const saved = terminal.exportFiles();
    assert.equal(terminal.send('RUN'), false);
    await assert.rejects(terminal.exportFiles(), /Wait for BASIC/);
    for (let i = 0; i < 10; i++) runTimer();
    assert.deepEqual(saves, [], 'an idle gap in LIST must not save a partial listing');
    assert.equal(terminal.send('RUN'), false);
    returnPrompt = true;
    runTimer();
    await saved;
    assert.deepEqual(saves, ['10 END\n']);
    const cancelled = terminal.exportFiles();
    terminal.dispose();
    await assert.rejects(cancelled, {name: 'AbortError'});
    assert.deepEqual(writes, ['0200 G', 'LIST\r', 'LIST\r']);
    assert.equal(scheduler.size, 0);
});
