// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compile, STATIC} from '../../lib/pxt-node.mjs';
import {recordOriginal} from '../../lib/arcade-differential/pxt-side.mjs';
import {buildArcadeProbe, hostDirectory} from './build.mjs';
import {readArcadeProbeProject} from './project.mjs';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const run = (binary, args, options) => execFileSync(binary, args, {encoding: 'utf8', ...options});
const fixtures = {
    movement: {
        filename: 'game.ts',
        commands: ['right', 'a', 'left'],
        expected: [[30, 60, 0], [38, 60, 0], [38, 52, 1], [30, 52, 1]]
    },
    values: {
        filename: 'values-game.ts',
        commands: ['left', 'right', 'a', 'right', 'left'],
        expected: [[30, 60, 0], [22, 60, 0], [30, 60, 0], [30, 52, 1], [46, 52, 1], [30, 52, 1]]
    },
    timed: {
        filename: 'timed-game.ts',
        commands: ['wait=150', 'wait=150', 'right', 'wait=200', 'wait=200', 'wait=200'],
        expected: [[33, 59, 0], [33, 59, 0], [36, 59, 0], [44, 59, 0], [47, 56, 0], [50, 56, 0], [53, 51, 0]]
    },
    lifetime: {
        filename: 'lifetime-game.ts',
        commands: ['left', 'right', 'a', 'a', 'right']
    },
    collision: {
        filename: 'collision-game.ts',
        commands: ['right', 'a', 'right', 'a', 'right', 'left', 'left', 'right'],
        colors: ['ff2121', 'fff609', 'ff2121', 'fff609', 'ff2121', 'fff609', 'fff609', 'ff2121', 'ff2121']
    },
    events: {
        filename: 'overlap-game.ts',
        commands: ['right', 'wait=50', 'wait=50', 'left', 'a', 'right', 'wait=50', 'wait=50']
    },
    phase: {
        filename: 'overlap-phase-game.ts',
        commands: ['wait=20', 'wait=20']
    },
    compositor: {
        filename: 'compositor-game.ts',
        commands: ['right', 'right', 'left', 'a', 'left', 'a']
    },
    cameraShake: {
        filename: 'camera-shake-game.ts',
        commands: Array(13).fill('wait=20')
    },
    camera: {
        filename: 'camera-game.ts',
        commands: ['right', 'left', 'right', 'a', 'a', 'right', 'a']
    },
    tilemap: {
        filename: 'tilemap-game.ts',
        commands: ['right', 'left', 'a', 'a', 'a']
    },
    storedLocations: {
        filename: 'stored-tile-locations-game.ts',
        commands: ['+a@20', '-a@20', '+b@20', '-b@20']
    },
    tilesAfterKindChange: {
        filename: 'tile-registrations-game.ts',
        commands: ['+a@20', '-a@20', '+b@20', '-b@20', '+a@20', '-a@20'],
        edit: source => source
            .replace('second.setPosition(8, 20)', 'second.setPosition(8, 20)\nsecond.setKind(SpriteKind.Food)')
            .replace('second.setPosition(36, 12)', 'second.setKind(SpriteKind.Player)\n        second.setPosition(36, 12)')
    },
    wallsAfterKindChange: {
        filename: 'wall-registrations-game.ts',
        commands: Array(6).fill('wait=20'),
        edit: source => source.replace('projectile.vx = 300', 'projectile.vx = 300\nprojectile.setKind(SpriteKind.Food)') +
            '\nprojectile.setKind(SpriteKind.Projectile)\n'
    },
    tileRegistrations: {
        filename: 'tile-registrations-game.ts',
        commands: ['+a@20', '-a@20', '+b@20', '-b@20', '+a@20', '-a@20']
    },
    tileContact: {
        filename: 'tile-contact-game.ts',
        commands: ['right', 'right', 'right', 'right', 'right', 'down', 'wait=50', 'up', 'b', 'wait=50']
    },
    tileEdits: {
        filename: 'tile-edit-game.ts',
        commands: ['right', 'a', 'right', 'b', 'up', 'b', 'left', 'down'],
        colors: ['e5cdc4', 'e5cdc4', '78dc52', '78dc52', '003fad', 'ff8135', '78dc52', '91463d', 'fff609']
    },
    loops: {
        filename: 'loops-game.ts',
        commands: ['left', 'a', 'right', 'b'],
        colors: ['fff609', '78dc52', '003fad', 'ff8135', '249ca3']
    },
    scoreLifeHud: {
        filename: 'score-life-hud-game.ts',
        commands: ['+a@20', '-a@20', '+b@20', '-b@20', '+left@20', '-left@20', '+right@20', '-right@20',
            '+up@20', '-up@20']
    },
    countdownHud: {
        filename: 'countdown-hud-game.ts',
        commands: Array(13).fill('wait=20')
    },
    spriteLifecycle: {
        filename: 'lifecycle-kinds-game.ts',
        commands: ['+a@20', '-a@20', '+b@20', '-b@20', '+left@20', '-left@20']
    },
    projectiles: {
        filename: 'projectile-launch-game.ts',
        commands: ['+a@20', '-a@20', 'wait=20', 'wait=20']
    },
    spriteTileQueries: {
        filename: 'sprite-tile-query-game.ts',
        commands: Array(12).fill('wait=20')
    },
    projectGameplayBatch: {
        filename: 'project-gameplay-batch/main.ts',
        project: 'project-gameplay-batch/pxt.json',
        commands: Array(6).fill('wait=20')
    },
    projectAnimations: {
        filename: 'project-animations/main.ts',
        project: 'project-animations/pxt.json',
        commands: Array(28).fill('wait=20')
    },
    projectTilemaps: {
        filename: 'project-tilemaps/main.ts',
        project: 'project-tilemaps/pxt.json',
        commands: ['right', 'a', 'b', 'up', 'down', 'right', 'a', 'down']
    },
    projectImages: {
        filename: 'project-images/main.ts',
        project: 'project-images/pxt.json',
        commands: ['wait=20', 'wait=20', 'wait=20', '+b@20', '-b@20']
    },
    namedImages: {
        filename: 'named-images-game.ts',
        commands: ['right', 'a', 'right', 'b', 'up', 'b', 'left', 'down'],
        colors: ['e5cdc4', 'e5cdc4', '78dc52', '78dc52', '003fad', 'ff8135', '78dc52', '91463d', 'fff609']
    },
    coordinates: {
        filename: 'coordinate-game.ts',
        commands: ['right', 'a', 'left', 'right', 'b', 'down']
    },
    overlapRegistrations: {
        filename: 'overlap-registrations-game.ts',
        commands: ['+a@20', '-a@20', '+b@20', '-b@20']
    },
    movingOverlap: {
        filename: 'moving-overlap-game.ts',
        commands: ['wait=20', 'wait=20', '+a@20', '-a@20', '+b@20', '-b@20', 'wait=20']
    },
    acceleration: {
        filename: 'acceleration-game.ts',
        commands: ['+right@20', 'wait=20', 'wait=20', '-right@20', ...Array(6).fill('wait=20')]
    },
    wallRegistrations: {
        filename: 'wall-registrations-game.ts',
        commands: Array(6).fill('wait=20')
    },
    tileWallResponse: {
        filename: 'tile-wall-response-game.ts',
        commands: Array(6).fill('wait=20')
    },
    screenEdges: {
        filename: 'screen-edges-game.ts',
        commands: Array(9).fill('wait=20')
    },
    steering: {
        filename: 'controller-movement-game.ts',
        commands: ['+right@20', 'wait=20', 'wait=20', 'wait=20', '+down@20', 'wait=20',
            '+left@20', '-right@20', '-down@20', 'wait=20', '-left@20', 'wait=20',
            '+a@20', '+down@20', '-down@20', '+right@20', '+b@20', '-b@20', '-right@20', '+b@20'],
        expected: [[30, 18, 0], [32, 18, 0], [34, 18, 0], [36, 18, 0], [38, 18, 0],
            [38, 19.05859375, 0], [38, 20.1171875, 0], [38, 21.6171875, 0],
            [36.5859375, 22.67578125, 0], [34.5859375, 22.67578125, 0], [32.5859375, 22.67578125, 0],
            [32.5859375, 22.67578125, 0], [32.5859375, 22.67578125, 0],
            [32.5859375, 23.47265625, 0], [32.5859375, 24.26953125, 0], [32.5859375, 25.06640625, 0],
            [34.5859375, 25.86328125, 0], [35.28515625, 26.66015625, 0], [35.984375, 27.45703125, 0],
            [36.68359375, 28.25390625, 0], [37.3828125, 29.05078125, 0]]
    },
    velocityWalls: {
        filename: 'velocity-walls-game.ts',
        commands: Array(12).fill('wait=20'),
        expected: [[30, 18, 0], [33.19921875, 19.3984375, 0], [36.3984375, 20.796875, 0],
            [38, 22.1953125, 0], [38, 23.59375, 0], [38, 24.9921875, 0],
            [41.19921875, 26.390625, 0], [44.3984375, 27.7890625, 0],
            [44.3984375, 33.7890625, 0], [44.3984375, 39.7890625, 0],
            [44.3984375, 46, 0], [44.3984375, 46, 0], [44.3984375, 46, 0]]
    },
    velocity: {
        filename: 'velocity-game.ts',
        commands: Array(7).fill('wait=20'),
        expected: [[30, 60, 0], [30.73828125, 59.54296875, 0], [31.4765625, 59.0859375, 0],
            [30.73828125, 58.62890625, 0], [40.73828125, 48.62890625, 0], [50.73828125, 48.62890625, 0],
            [50.73828125, 48.62890625, 0], [50.73828125, 48.62890625, 0]]
    },
    animation: {
        filename: 'image-animation-game.ts',
        commands: Array(12).fill('wait=20'),
        colors: ['ff2121', 'ff2121', '87f2ff', 'ff8135', '78dc52', '78dc52', '78dc52',
            '003fad', 'ff2121', 'ff2121', 'ff8135', '78dc52', '78dc52']
    },
    updates: {
        filename: 'frame-update-game.ts',
        commands: Array(7).fill('wait=20'),
        expected: [[36, 61, 0], [37, 62, 0], [41, 63, 0], [42, 66, 0],
            [46, 69, 0], [47, 72, 0], [51, 75, 0], [52, 78, 0]]
    },
    controller: {
        filename: 'controller-game.ts',
        commands: ['+up', '+b', 'wait=50', '-b', '-up', 'down', 'a', 'left', 'right', 'b'],
        expected: [[30, 60, 0], [30, 53, 0], [40, 53, 0], [40, 53, 0], [40, 55, 0],
            [40, 58, 0], [40, 67, 0], [42, 67, 0], [38, 67, 0], [46, 67, 0], [51, 69, 0]]
    },
    walls: {
        filename: 'wall-game.ts',
        commands: ['right', 'right', 'a', 'right', 'right', 'a', 'a', 'left', 'a']
    }
};
const [destination, fixture = 'movement'] = process.argv.slice(2);
assert.ok(destination && process.argv.length <= 4 && Object.hasOwn(fixtures, fixture),
    'Pass a new output directory and optionally a fixture name instead of movement.');
