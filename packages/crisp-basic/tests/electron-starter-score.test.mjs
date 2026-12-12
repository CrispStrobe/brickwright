// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const perform = async (t, body) => {
    const {text} = await runBasic(t, 'piano', 'PROCpianoInit\n' + body);
    return text.trim().split(/\r?\n/);
};

test('PIANO scrolls its window without losing the first note, refuses a 97th slot and replays all 96', async t => {
    const lines = await perform(t, `
FOR i%=0 TO 95
  pianoOctave%=3+(i% MOD 5)
  PROCpianoRecord(i% MOD 13)
NEXT
PROCpianoAction(" ")
PRINT STR$(pianoTotal%);",";STR$(pianoCount%);",";STR$(pianoDropped%)
PROCpianoAction("1"):PROCpianoAction("R"):PROCpianoAction("G")
PRINT STR$(pianoTotal%);",";STR$(pianoCursor%);",";STR$(pianoNotes%(0))
PROCpianoAction("9"):PROCpianoAction(CHR$(13))
FOR i%=0 TO 95
  PROCpianoPlayStep
  PRINT STR$(pianoSoundPitch%)
NEXT
PROCpianoPlayStep
PRINT STR$(pianoPlaying%);",";STR$(pianoPlayIndex%);",";STR$(pianoSilence%)
PROCpianoAction("1"):PROCpianoAction("R"):PROCpianoAction("K")
PRINT STR$(pianoTotal%);",";STR$(pianoNotes%(0));",";STR$(pianoCursor%)
PROCpianoAction("5")
PRINT STR$(pianoTotal%);",";STR$(pianoNotes%(0));",";STR$(pianoCursor%)
`);
    assert.deepEqual(lines, ['96,24,72', '96,0,0',
        ...Array.from({length: 96}, (_, i) => String(5 + (i % 5) * 48 + (i % 13) * 4)),
        '0,96,-1', '96,12,1', '96,0,0']);
});

test('PIANO inserts before a note, retimes one slot, replaces in place and reverses delete or clear', async t => {
    const lines = await perform(t, `
PROCpianoAction("A"):PROCpianoAction("S"):PROCpianoAction("]"):PROCpianoAction("K")
PROCpianoAction("1"):PROCpianoAction(CHR$(137))
PRINT STR$(pianoSoundPitch%);",";STR$(pianoCursor%)
PROCpianoAction("R"):PROCpianoAction(" "):PROCpianoAction("R")
PROCpianoAction("4")
PRINT STR$(pianoTotal%);",";STR$(pianoCursor%);",";STR$(pianoLengths%(1));",";STR$(pianoLengths%(2))
PROCpianoAction("G")
PROCpianoAction("9"):PROCpianoAction("P")
FOR i%=1 TO 4
  PROCpianoPlayStep
  PRINT STR$(pianoSoundPitch%);",";STR$(pianoUnits%)
NEXT
PROCpianoAction("1"):PROCpianoAction(CHR$(8))
PRINT STR$(pianoPlaying%);",";STR$(pianoTotal%);",";STR$(pianoNotes%(0))
PROCpianoAction("5")
PRINT STR$(pianoTotal%);",";STR$(pianoNotes%(0))
PROCpianoAction("5")
PRINT STR$(pianoTotal%);",";STR$(pianoNotes%(0))
PROCpianoAction("0"):PROCpianoAction("5")
PRINT STR$(pianoTotal%);",";STR$(pianoNotes%(1));",";STR$(pianoLengths%(1));",";STR$(pianoOctaves%(1))
PROCpianoAction("S"):PROCpianoAction("5")
PRINT STR$(pianoTotal%);",";STR$(pianoNotes%(0))
`);
    assert.deepEqual(lines, ['61,1', '4,2,1,2', '53,1', '-1,1', '129,2', '149,1',
        '0,3,-1', '4,0', '3,-1', '3,7,2,5', '3,-1']);
});

