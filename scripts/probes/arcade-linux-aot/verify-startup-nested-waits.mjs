// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-startup-nested-waits.mjs');
const marker = `let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(10, 29)
`;
const timed = marker + `for (let index = 0; index < 3; index++) {
    let distance = 5 + index
    if (index === 1) {
        pause(100)
        distance += 5
    }
    marker.x += distance
}
marker.y = 40
`;
const pause = await replay('startup-nested-pause', timed, 16, {}, [0, 2, 4, 8, 10, 13, 15]);
const dialogs = marker + `if (true) {
    let distance = 3
    pause(40)
    game.splash("Step " + distance)
    marker.x += distance
    game.showLongText("Continue", DialogLayout.Bottom)
    marker.x += distance * 10
}
marker.y = 40
`;
const modal = await replay('startup-nested-dialogs', dialogs, 28,
    {8: '+a', 9: '-a', 19: '+a', 20: '-a'}, [0, 4, 6, 11, 13, 15, 23, 25, 27]);

const waiting = marker + `let ready = false
controller.B.onEvent(ControllerButtonEvent.Pressed, function () { ready = true })
for (let index = 0; index < 2; index++) {
    let distance = 5 + index
    pauseUntil(() => ready && distance === 5, 120)
    marker.x += distance
}
if (ready) {
    pauseUntil(() => ready)
    marker.y = 40
}
`;
const condition = await replay('startup-nested-condition', waiting, 22,
    {3: '+b', 4: '-b'}, [0, 1, 2, 7, 9, 15, 18, 21]);
await writeFile(join(output, 'receipt.json'), JSON.stringify({pause, modal, condition}, null, 2) + '\n');
