// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';

const {output, replay} = await createGameplayReplay('verify-sprite-images.mjs');
const aliases = await replay('sprite-image-aliases-and-clones', [
    'const art = img`2222\n2222`',
    'let left = sprites.create(art, SpriteKind.Player)',
    'let right = sprites.create(art, SpriteKind.Player)',
    'function fresh() { return img`2222\n2222` }',
    'let separate = sprites.create(fresh(), SpriteKind.Food)',
    'let extra = sprites.create(fresh(), SpriteKind.Food)',
    'left.setPosition(20, 40)',
    'right.setPosition(65, 40)',
    'separate.setPosition(105, 40)',
    'extra.setPosition(130, 40)',
    'controller.A.onEvent(ControllerButtonEvent.Pressed, () => {',
    '    left.image.setPixel(0, 0, 5)',
    '    if (right.image.getPixel(0, 0) === 5 && art.getPixel(0, 0) === 5 && separate.image.getPixel(0, 0) === 2) {',
    '        scene.setBackgroundColor(9)',
    '    }',
    '})',
    'controller.B.onEvent(ControllerButtonEvent.Pressed, () => {',
    '    const copy = right.image.clone()',
    '    copy.replace(2, 6)',
    '    right.setImage(copy)',
    '    separate.image.fill(3)',
    '})'
].join('\n'), 16, {4: '+a', 5: '-a', 9: '+b', 10: '-b'});

const retained = await replay('sprite-image-lifetime-across-a-wait', [
    'let art = image.create(4, 4)',
    'art.fill(7)',
    'let actor = sprites.create(art, SpriteKind.Player)',
    'let target = sprites.create(img`22`, SpriteKind.Food)',
    'actor.setPosition(40, 40)',
    'target.setPosition(100, 40)',
    'controller.A.onEvent(ControllerButtonEvent.Pressed, () => {',
    '    const detached = actor.image',
    '    actor.setImage(img`88\n88`)',
    '    actor.destroy()',
    '    art = image.create(2, 2)',
    '    pause(100)',
    '    detached.replace(7, 5)',
    '    target.setImage(detached)',
    '})'
].join('\n'), 17, {4: '+a', 5: '-a'}, [0, 3, 5, 6, 7, 9, 10, 12, 16]);

const captured = await replay('captured-sprite-image', [
    'let actor = sprites.create(img`22\n22`, SpriteKind.Player)',
    'actor.setPosition(40, 40)',
    'function install(owner: Sprite) {',
    '    let ink = 4',
    '    game.onUpdateInterval(60, () => {',
    '        const bitmap = owner.image.clone()',
    '        bitmap.fill(ink)',
    '        owner.setImage(bitmap)',
    '        ink += 1',
    '    })',
    '}',
    'install(actor)'
].join('\n'), 14);

const gallerySource = [
    'let left = sprites.create(assets.image`Scout ship`, SpriteKind.Player)',
    'let right = sprites.create(assets.image`Scout ship`, SpriteKind.Food)',
    'left.setPosition(20, 40)',
    'right.setPosition(60, 40)',
    'controller.A.onEvent(ControllerButtonEvent.Pressed, () => { left.image.fill(4) })'
].join('\n');
const galleryName = 'sprite-image-project-gallery';
const galleryFiles = {
    'pxt.json': JSON.stringify({name: galleryName, files: ['main.ts', 'images.g.jres'], dependencies: {device: '*'}}),
    'main.ts': gallerySource,
    'images.g.jres': await readFile(new URL('./project-images/images.g.jres', import.meta.url), 'utf8')
};
const gallery = await replay(galleryName, gallerySource, 12, {4: '+a', 5: '-a'}, null, galleryFiles);

const blits = await replay('sprite-image-blits-and-clipping', [
    'let left = sprites.create(img`7777\n7777\n7777`, SpriteKind.Player)',
    'let right = sprites.create(img`7777\n7777\n7777`, SpriteKind.Player)',
    'let remote = sprites.create(img`207\n030`, SpriteKind.Food)',
    'left.setPosition(20, 40)',
    'right.setPosition(65, 40)',
    'remote.setPosition(110, 40)',
    'controller.A.onEvent(ControllerButtonEvent.Pressed, () => {',
    '    const img = remote.image',
    '    left.image.drawImage(img, -1, 1)',
    '    right.image.drawTransparentImage(img, -1, 1)',
    '    right.image.drawTransparentImage(remote.image, 3, -1)',
    '})',
    'controller.B.onEvent(ControllerButtonEvent.Pressed, () => {',
    '    right.image.drawTransparentImage(right.image, 1, 0)',
    '    left.image.drawImage(left.image, 1, 1)',
    '    remote.image.drawImage(right.image, 1000000, -1000000)',
    '})'
].join('\n'), 16, {4: '+a', 5: '-a', 9: '+b', 10: '-b'});

await writeFile(join(output, 'receipt.json'), JSON.stringify({aliases, retained, captured, gallery, blits}, null, 2) + '\n');
