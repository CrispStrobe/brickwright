// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {lowerArcadeProbe} from './lower.mjs';

const {output, replay} = await createGameplayReplay('verify-coordinate-closures.mjs');
const source = `
let marker = sprites.create(img\`77\`, SpriteKind.Player)
marker.setPosition(30, 40)
function paint(seed: number) {
    for (let x = 1; x < 4; x++) {
        const coordinate = (scale: number, mirror?: boolean) => Math.trunc((seed + x) * scale / (mirror ? 2 : 1))
        const lower = (n: number, doubled: boolean = true) => doubled ? n * 2 : n
        seed += 1
        marker.x += coordinate(x++)
        marker.y += coordinate(x, true) + lower(x, false) + lower(x)
    }
}
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    paint(2)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    paint(-3)
})
`;
const result = await replay('block-local-coordinate-closures', source, 12, {2: '+a', 3: '-a', 7: '+b', 8: '-b'});
assert.throws(() => lowerArcadeProbe(source.replace('coordinate(x++)', 'coordinate()')),
    /Expected an Arcade coordinate call with 1 to 2 arguments/);
assert.throws(() => lowerArcadeProbe(source.replace('marker.x += coordinate(x++)', 'const alias = coordinate')),
    /Call this local Arcade coordinate function directly/);
assert.throws(() => lowerArcadeProbe(source.replace('mirror ? 2 : 1', 'mirror === false ? 2 : 1')),
    /Use an optional Arcade Boolean only as a conditional expression test/);
assert.throws(() => lowerArcadeProbe(source.replace('Math.trunc((seed + x) * scale / (mirror ? 2 : 1))', 'coordinate(scale, mirror)')),
    /Use a supported numeric Math operation/);
await writeFile(join(output, 'receipt.json'), JSON.stringify({result}, null, 2) + '\n');
