// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

for (const language of ['en', 'de']) {
    const german = language === 'de';
    test(`Courier ${language}: driving school, forecast, bridge lock, rewind and opponent selection`, async t => {
        const {text} = await runSDL(t, 'dodgems', `
PROCmain
PRINT "DRIVE=";STR$(opponent%);",";STR$(score%);",";STR$(best%);",";STR$(history%)
`, {
            keys: 'HHJ7BTJ4INOUVVVNQ',
            de: german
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

for (const german of [false, true]) {
    test(`Traffic lab ${german ? 'de' : 'en'}: select, compare, rehearse and restart with real keys`, async t => {
        const {text} = await runSDL(t, 'dodgems', `
PROCmain
PRINT "LAB=";STR$(level%);",";STR$(practice%);",";STR$(best%);",";STR$(tick%)
`, {
            keys: 'TJI-LVV8\rNQ',
            de: german
        });
        assert.match(text, german ? /VERKEHRSLABOR[\s\S]*ABFANGEN[\s\S]*Training in Runde 8/ :
            /TRAFFIC LAB[\s\S]*INTERCEPT[\s\S]*practice on board 8/);
        assert.match(text, /LAB=8,-1,9,1/);
    });
}

for (const de of [false, true]) {
    test(`Traffic lab ${de ? 'de' : 'en'}: scrub the split, swap rival and resume at the bridge`, async t => {
        const {text} = await runSDL(t, 'dodgems', `
PROCmain
PRINT "BRIDGE=";STR$(tick%);",";STR$(FNstyle);",";STR$(practice%);",";STR$(best%);",";STR$(paused%)
`, {keys: 'TJIL0JBFVVNEQ', de});
        assert.match(text, de ? /B\/N zurück\/vor[\s\S]*F Trennung bei 13[\s\S]*E üben bis hier/ :
            /B\/N back\/next[\s\S]*F first split 13[\s\S]*E practise to here/);
        assert.match(text, de ? /Zug 0\/16[\s\S]*Zug 13\/16[\s\S]*Zug 12\/16[\s\S]*Zug 13\/16[\s\S]*Zug 14\/16/ :
            /Step 0\/16[\s\S]*Step 13\/16[\s\S]*Step 12\/16[\s\S]*Step 13\/16[\s\S]*Step 14\/16/);
        assert.match(text, /BRIDGE=23,3,-1,9,-1/);
    });
}
