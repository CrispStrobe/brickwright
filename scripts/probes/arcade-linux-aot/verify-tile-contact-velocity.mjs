// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-tile-contact-velocity.mjs');
const source = `const empty = img\`
    ....
    ....
    ....
    ....
\`
const gate = img\`
    5555
    5555
    5555
    5555
\`
const course = tiles.createTilemap(hex\`0a000300000000000000000000000000000100000000000000000000000000000000\`, img\`
    ..........
    ..........
    ..........
\`, [empty, gate], TileScale.Four)
tiles.setCurrentTilemap(course)
let runner = sprites.create(img\`2\`, SpriteKind.Player)
runner.setPosition(6, 6)
scene.onOverlapTile(SpriteKind.Player, gate, (actor, location) => {
    tiles.setTileAt(location, empty)
    actor.setVelocity(0, 0)
    actor.vy = 20
    controller.moveSprite(actor, 15, 0)
})
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { runner.vx = 40 })
`;
const result = await replay('tile-contact-retunes-motion', source, 21, {3: '+a', 5: '-a', 14: '+right', 19: '-right'});
await writeFile(join(output, 'receipt.json'), JSON.stringify(result, null, 2) + '\n');
