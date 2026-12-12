// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/);

test('greeter recognises a returning name, preserving its original spelling, style and exact phrase', async t => {
    const result = await runBasic(t, 'greeter', `
PROCgreeterInit
ok%=FNgreeterVisit("  Ada Lovelace ")
PROCgreeterLearn("  Count, then sing!  "):style%(greeterSlot%)=3
ok%=FNgreeterVisit("Adele")
PRINT STR$(greeterCount%);",";STR$(visits%(greeterSlot%));",";STR$(style%(greeterSlot%));":";phrase$(greeterSlot%)
PROCgreeterLearn("Something different.")
ok%=FNgreeterVisit("aDA LOVELACE")
PRINT STR$(greeterCount%);",";STR$(visits%(greeterSlot%));",";STR$(style%(greeterSlot%))
PRINT visitor$(greeterSlot%);"|";phrase$(greeterSlot%)
PRINT phrase$(1)
`);
    assert.deepEqual(lines(result), ['2,1,1:', '2,2,3', 'Ada Lovelace|Count, then sing!', 'Something different.']);
});

test('greeter validates both inputs and distinguishes cancellation, replacement and clearing', async t => {
    const result = await runBasic(t, 'greeter', `
PROCgreeterInit
PRINT STR$(FNgreeterVisit(" "));",";STR$(FNgreeterVisit(STRING$(25,"x")));",";STR$(greeterCount%)
PRINT STR$(FNgreeterVisit(STRING$(24,"x")));",";STR$(greeterCount%)
PROCgreeterLearn(STRING$(34,"y"))
PROCgreeterLearn(STRING$(35,"z"))
PROCgreeterLearn("  ")
PRINT STR$(LEN(phrase$(0)));",";LEFT$(phrase$(0),1)
PROCgreeterLearn("Hello there!")
PRINT phrase$(0)
PROCgreeterLearn("-")
PRINT STR$(LEN(phrase$(0)));",";STR$(greeterCount%)
`);
    assert.deepEqual(lines(result), ['0,0,0', '-1,1', '34,y', 'Hello there!', '0,1']);
});

test('a full greeter book still recognises visitors and reuses only an explicitly forgotten page', async t => {
    const result = await runBasic(t, 'greeter', `
PROCgreeterInit
FOR index%=0 TO 7
  ok%=FNgreeterVisit(STR$(index%))
  PROCgreeterLearn("Hello "+STR$(index%))
NEXT
PRINT STR$(FNgreeterVisit("ninth"));",";STR$(greeterCount%);",";STR$(greeterSlot%)
ok%=FNgreeterVisit("2")
style%(greeterSlot%)=2
PROCgreeterForget:PROCgreeterForget
ok%=FNgreeterVisit("7")
PRINT STR$(greeterSlot%);",";phrase$(greeterSlot%);",";STR$(visits%(greeterSlot%))
ok%=FNgreeterVisit("ninth")
PRINT STR$(greeterSlot%);",";STR$(greeterCount%);",";STR$(visits%(2));",";STR$(style%(2));":";phrase$(2)
PROCgreeterInit
PRINT STR$(greeterCount%);",";STR$(greeterSlot%);",";STR$(visits%(7));":";visitor$(7);phrase$(7)
`);
    assert.deepEqual(lines(result), ['0,8,7', '7,Hello 7,2', '2,8,1,1:', '0,-1,0:']);
});
