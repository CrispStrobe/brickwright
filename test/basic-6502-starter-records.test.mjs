// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {run, compiled} from './helpers/electron-starter.mjs';
import {validStarterState} from '../overlay/scratch-gui/src/lib/basic-electron-starter-state.js';

test('GOMOKU retains tactics and options without double-counting a repeated solution', () => {
    const first = run('gomoku-en-expanded', 'CLTDW Q');
    const second = run('gomoku-de-expanded', 'TDW Q', first);
    assert.equal(second.stop.variables['completed%'], 1);
    assert.equal(second.stop.variables['skill%'], 1);
    assert.equal(second.stop.variables['palette%'], 1);
    assert.equal(second.state.gomoku['solved%'][1], -1);
    assert.deepEqual(second.state.gomoku, first.state.gomoku);
    assert.equal(validStarterState({...first.state, gomoku: {...first.state.gomoku, 'completed%': 2}}), false);
});

test('RIVERGAME keeps solved presets and rechecks the custom design before a new attempt', () => {
    const first = run('rivergame-en-expanded', 'C0FCG0CD2 Q');
    assert.deepEqual(first.state.rivergame['learn%'], [1, 1, 7, 0, 0, 0, 0, 1]);
    const second = run('rivergame-de-expanded', 'Q', first);
    assert.equal(second.stop.variables['riverPuzzle%'], 6);
    assert.equal(second.stop.variables['riverRules%'], 1);
    assert.equal(second.stop.variables['riverPar%'], 5);
    assert.equal(second.stop.variables['riverMoves%'], 0);
    assert.deepEqual(second.state.rivergame, first.state.rivergame);
});

test('SOLVER rebuilds the large editor, preserves a wall and rejects invalid borders or robot rules', () => {
    const first = run('solver-en-expanded', '8CD Q');
    const second = run('solver-de-expanded', 'Q', first);
    assert.equal(second.stop.variables['mazeWidth%'], 30);
    assert.equal(second.stop.variables['mazeHeight%'], 20);
    assert.equal(second.state.solver['maze%'][2 * 22 + 1], 1);
    assert.deepEqual(second.state.solver, first.state.solver);
    const broken = structuredClone(second.state);
    broken.solver['maze%'][31 * 22 + 1] = 0;
    assert.equal(validStarterState(broken), false);
    assert.equal(validStarterState({...first.state, solver: {...first.state.solver, 'robotRule$': 'RRRR'}}), false);
    const reset = run('solver-de-expanded', 'RQ', second);
    assert.equal(reset.stop.variables['mazeWidth%'], 15);
    assert.equal(reset.state.solver['maze%'][2 * 22 + 1], 0);
});

test('BUGZAP keeps interrupted attempts and separate high scores, MARSLANDER starts a fresh flight', () => {
    const game = run('bugzap-en-expanded', '3C RQ');
    assert.equal(game.state.bugzap['tryResult%'][0], 2);
    const records = game.state.bugzap;
    records['stormBest%'][2] = 80;
    records['record%'][3] = 50;
    records['recordHits%'][3] = 1;
    const flight = run('marslander-en-expanded', 'EQ', game);
    flight.state.marslander['best%'] = 1234;
    const next = run('bugzap-de-expanded', 'LQ', flight);
    assert.equal(next.stop.variables['difficulty%'], 3);
    assert.equal(next.stop.variables['historyCount%'], 1);
    assert.equal(next.state.bugzap['stormBest%'][2], 80);
    assert.equal(next.state.bugzap['record%'][3], 50);
    assert.equal(next.state.bugzap['recordHits%'][3], 1);
    const again = run('marslander-de-expanded', 'Q', next);
    assert.equal(again.stop.variables['best%'], 1234);
    assert.equal(again.stop.variables['score%'], 0);
    assert.equal(again.stop.variables['historyRun%'], flight.state.marslander['historyRun%'] + 1);
});

test('MESSAGE cue exercises, ISLAND wave tasks and PLANETS orbits survive switching activities', () => {
    const tape = run('message-en-expanded', 'l PSNQ');
    const waves = run('island-en-expanded', 'W\x8a\x8a\nQ', tape);
    const orbits = run('planets-en-expanded', 'V4EPQ', waves);
    const again = run('message-de-expanded', 'l FPQ', orbits);
    assert.equal(again.state.message['deckDone%'], 3);
    const sea = run('island-de-expanded', 'WQ', again);
    assert.equal(sea.stop.variables['waveHeight%'], 24);
    assert.equal(sea.stop.variables['waveTask%'], 1);
    const sky = run('planets-de-expanded', 'EQ', sea);
    assert.equal(sky.state.planets['planetE%'][4], 2);
});

test('GREETER and BIORHYTHMS carry learning counts and preferences without the visitor book or dates', () => {
    const visit = run('greeter-en-expanded', 'Ada\nQ');
    const graph = run('biorhythms-en-expanded', '28/02/2024\n01/03/2024\n2ZQ', visit);
    const second = run('greeter-de-expanded', 'Ada\nQ', graph);
    assert.deepEqual(second.state.greeter['learn%'].slice(0, 2), [2, 0]);
    assert.doesNotMatch(JSON.stringify(second.state), /Ada/);
    assert.deepEqual(second.state.biorhythms, {'dateFocus%': 2, 'dateSpan%': 7});
    const sample = run('biorhythms-de-expanded', '\nQ', second);
    assert.deepEqual(sample.state.biorhythms, graph.state.biorhythms);
});

test('BYE editor remembers Latin-1 data and undo while keeping the separate visit counter', () => {
    const words = run('bye-en-expanded', 'LEGrüße:END\n3Q', {visits: 7});
    const undo = run('bye-de-expanded', 'LUQ', {state: words.state, visits: 7});
    assert.equal(undo.stop.variables['byeWords$'], 'Grüße:END');
    assert.equal(undo.stop.variables['byeInk%'], 1);
    assert.equal(undo.stop.variables['byeOldInk%'], 3);
});

test('WASI and Brickwright change a saved maze and restore it in the source worker', {
    skip: !process.env.WASI_SDK_PATH && !process.env.WASI_CC && !process.env.EMCC, timeout: 120000
}, async () => {
    const first = await compiled('solver-en-expanded', '8CD Q', 'wasm32-wasi');
    const second = await compiled('solver-de-expanded', 'D Q', 'wasm32-brickwright', first);
    const again = run('solver-en-expanded', 'Q', second);
    assert.equal(again.state.solver['maze%'][2 * 22 + 1], 1);
    assert.equal(again.state.solver['maze%'][3 * 22 + 1], 1);
    assert.equal(again.stop.variables['mazeWidth%'], 30);
});
