// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(15)
let phase = 0
let expired = 0
info.onCountdownEnd(() => {
    expired++
    if (expired === 1) {
        info.startCountdown(0.04)
    } else {
        scene.setBackgroundColor(7)
    }
})
info.startCountdown(1.02)

game.onUpdate(function () {
    const time = game.runtime()
    if (phase === 0 && time >= 20) {
        phase = 1
        info.changeCountdownBy(60)
    }
    if (phase === 1 && time >= 40) {
        phase = 2
        info.startCountdown(0.06)
    }
    if (phase === 2 && time >= 60) {
        phase = 3
        info.showCountdown(false)
        info.setScore(info.countdown())
    }
    if (phase === 3 && time >= 120) {
        phase = 4
        if (expired === 0 && info.score() === 0 && -1 < info.countdown() && info.countdown() !== 0 && Math.floor(info.countdown()) === -1 &&
            Math.ceil(info.countdown()) === 0 && Math.round(info.countdown()) === 0) {
            scene.setBackgroundColor(8)
        }
        info.showCountdown(true)
    }
    if (phase === 4 && time >= 140) {
        phase = 5
        info.stopCountdown()
    }
    if (phase === 5 && time >= 180) {
        phase = 6
        if (expired === 1 && info.countdown() === 0) {
            scene.setBackgroundColor(4)
        }
        info.startCountdown(0.04)
    }
})
