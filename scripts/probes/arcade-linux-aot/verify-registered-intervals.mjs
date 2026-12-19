// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-registered-intervals.mjs');
const order = await replay('periodic-registration-order', `
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(20, 40)
let stamp = 0

namespace Sequence {
    function installBefore() {
        game.onUpdateInterval(200, count)
    }
    function count() {
        stamp = stamp * 2 + 1
    }
    export function install() {
        installBefore()
    }
}
game.onUpdateInterval(200, () => { stamp = 1 })
Sequence.install()
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    Sequence.install()
    Sequence.install()
})
game.onUpdate(() => { marker.x = 20 + stamp })
`, 30, {4: '+a', 5: '-a'});

const appended = await replay('periodic-registration-from-handler', `
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(20, 40)
let first = true

function extra() {
    marker.x += 3
}
function start() {
    if (first) {
        first = false
        game.onUpdateInterval(120, extra)
        marker.y += 8
    }
}
game.onUpdateInterval(200, start)
`, 24);

const suspended = await replay('named-periodic-continuation', `
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(12, 35)
let armed = false
let continued = false

function ring() {
    if (armed) {
        armed = false
        music.playTone(300, 90)
        marker.x += 8
        continued = true
    }
}
function next() {
    if (continued) {
        marker.y += 10
        continued = false
    }
}
game.onUpdateInterval(200, ring)
game.onUpdateInterval(200, next)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => { armed = true })
`, 25, {4: '+a', 5: '-a'}, [0, 3, 5, 6, 8, 18, 19, 21, 24]);

await writeFile(join(output, 'receipt.json'), JSON.stringify({order, appended, suspended}, null, 2) + '\n');
