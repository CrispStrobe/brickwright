// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay, replayTimeline} = await createGameplayReplay('verify-particles.mjs');

const proofs = [];
const dialogSteps = [
    ...Array(5).fill('wait=20'), '+b@10', '-b@20', ...Array(6).fill('wait=20'),
    '+a@20', '-a@20', ...Array(8).fill('wait=20')
];
// B opens a new scene between gameplay frames. A is pressed after the
// 250 ms modal frame and is processed on the modal's next update at 270 ms.
const dialogEvents = {110: '+b', 130: '-b', 250: '+a', 270: '-a'};
const showDialog = `
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    game.splash("Ready?")
})
`;
for (const [name, beforeDialog] of [
    ['starfield-through-dialog', ''],
    ['disabled-starfield-through-dialog', 'particles.disableAll()']
]) {
    const source = `scene.setBackgroundColor(8)
effects.starField.startScreenEffect()
${beforeDialog}
${showDialog}`;
    proofs.push(await replayTimeline(name, source, dialogSteps, dialogEvents));
}
const lateStartSteps = [
    ...Array(4).fill('wait=20'), '+b@20', '-b@20', ...Array(8).fill('wait=20')
];
proofs.push(await replayTimeline('late-start-starfield', `
scene.setBackgroundColor(8)
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    effects.starField.startScreenEffect()
})
`, lateStartSteps, {100: '+b', 120: '-b'}));

for (const effect of ['starField', 'confetti', 'hearts', 'smiles', 'blizzard', 'bubbles', 'clouds']) {
    proofs.push(await replay(effect, `
        scene.setBackgroundColor(8)
        effects.${effect}.startScreenEffect(160, 50)
    `, 15));
}
const actorSetup = `
    scene.setBackgroundColor(8)
    const actor = sprites.create(img\`
        2 2 2 2 2 2
        2 5 5 5 5 2
        2 5 5 5 5 2
        2 5 5 5 5 2
        2 5 5 5 5 2
        2 2 2 2 2 2
    \`, SpriteKind.Player)
`;
for (const effect of ['spray', 'trail', 'fountain', 'warmRadial', 'coolRadial', 'halo', 'rings', 'fire', 'ashes', 'disintegrate']) {
    proofs.push(await replay(effect, actorSetup + `actor.startEffect(effects.${effect}, 160)`, 15));
}
for (const [name, destroy] of [
    ['member-destroy', 'actor.destroy(effects.fire, 100)'],
    ['namespace-destroy', 'sprites.destroy(actor, effects.ashes, 100)'],
    ['kind-destroy', 'sprites.destroyAllSpritesOfKind(SpriteKind.Player, effects.disintegrate, 100)']
]) {
    proofs.push(await replay(name, actorSetup + `
        sprites.onDestroyed(SpriteKind.Player, (sprite) => {
            scene.setBackgroundColor(12)
        })
        ${destroy}
        actor.destroy()
    `, 16));
}
proofs.push(await replay('screen-end', `
    scene.setBackgroundColor(8)
    effects.starField.startScreenEffect(900, 50)
    effects.starField.startScreenEffect(150, 4)
    controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
        effects.starField.endScreenEffect()
    })
`, 15, {4: '+a', 5: '-a'}));
proofs.push(await replay('particle-controls', actorSetup + `
    actor.startEffect(effects.spray)
    controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
        particles.disableAll()
    })
    controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
        particles.clearAll()
    })
    controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
        particles.enableAll()
    })
    controller.right.onEvent(ControllerButtonEvent.Pressed, () => {
        effects.clearParticles(actor)
    })
`, 18, {4: '+a', 5: '-a', 7: '+b', 8: '-b', 10: '+left', 11: '-left', 13: '+right', 14: '-right'}));
await writeFile(join(output, 'receipt.json'), JSON.stringify({proofs}, null, 2) + '\n');
console.log(`${proofs.length} particle fixtures and ${proofs.reduce((sum, proof) => sum + proof.frames.length, 0)} RGB frames matched`);
