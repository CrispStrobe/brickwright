# Four Electron Starter activities for BASIC II

These are eight standalone MODE 1 ports of Brickwright's own teaching
programs. Each one fits beside the 20 KiB screen on a 32 KiB Acorn
Electron with PAGE at 3584. To try a listing, start in MODE 6, type
`NEW`, enter the numbered lines in order with their original case, then
type `RUN`. A paste facility must send one line at a time. The space
after each line number was omitted to save RAM. The German listings use
ae, oe, ue and ss for the Electron's character set.

| English | Deutsch | First action | Explore further |
| --- | --- | --- | --- |
| [MESSAGE](message.bas) | [Seitenwechsel](de-message.bas) | Space turns the tape to side B. B goes back. | L opens the recorder. Turn with Space, play with P and stop with S. Try to cue each activity. |
| [BYE](bye.bas) | [Abschied](de-bye.bas) | N cycles through four programming ideas. | L opens the workshop. E edits the message. S steps, R runs, U undoes or redoes the change. Return plays the finale. |
| [CLOCK](clock.bas) | [Uhr](de-clock.bas) | Return starts at noon. 1, 2 and 3 select hands, digits or both. | L opens six challenges. Try the arrow keys, H for a hint and Return to check. |
| [BIORHYTHMS](biorhythms.bas) | [Sinuskurven](de-biorhythms.bas) | Return uses 1 January to 29 February 2000. | H explains the crossings. Space returns to the plot. 1–3 isolate one wave and 0 shows all. |

Press Q to finish. The references to other activities in the lessons are
suggestions for separate projects. There is no INTRO launcher in this set.

## Rebuild

From the repository root with the pinned CrispBASIC submodule available,
use a new output directory for each invocation.

```sh
node --test test/electron-memory.test.mjs
node scripts/probe-electron-basic-ii.mjs --out basic-ii-text
node scripts/probe-electron-basic-ii.mjs --elkjs /path/to/elkjs --out basic-ii-checked
```

The first export writes the same eight numbered ASCII files as this
directory. The optional [emulator setup](../../docs/ELECTRON-MEMORY.md#reproduction)
also runs the activities, checks their language-specific responses and
writes the corresponding tokenized BASIC programs as `.bbc` files. Those
contain just the bytes from PAGE to TOP, including the CR FF end marker.
Loading a raw program requires a host that accepts tokenized files or
an appropriate filing system. No disk or tape container is included.
Add `--activity clock` to test just one pair.

The [adapter](../../scripts/lib/electron-basic-ii.mjs) targets these four
specific slim programs. Edit their upstream BASIC and regenerate the ports
together when updating the samples. The source check compares each checked-in
listing against the current generator. See the [measurements](../../docs/ELECTRON-MEMORY.md#four-standalone-ports)
for timing, headroom and the limits of the test.
