// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {after, before, test} from 'node:test';
import {packageElectronStarter} from '../scripts/package-electron-starter.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

const directory = await mkdtemp(join(tmpdir(), 'slim starter '));
after(() => rm(directory, {recursive: true, force: true}));
const editions = ['dual', 'single'];
before(async () => {
    for (const edition of editions) {
        await packageElectronStarter({edition, outputDir: join(directory, edition), native: nativeOptions()});
    }
});

const routes = {
    cassette: ['Q', 'Q', 'CVOZPQ', 'Q', 'Q\r', 'Q', 'Q', '  ', '34Q', 'Q', 'Q', 'Q', 'Q', ' Q'],
    book: ['2Maya\rWelcome!\rN1Maya\rQ', 'C   Q', 'F 3:R 90:F 5\rQ\r', '3TWHQ'],
    switch: []
};
for (const edition of editions) {
    for (const de of [false, true]) {
        const file = join(directory, edition, de ? 'de-intro.bbc' : 'intro.bbc');
        for (const [route, stops] of Object.entries(routes)) {
            test(`SDL ${edition} ${de ? 'de' : 'en'} tokenized INTRO ${route}`, async t => {
                const keys = route === 'switch' ? 'LQ' : (route === 'book' ? ' B\r ' : 'GT12:00:00\r ') +
                    stops.map(s => ' ' + s).join('') + 'Q\r';
                const expectedOutput = route === 'switch' ?
                    (de ? /WELCOME TO ELECTRON STARTER/ : /WILLKOMMEN BEI ELECTRON STARTER/) :
                    (de ? /Tour beendet/ : /Tour complete/);
                const {text} = await runSDL(t, 'intro', 'CHAIN "' + file.replaceAll('"', '""') + '"',
                    {programPath: file, keys, expectedOutput});
                assert.doesNotMatch(text, /Cannot load |Menu unavailable|Menü fehlt|Fehler bei |STARTER_OK/);
                const cards = [...text.matchAll(/(?:Source|Quelle)  (de-)?[a-z]+\.bas/g)];
                assert.equal(cards.length, stops.length);
                for (const card of cards) assert.equal(Boolean(card[1]), de);
            });
        }
    }
}
