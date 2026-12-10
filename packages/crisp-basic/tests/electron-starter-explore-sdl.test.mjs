// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';
import {suiteRoot} from './helpers/electron-starter.mjs';
import {germanStarterSource} from '../scripts/electron-starter-locale.mjs';

async function german(t, name, keys) {
    const dictionary = JSON.parse(await readFile(new URL('de/' + name + '.json', suiteRoot), 'utf8'));
    return runSDL(t, name, 'PROCmain', {
        keys, transformDefinitions: source => germanStarterSource(source, name, dictionary)
    });
}

test('patterns SDL: compare returns the exact construction and preserves the alternate design', async t => {
    const draw = keys => runSDL(t, 'patterns', '', {main: true, keys: '34fd' + keys + 'Q', capture: true});
    const original = await draw('');
    const saved = await draw('sjfffdhub');
    const swapped = await draw('sjfffduvbvb');
    const chords = await draw('fffdu');
    assert.match(original.text, /Lissajous/);
    assert.match(saved.text, /Saved\. B to compare/);
    assert.match(saved.text, /Number 160 points/);
    assert.match(swapped.text, /Paused\s+159\/160/);
    assert.ok(original.frame.equals(saved.frame), 'bookmark survives family changes and help');
    assert.ok(swapped.frame.equals(chords.frame), 'the other drawing survives a swap in full view');
    assert.ok(!chords.frame.equals(original.frame));
});

test('patterns SDL: all four new guides work from the German activity', async t => {
    const {text} = await german(t, 'patterns', '00fhfffhjdQ');
    assert.match(text, /Fächer 00/);
    assert.match(text, /Schwingungen[\s\S]*Blätter[\s\S]*gegenläufig[\s\S]*Sehnenrad/);
    assert.match(text, /Fertig\s+160\/160/);
});

test('planets SDL: jump through overlapping, separate and hidden discs before changing views', async t => {
    const {text} = await runSDL(t, 'planets', '', {main: true, keys: '1jjjjhvh4eeeeeaFQ'});
    assert.match(text, /Overlap 100%[\s\S]*Overlap >99%[\s\S]*Overlap 0%[\s\S]*Overlap <1%[\s\S]*Hidden behind/);
    assert.match(text, /HIDE THE MOON[\s\S]*ORBIT LAB[\s\S]*ORBIT VIEW/);
    assert.match(text, /Distance 220[\s\S]*Speed 100 \/s[\s\S]*Distance 660[\s\S]*Speed 33 \/s/);
});

test('planets SDL: German model shows the two turning points at different playback speeds', async t => {
    const {text} = await german(t, 'planets', '2jhvH4eeeeea++fQ');
    assert.match(text, /Deckung 100%[\s\S]*Ganz verdeckt[\s\S]*Teils verdeckt/);
    assert.match(text, /VERSTECK DEN MOND[\s\S]*BAHNLABOR[\s\S]*UMLAUFBAHNEN/);
    assert.match(text, /Abstand 220[\s\S]*Tempo 100 \/s[\s\S]*Tempo 3x[\s\S]*Abstand 660[\s\S]*Tempo 33 \/s/);
});

test('patterns SDL: construction guides follow a single step without leaving trails', async t => {
    const draw = keys => runSDL(t, 'patterns', '', {main: true, keys: '34fffd' + keys + 'Q', capture: true});
    const plain = await draw('');
    const active = await draw('g');
    const restored = await draw('gu g');
    assert.match(active.text, /G hide guide/);
    assert.match(restored.text, /Paused\s+159\/160[\s\S]*Complete\s+160\/160/);
    assert.ok(plain.frame.equals(restored.frame), 'step back, step forward and remove the guide');
    // Compare just the art, excluding status text at both ends of the BMP.
    const from = plain.frame.readUInt32LE(10) + 100 * 640 * 3;
    const to = from + 300 * 640 * 3;
    assert.ok(!plain.frame.subarray(from, to).equals(active.frame.subarray(from, to)));
});
