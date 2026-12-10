// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {germanStarterSource} from '../scripts/electron-starter-locale.mjs';
import {runSDL} from './helpers/electron-starter-sdl.mjs';
import {suiteRoot} from './helpers/electron-starter.mjs';

async function review(t, id, de, setup) {
    const messages = JSON.parse(await readFile(new URL('de/' + id + '.json', suiteRoot), 'utf8'));
    const {text} = await runSDL(t, id, 'MODE 1:OFF:PROCsetup\n' + setup +
        '\npaused%=TRUE:PROCreview\nPRINT "PRESERVED ";paused%;" ";score%', {
        keys: '\x88\x89L', transformDefinitions: s => de ? germanStarterSource(s, id, messages) : s
    });
    return text;
}

for (const de of [false, true]) {
    const lang = de ? 'DE' : 'EN';
    test(lang + ' Mars review inspects the older contact and returns to the newest without changing score', async t => {
        const text = await review(t, 'marslander', de, `
PROCnew:tutor%=TRUE:practice%=TRUE
FOR frame%=1 TO 1800:PROCtick:NEXT`);
        assert.match(text, de ? /Tempowert 753[\s\S]*Tempowert 2838[\s\S]*Tempowert 753/ :
            /Speed points 753[\s\S]*Speed points 2838[\s\S]*Speed points 753/);
        assert.match(text, /PRESERVED -1 6783/);
    });
    test(lang + ' Bugzap review compares a miss with the previous hit without awarding the missed points', async t => {
        const text = await review(t, 'bugzap', de, `
storm%=TRUE:PROCnew
bugx=640:bugy=500:bugspeed=0:launcher=640:dropBonus%=10:dodgeBonus%=20
PROCfire:bolty=400:PROCphysics(0.3)
bugx=140:bugspeed=0:PROCfire:boltx=1000:bolty=934:PROCphysics(0.02)`);
        assert.match(text, de ? /Erzielt 0[\s\S]*Erzielt 55[\s\S]*Erzielt 0/ : /Earned 0[\s\S]*Earned 55[\s\S]*Earned 0/);
        assert.match(text, /PRESERVED -1 55/);
    });
}
for (const id of ['bugzap', 'marslander']) {
    test(id + ' L is available from the very first frame and returns to a paused game', async t => {
        const {text} = await runSDL(t, id, '', {main: true, keys: 'PL LQ'});
        assert.match(text, /PAUSED - P resumes[\s\S]*(FLIGHT LOG|REVIEW)[\s\S]*PAUSED - P resumes/);
    });
}
