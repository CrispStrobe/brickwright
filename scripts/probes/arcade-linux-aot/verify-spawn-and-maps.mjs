// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {recordOriginal} from '../../lib/arcade-differential/pxt-side.mjs';
import {buildArcadeProbe, compileArcadeProbeHost, hostDirectory} from './build.mjs';

const [destination] = process.argv.slice(2);
if (!destination || process.argv.length !== 3) throw new Error('Usage: node verify-spawn-and-maps.mjs output-directory');
const output = resolve(destination);
await mkdir(output);
const host = compileArcadeProbeHost(join(output, 'host.o'));
const env = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const rgb = frame => Buffer.concat(Array.from(frame.pix,
    pixel => Buffer.from(frame.palette[parseInt(pixel, 16)], 'hex')));

async function replay (name, source, steps, projectFiles = null) {
    const build = await buildArcadeProbe(source, join(output, name), name + '.ts', projectFiles, host);
    const trace = execFileSync(build.elfPath, ['--probe', build.work, ...steps], {env, encoding: 'utf8', timeout: 5000})
        .trim().split('\n').map(line => JSON.parse(line));
    const edges = new Map(steps.flatMap((step, index) => {
        const match = /^([+-])(a|b|left|right)@20$/.exec(step);
        if (!match) return [];
        const button = match[2].length === 1 ? match[2].toUpperCase() : match[2];
        return [[index * 2 + 1, {button, down: match[1] === '+'}]];
    }));
    let pxt;
    await recordOriginal(source, [{name, edgesAt: index => edges.has(index) ? [edges.get(index)] : []}],
        {fps: 100, seconds: (steps.length * 2 + 4) / 100, files: projectFiles}, (_name, result) => { pxt = result; });
    assert.equal(pxt.status, 'ok', JSON.stringify(pxt).slice(0, 1000));
    const frames = [];
    for (const [index, frame] of trace.entries()) {
        const sample = pxt.samples[index * 2];
        const expected = rgb(pxt.frames[sample.frame]);
        const actual = await readFile(join(build.work, 'frame-' + index + '.rgb'));
        const originalPoses = sample.sprites.map(({x, y}) => [x, y]);
        assert.deepEqual(frame.sprites.map(({x, y}) => [x, y]), originalPoses,
            `${name} positions for native frame ${index}, PXT ${sample.t} ms`);
        assert.equal(sha256(actual), sha256(expected), `${name} RGB for native frame ${index}, PXT ${sample.t} ms`);
        frames.push({frame: index, pxtMs: sample.t, sha256: sha256(actual), state: frame});
    }
    return {name, sourceSha256: sha256(source), frames};
}

const spawned = await readFile(join(hostDirectory, 'spawned-sprites-game.ts'), 'utf8');
const spriteFrames = await replay('spawned-sprites', spawned,
    ['wait=20', '+a@20', '-a@20', '+a@20', '-a@20', '+b@20', '-b@20',
        '+a@20', '-a@20', '+left@20', '-left@20', '+right@20', '-right@20', 'wait=20', 'wait=20', 'wait=20']);
assert.ok(spriteFrames.frames.some(({state}) => state.sprites.some(({slot}) => slot >= 8)));
const drewBoth = spriteFrames.frames[4].state.sprites;
assert.ok(drewBoth.some(({x, y}) => x === 30 && y === 30) && drewBoth.some(({x, y}) => x !== 30 && y === 30));

const fixture = join(hostDirectory, 'project-tilemaps');
const gallery = JSON.parse(await readFile(join(fixture, 'tilemap.g.jres'), 'utf8'));
const projectConfig = await readFile(join(fixture, 'pxt.json'), 'utf8');
const wideWidth = 128, wideHeight = 8;
const projectCells = Buffer.alloc(wideWidth * wideHeight);
for (let column = 0; column < wideWidth; column++) projectCells[6 * wideWidth + column] = column % 2 + 1;
projectCells[4 * wideWidth + 123] = 1;
projectCells[4 * wideWidth + 126] = 255;
gallery.levelA.tileset.push(...Array(253).fill('myTiles.opened'));
const projectHeader = Buffer.alloc(5);
projectHeader[0] = 16;
projectHeader.writeUInt16LE(wideWidth, 1);
projectHeader.writeUInt16LE(wideHeight, 3);
const projectWalls = Buffer.alloc(projectCells.length / 2);
projectWalls[(4 * wideWidth + 123) >> 1] = 0x20;
gallery.levelA.data = Buffer.from(Buffer.concat([projectHeader, projectCells, projectWalls]).toString('hex')).toString('base64');
const wide = `
scene.setBackgroundColor(9)
tiles.setCurrentTilemap(tilemap\`Workshop\`)
const runner = sprites.create(img\`9 9 9\`, SpriteKind.Player)
tiles.placeOnTile(runner, tiles.getTileLocation(120, 4))
scene.cameraFollowSprite(runner)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    if (tiles.tileAtLocationIsWall(tiles.getTileLocation(123, 4))) {
        tiles.setWallAt(tiles.getTileLocation(123, 4), false)
        tiles.setTileAt(tiles.getTileLocation(123, 4), assets.tile\`Open gate\`)
    }
    tiles.placeOnTile(runner, tiles.getTileLocation(123, 4))
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    tiles.setCurrentTilemap(tilemap\`Workshop\`)
    tiles.placeOnTile(runner, tiles.getTileLocation(126, 4))
})
`;
const mapSteps = ['wait=20', '+a@20', '-a@20', '+b@20', '-b@20', 'wait=20'];
const wideFrames = await replay('wide-project-map', wide, mapSteps, {
    'pxt.json': projectConfig, 'main.ts': wide, 'tilemap.g.jres': JSON.stringify(gallery)
});
assert.ok(wideFrames.frames[0].state.cameraX > 64 * 16);
assert.ok(wideFrames.frames[2].state.sprites[0].x > wideFrames.frames[0].state.sprites[0].x);

