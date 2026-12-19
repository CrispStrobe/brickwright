// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-resumable-music.mjs');
const marker = `let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(10, 29)
`;
const startupSource = marker + `for (let index = 0; index < 2; index++) {
    let distance = 10 + index
    music.play(music.tonePlayable(440, 100), music.PlaybackMode.UntilDone)
    marker.x += distance
}
marker.y = 40
`;
const startup = await replay('startup-music-loop', startupSource, 18, {}, [0, 3, 7, 9, 13, 16, 17]);

const parallelSource = marker + `control.runInParallel(function () {
    let distance = 20
    music.play(music.tonePlayable(440, 100), music.PlaybackMode.UntilDone)
    marker.x += distance
})
control.runInParallel(function () {
    let distance = 13
    music.play(music.tonePlayable(880, 200), music.PlaybackMode.UntilDone)
    marker.y += distance
})
`;
const parallel = await replay('independent-music-waiters', parallelSource, 18, {}, [0, 3, 7, 9, 13, 16, 17]);

const original = await readFile(new URL('./tile-frame-dialog-game.ts', import.meta.url), 'utf8');
const mixedSource = original.replace('game.splash("Open the gate")\n    tiles.setTileAt(location, empty)',
    'tiles.setTileAt(location, empty)\n    game.splash("Open the gate")')
    .replace('game.onUpdate(function () {\n    marker.y = 29 + points\n})\n', '')
    .replace('    hero.vx = 450\n    marker.vx = 100', `    let distance = 3
    hero.x += distance
    marker.x += distance
    music.play(music.tonePlayable(440, 180), music.PlaybackMode.UntilDone)
    marker.y += distance * 10
    marker.x += points
`);
const mixed = await replay('tile-dialog-then-music', mixedSource, 30,
    {3: '+b', 4: '-b', 10: '+a', 11: '-a'}, [0, 5, 6, 8, 15, 17, 18, 24, 27, 29]);
const stopSource = marker + `control.runInParallel(function () {
    let horizontal = 20
    music.play(music.melodyPlayable(music.jumpUp), music.PlaybackMode.UntilDone)
    marker.x += horizontal
})
control.runInParallel(function () {
    let vertical = 13
    music.play(music.tonePlayable(880, 320), music.PlaybackMode.UntilDone)
    marker.y += vertical
})
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    music.stopAllSounds()
})
`;
const stopped = await replay('stop-two-music-waiters', stopSource, 21,
    {4: '+b', 5: '-b'}, [0, 2, 3, 10, 11, 14, 18, 20]);
const saturatedSource = marker + `music.play(music.stringPlayable("C D E F G A", 120), music.PlaybackMode.InBackground)
music.play(music.stringPlayable("D E F G A B", 120), music.PlaybackMode.InBackground)
music.play(music.stringPlayable("E F G A B C5", 120), music.PlaybackMode.InBackground)
music.play(music.stringPlayable("F G A B C5 D", 120), music.PlaybackMode.InBackground)
control.runInParallel(function () {
    music.play(music.stringPlayable("G A B C5 D E", 120), music.PlaybackMode.UntilDone)
    marker.x += 50
})
control.runInParallel(function () {
    pause(100)
    music.play(music.stringPlayable("A B C5 D E F", 120), music.PlaybackMode.InBackground)
})
`;
const saturated = await replay('melody-stack-releases-latest-waiter', saturatedSource, 82,
    {}, [0, 3, 10, 25, 55, 60, 70, 81]);
await writeFile(join(output, 'receipt.json'), JSON.stringify({startup, parallel, mixed, stopped, saturated}, null, 2) + '\n');
