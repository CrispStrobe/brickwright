// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-frame-music.mjs');
const setup = `let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(10, 29)
let armed = false
let done = false
controller.B.onEvent(ControllerButtonEvent.Pressed, function () { armed = true })
`;

const fixture = (register, afterScore = '') => setup + `${register}function () {
    if (armed) {
        armed = false
        let distance = 3
        marker.x += distance
        music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
        ${afterScore}
        marker.x += distance * 10
        done = true
    }
})
game.onUpdate(function () {
    if (done) marker.y = 40
})
`;
const edges = {3: '+b', 4: '-b'};
const samples = [0, 5, 6, 9, 11, 15, 17, 19];
const update = await replay('frame-update-music', fixture('game.onUpdate('), 20, edges, samples);
const interval = await replay('frame-interval-music', fixture('game.onUpdateInterval(20, '), 20, edges, samples);
const modal = await replay('frame-music-then-dialog', fixture('game.onUpdate(', 'game.splash("Continue")'), 31,
    {...edges, 21: '+a', 22: '-a'}, [0, 5, 9, 15, 17, 19, 26, 28, 30]);
const independentSource = setup + `control.runInParallel(function () {
    pause(120)
    marker.y += 15
})
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    music.stopAllSounds()
})
game.onUpdate(function () {
    if (armed) {
        armed = false
        marker.vx = 100
        music.play(music.tonePlayable(440, 200), music.PlaybackMode.UntilDone)
        marker.vx = 0
        marker.x += 30
    }
})
`;
const independent = await replay('frame-music-independent-scripts', independentSource, 20,
    {...edges, 7: '+a', 8: '-a'}, [0, 5, 6, 9, 11, 15, 17, 19]);
await writeFile(join(output, 'receipt.json'), JSON.stringify({update, interval, modal, independent}, null, 2) + '\n');
