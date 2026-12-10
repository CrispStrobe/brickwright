// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {VduDecoder} from 'bw-board/vdu-decoder.js';
import {progressBook} from '../packages/crisp-basic/examples/electron-starter/web/learning.mjs';
import {LiveBbcZ80Runner} from '../overlay/scratch-gui/src/lib/bw-basic/live-bbc-z80.js';
import {z80Book} from '../overlay/scratch-gui/src/lib/bw-basic/z80-work.js';
import {checkpoint} from '../overlay/scratch-gui/src/lib/bw-basic/z80-checkpoint.js';
import {prepareRecords} from '../scripts/lib/electron-z80-records.mjs';
import {createCrispBasicPackage} from '../scripts/package-crispbasic.mjs';

const [{files}, com] = await Promise.all([
    createCrispBasicPackage(undefined, {bundled: true}),
    readFile(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url))
]);

function fixture() {
    const data = new Map();
    const open = () => ({getItem: k => data.get(k), setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k)});
    const reload = () => z80Book(open, progressBook(open));
    function start(id, {language = 'en', slot = '1', book = reload(), ...options} = {}) {
        const name = 'electron-z80/' + (language === 'de' ? 'de-' : '') + id + '.bas';
        const learner = {book, id, slot, today: new Date(2026, 11, 10), ...options};
        const runner = new LiveBbcZ80Runner({com, now: () => 1000}).start(files.get(name).toString(), {learner});
        return (keys = '') => {
            for (const key of keys) assert.ok(runner.feedKey(key.charCodeAt(0)));
            const result = runner.runToCompletion();
            const events = new VduDecoder().pushAll(Buffer.from(result.output, 'latin1'));
            const text = events.slice(events.findLastIndex(e => e.type === 'cls') + 1)
                .filter(e => e.type === 'char').map(e => e.char).join('');
            assert.doesNotMatch(text, / at line \d+/);
            assert.ok(result.waiting, result.reason + ' ' + text.slice(-160));
            return text;
        };
    }
    return {data, reload, start};
}

test('English and German share KEYBOARD history, practice plan, in-app totals and RIVERGAME wins', () => {
    const {start, reload} = fixture();
    start('keyboard')('1xa\t9S\x89\r');
    const book = reload();
    const values = book.progress.read('keyboard', '1');
    assert.equal(values.length, 582);
    assert.deepEqual(values.slice(1, 3), [1, 1]);
    assert.deepEqual(book.progress.days('1')[0].slice(0, 3), [Date.UTC(2026, 11, 10) / 86400000, 1, 1]);
    const de = start('keyboard', {language: 'de'});
    assert.match(de('9'), /Treffer 1 +Fehler 1/);
    assert.match(de('S'), /Stufe 12 Tage/);
    start('rivergame')('C0FCG0C');
    assert.match(start('rivergame', {language: 'de'})('L'), /Siege 1Optimal 1/);
    assert.equal(reload().progress.read('rivergame', '1')[7], 1);
    assert.equal(reload().results('intro', '2'), null);
    book.clear('keyboard', '1');
    assert.deepEqual(reload().progress.days('1'), []);
    assert.deepEqual(reload().results('intro', '1'), {count: 1});
});

test('GREETER defaults to counters alone and restores only the opted-in visitor book', () => {
    const {data, reload, start} = fixture();
    const guest = start('greeter');
    assert.match(guest(), /THIS SESSION ONLY/);
    guest('Jane\rTSecret\r');
    assert.doesNotMatch(JSON.stringify([...data.values()]), /Jane|Secret/);
    const personal = start('greeter', {remember: true});
    assert.match(personal(), /REMEMBER VISITORS/);
    assert.match(personal('Mäya\rTHallo "Q":END\rS2'), /Formal voice/);
    const book = reload();
    const record = book.read('greeter', '1');
    assert.equal(record['visitor$'][0], 'Mäya');
    assert.equal(record['phrase$'][0], 'Hallo "Q":END');
    assert.equal(record['style%'][0], 2);
    assert.doesNotMatch(start('greeter')(), /Mäya/);
    assert.equal(book.read('greeter', '2'), null);
    const next = start('greeter', {language: 'de', remember: true});
    assert.match(next('mäya\r'), /Förmlich.*Besuch 2.*Hallo "Q":END/);
    next('FY');
    assert.doesNotMatch(JSON.stringify([...data.values()]), /Mäya|Hallo/);
});

