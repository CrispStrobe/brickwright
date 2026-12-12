# Landing rewards, repeated contacts and descent timing

[Input timelines](cases.json) · [Display hashes](frames.json) · [Checker](check.mjs) ·
[Previous experiments](../../electron-starter-field-20261210/README.md)

On 10 December 2026 two runs of these 79 input sequences in ElkJS agreed at
all 575 display checkpoints. The English cassette, ROMs and emulator are
the same pinned inputs used in the earlier reports. The observer controls
tape transport and the keyboard and reads rendered pixels. All times count
calls to this emulator's timer callback. The measurements describe this
image and this emulator. They do not establish timings on physical hardware.

## MARSLANDER

### How much fuel does a delivery add?

All four coast trials start the second leg with the same first landing,
112 fuel, 10 points and a distance marker 144 pixels long. The centre of
the yellow craft on the 640 × 512 display is at x = 528. Each run holds
Space for 60, 40, 30 and 25 callbacks with the same turns. Only the
middle coast changes. Checkpoint 2 is at the end of the final burn,
checkpoint 3 after touchdown.

| Trial | x after burn | x at rest | Travel | Grade | Final fuel | Score | Next marker |
| --- | ---: | ---: | ---: | --- | ---: | ---: | ---: |
| coast-100 | 428 | 394 | 134 | Bumpy | 100 | 10 | 144 |
| coast-107 | 424 | 390 | 138 | Bumpy | 130 | 20 | 48 |
| coast-170 | 394 | 394 | 134 | Safe | 98 | 10 | 144 |
| coast-177 | 390 | 390 | 138 | Safe | 128 | 30 | 48 |
| range-136 | 420 | 392 | 136 | Bumpy | 100 | 10 | 144 |

**The best estimate is a gross award of 30 fuel on these deliveries.**
For each pair, subtract the short flight's final fuel from its credited
partner's. Both 130 − 100 and 128 − 98 give 30. The net changes from 112
are only +18 and +16. This comparison assumes equal fuel consumption within
each pair for the matched Space holds. It cannot observe the exact thrust
updates. In particular, the two pairs differ by two fuel despite identical
hold lengths.

**136 display pixels fell short and 138 qualified.** The last trial adds
ten idle callbacks before the final burn of coast-107. This narrows the
boundary to adjacent sampled positions. The displayed marker is a guide.
Applying its literal width as a minimum centre displacement would reject both
credited flights. The checker calculates the midpoint of the leftmost and
rightmost yellow columns, sampling alternate pixels. This is a local bracket
for this route and marker, without a claim about other markers or subpixel
state.

### Does the landing message determine the award?

The 34 trials named `burn-16` through `burn-49` use the same approach,
a 177-callback coast and a ten-callback pause before the final burn.
They vary the last Space hold by one callback at a time and shorten the
following idle period by the same amount. All land at x = 390. The table
gives the **increase** from the previous 10 points and the **final** fuel.

| Hold | Displayed grade | Points added | Fuel |
| --- | --- | ---: | ---: |
| 16 | Bumpy | 10 | 130 |
| 17–27 | Safe | 10 | 129 |
| 28–38 | Safe | 20 | 128 |
| 39–49 | Safe | 30 | 127 |

On the tenth approach the same starting screen shows x = 186, 242 fuel and
110 points. All six touchdowns finish at x = 330 with a new 160-pixel
marker. In each `ten-w-h` input, w is the wait after levelling and h is
the final Space hold.

| Wait | Hold | Grade | Points added | Fuel |
| ---: | ---: | --- | ---: | ---: |
| 0 | 25 | Safe | 20 | 259 |
| 0 | 30 | Safe | 30 | 258 |
| 0 | 40 | Safe | 40 | 257 |
| 10 | 25 | Safe | 40 | 258 |
| 15 | 30 | Safe | 10 | 260 |
| 20 | 35 | Bumpy | 10 | 261 |

Safe landings at one horizontal position earned all four awards. The same
25-callback hold earned 20 or 40 depending on the delay. Even the same
258 fuel and safe grade gave different awards. These findings rule out
scoring solely by the displayed grade, distance, fuel spent or final hold.
The piecewise response above is specific to its approach. A general
function of impact velocity and angle remains open.

## BUGZAP

### What changes after the first contact?

In `chain-0-01` through `chain-0-16` each run plays a longer prefix of
the **same** sequence, then releases all keys until the final score.
Each aligned Space press lasts three callbacks. At the first launch the
target is on zero-based row 2. For all 15 later launches it is on row 1.
The long run checks alignment immediately before each launch and target
disappearance ten callbacks after release. Each shorter run checks its
last pair. The totals below are read directly from the result displays.

