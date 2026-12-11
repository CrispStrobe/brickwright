// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {gunzipSync} from 'node:zlib';
import {runCompiledWasm} from '../packages/crisp-basic/src/compiled-wasm.mjs';
import {graphicsOperation, GRAPHICS_OPERATIONS as op} from '../packages/crisp-basic/src/graphics-protocol.mjs';
import * as api from '../packages/crisp-basic/examples/electron-starter/web/learning.mjs';
import {liveListing} from '../scripts/lib/electron-z80.mjs';
import {LiveBbcZ80Runner} from '../overlay/scratch-gui/src/lib/bw-basic/live-bbc-z80.js';
import {archiveLimit, exportPreview, importPreview} from '../overlay/scratch-gui/src/lib/bw-basic/electron-archive.js';
import {openLearnerBook, z80Book} from '../overlay/scratch-gui/src/lib/bw-basic/z80-work.js';
import {decodeBbcNumber} from '../overlay/scratch-gui/src/lib/bw-basic/z80-projects.js';
import {encodeBbcIntegers, decodeBbcIntegers, makeWasmRecords} from '../overlay/scratch-gui/src/lib/bw-basic/electron-wasm-records.js';

const load = path => readFile(new URL('../' + path, import.meta.url));
const today = new Date(2026, 11, 10);

function fixture() {
    const data = new Map();
    const open = () => ({getItem: k => data.get(k), setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k)});
    const reload = () => z80Book(open, api.progressBook(open));
    const read = id => reload().read(id, '1');
    const count = id => reload().results(id, '1')?.count;
    // A new compiled instance and a fresh book every time. Stub the display
    // here to isolate the record protocol. The Controller tests use real SDL.
    async function play(id, keys, {language = 'en', slot = '1', rememberVisitors, tick, save = true} = {}) {
        const binary = await load('overlay/scratch-gui/static/electron-wasm/' + id + '-' + language + '.wasm.bin');
        const {workspace, commit} = makeWasmRecords({book: reload(), slot, id, rememberVisitors, today});
        let index = 0;
        const result = await runCompiledWasm(gunzipSync(binary), {workspace, onGraphics(operation) {
            if (operation === op.INKEY || operation === op.GET) {
                assert.ok(index < keys.length, 'Extra keyboard read in ' + id);
                tick?.();
                return [keys.charCodeAt(index++) || -1];
            }
            return Array(graphicsOperation(operation).resultsCount).fill(0);
        }});
        assert.equal(result.exitCode, 0, id + ': ' + Buffer.from(result.stderr).toString());
        assert.equal(index, keys.length);
        if (save) commit(result.workspace);
        return result.workspace;
    }
    async function z80(id, keys) {
        const [com, source] = await Promise.all([load('overlay/scratch-gui/static/roms/bbcbasic.com'),
            load('packages/crisp-basic/examples/electron-starter/' + id + '.bas')]);
        const runner = new LiveBbcZ80Runner({com, now: () => 1000}).start(liveListing(source.toString(), id, 'en'),
            {learner: {book: reload(), id, slot: '1', today}});
        for (const key of keys) assert.ok(runner.feedKey(key.charCodeAt(0)));
        const result = runner.runToCompletion();
        assert.ok(result.waiting, result.reason);
    }
    return {data, reload, play, z80, read, count, context: (slot = '1', id = 'intro') => ({book: reload(), api, open, slot, id})};
}

const de = {language: 'de'};

test('Z80 to compiled German PIANO and back retains the score, rest and tempo in one learner slot', async () => {
    const {z80, play, reload, read} = fixture();
    await z80('piano', 'as');
    assert.deepEqual(read('piano')['pianoScore%'], [321, 323]);
    await play('piano', ' d+Q', de);
    assert.deepEqual(read('piano')['pianoScore%'], [321, 323, 320, 325]);
    await z80('piano', 'a');
    assert.deepEqual(read('piano')['pianoScore%'], [321, 323, 320, 325, 321]);
    assert.equal(read('piano')['pianoTempo%'], 160);
    await play('piano', 'AQ', {slot: '2'});
    assert.equal(reload().results('piano', '2').count, 1);
    reload().clear('intro', '1');
    assert.equal(read('piano'), null);
    assert.deepEqual(reload().results('intro', '2'), {count: 1});
});