test('PIANO loops a backwards selection at fractional deadlines and resumes from the cursor', async t => {
    const lines = await perform(t, `
PROCpianoAction("A"):PROCpianoAction("4"):PROCpianoAction(" ")
PROCpianoAction("8"):PROCpianoAction("S"):PROCpianoAction("D")
PROCpianoTempo(90)
PROCpianoAction(CHR$(136)):PROCpianoAction(CHR$(136))
PROCpianoAction("6"):PROCpianoAction(CHR$(136)):PROCpianoAction("7")
PRINT STR$(pianoFrom%);",";STR$(pianoTo%);",";STR$(pianoLoop%)
PROCpianoPlayAt(0):PRINT STR$(pianoActive%);",";STR$(pianoSoundPitch%);",";STR$(pianoNextTick)
PROCpianoPlayAt(25):PRINT STR$(pianoActive%);",";STR$(pianoSoundPitch%);",";STR$(pianoNextTick)
PROCpianoPlayAt(37):PRINT STR$(pianoActive%)
PROCpianoPlayAt(38):PRINT STR$(pianoActive%);",";STR$(pianoSilence%);",";STR$(pianoNextTick)
PROCpianoAction(CHR$(13))
PRINT STR$(pianoPlaying%);",";STR$(pianoCursor%);",";STR$(pianoSilence%)
PROCpianoAction("6"):PROCpianoAction(CHR$(13))
PRINT STR$(pianoFrom%);",";STR$(pianoTo%);",";STR$(pianoLoop%)
`);
    assert.deepEqual(lines, ['1,2,-1', '1,-1,25', '2,61,37.5', '2', '1,-1,62.5', '0,1,-1', '1,3,0']);
});

test('PIANO ear practice grades pitches and rests, accepts alternative keys and protects the score', async t => {
    const lines = await perform(t, `
PROCpianoAction("K"):PROCpianoAction(" "):PROCpianoAction("J"):PROCpianoAction("3")
PROCpianoAction("A"):PRINT pianoReply$
PROCpianoAction(CHR$(8)):PRINT pianoReply$;",";STR$(pianoSoundPitch%)
PROCpianoAction("]"):PROCpianoAction(CHR$(9)):PROCpianoAction("C")
PROCpianoAction("C"):PRINT pianoReply$
PROCpianoAction(" "):PROCpianoAction("C"):PRINT pianoReply$
PROCpianoAction("X"):PROCpianoAction("0"):PROCpianoAction("5"):PROCpianoAction(CHR$(8))
PRINT STR$(pianoTry%);",";STR$(pianoMiss%);",";STR$(pianoHints%);",";STR$(pianoTotal%)
PROCpianoAction("9")
PRINT STR$(pianoTry%);",";STR$(pianoMiss%);",";STR$(pianoHints%);",";STR$(pianoPlaying%)
PROCpianoAction("3")
PRINT STR$(pianoBlind%);",";STR$(pianoCursor%);",";STR$(pianoNotes%(0));",";STR$(pianoNotes%(1));",";STR$(pianoNotes%(2))
`);
    assert.deepEqual(lines, ['Try higher.', 'Listen for C5,101', 'Rest here. Press Space.', 'Try lower.',
        '3,3,1,3', '0,0,0,-1', '0,3,12,-1,11']);
});

test('PIANO handles empty training, selection and looping without accessing a phantom note', async t => {
    const lines = await perform(t, `
PROCpianoAction("1"):PROCpianoAction("6"):PROCpianoAction("7")
PROCpianoAction("3"):PROCpianoAction(CHR$(8)):PROCpianoAction("A"):PROCpianoAction(" ")
PRINT STR$(pianoMark%);",";STR$(pianoPlaying%);",";STR$(pianoTry%);",";STR$(pianoTotal%)
PROCpianoAction("3"):PROCpianoAction("A")
PRINT STR$(pianoTotal%)
`);
    assert.deepEqual(lines, ['-1,0,0,0', '1']);
});

test('PIANO locates notes on the stave by octave, including equivalent C spellings and ledger lines', async t => {
    const lines = await perform(t, `
PRINT STR$(FNpianoStaff(0,3));",";STR$(FNpianoStaff(0,4));",";STR$(FNpianoStaff(0,5))
PRINT STR$(FNpianoStaff(12,4));",";STR$(FNpianoStaff(11,5));",";STR$(FNpianoStaff(1,8))
`);
    assert.deepEqual(lines, ['-7,0,7', '7,13,7']);
});
