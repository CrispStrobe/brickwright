// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/).map(line => line.trim());

test('Fivefold take-back removes a real reply, restores the cursor and forgets rejected moves', async t => {
    const result = await runBasic(t, 'gomoku', `
PROCsetup:PROCstart(1)
PROCplace(6,8,1):PROCcomputer
rx%=lastx%:ry%=lasty%
PROCplace(6,8,1):PROCplace(-1,8,1)
PRINT recorded%;",";moves%;",";board%(rx%,ry%)
PROCtakeBack
PRINT recorded%;",";moves%;",";board%(rx%,ry%);",";board%(6,8);",";cursorx%;",";cursory%
PRINT lastx%;",";lasty%;",";turn%;",";state%
PROCtakeBack
PRINT message$
PROCplace(0,1,1):PROCplace(3,2,2):PROCplace(4,4,1):PROCplace(0,0,2)
PROCtakeBack
PRINT moves%;",";lastx%;",";lasty%;",";board%(6,8);",";board%(4,4);",";board%(0,0)
PROCnew:PROCtakeBack
PRINT moves%;",";recorded%;",";lastx%;",";board%(0,1)
`);
    assert.deepEqual(lines(result), ['2,2,2', '0,0,0,0,6,8', '-1,-1,1,0', 'No move of yours to take back.',
        '2,3,2,0,0,0', '0,0,-1,0']);
});

test('Fivefold preserves the computer opening and supports branching from either winning line', async t => {
    const result = await runBasic(t, 'gomoku', `
PROCsetup:PROCstart(2)
PROCcomputer:PROCtakeBack
PRINT moves%;",";turn%;",";board%(9,9)
PROCplace(9,10,1):PROCcomputer:PROCtakeBack:PROCtakeBack
PRINT moves%;",";turn%;",";board%(9,9);",";lastx%;",";lasty%
FOR player%=1 TO 2
  PROCstart(1)
  FOR i%=0 TO 4
    IF player%=1 THEN
      PROCplace(i%,0,1)
      IF i%<4 PROCplace(i%,5,2)
    ELSE
      PROCplace(i%*2,5,1):PROCplace(i%,0,2)
    ENDIF
  NEXT
  PRINT state%;",";moves%;",";winlen%
  PROCtakeBack
  PRINT state%;",";moves%;",";winlen%;",";turn%;",";board%(4,0);",";board%(8,5);",";cursorx%;",";cursory%
  PROCplace(15,18,1)
  PRINT accepted%;",";state%;",";moves%
NEXT
`);
    assert.deepEqual(lines(result), ['1,1,2', '1,1,2,9,9', '1,9,5', '0,8,0,1,0,0,4,0',
        '-1,0,9', '2,10,5', '0,8,0,1,0,0,8,5', '-1,0,9']);
});

test('Fivefold alternate keys move in four directions and clamp at the outer cells', async t => {
    const result = await runBasic(t, 'gomoku', `
PROCsetup:PROCstart(1)
PROCfiveMove("Z"):PROCfiveMove(":")
PRINT cursorx%;",";cursory%
PROCfiveMove("x"):PROCfiveMove("/")
PRINT cursorx%;",";cursory%
FOR i%=1 TO 25:PROCfiveMove("z"):PROCfiveMove(":"):NEXT
PRINT cursorx%;",";cursory%
FOR i%=1 TO 25:PROCfiveMove("X"):PROCfiveMove("/"):NEXT
PRINT cursorx%;",";cursory%
PROCplace(18,18,1):PROCfiveMove("a"):PROCfiveMove("w")
PRINT cursorx%;",";cursory%
`);
    assert.deepEqual(lines(result), ['8,8', '9,9', '0,0', '18,18', '18,18']);
});

test('Fivefold retains a full drawn board and can reverse every human decision', async t => {
    const result = await runBasic(t, 'gomoku', `
REM Two-cell stripes shifted by two each row avoid lines of five on all four axes.
DIM square%(1,180),used%(1)
FOR y%=0 TO 18
  FOR x%=0 TO 18
    side%=((x%+2*y%) MOD 4) DIV 2
    square%(side%,used%(side%))=y%*19+x%:used%(side%)+=1
  NEXT
NEXT
PROCsetup
FOR starter%=1 TO 2
  PROCstart(starter%)
  FOR i%=0 TO 360
    cell%=square%(i% MOD 2,i% DIV 2)
    PROCplace(cell% MOD 19,cell% DIV 19,turn%)
  NEXT
  PRINT moves%;",";recorded%;",";state%
  PROCtakeBack
  PRINT moves%;",";recorded%;",";state%;",";turn%
  FOR i%=1 TO 180:PROCtakeBack:NEXT
  occupied%=0
  FOR y%=0 TO 18
    FOR x%=0 TO 18
      IF board%(x%,y%)<>0 occupied%+=1
    NEXT
  NEXT
  PRINT occupied%;",";moves%;",";recorded%;",";turn%
NEXT
`);
    assert.deepEqual(lines(result), ['361,361,3', '360,360,0,1', '0,0,0,1',
        '361,361,3', '359,359,0,1', '1,1,1,1']);
});

test('Fivefold finds two independent gapped threats and can also defend the fork', async t => {
    const r = await runBasic(t, 'gomoku', `
PROCsetup
FOR side%=1 TO 2
  PROCnew
  FOR i%=1 TO 4
    IF i%<>2 THEN
      board%(9+i%,9)=side%:board%(9,9+i%)=side%
    ENDIF
  NEXT
  REM Block the far ends so playing in a gap makes only one threat.
  board%(14,9)=3-side%:board%(9,14)=3-side%
  moves%=8
  PROChint
  PRINT cursorx%;",";cursory%;",";moves%;",";recorded%;",";board%(9,9)
  PRINT message$
  turn%=2:PROCcomputer
  PRINT lastx%;",";lasty%;",";moves%;",";board%(9,9)
  PRINT message$
NEXT
`);
    assert.deepEqual(lines(r), [
        '9,9,8,0,0', 'Hint: Make two winning threats.', '9,9,9,2', 'CPU: Stop a double threat.',
        '9,9,8,0,0', 'Hint: Stop a double threat.', '9,9,9,2', 'CPU: Make two winning threats.'
    ]);
});

test('Fivefold tallies a finished game just once and retracts a result after take-back', async t => {
    const r = await runBasic(t, 'gomoku', `
PROCsetup
FOR game%=1 TO 2
  PROCstart(1)
  FOR i%=0 TO 3
    PROCplace(i%,0,1):PROCplace(i%,1,2)
  NEXT
  PROChint
  PRINT message$
  PROCplace(cursorx%,cursory%,1):PROCplace(4,1,2)
  PRINT results%(1);",";results%(2);",";results%(3)
NEXT
PROCtakeBack:PROCtakeBack
PRINT results%(1);",";state%
`);
    assert.deepEqual(lines(r), ['Hint: Complete five.', '1,0,0', 'Hint: Complete five.', '2,0,0', '1,0']);
});
