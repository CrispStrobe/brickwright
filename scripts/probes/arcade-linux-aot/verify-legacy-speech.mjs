// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const identities = new Map();
const {output, replay} = await createGameplayReplay('verify-legacy-speech.mjs', {
    compareSprites (native, original, name, index) {
        if (native.dialogBounds) return;
        if (!identities.has(name)) identities.set(name, new Map());
        const pairs = identities.get(name);
        native.sprites.forEach((sprite, position) => {
            const expected = original.sprites[position];
            const [width, height] = expected.image.split(':')[0].split('x').map(Number);
            assert.deepEqual(
                [sprite.width, sprite.height, sprite.z, sprite.ghost, sprite.relative],
                [width, height, expected.z, Boolean(expected.flags & (1 << 12)), Boolean(expected.flags & (1 << 9))],
                `${name} sprite ${position} at frame ${index}`);
            if (!pairs.has(expected.id)) {
                assert.ok(![...pairs.values()].includes(sprite.generation), `${name} reused a sprite identity at frame ${index}`);
                pairs.set(expected.id, sprite.generation);
            } else {
                assert.equal(sprite.generation, pairs.get(expected.id), `${name} replaced a live sprite at frame ${index}`);
            }
        });
    }
});

const lifecycle = await replay('legacy-speech-lifecycle', `
scene.setBackgroundColor(8)
const actor = sprites.create(img\`55\`, SpriteKind.Player)
actor.setPosition(80, 60)
actor.say("Hello!")
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    actor.say("Hello!")
    actor.setPosition(3, 5)
    actor.z = 4
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    actor.say("Two\\nlines", 430, 1, 7)
})
controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    actor.sayText("Modern")
})
controller.right.onEvent(ControllerButtonEvent.Pressed, () => {
    actor.say("Legacy")
})
controller.up.onEvent(ControllerButtonEvent.Pressed, () => {
    actor.say("")
})
controller.down.onEvent(ControllerButtonEvent.Pressed, () => {
    actor.say("Gone")
    actor.destroy()
})
`, 63, {4: '+a', 6: '-a', 8: '+b', 10: '-b', 34: '+left', 36: '-left',
    41: '+right', 43: '-right', 48: '+up', 50: '-up', 54: '+down', 57: '-down'},
[0, 3, 5, 9, 15, 27, 31, 35, 42, 49, 55, 62]);

const scrolling = await replay('legacy-speech-scroll', `
scene.setBackgroundColor(8)
const actor = sprites.create(img\`5555\`, SpriteKind.Player)
actor.setPosition(80, 70)
actor.say("Scrolling letters ABCDEFG; wrapping back to the start.", 2400)
`, 131, {}, [0, 1, 18, 30, 48, 65, 81, 103, 113, 121, 130]);

const camera = await replay('legacy-speech-camera', `
scene.setBackgroundColor(8)
const actor = sprites.create(img\`55\`, SpriteKind.Player)
actor.setPosition(95, 50)
actor.say("World")
const hud = sprites.create(img\`77\`, SpriteKind.Player)
hud.setPosition(85, 100)
hud.setFlag(SpriteFlag.RelativeToCamera, true)
hud.say("HUD")
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.centerCameraAt(95, 50)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    scene.centerCameraAt(70, 65)
})
`, 24, {5: '+a', 7: '-a', 14: '+b', 17: '-b'}, [0, 4, 6, 11, 15, 23]);

const modal = await replay('legacy-speech-modal', `
scene.setBackgroundColor(8)
const actor = sprites.create(img\`55\`, SpriteKind.Player)
actor.setPosition(80, 35)
actor.say("Above the dialog", 420)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    game.showLongText("Continue", DialogLayout.Bottom)
})
`, 30, {6: '+a', 8: '-a'}, [0, 2, 4, 11, 14, 18, 19, 20, 21, 22, 25, 29]);

await writeFile(join(output, 'receipt.json'), JSON.stringify({lifecycle, scrolling, camera, modal}, null, 2) + '\n');
