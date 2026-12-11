// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.replace(/\r\n/g, '\n').trim().split('\n');

test('piano keeps labelled octaves within the BBC sound range', async t => {
    const result = await runBasic(t, 'piano', `
PROCpianoInit
PRINT STR$(pianoOctave%);",";STR$(FNpianoPitch(0));",";STR$(FNpianoPitch(12))
FOR octave%=3 TO 7
PRINT STR$(FNpianoPitchAt(0,octave%));",";STR$(FNpianoPitchAt(12,octave%))
NEXT
PRINT FNpianoLabel$(0,4);",";FNpianoLabel$(1,4);",";FNpianoLabel$(12,4)
PROCpianoOctave(-20):PRINT STR$(pianoOctave%)
PROCpianoOctave(20):PRINT STR$(pianoOctave%)
PRINT STR$(FNpianoPitchAt(0,2));",";STR$(FNpianoPitchAt(13,4))
`);
    assert.deepEqual(lines(result), [
        '4,53,101', '5,53', '53,101', '101,149', '149,197', '197,245',
        'C4,C#4,C5', '3', '7', '-1,-1'
    ]);
});

test('piano stores notes and octaves together, bounds the score, and preserves it with printing off', async t => {
    const result = await runBasic(t, 'piano', `
PROCpianoInit
FOR i%=0 TO 24
  pianoOctave%=3+(i% MOD 5)
  PROCpianoRecord(i% MOD 13)
NEXT
PRINT STR$(pianoCount%);",";STR$(pianoDropped%)
PRINT STR$(pianoNotes%(0));",";STR$(pianoOctaves%(0));",";STR$(pianoNotes%(23));",";STR$(pianoOctaves%(23))
PROCpianoAction("N"):PROCpianoAction("A")
PRINT STR$(pianoPrint%);",";STR$(pianoCount%);",";STR$(pianoSoundPitch%)
PROCpianoAction("N"):PROCpianoAction("C")
PRINT STR$(pianoPrint%);",";STR$(pianoCount%);",";STR$(pianoDropped%);",";STR$(pianoOctave%)
`);
    assert.deepEqual(lines(result), ['24,1', '1,4,11,7', '0,24,197', '-1,0,0,7']);
});

test('piano playback uses stored octaves, terminates, and live input interrupts it', async t => {
    const result = await runBasic(t, 'piano', `
PROCpianoInit:PROCpianoAction("A"):PROCpianoAction("]"):PROCpianoAction("K")
PROCpianoAction("P")
PRINT STR$(pianoPlaying%);",";STR$(pianoCount%)
PROCpianoPlayStep
PRINT STR$(pianoSoundPitch%);",";STR$(pianoPlaying%);",";STR$(pianoActive%)
PROCpianoPlayStep
PRINT STR$(pianoSoundPitch%);",";STR$(pianoPlaying%);",";STR$(pianoActive%)
PROCpianoPlayStep
PRINT STR$(pianoSoundPitch%);",";STR$(pianoPlayIndex%)
PROCpianoAction("P"):PROCpianoAction("S")
PRINT STR$(pianoPlaying%);",";STR$(pianoSoundPitch%);",";STR$(pianoCount%)
PROCpianoAction("P"):PROCpianoAction("Q")
PRINT STR$(pianoPlaying%);",";STR$(pianoQuit%)
`);
    assert.deepEqual(lines(result), ['-1,2', '53,-1,0', '149,-1,1', '-1,2', '0,109,3', '0,-1']);
});

test('piano ignores malformed input, handles empty playback and timer rollover', async t => {
    const result = await runBasic(t, 'piano', `
PROCpianoInit:PROCpianoAction(""):PROCpianoAction("AW"):PROCpianoAction("?")
PROCpianoAction("P"):PROCpianoPlayStep
PRINT STR$(pianoCount%);",";STR$(pianoPlaying%);",";STR$(pianoSoundPitch%)
PROCpianoRecord(-1):PROCpianoRecord(13)
PRINT STR$(pianoCount%)
PRINT STR$(FNpianoElapsed(-2147483596,2147483600));",";STR$(FNpianoElapsed(130,100))
`);
    assert.deepEqual(lines(result), ['0,0,-1', '0', '100,30']);
});


