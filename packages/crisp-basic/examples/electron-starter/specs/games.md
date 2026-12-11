# Game behaviour specifications

SPDX-License-Identifier: BSD-3-Clause

This describes the independently authored games after the 10 December 2026
improvements. The initial prototype specifications preceded implementation;
this revision incorporates the documented controls and visible motifs recorded
in the [original-screen comparison](../VISUAL-REVIEW.md). See the
[provenance record](../PROVENANCE.md) for the development process and references.
No historical image, program binary or extracted graphic is a shipped asset.

The [Electron User Guide, chapter 4](https://www.acornelectron.co.uk/ugs/electron/acorn_computers/ug-english/chapter004_eng.html)
provides these behavioural observations:

| Game | Documented behaviour used in the revision |
| --- | --- |
| DODGEMS | Adjustable speed, one point per dot, one additional point for clearing the roads, and a faster opponent on subsequent boards. |
| GOMOKU | A choice of first player, five counters in a straight line, flashing winning counters and Space to play again. |
| MARSLANDER | X/Y rotation, Space thrust, gentle upright landings on flat ground, speed-based scoring up to 5,000, another landing site beyond a required distance, and 30 fuel units per successful landing. |
| BUGZAP | Z/X launcher movement and Space to fire. |

The rules below state exactly what these modern implementations do. Newly
chosen geometry, AI, timing and physics remain distinct from historical
behaviour; neither this specification nor passing SDL tests establishes an
exact cassette reproduction or original-Electron compatibility.

All four use full BBCSDL, MODE 1, 1280 by 1024 logical graphics coordinates and
40 by 32 text cells. Q finishes an activity; R restarts it. Empty input is
checked before character conversion. Native rule tests call the same BASIC
procedures used by the interactive games.

## DODGEMS — Circuit Courier

A white player car and red rival drive on green roads. The independently drawn
street lattice has 19 by 13 positions, with four vertical roads and four horizontal
roads. The first board uses a spacing of six by four. Shifting the two inner
streets on each axis gives three repeating layouts, all with 112 road cells
and 111 dots. The player begins at the lower-left and the
rival at the upper-right on streets. On rings the rival starts one cell
west of that corner, already travelling left. This leaves an escape
from the first bridge against a shortest-route pursuer. Each unvisited
road dot scores **one point**. Clearing all dots adds **one point** and resets the roads for the next board. The starting
cell has no dot. Best score survives R within the current activity session.

The game opens paused. **P or Space** starts or pauses driving; **1–9** selects
speed and **+ / −** adjusts it, including while paused. The default is 5. R keeps
the selected speed and best score. Higher numbers mean shorter step intervals;
the interval is bounded below at seven centiseconds. Pausing freezes positions,
collision checks and scoring, and resuming discards elapsed paused time.

**WASD, arrows or Z/X and colon/slash** queue a turn, which happens at the first road position where
it is legal. **K** clears a turn request. Look at the next junction. Green
arrows show available exits and the white one predicts where you will go.
A red bar at the end of a road means you must choose another direction.
At speeds 7–9, an approach to an intersection after the starting
step forces a perpendicular turn. A legal queued turn takes priority, then
left, then right. B brakes to speed 5. The independently designed street
grid is the default course.

**T** while paused or after a collision starts the other course and pauses
it. Each course has its own best. On the ring course 139 dots occupy three
rectangular circuits and four connecting bridges. The car turns corners by
itself. **I** (also X or right) queues an inward move, **O** (Z or left)
queues an outward move and **K** (down) cancels. Look for a white circle at
the next bridge and the destination ring in the header. Speeds 5–9 cross
one lane. At 1–4 you can cross two in the same direction. The innermost
and outermost rings limit the shift.

Try **T I 4** before starting. Watch the destination change from ring 2 to
ring 3. Start with Space. The crossing length locks on entry, so changing
speed halfway through cannot strand the car. A new request during a
crossing applies at the next bridge. Each intervening cell can score a dot
or cause a collision. The speed thresholds, steering, geometry and cue are
choices for this game.

### Drive school and campaign

**H** opens a lesson for the current course. H again returns to pause.
The road stays visible while paused. A red square shows where the rival
will move next. The forecast warns about a crash before you commit the move,
including cars swapping places along one edge. A car staying put can also
cause a crash. With **N** you drive one step and pause. **J** plays every
step to the next junction or bridge and pauses before you choose an exit.
It stops early on a crash, a blocked street or a new board.

Try **J 7** on streets. Watch the white arrow turn, then press **B** to
keep going straight. On rings try **J I 4 N O**. The destination stays
locked and OUT applies to the next bridge. **U** takes both cars back to
the previous choice, restoring speed, dot positions, points and steering.
Try **5 J** from the restored bridge and compare the shorter crossing.
You may undo up to eight decisions on this board, even after a crash.
Once you rewind, the rest of the run is practice and cannot set a new best.

| Campaign board | Rival strategy | Pace |
| --- | --- | --- |
| 1 | Tail picks a legal move that minimizes Manhattan distance to your car. | Every second step |
| 2–3 | Chase calculates shortest road distances to your car, excluding an immediate return through the rival's position. | Every second step |
| 4–7 | Intercept uses the same search against your predicted position six steps ahead. It switches to direct pursuit within two cells. | Two steps out of three |
| 8 onward | Intercept at full pace | Every step |

The rival avoids reversing at junctions. Ties use a fixed direction order
rotated by the step count. Its prediction uses the same steering rules as
your car, including forced turns and locked bridges. Try changing your
queued turn after the rival commits. **V** while paused or after a crash
starts a new run, cycling through solo, Chase and Intercept practice, then
back to the campaign. Practice never updates either course record.

The campaign tests in `tests/electron-starter-courier.test.mjs` give
replayable routes through eight consecutive boards on both courses. They
drive the actual BASIC procedures once using J and once using individual
steps. The runs reach board 9 with **896** points on streets and **1,120**
on rings. These are checks of Circuit Courier's own rules.

### Traffic lab

Press **L** before a crash to freeze the drive. Every comparison starts
the three rivals at the current red car's position and heading. The lab
keeps the board's traffic cadence fixed, even in solo practice. V selects
a trail. An outline marks the start and a square marks its endpoint.
Try steering with **WASD** or **I/O/K** and changing speed with **+** or **-**.

The table counts actual rival moves over 16 steps, stopping on a collision.
Gap is the minimum horizontal plus vertical separation. A head-on swap
counts as zero. Crash gives the first failing step. Each trial uses the
game's traffic routine with the current steering held, ignoring dots and
board changes. It restores the cars, turn, bridge lock, speed and clock.
L leaves the game paused with your chosen steering and speed. **1–9** then
**Enter** instead starts a fresh unranked practice board with its usual
rival. R returns to board 1. The lab cannot add to the record.

Try **T J I L F** for the first difference between routes at step 13.
**B/N** step back and forward, **0/R** select the start and end and **J**
finds the next turning decision. **V** compares drivers at the same step.
**E** starts unranked practice against the selected rival. The game replays
live steps until the selected moment, just before a forecast collision,
or a change of board, whichever comes first. Try **O N** for a different
choice. Forecasts leave the drive untouched until you take over.

## MARSLANDER — Mars Courier

**L** opens the last twelve ground contacts, including crashes, uncredited
returns and practice landings. Check descent speed, drift, tilt, points and
refueling. Left/right steps through the log. L or Space returns with the
previous pause state. The log survives a restart until the program exits.

**T** starts a three-stop practice route through the normal physics loop.
Press T again to fly from the current state. Practice never updates the
record. **R** starts the scored two-pad run. **S** cycles three four-site
surveys with horizontal wrap and minimum distances of 230, 350 and 500.
Yellow sites qualify. White sites permit a landing and launch without
credit. A credited survey stop adds 30 fuel up to 100, with another 10
for the softest grade. Each newly visited site in a set adds 500 points.
**V** brakes lateral drift with a 63-degree counter-burn. The arrow estimates
the stopping position. Vertical control remains with the pilot.

### Landing lab

Press **M** during flight or start with **E M** on the trek. Time stops.
The lab assumes both feet are on the chosen pad. It uses the live map,
previous delivery and the same landing, scoring and fuel checks as a flight.
Choose an available pad with **1–4**. Up/Down change descent in steps of 5,
Left/Right adjust drift by 2, Z/X change tilt by 5 degrees and F/G vary
fuel by 10. Try a nearly full tank, then reduce the reserve. R resets the
experiment. M or Space resumes with the original flight and score.

Check **L** after a real landing to compare offered fuel, retained fuel,
overflow and the range required at that contact. The lab assesses a proposed
touchdown. You still need to fly the approach.

### Standard delivery

A small yellow craft flies over filled red terrain under a black sky. These
colours follow the observed motif; terrain vertices, craft geometry and screen
text are newly authored. Two pads occupy x=220..410 at height 170 and
x=805..1020 at height 225. The yellow pad marks the next scoring destination.

**Z** or **Y** turns left and **X** turns right. The cassette and guide
disagree about the left key. Both work, along with **A/D** and the arrows.
Dropping through 20 units of fuel gives an audible warning. **Space**, **W** or up requests
a 0.20-second pulse. **B** engages sustained thrust and a second **B**
cuts it. A pulse key switches from sustained thrust to one final pulse.
**0** levels the hull. Tilt is limited to 65 degrees in either direction.
**P** pauses physics and flight controls. **H** opens a flight guide, freezing
the simulation; closing it restores the prior pause state. P is ignored while
the guide is open. The main loop uses fixed 0.02-second physics steps and
bounded catch-up work. Gravity, thrust, fuel use, command lifetime and movement
units are implementation choices, not a reconstruction of historical physics.
Both rotating landing feet are checked along their swept paths, including
terrain crossed between frame endpoints. Out-of-bounds flight crashes.

A safe touchdown needs both feet on the same flat pad, tilt at most 10 degrees,
horizontal speed at most 22 units/second, and downward speed **strictly below
50 units/second**. The first scoring landing is on pad 1; later scoring landings
must reach the alternate pad at least 300 logical units from the previous
scoring landing. A safe return to the wrong or too-near pad earns neither points
nor fuel. These extra lateral, tilt, distance and destination rules are explicit
choices in this game.

A qualifying touchdown adds 30 fuel, capped at 100, and points based on the
magnitude of touchdown velocity. The implemented score is the nearest integer
to `5000 - 100 * speed`, with a lower bound of zero. The guide establishes the
zero-speed maximum and fuel award; this interpolation, the fuel cap and the
numerical distance are new choices. Awards accumulate only once per landing.

**N** takes off from the actual landed position, retaining the score and fuel;
it does not teleport the craft into a fresh descent. A safe non-scoring return
can also take off again. R starts a new flight with full fuel and zero score.
The session best survives restart. The screen retains terrain after a crash
and reports the relevant landing-speed, tilt, pad or flight-boundary problem.
The instruments show a fuel gauge, altitude above the ground under the hull,
signed lateral drift, descent speed, tilt and the next pad's direction. A
READY indicator means the speed and tilt thresholds are satisfied. Both feet
still need to reach a pad. On a fast descent, the brake cue estimates the
distance required to reach 40 down at the current tilt and full thrust,
plus 0.6 seconds of travel at the current vertical speed. This assumes
level ground and enough fuel. It operates as advice only. The landing or
crash report retains speed, drift, descent, tilt and the point award from
the instant of contact, even after the hull comes to rest.

Try **B** as the first descent passes 210 units of altitude. Press **B**
again as the descent speed falls to 5. In the 50 Hz regression replay,
starting the burn on step 280 and cutting it at that speed lands with a
speed of 18.08 and earns 3,192 points. Coasting from the same initial state
gives a crash at 174.6 to one decimal place in this game's units.
Pad numbers and a deterministic starfield are new
presentation choices. Tests cover these instruments, help/pause restoration,
continuous takeoff, scoring and refuelling,
non-scoring returns, alternate-pad progression, pause, boundary speeds, finite
fuel, and swept terrain contacts.

### A three-map trek

Press **E** for a continuous survey of all twelve sites. The first approach
is the same as the first **S** map. Each site you map for the first time
adds 500 points and 20 fuel to the normal delivery and gentle-landing
awards, subject to the 100-unit tank limit. White sites give no credit.
Some legs must revisit a site to satisfy the minimum range. At four stars
**N** starts the next approach, preserving the tank, score, total deliveries
and running log. The first arrival on a new map has no minimum distance.
After map 3 the last report stays available until you choose another mode.

One tested route uses 14 qualifying deliveries. Fly **3 2 4 2 1**, then
**2 4 3 1**, then **4 3 1 3 2**. The pilot test in `tests/electron-starter-lander.test.mjs`
uses only the usual launch, tilt, drift brake and burn controls, ticking
the simulation at 50 Hz. It finishes with 65,718 points. Consecutive
minimum ranges of 350 and 500 can force two opposite jumps in a row.
Plan for the return trip before committing to the first jump.

## BUGZAP — Bugzap

**L** reviews the last 24 attempts. Compare base value, drop bonus, streak
and dodges with points actually earned. Misses and interrupted shots are
marked separately. Left/right browses while play is frozen. L or Space
restores play or pause. Restarting preserves the log until exit.

**B** starts Storm. A miss costs a drop and each drop adds five to the
next award. A spark targets the marked location. Evading it adds ten to the
next hit, capped at thirty. A hit clears any incoming spark. D, R and E show
the drop, streak and evasion components. Each speed has a separate Storm
record. **B** returns to the standard game.

**C** starts a ten-try challenge or returns to endless mode. A row of
markers tracks completed attempts. A plus marks a hit and a minus a miss.
The tenth attempt must finish before the result is graded. The report shows
hits, longest streak and score. Each speed remembers its best completed score
and corresponding hit count until exit, separately from the endless best.
A breach before completion ends the round without a challenge record.
R repeats the chosen mode and 1–3 starts it at a different speed.

A small white launcher, outlined bug and long white beam appear on a sparse
black field. **Z/X**, **A/D** or left/right move the launcher; **Space**, **W** or
up fires. One beam may be active at a time. **P** freezes movement, firing and
physics. R clears the current score, shot count and hit count while retaining
this activity session's best score. **1/2/3** starts a fresh attempt at trainer,
normal or quick speed, preserving the best. These multiply bug speed by 0.65,
1 or 1.25; the default is normal. **H** opens a range guide and restores the
previous pause state when closed. P is ignored while the guide is open.

Trainer speed predicts where the beam tip would meet the bug if fired
now. A yellow V marks that position, including a possible bounce during
flight. A circle appears when the launcher is within 22 units of the mark.
The beam still flies from the actual launcher position.

The bug sweeps horizontally, drops at each edge, and becomes faster with each
completed round, up to a finite cap of 255 units/second before the selected
multiplier. Each hit scores 25 times the round, plus five for each wall
drop since that bug appeared and a consecutive-hit bonus of 0, 5, 10, 15,
then 20 points, capped thereafter. Compare firing early with waiting for a
bounce. The header shows the current value and both bonuses. A hit flashes
the actual award, including any drop during flight.
A missed beam clears the streak
without changing the accumulated score. A hit starts a fresh, higher bug and
shows its award with a short expanding burst. Reaching the defended height
ends the game. These
movement, scoring and progression rules are independently designed.

The beam extends up to 220 logical units behind its tip, clipped at the launch
height. Collision intersects horizontal and vertical relative-motion intervals,
so a bug crossing the beam between frames can still be hit. Physics uses fixed
0.02-second steps, bounded catch-up work and short repeated movement commands.
The display shows score, round, best, streak, readiness, selected speed and
hit rate, with a danger line and warning as the bug descends. Before any shot the hit-rate
function returns 100, thereafter it reports integer `100 * hits / shots`.
Tests cover movement and speed bounds, one-shot gating, moving-target swept
hits and misses, bounded streak bonuses, defeat, help/pause state, difficulty
changes, shot accounting and retained best score.

### Timing lab

T opens three frozen situations. Press 1 for a crossing, 2 for a bounce
and 3 for the last descent. Move with Z/X. The prediction uses the same
swept collision calculation as a scored shot. Space commits it. Advance
one 20 ms frame with N, ten with J, or play with P. An outcome stops the
clock. R resets the situation. T returns to a fresh game in the previous
mode and at the previous speed. An interrupted scored attempt belongs
to its original run. Practice leaves the records and log untouched.

Try 2, Z, Space and four presses of J. The bounce adds 15 to a base
award of 75. In situation 3, wait 25 frames without firing to see the
deadline. Restart and compare an immediate shot.

### Timing relay

**T M** starts six legs in a row. The second lap mirrors the three
situations with less time to launch. Each leg starts paused. The deadline
applies to firing. The beam can arrive later. Move with Z/X, launch with
Space and advance with N, J or P. Return moves on after an outcome.
Compare the six launch frames, hits and streak awards in the final report.
R retries, showing the successful timings from your best completed relay
this session. M returns to solo practice. T starts a fresh game.

For a 640-point run, press J six times, Space and J six times. On the next
leg press Z, Space and J four times. On the third press Space and J twice.
Repeat with X instead of Z. Allow the outcome to display before each Return.

## GOMOKU — Fivefold

**L** at setup cycles opponents. Builder plays for its own lines. Guard also
blocks an immediate win. Tactician, the default, weighs developing threats on
both sides. Hints and guided puzzles always use the full evaluation.

**E** tests a move without adding a stone to the board or the undo history.
It reports an immediate win, counts winning replies and warns if the other
side can finish first. Try **T T T H E**. Playing J10 threatens L10 and J12.
In the stock browser player tap a cell to move the cursor and press Space
to commit. Taps during setup leave the first-player choice intact.

**T** at setup starts six tactics exercises. T advances and R retries.
**H** offers a move. **V** reveals immediate wins for each side, even when
one square serves both players. Try position 3 for a crossing fork or 5 for
competing wins. The opening objective earns credit once. Undo permits another
line of play. Puzzle results stay separate from match totals. In setup **D**
and **O** change individual marker colours and avoid a colour clash.

Twenty grid lines enclose **19 by 19 cells**. C cycles Classic, Night and
Paper in setup or during play. Human counters are solid and computer
counters are rings. Both occupy cell centres. U takes play back through
the last human move, including a subsequent reply. A computer opening
is preserved. Z/X and colon/slash are additional movement keys. Coordinates A–S and 1–19, a move count, a cursor
and a last-move marker help the player follow the board. This follows the
observed board/counter convention while retaining newly drawn geometry.

The first-player menu explicitly offers **Y / 1 / Space / Return** for the
human and **N / 2** for the computer. These Y/N labels use the player's
perspective; the historical guide's computer-perspective question reverses
their meaning. **WASD or arrows** move the cursor; **Space or Return** places a
counter. An occupied cell is reported without consuming the turn.

Five or more contiguous counters win on a horizontal, vertical or diagonal
axis; edges never wrap. The complete winning line flashes. A full 361-cell
board with no winner is a draw. **Space after a result** or **R** starts a
rematch with the same first player. **F** reopens the first-player choice.
The session keeps wins for each side and draws. Taking back a finished
game retracts its result. Abandoning an unfinished board scores nothing.

**H** moves the cursor to a suggested cell and explains why. You can
accept it with Space or move elsewhere. Asking for advice never places a
counter and does not enter the move history. The opponent explains its
own decisions after each reply.

Tactician takes an immediate win before blocking an immediate human win.
Otherwise it scores empty cells within two positions of existing counters.
It counts distinct cells that could win on the following turn, checking
both ends of each line and stones beyond a single empty space. This lets
it create or block a double threat, even across two broken lines.
The computer weighs its own and opposing threats, contiguous patterns,
open ends and the centre. Equal scores retain
row-major order. An empty-board computer opening goes directly to the centre.
Search is bounded by the 361-cell board and four axes, without recursive or
random search. Tests cover both starters, legal moves, occupied rejection,
all winning axes and overlines, edge handling, tactical priorities,
deterministic fallback, draws, and the winning-line coordinates used for display.
