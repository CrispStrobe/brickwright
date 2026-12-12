# DODGEMS on the cassette • boards 5–6 and the timing of a turn

[Input sequences](cases.json) · [Screen hashes](frames.json) · [Checker](check.mjs) · [Earlier boards](../../electron-starter-field-20261210/README.md)

On 10 December 2026 we drove the archived English cassette in ElkJS.
The driver used key events and watched the display. Each run starts
from a fresh load. Timings count emulator timer callbacks. They are
specific to this image and emulator.

## Does the rival anticipate the next turn?

We placed the red car at the right crossing while purple approached
the top crossing on board 2. Lane 1 is the outside. Both cars could
reach lane 1 or 2. At the right crossing X takes red out and Z takes
it in. We tested three choices at each of two speeds of approach.

All six drives share the same route through board 1. Count from the
last key release before the 330-callback wait. Hold X from 330. Add
Space at 498 or 510 and keep it down. At 720 keep holding X, release
X, or replace it with Z. Compare displays at 720, 767, 775 and 789.
Within each group of three the first two full displays are identical.

| Space from | Steering from 720 | Red / purple lanes at 767 | At 775 | At 789 |
| ---: | --- | --- | --- | --- |
| 498 | X | 2 / 1 | 1 / 1 | 1 / 1 |
| 498 | None | 2 / 1 | 2 / 2 | 2 / 2 |
| 498 | Z | 2 / 1 | 3 / 2 | 3 / 2 |
| 510 | X | 2 / 1 | 2 / 2 | 1 / 2 |
| 510 | None | 2 / 1 | 2 / 2 | 2 / 2 |
| 510 | Z | 2 / 1 | 2 / 2 | 3 / 2 |

When both vehicles cross in the same sampled interval, purple stays
outside only when red takes that lane. Delaying Space by 12 callbacks
leaves red one movement behind. Purple now turns inward even with X
held steadily and red about to take the outer lane. This contradicts
a rival that always chooses the player's next reachable lane by
extrapolating held steering. At this junction the simpler explanation
is a response to the lane reached by the time of the decision.
The [earlier board 2 observation](../../electron-starter-field-20261210/README.md#does-the-rival-copy-the-key)
at a different crossing shows why that explanation cannot be generalised
to every decision. The tests leave other prediction and routing rules open.

## Board 5

In `b5-coast`, the final stretch on board 4 shows 997 points. With
controls released, the next checkpoint shows 1,000 and a 5 in the centre.
The score and board were read visually. The checker measures the cars
from the same 640 × 512 displays, skipping the blank redraw.

| Vehicle | Checkpoints | Callback span after releasing X and Space | Vertical stretch | Elapsed |
| --- | --- | --- | --- | ---: |
| Purple | 3 → 5 | 213 → 267 | x=560, y=403 → 163 | 54 |
| Red | 4 → 6 | 251 → 381 | x=44, y=475 → 235 | 130 |

Over 240 pixels, purple averaged **2.41 times** red's coasting speed
(130 / 54). The corresponding board 4 measurement was 2.02. These are
averages over selected intervals, with rounding at the endpoints.

## Board 6 and a near miss

The last two drives share every input through board 5. At callback
180 after the final Space release in that drive, we read 1,254 on
board 6. In `b6-coast`, purple travelled 280 pixels up the right side
from y=391 to 111 in 54 callbacks (194 → 248). Red took 154 callbacks
for 280 pixels up the left, from y=435 to 155 (258 → 412). This gives
a sampled speed ratio of **2.85**.

The next observation is specific to the displayed encounter. In both
runs the display at callback 310 is identical. In `b6-coast`, both cars have
x=44 at callbacks 361 and 372. Their y positions change from 245 / 195
to 225 / 251 (red / purple), exchanging order on that straight.
They are still moving at 412 and 530. In `b6-pulse` we press Space at
310 and release it at 316. The cars then overlap, the background
flashes at 373 and both colour centres stay fixed through 412. Those
last centres measure overlapping shapes, so they cannot establish
precise contact coordinates. The pair shows a timing-sensitive outcome.
It does not establish collision thresholds. Our own Courier treats a
head-on exchange of cells as a crash.

## Repeat the nine drives

Use an authorised local copy of the image and the
[pinned emulator and ROMs](../../electron-starter-workflows-20261210/README.md#repeat-the-historical-observations-separately).
From the repository root, allow 56 MiB for the local displays.

```sh
dir=validation/electron-starter-followup-20261210/driving
out=$(mktemp -d)
node validation/electron-starter-workflows-20261210/observe.cjs \
    /path/to/elkjs /path/to/Intro_E.uef "$out" "$dir/cases.json"
node "$dir/check.mjs" "$out"
```

All 44 checkpoints passed. The repository contains only input events,
measurements and digests from these trials. The original media and
displays stay local.