test('piano tempo uses a bounded eighth-note grid and BBC sound duration units', async t => {
    const result = await runBasic(t, 'piano', `
PROCpianoInit
PRINT STR$(pianoTempo%);",";STR$(FNpianoTicks);",";STR$(FNpianoDuration)
PROCpianoTempo(-1000):PROCpianoAction("-")
PRINT STR$(pianoTempo%);",";STR$(FNpianoTicks);",";STR$(FNpianoDuration)
PROCpianoTempo(1000):PROCpianoAction("+")
PRINT STR$(pianoTempo%);",";STR$(FNpianoTicks);",";STR$(FNpianoDuration)
PROCpianoAction("-"):PROCpianoAction("=")
PRINT STR$(pianoTempo%)
PROCpianoAction("C"):PRINT STR$(pianoTempo%)
`);
    assert.deepEqual(lines(result), ['150,20,4', '40,75,15', '240,12.5,3', '240', '240']);
});

test('piano score retains silent rests and undo removes complete entries', async t => {
    const result = await runBasic(t, 'piano', `
PROCpianoInit:PROCpianoAction("A"):PROCpianoAction(" ")
PROCpianoAction("]"):PROCpianoAction("K")
PRINT STR$(pianoCount%);",";STR$(pianoNotes%(1));",";STR$(pianoOctaves%(2))
PROCpianoAction("Z")
PRINT STR$(pianoCount%);",";STR$(pianoLastRest%);",";STR$(pianoActive%);",";STR$(pianoSilence%)
PROCpianoAction("K")
PRINT STR$(pianoCount%);",";STR$(pianoNotes%(2));",";STR$(pianoOctaves%(2))
PROCpianoAction(CHR$(8)):PROCpianoAction(CHR$(127))
PRINT STR$(pianoCount%);",";STR$(pianoLast%);",";STR$(pianoLastRest%)
PROCpianoAction("N"):PROCpianoAction(" ")
PRINT STR$(pianoCount%);",";STR$(pianoSoundPitch%);",";STR$(pianoSilence%)
PROCpianoAction("Z"):PROCpianoAction("Z")
PRINT STR$(pianoCount%);",";STR$(pianoActive%)
`);
    assert.deepEqual(lines(result), ['3,-1,5', '2,-1,1,-1', '3,12,5', '1,0,0', '1,-1,-1', '0,-1']);
});

test('piano scroll and deletion preserve notes, rests and their octaves together', async t => {
    const result = await runBasic(t, 'piano', `
PROCpianoInit
FOR i%=0 TO 24
  pianoOctave%=3+(i% MOD 5)
  IF i% MOD 3=1 THEN PROCpianoAction(" ") ELSE PROCpianoRecord(i% MOD 13)
NEXT
PRINT STR$(pianoCount%);",";STR$(pianoDropped%);",";STR$(pianoNotes%(0));",";STR$(pianoOctaves%(0))
PROCpianoAction("Z"):PROCpianoAction(" ")
PRINT STR$(pianoCount%);",";STR$(pianoDropped%);",";STR$(pianoNotes%(23));",";STR$(pianoOctaves%(23))
PROCpianoAction("P"):PROCpianoAction("Z")
PRINT STR$(pianoPlaying%);",";STR$(pianoCount%);",";STR$(pianoSilence%)
`);
    assert.deepEqual(lines(result), ['24,1,-1,4', '24,1,-1,7', '0,23,-1']);
});

test('piano playback respects fractional tempo boundaries and silences rests and the final slot', async t => {
    const result = await runBasic(t, 'piano', `
PROCpianoInit:PROCpianoAction("A"):PROCpianoAction(" "):PROCpianoAction("S")
PROCpianoTempo(90):PROCpianoAction("P")
PROCpianoPlayAt(100)
PRINT STR$(pianoActive%);",";STR$(pianoSoundPitch%);",";STR$(pianoNextTick)
PROCpianoPlayAt(112)
PRINT STR$(pianoActive%);",";STR$(pianoSoundPitch%);",";STR$(pianoSilence%)
PROCpianoPlayAt(113)
PRINT STR$(pianoActive%);",";STR$(pianoSoundPitch%);",";STR$(pianoSilence%);",";STR$(pianoNextTick)
PROCpianoPlayAt(124):PRINT STR$(pianoActive%)
PROCpianoPlayAt(125)
PRINT STR$(pianoActive%);",";STR$(pianoSoundPitch%);",";STR$(pianoPlaying%)
PROCpianoPlayAt(137):PRINT STR$(pianoPlaying%)
PROCpianoPlayAt(138)
PRINT STR$(pianoPlaying%);",";STR$(pianoActive%);",";STR$(pianoSilence%)
`);
    assert.deepEqual(lines(result), ['0,53,12.5', '0,-1,0', '1,-1,-1,25', '1', '2,61,-1', '-1', '0,-1,-1']);
});

