// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

test('keyboard SDL teaches Caps Lock and German Shift pairs before entering the hunt', async t => {
    const {text} = await runSDL(t, 'keyboard', '', {main: true, keys: 'LL6aAAAa 1! 4$ 5% 6& 8( 9) Q'});
    assert.match(text, /UK QWERTY[\s\S]+US QWERTY[\s\S]+DE QWERTZ/);
    assert.match(text, /Turn Caps Lock on[\s\S]+Turn Caps Lock off/);
    assert.match(text, /Received an upper-case letter/);
    assert.match(text, /Hold Shift and press 6 together/);
    assert.equal(text.match(/Lesson complete/g)?.length, 2);
    assert.match(text, /5 \/ HUNT/);
    assert.doesNotMatch(text, /Errors [1-9]/);
});

test('keyboard SDL compares a wrong Space against the target then offers the same key again', async t => {
    const {text} = await runSDL(t, 'keyboard', '', {main: true, keys: '5  \t2aAq'});
    const targets = [...text.matchAll(/Find    ([A-PR-Z0-9])/g)].map(match => match[1]);
    assert.equal(targets.length, 3);
    assert.deepEqual(targets, Array(3).fill(targets[0]));
    assert.ok(text.includes(`Expected ${targets[0]}. You pressed SPACE.`));
    assert.match(text, /Read your result. Press Space/);
    assert.match(text, /Errors 1/);
    assert.match(text, /2 \/ CASE/);
});

test('keyboard SDL displays the last search and running mean from actual BASIC timers', async t => {
    const {text} = await runSDL(t, 'keyboard', `
MODE 1
PROCkeyboardLesson(5,0):PROCtypeReset("ER1234567890")
PROChuntKey("e",180):PROCkeyboardDraw(180,FALSE)
PROChuntContinue:PROChuntKey("r",465):PROCkeyboardDraw(465,FALSE)
`);
    assert.match(text, /Last 1\.80s +Average 1\.80s/);
    assert.match(text, /Last 2\.85s +Average 2\.33s/);
    assert.match(text, /Found R in 2\.85s/);
});

test('calendar SDL accepts six separate fields and shows elapsed days before the progressive plot', async t => {
    const {text} = await runSDL(t, 'biorhythms', '', {main: true, keys: '1\r2\r1980\r2\r3\r1988\r Q'});
    assert.match(text, /From 01\/02\/1980 to 02\/03\/1988/);
    assert.match(text, /Elapsed days +2952/);
    assert.match(text, /Physical +05\/03\/1988 12:00/);
    assert.match(text, /Emotional +04\/03\/1988 00:00/);
    assert.match(text, /Intellectual +03\/03\/1988 12:00/);
    assert.ok(text.indexOf('Wed 02/03/1988') > text.indexOf('Space plots the waves'));
});

test('calendar SDL demo, focus, period jump, zoom, reset and date editing keep distinct anchors', async t => {
    const {text} = await runSDL(t, 'biorhythms', '', {
        main: true, keys: '\r2NzH j31121999\r01032000\r\rr\r\rq'
    });
    assert.match(text, /Tue 29\/02\/2000/);
    assert.match(text, /Tue 28\/03\/2000/);
    assert.match(text, /Phase 3\/28 +N \+28 days/);
    assert.match(text, /\+\/-7 days/);
    assert.match(text, /Elapsed days +87/);
    assert.match(text, /Use the start date or a later date/);
    assert.match(text, /Wed 01\/03\/2000[\s\S]+Tue 29\/02\/2000/);
    assert.match(text, /Return to keep 01\/01\/2000[\s\S]+Return to keep 29\/02\/2000/);
});

test('calendar SDL rejects impossible separate dates and lets users leave during field entry', async t => {
    const {text} = await runSDL(t, 'biorhythms', '', {main: true, keys: '29\r2\r1900\r5\r3\r1960\r10\r6\r1983\r j1\rQ\r'});
    assert.match(text, /Invalid date/);
    assert.match(text, /Elapsed days +8497/);
    assert.match(text, /Jump to a date/);
});
