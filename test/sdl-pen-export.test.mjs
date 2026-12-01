// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import SB3Creator from '../overlay/scratch-gui/src/lib/sb3-creator.js';
import {emitSdlPenDrawing} from '../overlay/scratch-gui/src/lib/sb3-creator-game-sdl.js';

const project = source => {
    const creator = new SB3Creator();
    creator.parse('SPRITE Artist:\n  WHEN flag clicked:\n' + source);
    return creator.project;
};

test('pseudocode SDL export projects pen movement, loops and time from the game model', () => {
    const basic = emitSdlPenDrawing(project(
        '    clear\n    go to x: -50 y: -40\n    pen down\n    REPEAT 4:\n      move 100 steps\n      turn right 90 degrees\n    wait 0.1 seconds\n    pen up'));
    assert.match(basic, /CLG/);
    assert.match(basic, /nx=-50:ny=-40/);
    assert.match(basic, /FOR bwloop1%=1 TO 4/);
    assert.match(basic, /SIN\(RAD\(hd\)\)\*\(100\)/);
    assert.match(basic, /hd=hd\+\(90\)/);
    assert.match(basic, /WAIT 10/);
});

test('pseudocode SDL export refuses other stage effects with a diagnostic', () => {
    assert.throws(() => emitSdlPenDrawing(project('    say "Hello"')), /looks_say/);
});
