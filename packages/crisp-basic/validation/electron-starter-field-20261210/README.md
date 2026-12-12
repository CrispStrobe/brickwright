# Four boards, 29 firing heights and ten credited landings

[Activity guide](../../examples/electron-starter/README.md) ·
[Inputs](cases.json) · [Display digests](frames.json) ·
[Earlier 90 runs](../electron-starter-lab-20261210/README.md)

On 10 December 2026 we replayed 54 new trials on the archived English
Introductory Cassette in ElkJS. All 280 display checkpoints matched on
a fresh combined replay. There are 251 distinct hashes. Including the
four preceding reports, that gives 144 trials and 928 checkpoints.
A checkpoint may show a redraw, a static screen or only part of a car.

The observer uses tape controls, key events and rendered pixels. Times
count calls to the pinned emulator's timer callback. They cannot establish
physical machine timing. These findings apply to the tested image. The
CrispBASIC games have their own layouts, scoring and rules.

## DODGEMS

In `through-four`, one continuous drive passes boards 2 and 3. Checkpoint
3 shows 747 points on board 3. Checkpoint 9 shows 761 on board 4. Later
boards, if any, remain unmeasured.

### How much faster does the rival get?

In each coast run, compare equal vertical displacements of 240 display
pixels on opposite outer straights, with keys released. The red car goes
from y=395 to 155 at x=44. Purple goes from 403 to 163 on boards 1–2,
then 395 to 155 on boards 3–4 at x=560. Coordinates are rounded colour
centres on the 640 × 512 output. The ratio is the red interval divided
by the purple interval. It describes speed over the sampled stretch.

| Trial | Red checkpoints | Red callbacks | Purple checkpoints | Purple callbacks | Purple / red speed |
| --- | --- | ---: | --- | ---: | ---: |
| b1-coast | 1–3 | 129 | 2–4 | 160 | 0.81× |
| b2-coast | 2–4 | 129 | 1–3 | 108 | 1.19× |
| b3-coast | 2–4 | 129 | 1–3 | 81 | 1.59× |
| b4-coast | 2–4 | 129 | 1–3 | 64 | 2.02× |

The checker samples every fourth column and every second row. It ignores
red near the purple centre. Five frames have no measurable purple car.
None of the speed intervals use those frames.

### Does the rival copy the key?

In each paired trial Space stays down. The `off` run holds X early and
releases it after the red crossing. The `on` run presses X only then.
The switch times are the same within each pair. Compare the lanes at the
next approach. Lane 1 is the outside.

| Board and checkpoint | Early X, then released (red / purple) | Late X, still held (red / purple) |
| --- | --- | --- |
| 1, sample 3 | 2 / 2 | 1 / 1 |
| 2, sample 3 | 2 / 1 | 1 / 1 |
| 3, sample 2 | 2 / 2 | 1 / 1 |

On boards 1 and 3 the rival turns in with X already released and stays
out with X held. A rule based only on the current key cannot explain
this. Board 2 shows the limit of a simple follow-the-current-lane rule.
In the slow trials the player can cross two lanes before the rival
catches up one lane at a time. On board 4, checkpoint 3 of `b4-fast`
has centres at x=92 and 512, versus 44 and 560 in `b4-outer`.
The runs support a response to position or recent route. They cannot
distinguish a complete path search from local decisions or prove that
the program predicts future positions.

In our DODGEMS, press **T J I L** and compare the rival choices with
**V**. The three strategies and 16-step forecast are teaching tools.

## BUGZAP

The 29 trials `row-02` through `row-30` vary the target height. An
early off-column burst advances the target where necessary. The final
press always lasts three callbacks. Checkpoints show alignment before
the press, contact one row lower, disappearance ten callbacks after
release and the eventual score. At the last height, contact coincides
with the bottom marker.

Number the 16-pixel rows from zero at the top. For the target row
**r immediately before firing**, all 29 final scores fit

```text
score = 10 * (r - floor(r / 6))
```

For example, 5 and 6 both yield 50. Rows 11 and 12 yield 100, and 29
and 30 yield 250. The checker reads each result by comparing digit cells
with ten manually identified reference cells within the replay. The fit
covers single observed contacts under this input protocol. Multiple hits,
a different firing phase and any later score modifiers remain untested.

In `descent`, after moving right, hold Space from callback 59 to 219
relative to the end of the initial Space event. The target occupies
rows 3, 13, 23 and 31 at callbacks 64, 122, 176 and 213. The three
intervals take 5.8, 5.4 and 4.625 callbacks per row on average.
The target changes column between two samples of row 25. The measured
acceleration during continuous fire does not establish a per-tick law.

For our separate scoring and movement model, try **T 2 Z Space** and
advance with **J** four times. The predicted bounce pays 90 at frame 35.

## MARSLANDER

The `long-ten` trial flies all ten legs in one session. The controls
carry forward fuel and score. Readings are from the visible instruments.

| Credited landing | Checkpoint | Score | Fuel |
| ---: | ---: | ---: | ---: |
| 1 | 1 | 10 | 112 |
| 2 | 3 | 20 | 129 |
| 3 | 4 | 30 | 146 |
| 4 | 5 | 40 | 163 |
| 5 | 6 | 50 | 180 |
| 6 | 7 | 60 | 195 |
| 7 | 8 | 90 | 211 |
| 8 | 9 | 100 | 228 |
| 9 | 10 | 110 | 242 |
| 10 | 12–16 | 150 | 257 |

- After six credited landings, `short-seven` touches down safely but
  too close. Score stays at 60 and fuel falls to 181. At approximately
  x=246 the bumpy `steady-seven` reaches 70 and 213 fuel. A safe arrival
  there in `long-ten` gives 90 and 211 fuel.
- The ninth approach in `short-nine` leaves 100 and 214 fuel after
  another short hop. The nearby `slope-nine` impact at 15 m/s also
  leaves 100 points.
- The tenth approach yields 120 and 261 fuel after a bumpy arrival in
  `rough-ten`, 130 and 259 after a safe one in `cross-ten`, and 150
  and 257 in `long-ten`. Fuel can exceed 255. The differences combine
  thrust consumption and replenishment. They do not identify a fixed
  gross refill or a cap.
- The red terrain silhouette remained essentially unchanged across
  the sampled landings. We found no evidence here of progressively
  rougher terrain. The three survey maps in our **E** trek are an
  independent extension.

[Our flight test](../../tests/electron-starter-lander.test.mjs) visits
pads 3–2–4–2–1, 2–4–3–1 and 4–3–1–3–2. All 14 deliveries succeed using
the pilot controls and physics ticks. Native, interpreted WASM and compiled
WASM runs ended at 65,718 points with 100 fuel. These are scripted timings.

## Reproduce the historical measurements

Follow the [pinned input requirements](../electron-starter-workflows-20261210/README.md#repeat-the-historical-observations-separately).
Use an authorised local copy of the English image and a trusted matching
emulator checkout with the two ROMs. Run from the repository root with
around 350 MiB of temporary space.

```sh
dir=validation/electron-starter-field-20261210
out=$(mktemp -d)
node validation/electron-starter-workflows-20261210/observe.cjs \
    /path/to/elkjs /path/to/Intro_E.uef "$out" "$dir/cases.json"
node "$dir/check.mjs" "$out"
```

The checker verifies the input digests and every frame, then independently
checks the 29 contact sequences, scores and 20 coast samples. Other
observations, including the flight instruments, were read visually from
those verified frames. No historical display data or software is included.
