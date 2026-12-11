# What happens after a mistake, a cleared board or a landing?

| Question | Archived English cassette | Brickwright BASIC II, English and German |
| --- | --- | --- |
| Does a typing error require a retry? | The two KEYBOARD trials show different feedback, then the same next prompt after Space. | The missed target stays until corrected. A later first-try success reduces its review count. |
| Does the score survive a new board? | DODGEMS redraws between 249 and 250. The rival covers equal distances in less time on boards 5 and 6 than on board 1. | Clearing each ring board adds 140 including the completion point. The eight-board run reaches 1,120 on board 9. |
| Does a safe landing guarantee the same reward? | The tenth MARSLANDER approach gives four different increases at one horizontal position with the same safe grade. | The landing lab separates speed, eligibility, gross fuel and tank capacity. Three practice deliveries earn 6,783 without changing the record. |

## Evidence and limits

The [comparison probe](../scripts/probe-electron-historical.mjs) checks a
subset of CrispBASIC's existing English cassette records. It pairs **51
input sequences with 104 display hashes** from the 10 December 2026
reports. They represent 59 distinct full displays. This count includes
redraws and repeated frames. The digest comparisons below are a new
analysis of those records. The historical program was not rerun for this
report. The linked supplier reports are the source of screen readings.

We separately ran the [standalone Brickwright listings](../examples/electron-basic-ii/)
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

## Reproduce

Use Node 22 or later. For the recorded English inputs, set `supplier`
to a full [CrispBASIC checkout at 986aa687](https://github.com/CrispStrobe/crispbasic/tree/986aa68725757edbe5ea18761db4b40fd13f9267).
For the new BASIC II runs follow the [local ROM setup](ELECTRON-MEMORY.md#reproduction).
The first two commands run independently. Supply both paths for the full regression test.

```sh
supplier=/path/to/crispbasic
elkjs=/path/to/elkjs
node scripts/probe-electron-historical.mjs --supplier "$supplier"
node scripts/probe-electron-historical.mjs --elkjs "$elkjs"
ELECTRON_OBSERVATIONS="$supplier" ELKJS="$elkjs" node --test test/electron-historical.test.mjs
```

To check a fresh historical replay, follow the supplier's
[image and driver instructions](https://github.com/CrispStrobe/crispbasic/tree/986aa68725757edbe5ea18761db4b40fd13f9267/validation/electron-starter-workflows-20261210#repeat-the-historical-observations-separately)
with an authorised local English cassette and trusted emulator. The driver
creates about 130 MiB of private RGBA files. The last command hashes each
raw display. Keep the image, ROMs and captures outside the repository.

```sh
out=$(mktemp -d)
node scripts/probe-electron-historical.mjs --supplier "$supplier" --cases "$out/cases.json"
node "$supplier/validation/electron-starter-workflows-20261210/observe.cjs" \
    "$elkjs" /path/to/Intro_E.uef "$out" "$out/cases.json"
node scripts/probe-electron-historical.mjs --supplier "$supplier" --frames "$out"
```
