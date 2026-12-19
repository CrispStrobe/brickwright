// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-local-values-and-sprite-event-scope.mjs');
const fractional = await replay('local-scientific-notation', `
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(12, 30)
function projection(scale: number) {
    const factor: number = -(390625e-8)
    const result = 80 + factor * scale
    return Math.floor(result)
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.x = projection(5010)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.x = projection(-5010)
})
`, 12, {2: '+a', 3: '-a', 8: '+b', 9: '-b'});

const overlap = await replay('overlap-scope-shadows-global-sprite', `
let enemy = sprites.create(img\`22\`, SpriteKind.Player)
enemy.setPosition(20, 45)
let target = sprites.create(img\`77\`, SpriteKind.Enemy)
target.setPosition(50, 45)
function moveOuter() {
    pause(40)
    enemy.y = 63
}
sprites.onOverlap(SpriteKind.Player, SpriteKind.Enemy, (player, enemy) => {
    enemy.x = 75
    player.x = 40
    moveOuter()
    enemy.y = 80
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    enemy.x = 50
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    enemy.x = 30
})
`, 16, {2: '+a', 3: '-a', 10: '+b', 11: '-b'});

const tileSource = await readFile(new URL('./tile-registrations-game.ts', import.meta.url), 'utf8');
const tile = await replay('tile-contact-shadows-global-sprite', tileSource.replace(/\brunner\b/g, 'first'), 12,
    {2: '+a', 3: '-a', 5: '+b', 6: '-b', 8: '+a', 9: '-a'});
const wallSource = await readFile(new URL('./wall-registrations-game.ts', import.meta.url), 'utf8');
const wall = await replay('wall-contact-shadows-global-sprite', wallSource.replace(/\btarget\b/g, 'horizontal'), 7, {});

const lifecycle = await replay('lifecycle-parameter-shadows-global-sprite', `
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(15, 22)
sprites.onCreated(SpriteKind.Food, marker => {
    marker.setPosition(38, 40)
})
sprites.onDestroyed(SpriteKind.Food, marker => {
    if (marker.x === 38) scene.setBackgroundColor(8)
})
let meal = sprites.create(img\`22\`, SpriteKind.Food)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    meal.destroy()
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    marker.x = 60
})
`, 11, {3: '+a', 4: '-a', 7: '+b', 8: '-b'});

const statusSource = `
scene.setBackgroundColor(8)
const other = statusbars.create(16, 5, StatusBarKind.Energy)
const fuel = statusbars.create(16, 5, StatusBarKind.Health)
other.setPosition(40, 35)
fuel.setPosition(87, 45)
statusbars.onZero(StatusBarKind.Health, (other: StatusBarSprite) => {
    other.setColor(9, 14)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    fuel.value = 0
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    other.value = 40
})
`;
const dependencies = {device: '*', 'pxt-status-bar': 'github:jwunderl/pxt-status-bar#v0.4.2'};
const files = {'main.ts': statusSource, 'pxt.json': JSON.stringify({name: 'linux-shadowed-status', files: ['main.ts'], dependencies})};
const status = await replay('status-parameter-shadows-global-bar', statusSource, 11, {3: '+a', 4: '-a', 7: '+b', 8: '-b'}, null, files);
await writeFile(join(output, 'receipt.json'), JSON.stringify({fractional, overlap, tile, wall, lifecycle, status}, null, 2) + '\n');
