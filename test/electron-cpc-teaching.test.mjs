// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {after, test} from 'node:test';
import {starterEditions} from '../scripts/probe-electron-profiles.mjs';
import {cpcBoot, cpcListing} from '../scripts/lib/electron-cpc.mjs';
import {cpcMachine, cpcRuntime} from '../scripts/lib/electron-cpc-runtime.mjs';
import {saveScreens} from '../scripts/lib/electron-cpc-screens.mjs';
import {cpcRecords} from '../scripts/lib/electron-profile-cpc.mjs';

const [editions, runtime, com] = await Promise.all([
    starterEditions(), cpcRuntime(), readFile(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url))
]);
const directory = process.env.CPC_TEACHING_DIR;
const captures = [];
after(async () => {
    if (directory && captures.length) await saveScreens(directory, captures);
});

function intro ({de, step, capture}) {
    const menu = de ? 'Pos1 Info' : 'Home info';
    const index = de ? 'KASSETTEN-TOUR' : 'CASSETTE TOUR';
    const first = de ? 'Wer haelt das Band an?' : 'Who stops the tape?';
    step('', 'ELECTRON STARTER');
    step(' ', menu);
    step('H\r', de ? 'Pos1 oder ?piano' : 'Home or ?piano');
    capture('menuhelp');
    step(' ', menu);
    step(['Home'], 'clock.bas', de ? 'PROBIER MAL' : 'TRY THIS');
    capture('challenge');
    step('x', menu);
    step('G\r', index);
    step('H', first);
    capture('recorder');
    step('1', de ? 'S haelt das Band an.' : 'Press S to stop');
    step('S', de ? 'Druecke Q.' : 'Press Q.');
    step('Q', '20:30:00');
    step('T', 'HH:MM:SS');
    step('24\r', '00-23');
    capture('clockretry');
    step('20\r', de ? 'Minuten' : 'Minutes');
    step('30\r', de ? 'Sekunden' : 'Seconds');
    step('0\r', de ? 'P Band starten' : 'P play the tape');
    step('M', index, de ? 'Die Uhr laeuft' : 'Clock running');
    step('H', first);
    step('2', de ? 'Der Computer haelt' : 'The computer stops', de ? 'Druecke Q.' : 'Press Q.');
    step('Q', '20:30:00');
    step(' ', de ? 'Leer Motor starten' : 'Space start motor');
    capture('automatic');
    step('M', index);
    step('Q', menu);
}

function keyboard ({de, step, capture}) {
    const menu = de ? 'Pos1 zum Menue' : 'Home back to menu';
    step('', menu);
    step('0', de ? 'Pos1 bricht ab' : 'Home cancels');
    step('ac', 'ac_');
    step(['Backspace'], 'a_');
    step('b', 'ab_');
    capture('copyedit');
    step('\r', de ? 'Q kannst du tippen' : 'You can type Q here');
    step('A', de ? 'Klein schreiben' : 'Try lower case', de ? 'Richtig 0/2' : 'Correct 0/2');
    capture('case');
    step('x', de ? 'Versuche a.' : 'Try a.', de ? 'Fehler 2' : 'Errors 2');
    capture('miss');
    step('a', de ? 'Weiter mit b.' : 'Next is b.');
    step('b', de ? 'Geschafft!' : 'Lesson complete', de ? 'Treffer 50%' : 'Accuracy 50%');
    capture('result');
    step(['Home'], menu);
    step('9', de ? 'Treffer 2   Fehler 2' : 'Hits 2   Misses 2');
    step('F', de ? 'FINGER ' : 'FINGERS ');
    capture('fingers');
    step('H', de ? 'Uebungstage 1/28' : 'Practice days 1/28');
    capture('history');
}

function piano ({de, step, capture}) {
    const layout = de ? 'Pos1 Wechsel' : 'Home switch';
    step('', 'Studio', layout);
    step('?', de ? 'Pos1 wechselt' : 'Home swaps', de ? 'BEARBEITEN' : 'EDIT A TUNE');
    capture('pianohelp');
    step(' ', layout);
    step('A', 'C4', '1/96');
    step(' ', de ? 'PAUSE   1/8' : 'REST   1/8');
    step('S', 'D4', '3/96');
    step(['ArrowLeft'], de ? 'Aendern 3' : 'Replace 3');
    step(['Backspace'], '2/96');
    step('5', '3/96');
    step('1', de ? 'Aendern 1' : 'Replace 1');
    step(['Home'], 'Electron', layout, '3/96');
    capture('score');
    step('3', de ? 'Spiele die Melodie nach.' : 'Play the phrase back.');
    step('V', de ? 'Versuch es tiefer.' : 'Try lower.');
    step(['Backspace'], de ? 'Achte auf C4' : 'Listen for C4');
    capture('hint');
    step('C', de ? 'Richtig 1/3' : 'Correct 1/3');
    step('V', de ? 'Pause. Druecke die Leertaste.' : 'Rest here. Press Space.');
    capture('rest');
    step(' ', de ? 'Richtig 2/3' : 'Correct 2/3');
    step('V', de ? 'Geschafft! 9' : 'Phrase complete!', de ? 'Fehler 2    Tipps 1' : 'Misses 2    Hints 1');
    capture('phrase');
    step('3', layout, '3/96');
}

// Drive the packaged BBCZ80 listings solely through the keyboard matrix.
// Wait for the next input request after *all* expected text. In particular
// the ear exercise redraws several times before the melody finishes.
for (const language of ['en', 'de']) {
    for (const journey of [intro, keyboard, piano]) test('CPC ' + language + ' teaching · ' + journey.name, async () => {
        const key = language + journey.name;
        const source = cpcListing(editions.find(e => e.id === journey.name && e.language === language));
        assert.doesNotMatch(source, /\b(?:Tab|TAB)\b/);
        const m = await cpcMachine(runtime, new Map([
            ['BOOT', cpcRecords(com, cpcBoot(key))], [key.toUpperCase(), cpcRecords(com, source)]
        ]), {trackInput: true});
        const step = (keys, ...expected) => {
            const from = m.text().length;
            m.type(keys);
            const found = m.run(2400, text => m.inputAt() > from &&
                expected.every(value => text.slice(from, m.inputAt()).includes(value)));
            assert.ok(found, JSON.stringify({key, keys, expected, tail: m.text().slice(-420)}));
        };
        const capture = id => {
            m.run(2);
            if (directory) captures.push({id, language, frame: m.frame()});
        };
        try {
            journey({de: language === 'de', step, capture});
            assert.deepEqual(m.loads, ['BOOT', key.toUpperCase()]);
            if (journey === piano) assert.ok(m.report().audioSpan > 0.01);
            m.type(journey === intro ? 'Q\r' : 'Q');
            assert.ok(m.run(900, text => text.endsWith('\r\n>')), 'No final BASIC prompt');
        } finally {
            m.stop();
        }
    });
}