const withValues = fixture === 'values';
const timed = fixture === 'timed';
const lifetime = fixture === 'lifetime';
const collision = fixture === 'collision';
const events = fixture === 'events';
const phase = fixture === 'phase';
const compositor = fixture === 'compositor';
const camera = fixture === 'camera';
const cameraShake = fixture === 'cameraShake';
const tilemap = fixture === 'tilemap';
const walls = fixture === 'walls';
const controller = fixture === 'controller';
const updates = fixture === 'updates';
const animation = fixture === 'animation';
const velocity = fixture === 'velocity';
const velocityWalls = fixture === 'velocityWalls';
const steering = fixture === 'steering';
const screenEdges = fixture === 'screenEdges';
const tileWallResponse = fixture === 'tileWallResponse';
const wallRegistrations = fixture === 'wallRegistrations' || fixture === 'wallsAfterKindChange';
const acceleration = fixture === 'acceleration';
const movingOverlap = fixture === 'movingOverlap';
const overlapRegistrations = fixture === 'overlapRegistrations';
const coordinates = fixture === 'coordinates';
const namedImages = fixture === 'namedImages';
const tileEdits = fixture === 'tileEdits' || namedImages;
const tileContact = fixture === 'tileContact';
const tileRegistrations = fixture === 'tileRegistrations' || fixture === 'tilesAfterKindChange';
const storedLocations = fixture === 'storedLocations';
const projectImages = fixture === 'projectImages';
const projectTilemaps = fixture === 'projectTilemaps';
const projectAnimations = fixture === 'projectAnimations';
const loops = fixture === 'loops';
const scoreLifeHud = fixture === 'scoreLifeHud';
const countdownHud = fixture === 'countdownHud';
const spriteLifecycle = fixture === 'spriteLifecycle';
const projectiles = fixture === 'projectiles';
const spriteTileQueries = fixture === 'spriteTileQueries';
const projectGameplayBatch = fixture === 'projectGameplayBatch';
const {filename, project, commands, expected, colors, edit} = fixtures[fixture];
const projectFiles = project ? await readArcadeProbeProject(join(hostDirectory, project)) : null;
const original = projectFiles ? projectFiles['main.ts'] : await readFile(join(hostDirectory, filename), 'utf8');
const source = edit ? edit(original) : original;
const {c, elfPath, cc, work} = await buildArcadeProbe(source, destination, filename, projectFiles);
const header = run('readelf', ['-h', elfPath]);
assert.match(header, /ELF Header/);
assert.match(run('readelf', ['-d', elfPath]), /NEEDED.*libSDL2/);
const symbols = run('nm', ['--defined-only', elfPath]);
for (const name of ['start', 'left', 'right', 'a']) assert.match(symbols, new RegExp(` T arcade_${name}$`, 'm'));
assert.doesNotMatch(run('readelf', ['-d', elfPath]), /NEEDED.*(?:libnode|libpython|libwebkit|libv8)/);

