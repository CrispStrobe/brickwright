// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {readArcadeProbeProject} from './project.mjs';

const {output, replay, host} = await createGameplayReplay('verify-nested-procedures.mjs');

const source = `let marker = sprites.create(img\`55\`, SpriteKind.Player)
marker.setPosition(20, 20)
function start(offset: number) {
    apply(offset, false)
    marker.x += 5
    apply(offset + 1, true)
    marker.y += 2
}
function apply(offset: number, wait: boolean) {
    let extra = offset * 2
    if (wait) {
        next(extra)
        return
    }
    marker.x += extra
}
function next(distance: number) {
    pause(80)
    marker.y += distance
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    start(3)
    marker.x += 7
})
`;
const nested = await replay('nested-pause-and-return', source, 13, {3: '+a', 5: '-a'},
    [0, 3, 4, 5, 8, 10, 12]);

const terrain = await readFile(new URL('./tile-frame-dialog-game.ts', import.meta.url), 'utf8');
const move = terrain.slice(0, terrain.indexOf('game.onUpdate(function () {'))
    .replace('game.splash("Open the gate")\n    tiles.setTileAt(location, empty)',
        'tiles.setTileAt(location, empty)\n    showGate()') + `
function showGate() { game.splash("Open the gate") }
function cross(distance: number) { travel(distance) }
function travel(distance: number) { hero.x += distance }
tiles.setTileAt(tiles.getTileLocation(2, 1), gate)
tiles.setTileAt(tiles.getTileLocation(3, 1), coin)
cross(3)
marker.x = 40 + points
`;
const contact = await replay('nested-startup-move-and-tile-dialog', move, 19, {9: '+a', 10: '-a'},
    [0, 3, 6, 8, 13, 15, 17]);

const endingSource = `info.setScore(0)
function first() {
    info.changeScoreBy(1)
    if (true) { second() }
    info.changeScoreBy(100)
}
function second() {
    info.changeScoreBy(2)
    third()
    info.changeScoreBy(200)
}
function third() {
    info.changeScoreBy(4)
    game.gameOver(true)
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    first()
    info.changeScoreBy(500)
})
`;
const endingBuild = await buildArcadeProbe(endingSource, join(output, 'nested-ending'), 'nested-ending.ts', null, host);
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy',
    BW_ARCADE_PROBE_PERSIST_SCORES: '', BW_ARCADE_RESTART_BEST: ''};
const frames = execFileSync(endingBuild.elfPath, ['--probe', endingBuild.work, '+a@20', '-a@20'], {env, encoding: 'utf8'})
    .trim().split('\n').map(line => JSON.parse(line));
assert.equal(frames.at(-1).score, 7);
assert.equal(frames.at(-1).gameOver, true);
const ending = {score: frames.at(-1).score, gameOver: true};

const archive = process.env.BW_ARCADE_PROCEDURE_ARCHIVE_PROJECT;
let original;
if (archive) {
    const authored = JSON.parse(await readFile(archive, 'utf8'));
    const project = await readArcadeProbeProject('pxt.json', key => {
        if (!Object.hasOwn(authored, key)) throw new Error('Missing archived file ' + key);
        return authored[key];
    });
    original = await replay('archive-difficulty-choice', project['main.ts'], 24,
        {3: '+right', 16: '-right'}, [0, 3, 5, 9, 13, 17, 22], project, authored);
}
await writeFile(join(output, 'receipt.json'), JSON.stringify({nested, contact, ending, original}, null, 2) + '\n');
