// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {host, output, replay} = await createGameplayReplay('verify-interval-captures.mjs');
const shared = await replay('periodic-activation-state', [
    'let left = sprites.create(img`77`, SpriteKind.Player)',
    'let right = sprites.create(img`88`, SpriteKind.Player)',
    'left.setPosition(20, 35)',
    'right.setPosition(20, 75)',
    'function install(actor: Sprite, delay: number, step: number) {',
    '    let amount = step',
    '    game.onUpdateInterval(delay, () => {',
    '        amount += 1',
    '        actor.x += amount',
    '    })',
    '    amount += 2',
    '    game.onUpdateInterval(delay, () => { actor.y += amount })',
    '    amount += 1',
    '}',
    'install(left, 60, 1)',
    'install(right, 100, 4)'
].join('\n'), 16);

const retained = await replay('periodic-destroyed-sprite', [
    'let marker = sprites.create(img`77`, SpriteKind.Player)',
    'let ghost = sprites.create(img`88`, SpriteKind.Food)',
    'marker.setPosition(20, 40)',
    'ghost.setPosition(34, 65)',
    'function install(actor: Sprite) {',
    '    game.onUpdateInterval(60, () => {',
    '        actor.x += 3',
    '        marker.x = actor.x',
    '    })',
    '}',
    'install(ghost)',
    'controller.A.onEvent(ControllerButtonEvent.Pressed, () => {',
    '    ghost.destroy()',
    '    let other = sprites.create(img`99`, SpriteKind.Enemy)',
    '    other.setPosition(140, 80)',
    '})'
].join('\n'), 18, {5: '+a', 6: '-a'});

const suspended = await replay('periodic-captured-continuation', [
    'let marker = sprites.create(img`77`, SpriteKind.Player)',
    'marker.setPosition(20, 40)',
    'let armed = false',
    'function install(actor: Sprite, stride: number) {',
    '    let count = stride',
    '    game.onUpdateInterval(200, () => {',
    '        if (!armed) return',
    '        armed = false',
    '        music.playTone(300, 90)',
    '        actor.x += count',
    '        count += 2',
    '    })',
    '    game.onUpdateInterval(200, () => { actor.y = 40 + count })',
    '    count += 2',
    '}',
    'install(marker, 4)',
    'controller.A.onEvent(ControllerButtonEvent.Pressed, () => { armed = true })'
].join('\n'), 25, {4: '+a', 5: '-a'}, [0, 3, 5, 6, 8, 18, 19, 21, 24]);

const restartSource = [
    'let marker = sprites.create(img`77`, SpriteKind.Player)',
    'marker.setPosition(20, 40)',
    'function install(actor: Sprite) {',
    '    let count = 0',
    '    game.onUpdateInterval(60, () => { count += 1; actor.x += count })',
    '}',
    'install(marker)',
    'controller.A.onEvent(ControllerButtonEvent.Pressed, () => { game.gameOver(true) })'
].join('\n');
const build = await buildArcadeProbe(restartSource, join(output, 'periodic-restart'), 'periodic-restart.ts', null, host);
const second = join(build.work, 'second-run');
await mkdir(second);
const replayBefore = ['wait=20', 'wait=40', 'wait=60'];
const commands = [...replayBefore, '+a@20', '-a@20', 'wait=1000', '+b@20', 'restart:' + second, ...replayBefore];
const frames = execFileSync(build.elfPath, ['--probe', build.work, ...commands], {
    env: {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'}, encoding: 'utf8', timeout: 5000
}).trim().split('\n').map(line => JSON.parse(line));
assert.equal(frames[7].restartRequested, true);
const positions = frames => frames.map(({ms, sprites}) => [ms, ...sprites.map(({x, y}) => [x, y])]);
const restart = positions(frames.slice(8));
assert.deepEqual(restart, positions(frames.slice(0, 4)));
assert.ok(restart.at(-1)[1][0] > restart[0][1][0]);
console.log('Periodic closure state resets across an in-app restart.');

await writeFile(join(output, 'receipt.json'), JSON.stringify({shared, retained, suspended, restart}, null, 2) + '\n');
