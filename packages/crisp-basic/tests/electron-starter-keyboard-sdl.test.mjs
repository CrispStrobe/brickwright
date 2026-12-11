// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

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
    const {text} = await runSDL(t, 'keyboard', '', {
        main: true, keys: '8fj jf ff jj fjfj jfjf\t9\x8a\r\t8\tQ',
        de: true
    });
    assert.match(text, /1\/10  Zeigefinger[\s\S]*Geschafft![\s\S]*FORTSCHRITT/);
    assert.match(text, /7 \/ TRAINING Schwerpunkt (?:f|j|LEER)[\s\S]*2\/10  Grundreihe/);
});

const twoDays = `
PROCkeyboardLesson(7,0)
practiceDay%=20000:PROCtypeReset("a"):PROCtypeTimed("x",10):PROCtypeTimed("a",100)
practiceDay%=20001:PROCtypeReset("j"):PROCtypeTimed("j",50)`;

test('KEYBOARD history charts draw separate speed and accuracy bars for each active day', async t => {
    const {frame,text} = await runSDL(t, 'keyboard', 'MODE 1\nOFF\n' + twoDays + '\nPROChistoryPage(1,2)', {capture:true});
    assert.match(text,/Practice days 2\/28[\s\S]*Yesterday[\s\S]*Accuracy 50%[\s\S]*60 chars\/min[\s\S]*Max 120/);
    const start = frame.readUInt32LE(10), height = frame.readInt32LE(22);
    assert.equal(frame.readInt32LE(18),640);
    assert.equal(Math.abs(height),512);
    assert.equal(frame.readUInt16LE(28),24);
    const at = (x,y) => frame.readUIntLE(start + ((height>0 ? y : 511-y)*640 + x)*3,3);
    const background = at(300,380), teal = at(588,380), amber = at(588,230);
    assert.equal(new Set([background,teal,amber]).size,3);
    assert.equal(at(568,380),background);
    assert.equal(at(568,330),teal);
    assert.equal(at(568,230),background);
    assert.equal(at(568,180),amber);
});

test('KEYBOARD moves between charts, training, a selected finger and a confirmed history reset', async t => {
    const {text} = await runSDL(t, 'keyboard', twoDays + '\nPROCmain', {
        keys: '9h\x88\x89f\r\t9f\x8a\r\t9xyh\tq'
    });
    assert.match(text,/Due now 1[\s\S]*Today[\s\S]*Yesterday[\s\S]*Today[\s\S]*FINGERS/);
    assert.match(text,/7 \/ COACH    Left little[\s\S]*7 \/ COACH    Left ring/);
    assert.match(text,/Erase all practice data[\s\S]*Practice days 0\/28/);
});

test('KEYBOARD German review queue and chart navigation use the same practice data', async t => {
    const {text} = await runSDL(t, 'keyboard', twoDays + '\nPROCmain', {
        keys: '9h\x88f\t7a\t9q',
        de: true
    });
    assert.match(text,/Fällig 1[\s\S]*Übungstage 2\/28[\s\S]*Gestern[\s\S]*Treffer 50%[\s\S]*FINGER/);
    assert.match(text,/7 \/ TRAINING Wiederhole a[\s\S]*In 3 Tagen/);
});

for (const de of [false,true]) test('KEYBOARD edits intervals and goals, cancels changes and keeps earned dates · ' + (de ? 'DE' : 'EN'), async t => {
    const {text} = await runSDL(t, 'keyboard', twoDays + '\nPROCmain\nPRINT "|";STR$(learn%(575));",";STR$(learn%(581));",";STR$(FNreviewDay(FNlearnSlot("a")))', {
        keys:'9s\x89\x89\x89\x8b\x89\rsr\ts\tq', de
    });
    assert.match(text,de ? /MEIN ÜBUNGSPLAN[\s\S]*Tagesziel/ : /MY PRACTICE PLAN[\s\S]*Daily goal/);
    assert.match(text,/\|3,3,20001/);
});