test('SKETCH redo, clear recovery and a full 512-mark canvas survive new interpreters', () => {
    const {start, reload} = fixture();
    start('sketch')('D\rU');
    const de = start('sketch', {language: 'de'});
    assert.match(de(), /ZÜGE 1\/512/);
    assert.match(de('Y'), /ZÜGE 2\/512/);
    de('C');
    assert.match(start('sketch')('U'), /MARKS 2\/512/);
    const book = reload();
    const full = book.read('sketch', '1');
    full['sketchLines%'] = Array.from({length: 256}, () => full['sketchLines%']).flat();
    full['sketchCount%'] = full['sketchStored%'] = 512;
    book.write('sketch', '1', full);
    const again = start('sketch');
    assert.match(again(), /MARKS 512\/512/);
    again('U');
    assert.equal(reload().read('sketch', '1')['sketchCount%'], 511);
});

test('TURTLE keeps precise poses, stamps and independent undo on both pages, with no command text', () => {
    const {data, reload, start} = fixture();
    start('turtle')('F 0.75\rF 4\rGRID\rPAINT X; F 3\rINK 3; R 90; F 5\r');
    const de = start('turtle', {language: 'de'});
    assert.match(de(), /\(6,4\).*Striche 2\/512/);
    assert.match(de('Z\r'), /\(1,4\).*Farbe 2.*Striche 1\/512.*\[X\]/);
    assert.match(de('FREE\rZ\rF 0.5\r'), /X 641 +Y 576.*Striche 2\/512/);
    assert.doesNotMatch(JSON.stringify([...data.values()]), /PAINT|INK|FREE/);
    const invalid = reload().read('turtle', '1');
    invalid['otherTo%'][0] += 2;
    assert.throws(() => reload().write('turtle', '1', invalid), /Invalid Electron/);
    assert.deepEqual(reload().results('turtle', '1'), {count: 3});
});

test('PIANO score and GOMOKU solved flags survive restart without duplicating a win', () => {
    const {start, reload} = fixture();
    start('piano')('as d+');
    assert.match(start('piano', {language: 'de'})(), /160 BPM.*4\/96/);
    assert.equal(reload().read('piano', '1')['pianoScore%'][2] & 15, 0);
    start('gomoku')('TH ');
    const de = start('gomoku', {language: 'de'});
    assert.match(de('T'), /Gelöst 1\/6/);
    assert.match(de('H '), /Gelöst 1\/6/);
    assert.deepEqual(reload().results('intro', '1'), {count: 2});
    reload().clear('intro', '1');
    assert.equal(reload().results('intro', '1'), null);
});

test('bad records, unavailable storage, abandoned runs and malformed CALLs cannot replace work', () => {
    const {start, reload, data} = fixture();
    const key = 'bw-electron-z80-v1-1-piano';
    for (const invalid of ['{', 'null', '{"pianoTotal%":97}', ' '.repeat(64001)]) {
        data.set(key, invalid);
        assert.equal(reload().read('piano', '1'), null);
    }
    const blocked = () => { throw Error('no storage'); };
    const book = z80Book(blocked, progressBook(blocked));
    assert.equal(book.persistent, false);
    let active = true;
    const run = start('piano', {book, current: () => active});
    run('a');
    active = false;
    run('s');
    assert.match(start('piano', {book})(), /1\/96/);
    const service = checkpoint({book, id: 'piano', slot: '1'});
    const memory = new Uint8Array(65536);
    assert.throws(() => service(4, memory, 0), /CALL/);
    memory[0] = 7;
    assert.throws(() => service(4, memory, 0), /field type/);
    assert.deepEqual(book.results('piano', '1'), {count: 1});
    assert.throws(() => prepareRecords('PROCmain\nEND', 'keyboard'), /checkpoint/);
});
