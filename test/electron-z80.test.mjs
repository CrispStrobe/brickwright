// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {VduDecoder} from 'bw-board/vdu-decoder.js';
import {LiveBbcZ80Runner} from '../overlay/scratch-gui/src/lib/bw-basic/live-bbc-z80.js';
import {liveActivities, liveListing} from '../scripts/lib/electron-z80.mjs';
import {createCrispBasicPackage} from '../scripts/package-crispbasic.mjs';

const [{files}, com] = await Promise.all([
    createCrispBasicPackage(undefined, {bundled: true}),
    readFile(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url))
]);

test('only the qualified Z80 activities have editable English and German listings', () => {
    const expected = liveActivities.flatMap(id => [id, 'de-' + id]).map(id => 'electron-z80/' + id + '.bas');
    assert.deepEqual([...files.keys()].filter(path => path.startsWith('electron-z80/')).sort(), expected.sort());
    for (const path of expected) {
        const source = files.get(path).toString();
        assert.match(source, /^1 REM SPDX-License-Identifier: BSD-3-Clause\n2 REM BW-LIVE\n/);
        assert.match(source, /\b(?:INKEY\$|GET)/);
        for (const [i, line] of source.trimEnd().split('\n').entries()) {
            assert.ok(line.startsWith((i + 1) + ' ') && line.length <= 238, line);
        }
    }
    assert.throws(() => liveListing('MODE 1', 'intro', 'en'), /No live/);
    assert.throws(() => liveListing('MODE 1', 'solver', 'de'), /Review/);
});

function open(id, german) {
    const src = files.get('electron-z80/' + (german ? 'de-' : '') + id + '.bas').toString();
    let clock = 0;
    const runner = new LiveBbcZ80Runner({com, now: () => clock}).start(src);
    const decoder = new VduDecoder();
    let position = 0;
    let screen = '';
    let result;
    // Wait for the interpreter before each key. The clock advances
    // independently of key count, including during timed reads.
    function step(key = '', ms = 0) {
        assert.ok(!result?.done, screen.slice(-200));
        clock += ms;
        if (key) assert.ok(runner.feedKey(key.charCodeAt(0)));
        for (let n = 0; n < 420; n++) {
            result = runner.pump(500000);
            if (result.done || result.waiting) break;
            clock += 16;
        }
        assert.ok(result.done || result.waiting, 'No prompt or wait');
        const events = decoder.pushAll(Buffer.from(result.output.slice(position), 'latin1'));
        position = result.output.length;
        for (const ev of events) {
            if (ev.type === 'cls') screen = '';
            if (ev.type === 'char') screen += ev.char;
        }
        assert.doesNotMatch(screen, / at line \d+/);
        if (result.done) assert.equal(result.reason, 'ok');
        return events;
    }
    const events = step();
    assert.ok(result.waiting);
    assert.ok(events.some(e => e.type === 'mode' && e.n === 1));
    assert.ok(events.some(e => e.type === 'plot'));
    const check = (en, de = en) => {
        const expected = german ? de : en;
        assert.ok(screen.includes(expected), JSON.stringify({id, expected, screen: screen.slice(-550)}));
    };
    const keys = text => { for (const key of text) step(key); };
    const finish = (input = 'Q') => {
        keys(input);
        assert.ok(result.done, screen.slice(-200));
        assert.equal(result.reason, 'ok');
    };
    return {keys, check, finish, advance: ms => step('', ms)};
}

for (const german of [false, true]) {
    const lang = german ? 'DE' : 'EN';
    test(lang + ' KEYBOARD scores live keys, updates time and saves the practice plan', () => {
        const {keys, check, finish, advance} = open('keyboard', german);
        keys('1xa');
        check('Accuracy 50%', 'Treffer 50%');
        advance(2100);
        check('Errors 1   2s', 'Fehler 1   2s');
        keys('\t9');
        check('Hits 1   Misses 1', 'Treffer 1   Fehler 1');
        keys('S\x89\rS');
        check('Review 12 days', 'Stufe 12 Tage');
        keys('\tH');
        check('HISTORY', 'VERLAUF');
        keys('\t\t0a\r');
        check('0/1');
        finish('\tQ');
    });
    test(lang + ' SOLVER steps, pauses and resumes Weirs, then exhausts the open board', () => {
        const {keys, check, finish, advance} = open('solver', german);
        keys('8N');
        check('Explored 1   Frontier 4', 'Besucht 1   Offen 4');
        keys('PP');
        check('PAUSED', 'PAUSE');
        check('Explored 16 ', 'Besucht 16 ');
        keys('P');
        for (let i = 0; i < 18; i++) advance(40);
        check('68 steps.Explored 267   Frontier 2', '68 Schritte.Besucht 267   Offen 2');
        keys('CP');
        for (let i = 0; i < 40; i++) advance(40);
        check('48 steps.Explored 600   Frontier 0', '48 Schritte.Besucht 600   Offen 0');
        finish();
    });
    test(lang + ' SOLVER handles typed errors and the robot lab', () => {
        const {keys, check, finish} = open('solver', german);
        keys('\rxyz\r');
        check('Unknown command', 'Unbekannter Befehl');
        keys('lab\r');
        check('/24   Optimal 6');
        finish(' Q\r');
    });
    test(lang + ' GREETER learns a line, recalls the guest and leaves the rule editor', () => {
        const {keys, check, finish} = open('greeter', german);
        keys('Mäx\bya\rTHallo!\rNMäya\r');
        check('I remember you!', 'Ich kenne dich schon!');
        check('Hallo!');
        keys('D');
        check('Priority rules', 'Regeln mit Vorrang');
        finish(' Q');
    });
    test(lang + ' RIVERGAME crosses safely in seven moves and opens the puzzle maker', () => {
        const {keys, check, finish} = open('rivergame', german);
        keys('C0FCG0C');
        check('SAFE ACROSS! A shortest solution.', 'GESCHAFFT! Das war der kürzeste Weg.');
        keys('LD');
        check('PUZZLE MAKER', 'RÄTSELWERKSTATT');
        finish('XQ');
    });
    test(lang + ' MESSAGE turns the tape, plays on time and stops', () => {
        const {keys, check, finish, advance} = open('message', german);
        keys(' LP');
        check('Position 0/40', 'Stelle 0/40');
        advance(500);
        check('Position 1/40', 'Stelle 1/40');
        keys('S');
        check('STOP', 'STOPP');
        finish();
    });
}