test('KEYBOARD preserves older lesson counters, defaults and local dates, RIVERGAME remembers wins', async () => {
    const {play, reload} = fixture();
    const prior = Array(328).fill(0);
    prior[1] = 2;
    reload().progress.write('keyboard', '1', prior);
    await play('keyboard', '1xa\t9Q');
    await play('keyboard', '1xa\t9Q', de);
    const scores = reload().progress.read('keyboard', '1');
    assert.equal(scores.length, 582);
    assert.deepEqual(scores.slice(1, 3), [4, 2]);
    assert.deepEqual(scores.slice(575), [1, 3, 7, 14, 30, 60, 2]);
    assert.deepEqual(reload().progress.days('1')[0].slice(0, 3), [Date.UTC(2026, 11, 10) / 86400000, 2, 2]);
    await play('rivergame', 'C0FCG0CQ');
    await play('rivergame', 'C0FCG0CQ', de);
    assert.deepEqual(reload().progress.read('rivergame', '1').slice(0, 3), [2, 2, 14]);
});

test('GREETER shares only counters until opt-in and keeps visitor text as data', async () => {
    const {play, read, reload, data} = fixture();
    const guest = await play('greeter', 'Jane\rTSecret\rQ');
    assert.deepEqual(Object.keys(guest).sort(), ['progress.in', 'progress.out']);
    assert.doesNotMatch(JSON.stringify([...data.values()]), /Jane|Secret/);
    const personal = await play('greeter', 'Mäya\rTHallo "Q":END\rS2Q', {rememberVisitors: true});
    await play('greeter', 'mäya\rQ', {...de, rememberVisitors: true});
    const work = read('greeter');
    assert.equal(work['visitor$'][0], 'Mäya');
    assert.equal(work['visits%'][0], 2);
    assert.equal(work['phrase$'][0], 'Hallo "Q":END');
    assert.equal(work['style%'][0], 2);
    const {workspace, commit} = makeWasmRecords({book: reload(), id: 'greeter', slot: '1'});
    assert.deepEqual(Object.keys(workspace), ['progress.in']);
    assert.equal(commit({'project.out': personal['project.out']}), false);
    assert.deepEqual(read('greeter'), work);
    await play('greeter', 'Mäya\rFYQ\r', {rememberVisitors: true});
    assert.doesNotMatch(JSON.stringify([...data.values()]), /Mäya|Hallo/);
});

test('SKETCH restores redo, PATTERNS restores the 00 bookmark and GOMOKU counts a solved position once', async () => {
    const {play, read, count} = fixture();
    await play('sketch', 'D\rUQ');
    assert.equal(count('sketch'), 1);
    await play('sketch', 'YQ', de);
    assert.equal(count('sketch'), 2);
    await play('patterns', '00Q');
    assert.equal(read('patterns'), null);
    await play('patterns', '00S12  Q');
    const first = read('patterns');
    await play('patterns', 'BQ', de);
    const second = read('patterns');
    assert.equal(second['livePair%'], 1);
    assert.equal(second['liveBookmark%'], 13);
    assert.equal(second.patternPhase, first.savedPhase);
    assert.equal(second.savedPhase, first.patternPhase);
    await play('gomoku', 'TH Q');
    await play('gomoku', 'TH Q', de);
    assert.equal(count('gomoku'), 1);
});

test('DODGEMS switches the two course records and BUGZAP appends interrupted attempts', async () => {
    const {play, read} = fixture();
    await play('dodgems', 'JTN9Q');
    await play('dodgems', 'TQ', de);
    assert.deepEqual(read('dodgems'), {'rings%': 0, 'best%': 6, 'otherBest%': 1, 'speed%': 9});
    await play('bugzap', ' RQ');
    await play('bugzap', ' RQ', de);
    assert.deepEqual(read('bugzap')['tryResult%'], [2, 2]);
    assert.deepEqual(read('bugzap')['tryRun%'], [1, 3]);
});