| Contacts | Scores after stopping at each count | Difference per added contact |
| --- | --- | ---: |
| 1 | 20 | 20 |
| 2–4 | 30, 40, 50 | 10 |
| 5–11 | 70, 90, 110, 130, 150, 170, 190 | 20 |
| 12–14 | 220, 250, 280 | 30 |
| 15–16 | 320, 360 | 40 |

The [single-contact fit](../../electron-starter-field-20261210/README.md#bugzap)
gives 20 for row 2. Extending it to row 1 would predict 10 at each of the
following 15 contacts, for 170 total. **The observed total was 360.**
An independent sequence begins with a 20-callback off-column pulse. It
moves the first aligned launch to row 5, which previously paid 50. Later
aligned launches again use row 1. Stopping after 5, 6, 8 or 10 contacts
yields 100, 120, 160 or 200, exactly 30 more at all four comparisons.

The differences compare final scores from separate runs. They establish
a changing marginal reward along these routes. Stage, elapsed time,
speed, interruptions and contact count have yet to be varied independently.

### How quickly does a target descend?

For each `fall-w` trial the base stays at column 0. At callback w after
the starting Space event, hold Space continuously through row 31. An
exploratory scan checked the display on every callback. The replay samples
the observed target at all 29 rows from 3 to 31. Some rows appeared again
in another column. Each timeline samples the first sighting of the row.

For n = row − 3, the following **empirical fit** gives elapsed callbacks
since row 3. Use a = 6.30 for the faster interval or 7.45 for the slower
one. With no change, set k = 28. For a change after k rows, let b be the
other rate.

```text
elapsed(n) = a n − 0.038 n² + (b − a) max(0, n − k)
```

Within each interval, the fitted time per additional row falls by about
0.076 callback per row. The initial rate and any change point were fitted
to these runs. The maximum absolute error across 406 checkpoints is
**1.968 callbacks**. This is a description of display timing. It does
not predict which regime a new start will enter.

| Space down | Row 3 | Row 31 | Interval | Initial a | Switch after k |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 6 | 153 | 147 | 6.30 | — |
| 45 | 48 | 196 | 148 | 6.30 | — |
| 98 | 101 | 248 | 147 | 6.30 | — |
| 160 | 164 | 310 | 146 | 6.30 | — |
| 180 | 184 | 332 | 148 | 6.30 | — |
| 215 | 219 | 374 | 155 | 6.30 | 21 |
| 230 | 234 | 401 | 167 | 6.30 | 11 |
| 245 | 250 | 429 | 179 | 7.45 | — |
| 250 | 254 | 434 | 180 | 7.45 | — |
| 268 | 272 | 441 | 169 | 7.45 | 19 |
| 310 | 314 | 484 | 170 | 6.30 | 8 |
| 430 | 433 | 581 | 148 | 6.30 | — |
| 555 | 559 | 735 | 176 | 6.30 | 4 |
| 900 | 905 | 1084 | 179 | 7.45 | — |

## Try the independent Timing Relay

In the new [BUGZAP](../../../examples/electron-starter/bugzap.bas), press
**T M**. The relay uses the same collision, bounce and streak rules as
our game. Each of six legs starts paused. The launch bar drains in active
simulation time. **P** runs or pauses, **N** advances one frame and **J**
advances ten. **Z/X** aim. Press **Space** before the clock runs out.
The beam can arrive later. **Return** advances to the next leg. The second
lap mirrors all three starting positions and cuts their launch windows.

For a six-hit route, try six J presses, Space, then six more J presses.
Press Return, Z, Space and four J presses. Press Return, Space and two J
presses. Repeat with X in place of Z. The scores add 25, 95, 180, 40,
110 and 190 for **640**. The report compares all six launch frames and
outcomes. **R** retries the complete relay. Ticks on the bar recall the
successful launch frames from your best completed run this session.
**M** returns to solo practice. **T** starts a fresh game in your previous
mode. Relay results leave the ordinary game records and log alone.

## Reproduce the historical measurements

Follow the [pinned input instructions](../../electron-starter-workflows-20261210/README.md#repeat-the-historical-observations-separately).
Use a trusted matching checkout with both ROMs and an authorised local copy
of the cassette. From the repository root, allow about 750 MiB of temporary
space.

```sh
dir=validation/electron-starter-followup-20261210/flights
out=$(mktemp -d)
node validation/electron-starter-workflows-20261210/observe.cjs \
  /path/to/elkjs /path/to/Intro_E.uef "$out" "$dir/cases.json"
node "$dir/check.mjs" "$out"
```

The checker accepts raw RGBA frames or individually gzip-compressed copies.
It verifies every SHA-256 digest and samples the display. Digit and grade
labels use manually identified reference cells within the same replay. No
historical software or display captures are distributed.
