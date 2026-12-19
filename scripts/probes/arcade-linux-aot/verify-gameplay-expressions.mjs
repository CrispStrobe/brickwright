// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-gameplay-expressions.mjs');

const proofs = [
    await replay('fractional-coordinates', `
        scene.setBackgroundColor(8)
        const actor = sprites.create(img\`2 2 2\`, SpriteKind.Player)
        const marker = sprites.create(img\`5 5\`, SpriteKind.Food)
        actor.setPosition(20.5, 37.25)
        marker.setPosition(actor.right + 4.25, actor.y + actor.height / 2)
        actor.setVelocity(4.5, -2.25)
        controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
            actor.vx += 2.5
            actor.vy -= 1.25
            actor.left += 3.125
            marker.top = actor.bottom + 5.5
        })
        controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
            actor.setPosition(-2.123, 15.375)
            actor.setVelocity(0, 0)
            scene.centerCameraAt(actor.x + 82, 61.5)
            marker.x = actor.right + 9.5
        })
        game.onUpdate(() => {
            if (actor.x > 23.75) scene.setBackgroundColor(6)
            else if (actor.left < 0) scene.setBackgroundColor(13)
            else scene.setBackgroundColor(8)
        })
    `, 15, {3: '+a', 4: '-a', 9: '+b', 10: '-b'}),
    await replay('rounding-and-coercion', `
        scene.setBackgroundColor(8)
        const actor = sprites.create(img\`2 2\`, SpriteKind.Player)
        actor.setPosition(44.25, 30)
        controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
            actor.x = Math.round(actor.x + 0.25)
            actor.y = (scene.screenWidth() / 3) | 0
        })
        controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
            actor.y = Math.floor(actor.x / 2.5)
            actor.x = Math.ceil(8.125 * 4)
        })
    `, 11, {2: '+a', 3: '-a', 6: '+b', 7: '-b'}),
    await replay('probability-and-short-circuit', `
        scene.setBackgroundColor(8)
        const actor = sprites.create(img\`7 7\`, SpriteKind.Player)
        game.onUpdate(() => {
            if (Math.percentChance(0) || !Math.percentChance(100)) scene.setBackgroundColor(2)
            else if (Math.percentChance(40.5)) scene.setBackgroundColor(5)
            else scene.setBackgroundColor(6)
            actor.x = Math.constrain(randint(0, 160), 12, 144)
            if (controller.A.isPressed()) actor.x = Math.constrain(40, 30, 10)
        })
    `, 15, {7: '+a', 8: '-a'})
];

const walls = await readFile(new URL('./tile-wall-response-game.ts', import.meta.url), 'utf8');
proofs.push(await replay('directional-wall-queries', walls + `
    game.onUpdate(() => {
        if (vertical.isHittingTile(CollisionDirection.Bottom)) scene.setBackgroundColor(13)
        else if (horizontal.isHittingTile(CollisionDirection.Right)) scene.setBackgroundColor(3)
        else scene.setBackgroundColor(15)
    })
`, 15));
// Compare the queued and settled states outside the completion boundaries.
// The two clocks can resume a music waiter on adjacent frames.
proofs.push(await replay('queued-music-button', `
    scene.setBackgroundColor(8)
    const actor = sprites.create(img\`2 2\`, SpriteKind.Player)
    controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
        actor.x += 8
        music.play(music.melodyPlayable(music.jumpUp), music.PlaybackMode.UntilDone)
        actor.y += 4
    })
    controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
        scene.setBackgroundColor(7)
    })
`, 72, {1: '+a', 2: '-a', 3: '+a', 4: '-a', 5: '+b', 6: '-b'},
[0, 1, 2, 3, 4, 5, 6, 8, 12, 16, 36, 42, 57, 70, 71]));
await writeFile(join(output, 'receipt.json'), JSON.stringify({proofs}, null, 2) + '\n');
console.log(`${proofs.length} gameplay expression fixtures and ${proofs.reduce((sum, proof) => sum + proof.frames.length, 0)} RGB frames matched`);