test('MARSLANDER stores a crash code, then a practice landing with fuel and award', async t => {
    const {play, read} = fixture();
    let now = 10000;
    t.mock.method(Date, 'now', () => now);
    t.mock.method(performance, 'now', () => now);
    const tick = () => { now += 200; };
    await play('marslander', 'B' + '\0'.repeat(15) + 'Q', {tick});
    await play('marslander', 'T' + '\0'.repeat(50) + 'Q', {...de, tick});
    const history = read('marslander');
    assert.deepEqual(history['flightReason%'], [2, 0]);
    assert.deepEqual(history['flightStatus%'], [2, 1]);
    assert.deepEqual(history['flightPractice%'], [0, -1]);
    assert.deepEqual(history['flightAward%'], [0, 3192]);
    assert.equal(decodeBbcNumber(history.flightFuel[1]).toFixed(1), '71.4');
});

test('TURTLE exchanges fractional poses and undo with the Z80 while leaving commands behind', async () => {
    const {z80, play, read, data} = fixture();
    await play('turtle', 'F 0.75\rF 4\rGRID\rPAINT X; F 3\rINK 3; R 90; F 5\rQ\r');
    assert.equal(decodeBbcNumber(read('turtle').otherX), 644.75);
    await z80('turtle', 'Z\rFREE\rZ\r');
    assert.equal(decodeBbcNumber(read('turtle').turtleX), 640.75);
    await play('turtle', 'F 0.5\rQ\r', de);
    assert.equal(decodeBbcNumber(read('turtle').turtleX), 641.25);
    assert.equal(read('turtle')['otherLines%'], 1);
    assert.doesNotMatch(JSON.stringify([...data.values()]), /PAINT|FREE|INK/);
});

test('SOLVER can save before walking, then restore an edited board, stamps, robot and undo', async () => {
    const {play, read, data} = fixture();
    await play('solver', '8NPQ');
    assert.equal(read('solver')['walkReady%'], 0);
    await play('solver', '2DW \rPAINT X;R 90;F 2\rRULE RFLB\rQ\r');
    assert.equal(read('solver')['walkSteps%'], 2);
    await play('solver', 'Z\rQ\r', de);
    const saved = read('solver');
    assert.equal(saved['walkSteps%'], 1);
    assert.equal(saved['robotRule$'], 'RFLB');
    assert.equal(saved['maze%'][2], 1029);
    assert.equal(saved['memory%'][23], 89 * 8192);
    assert.ok(saved['memory%'].every(n => n % 8192 === 0));
    assert.doesNotMatch(JSON.stringify([...data.values()]), /PAINT|RULE |R 90/);
});

test('reject damaged snapshots before writing either half, ignore unselected files and invalid slots', async () => {
    const {play, data, reload} = fixture();
    const book = reload();
    const {commit} = makeWasmRecords({id: 'greeter', slot: '1', book, rememberVisitors: true});
    const files = await play('greeter', 'Ada\rQ', {rememberVisitors: true, save: false});
    assert.throws(() => commit({...files, 'project.out': files['project.out'].slice(0, -1)}), /string/);
    assert.throws(() => commit({...files, 'progress.out': encodeBbcIntegers(Array(8).fill(-1))}), /lesson/);
    assert.throws(() => commit({...files, 'progress.out': new Uint8Array(41)}), /length/);
    assert.throws(() => makeWasmRecords({id: 'piano', book, slot: '0'}), /learner/);
    assert.equal(makeWasmRecords({id: 'intro', book, slot: '1'}).commit(files), false);
    assert.equal(data.size, 0);
});

test('BBC integer transport handles signed extremes and rejects fractional or truncated numbers', () => {
    const values = [-2147483648, -1, 0, 2147483647];
    assert.deepEqual(decodeBbcIntegers(encodeBbcIntegers(values), 4), values);
    assert.throws(() => encodeBbcIntegers([2147483648]), /integer/);
    assert.throws(() => decodeBbcIntegers(Uint8Array.of(0, 0, 0, 0, 127), 1), /integer/);
    assert.throws(() => decodeBbcIntegers(new Uint8Array(4), 1), /length/);
});

