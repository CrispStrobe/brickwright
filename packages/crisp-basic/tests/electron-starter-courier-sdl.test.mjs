// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {germanStarterSource} from '../scripts/electron-starter-locale.mjs';
import {suiteRoot} from './helpers/electron-starter.mjs';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

const de = JSON.parse(await readFile(new URL('de/dodgems.json', suiteRoot), 'utf8'));
for (const language of ['en', 'de']) {
    const german = language === 'de';
    test(`Courier ${language}: driving school, forecast, bridge lock, rewind and opponent selection`, async t => {
        const {text} = await runSDL(t, 'dodgems', `
PROCmain
PRINT "DRIVE=";STR$(opponent%);",";STR$(score%);",";STR$(best%);",";STR$(history%)
`, {
            keys: 'HHJ7BTJ4INOUVVVNQ',
            transformDefinitions: german ? source => germanStarterSource(source, 'dodgems', de) : undefined
        });
        assert.match(text, german ? /FAHRSCHULE[\s\S]*ACHTUNG! Abbiegen/ : /DRIVE SCHOOL[\s\S]*FAST! Must turn/);
        assert.match(text, german ? /Rot zum Quadrat[\s\S]*Fest 3  Dann RAUS/ : /red moves to square[\s\S]*Locked 3  Next OUT/);
        assert.match(text, german ? /Training [\s\S]*SOLO[\s\S]*JAGD[\s\S]*ABFANGEN/ :
            /Practice [\s\S]*SOLO[\s\S]*CHASE[\s\S]*INTERCEPT/);
        assert.match(text, /DRIVE=3,1,10,1/);
    });
}

test('Courier: actual road-end, warning and crash stay visible and U returns to the decision', async t => {
    const {text} = await runSDL(t, 'dodgems', `
MODE 1:OFF:PROCsetup:PROCnew
PROCcontrol("J"):PROCcontrol("J"):PROCcontrol("J"):PROCdraw
PROCnew:paused%=TRUE
px%=6:py%=0:tick%=1:ex%=7:ey%=0:ed%=2
PROCdraw:PROCcontrol("N"):PROCdraw:PROCcontrol("U"):PROCdraw
`);
    assert.match(text, /Road ends![\s\S]*Crash next step![\s\S]*BUMP![\s\S]*Practice [\s\S]*PAUSED/);
});
