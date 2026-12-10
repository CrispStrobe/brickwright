// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {germanStarterSource} from '../scripts/electron-starter-locale.mjs';
import {runSDL} from './helpers/electron-starter-sdl.mjs';
import {suiteRoot} from './helpers/electron-starter.mjs';

async function play(t, id, keys, german) {
    const dictionary = JSON.parse(await readFile(new URL('de/' + id + '.json', suiteRoot), 'utf8'));
    const transformDefinitions = source => german ? germanStarterSource(source, id, dictionary) : source;
    return (await runSDL(t, id, 'PROCmain', {keys, transformDefinitions})).text;
}

for (const de of [false, true]) {
    const lang = de ? 'DE' : 'EN';
    test(lang + ' River Lab shows dual hazards, wrong guesses and a replay with shortest distances', async t => {
        const text = await play(t, 'rivergame', 'LC03CF0CC0 0LT12Q', de);
        assert.match(text, de ? /Beide Paare wären unbewacht/ : /Both pairs would be unguarded/);
        assert.match(text, de ? /Schau genau hin. Lösung 2/ : /Check again. Answer 2/);
        assert.match(text, de ? /Rückblick Fahrt 1\/2[\s\S]*Fahrten bis zum Ziel 7 -> 6/ :
            /Replay crossing 1\/2[\s\S]*Distance to goal 7 -> 6/);
        assert.match(text, de ? /Rückblick Fahrt 2\/2[\s\S]*Fahrten bis zum Ziel 6 -> 5/ :
            /Replay crossing 2\/2[\s\S]*Distance to goal 6 -> 5/);
    });
    test(lang + ' River Lab switches supervision rules, restarts and takes the reverse route', async t => {
        const text = await play(t, 'rivergame', 'L2FRL3GL5C0FCG0CLQ', de);
        assert.match(text, de ? /Korn unter Verschluss[\s\S]*Fahrten 1   Zurück 1   Ziel 5/ :
            /Sealed grain[\s\S]*Crossings 1   Undo 1   Goal 5/);
        assert.match(text, de ? /Zahmer Fuchs[\s\S]*Fahrten 1   Zurück 1   Ziel 5/ :
            /Friendly fox[\s\S]*Crossings 1   Undo 1   Goal 5/);
        assert.match(text, de ? /GESCHAFFT![\s\S]*Siege 1[\s\S]*Optimal 1/ :
            /SAFE ACROSS![\s\S]*Wins 1[\s\S]*Shortest 1/);
    });
    test(lang + ' Greeter tests an edited rule, cycles predictions, recognises a name and forgets the rule', async t => {
        const text = await play(t, 'greeter', 'Ada\rS3L2TGrüße!\rGPTP2P3 NADA\rM2FYAda\rM2Q', de);
        assert.match(text, de ? /Neugierig -> T Eigene Antwort[\s\S]*Grüße!/ : /Curious -> T My own reply[\s\S]*Grüße!/);
        assert.match(text, de ? /Richtig 3\/3[\s\S]*Serie 3/ : /Correct 3\/3[\s\S]*Streak 3/);
        assert.match(text, de ? /Ich kenne dich schon![\s\S]*Grüße!/ : /I remember you![\s\S]*Grüße!/);
        const last = text.slice(text.lastIndexOf(de ? 'Neuer Gast' : 'A new visitor'));
        assert.doesNotMatch(last, /Grüße!/);
        assert.match(last, de ? /Was, wenn du meinen Gruß änderst/ : /What happens if you change my words/);
    });
}
