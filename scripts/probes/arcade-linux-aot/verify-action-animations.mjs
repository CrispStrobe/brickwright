// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-action-animations.mjs');
function verify (name, source, frames, edges) {
    const files = {
        'pxt.json': JSON.stringify({name, files: ['main.ts'], dependencies: {device: '*', animation: '*'}}),
        'main.ts': source
    };
    return replay(name, source, frames, edges, null, files);
}

const shared = await verify('legacy-actions-share-clock-and-keep-sprite-generations', `
enum ActionKind { Walking, Idle, Unknown }
let actor = sprites.create(img\`2\`)
actor.setPosition(36, 44)
let peer = sprites.create(img\`d\`)
peer.setPosition(116, 44)

animation.setAction(actor, ActionKind.Walking)
const walking = animation.createAnimation(ActionKind.Walking, 45)
walking.addAnimationFrame(img\`2 2 2\`)
walking.addAnimationFrame(img\`3 3 3\`)
walking.addAnimationFrame(img\`4 4 4\`)
const idle = animation.createAnimation(ActionKind.Idle, 65)
actor.setImage(idle.getImage())
idle.addAnimationFrame(img\`5 5\`)
idle.addAnimationFrame(img\`6 6\`)

animation.attachAnimation(actor, walking)
animation.attachAnimation(actor, walking)
animation.attachAnimation(peer, walking)
animation.attachAnimation(actor, idle)
animation.attachAnimation(peer, idle)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    animation.setAction(actor, ActionKind.Idle)
    animation.setAction(peer, ActionKind.Walking)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    animation.setAction(actor, ActionKind.Idle)
    animation.setAction(peer, ActionKind.Unknown)
})
controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    peer.destroy()
    peer = null
    peer = sprites.create(img\`7 7 7 7\`)
    peer.setPosition(116, 44)
    animation.setAction(peer, ActionKind.Walking)
    walking.setInterval(25)
    walking.addAnimationFrame(img\`8 8 8\`)
})
controller.right.onEvent(ControllerButtonEvent.Pressed, () => {
    animation.setAction(actor, ActionKind.Walking)
    animation.attachAnimation(peer, walking)
    scene.setBackgroundColor(walking.getAction() + walking.getInterval() - 22)
})
controller.up.onEvent(ControllerButtonEvent.Pressed, () => {
    animation.stopAnimation(animation.AnimationTypes.ImageAnimation, actor)
})
`, 38, {6: '+a', 7: '-a', 11: '+b', 12: '-b', 16: '+left', 17: '-left',
    22: '+right', 23: '-right', 28: '+up', 29: '-up'});

const mixedSource = modernFirst => `
let actor = sprites.create(img\`2\`)
actor.setPosition(60, 40)
${modernFirst ? 'animation.runImageAnimation(actor, [img`6`, img`7`], 40, true)' : ''}
const legacy = animation.createAnimation(1, 45)
legacy.addAnimationFrame(img\`3\`)
legacy.addAnimationFrame(img\`4\`)
animation.attachAnimation(actor, legacy)
animation.setAction(actor, 1)
${modernFirst ? '' : 'animation.runImageAnimation(actor, [img`6`, img`7`], 40, true)'}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    animation.stopAnimation(animation.AnimationTypes.ImageAnimation, actor)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    animation.setAction(actor, 1)
})
`;
const edges = {9: '+a', 10: '-a', 15: '+b', 16: '-b'};
const legacyFirst = await verify('legacy-dispatcher-before-modern', mixedSource(false), 22, edges);
const modernFirst = await verify('modern-dispatcher-before-legacy', mixedSource(true), 22, edges);

const suspended = await verify('legacy-action-clock-through-modal-pause', `
let actor = sprites.create(img\`2\`)
actor.setPosition(50, 23)
const legacy = animation.createAnimation(1, 45)
legacy.addAnimationFrame(img\`3 3\`)
legacy.addAnimationFrame(img\`4 4\`)
legacy.addAnimationFrame(img\`5 5\`)
animation.attachAnimation(actor, legacy)
animation.setAction(actor, 1)
controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    game.showLongText("Continue", DialogLayout.Bottom)
})
`, 34, {4: '+left', 5: '-left', 20: '+a', 21: '-a'});

await writeFile(join(output, 'receipt.json'), JSON.stringify({shared, legacyFirst, modernFirst, suspended}, null, 2) + '\n');
