// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-startup-timing.mjs');
const instrument = Buffer.alloc(28);
instrument[0] = 3;
instrument.writeUInt16LE(1024, 5);
instrument.writeUInt16LE(1024, 9);
instrument[27] = 4;
const chord = Buffer.from([0, 0, 2, 0, 1, 13]);
const song = Buffer.concat([Buffer.from([0, 120, 0, 1, 4, 1, 1, 0, 0, 28, 0]), instrument,
    Buffer.from([chord.length, 0]), chord]).toString('hex');
const play = mode => `music.play(music.createSong(hex\`${song}\`), music.PlaybackMode.${mode})`;
const scene = `
scene.setBackgroundColor(8)
const marker = sprites.create(img\`3 3\`, SpriteKind.Player)
marker.x = 20
game.onUpdateInterval(35, () => { marker.x += 1 })
`;
const afterSong = `
game.onUpdateInterval(35, () => { marker.y += 6 })
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { scene.setBackgroundColor(7) })
`;
const proofs = [
    await replay('background-song-startup', scene + play('InBackground') + '\n' + afterSong,
        9, {2: '+a', 3: '-a'}),
    await replay('chained-background-songs', scene + play('LoopingInBackground') + '\n' +
        play('InBackground') + '\n' + afterSong, 9, {2: '+a', 3: '-a'}),
    await replay('background-song-after-pause', scene + 'pause(40)\n' +
        play('LoopingInBackground') + '\n' + afterSong, 9, {5: '+a', 6: '-a'}),
    await replay('startup-wait-for-button', scene + `
pauseUntil(() => controller.anyButton.isPressed())
marker.y += 10
scene.setBackgroundColor(7)
`, 9, {2: '+a', 4: '-a'}, [0, 1, 3, 4, 5, 6, 8]),
    await replay('startup-wait-timeout', scene + `
pauseUntil(function () { return false }, 40)
marker.y += 10
scene.setBackgroundColor(7)
`, 9, {}, [0, 1, 3, 4, 5, 6, 8]),
    await replay('startup-wait-already-true', scene + `
pauseUntil(() => true)
marker.y += 10
scene.setBackgroundColor(7)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { marker.y += 4 })
`, 9, {2: '+a', 3: '-a'})
];
await writeFile(join(output, 'receipt.json'), JSON.stringify({proofs}, null, 2) + '\n');
console.log(`${proofs.length} fixtures, ${proofs.reduce((sum, proof) => sum + proof.frames.length, 0)} RGB frames and sprite positions matched`);
