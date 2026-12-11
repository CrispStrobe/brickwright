# Comparing all nineteen Electron Starter entries

| Question | Archived English cassette | Brickwright BASIC II, English and German |
| --- | --- | --- |
| Does a typing error require a retry? | The two KEYBOARD trials show different feedback, then the same next prompt after Space. | The missed target stays until corrected. A later first-try success reduces its review count. |
| Does the score survive a new board? | DODGEMS redraws between 249 and 250. The rival covers equal distances in less time on boards 5 and 6 than on board 1. | Clearing each ring board adds 140 including the completion point. The eight-board run reaches 1,120 on board 9. |
| Does a safe landing guarantee the same reward? | The tenth MARSLANDER approach gives four different increases at one horizontal position with the same safe grade. | The landing lab separates speed, eligibility, gross fuel and tank capacity. Three practice deliveries earn 6,783 without changing the record. |

## Evidence and limits

The [comparison probe](../scripts/probe-electron-historical.mjs) checks a
subset of CrispBASIC's existing English cassette records. It pairs **76
input sequences with 280 display hashes** from the 10 December 2026
reports. They represent 182 distinct full displays. This count includes
redraws and repeated frames. The digest comparisons below are a new
analysis of those records. The historical program was not rerun for this
report. The linked supplier reports are the source of screen readings.

For the three detailed sessions in the table below, we separately ran
the [standalone Brickwright listings](../examples/electron-basic-ii/)
on 11 December in the pinned 32 KiB ElkJS machine with the Electron OS and
BASIC II. The probe enters each listing at the prompt, sends keys at MOS
input calls, checks the new VDU output after each action and requires a
normal return to BASIC. It never calls lesson procedures at the prompt.
It supplies a zero byte during unbound timed polls while waiting for the
automatic landing demonstration. These runs exercise independent lessons
with their own layouts, rules and timing.

| Activity | Keys per language | Smallest observed free gap EN / DE |
| --- | ---: | ---: |
| KEYBOARD | 13 | 1,126 / 1,097 bytes |
| DODGEMS | 314 | 2,153 / 2,092 bytes |
| MARSLANDER | 28 plus idle polls | 572 / 521 bytes |

The gap is sampled at input calls. A nested calculation can require more
space. The probe does not measure physical key timing or compare pixels
between the two implementations. The German results cover Brickwright's
translations only.

## KEYBOARD — correction and later review

