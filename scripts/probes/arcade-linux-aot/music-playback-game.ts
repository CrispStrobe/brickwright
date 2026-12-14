// SPDX-License-Identifier: BSD-3-Clause
scene.setBackgroundColor(2)
music.play(music.melodyPlayable(music.baDing), music.PlaybackMode.UntilDone)
scene.setBackgroundColor(7)

controller.A.onEvent(ControllerButtonEvent.Pressed, () => {
    music.play(music.stringPlayable("C - C5 D", 300), music.PlaybackMode.LoopingInBackground)
    scene.setBackgroundColor(6)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, () => {
    music.stopAllSounds()
    music.setVolume(0)
    if (music.volume() === 0) {
        scene.setBackgroundColor(10)
    }
})
