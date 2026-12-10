// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {germanStarterSource} from '../scripts/electron-starter-locale.mjs';
import {runSDL} from './helpers/electron-starter-sdl.mjs';
import {suiteRoot} from './helpers/electron-starter.mjs';

test('KEYBOARD progress pages, selected practice and reset confirmation work from the real menu', async t => {
    const {text} = await runSDL(t, 'keyboard', '', {
        main: true, keys: 'LL1xasdfjkl;1234567890\t9PP\r\t9XNXy\tQ'
    });
    assert.match(text, /MY PROGRESS   1\/2[\s\S]*Hits 18   Misses 1[\s\S]*MY PROGRESS   2\/2/);
    assert.match(text, /7 \/ COACH    Focus on a/);
    assert.match(text, /Erase all practice data[\s\S]*Hits 18   Misses 1[\s\S]*Erase all practice data[\s\S]*Hits 0   Misses 0/);
    assert.ok(text.lastIndexOf('DE QWERTZ') > text.lastIndexOf('Hits 0   Misses 0'));
});

test('KEYBOARD personal text handles editing, Q, unsupported keys, repeat and cancellation', async t => {
    const {text} = await runSDL(t, 'keyboard', '', {
        main: true, keys: '0Qx\b#uiz!\rQuiz!rQuiz! 0Cancel\t9Q'
    });
    assert.match(text, /Limit 36[\s\S]*0 \/ COPY[\s\S]*Quiz!/);
    assert.equal(text.match(/Lesson complete/g)?.length, 2);
    assert.match(text, /Lessons 2   Clean 2[\s\S]*Hits 10   Misses 0/);
});

test('KEYBOARD German course progresses, practises a selected key and resumes after Tab', async t => {
    const dictionary = JSON.parse(await readFile(new URL('de/keyboard.json', suiteRoot), 'utf8'));
    const {text} = await runSDL(t, 'keyboard', 'PROCmain', {
        keys: '8fj jf ff jj fjfj jfjf\t9\x8a\r\t8\tQ',
        transformDefinitions: source => germanStarterSource(source, 'keyboard', dictionary)
    });
    assert.match(text, /1\/10  Zeigefinger[\s\S]*Geschafft![\s\S]*FORTSCHRITT/);
    assert.match(text, /7 \/ TRAINING Schwerpunkt (?:f|j|LEER)[\s\S]*2\/10  Grundreihe/);
});