const tallWidth = 16, tallHeight = 128;
const tallHeader = Buffer.alloc(4);
tallHeader.writeUInt16LE(tallWidth, 0);
tallHeader.writeUInt16LE(tallHeight, 2);
const tallCells = Buffer.alloc(tallWidth * tallHeight);
for (let row = 0; row < tallHeight; row++) tallCells[row * tallWidth + 3] = 1;
tallCells[121 * tallWidth + 7] = 1;
const tallWalls = Array.from({length: tallHeight}, (_, row) => row === 121 ? '.......2........' : '.'.repeat(tallWidth));
const tall = `
scene.setBackgroundColor(15)
tiles.setCurrentTilemap(tiles.createTilemap(
    hex\`${Buffer.concat([tallHeader, tallCells]).toString('hex')}\`,
    img\`${tallWalls.join('\n')}\`, [img\`.\`, img\`7\`], TileScale.Sixteen))
const cursor = sprites.create(img\`8 8\`, SpriteKind.Player)
tiles.placeOnTile(cursor, tiles.getTileLocation(7, 119))
scene.cameraFollowSprite(cursor)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    tiles.setWallAt(tiles.getTileLocation(7, 121), false)
    tiles.placeOnTile(cursor, tiles.getTileLocation(7, 121))
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    tiles.placeOnTile(cursor, tiles.getTileLocation(7, 126))
})
`;
const tallFrames = await replay('tall-inline-map', tall, mapSteps);
assert.ok(tallFrames.frames[0].state.cameraY > 64 * 16);
assert.ok(tallFrames.frames[4].state.sprites[0].y > tallFrames.frames[0].state.sprites[0].y);

const borrowed = `
scene.setBackgroundColor(15)
let first: Sprite = null
let successor: Sprite = null
let reused: Sprite = null
const hero = sprites.create(img\`9 9 9\`, SpriteKind.Player)
hero.setPosition(70, 50)
for (let row = 0; row < 7; row++) {
    for (let column = 0; column < 8; column++) {
        const filler = sprites.create(img\`4\`, SpriteKind.Food)
        filler.setPosition(4 + 8 * column, 4 + 8 * row)
    }
}
sprites.onOverlap(SpriteKind.Player, SpriteKind.Food, (player, food) => {
    food.destroy()
    successor = sprites.create(img\`7 7 7\`, SpriteKind.Food)
    successor.setPosition(130, 45)
    food.setPosition(10, 10)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    first = sprites.create(img\`2 2 2\`, SpriteKind.Food)
    first.setPosition(70, 50)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    reused = sprites.create(img\`3\`, SpriteKind.Enemy)
    reused.setPosition(130, 80)
})
`;
const borrowedBuild = await buildArcadeProbe(borrowed, join(output, 'borrowed-overlap'), 'borrowed-overlap.ts', null, host);
const borrowedCommands = ['wait=20', '+a@20', '-a@20', 'wait=20', 'wait=20',
    '+b@20', '-b@20', 'wait=20', 'wait=20'];
const borrowedTrace = execFileSync(borrowedBuild.elfPath, ['--probe', borrowedBuild.work, ...borrowedCommands],
    {env, encoding: 'utf8', timeout: 5000}).trim().split('\n').map(line => JSON.parse(line));
const highSlots = borrowedTrace.at(-1).sprites.filter(({slot}) => slot >= 64);
assert.deepEqual(highSlots.map(({slot, x, y}) => [slot, x, y]), [[65, 130, 45], [64, 130, 80]],
    'Keep slot 64 borrowed through the overlap callback and reclaim it after it returns');
