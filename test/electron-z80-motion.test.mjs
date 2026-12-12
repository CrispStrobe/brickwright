// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {VduDecoder} from 'bw-board/vdu-decoder.js';
import {LiveBbcZ80Runner} from '../overlay/scratch-gui/src/lib/bw-basic/live-bbc-z80.js';
import {prepareMotion} from '../scripts/lib/electron-z80-motion.mjs';
import {createCrispBasicPackage} from '../scripts/package-crispbasic.mjs';

const [{files}, com] = await Promise.all([
    createCrispBasicPackage(undefined, {bundled: true}),
    readFile(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url))
]);

test('MARSLANDER clearance checks require the reviewed feet and flight boundaries', async () => {
    const path = '../packages/crisp-basic/examples/electron-starter/marslander.bas';
    const source = (await readFile(new URL(path, import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
    for (const change of [source.replace('fy2=-10', 'fy2=-25'), source.replace('cy>940', 'cy>920')]) {
        assert.throws(() => prepareMotion(change, 'marslander'), /Review Z80 marslander/);
    }
});

// Feed only real keys and elapsed milliseconds to BBCBASIC.COM. Freeze
// the clock during computation so a slow CI host gets the same physics.
function play(id, language) {
    const de = language === 'de';
    const listing = files.get('electron-z80/' + (de ? 'de-' : '') + id + '.bas').toString();
    const audio = [];
    const decoder = new VduDecoder();
    let clock = 0, cursor = 0, screen = '';
    const runner = new LiveBbcZ80Runner({com, now: () => clock, onSound: event => audio.push(event)}).start(listing);
    function pump(key = '', elapsed = 0) {
        if (key) assert.ok(runner.feedKey(key.charCodeAt(0)));
        clock += elapsed;
        const result = runner.runToCompletion();
        const events = decoder.pushAll(Buffer.from(result.output.slice(cursor), 'latin1'));
        cursor = result.output.length;
        for (const event of events) {
            if (event.type === 'cls') screen = '';
            if (event.type === 'char') screen += event.char;
        }
        assert.doesNotMatch(screen, / at line \d+/);
        if (key === 'Q') assert.equal(result.reason, 'ok', screen);
        else assert.ok(result.waiting, result.reason + ' ' + screen);
        return events;
    }
    const opening = pump();
    assert.ok(opening.some(e => e.type === 'mode' && e.n === 1));
    assert.ok(opening.some(e => e.type === 'plot'));
    return {
        keys(text) { for (const key of text) pump(key); },
        advance(ms, times = 1) {
            let events;
            for (let i = 0; i < times; i++) events = pump('', ms);
            return events;
        },
        check(en, german = en) {
            const expected = de ? german : en;
            assert.ok(screen.includes(expected), JSON.stringify({expected, screen}));
        },
        notes() {
            return audio.filter(e => e.action === 'note').map(e => [e.channel, e.amplitude, e.pitch, e.duration]);
        },
        quit() {
            pump('Q');
            if (id !== 'dodgems') assert.equal(audio.at(-1).action, 'off');
        }
    };
}

for (const language of ['en', 'de']) {
    test(language + ' DODGEMS clocks a pickup, rewinds and rehearses a ring crossing', () => {
        const {keys, advance, check, notes, quit} = play('dodgems', language);
        keys('P');
        advance(180);
        check('Steps 0', 'Schritte 0');
        assert.deepEqual(notes(), []);
        advance(10); // 30 - 2 * speed 5 - board 1 = 19 centiseconds
        check('SCORE 1', 'PUNKTE 1');
        assert.deepEqual(notes(), [[1, -9, 140, 1]]);
        keys('PJWJ');
        check('Steps 10', 'Schritte 10');
        keys('U');
        check('SCORE 6  BEST 10', 'PUNKTE 6  REKORD 10');
        keys('TIJN');
        check('RING 1 -> 2');
        check('Locked 1', 'Fest 1');
        keys('L');
        check('F first split 12', 'F Trennung bei 12');
        keys('F');
        check('Step 12/16Gap 10', 'Zug 12/16Abst. 10');
        keys('E');
        check('RING 2 -> 2');
        check('SCORE 22  BEST 10', 'PUNKTE 22  REKORD 10');
        quit();
    });

    test(language + ' BUGZAP scores a timed hit and verifies the last-pass prediction', () => {
        const {keys, advance, check, notes, quit} = play('bugzap', language);
        keys('P');
        assert.equal(advance(10000).length, 0);
        keys('P');
        advance(200, 16);
        keys(' ');
        advance(200, 6);
        check('SCORE 25  ROUND 2', 'PUNKTE 25  RUNDE 2');
        assert.deepEqual(notes(), [[1, -9, 176, 2], [2, -10, 112, 3]]);
        keys('L');
        check('Score after try 25', 'Punkte danach 25');
        keys('LT3');
        check('Hit +170 in 360 ms', 'Treffer +170 in 360 ms');
        keys(' JJ');
        check('Frame 18', 'Bild 18');
        check('Base 125   Drop +45', 'Basis 125   Fall +45');
        quit();
    });

    test(language + ' MARSLANDER tests tilt, logs a crash, delivers and takes off', () => {
        const {keys, advance, check, notes, quit} = play('marslander', language);
        keys('P');
        assert.equal(advance(10000).length, 0);
        keys('MXX');
        check('3000 + 0 = 3000');
        keys('X');
        check('Crash!', 'Absturz!');
        keys('MRB');
        advance(200, 14);
        check('Flight boundary crossed.', 'Fluggebiet verlassen.');
        assert.equal(advance(1000).length, 0);
        keys('L');
        check('1/1');
        check('Points +0', 'Punkte +0');
        keys('LSMF');
        check('3000 + 500 = 3500');
        check('Overflow 30', 'Verfallen 30');
        keys('MT');
        advance(200, 46);
        check('Delivery +3192', 'Lieferung +3192');
        assert.deepEqual(notes(), [[1, -10, 28, 6], [1, -10, 101, 4]]);
        keys('L');
        check('2/2');
        check('71.4 + 28.6');
        keys('LTN');
        advance(200, 2);
        check('ALT 21', 'HÖHE 21');
        check('FUEL 96%', 'TANK 96%');
        quit();
    });
}
