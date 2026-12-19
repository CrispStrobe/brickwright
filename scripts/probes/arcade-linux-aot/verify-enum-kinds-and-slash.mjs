// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay, host} = await createGameplayReplay('verify-enum-kinds-and-slash.mjs');
const kinds = await replay('numeric-enum-sprite-events', [
    'enum Kind { Attack, Other = 23, AttackAlias = 0 }',
    'let created = 0',
    'let destroyed = 0',
    'sprites.onCreated(Kind.Attack, item => { created += 1 })',
    'sprites.onDestroyed(Kind.AttackAlias, item => { destroyed += 1 })',
    'let player = sprites.create(img`77`, SpriteKind.Player)',
    'let attack = sprites.create(img`88`, Kind.Attack)',
    'let distractor = sprites.create(img`99`, Kind.Other)',
    'player.setPosition(20, 40)',
    'attack.setPosition(100, 40)',
    'distractor.setPosition(100, 45)',
    'sprites.onOverlap(SpriteKind.Player, Kind.AttackAlias, (hero, target) => { target.destroy() })',
    'sprites.onOverlap(SpriteKind.Player, Kind.Other, (hero, target) => { target.y += 1 })',
    'game.onUpdate(() => { scene.setBackgroundColor(2 + created + destroyed) })',
    'controller.A.onEvent(ControllerButtonEvent.Pressed, () => { player.setPosition(100, 40) })',
    'controller.B.onEvent(ControllerButtonEvent.Pressed, () => { distractor.setKind(Kind.AttackAlias) })'
].join('\n'), 16, {4: '+a', 5: '-a', 9: '+b', 10: '-b'});
const kindFrame = index => readFile(join(output, kinds.name, 'frame-' + index + '.rgb'));
assert.equal((await kindFrame(2)).subarray(0, 3).toString('hex'), 'ff93c4');
assert.equal((await kindFrame(12)).subarray(0, 3).toString('hex'), 'ff8135');

const background = 'scene.setBackgroundImage(img`\n' +
    Array.from({length: 120}, (_, y) => Array.from({length: 160}, (_, x) =>
        '235789abcd'[(Math.floor(y / 3) + Math.floor(x / 8)) % 10]).join('')).join('\n') + '\n`)\n';
const legacy = background + 'controller.A.onEvent(ControllerButtonEvent.Pressed, () => { game.over(false, effects.slash) })';
const configured = background + [
    'game.setGameOverEffect(true, effects.slash)',
    'controller.A.onEvent(ControllerButtonEvent.Pressed, () => { game.gameOver(true) })'
].join('\n');
const samples = [0, 3, 4, 6, 9, 10, 15, 20, 24, 28, 37, 46, 61, 81, 103, 107];
const legacySlash = await replay('legacy-slash', legacy, 108, {3: '+a', 4: '-a'}, samples);
const configuredSlash = await replay('configured-slash', configured, 108, {3: '+a', 4: '-a'}, samples);

const tileBase = await readFile(new URL('./tile-frame-dialog-game.ts', import.meta.url), 'utf8');
const tileSource = tileBase.slice(0, tileBase.indexOf('let marker =')) + [
    'enum LocalKind { Hero = 7, ContactAlias = 7 }',
    'hero.setKind(LocalKind.Hero)',
    'scene.onOverlapTile(LocalKind.ContactAlias, gate, (player, location) => {',
    '    game.over(false, effects.slash)',
    '})',
    'controller.B.onEvent(ControllerButtonEvent.Pressed, () => {',
    '    tiles.setTileAt(tiles.getTileLocation(2, 1), gate)',
    '})'
].join('\n');
const tileSlash = await replay('numeric-kind-tile-slash', tileSource, 108, {3: '+b', 4: '-b'});
const shiftedTileSource = 'game.splash("First")\ngame.splash("Second")\n' + tileSource;
const shiftedTileSlash = await replay('shifted-scene-tile-slash', shiftedTileSource, 132,
    {5: '+a', 8: '-a', 15: '+a', 18: '-a', 25: '+b', 26: '-b'},
    [0, 9, ...Array.from({length: 110}, (_, index) => 22 + index)]);
const otherTileEndings = [];
for (const effect of ['melt', 'splatter', 'dissolve']) {
    otherTileEndings.push(await replay('tile-' + effect, tileSource.replace('effects.slash', 'effects.' + effect),
        108, {3: '+b', 4: '-b'}));
}

const build = await buildArcadeProbe(legacy, join(output, 'slash-restart'), 'slash-restart.ts', null, host);
const second = join(build.work, 'second-run');
await mkdir(second);
const commands = ['+a@20', '-a@20', 'wait=1000', '+b@20', 'restart:' + second, '+a@20', '-a@20'];
const frames = execFileSync(build.elfPath, ['--probe', build.work, ...commands], {
    env: {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'}, encoding: 'utf8', timeout: 5000
}).trim().split('\n').map(line => JSON.parse(line));
assert.equal(frames[4].restartRequested, true);
assert.equal(frames[5].ms, 0);
assert.equal(frames[5].gameOver, undefined);
assert.equal(frames[6].gameOver, true);
assert.deepEqual(await readFile(join(build.work, 'frame-2.rgb')), await readFile(join(second, 'frame-2.rgb')));
const tilePixels = join(output, tileSlash.name);
const tileStart = await readFile(join(tilePixels, 'frame-0.rgb'));
const tileEnd = await readFile(join(tilePixels, 'frame-20.rgb'));
assert.notDeepEqual(tileEnd, tileStart);
await writeFile(join(output, 'receipt.json'), JSON.stringify({kinds, legacySlash, configuredSlash, tileSlash, shiftedTileSlash, otherTileEndings, restart: frames}, null, 2) + '\n');
