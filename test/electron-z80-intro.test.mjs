// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {VduDecoder} from 'bw-board/vdu-decoder.js';
import {LiveBbcZ80Runner} from '../overlay/scratch-gui/src/lib/bw-basic/live-bbc-z80.js';
import {enterActivity, nextActivity, menuActivities} from '../overlay/scratch-gui/src/lib/bw-basic/live-electron-activities.js';
import {createCrispBasicPackage} from '../scripts/package-crispbasic.mjs';

const [{files}, com] = await Promise.all([
    createCrispBasicPackage(undefined, {bundled: true}),
    readFile(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url))
]);

function tour(language) {
    let clock = 57000;
    let runner;
    function launch(filename, activity) {
        const source = files.get('electron-z80/' + filename).toString();
        runner = new LiveBbcZ80Runner({com, now: () => clock}).start(source, {activity, epoch: activity?.epoch});
    }
    launch((language === 'de' ? 'de-' : '') + 'intro.bas');
    return function step(input, en, de, elapsed = 0) {
        clock += elapsed;
        for (const key of input) assert.ok(runner.feedKey(key.charCodeAt(0)));
        let result = runner.runToCompletion();
        if (runner.next) {
            assert.equal(result.reason, 'ok');
            launch(runner.next.filename, runner.next);
            result = runner.runToCompletion();
        }
        const events = new VduDecoder().pushAll(Buffer.from(result.output, 'latin1'));
        const text = events.slice(events.findLastIndex(e => e.type === 'cls') + 1)
            .filter(e => e.type === 'char').map(e => e.char).join('');
        assert.doesNotMatch(text, / at line \d+/);
        if (!en) return assert.equal(result.reason, 'ok', text);
        assert.ok(result.waiting, result.reason + ' ' + text);
        const expected = runner.activity.language === 'de' && de ? de : en;
        assert.ok(text.includes(expected), JSON.stringify({input, expected, text}));
    };
}

test('only known activities are reachable and both languages have working return entries', () => {
    assert.equal(new Set(menuActivities).size, 19);
    for (const language of ['en', 'de']) {
        for (const [index, id] of menuActivities.entries()) {
            if (id === 'intro') continue;
            const values = [4, 0, index, 0, 0, 0, 0, 0x454c53];
            const next = nextActivity({id: 'intro', language}, values);
            assert.equal(next.id, id);
            const source = files.get('electron-z80/' + next.filename).toString();
            assert.match(enterActivity(source, next), /CALL 5,S%,T%,U%,V%,W%,X%,Y%,Z%:END/);
            assert.throws(() => enterActivity('<html>', next), /Invalid Electron listing/);
            assert.equal(nextActivity(next, values).id, 'intro');
        }
    }
    for (const index of [-1, 17, 19, 100000]) {
        assert.throws(() => nextActivity({id: 'intro', language: 'de'},
            [0, 0, index, 0, 0, 0, 0, 0x454c53]), /Invalid Electron selection/);
    }
});

for (const lang of ['en', 'de']) {
    test(lang + ' INTRO carries midnight, visited bits and language into CLOCK and BYE', () => {
        const step = tour(lang);
        step('', 'WELCOME TO', 'WILLKOMMEN');
        step(' ', 'CHOOSE AN ACTIVITY', 'PROGRAMM WÄHLEN');
        step('\t', 'CONTROLS', 'TASTEN');
        step('xt\r', 'SET THE COLLECTION CLOCK', 'UHR DER SAMMLUNG');
        step('25:00:00\r', 'Use 00-23', 'Stunden 00-23');
        step('23:59:59\r', 'CHOOSE AN ACTIVITY', 'PROGRAMM WÄHLEN');
        step('clock\r', '00:00:01', null, 2020);
        step('q', 'CLOCKSide Avisited', 'CLOCKSeite Abesucht');
        step('l\r', 'CLOCKSide Avisited', 'CLOCKSeite Abesucht');
        step('1\r', '00:00:07', null, 6000);
        step('q', 'CLOCKSide Avisited', 'CLOCKSeite Abesucht');
        step('19\r', 'Activities visited   1 / 17', 'Programme besucht   1 / 17');
        step('q', 'BYESide Bvisited', 'BYESeite Bbesucht');
        step('q\r');
    });

    test(lang + ' INTRO tours continue after a program returns and after a language change', () => {
        const step = tour(lang);
        step('g', 'CASSETTE TOUR', 'KASSETTEN-TOUR');
        step(' ', '1 of 14KEYBOARD', '1 von 14KEYBOARD');
        step(' ', 'KEYBOARD');
        step('q', '2 of 14SKETCH', '2 von 14SKETCH');
        step('l', '2 of 14SKETCH', '2 von 14SKETCH');
        step('qb\r', 'BOOK TOUR', 'BUCH-TOUR');
        step(' ', '1 of 4GREETER', '1 von 4GREETER');
        step('p', '4 of 4SOLVER', '4 von 4SOLVER');
        step(' ', '1 Long corridor', '1 Langer Gang');
        step('q', 'Tour complete', 'Tour beendet');
        step('q\r');
    });
}

for (const language of ['en', 'de']) {
    test(language + ' INTRO retains a PIANO visit when switching language before BYE', () => {
        const step = tour(language);
        step('', 'WELCOME TO ELECTRON STARTER', 'WILLKOMMEN BEI ELECTRON STARTER');
        step(' ', 'CHOOSE AN ACTIVITY', 'PROGRAMM WÄHLEN');
        step('3\r', 'P I A N O');
        step('a', 'Note C4   Pitch 53', 'Ton C4   Tonhöhe 53');
        step('q', 'PIANOSide Avisited', 'PIANOSeite Abesucht');
        step('l\r', 'PIANOSide Avisited', 'PIANOSeite Abesucht');
        step('19\r', 'Activities visited   1 / 17', 'Programme besucht   1 / 17');
        step('q', 'CHOOSE AN ACTIVITY', 'PROGRAMM WÄHLEN');
        step('q\r');
    });
}