test('piano tempo changes start at the next slot and the grid survives TIME rollover', async t => {
    const result = await runBasic(t, 'piano', `
PROCpianoInit:PROCpianoAction("A"):PROCpianoAction("S"):PROCpianoAction("D")
PROCpianoAction("P"):PROCpianoPlayAt(100)
PROCpianoTempo(90):PROCpianoPlayAt(119)
PRINT STR$(pianoPlayIndex%);",";STR$(pianoNextTick)
PROCpianoPlayAt(120):PRINT STR$(pianoPlayIndex%);",";STR$(pianoNextTick)
PROCpianoPlayAt(132):PRINT STR$(pianoPlayIndex%)
PROCpianoPlayAt(133):PRINT STR$(pianoPlayIndex%)
PROCpianoPlayStart:PROCpianoPlayAt(2147483640)
PROCpianoPlayAt(-2147483644):PRINT STR$(pianoPlayIndex%)
PROCpianoPlayAt(-2147483643):PRINT STR$(pianoPlayIndex%)
PROCpianoAction("P"):PRINT STR$(pianoPlaying%);",";STR$(pianoSilence%)
`);
    assert.deepEqual(lines(result), ['1,20', '2,32.5', '2', '3', '1', '2', '0,-1']);
});

test('piano keeps notes spaced after a stalled frame instead of catching up in a burst', async t => {
    const result = await runBasic(t, 'piano', `
PROCpianoInit:PROCpianoAction("A"):PROCpianoAction("S"):PROCpianoAction("D")
PROCpianoAction("P"):PROCpianoPlayAt(0)
PROCpianoPlayAt(100)
PRINT STR$(pianoPlayIndex%);",";STR$(pianoNextTick)
PROCpianoPlayAt(101)
PRINT STR$(pianoPlayIndex%);",";STR$(pianoSoundPitch%)
PROCpianoPlayAt(120)
PRINT STR$(pianoPlayIndex%);",";STR$(pianoSoundPitch%)
`);
    assert.deepEqual(lines(result), ['2,120', '2,-1', '3,69']);
});

test('Electron layout spans 17 chromatic keys, uses C for middle C, and separates print from play', async t => {
    const r = await runBasic(t, 'piano', `
PROCpianoInit:PROCpianoAction(CHR$(9))
keys$="ZSXCFVGBNJMK,L./:"
FOR i%=1 TO LEN(keys$)
  PROCpianoAction(MID$(keys$,i%,1))
  PRINT STR$(pianoSoundPitch%)
NEXT
PROCpianoAction("O"):PROCpianoAction("C")
PRINT STR$(pianoPrint%);",";STR$(pianoCount%);",";STR$(pianoSoundPitch%)
PROCpianoAction("P"):PROCpianoAction(CHR$(139)):PROCpianoAction("C")
PRINT STR$(pianoPrint%);",";STR$(pianoCount%);",";STR$(pianoSoundPitch%)
PROCpianoAction(CHR$(138)):PROCpianoAction(CHR$(138)):PROCpianoAction("Z")
PRINT STR$(pianoOctave%);",";FNpianoLabel$(pianoLast%,pianoLastOctave%)
PROCpianoOctave(40):PROCpianoAction(":")
PRINT STR$(pianoSoundPitch%);",";FNpianoLabel$(pianoLast%,pianoLastOctave%)
PROCpianoAction(CHR$(9)):PROCpianoAction(CHR$(13))
PROCpianoPlayStep
PRINT STR$(pianoSoundPitch%);",";STR$(pianoCount%)
`);
    assert.deepEqual(lines(r), [...Array.from({length: 17}, (_, i) => String(41 + 4 * i)),
        '0,17,53', '-1,18,101', '4,A3', '249,C#8', '41,20']);
});

test('mixed note and rest lengths survive capture, playback, scrolling and undo', async t => {
    const r = await runBasic(t, 'piano', `
PROCpianoInit
PROCpianoAction("A"):PROCpianoAction("4"):PROCpianoAction(" "):PROCpianoAction("2"):PROCpianoAction("K")
PROCpianoAction("P")
FOR i%=1 TO 3
  PROCpianoPlayStep
  PRINT STR$(pianoSoundPitch%);",";STR$(FNpianoTicks);",";STR$(FNpianoDuration)
NEXT
PROCpianoUndo
PRINT STR$(pianoLastRest%);",";STR$(FNpianoTicks)
PROCpianoAction("K")
PROCpianoAction("8")
FOR i%=1 TO 22:PROCpianoAction("S"):NEXT
PROCpianoAction("Z")
PRINT STR$(pianoCount%);",";STR$(pianoLengths%(0));",";STR$(pianoLengths%(1));",";STR$(pianoLengths%(22))
`);
    assert.deepEqual(lines(r), ['53,20,4','-1,40,8','101,80,16','-1,40','23,2,4,1']);
});