The [original hunt trials](https://github.com/CrispStrobe/crispbasic/tree/986aa68725757edbe5ea18761db4b40fd13f9267/validation/electron-starter-lab-20261210#teaching-dialogues)
start at tape position 40 in the observation driver. After Y and three
spaced Space taps the target is E. The input file changes exactly one
answer, E to W. Both runs wait 60 callbacks, tap Space and wait 140.
The first full display hashes agree. The feedback hashes differ. The final
hashes agree again at R. This does not establish what scores the program
retained internally.

In Brickwright choose **5**. The pinned runs requested P. Type **W**, then
**Space**. The message identifies W and P, and P returns. Type **P**,
**Space**, **G**. The probe reads the actual target on each screen and
checks the two search times against the running mean. Scripted times are
unsuitable for comparing human typing speed.

Press **Ctrl-I**, **9**. Two hits and one miss give 67% accuracy. The
missed key still has three reviews. Press **Return** to focus the coach
on that key. Type its lower-case form, then **Ctrl-I**, **9**. Three
hits and one miss give 75%, and two reviews remain. **Q** exits.

## DODGEMS — from a cleared board to a new rival

In [board-two](https://github.com/CrispStrobe/crispbasic/tree/986aa68725757edbe5ea18761db4b40fd13f9267/validation/electron-starter-lab-20261210#reaching-the-second-board)
the last steering input ends at 231 points. Checkpoint 8 still shows 249.
The track clears at 9, board 2 appears by 12, and 13 shows 250.
[Later driving trials](https://github.com/CrispStrobe/crispbasic/tree/986aa68725757edbe5ea18761db4b40fd13f9267/validation/electron-starter-followup-20261210/driving)
show 1,000 on board 5 and 1,254 on board 6. On selected straight stretches
the board 5 and 6 rival-to-player speed ratios were 130/54 and 154/54.
In the board 6 pair, the full display matches at callback 310, just
before a six-callback Space pulse. The paired displays differ at 361,
372 and 412. Only the pulse trial ends in a collision by 412.
These trials leave the general collision and pursuit algorithms open.

In Brickwright press **T** for rings. For each symbol below press a speed,
the turn and **J**. Lower-case symbols use speed **4**, capitals **5**.
K keeps the lane, I turns inward and O outward. For example, the first
three choices are **5 K J**, **4 I J**, **4 O J**.

| Boards to clear | One route per board | Score entering next board |
| --- | --- | --- |
| 1–3 | `KioiOKKOioiOO` | 140, 280, 420 |
| 4–7 | `KIIOIoIOIIoio` | 560, 700, 840, 980 |
| 8 | `KiOOIOiOIOOio` | 1,120 |

The [supplier's steering plan](https://github.com/CrispStrobe/crispbasic/blob/986aa68725757edbe5ea18761db4b40fd13f9267/tests/electron-starter-courier.test.mjs)
works through the normal BASIC II keyboard loop. The probe checks the
score, record, remaining dots, board and rival after every key. TAIL gives
way to CHASE on board 2 and INTERCEPT on board 4. Press **Q** on board 9.

## MARSLANDER — gross fuel, usable fuel and points

The [historical flight trials](https://github.com/CrispStrobe/crispbasic/tree/986aa68725757edbe5ea18761db4b40fd13f9267/validation/electron-starter-followup-20261210/flights#marslander)
compare second approaches with the same thrust durations. The credited
partner ends with 30 more fuel in both pairs. That suggests a gross
award of 30 if consumption matched. On this particular approach 136
display pixels fell short and 138 qualified.

In the 34 final-burn trials, holds 17–27 gave 10 points for safe landings.
Those eleven result frames have two distinct hashes. Holds 28–38 gave
20 points and 39–49 gave 30. All eleven display hashes within each of
those latter groups agree. A complete frame can vary within a score band.
On the separate tenth approach, safe landings at x = 330 added 10, 20,
30 or 40. The same displayed grade leaves the award undetermined.

In Brickwright begin with **M**, then press **F** three times. The tank
starts at 100, then shows 90, 80 and 70. The lab offers 30 units each
time and retains 0, 10, 20 and 30. Press **2** to land safely outside
the delivery goal and **1** to return. Use **Up** four times to reach
zero descent, then **Down** ten times. With no drift, the preview rises
from 3,000 to 5,000 and falls in steps of 500 to 500 at 45. At 50 the
lab reports a crash. Press **M L** to confirm the log is still empty.

Press **L T** to start three automatic practice deliveries. Wait until
the total reaches 6,783, then press **L**, **Left**, **Left** to inspect
the three entries in reverse. Exit with **Q**.

| Delivery | Points | Total | Fuel at contact | Fuel kept from 30 |
| --- | ---: | ---: | ---: | ---: |
| 1 | 3,192 | 3,192 | 71.4 | 28.6 |
| 2 | 2,838 | 6,030 | 67.2 | 30 |
| 3 | 753 | 6,783 | 65.2 | 30 |

This uninterrupted test exposed a storage failure on the earlier English
listing. The second approach stopped with `No room at line 134`. The
generator now saves 312 tokenized bytes by dropping optional spaces
outside quoted text. Both listings retain the lab, all twelve log slots
and the existing physics. Both complete the route.

## Drawing, mazes, music and tactics

The additional comparisons below pair recorded English observations with
[previously measured bilingual BASIC II behaviour](ELECTRON-MEMORY.md#eighteen-standalone-ports).
They add **25 input sequences and 176 checkpoints**. Only the archived
display relationships were rechecked for this extension. Replaying the
archived software or running the BASIC II editions again requires local
media. Equal digests prove that the sampled displays match. They cannot
tell us whether the program accepted a key or changed hidden state.

### TURTLE and SOLVER — when does the same command mean the same thing?

The three [book trials](../packages/crisp-basic/validation/electron-starter-depth-20261210/book.md#replaying-the-archived-prompts)
open on the same display. The next three hashes differ. TURTLE advances
from (1,1) to (1,6) on `PROCFORWARD(2+3)` in one trial and refuses zero
distance in another. SOLVER loads maze 1. The two TURTLE trials show
distances of 2.5 and 3.9 advancing two and three cells respectively.
After two 45-degree turns and a move in SOLVER, another 2.5 advances two
cells. A later loop crosses a wall. A visible difference after rejected
input says nothing by itself about the turtle's position.

* In [Brickwright TURTLE](../test/electron-drawing.test.mjs), type
  `GRID`, `PAINT X`, then `FOR I=1 TO 4:PROCFORWARD(I):NEXT`. The
  four lengths add to ten. The cursor reaches (1,11) and keeps the mark X.
  A single undo can recover the initial position. FREE and GRID keep
  separate histories. The named recipe and rollback checks run after exit
  at the BASIC prompt.
* [Brickwright SOLVER](../test/electron-solver.test.mjs) starts with
  collision checks. Press **N X T W H** for a search step, stop, walk,
  blocked move and hint. **T 4 Return**, then `R 90:F 9:L 90:F 6:L 90:F 7`
  reaches the exit in 22 steps. The test compares the eleven map distances
  against an independent search. FREE allows wall crossing. The layouts
  and numbering differ from the cassette.

### SKETCH — what does F fill?

In [sketch-fill](../packages/crisp-basic/validation/electron-starter-studio-20261210/sketch.md#what-the-tape-showed),
the display sampled after **2 F** differs from the one after a rightward
move. The supplier found twelve green samples in a crop, all at y = 246.
The optional raw-frame check now counts their positions too. It expects
none before movement and exactly x = 304–311 and 316–319 after movement.
A second row with the same sample count fails the test. This says little
about the full extent of the fill because the cursor covers some pixels.

In Brickwright, **F** selects a horizontal fill and **G** previews a
connected fill. The [drawing test](../test/electron-drawing.test.mjs)
probes two adjacent scan lines after exit. It also constructs a mirrored
triangle by typing **R R R + + 1 T K K K Return**. Use **8 N N 2 G Return**
to fill the panes, **U** to undo and **Y** to redo. The test checks four
interior pixels and one exterior pixel.

### PIANO — when does notation change?

The [PIANO trials](../packages/crisp-basic/validation/electron-starter-studio-20261210/piano.md#cassette-trials)
record a stable display after **C V B**, then **O**, **N M** and **P**.
Only the final **C** changes it. The first rapid 24-key display matches
the display after 19 paced taps. Another rapid **C** gives the same display
as paced tap 24. Paced taps 12 and 48 also give identical displays. The
paced run left 46 extra callbacks between taps. The supplier saw an
18-note stave and a fresh stave on tap 19. Counting keys alone would
misidentify the screen contents. Neither run establishes the sound heard.

In [Brickwright Studio](../scripts/probe-electron-basic-ii.mjs), **A S**
records two notes and **P** replays them. The bilingual probe observes
pitches 53, 61, 53 and 61 at the MOS sound service, then **3 A S** completes
the ear exercise. This checks requested sounds independently of notation.
Use **@** to switch to the Electron layout.

### GOMOKU — can one block prevent the next win?

In the [paired board trials](../packages/crisp-basic/validation/electron-starter-lab-20261210/README.md#gomoku-and-bugzap),
the first five displays agree. After J10, M10, I10 and L10 the computer
holds K7 through K10. Blocking K6 permits K11 and blocking K11 permits K6.
Both show 1–0. The sixth displays differ, remain stable for another 500
callbacks in each run, and still differ after the rematch key. A common
outcome does not imply a common final frame.

In [Brickwright Fivefold](../test/electron-gomoku.test.mjs), try **T D W
Space** to win at K10. In a separate route the test wins on the top edge,
takes the move back and enters a fork exercise. The hint and reply
identify two threats and the computer's block. A separate model compares
the assembled search against edge, fork and dense positions. Those tests
do not reconstruct the archive's move policy.

## Six additional controls

The [lesson and firing records](../packages/crisp-basic/validation/electron-starter-lab-20261210/README.md#teaching-dialogues)
and [studio records](../packages/crisp-basic/validation/electron-starter-studio-20261210/README.md#what-the-new-runs-showed)
supply the following screen readings. The right column uses the
[documented Brickwright probes](ELECTRON-MEMORY.md).

| Activity | English cassette observation | Brickwright BASIC II check |
| --- | --- | --- |
| GREETER | Four distinct screens. FINE, KIM and HI taught a greeting. SAD and KIM recalled it. | Ada and ada share a page. A new rule wins a prediction. |
| RIVERGAME | Four distinct screens follow the opening and C, B, F with Return. The display includes procedure calls. | H suggests the chicken. F leaves danger. U reverses the mistake. C 0 F C G 0 C solves in seven crossings. |
| BUGZAP | At the same starting display, Space for 1 and 5 callbacks produced matching intermediate and final screens. Holding for 12 produced different screens despite the same 20 points. Zero scored zero. | The T 3 trial predicts and earns 170 points in 360 simulated milliseconds. The units and scoring rules differ. |
| PATTERNS | Three matched trials show no visible change after the first digit. 00, 34 and 99 give distinct drawings, each stable over two waits. Repeating the same pair changes each picture. | 1 2 selects a fan and S saves it for comparison. The earlier run did not check all three archived digit pairs. |
| INTRO | Manual and automatic loading agree on seven aligned displays, including the opening of KEYBOARD. Manual loading adds two prompts. | The bilingual tours retain a visit marker as each program returns to the menu. No tape motor timing is inferred. |
| CLOCK | The three distinct digital displays read 0:00:01, 0:00:11 and 0:00:21 after a start at 23:59:45. | A blank hour selects noon. The earlier BASIC II check leaves this midnight sequence open. |

## Nineteen cassette entries

The [earlier workflow report](../packages/crisp-basic/validation/electron-starter-workflows-20261210/README.md#repeat-the-historical-observations-separately)
adds 33 input sequences and 123 checkpoints at all 19 tape positions.
The combined inventory has **109 trials, 403 checkpoints and 276 distinct
displays**. The probe checks the input driver as text, verifies its
separate display digest file and aligns 15 checkpoints across 11 activities.
For example, the third KEYBOARD screen matches the opening target of the
later error trial. The third PATTERNS screen matches the fifth checkpoint
after entering 34. Only the separate local replay runs the historical driver.

| Additional entry | Archived English observation | What to try in Brickwright |
| --- | --- | --- |
| BIORHYTHMS | Three distinct displays after entering the start, reference and Space. The report reads 2,952 days. | Enter the six fields below, plot the waves and inspect one period. |
| MESSAGE | Two different displays. The guide describes turning the cassette over without rewinding. | Press Space to list the five demonstrations on side B. Press B to turn back. |
| ISLAND | The two fully loaded displays differ across 3,000 callbacks. | Choose 2 and look for dusk. Test wind and boat controls separately. |
| PLANETS | The two displays differ across 138 callbacks. The supplier saw a moving object. | Choose 2 to inspect when the moon is hidden. |
| BYE | The second and third displays match across another Space press. | Try N for another coding idea, then Space for the farewell and a key to return. |

The [CPC calendar test](../test/electron-cpc-calendar.test.mjs) enters
**1, 2, 1980**, then **2, 3, 1988**, with Return after each number.
It checks the elapsed-day calculation against UTC dates, uses Space to
plot all three periods, selects the 23-day wave and advances one period.
The phase stays the same. In both languages the firmware rejected
29 February 1900, accepted 29 February 2000, stopped at 31 December 9999,
explained the next crossing beyond the calendar, and returned to the
reference date. These are fresh CPC observations. The historical comparison
covers the first three checkpoints only. The remaining rows use the
[supplier's readings](../packages/crisp-basic/examples/electron-starter/WORKFLOWS.md)
and selected CPC actions. A matching screen cannot establish identical
sound, input timing or internal state.

## Additional CPC exercises

In both languages we opened each activity from INTRO using its name,
then returned to the menu. The English cassette supplied points of
comparison. The steps below describe the open CPC editions.

| Activity | Steps and observations |
| --- | --- |
| CLOCK | Set 23:59:45. The [cached dial](ELECTRON-CPC-LAYOUT.md#clock-and-the-midnight-exercise) showed each recorded post-midnight time on the 6128. |
| MESSAGE | Space lists PATTERNS, MARSLANDER, BUGZAP, ISLAND and PLANETS. B goes back to the end of side A. |
| BYE | Four presses of N cycle through all four programming suggestions. Space plays the farewell and another Space returns to INTRO. |
| PLANETS | Press 2 for the far side. At 15°, 20° and 25° the moon is hidden. With the third Up press at 30° it becomes partly visible. Select 1 at the same tilt to bring the moon in front. H opens help and H resumes. |
| ISLAND | Choose 2 and wait for fixed dusk. B changes the boat from off to on. T turns on the wind while the boat remains visible. |

The additional interactive checks used the packaged CPC listings. The
automated CLOCK test starts directly in the standalone activity. None
of these runs measures historical motor timing or physical input latency.

## Reproduce

Use Node 22 or later. The default test reads the fourteen JSON files from the paired reports
plus the workflow driver and its display digests in the bundled supplier directory. An external [CrispBASIC checkout at 986aa687](https://github.com/CrispStrobe/crispbasic/tree/986aa68725757edbe5ea18761db4b40fd13f9267)
also works.
For the BASIC II runs follow the [local ROM setup](ELECTRON-MEMORY.md#reproduction).
The first three Node commands need no private ROMs. The historical probe's
`--elkjs` option repeats the first three detailed sessions. The remaining
commands exercise the bilingual standalone ports and targeted ROM tests.

```sh
supplier=packages/crisp-basic
node --test test/electron-historical.test.mjs
# With the locked BBCZ80 dependency installed
node --test test/electron-cpc-calendar.test.mjs
node scripts/probe-electron-historical.mjs --supplier "$supplier"
elkjs=/path/to/elkjs
node scripts/probe-electron-historical.mjs --elkjs "$elkjs"
node scripts/probe-electron-basic-ii.mjs --elkjs "$elkjs"
ELECTRON_OBSERVATIONS="$supplier" ELKJS="$elkjs" node --test test/electron-historical.test.mjs \
    test/electron-drawing.test.mjs test/electron-solver.test.mjs test/electron-gomoku.test.mjs
```

To check a fresh historical replay, follow the supplier's
[image and driver instructions](https://github.com/CrispStrobe/crispbasic/tree/986aa68725757edbe5ea18761db4b40fd13f9267/validation/electron-starter-workflows-20261210#repeat-the-historical-observations-separately)
with an authorised local English cassette and trusted emulator. The driver
creates about 350 MiB of private RGBA files for the 76 paired trials.
Replay the other 33 with the unmodified workflow driver and its default cases. The last command hashes each
raw display. Keep the image, ROMs and captures outside the repository.

```sh
out=$(mktemp -d)
node scripts/probe-electron-historical.mjs --supplier "$supplier" --cases "$out/cases.json"
node "$supplier/validation/electron-starter-workflows-20261210/observe.cjs" \
    "$elkjs" /path/to/Intro_E.uef "$out" "$out/cases.json"
node scripts/probe-electron-historical.mjs --supplier "$supplier" --frames "$out"
```
