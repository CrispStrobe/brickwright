// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {ARCADE_TILEMAPS_SPEC} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-tile-transitions.mjs');

const tiles = [
    'const clear = img\`....\n....\n....\n....\`',
    'const entry = img\`5555\n5555\n5555\n5555\`',
    'const exitTile = img\`9999\n9999\n9999\n9999\`',
    'const other = img\`7777\n7777\n7777\n7777\`'
].join('\n');
const map = (cells) => {
    const data = Buffer.from([8, 0, 3, 0, ...cells.flat()]).toString('hex');
    return `tiles.createTilemap(hex\`${data}\`, img\`........\n........\n........\`, [clear, entry, exitTile, other], TileScale.Four)`;
};
const empty = Array(8).fill(0);
const inputs = {3: '+a', 5: '-a'};
const portals = (destination, wait) => `${tiles}
const course = ${map([empty, [0, 0, 1, ...Array.from({length: 5}, (_, i) => i + 3 === destination ? 2 : 0)], empty])}
tiles.setCurrentTilemap(course)
let runner = sprites.create(img\`22\`, SpriteKind.Player)
runner.setPosition(6, 6)
let arrived = false
scene.onOverlapTile(SpriteKind.Player, entry, (actor, location) => {
    tiles.setTileAt(location, clear)
    tiles.placeOnRandomTile(actor, exitTile)
    if (arrived) scene.setBackgroundColor(8)
    else scene.setBackgroundColor(3)
})
scene.onOverlapTile(SpriteKind.Player, exitTile, (actor, location) => {
    tiles.setTileAt(location, clear)
    ${wait ? 'pause(80)' : ''}
    arrived = true
    scene.setBackgroundColor(7)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    runner.setPosition(10, 6)
    if (arrived) runner.y += 1
})
`;
const near = await replay('adjacent-portal', portals(3, false), 11, inputs);
const far = await replay('distant-portal', portals(6, false), 11, inputs);
const suspended = await replay('adjacent-portal-pauses-before-parent-resumes', portals(3, true), 14, inputs,
    [0, 3, 4, 5, 8, 9, 12, 13]);

const rooms = (wait) => `${tiles}
const oldRoom = tiles.createMap(${map([empty, [1, 0, 0, 0, 0, 0, 0, 0], empty])})
const nextRoom = tiles.createMap(${map([empty, [0, 2, 0, 0, 0, 0, 0, 0], empty])})
const rooms: tiles.WorldMap[] = [oldRoom, nextRoom]
let currentRoom = 0
tiles.loadMap(rooms[currentRoom])
let first = sprites.create(img\`222222\`, SpriteKind.Player)
first.setPosition(6, 2)
let marker = sprites.create(img\`4\`, SpriteKind.Food)
marker.setPosition(16, 10)
let changing = false
let changed = false
scene.onOverlapTile(SpriteKind.Player, entry, (actor, location) => {
    if (!changing) {
        changing = true
        ${wait ? 'pause(80)' : ''}
        currentRoom += 1
        tiles.loadMap(rooms[currentRoom])
        changed = true
        scene.setBackgroundColor(3)
    }
})
scene.onOverlapTile(SpriteKind.Player, entry, (actor, location) => {
    if (changed) marker.x += 3
})
scene.onOverlapTile(SpriteKind.Player, exitTile, (actor, location) => {
    tiles.setTileAt(location, clear)
    marker.x += 5
    scene.setBackgroundColor(8)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    first.setPosition(6, 6)
    if (changed) marker.y += 7
})
`;
const switchRoom = (name, wait) => {
    const source = rooms(wait);
    const files = {'main.ts': source, 'pxt.json': JSON.stringify({name, files: ['main.ts'],
        dependencies: {device: '*', tilemaps: ARCADE_TILEMAPS_SPEC}})};
    return replay(name, source, 14, inputs, [0, 3, 4, 5, 8, 9, 12, 13], files);
};
const mapSwitch = await switchRoom('map-switch-in-overlap', false);
const suspendedSwitch = await switchRoom('map-switch-after-paused-overlap', true);
await writeFile(join(output, 'receipt.json'), JSON.stringify({near, far, suspended, mapSwitch, suspendedSwitch}, null, 2) + '\n');

const spriteLifetime = (destroy, wait, recreateInProcedure = false, highSlots = false) => `${tiles}
const course = ${map([empty, [1, 2, 0, 0, 0, 0, 0, 0], empty])}
tiles.setCurrentTilemap(course)
${highSlots ? `for (let i = 0; i < 56; i++) {
    const filler = sprites.create(img\`3\`, SpriteKind.Projectile)
    filler.setFlag(SpriteFlag.RelativeToCamera, true)
    filler.setPosition(110, 108)
}` : ''}
let runner = sprites.create(img\`222222\`, SpriteKind.Player)
runner.setPosition(6, 2)
let marker = sprites.create(img\`4\`, SpriteKind.Food)
marker.setPosition(28, 12)
sprites.onDestroyed(SpriteKind.Player, old => {
    marker.y = old.x + 10
})
function reenter() {
    const location = tiles.getTileLocation(0, 0)
    runner.destroy()
    runner = sprites.create(img\`777\`, SpriteKind.Food)
    runner.setPosition(40 + location.column, 26)
}
scene.onOverlapTile(SpriteKind.Player, entry, (actor, location) => {
    tiles.setTileAt(location, clear)
    ${recreateInProcedure ? 'reenter()' : `\n    ${destroy}
    runner = sprites.create(img\`777\`, SpriteKind.Food)
    runner.setPosition(40, 26)`}
    ${wait ? 'pause(100)' : ''}
    marker.x = actor.x + 10
})
scene.onOverlapTile(SpriteKind.Player, entry, (actor, location) => {
    marker.x += actor.x
})
scene.onOverlapTile(SpriteKind.Player, exitTile, (actor, location) => {
    marker.x += actor.x
    scene.setBackgroundColor(8)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    runner.setPosition(6, 6)
    if (marker.x === 28) runner.x += 8
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    const intruder = sprites.create(img\`3\`, SpriteKind.Food)
    intruder.setPosition(72, 39)
})
`;

const replacement = await replay('destroy-and-replace-during-tile-overlap',
    spriteLifetime('', false, true), 12, inputs);
const waitingReplacement = await replay('destroy-and-replace-during-paused-tile-overlap',
    spriteLifetime('sprites.destroy(actor)', true, false, true), 16,
    {...inputs, 6: '+b', 8: '-b'}, [0, 3, 4, 5, 6, 10, 11, 13, 15]);
// Disable emission so the replay isolates the destroyed sprite's timed lifetime.
const decoratedReplacement = await replay('timed-destroy-and-replace-during-tile-overlap',
    spriteLifetime('actor.destroy(effects.fire, 100)\n    particles.disableAll()', false), 17, inputs, [0, 3, 4, 5, 10, 12, 14, 16]);
await writeFile(join(output, 'sprite-lifetime-receipt.json'),
    JSON.stringify({replacement, waitingReplacement, decoratedReplacement}, null, 2) + '\n');
