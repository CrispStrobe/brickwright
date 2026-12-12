// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

async function play(t, id, keys, de) {
    return (await runSDL(t, id, '', {main: true, keys, de})).text;
}

for (const de of [false, true]) {
    const lang = de ? 'DE' : 'EN';

    test(lang + ' fix a disconnected river design, predict two risks and finish the new puzzle', async t => {
        const text = await play(t, 'rivergame', 'LDK00159\r\x087\r2\rLC05XHF0CFG0FLQ', de);
        assert.match(text, de ? /Prüfe die Zahlenbereiche oben/ : /Check the number ranges above/);
        assert.match(text, de ? /Kein Weg[\s\S]*Code 00155[\s\S]*Kürzeste Wege   2/ :
            /No route[\s\S]*Code 00155[\s\S]*Shortest routes   2/);
        assert.match(text, de ? /Richtig![\s\S]*Unbewacht +F\+C F\+G[\s\S]*Tipp: F Fuchs/ :
            /Correct![\s\S]*Unguarded +F\+C F\+G[\s\S]*Hint: F fox/);
        assert.match(text, de ? /GESCHAFFT![\s\S]*Siege 1[\s\S]*Optimal 1/ :
            /SAFE ACROSS![\s\S]*Wins 1[\s\S]*Shortest 1/);
    });

    test(lang + ' moving cargo edits the selected row and restart uses the committed banks', async t => {
        // Turn the classic goal into an immediate trip with the chicken.
        const text = await play(t, 'rivergame', 'DMMTFG\rCRQ', de);
        assert.match(text, de ? /Gefahr am Start[\s\S]*Code 00053[\s\S]*Kürzeste Lösung: 1/ :
            /Unsafe start[\s\S]*Code 00053[\s\S]*Fewest crossings: 1/);
        assert.match(text, de ? /GESCHAFFT![\s\S]*Mein Rätsel 00053[\s\S]*Fahrten 0   Zurück 0   Ziel 1/ :
            /SAFE ACROSS![\s\S]*My puzzle 00053[\s\S]*Crossings 0   Undo 0   Goal 1/);
    });

    test(lang + ' a priority rule moves from zero wins to a successful prediction and a real return visit', async t => {
        const text = await play(t, 'greeter', 'Ada\rD1400Hallo\r2221Grüße!\rU2MMVP2 NADA\rM2Q', de);
        assert.match(text, de ? /0 Treffer\? Schieb die Regel hoch/ : /0 wins\? Move the hidden rule up/);
        assert.match(text, de ? /Passend 1 2 [\s\S]*-> Regel 1[\s\S]*Grüße!/ :
            /Matches 1 2 [\s\S]*-> Rule 1[\s\S]*Grüße!/);
        assert.match(text, de ? /Welche Regel gilt jetzt[\s\S]*Richtig!/ :
            /Which rule wins this time[\s\S]*Correct!/);
        const last = text.slice(text.lastIndexOf(de ? 'Ich kenne dich schon!' : 'I remember you!'));
        assert.match(last, de ? /Besuch 2[\s\S]*Grüße![\s\S]*Regel 1/ :
            /Visit 2[\s\S]*Grüße![\s\S]*Rule 1/);
    });

    test(lang + ' cancelling and confirming a deletion use the same rules as the card and mood quiz', async t => {
        const text = await play(t, 'greeter', 'Sam\rLD1400Hi!\r1DN  PT D1DY Q', de);
        assert.match(text, de ? /Richtig![\s\S]*Hi![\s\S]*Regel 1/ : /Correct![\s\S]*Hi![\s\S]*Rule 1/);
        const card = text.slice(text.lastIndexOf(de ? 'Neuer Gast' : 'A new visitor'));
        assert.doesNotMatch(card, /Hi!/);
        assert.match(card, de ? /L Stimmung/ : /L Mood table/);
    });
}
