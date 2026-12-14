// SPDX-License-Identifier: BSD-3-Clause
namespace SpriteKind {
    export const Decoration = SpriteKind.create()
}

let player: Sprite = null
let total = 1
total -= 1
for (let outer = 0; outer < 8; outer++) {
    if (outer === 2) {
        continue
    }
    if (outer === 6) {
        break
    }
    total += outer
    for (let inner = 2; inner > 0; --inner) {
        if (inner === 1) {
            break
        }
        total++
    }
}

player = sprites.create(img`
    2 2 2 2
    2 1 1 2
    2 1 1 2
    2 2 2 2
`, SpriteKind.Player)
player.x = 20 + total
player.y = 30
const badge: Sprite = sprites.create(img`7`, SpriteKind.Decoration)
if (sprites.allOfKind(SpriteKind.Decoration).length == 1 && screen.width == 160 && screen.height != 0) {
    sprites.destroyAllSpritesOfKind(SpriteKind.Decoration)
    scene.setBackgroundColor(total === 18 ? 5 : 2)
}

controller.left.onEvent(ControllerButtonEvent.Pressed, function () {
    let count = 4
    let collected = 0
    while (count > 0) {
        count--
        if (count === 2) {
            continue
        }
        collected += count
    }
    while (false) {
        collected = 0
    }
    player.x += collected
    scene.setBackgroundColor(collected === 4 ? 7 : 2)
})

controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    let visits = 0
    do {
        ++visits
        if (visits === 1) {
            continue
        }
        visits *= 3
    } while (visits < 2)
    do {
        visits += 2
    } while (false)
    player.y += visits
    scene.setBackgroundColor(visits === 8 ? 8 : 2)
})

controller.right.onEvent(ControllerButtonEvent.Pressed, function () {
    let signed = -14
    signed %= 4
    const quotient = Math.idiv(-15, 4)
    const restricted = Math.min(8, Math.max(0, Math.abs(signed) - quotient))
    player.x = 20 + restricted
    const ok = signed === -2 && -17 % 5 === -2 && quotient === -3
    scene.setBackgroundColor(ok && restricted === 5 ? (true ? 4 : 15) : 2)
})

controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    const wrapped = Math.idiv(-2147483648, -1)
    const byZero = Math.idiv(10, 0)
    const matching = total === 18 ? wrapped === -2147483648 : false
    scene.setBackgroundColor(matching && byZero === 0 ? 6 : 2)
})