test('transfer all twelve activities between two stores, including 730 days and optional visitors', async t => {
    const source = fixture();
    const {play} = source;
    await source.z80('piano', 'as');
    await play('keyboard', '1xa\t9Q');
    await play('greeter', 'Mäya\rTHallo!\rQ', {rememberVisitors: true});
    await play('rivergame', 'C0FCG0CQ');
    await play('solver', '2DW \rPAINT X;R 90;F 2\rRULE RFLB\rQ\r');
    await play('turtle', 'F 0.75\rF 4\rGRID\rPAINT X; F 3\rQ\r');
    await play('sketch', 'D\rUQ');
    await play('patterns', '00S12  Q');
    await play('gomoku', 'TH Q');
    await play('dodgems', 'JTN9Q');
    await play('bugzap', ' RQ');
    let now = 10000;
    t.mock.method(Date, 'now', () => now);
    t.mock.method(performance, 'now', () => now);
    await play('marslander', 'B' + '\0'.repeat(15) + 'Q', {tick: () => { now += 200; }});
    const first = source.reload();
    const [latest] = first.progress.days('1')[0];
    source.data.set('crisp-starter-v1-1-keyboard-days', JSON.stringify(
        Array.from({length: 730}, (_, i) => [latest - i, 100, 2, 10, 30])));
    const plan = exportPreview(source.context());
    const names = plan.rows.map(row => row.name);
    assert.equal(names.length, 13);
    assert.equal(first.results('intro', '1').count, 12);
    const shared = plan.encode(names.filter(name => name !== 'visitors'));
    assert.doesNotMatch(shared, /Mäya|Hallo|visitor|PAINT|\bRULE\b|slot|crisp-starter|bw-electron/);
    const personal = plan.encode(names);
    assert.match(personal, /Mäya/);
    const target = fixture();
    const preview = importPreview(target.context('3'), personal);
    assert.equal(target.data.size, 0);
    assert.doesNotMatch(JSON.stringify(preview.rows), /Mäya|Hallo/);
    preview.apply(names.filter(name => name !== 'visitors'));
    assert.equal(target.reload().read('greeter', '3'), null);
    assert.equal(target.reload().results('intro', '3').count, 12);
    const consent = importPreview(target.context('3', 'greeter'), personal);
    assert.deepEqual(consent.rows.map(r => [r.name, r.replaces]), [['greeter', true], ['visitors', false]]);
    consent.apply(['visitors']);
    assert.equal(target.reload().progress.days('3').length, 730);
    assert.equal(exportPreview(target.context('3')).encode(names), personal);
    assert.equal(target.reload().results('intro', '1'), null);
    assert.equal(target.reload().results('intro', '2'), null);
    await target.play('piano', 'dQ', {...de, slot: '3'});
    assert.deepEqual(target.reload().read('piano', '3')['pianoScore%'], [321, 323, 325]);
    const edited = exportPreview(target.context('3', 'piano')).encode(['piano']);
    const back = importPreview(source.context('1', 'piano'), edited);
    assert.equal(back.rows[0].replaces, true);
    assert.throws(() => back.apply(['piano']), /Confirm/);
    back.apply(['piano'], true);
    await source.z80('piano', 'a');
    assert.deepEqual(source.read('piano')['pianoScore%'], [321, 323, 325, 321]);
    assert.equal(source.read('greeter')['visitor$'][0], 'Mäya');
});

test('an activity only sees its own records, including legacy KEYBOARD with no prior history', async () => {
    const source = fixture();
    const target = fixture();
    await source.play('piano', 'ASDQ');
    await target.play('keyboard', '1xa\t9Q');
    await target.play('piano', 'AQ');
    source.reload().progress.write('keyboard', '1', Array(328).fill(0));
    const text = exportPreview(source.context()).encode(['piano', 'keyboard']);
    const preview = importPreview(target.context('1', 'keyboard'), text);
    assert.deepEqual(preview.rows.map(r => r.name), ['keyboard']);
    assert.throws(() => preview.apply(['piano']));
    assert.throws(() => preview.apply([]));
    assert.throws(() => preview.apply(['keyboard', 'keyboard']));
    preview.apply(['keyboard'], true);
    assert.deepEqual(target.reload().progress.days('1'), []);
    assert.equal(target.data.has('crisp-starter-v1-1-keyboard-days'), false);
    assert.equal(target.reload().progress.read('keyboard', '1').length, 328);
    assert.equal(target.count('piano'), 1);
    assert.deepEqual(importPreview(target.context('3', 'turtle'), text).rows, []);
    assert.throws(() => exportPreview(source.context('4')));
    assert.throws(() => importPreview(target.context('1', 'clock'), text));
});

