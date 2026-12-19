// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {ARCADE_TEXT_SPEC, readArcadeProbeProject} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-arcade-text.mjs');
const source = `scene.setBackgroundColor(3)
sprites.onCreated(SpriteKind.Text, sprite => { scene.setBackgroundColor(15) })
let number = 0
let small: TextSprite = textsprite.create("Hi", 4, 1)
small.setMaxFontHeight(5)
small.setBorder(2, 8, 1)
small.setOutline(1, 2)
small.setIcon(img\`\n    . 7 .\n    7 9 7\n    . 7 .\n    . 7 .\n    7 . 7\n    . 7 .\n    . 7 .\n    7 . 7\n    . 7 .\n    7 . 7\n    . 7 .\n    . 7 .\n\`)
small.setPosition(45, 70)
let wide = textsprite.create("water 水\u0378")
wide.setOutline(2, 6)
wide.setPosition(95, 31)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    number += 1
    small.setText("Hi " + number)
    small.setIcon(null)
    wide.setMaxFontHeight(24)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    small.destroy()
    wide.setText("More 水")
})
`;
const files = {'main.ts': source, 'pxt.json': JSON.stringify({name: 'native-text-style',
    files: ['main.ts'], dependencies: {device: '*', 'arcade-text': ARCADE_TEXT_SPEC}})};
const fixture = await replay('text-style', source, 15, {3: '+a', 5: '-a', 9: '+b', 11: '-b'},
    [0, 3, 5, 9, 13], files);

const waveSource = `scene.setBackgroundColor(7)
let hero = sprites.create(img\`8\`, SpriteKind.Player)
hero.setPosition(80, 60)
let caption = textsprite.create("Wave 1", 1, 3)
let wave = 1
controller.moveSprite(hero, 50, 0)
scene.cameraFollowSprite(hero)
game.onUpdateInterval(180, () => {
    wave += 1
    caption.setText("Wave " + wave)
})
game.onUpdate(() => {
    caption.setPosition(scene.cameraProperty(CameraProperty.X), scene.cameraProperty(CameraProperty.Y) - 53)
})
`;
const wave = await replay('text-wave-camera', waveSource, 24, {3: '+right', 17: '-right'}, [0, 7, 11, 16, 20, 23],
    {...files, 'main.ts': waveSource});

const archive = process.env.BW_ARCADE_TEXT_ARCHIVE_PROJECT;
let original;
if (archive) {
    const authored = JSON.parse(await readFile(archive, 'utf8'));
    const project = await readArcadeProbeProject('pxt.json', key => {
        if (!Object.hasOwn(authored, key)) throw new Error('Missing archived file ' + key);
        return authored[key];
    });
    original = await replay('archive-text', project['main.ts'], 25, {4: '+right', 10: '-right'}, [0, 5, 9, 13, 20, 24],
        project, authored);
}
await writeFile(join(output, 'receipt.json'), JSON.stringify({fixture, wave, original}, null, 2) + '\n');