const headlessEnv = {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'};
const probe = (directory, args) => run(elfPath, ['--probe', directory, ...args], {
    env: headlessEnv, timeout: 20000
}).trim().split('\n').map(line => JSON.parse(line));
const native = probe(work, commands);
const positions = frame => frame.sprites.map(({slot, x, y, width, height}) => [slot, x, y, width, height]);
if (lifetime) {
    const back = [0, 30, 60, 4, 4];
    const front = [1, 30, 60, 4, 4];
    const newFront = [1, 30, 60, 3, 3];
    const newBack = [0, 29.5, 59.5, 3, 3];
    assert.deepEqual(native.map(positions),
        [[back, front], [back], [back, newFront], [newFront, newBack], [], [newFront]]);
    assert.ok(native.every(frame => frame.tones === 0));
} else if (collision) {
    const player = [0, 30, 60, 3, 3], obstacle = [1, 30, 60, 3, 3];
    const expanded = [1, 30.5, 59.5, 4, 2], indicator = [2, 12, 12, 2, 2];
    const shifted = [1, 31, 60, 4, 3], shiftedBar = [1, 31, 59.5, 4, 2];
    const offscreenPlayer = [0, -10, 60, 3, 3], offscreenObstacle = [1, -9, 59.5, 4, 2];
    assert.deepEqual(native.map(positions), [
        [player, obstacle, indicator], [player, expanded, indicator], [player, shifted, indicator],
        [player, shiftedBar, indicator], [player, shiftedBar, indicator], [player, shiftedBar, indicator],
        [offscreenPlayer, offscreenObstacle, indicator], [offscreenPlayer, indicator], [offscreenPlayer, indicator]
    ]);
    assert.ok(native.every(frame => frame.tones === 0));
} else if (events) {
    const hero = [0, 22, 60, 4, 4], enemy = [1, 30, 60, 4, 4], indicator = [2, 8, 8, 2, 2];
    const hitHero = [0, 30, 61, 4, 4], retreat = [0, 22, 61, 4, 4];
    assert.deepEqual(native.map(positions), [
        [hero, enemy, indicator], [hitHero, enemy, indicator], [hitHero, indicator], [hitHero, indicator],
        [retreat, indicator], [hero, indicator, enemy], [hitHero, indicator, enemy], [hitHero, indicator],
        [hitHero, indicator]
    ]);
    assert.ok(native.every(frame => frame.tones === 0));
} else if (phase) {
    const hero = [0, 30, 60, 4, 4], separated = [0, 22, 60, 4, 4], enemy = [1, 30, 60, 4, 4];
    assert.deepEqual(native.map(positions), [[hero, enemy], [separated, enemy], [separated, enemy]]);
    assert.ok(native.every(frame => frame.tones === 0));
} else if (compositor) {
    const scene = [[0, 3, 3, 4, 4], [1, 3, 3, 4, 4], [2, 14, 5, 2, 2]];
    assert.deepEqual(native.map(positions), Array.from({length: commands.length + 1}, () => scene));
    assert.deepEqual(native.map(frame => {
        const {z, visible, ghost} = frame.sprites[0];
        return [z, visible, ghost];
    }), [
        [-1, true, false], [0, true, false], [1, true, false], [1, false, false],
        [1, false, true], [1, true, true], [1, true, false]
    ]);
} else if (cameraShake) {
    const sprites = [[0, 100, 60, 3, 3], [1, 175, 80, 2, 2], [2, 12, 12, 2, 2]];
    assert.deepEqual(native.map(positions), native.map(() => sprites));
    assert.deepEqual(native.map(({cameraX, cameraY}) => [cameraX, cameraY]), [
        [22, 5], [21, 16], [26, 8], [22, 13], [16, 7], [15, 5], [16, 6],
        [15, 6], [15, 5], [16, 6], [19, 5], [18, 11], [15, 5], [15, 5]
    ]);
} else if (camera) {
    const marker = [1, 91, 60, 3, 3], hud = [2, 12, 12, 2, 2];
    assert.deepEqual(native.map(positions), [
        [[0, 80, 60, 3, 5], marker, hud], [[0, 94, 65, 3, 5], marker, hud],
        [[0, 94, 65, 3, 5], marker, hud], [[0, 108, 70, 3, 5], marker, hud],
        [[0, 108, 70, 3, 5], marker, hud], [marker, hud, [0, 100, 70, 5, 3]],
        [marker, hud, [0, 114, 75, 5, 3]], [marker, hud, [0, 114, 75, 5, 3]]
    ]);
    assert.deepEqual(native.map(({cameraX, cameraY}) => [cameraX, cameraY]),
        [[-1, -2], [13, 3], [-10, -6], [-10, -6], [27, 8], [30, 7], [30, 7], [33, 15]]);
} else if (tilemap) {
    const under = [0, 12, 12, 4, 4], above = [1, 20, 12, 4, 4], hud = [3, 8, 8, 2, 2];
    const hero = [[28, 20], [188, 140], [188, 140], [72, 56], [104, 88], [28, 20]];
    assert.deepEqual(native.map(positions), hero.map(([x, y]) => [under, above, [2, x, y, 4, 4], hud]));
    assert.deepEqual(native.map(({cameraX, cameraY}) => [cameraX, cameraY]),
        [[0, 0], [32, 24], [0, 0], [0, 0], [24, 28], [0, 0]]);
} else if (animation) {
    const marker = [1, 60, 60, 2, 1];
    const poses = native.map(positions);
    for (const [index, pose] of poses.entries()) {
        const walker = index === 2 ? [0, 31, 60, 6, 4] : [0, 30, 60, 4, 4];
        assert.deepEqual(pose, index < 11 ? [walker, marker] : [marker, walker]);
    }
} else if (loops) {
    const centers = [[38, 30], [42, 30], [42, 38], [25, 38], [25, 38]];
    assert.deepEqual(native.map(positions), centers.map(([x, y]) => [[0, x, y, 4, 4]]));
    assert.ok(native.every(frame => frame.tones === 0));
} else if (spriteTileQueries) {
    const enemies = [[1, 68, 32, 2, 2], [2, 76, 32, 2, 2]];
    const odd = [3, 11, 46, 3, 3];
    assert.deepEqual(native.map(positions), native.map((_, index) => {
        const [x, y] = [[22, 24], [28, 26]][index] ?? [44, 12];
        return [...(index < 10 ? [[0, x, y, 4, 4]] : []), ...(index < 3 ? enemies : []), odd];
    }));
} else if (projectGameplayBatch) {
    const walk = [[20, 24], [40, 24], ...Array(5).fill([136, 40])];
    assert.deepEqual(native.map(positions), walk.map(([x, y], index) => [
        [0, x, y, 4, 3], [1, 78, 40, 16, 16], [2, 100, 40, 16, 16],
        ...(index < 4 ? [[3, 8, 8, 2, 2]] : []), ...(index < 3 ? [[4, 30, 50, 2, 2]] : [])
    ]));
    assert.deepEqual(native.map(({cameraX, cameraY}) => [cameraX, cameraY]), native.map(() => [15, 5]));
} else if (projectAnimations) {
    const sprites = [[0, 20, 40, 3, 3], [1, 42, 40, 3, 3]];
    assert.deepEqual(native.map(positions), native.map(() => sprites));
} else if (projectTilemaps) {
    const marker = [1, 8, 8, 2, 2];
    assert.deepEqual(native.map(positions),
        [44, 47, 50, 50, 50, 44, 47, 50, 44].map(x => [[0, x, 24, 2, 2], marker]));
} else if (projectImages) {
    const ship = [0, 20, 40, 4, 3], animated = [0, 19.5, 40.5, 3, 4];
    const marker = [1, 32, 40, 4, 3], changed = [1, 31.5, 40.5, 3, 4];
    assert.deepEqual(native.map(positions), [[ship, marker], [animated, marker], [animated, marker],
        [animated, marker], [animated, changed], [animated, changed]]);
} else if (storedLocations) {
    const marker = [1, 12, 12, 2, 2];
    assert.deepEqual(native.map(positions), [[8, 24], [20, 12], [20, 12], [10, 6], [10, 6]].map(
        ([x, y]) => [[0, x, y, 2, 2], marker]));
} else if (tileRegistrations) {
    const start = [[0, 8, 12, 2, 2], [1, 8, 20, 2, 2], [2, 8, 28, 2, 2]];
    const landed = [[0, 20, 12, 2, 2], [1, 36, 12, 2, 2], [2, 20, 28, 2, 2]];
    assert.deepEqual(native.map(positions), [start, ...commands.map(() => landed)]);
} else if (tileContact) {
    const centers = [10, 13, 16, 19, 22, 25, 25, 25, 25, 31, 31];
    const scores = [10, 10, 13, 13, 13, 16, 16, 16, 19, 22, 22];
    assert.deepEqual(native.map(positions), centers.map((x, index) => [[0, x, 12, 4, 4], [1, scores[index], 29, 2, 2]]));
} else if (tileEdits) {
    const centers = [20, 22, 22, 25, 25, 25, 25, 25, 25];
    assert.deepEqual(native.map(positions), centers.map(x => [[0, x, 12, 4, 4], [1, 10, 40, 2, 2]]));
} else if (overlapRegistrations) {
    const marker = [3, 12, 12, 2, 2];
    const secondContact = [[1, 24, 60, 2, 2], [2, 48, 60, 2, 2], [3, 24, 60, 2, 2]];
    const firstContact = [[1, 24, 60, 2, 2], [2, 24, 60, 2, 2], marker];
    assert.deepEqual(native.map(positions), [
        [[0, 24, 60, 2, 2], [1, 36, 60, 2, 2], [2, 48, 60, 2, 2], marker],
        firstContact, firstContact, secondContact, secondContact
    ]);
} else if (movingOverlap) {
    const hero = [28, 34, 32, 34, 40, 34, 32, 30];
    const enemy = [34, 28, 28, 28, 22];
    assert.deepEqual(native.map(positions), hero.map((x, index) => [
        [0, x, 60, 2, 2], ...(index < enemy.length ? [[1, enemy[index], 60, 2, 2]] : []), [2, 12, 12, 2, 2]
    ]));
    assert.deepEqual(native.map(frame => frame.sprites.find(sprite => sprite.slot === 1)?.ghost === true),
        [false, false, false, true, true, false, false, false]);
} else if (acceleration) {
    const poses = native.map(positions);
    assert.deepEqual(poses.map(pose => pose[1]),
        [[1, 30, 30, 4, 4], ...commands.map(() => [1, 35, 25, 4, 4])]);
    assert.deepEqual(poses.slice(0, 4).map(pose => pose[2][1]), [36, 37.19921875, 38, 34.40234375]);
    assert.equal(poses[7][0][1] - poses[8][0][1], 5, 'Acceleration averages old velocity with capped speed');
    assert.equal(poses[8][0][1] - poses[9][0][1], 10, 'Velocity stays capped at 500 pixels/s');
} else if (wallRegistrations) {
    const horizontal = [37, 38, 32, 26, 20, 14, 8];
    assert.deepEqual(native.map(positions), horizontal.map((x, index) => [
        [0, x, 24, 4, 4], [1, 21, index === 0 ? 60 : 62, 4, 4], [2, 32 + index * 4, 43, 4, 4],
        ...(index === 0 ? [[3, 37, 34, 4, 4]] : []), [4, 12, 12, 2, 2]
    ]));
} else if (tileWallResponse) {
    const horizontal = [37, 38, 32, 26, 20, 14, 8];
    const vertical = [60, 62, 56, 50, 44, 38, 32];
    assert.deepEqual(native.map(positions), horizontal.map((x, index) => [
        [0, x, 24, 4, 4], [1, 21, vertical[index], 4, 4],
        ...(index < 2 ? [[2, 30 + index * 4, 34, 4, 4]] : []),
        [3, 32 + index * 4, 43, 4, 4], [4, 12, 12, 2, 2]
    ]));
} else if (screenEdges) {
    const bounded = [[22,12], [21.5,11.5], [21.5,11.5], [21.5,11.5], [21.5,11.5],
        [25.5,16.5], [25.5,16.5], [23.90234375,14.703125], [22.3046875,12.90625], [20.70703125,11.109375]];
    const ball = [177, 176, 170, 164, 158, 152, 146, 140, 134, 128];
    assert.deepEqual(native.map(positions), bounded.map(([x, y], i) => [
        [0, x, y, 5, 5], [1, ball[i], 40, 4, 4],
        ...(i < 3 ? [[2, 176 + i * 3, 89, 4, 4]] : []),
        ...(i < 4 ? [[3, 156 + i * 2, 100, 2, 2]] : [])
    ]));
    assert.deepEqual(native.map(({cameraX, cameraY}) => [cameraX, cameraY]),
        bounded.map((_, i) => i < 4 ? [20,10] : [24,15]));
} else if (coordinates) {
    const hero = [[-14, -10, 4, 4], [-14.5, -9.5, 3, 5], [-14.5, 6, 3, 5],
        [-17.5, 6, 3, 5], [-17.5, 6, 3, 5], [163, 135, 3, 5], [-12, -8, 3, 5]];
    const marker = [[8, 9], [-15, -4], [-11, -4], [-11, -4], [-18, 11], [-18, 11], [-18, 11]];
    assert.deepEqual(native.map(positions), hero.map((pose, index) => [[0, ...pose], [1, ...marker[index], 2, 2]]));
    assert.deepEqual(native.map(({cameraX, cameraY}) => [cameraX, cameraY]),
        [[-80, -60], [-80, -60], [-80, -60], [-80, -60], [-80, -60], [83, 75], [-80, -60]]);
} else if (walls) {
    const expectedHero = [[27,28],[30.5,28],[30.5,28],[30.5,28],[33.5,28],[36.5,28],
        [27,36],[27,38.5],[46,38.5],[30,28]];
    assert.deepEqual(native.map(positions), expectedHero.map(([x, y]) => [[0, x, y, 5, 5], [1, 12, 12, 2, 2]]));
} else if (scoreLifeHud) {
    const sprites = [[0, 3, 3, 3, 3], [1, 156, 4, 3, 3]];
    assert.deepEqual(native.map(positions), native.map(() => sprites));
} else if (countdownHud) {
    assert.ok(native.every(frame => frame.sprites.length === 0 && !frame.gameOver));
} else if (spriteLifecycle) {
    const hero = [0, 80, 70, 40, 20], larger = [0, 84, 71, 48, 22];
    const touching = [hero, [1, 25, 32, 2, 2], [2, 25, 32, 4, 2]];
    assert.deepEqual(native.map(positions), [[hero, [1, 18, 32, 2, 2], [2, 29, 32, 4, 2]],
        touching, touching, [hero], [hero], [larger], [larger]]);
} else if (projectiles) {
    assert.deepEqual(native.map(positions), native.map((_, frame) => [
        frame ? [0, 110, 69, 64, 2] : [0, 80, 70, 4, 4],
        [1, 80 + frame * 2, 70, 4, 4], [2, -1 + frame * 2, 0, 4, 4], [3, 0, 121 - frame * 2, 4, 4]
    ]));
} else {
    assert.deepEqual(native.map(frame => [frame.x, frame.y, frame.tones]), expected);
}

let timingBoundary;
let gamepad;
let lifetimeBoundary;
if (lifetime) {
    const reuseDir = join(work, 'slot-reuse');
    await mkdir(reuseDir);
    const count = 24;
    const repeated = probe(reuseDir, Array(count).fill('right'));
    assert.equal(repeated.length, count + 1);
    assert.ok(repeated.slice(1).every(frame => frame.sprites.length === 2 &&
        frame.sprites[0].slot === 0 && frame.sprites[1].slot === 1 && frame.sprites[1].width === 3));
    const first = await readFile(join(reuseDir, 'frame-1.rgb'));
    const last = await readFile(join(reuseDir, `frame-${count}.rgb`));
    assert.deepEqual(last, first);
    lifetimeBoundary = {replacements: count, remainingSprites: 2, rgbSha256: sha256(last)};
} else if (timed) {
    assert.deepEqual(native.map(frame => frame.ms), [0, 150, 300, 300, 500, 700, 900]);
    const delayedDir = join(work, 'late-frame');
    await mkdir(delayedDir);
    const delayed = probe(delayedDir, ['wait=5000', 'wait=199', 'wait=1', 'wait=200', 'right']);
    // One callback per eligible interval, even if a frame arrives seconds late.
    timingBoundary = delayed.map(({ms, x, y}) => [ms, x, y]);
    assert.deepEqual(timingBoundary, [[0, 33, 59], [5000, 36, 57], [5199, 36, 57],
        [5200, 39, 57], [5400, 42, 53], [5400, 50, 53]]);
    // Invalid time syntax cannot be interpreted as a keyboard action or partial wait.
    for (const arg of ['wait=0', 'wait=60001', 'wait=+20', 'wait=12x']) {
        const rejected = spawnSync(elfPath, ['--probe', delayedDir, arg],
            {encoding: 'utf8', env: headlessEnv, timeout: 20000});
        assert.equal(rejected.status, 1, rejected.error?.message || rejected.stderr);
        assert.match(rejected.stderr, /Expected a wait of 1 to 60000 milliseconds/);
    }
} else if (updates) {
    const delayedDir = join(work, 'late-updates');
    await mkdir(delayedDir);
    const delayed = probe(delayedDir, ['wait=5000', 'wait=20']);
    assert.deepEqual(delayed.map(({ms, x, y}) => [ms, x, y]), [[0, 36, 61], [5000, 40, 64], [5020, 41, 67]]);
} else if (steering) {
    const padDir = join(work, 'gamepad');
    await mkdir(padDir);
    const padCommands = commands.map(command => command.startsWith('wait=') ? command : 'pad:' + command);
    assert.deepEqual(probe(padDir, padCommands), native);
    for (const {frame} of native) {
        const name = `frame-${frame}.rgb`;
        assert.deepEqual(await readFile(join(padDir, name)), await readFile(join(work, name)));
    }
    gamepad = {matchedFrames: native.length};

    const badSource = source.replace('Math.round(hero.vy) === 75', 'hero.vy === 75');
    const invalid = await buildArcadeProbe(badSource, join(work, 'fractional-speed'), 'fractional-speed.ts');
    const attempt = spawnSync(invalid.elfPath, ['--probe', invalid.work, ...commands],
        {encoding: 'utf8', env: headlessEnv, timeout: 20000});
    assert.equal(attempt.status, 1, attempt.error?.message || attempt.stderr);
    assert.match(attempt.stderr, /fractional-speed\.ts:\d+: Use Math.floor, Math.ceil or Math.round to read fractional Arcade velocity/);
} else if (velocity) {
    const delayedDir = join(work, 'late-velocity');
    await mkdir(delayedDir);
    const delayed = probe(delayedDir, ['wait=5031', 'wait=1']);
    assert.deepEqual(delayed.map(({ms, x, y}) => [ms, x, y]),
        [[0, 30, 60], [5031, 33.69921875, 57.703125], [5032, 33.69921875, 57.703125]]);
    const invalid = await buildArcadeProbe(source.replace('ship.setVelocity(horizontal, -23)',
        'ship.setVelocity(2147483647, -23)'), join(work, 'invalid-speed'), 'velocity-out-of-range.ts');
    const result = spawnSync(invalid.elfPath, ['--probe', invalid.work], {encoding: 'utf8', env: headlessEnv, timeout: 20000});
    assert.equal(result.status, 1, result.error?.message || result.stderr);
    assert.match(result.stderr, /Arcade velocity is outside the guarded fixed-point range/);
} else if (animation) {
    const delayedDir = join(work, 'late-animation');
    await mkdir(delayedDir);
    const delayed = probe(delayedDir, ['wait=95', 'wait=66']);
    assert.deepEqual(delayed.map(({ms, sprites}) => [ms, sprites[0].width, sprites[0].x]),
        [[0, 4, 30], [95, 4, 30], [161, 6, 31]]);
} else if (controller) {
    const padDir = join(work, 'gamepad');
    await mkdir(padDir);
    const padCommands = commands.map(command => command.startsWith('wait=') ? command : 'pad:' + command);
    assert.deepEqual(probe(padDir, padCommands), native);
    for (const {frame} of native) {
        const name = `frame-${frame}.rgb`;
        assert.deepEqual(await readFile(join(padDir, name)), await readFile(join(work, name)));
    }
    const mixedDir = join(work, 'mixed-input');
    await mkdir(mixedDir);
    const mixed = probe(mixedDir, ['+up', 'pad:+up', '-up', 'pad:+b', 'pad:-b',
        'pad:disconnect', 'pad:+up', '+up', 'pad:disconnect', '-up']);
    const mixedPositions = mixed.map(({x, y}) => [x, y]);
    assert.deepEqual(mixedPositions, [[30, 60], [30, 53], [30, 53], [30, 53], [40, 53], [40, 55],
        [40, 58], [40, 51], [40, 51], [40, 51], [40, 54]]);
    gamepad = {matchedFrames: native.length, mixedPositions};

    const duplicateDir = join(work, 'duplicate-input');
    await mkdir(duplicateDir);
    const duplicate = probe(duplicateDir, ['-up', '+up', '+up', 'wait=2000', '-up', '-up']);
    assert.deepEqual(duplicate.map(({x, y}) => [x, y]),
        [[30, 60], [30, 60], [30, 53], [30, 53], [30, 53], [30, 56], [30, 56]]);
    const unknown = spawnSync(elfPath, ['--probe', duplicateDir, '+menu'],
        {encoding: 'utf8', env: headlessEnv, timeout: 20000});
    assert.equal(unknown.status, 1, unknown.error?.message || unknown.stderr);
    assert.match(unknown.stderr, /Expected an Arcade button/);
} else if (coordinates) {
    for (const [label, statement] of [
        ['absolute', 'hero.setPosition(2147483647, originY)'],
        ['axis', 'hero.x = -2147483648'],
        ['subtraction', 'hero.x -= -2147483648']
    ]) {
        const badSource = source.replace('hero.setPosition(originX, originY)', statement);
        const invalid = await buildArcadeProbe(badSource, join(work, 'invalid-' + label), 'coordinate-' + label + '.ts');
        const result = spawnSync(invalid.elfPath, ['--probe', invalid.work], {
            encoding: 'utf8', env: headlessEnv, timeout: 20000
        });
        assert.equal(result.status, 1, result.error?.message || result.stderr);
        assert.match(result.stderr, /Arcade coordinate is outside the guarded fixed-point range/);
    }
} else if (!collision && !events && !phase && !compositor && !camera && !cameraShake && !tilemap && !walls && !tileEdits && !loops && !scoreLifeHud && !countdownHud && !spriteLifecycle && !projectiles && !spriteTileQueries && !projectGameplayBatch && !projectAnimations && !projectTilemaps && !projectImages && !tileContact && !tileRegistrations && !storedLocations && !velocityWalls && !screenEdges && !tileWallResponse && !wallRegistrations && !acceleration && !movingOverlap && !overlapRegistrations) {
    const tone = native.find(frame => frame.tones === 1);
    assert.equal(tone.pitch, 440);
    assert.equal(tone.samples, 3840);
    assert.equal(tone.queuedBytes, 7680);
    assert.ok(tone.crossings >= 35 && tone.crossings <= 36);
    assert.equal(tone.peak, 4096);
}

let arithmeticBoundary;
if (withValues) {
    // Change only the initial count. Right evaluates the same authored addition
    // and must report overflow instead of executing C's signed wrap or UB.
    const overflow = source.replace('let moves = 0', 'let moves = 2147483647');
    assert.notEqual(overflow, source);
    const bad = await buildArcadeProbe(overflow, join(work, 'overflow'), 'values-overflow.ts');
    const result = spawnSync(bad.elfPath, ['--probe', bad.work, 'right'], {encoding: 'utf8', env: headlessEnv, timeout: 20000});
    assert.equal(result.status, 1, result.error?.message || result.stderr);
    const line = source.split('\n').findIndex(text => text.includes('moves += 1')) + 1;
    const diagnostic = `values-overflow.ts:${line}: Arcade integer result is outside the signed 32-bit subset.`;
    assert.equal(result.stderr.trim(), diagnostic);
    arithmeticBoundary = {line, exitStatus: result.status, diagnostic};
}

let loopBoundaries;
if (loops) {
    loopBoundaries = [];
    for (const [label, before, after, at, command, diagnostic] of [
        ['loop-budget', 'while (count > 0)', 'while (true)', 'while (true)', 'left', 'Arcade loop budget exceeded in one event.'],
        ['zero-remainder', 'signed %= 4', 'signed %= 0', 'signed %= 0', 'right',
            'Arcade remainder by zero is outside the integer subset.'],
        ['absolute-overflow', 'Math.abs(signed)', 'Math.abs(-2147483648)', 'Math.abs(-2147483648)', 'right',
            'Arcade integer result is outside the signed 32-bit subset.']
    ]) {
        const name = `${label}.ts`;
        const changed = source.replace(before, after);
        assert.notEqual(changed, source);
        const line = changed.split('\n').findIndex(text => text.includes(at)) + 1;
        const malformed = await buildArcadeProbe(changed, join(work, label), name);
        const result = spawnSync(malformed.elfPath, ['--probe', malformed.work, command],
            {encoding: 'utf8', env: headlessEnv, timeout: 5000});
        assert.equal(result.status, 1, result.error?.message || result.stderr);
        assert.equal(result.stderr.trim(), `${name}:${line}: ${diagnostic}`);
        loopBoundaries.push({label, line, exitStatus: result.status, diagnostic});
    }
}

let hudBoundaries;
if (scoreLifeHud) {
    hudBoundaries = {};
    for (const [mode, source] of [
        ['life', [
            'info.setLife(1)',
            'controller.A.onEvent(ControllerButtonEvent.Pressed, () => { info.changeLifeBy(-1) })',
            'controller.B.onEvent(ControllerButtonEvent.Pressed, () => { info.setLife(2) })'
        ].join('\n')],
        ['countdown', ['info.startCountdown(0.02)', 'controller.B.onEvent(ControllerButtonEvent.Pressed, () => { info.startCountdown(1) })'].join('\n')]
    ]) {
        const build = await buildArcadeProbe(source, join(work, 'default-' + mode + '-end'), 'hud-default-' + mode + '.ts');
        const commands = mode === 'life' ? ['a', 'b'] : ['wait=20', 'b'];
        const result = run(build.elfPath, ['--probe', build.work, ...commands], {env: headlessEnv, timeout: 5000})
            .trim().split('\n').map(line => JSON.parse(line));
        assert.deepEqual(result.map(frame => frame.gameOver === true), [false, true, true]);
        hudBoundaries[mode] = 'Game ended on the default handler and subsequent input did not restart it';
    }
    const cycle = [
        'info.onScore(1, () => { info.setScore(info.score() > 0 ? 0 : 2) })',
        'info.setScore(2)'
    ].join('\n');
    const recursive = await buildArcadeProbe(cycle, join(work, 'score-nesting'), 'hud-score-nesting.ts');
    const result = spawnSync(recursive.elfPath, ['--probe', recursive.work, 'wait=20'],
        {encoding: 'utf8', env: headlessEnv, timeout: 5000});
    assert.equal(result.status, 1, result.error?.message || result.stderr);
    assert.match(result.stderr, /Arcade score callbacks exceeded the nesting limit/);
    hudBoundaries.nesting = result.stderr.trim();
}

let largeTileCoverage;
if (spriteLifecycle) {
    const image = (size, pixel) => 'img`' + Array(size).fill(pixel.repeat(size)).join('\n') + '`';
    const sprite = 'let walker = sprites.create(' + image(64, '6') + ', SpriteKind.Player)';
    const source = [
        'scene.setBackgroundColor(15)',
        'const empty = ' + image(4, '.'),
        'tiles.setCurrentTilemap(tiles.createTilemap(hex`14001400' + '00'.repeat(400) +
            '`, ' + image(20, '.') + ', [empty], TileScale.Four))',
        sprite, 'walker.setPosition(34, 34)', 'let count = 0',
        'scene.onOverlapTile(SpriteKind.Player, empty, (actor, location) => { count++ })',
        'game.onUpdate(function () { if (count === 289) { scene.setBackgroundColor(7) } })'
    ].join('\n');
    const built = await buildArcadeProbe(source, join(work, 'large-tile-coverage'), 'large-tile-coverage.ts');
    run(built.elfPath, ['--probe', built.work, 'wait=20'], {env: headlessEnv, timeout: 5000});
    const frame = await readFile(join(built.work, 'frame-0.rgb'));
    assert.equal(frame.subarray(-3).toString('hex'), '78dc52', '64 × 64 sprite covers 17 × 17 small tiles');
    largeTileCoverage = {tiles: 289, marker: '78dc52'};
}

let tileCapacity;
if (fixture === 'tileEdits') {
    const header = 'tiles.setCurrentTilemap(tiles.createTilemap(hex`020001000000`, img`..`, [img`..`], TileScale.Four))';
    const writes = Array.from({length: 256}, (_, index) =>
        `tiles.setTileAt(tiles.getTileLocation(0, 0), img\`${index.toString(16).padStart(3, '0')}\`)`);
    const reuse = 'tiles.setTileAt(tiles.getTileLocation(1, 0), img`00d`)';
    const player = 'let player = sprites.create(img`1`, SpriteKind.Player)';
    const counter = await buildArcadeProbe([header, player, ...writes, reuse].join('\n'),
        join(work, 'full-tileset'), 'full-tileset.ts');
    run(counter.elfPath, ['--probe', counter.work], {env: headlessEnv, timeout: 20000});
    const rgb = await readFile(join(counter.work, 'frame-0.rgb'));
    tileCapacity = {lastAdmitted: rgb.subarray(6, 9).toString('hex'), reused: rgb.subarray(18, 21).toString('hex')};
    assert.deepEqual(tileCapacity, {lastAdmitted: '91463d', reused: 'e5cdc4'});
}

const input = projectFiles || {'main.ts': source, 'pxt.json': JSON.stringify({
    name: 'arcade-native-probe', dependencies: {device: '*'}, files: ['main.ts']
})};
const firmware = await compile('arcade', input, {native: true, hwVariant: 'samd51'});
assert.ok(firmware.success, JSON.stringify(firmware.diagnostics));
const uf2 = Buffer.from(firmware.outfiles['binary.uf2'], 'base64');
assert.ok(uf2.length >= 512 && uf2.length % 512 === 0);
for (let offset = 0; offset < uf2.length; offset += 512) {
    assert.equal(uf2.readUInt32LE(offset), 0x0a324655);
    assert.equal(uf2.readUInt32LE(offset + 4), 0x9e5d5157);
    assert.ok(uf2.readUInt32LE(offset + 8) & 0x2000, 'UF2 must identify its MCU family.');
    assert.equal(uf2.readUInt32LE(offset + 20), offset / 512);
    assert.equal(uf2.readUInt32LE(offset + 24), uf2.length / 512);
    assert.equal(uf2.readUInt32LE(offset + 28), 0x55114460);
    assert.equal(uf2.readUInt32LE(offset + 508), 0x0ab16f30);
}
await writeFile(join(work, 'samd51.uf2'), uf2);

const edges = new Map();
const fps = scoreLifeHud || countdownHud || spriteLifecycle || projectiles || spriteTileQueries || projectGameplayBatch || projectAnimations || projectImages || cameraShake || storedLocations || tileRegistrations || overlapRegistrations || movingOverlap || acceleration || tileWallResponse || wallRegistrations || screenEdges || steering || velocityWalls || velocity || animation || updates || events || phase ? 100 : 20;
const anchors = events ? [0, 11, 13, 15, 41, 56, 81, 83, 85] :
    phase ? [0, 1, 3] : timed ? [0, 2, 5, 6, 9, 13, 17] : [0];
if (scoreLifeHud || spriteLifecycle || projectiles || steering || acceleration || movingOverlap || overlapRegistrations || tileRegistrations || storedLocations || projectImages) {
    // At 100 samples/s, apply input between the previous and upcoming 20 ms frames.
    for (const [index, command] of commands.entries()) {
        const edge = /^([+-])(left|right|up|down|a|b)@20$/.exec(command);
        if (edge) edges.set(index * 2 + 1, {button: edge[2].length === 1 ? edge[2].toUpperCase() : edge[2],
            down: edge[1] === '+'});
        anchors.push((index + 1) * 2);
    }
} else if (countdownHud || spriteTileQueries || projectGameplayBatch || projectAnimations || cameraShake || tileWallResponse || wallRegistrations || screenEdges || velocityWalls || velocity || animation || updates) {
    // The pinned simulator starts at t=0. Sample between its 20 ms frames.
    anchors.push(...commands.map((_, index) => 2 * (index + 1)));
} else if (events) {
    for (const [k, button] of [[10, 'right'], [40, 'left'], [55, 'A'], [80, 'right']]) {
        edges.set(k, {button, down: true});
        edges.set(k + 1, {button, down: false});
    }
} else if (timed) {
    edges.set(6, {button: 'right', down: true});
    edges.set(7, {button: 'right', down: false});
} else if (!phase) {
    for (const [index, name] of commands.entries()) {
        const start = 1 + index * 4;
        anchors.push(start + 2);
        if (name.startsWith('wait=')) continue;
        const down = name.startsWith('+'), up = name.startsWith('-');
        const key = down || up ? name.slice(1) : name;
        const button = key === 'a' || key === 'b' ? key.toUpperCase() : key;
        if (!up) edges.set(start, {button, down: true});
        if (!down) edges.set(start + 1, {button, down: false});
    }
}
let simulation;
await recordOriginal(source, [{name: 'linux-probe', edgesAt: index => edges.has(index) ? [edges.get(index)] : []}],
    {seconds: (anchors.at(-1) + 2) / fps, fps, files: input}, (_name, result) => { simulation = result; });
assert.equal(simulation.status, 'ok', JSON.stringify(simulation).slice(0, 1000));
const frames = [];
const colorAt = (rgb, x, y) => rgb.subarray((y * 160 + x) * 3, (y * 160 + x) * 3 + 3).toString('hex');
for (const [index, sampleIndex] of anchors.entries()) {
    const sample = simulation.samples[sampleIndex];
    const officialSprites = sample.sprites.map(({x, y, image}) =>
        [x, y, ...image.split(':')[0].split('x').map(Number)]);
    assert.deepEqual(positions(native[index]).map(([, ...pose]) => pose), officialSprites,
        `Arcade sprite poses for frame ${index} at PXT ${sample.t} ms`);
    const reference = simulation.frames[sample.frame];
    assert.equal(reference.pix.length, 160 * 120);
    const rgb = Buffer.concat(Array.from(reference.pix, pixel =>
        Buffer.from(reference.palette[parseInt(pixel, 16)], 'hex')));
    const actual = await readFile(join(work, `frame-${index}.rgb`));
    if (lifetime) {
        const layerColors = [['ff2121', '78dc52'], ['78dc52', '78dc52'], ['87f2ff', '78dc52'],
            ['fff609', 'fff609'], ['003fad', '003fad'], ['87f2ff', '003fad']];
        assert.deepEqual([colorAt(actual, 28, 58), colorAt(actual, 29, 58)], layerColors[index]);
    }
    if (collision) {
        assert.equal(colorAt(actual, 11, 11), colors[index], `Collision indicator in frame ${index}`);
    }
    if (events) {
        const indicator = ['87f2ff', '87f2ff', '87f2ff', 'ff8135', 'ff8135', '87f2ff', '87f2ff', '87f2ff', 'ff8135'];
        const contact = ['ff2121', 'ff2121', 'fff609', '78dc52', '003fad', 'ff2121', 'ff2121', 'fff609', '78dc52'];
        assert.deepEqual([colorAt(actual, 7, 7), colorAt(actual, 29, 59)], [indicator[index], contact[index]]);
    }
    if (phase) {
        const color = ['fff609', 'fff609', '87f2ff'][index];
        assert.equal(colorAt(actual, 29, 59), color, `Queued contact in phase frame ${index}`);
    }
    if (compositor) {
        const properties = native[index].sprites.map(({z, visible, ghost}) => [z, visible, ghost]);
        assert.deepEqual(properties, sample.sprites.map(({z, visible, flags}) => [z, visible, !!(flags & (1 << 12))]));
        const palette = [
            ['ff2121', '003fad', '78dc52', '87f2ff', 'fff609'],
            ['ff2121', '003fad', '78dc52', '87f2ff', 'fff609'],
            ['ff2121', '003fad', '78dc52', '78dc52', 'fff609'],
            ['ff2121', '003fad', 'ff2121', '87f2ff', 'fff609'],
            ['249ca3', '5c406c', '249ca3', '87f2ff', 'ff2121'],
            ['249ca3', '5c406c', '78dc52', '78dc52', 'ff2121'],
            ['5c406c', '5c406c', '78dc52', '78dc52', 'fff609']
        ];
        const pixels = [[0,0], [1,0], [1,1], [2,2], [13,4]].map(([x, y]) => colorAt(actual, x, y));
        assert.deepEqual(pixels, palette[index], `Arcade composition colors for frame ${index}`);
    }
    if (cameraShake) {
        const {cameraX, cameraY} = native[index];
        assert.equal(colorAt(actual, 100 - cameraX, 60 - cameraY), 'ff2121', `World sprite shakes in frame ${index}`);
        assert.equal(colorAt(actual, 11, 11), 'ff93c4', `Screen-relative HUD stays fixed in frame ${index}`);
    }
    if (camera) {
        assert.deepEqual(native[index].sprites.map(({relative}) => relative),
            sample.sprites.map(({flags}) => !!(flags & (1 << 9))));
        assert.equal(colorAt(actual, 11, 11), 'ff93c4', `HUD remains at its screen position in frame ${index}`);
    }
    if (tilemap) {
        assert.equal(colorAt(actual, 7, 7), 'ff93c4', `HUD remains fixed in tilemap frame ${index}`);
        if ([0, 2, 5].includes(index)) {
            const colors = [[0, 0], [10, 10], [18, 10]].map(([x, y]) => colorAt(actual, x, y));
            assert.deepEqual(colors, ['003fad', '78dc52', '87f2ff']);
        }
    }
    if (steering) {
        const color = index === 7 ? 'ff2121' : index === 8 ? '78dc52' : 'ff8135';
        assert.equal(colorAt(actual, 11, 11), color, `Controller velocity indicator in frame ${index}`);
    }
    if (overlapRegistrations) {
        const color = ['ff8135', 'ff8135', 'fff609', 'fff609', '87f2ff'][index];
        const [x, y] = index < 3 ? [11, 11] : [23, 59];
        assert.equal(colorAt(actual, x, y), color, `Ordered overlap callbacks in frame ${index}`);
    }
    if (movingOverlap) {
        const color = index < 2 ? 'ff8135' : index < 6 ? 'fff609' : '249ca3';
        assert.equal(colorAt(actual, 11, 11), color, `Deferred moving overlap indicator in frame ${index}`);
    }
    if (acceleration) {
        const color = index < 3 ? 'ff8135' : index < 7 ? '78dc52' : '249ca3';
        assert.equal(colorAt(actual, 11, 11), color, `Acceleration and friction indicator in frame ${index}`);
    }
    if (wallRegistrations) {
        const [horizontal, vertical, ghost] = positions(native[index]);
        const spriteColors = [horizontal, vertical, ghost].map(([, x, y]) => colorAt(actual, x - 1, y - 1));
        assert.deepEqual(spriteColors, index === 0 ? ['ff8135', 'ff8135', '249ca3'] : ['87f2ff', 'fff609', '249ca3']);
        assert.equal(colorAt(actual, 11, 11), index === 0 ? 'ff8135' : '78dc52',
            `Later wall handler runs after the projectile removes itself in frame ${index}`);
    }
    if (tileWallResponse) {
        assert.equal(colorAt(actual, 11, 11), index < 2 ? 'ff8135' : '78dc52',
            `Wall handler saw the incoming projectile in frame ${index}`);
    }
    if (velocityWalls) {
        const color = index < 3 ? 'ff8135' : index < 10 ? 'ff2121' : '78dc52';
        assert.equal(colorAt(actual, 11, 11), color, `Wall contact indicator in frame ${index}`);
        assert.equal(colorAt(actual, 40, 32), index < 8 ? 'fff609' : '000000', `Coin in frame ${index}`);
    }
    if (animation) {
        assert.equal(colorAt(actual, 28, 58), colors[index], `Animated sprite color in frame ${index}`);
        assert.equal(colorAt(actual, 59, 59), index < 2 ? 'fff609' : '8e2ec4',
            `One-shot animation holds its final image in frame ${index}`);
    }
    if (loops) assert.equal(colorAt(actual, 0, 0), colors[index], `Loop arithmetic in frame ${index}`);
    if (scoreLifeHud) {
        const colors = ['e5cdc4', '78dc52', '78dc52', '003fad', '003fad', 'ff8135', 'ff8135'];
        assert.equal(colorAt(actual, 159, 119), colors[index] ?? '249ca3', 'Score and life state marker');
    }
    if (countdownHud) {
        const color = index < 6 ? '000000' : index < 9 ? '003fad' : index < 12 ? 'ff8135' : '78dc52';
        assert.equal(colorAt(actual, 159, 119), color, 'Countdown event marker');
    }
    if (spriteLifecycle) {
        const color = index < 3 ? '000000' : index < 5 ? '003fad' : 'ff8135';
        assert.equal(colorAt(actual, 159, 119), color, 'Lifecycle state marker');
    }
    if (projectiles) {
        assert.equal(colorAt(actual, 159, 119), index === 0 ? '000000' : '249ca3', 'Projectile kind and creation marker');
    }
    if (spriteTileQueries) {
        const backgrounds = ['000000', '78dc52', '003fad', 'ff8135', 'ff8135'];
        assert.equal(colorAt(actual, 0, 0), backgrounds[index] ?? '249ca3', `Query state in frame ${index}`);
    }
    if (projectGameplayBatch) {
        assert.equal(colorAt(actual, 7, 7), index === 0 ? 'ff8135' : index < 4 ? '78dc52' : '000000');
        assert.equal(colorAt(actual, 62, 34), '78dc52', 'Direct project tile artwork');
        assert.equal(colorAt(actual, 14, 44), index < 3 ? '87f2ff' : '000000', 'Lifespan expiry');
    }
    if (projectAnimations) {
        const colors = ['ff2121', '78dc52', '87f2ff'];
        const changes = [0, 0, 1, 1, 2, 2, 2, 2, 2, 0, 0, 1, 1, 1];
        assert.equal(colorAt(actual, 18, 38), colors[changes[index] ?? 2], `Authored animation cadence in frame ${index}`);
        assert.equal(colorAt(actual, 40, 38), colors[index < 25 ? 0 : 1], `Default 500 ms interval in frame ${index}`);
    }
    if (projectTilemaps) {
        const open = index === 2 || index === 4 || index === 7;
        if (index !== 3) assert.equal(colorAt(actual, 51, 20), open ? '78dc52' : 'ff2121',
            `Mutable and freshly loaded project tilemaps in frame ${index}`);
        assert.equal(colorAt(actual, 7, 7), index === 0 ? 'ff8135' : 'ff2121', `Wall handler in frame ${index}`);
    }
    if (projectImages) {
        assert.equal(colorAt(actual, 1, 0), index < 4 ? '249ca3' : '000000', `Project backdrop in frame ${index}`);
        assert.equal(colorAt(actual, 18, 38), index === 0 ? '000000' : '87f2ff', `Project animation in frame ${index}`);
        assert.equal(colorAt(actual, 30, 38), index < 4 ? '000000' : '87f2ff', `Project sprite image in frame ${index}`);
    }
    if (storedLocations) {
        assert.equal(colorAt(actual, 11, 11), index < 3 ? 'ff8135' : '87f2ff', `Saved location marker in frame ${index}`);
        assert.equal(colorAt(actual, 0, 0), '000000', `Null location never edits the origin in frame ${index}`);
        if (index >= 3) assert.equal(colorAt(actual, 8, 4), '87f2ff', 'Saved coordinates edit the active map');
    }
    if (tileRegistrations) {
        const ghost = index === 3 || index === 4;
        if (index > 0) {
            assert.deepEqual([[19, 11], [35, 11], [19, 27]].map(([x, y]) => colorAt(actual, x, y)),
                [ghost ? 'ff8135' : '87f2ff', '003fad', '8e2ec4'], `Tile callback sprites in frame ${index}`);
        }
        assert.equal(colorAt(actual, 16, 8), index === 0 || ghost ? 'fff609' : '000000');
    }
    if (tileContact) {
        const coins = ['111', '111', '011', '011', '011', '001', '011', '011', '001', '000', '000'];
        for (const [offset, present] of [...coins[index]].entries()) {
            assert.equal(colorAt(actual, 16 + offset * 8, 8), present === '1' ? 'fff609' : '000000');
        }
    }
    if (namedImages) assert.equal(colorAt(actual, 0, 0), 'ff93c4', `Named backdrop in frame ${index}`);
    if (tileEdits) {
        const tiles = ['ff2121', 'ff2121', '78dc52', '78dc52', '003fad', '003fad', '78dc52', '78dc52', '000000'];
        assert.equal(colorAt(actual, 27, 8), tiles[index], `Edited tile pixel in frame ${index}`);
        assert.equal(colorAt(actual, 9, 39), colors[index], `Tile query indicator in frame ${index}`);
    }
    if (walls) {
        const colors = ['ff2121', '87f2ff', 'ff8135', 'ff8135', 'ff8135', 'ff8135',
            'ff8135', 'fff609', 'fff609', 'fff609'];
        assert.equal(colorAt(actual, 11, 11), colors[index], `Synchronous wall indicator in frame ${index}`);
    }
    const nativeHash = sha256(actual);
    const referenceHash = sha256(rgb);
    assert.equal(nativeHash, referenceHash, `Arcade frame ${index} pixels differ.`);
    frames.push({...native[index], ...(collision && {indicatorColor: colors[index]}), pxtMs: sample.t, rgbSha256: nativeHash, pxtRgbSha256: referenceHash});
}
const pxtTarget = JSON.parse(await readFile(join(STATIC, 'arcade', 'target.json'), 'utf8'));
const receipt = {
    fixture: filename,
    sourceSha256: sha256(source), cSha256: sha256(c), elfSha256: sha256(await readFile(elfPath)),
    compiler: run(cc, ['--version']).split('\n')[0],
    machine: header.match(/Machine:\s*(.+)/)?.[1],
    hostSha256: sha256(await readFile(join(hostDirectory, 'host.c'))),
    firmware: {variant: 'samd51', uf2Family: '0x55114460', bytes: uf2.length, sha256: sha256(uf2)},
    pxtVersions: pxtTarget.versions,
    ...(projectFiles && {projectSha256: Object.fromEntries(Object.entries(projectFiles).map(([name, text]) => [name, sha256(text)]))}),
    ...(arithmeticBoundary && {arithmeticBoundary}),
    ...(timingBoundary && {timingBoundary}),
    ...(gamepad && {gamepad}),
    ...(lifetimeBoundary && {lifetimeBoundary}),
    ...(tileCapacity && {tileCapacity}),
    ...(loopBoundaries && {loopBoundaries}),
    ...(hudBoundaries && {hudBoundaries}),
    ...(largeTileCoverage && {largeTileCoverage}),
    frames
};
await writeFile(join(work, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
const qualified = {movement: 'a 440 Hz tone', values: 'a 440 Hz tone', timed: 'periodic callbacks',
    lifetime: 'sprite lifetime', collision: 'sprite overlap and image changes', events: 'sprite overlap events',
    phase: 'sprite replacement during a queued overlap', compositor: 'backdrops, layers and sprite flags',
    cameraShake: 'seeded camera shake, damping, expiry, cancellation and restart',
    camera: 'camera follow, parallax and screen-relative sprites',
    tilemap: 'tilemaps, sprite placement and camera bounds',
    walls: 'wall masks, movement and hit callbacks', controller: 'controller edges, holds and chords',
    updates: 'frame callbacks and the scene clock',
    coordinates: 'computed positions, dimensions and fractional sprite centers',
    loops: 'bounded loops, control flow and integer operations',
    scoreLifeHud: 'single-player score and life HUD, thresholds, styling and revival',
    countdownHud: 'countdown precision, hide/show, restart, stop and expiry',
    spriteLifecycle: 'large sprites, live kinds and sprite lifecycle callbacks',
    projectiles: 'named projectile launches and 64-pixel animation frames',
    spriteTileQueries: 'sprite geometry, lifespan and kind queries, seeded random values and tile queries',
    projectGameplayBatch: 'generated project files and Arcade gameplay APIs',
    projectAnimations: 'project JRES animation frames, phase, restart and default cadence',
    projectTilemaps: 'project JRES terrain, walls and fresh versus retained map instances',
    projectImages: 'project JRES artwork in sprites, animations and backdrops',
    namedImages: 'constant images in a namespace, sprites, backdrops and live tiles',
    velocity: 'fractional velocity, reversal, frame timing and speed limits',
    velocityWalls: 'velocity-driven wall contact, axis stopping and tile pickup',
    steering: 'controller steering, digital diagonals, wall contact and release',
    screenEdges: 'screen containment, bounce, camera movement and off-screen cleanup',
    wallRegistrations: 'ordered wall hit handlers, shared sprite kinds and destruction during contact',
    tileWallResponse: 'tile wall reflections, projectile destruction and ghosting',
    overlapRegistrations: 'simultaneous pairs, repeated handlers and cancellation on destruction',
    movingOverlap: 'transient sprite contacts, deferred effects and ghost filtering',
    acceleration: 'fixed-point acceleration, friction, controller steering and wall response',
    animation: 'image animation timing, stop, replacement and lifecycle',
    storedLocations: 'stored tile locations, null handling and map switches',
    tilesAfterKindChange: 'tile overlap dispatch after a live kind change',
    wallsAfterKindChange: 'wall hit dispatch after a live kind change',
    tileRegistrations: 'ordered tile handlers, shared sprite kinds and ghost filtering',
    tileContact: 'tile collection, stationary contact and ghost flags',
    tileEdits: 'tile image and wall edits, queries and per-map persistence'};
console.log(`Matched all ${frames.length} 160 × 120 SDL frames against pinned PXT. Compiled ${uf2.length} bytes of SAMD51 UF2 and qualified ${qualified[fixture]}.`);
