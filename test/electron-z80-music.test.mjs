// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {VduDecoder} from 'bw-board/vdu-decoder.js';
import {LiveBbcZ80Runner} from '../overlay/scratch-gui/src/lib/bw-basic/live-bbc-z80.js';
import {createCrispBasicPackage} from '../scripts/package-crispbasic.mjs';

const [{files}, com] = await Promise.all([
    createCrispBasicPackage(undefined, {bundled: true}),
    readFile(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url))
]);

function open(id, lang) {
    const prefix = 'electron-z80/' + (lang === 'de' ? 'de-' : '');
    const source = files.get(prefix + id + '.bas').toString();
    const sounds = [];
    const decoder = new VduDecoder();
    let clock = 0, offset = 0, screen = '', result;
    const runner = new LiveBbcZ80Runner({com, now: () => clock, onSound: record => sounds.push(record)}).start(source);
    // A wait can be a key read or a full SOUND queue. Advance the same
    // clock in both cases, never substitute audio or an interpreter mock.
    function advance(ms = 0) {
        assert.ok(!result?.done, screen.slice(-240));
        clock += ms;
        for (let i = 0; i < 420; i++) {
            result = runner.pump(500000);
            if (result.done || result.waiting) break;
            clock += 16;
        }
        assert.ok(result.done || result.waiting);
        const events = decoder.pushAll(Buffer.from(result.output.slice(offset), 'latin1'));
        offset = result.output.length;
        for (const event of events) {
            if (event.type === 'cls') screen = '';
            if (event.type === 'char') screen += event.char;
        }
        assert.doesNotMatch(screen, / at line \d+/);
        if (result.done) assert.equal(result.reason, 'ok');
        return events;
    }
    function keys(text) {
        for (const key of text) {
            assert.ok(runner.feedKey(key.charCodeAt(0)));
            advance();
        }
    }
    function check(en, de = en) {
        const expected = lang === 'de' ? de : en;
        assert.ok(screen.includes(expected), JSON.stringify({expected, screen: screen.slice(-440)}));
    }
    const initial = advance();
    assert.ok(initial.some(event => event.type === 'mode' && event.n === 1));
    const notes = () => sounds.filter(record => record.action === 'note');
    function finish() {
        keys('Q');
        assert.ok(result.done, screen.slice(-240));
    }
    return {advance, keys, check, finish, initial, notes, sounds};
}

for (const lang of ['en', 'de']) {
    test(lang + ' PIANO records two notes and a rest, replays and grades an ear exercise', () => {
        const {advance, keys, check, finish, notes, sounds} = open('piano', lang);
        keys('a');
        check('Note C4   Pitch 53', 'Ton C4   Tonhöhe 53');
        keys('w ');
        check('REST   1/8', 'PAUSE   1/8');
        assert.deepEqual(notes().map(n => [n.channel, n.amplitude, n.pitch, n.duration]), [
            [1, -12, 53, 4], [1, -12, 57, 4], [1, 0, 0, 1]
        ]);
        keys('5');
        check('2/96');
        keys('5\r');
        check('Playing 1/3', 'Spiele 1/3');
        advance(200);
        check('Playing 2/3', 'Spiele 2/3');
        advance(200);
        check('Playing 3/3', 'Spiele 3/3');
        assert.deepEqual(notes().slice(-3).map(n => n.pitch), [53, 57, 0]);
        advance(200);
        keys('3\bs');
        check('Misses 1    Hints 1', 'Fehler 1    Tipps 1');
        keys('aw ');
        check('Phrase complete!', 'Geschafft!');
        keys('3\tc');
        check('Electron');
        check('4/96');
        check('Note C4   Pitch 53', 'Ton C4   Tonhöhe 53');
        finish();
        assert.equal(sounds.at(-1).action, 'off');
    });
    test(lang + ' BYE edits, undoes and runs a six-note loop through the four-slot queue', () => {
        const {advance, keys, check, finish, notes} = open('bye', lang);
        const prefix = 'electron-z80/' + (lang === 'de' ? 'de-' : '');
        assert.deepEqual(files.get(prefix + 'piano.bas').toString().match(/=150\b/g), ['=150']);
        assert.deepEqual(files.get(prefix + 'sketch.bas').toString().match(/=16\b/g), ['=16']);
        check('PIANO: change =150 to =90.', 'PIANO: Ändere =150 in =90.');
        keys('NN');
        check('SKETCH: change =16 to =8.', 'SKETCH: Ändere =16 in =8.');
        keys('L\x89\x89\x89\x8b2EMia\rU');
        check('See you at the keys!', 'Bis zum nächsten Mal!');
        keys('US');
        check('30 PRINT "Mia"');
        check('40 SOUND 1,-7,85,3');
        check('I% = 1 / 6');
        keys('R');
        assert.equal(notes().length, 1 + 4);
        advance(400);
        check('Loop complete.', 'Schleife beendet.');
        const loop = notes().slice(1);
        assert.deepEqual(loop.map(n => n.pitch), [85, 85, 85, 85, 85, 85]);
        assert.deepEqual(loop.map(n => n.at - loop[0].at), [0, 150, 300, 450, 600, 750]);
        advance(1000);
        keys('\r');
        advance(500);
        check('Mia'.repeat(6));
        check('Press any key to finish', 'Eine Taste zum Beenden');
        assert.equal(notes().length, 13);
        finish();
    });
    test(lang + ' BYE plays the three-note farewell without entering the workshop', () => {
        const {keys, check, finish, notes} = open('bye', lang);
        keys(' ');
        check('See you at the keys!', 'Bis zum nächsten Mal!');
        assert.deepEqual(notes().map(n => [n.pitch, n.duration]), [[81, 3], [69, 3], [53, 6]]);
        finish();
    });
    test(lang + ' GOMOKU colours, computer reply and two-move undo', () => {
        const {keys, check, finish, initial, notes} = open('gomoku', lang);
        const colours = initial.filter(event => event.code === 19).map(event => event.params);
        assert.deepEqual(colours.slice(-2), [[2, 16, 255, 105, 105], [3, 16, 240, 240, 225]]);
        keys('1 ');
        check('Moves 2Last J9', 'Züge 2Zuletzt J9');
        assert.deepEqual(notes().map(n => n.pitch), [140, 116]);
        keys('U');
        check('Moves 0Last --', 'Züge 0Zuletzt --');
        finish();
    });
    test(lang + ' GOMOKU solves all six positions, including both sides of a fork', () => {
        const {keys, check, finish, notes} = open('gomoku', lang);
        keys('T ');
        check('Try again.', 'Noch mal.');
        assert.equal(notes().at(-1).pitch, 44);
        keys('DWE');
        check('That move wins now.', 'Dieser Zug gewinnt sofort.');
        keys(' ');
        check('You win!', 'Du gewinnst!');
        keys('TH');
        check('Hint: Block an immediate win.', 'Tipp: Sofortigen Sieg verhindern.');
        keys(' ');
        check('Last K6', 'Zuletzt K6');
        keys('TH');
        check('Hint: Make two winning threats.', 'Tipp: Zwei Gewinnwege schaffen.');
        keys('E');
        check('L10 J12');
        keys(' ');
        check('CPU: Block an immediate win.', 'CPU: Sofortigen Sieg verhindern.');
        keys('TH');
        check('Hint: Stop a double threat.', 'Tipp: Doppeldrohung verhindern.');
        keys(' TH');
        check('Cell K10', 'Feld K10');
        keys(' TH');
        check('Cell O17', 'Feld O17');
        keys(' ');
        check('Solved 6/6', 'Gelöst 6/6');
        finish();
    });
}
