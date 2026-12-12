# PIANO · compose, edit and play by ear

## A first phrase

1. In **Studio**, play **A S D**. Press **1** to hear the first note, then **Right** to hear the second.
2. Press **R**, **Space**, **R** to insert a rest before the second note and return to replacement mode. Press **4**, then **G** to give that slot a quarter-note G. The four entries are now C4, rest, G4 and E4.
3. Press **5** to hear the earlier D4 and **5** again to restore the change. Press **1**, **6**, **Right**, **Right**. The underline and the interval after the star identify the first three slots.
4. Press **7** to loop those slots. Change the tempo with **+** or **-** and stop with **Return**. Press **3** to hear the phrase without seeing the notes.
5. Try **A S**. The second entry should be silent. Use **Space** and then **G** to finish with one miss. Press **9** to retry, or **3** to go back. The original four entries and the selection are still there.
6. Press **6** to clear the selection, then **9** to append. **Return** now plays the complete tune. **0** clears it and **5** brings it back.

On the Electron keyboard, middle C is **C** and the first three pitches of the exercise are **C V B**. The note equivalent to the Studio **G** key is **M**. The [reference](../../examples/electron-starter/specs/graphics.md#piano) lists the controls and ranges.

## Cassette trials

On 10 December 2026 we observed the English image in ElkJS using the
[existing driver](../electron-starter-workflows-20261210/observe.cjs). We used
tape transport, keyboard input and visible frames. We compared the hashes of all
35 display checkpoints across two runs. Every pair matched. Timing below
refers to callbacks of this emulator. The experiment makes no claim about
hardware timing, sound synthesis or hidden state.

| Case | Checkpoints | What the display showed |
| --- | ---: | --- |
| piano-visibility | 7 | C V B added three notes. The display stayed byte-identical after O, after N M, and after P. A further C added one note. Switching off kept the preceding notation visible. |
| piano-register | 8 | C began on the ledger line below the stave at setting 2. Down lowered it to setting 1, where further Down presses left it. Four Up presses reached setting 4. More Up presses kept the high C at the same height. |
| piano-scroll | 6 | The first rapid 24-key sequence produced fewer than 24 visible marks. Single captures at this rate cannot establish the number of notes per stave. |
| piano-pace | 14 | Adding 46 callbacks after each tap gave 18 visible notes followed by one on a fresh stave at key 19. Key 36 gave 18 again, and key 48 gave 12. |

To repeat with local copies of the tools and media named by the driver, run from the repository root.

```sh
dir=validation/electron-starter-studio-20261210
out=$(mktemp -d)
node validation/electron-starter-workflows-20261210/observe.cjs \
  /path/to/elkjs /path/to/Intro_E.uef "$out" "$dir/piano-cases.json"
diff "$dir/piano-frames.json" "$out/frames.json"
```

## Checks on the new implementation

```sh
node --test tests/electron-starter-music.test.mjs tests/electron-starter-score.test.mjs
node --test tests/electron-starter-score-sdl.test.mjs
```

The rules exercise all 96 slots, refusal of a 97th entry, edits and recovery,
backwards selections, loop timing, ledger positions and pitch matching. SDL
tests drive the real keyboard loop in both languages. The standalone
`wasm32-brickwright` builds were also linked and exercised locally in the
worker with the 30-key JavaScript string `"ASD1\x89R R4G15516\x89\x897\r3AS G\b\tCM3Q"`.
Both runs reached the completion message and exited with status 0. Their
24 SOUND calls matched, including silence at the inserted rest.

The new player uses its own notation, rules and exercises. It has one voice,
one undo state and a 96-slot score held for the current visit. Ear practice
checks exact pitches and rests at the learner's speed. It gives no rhythm
grade. The octave digit disambiguates pitches above B5.
