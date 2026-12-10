// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {germanStarterSource} from '../scripts/electron-starter-locale.mjs';
import {runSDL} from './helpers/electron-starter-sdl.mjs';
import {suiteRoot} from './helpers/electron-starter.mjs';

for (const de of [false, true]) {
    const lang = de ? 'DE' : 'EN';
    async function play(t, id, keys) {
        const dictionary = JSON.parse(await readFile(new URL('de/' + id + '.json', suiteRoot), 'utf8'));
        const transformDefinitions = source => de ? germanStarterSource(source, id, dictionary) : source;
        return (await runSDL(t, id, 'PROCmain', {keys, transformDefinitions})).text;
    }
    test(lang + ' recorder explains a flip, cues two programs and resumes the side guide', async t => {
        const text = await play(t, 'message', 'L P SNFPSL  ');
        assert.match(text, /40 - 40 = 0/);
        assert.match(text, de ? /Vorher mit S/ : /Press S before moving/);
        assert.equal(text.match(de ? /Genau richtig!/g : /On cue!/g)?.length, 2);
        assert.match(text, de ? /Fünf Programme auf Seite B/ : /Five more demonstrations/);
    });
    test(lang + ' farewell loop edits and steps through exact text, run, reset, undo and classic ending', async t => {
        const text = await play(t, 'bye', 'LEGrüßX\x08e!\r2\x89\x8bSRDU  x');
        assert.match(text, /10 COLOUR 2[\s\S]*20 FOR I%=1 TO 4[\s\S]*30 PRINT "Grüße!"[\s\S]*40 SOUND 1,-7,85,3/);
        assert.match(text, /I% = 1 \/ 4[\s\S]*I% = 4 \/ 4/);
        assert.match(text, de ? /Schleife beendet[\s\S]*Bis zum nächsten Mal!/ : /Loop complete[\s\S]*See you at the keys!/);
    });
}

test('Enter performs the edited loop as an alternative closing screen', async t => {
    const {text} = await runSDL(t, 'bye', '', {main: true, keys: 'LECatch the tide!\r\x89\rx'});
    const finale = text.slice(text.lastIndexOf("\f\x11\x01"));
    assert.equal(finale.match(/Catch the tide!/g)?.length, 4);
    assert.match(finale, /Press any key to finish/);
});