let borrowedPxt;
const borrowedEdges = {3: [{button: 'A', down: true}], 5: [{button: 'A', down: false}],
    11: [{button: 'B', down: true}], 13: [{button: 'B', down: false}]};
await recordOriginal(borrowed, [{name: 'borrowed', edgesAt: index => borrowedEdges[index] || []}],
    {fps: 100, seconds: 0.22}, (_name, result) => { borrowedPxt = result; });
assert.equal(borrowedPxt.status, 'ok', JSON.stringify(borrowedPxt).slice(0, 1000));
const settled = borrowedPxt.samples[borrowedCommands.length * 2];
const borrowedRgb = rgb(borrowedPxt.frames[settled.frame]);
assert.deepEqual(borrowedTrace.at(-1).sprites.map(({x, y}) => [x, y]), settled.sprites.map(({x, y}) => [x, y]));
assert.deepEqual(await readFile(join(borrowedBuild.work, 'frame-' + borrowedCommands.length + '.rgb')), borrowedRgb);

const headers = await readFile(join(hostDirectory, 'host.h'), 'utf8');
const namedCapacity = Number(/ARCADE_NAMED_SPRITES = (\d+)/.exec(headers)[1]);
const spawnCapacity = Number(/ARCADE_SPAWNED_SPRITES = (\d+)/.exec(headers)[1]);
const totalCapacity = namedCapacity + spawnCapacity;
assert.ok(totalCapacity > 64);
const maximumOverlapHandlers = 16;
const pairCount = totalCapacity * (totalCapacity - 1) / 2;
const namedSprites = Array.from({length: namedCapacity}, (_, index) =>
    `const fixed${index} = sprites.create(img\`2\`, SpriteKind.Food)`);
const eventCount = pairCount * maximumOverlapHandlers;
const saturation = await buildArcadeProbe(`let pairs = 0
${'sprites.onOverlap(SpriteKind.Food, SpriteKind.Food, (first, second) => { pairs++ })\n'.repeat(maximumOverlapHandlers)}
${namedSprites.join('\n')}
for (let n = 0; n < ${spawnCapacity}; n++) {
    sprites.create(img\`2\`, SpriteKind.Food)
}
game.onUpdate(() => {
    if (pairs === ${eventCount}) { scene.setBackgroundColor(7) }
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    sprites.create(img\`2\`, SpriteKind.Food)
})`, join(output, 'pool-limit'), 'pool-limit.ts', null, host);
const full = execFileSync(saturation.elfPath, ['--probe', saturation.work, 'wait=20'], {env, encoding: 'utf8', timeout: 5000})
    .trim().split('\n').map(line => JSON.parse(line));
assert.ok(full.every(frame => frame.sprites.length === totalCapacity &&
    frame.sprites.at(-1).slot === totalCapacity - 1));
const saturatedRgb = await readFile(join(saturation.work, 'frame-1.rgb'));
assert.equal(saturatedRgb.subarray(0, 3).toString('hex'), '78dc52',
    `Dispatch every one of the ${eventCount} registered pair callbacks`);
const exhausted = spawnSync(saturation.elfPath, ['--probe', saturation.work, '+a@20'], {env, encoding: 'utf8', timeout: 5000});
assert.equal(exhausted.status, 1);
assert.match(exhausted.stderr, new RegExp(`pool-limit\\.ts:\\d+: Arcade can keep at most ${spawnCapacity} spawned sprites live`));

const badRead = await buildArcadeProbe(`let latest: Sprite = null
let replacement: Sprite = null
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    latest = sprites.create(img\`2\`, SpriteKind.Food)
    latest.destroy()
    replacement = sprites.create(img\`6\`, SpriteKind.Food)
    latest.setPosition(24, 24)
})`, join(output, 'stale-reference'), 'stale-reference.ts', null, host);
const stale = spawnSync(badRead.elfPath, ['--probe', badRead.work, '+a@20'], {env, encoding: 'utf8', timeout: 5000});
assert.equal(stale.status, 1);
assert.match(stale.stderr, /stale-reference\.ts:7: Arcade sprite binding is empty or its sprite has expired/);

await writeFile(join(output, 'receipt.json'), JSON.stringify({
    replays: [spriteFrames, wideFrames, tallFrames],
    borrowedOverlapSha256: sha256(borrowedRgb), highSlots, saturatedOverlapPairs: pairCount, saturatedOverlapCallbacks: eventCount,
    poolLimit: exhausted.stderr.trim(), staleReference: stale.stderr.trim()
}, null, 2) + '\n');
console.log(`${spriteFrames.frames.length + wideFrames.frames.length + tallFrames.frames.length} exact MakeCode frames, pool and stale-reference boundaries passed`);
