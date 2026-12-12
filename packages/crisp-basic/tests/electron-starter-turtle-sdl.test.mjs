// SPDX-License-Identifier: BSD-3-Clause
// Real SDL input journeys for the drawing language's horizontally scrolling line.
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

const status = `
PRINT "TURTLE_STATE:";STR$(turtleLines%);",";STR$(INT(turtleX));",";STR$(INT(turtleY));",";STR$(turtleColour%);",";STR$(turtleHistoryCount%)
`;

test('starter turtle SDL: the real input accepts and edits a complete command beyond 37 columns', async t => {
    const command = 'FORWARD 10; LEFT 90; FORWARD 20; RIGHT 90; BACK 5; INK 3; FORWARD 15';
    assert.ok(command.length > 37 && command.length <= 120);
    const result = await runSDL(t, 'turtle', `PROCmain\n${status}`, {
        keys: `${command}X\x08\rQ\r`
    });
    assert.match(result.text, /TURTLE_STATE:4,660,596,3,1/);
    assert.match(result.text, /<.*FORWARD 15/, 'long command scrolls to the visible tail');
});

test('starter turtle SDL: a malformed later token refuses the entire long typed command', async t => {
    const command = 'FORWARD 10; LEFT 90; FORWARD 20; RIGHT 90; UNKNOWN';
    const result = await runSDL(t, 'turtle', `PROCmain\n${status}`, {
        keys: `${command}\rQ\r`
    });
    assert.match(result.text, /Unknown command\. H lists the words\./);
    assert.match(result.text, /TURTLE_STATE:0,640,576,2,0/);
});

test('starter turtle SDL: overflow refuses a valid prefix and Backspace recovers full input', async t => {
    // The first 120 characters alone are a valid command. The first journey
    // must not silently execute that prefix when the extra characters arrive.
    const prefix = 'F 10' + ' '.repeat(116);
    // Whitespace overflow must also be refused before command trimming.
    const overlong = prefix + '   ';
    const rejected = await runSDL(t, 'turtle', `PROCmain\n${status}`, {
        keys: `${overlong}\rQ\r`
    });
    assert.match(rejected.text, /120 characters max; Backspace to edit\./);
    assert.match(rejected.text, /Command too long \(120 characters\)\./);
    assert.match(rejected.text, /TURTLE_STATE:0,640,576,2,0/);
    const edited = await runSDL(t, 'turtle', `PROCmain\n${status}`, {
        keys: `${overlong}\x08\x08\x08\rQ\r`
    });
    assert.match(edited.text, /TURTLE_STATE:1,650,576,2,1/);
});
