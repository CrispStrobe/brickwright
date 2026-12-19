// SPDX-License-Identifier: BSD-3-Clause
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {readArcadeProbeProject} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-namespace-handlers.mjs');
async function verify (name, source, helpers, frames, edges) {
    const original = {
        'pxt.json': JSON.stringify({name, files: ['main.ts', ...Object.keys(helpers)], dependencies: {device: '*'}}),
        'main.ts': source,
        ...helpers
    };
    const project = await readArcadeProbeProject('pxt.json', key => original[key]);
    return replay(name, source, frames, edges, null, project, original);
}
const source = `
Life.draw(1, 2)
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    Life.install()
    Life.draw(1, 2)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    Life.draw(1, 2)
})
controller.left.onEvent(ControllerButtonEvent.Pressed, () => {
    Life.clear()
    Life.drawAndChangeHandler()
})
controller.right.onEvent(ControllerButtonEvent.Pressed, () => {
    Life.draw(3, 3)
})
`;
const helper = `
namespace Life {
    let updateHandler: (column: number, row: number) => void
    let generation = 2
    let shade = 4
    export function register(handler: (column: number, row: number) => void) {
        updateHandler = handler
    }
    export function clear() { updateHandler = undefined }
    function applyRules(column: number, row: number) {
        scene.setBackgroundColor(column * 2 + row)
    }
    function alternate(column: number, row: number) {
        scene.setBackgroundColor(column + row + 6)
    }
    export function draw(column: number, row: number) {
        (updateHandler || applyRules)(column, row)
    }
    export function install() {
        register((column, row) => {
            register(alternate)
            scene.setBackgroundColor(column + row + shade)
            shade++
        })
    }
    function changeHandler() {
        register(alternate)
        return generation++
    }
    export function drawAndChangeHandler() {
        (updateHandler || applyRules)(generation++, changeHandler())
    }
}
`;
const handler = await verify('namespace-handler-fallback-replacement-and-argument-order', source, {'life.ts': helper}, 30, {
    4: '+a', 5: '-a', 8: '+b', 9: '-b', 12: '+a', 13: '-a', 16: '+left', 17: '-left',
    20: '+right', 21: '-right'
});

const split = await verify('namespace-handler-slots-stay-private-across-files', `
Life.drawSecond()
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    Life.selectFirst((x, y) => { scene.setBackgroundColor(x + y + 6) })
    Life.drawFirst()
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => { Life.drawSecond() })
controller.right.onEvent(ControllerButtonEvent.Pressed, () => {
    Life.selectSecond((x, y) => { scene.setBackgroundColor(x + y + 10) })
    Life.drawSecond()
})
controller.left.onEvent(ControllerButtonEvent.Pressed, () => { Life.drawFirst() })
`, {'first.ts': `
namespace Life {
    let updateHandler: (x: number, y: number) => void
    function defaultColor(x: number, y: number) { scene.setBackgroundColor(x + y + 1) }
    export function selectFirst(handler: (x: number, y: number) => void) { updateHandler = handler }
    export function drawFirst() { (updateHandler || defaultColor)(1, 1) }
}
`, 'second.ts': `
namespace Life {
    let updateHandler: (x: number, y: number) => void
    function defaultColor(x: number, y: number) { scene.setBackgroundColor(x + y) }
    export function selectSecond(handler: (x: number, y: number) => void) { updateHandler = handler }
    export function drawSecond() { (updateHandler || defaultColor)(1, 1) }
}
`}, 24, {4: '+a', 5: '-a', 8: '+b', 9: '-b', 12: '+right', 13: '-right', 16: '+left', 17: '-left'});

const calendar = await replay('numeric-handlers-snapshot-callee-and-seven-arguments', `
scene.setBackgroundColor(8)
let marker = sprites.create(img\`7\`, SpriteKind.Player)
marker.setPosition(20, 45)
namespace Calendar {
    let saved: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void
    let index = 0
    function next(): number {
        index++
        return index
    }
    function named(a: number, b: number, c: number, d: number, e: number, f: number, g: number) {
        marker.y += a + b + c + d + e + f + g
    }
    function fallback(a: number, b: number, c: number, d: number, e: number, f: number, g: number) {
        marker.x += a * 10 + b + c + d + e + f + g
    }
    function installWhileReading(): number {
        saved = named
        return next()
    }
    function install(callback: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void) {
        saved = callback
    }
    export function relay(callback: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void) {
        install(callback)
    }
    export function emit() {
        index = 0;
        (saved || fallback)(next(), next(), next(), next(), next(), next(), installWhileReading())
    }
    export function one(callback: (n: number) => void) {
        callback(4)
    }
}
Calendar.emit()
controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    Calendar.emit()
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    Calendar.relay((a, b, c, d, e, f, g): void => {
        if (a === 1 && b === 2 && c === 3 && d === 4 && e === 5 && f === 6 && g === 7) {
            marker.x += 8
        }
    })
    Calendar.emit()
})
controller.right.onEvent(ControllerButtonEvent.Pressed, () => {
    Calendar.one((n) => { marker.x += n })
})
`, 24, {4: '+a', 5: '-a', 10: '+b', 11: '-b', 16: '+right', 17: '-right'});

await writeFile(join(output, 'receipt.json'), JSON.stringify({handler, split, calendar}, null, 2) + '\n');