test('refuse an entire malformed file, even when the invalid activity is not currently selected', async () => {
    const {play, context, data} = fixture();
    await play('piano', 'ASQ');
    await play('keyboard', '1xa\t9Q');
    await play('greeter', 'Ada\rQ', {rememberVisitors: true});
    const text = exportPreview(context()).encode(['piano', 'keyboard', 'visitors']);
    const before = new Map(data);
    for (const damage of [
        file => { file.version = 2; },
        file => { file.format = 'basic'; },
        file => { file.slot = '1'; },
        file => { file.records.push(file.records[0]); },
        file => { file.records[0].name = '__proto__'; },
        file => { file.records[0].value['pianoScore%'][0] = -1; },
        file => { file.records[1].value.scores[1] = -1; },
        file => { file.records[1].value.days[0][0]++; },
        file => { file.records[1].value.days = []; },
        file => { file.records[2].value['visitor$'][0] = 'A\rB'; },
        file => { file.records[2].value.source = 'END'; }
    ]) {
        const file = JSON.parse(text);
        damage(file);
        assert.throws(() => importPreview(context('2', 'piano'), JSON.stringify(file)));
    }
    assert.throws(() => importPreview(context('1'), text + ' '.repeat(archiveLimit)));
    assert.throws(() => importPreview(context('1'), text.slice(0, -2)));
    assert.deepEqual(data, before);
});

test('recheck saved data before replacement and restore earlier writes on a quota error', async () => {
    const {context, play, data, reload} = fixture();
    await play('piano', 'ASQ');
    await play('rivergame', 'C0FCG0CQ');
    await play('piano', 'ASDQ', {slot: '2'});
    const names = ['piano', 'rivergame'];
    const text = exportPreview(context()).encode(names);
    const stale = importPreview(context('2'), text);
    await play('rivergame', 'HQ', {slot: '2'});
    const before = new Map(data);
    assert.throws(() => stale.apply(names, true), /changed/);
    assert.deepEqual(data, before);
    const target = context('2');
    const store = target.open();
    let writes = 0;
    const limited = {...store, setItem (k, v) {
        if (++writes === 2) throw Error('Quota exceeded');
        store.setItem(k, v);
    }};
    const preview = importPreview({...target, open: () => limited}, text);
    assert.throws(() => preview.apply(names, true), /Quota/);
    assert.equal(writes, 3);
    assert.deepEqual(data, before);
    assert.equal(reload().results('piano', '2').count, 3);
});

test('a browser without storage can import, edit and export until the tab is closed', async () => {
    const {context, play} = fixture();
    await play('keyboard', '1xa\t9Q');
    await play('piano', 'ASQ');
    const text = exportPreview(context()).encode(['keyboard', 'piano']);
    const denied = () => { throw Error('Storage unavailable'); };
    const book = openLearnerBook(denied, api);
    const temporary = {api, book, open: denied, id: 'intro', slot: '2'};
    assert.equal(book.persistent, false);
    assert.equal(book.progress.persistent, false);
    importPreview(temporary, text).apply(['keyboard', 'piano']);
    assert.equal(book.progress.days('2').length, 1);
    assert.equal(exportPreview(temporary).encode(['keyboard', 'piano']), text);
    const work = book.read('piano', '2');
    work['pianoTempo%'] = 180;
    book.write('piano', '2', work);
    const edited = exportPreview(temporary).encode(['piano']);
    importPreview(context(), edited).apply(['piano'], true);
    assert.equal(context().book.read('piano', '1')['pianoTempo%'], 180);
    assert.equal(openLearnerBook(denied, api).results('intro', '2'), null);
});

test('read-only browser storage keeps earlier work available for temporary recovery', async () => {
    const {play, context} = fixture();
    await play('piano', 'ASQ');
    const {open} = context();
    const readOnly = () => ({...open(), setItem () { throw Error('No space left'); }});
    const book = openLearnerBook(readOnly, api);
    assert.equal(book.persistent, false);
    assert.equal(book.results('piano', '1').count, 2);
    book.clear('piano', '1');
    assert.equal(book.results('piano', '1'), null);
    assert.equal(context().book.results('piano', '1').count, 2);
});
