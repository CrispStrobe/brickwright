// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildArcadeProbe} from './build.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay, host} = await createGameplayReplay('verify-startup-music-overlap.mjs');
const setup = `let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(10, 29)
controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    game.splash("Continue")
    marker.x += 3
})
`;
const score = 'music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)';
const directSource = setup + `${score}
marker.x += 20
game.showLongText("Startup continued", DialogLayout.Bottom)
marker.y += 14
`;
const direct = await replay('startup-music-opens-dialog', directSource, 32,
    {4: '+left', 5: '-left', 18: '+down', 19: '-down', 25: '+a', 26: '-a'},
    [0, 5, 7, 13, 15, 17, 21, 23, 28, 31]);

const loop = setup + `for (let index = 0; index < 2; index++) {
    let distance = 10 + index
    if (index === 0) { ${score} }
    marker.x += distance
}
`;
const scoped = await replay('startup-music-loop-under-dialog', loop + 'marker.y += 14\n', 29,
    {4: '+left', 5: '-left', 21: '+a', 22: '-a'}, [0, 6, 8, 13, 15, 18, 24, 28]);

// The SDL host keeps the original scene through a modal. Effects that
// depend on the current scene wait until that scene is restored.
const guarded = await buildArcadeProbe(loop + 'scene.centerCameraAt(80, 60)\nmarker.y += 14\n',
    join(output, 'guarded'), 'startup-music-scene-effect.ts', null, host);
const commands = Array.from({length: 28}, (_, index) =>
    ({3: '+left@20', 4: '-left@20', 20: '+a@20', 21: '-a@20'})[index] || 'wait=20');
const trace = execFileSync(guarded.elfPath, ['--probe', guarded.work, ...commands],
    {env: {...process.env, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'}, encoding: 'utf8', timeout: 5000})
    .trim().split('\n').map(line => JSON.parse(line));
assert.equal(trace[15].dialog, 'splash');
assert.equal(trace[15].sprites[0].x, 31, 'the loop itself completes beneath the prompt');
assert.equal(trace[15].sprites[0].y, 29, 'later scene-dependent startup code is pending');
assert.deepEqual([trace.at(-1).sprites[0].x, trace.at(-1).sprites[0].y], [34, 43]);
await writeFile(join(output, 'receipt.json'), JSON.stringify({direct, scoped, guarded: trace}, null, 2) + '\n');
