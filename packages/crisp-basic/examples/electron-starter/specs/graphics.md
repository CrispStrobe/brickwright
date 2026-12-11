# Graphics and sound behaviour specifications

SPDX-License-Identifier: BSD-3-Clause

This describes the six independently authored activities after the 10 December
2026 improvements. The initial prototype specifications preceded implementation;
subsequent work uses the documented controls and visible motifs recorded in the
[original-screen comparison](../VISUAL-REVIEW.md). Layouts, drawing procedures,
geometry and sound choices are new. Historical references are observations,
not shipped assets or evidence of exact reproduction. See
[PROVENANCE.md](../PROVENANCE.md) for the development record.

## Shared design

Each source runs independently in full BBCSDL, using 1280 by 1024 logical
graphics coordinates and a 40 by 32 text grid. CLOCK and PIANO use MODE 1.
SKETCH, PATTERNS, ISLAND and PLANETS use MODE 9. Timed input polling accepts either
case for letter controls; Q finishes the activity. State and geometry procedures
are callable independently by native tests. Graphics use BASIC primitives;
there are no external pictures or third-party melodies.

The canonical sources remain standalone. The generated collection supplies
separate menu companions for activity-to-menu return and session continuity;
those packaging transformations are qualified separately from the source
programs. These activities are not qualified for original Electron hardware.

## CLOCK

A standalone launch asks for hours 0–23, minutes 0–59 and seconds 0–59. Return at
the hours prompt selects noon. Other empty, non-digit or out-of-range fields
prompt again. Q leaves the activity. When the
packaged INTRO has a valid session clock, CLOCK restores it and includes time
spent in other activities instead of asking again. R opens time entry; leaving
a valid clock stores its running value for subsequent visits. Unrelated or
invalid shared state is ignored.

1 shows the numbered analogue dial, 2 shows large seven-segment digits and
3 combines the dial with digital time. Space cycles through these views.
4 or R starts a reset. The dial has distinct hour, minute and second hands. Hands include the smaller time units.
Elapsed `TIME` hundredths drive the clock, with fractional hundredths retained
through midnight, signed timer wrap and menu visits. This is a running clock set
by the learner, not an automatic reading of the operating system's wall clock.

The main test interfaces are `FNclockDigits`, `FNclockValid`, `PROCclockSet`,
`PROCclockAdvance`, `FNclockText$`, `PROCclockStore` and `PROCclockRestore`.
The store/restore contract preserves the tick of the last whole second, so
repeated menu transitions do not discard fractions.

### Reading and setting a dial

Press L to practise on a separate dial. Two questions ask the learner to
set hands, one asks for the time in 24-hour notation and three ask for an
earlier or later time. The last question crosses midnight. Up/down moves an
hour and left/right moves one minute with 24-hour wrap. Alternately enter
four digits. Return or Space checks the answer. Invalid fields allow
correction without using an attempt. H shows a scale hint, A reveals
the answer, N skips and L returns to the live view. Only first-try correct
answers add to the score. After round six, Space shifts the earlier examples
by an hour. Q ends CLOCK. Only the live clock is shared with INTRO.

## SKETCH

**Space** switches between two sets of controls on the canvas. The default
accepts arrows or WASD, with **F** toggling line and row fill. With cassette
controls, use the arrows to move, **D** for drawing lines and **F** for row
fill. This keeps the two meanings of D separate. **H** opens a guide and a
short drawing exercise. Any key except Q returns to the same picture, including
an unfinished preview.

| Keys | Drawing action |
| --- | --- |
| **1–7** | Choose red, green, yellow, blue, magenta, cyan or white. MODE 9 keeps all seven inks visible alongside the 40-column controls. |
| **0** | Erase by drawing over a mark. This also works with filled shapes. |
| **8** | Move without leaving ink until the next ink selection. |
| **P** | Manually raise or lower the pen. A manually raised pen stays up when ink changes. |
| **J K / N M** | Move diagonally up-left, up-right, down-left or down-right. |
| **+ / −** or **[ / ]** | Set the step to 4, 8, 16, 32 or 64. |
| **L B O T** | Anchor a straight line, box, oval or right triangle. The triangle's right angle stays at the anchor. |
| **Space during a box, oval or triangle** | Switch between outline and solid fill. |
| **G** | Preview a bucket fill. Steer the crosshair onto black, choose 1–7 and inspect the area before confirming. |
| **R** | Cycle reflections through left/right, top/bottom, both and off. Gold circles mark the reflected cursor positions. |
| **E** | Cycle fine, medium and bold widths for freehand strokes, lines and dots, including erasing. |
| **Enter outside a preview** | Stamp a dot at the cursor. |
| **Enter / X** | Commit the preview as one mark or cancel and return to its anchor. Backspace also cancels. |
| **U / Y** | Undo a mark or redo it with the original geometry and ink. |
| **C** | Clear the picture and discard redo. U restores the cleared picture until a new mark is made. |

The cursor starts at (640,480) with the pen down and step 16. Movement stays
within (64,160)..(1216,800). Row fill uses a horizontal span at each new
endpoint. Existing ink or the frame bounds it on each side. It leaves adjacent
rows alone. For example, press **+ + 6 B K K K Enter** to draw a cyan box.
Press **8 N N 2 F** and then the up arrow to fill a green row inside it.

For the bucket, try the same box followed by **8 N N 2 G Enter**. The whole
connected black interior turns green. An open boundary lets the colour spread
to the frame. Move during the preview to try another region or press **X**
to back out. The bucket leaves existing ink alone. Confirming a bucket over
ink still stores the gesture, even when no pixels change.

For a four-pane window, start a fresh sketch and press **R R R + + 6 T K K K
Enter**, then **8 N N 5 G Enter**. Undo removes the fill in all four panes
together. Press R to turn off reflection and fill individual panes instead.

An explicit shape works with the pen raised. Boxes, ovals and triangles require two
nonzero dimensions. A line needs distinct endpoints. Preview, cancelled
edits and pen-up travel consume no slots and keep the redo branch. Each
committed mark occupies one of **512 slots** for endpoints, ink, shape,
reflection and width. All reflected copies share that slot.
A new branch replaces redo. At capacity, new marks are refused before they
can alter the picture. Undo returns to the start of the removed mark.

`PROCsketchKey` and `PROCsketchMove` update state without drawing.
`PROCsketchReplay` redraws stored marks in order before the preview and cursor.
Rebuilding the canvas prevents trails on software renderers that ignore XOR.
The art and studio tests check actual pixels around a bounded row fill,
connected regions, reflected shapes and wide erasers. They compare the
whole canvas after a sequence of edits with a direct drawing.

In the web player a tap selects ink on the palette, places a dot, applies
a bucket or moves the lifted pen. Dragging sizes a selected shape from the
point where the drag began. The preview commits on release. A tap with a
shape selected uses the existing anchor. Freehand drags record a series
of segments. Each segment can be undone individually. Pointer coordinates
are scaled from the displayed canvas into BASIC coordinates and bounded by
the frame. The unmodified web edition passes each sample into the BASIC
drawing procedures. Saved projects therefore include both keyboard and
pointer marks. An edited listing keeps its own input handling.

## PIANO

**Tab** switches keyboards without losing the score. The cassette tour opens
the Electron layout, with 17 chromatic keys `Z S X C F V G B N J M K , L . / :`.
At the initial register these run from A3 to C♯5, with C playing middle C.
O stops recording and P enables it. The default elsewhere is Studio with
13 chromatic keys `A W S E D F T G Y H U J K`, starting at C. N toggles
recording, Z deletes, C clears and P plays or stops.

**Up/down** or brackets shift the starting octave within 3–7 for Studio
and 4–7 for Electron. The highest key reaches C♯8, pitch 249. The active
key is highlighted where visible. With recording off, playing a key or
pressing Space leaves the tune untouched. Existing notes remain visible.

**2/4/8** chooses a half, quarter or eighth note. **Space** enters a rest of
that duration. The score holds 96 notes and rests, each with its own octave
and duration. A full score still accepts replacements. Additional entries
sound without displacing anything. Two staves show a moving window of 24
entries. The upper counter gives the total and the line below gives the
visible interval. Ledger lines distinguish low and high notes between C3
and B5. Above B5 the pitch class appears in the fifth octave. The number
under every note gives its sounding octave.

| Keys | Effect in the editor |
| --- | --- |
| Left/right | Move one slot and listen. An outline marks the editing position. |
| 1 / 9 | Go to the first note or resume appending at the end. |
| R | Switch between replacing the selected slot and inserting before it. Playing a note or rest advances the cursor. |
| 2 / 4 / 8 | When recording, also change the selected slot's length in place. |
| Backspace / Delete | Remove the selected slot, or the last slot at the end. |
| 0 / 5 | Clear the tune, or undo and redo the last edit, including clearing. A new edit replaces that one saved state. |
| 6 | Mark a phrase boundary. Move in either direction to select an inclusive range. Press 6 again to deselect. |
| Return / 7 | Play once or loop. Either key stops playback. Without a mark the range goes from the cursor to the end. At the append position it covers the entire tune. |
| 3 | Listen to the same range with the notes hidden. Reproduce each pitch and rest at your own speed. Backspace gives a hint. Return replays or stops. 9 retries and 3 restores the editor. |
| ? / Q | Read the guide or leave the activity. |

Pitch matching accepts equivalent keys on either keyboard. It counts
misses and hints separately and gives directional feedback. Rehearsal
preserves the tune, cursor, selected range and undo state. See the
[worked phrase and cassette trials](https://github.com/CrispStrobe/crispbasic/blob/a465f533a13616dfa9d791faf221183a058eb9d5/validation/electron-starter-studio-20261210/piano.md).

**+ / -** changes tempo by 10 BPM within 40–240, initially 150. Each eighth
note lasts `3000 / BPM` centiseconds. Quarter and half notes last two and
four times as long. The active slot stays highlighted throughout its duration.
New tempo takes effect after the current slot. Notes, rests and deletion
interrupt playback. Q silences the instrument. It uses one synthesis channel.
Rests and stop operations flush that voice to zero amplitude without closing
and reopening the mixer. SOUND's 1/20-second durations round upward. Each grid
boundary flushes the old voice. Fractional centisecond deadlines avoid
cumulative rounding drift, handle signed TIME wrap, and space notes after a
stalled frame.

`PROCpianoRecord`, `PROCpianoStore`, `PROCpianoUndo`, `PROCpianoTempo`,
`PROCpianoPlayStart`, `PROCpianoPlayAt`, `PROCpianoPlayStep`, `PROCpianoSound`
and `FNpianoPitchAt` expose the same score/playback state used by the interactive
loop. `FNpianoTicks` and `FNpianoDuration` express the two clock units explicitly.

## PATTERNS

**Type any two digits** to replace the radial demonstration with a pair
of crossed fans. The first digit leaves the current drawing in place.
**X** or Backspace cancels that digit. The second starts the new drawing
immediately and selects a different six-ink palette. The digits influence
the spread and ripple of the fans, with new random variation each time.
To repeat a particular design exactly, press **Return**.

Try **3 4**, then **P** to pause. **Space** adds one group and keeps the
drawing paused. Use **left/right** to change the spread, **up/down** for
ripple, **M** to remove the mirror half, and **C** to cycle the four palettes.
Both parameters range from 1 to 30. The drawing updates in place, preserving
progress. **V** hides the controls and draws to the edges of the window.
Another V restores the controls. New digit pairs also work in full view.
**P** resumes an unfinished drawing or replays a finished one.

**N** starts another radial design. **R** first reseeds the generator from
TIME. Both restore the controls. The three radial families use quarter turns
about (640,496) in the control view, within radius 336. Left/right changes
the turn increment. Mirroring adds the reflected quarter turns.

**F** cycles through all eight families. **D** displays the complete preset
for the current family. **J** tries a fresh variation of that family, keeping
the digit pair if one is in use. **H** pauses drawing to offer an experiment
in English or German. F can also change the family from the lesson.

| Family | Left/right | Up/down |
| --- | --- | --- |
| Pinwheel, Braids, Petals | Angle per group | Radial modulation rate |
| Fans | Origin spread | Sweep ripple |
| Lissajous | Horizontal frequency | Vertical frequency |
| Rose | Turns around the centre | Radius oscillations |
| Twin wheels | Revolutions of the long arm | Counter-rotations of the short arm |
| Chord wheel | Multiplier on a ring of 160 points | Additional steps around the ring |

**G** pauses and draws construction lines on the last group. Press **Space**
to advance a group and **U** to go back one. Space after group 160 restarts
at group 1. **S** bookmarks the current recipe and construction step in
memory. **B** swaps the bookmark with the current drawing and pauses.
Both drawings retain their geometry, palette and mirror setting. A second
S replaces the bookmark. The current view size and guide settings apply to
both versions. Q discards the session.

`PROCpatternControl` handles the digit buffer and control state.
`PROCpatternGroup` constructs four or eight lines for radial designs and
fans. The curves and chord wheel use one segment plus an optional reflection.
The drawing procedures consume no randomness, so repainting a partial
design preserves its geometry. The main loop draws four groups between
input polls. `PROCpatternAdvance` caps each call at sixteen groups, and
`PROCpatternBatch` uses that limit. Each finished design holds at **160
groups** until the next action.

The crossed fans and two-key interaction draw on the [observed
workflow](../WORKFLOWS.md). The formulas, palettes, parameter controls,
animation speed, presets and additional families are independent choices.

## ISLAND

The cove cycles through day, dusk and night every 36 seconds. The sky
changes every 12 seconds. Look for passing birds, drifting clouds, a
setting sun, reflections and a crescent moon. **1/2/3** holds a chosen
light. **A** restores the cycle. **P** or **Space** pauses the animation.
**B** adds a sailboat to the free scene. **T** adds wind. Automatic gusts
in the last third of each cycle are independent of the lighting hold.

**W** opens the wave lab and **S** opens sailing school. Press the same
key again to return to the cove or the other key to switch directly.
Both activities keep their settings when switching. **H** opens field
notes, suspending time until you press a key. **Q** exits from any view.

### Wave lab

The turquoise curve shows an ideal travelling wave. Watch the white float
at x = 160. It moves vertically while crests pass it. The turquoise ruler
below spans one wavelength. Use **C** for a dashed gold comparison wave
with amplitude 48, wavelength 480 and period 3.20 seconds. It starts in
phase with your wave at the float. Try changing one setting at a time.

| Keys | What changes |
| --- | --- |
| Up / Down | Amplitude from 0 to 96 in steps of 12. The crest is one amplitude above the centre line. |
| Left / Right | Period from 0.80 to 6.40 seconds in steps of 0.40 seconds. |
| + / − | Wavelength from 160 to 960 in steps of 80. |
| N | Advance by exactly one quarter of your current period and pause. Four steps make one cycle. |
| Enter | Check the current experiment. A wrong answer reveals a hint. |
| R | Restore the original wave and restart the three experiments. |

Try **P W**, then **Down Down Enter** to reach amplitude 24.
Press **Right** eight times, then **Enter**. At length 480 and period
6.40 seconds the speed is 75 graphics units per second. Try **+ + +**,
then **Left** four times and **Enter**. Length 720 divided by 4.80 seconds
restores the original speed of 150. Length 960 with a 6.40-second period
works too. The display rounds speed. The checks use the full ratio.

### Sailing school

Steer the gold dot on the boat using the arrows. Visit each ring as it
turns gold, then dock at the square. On course 2 check the drift forecast
before every sideways move. A current can shift you one row up or down.
Vertical moves stay in the same column. Course 3 adds triangular reefs.
A blocked move leaves the boat and its log unchanged. Sailing is turn-based
and remains available while the sky is paused.

**G** suggests a first move and the shortest remaining distance to the
current target. The search uses the same current and reef rules as the
boat. **U** takes back a move, including any buoy reached. The log holds
200 moves and the wake shows the most recent twelve. **R** restarts the
course. **Enter** after docking advances to the next course, wrapping
after course 3. Each course remembers its best result in the current run.
Try to match the tested routes of 20, 18 and 18 moves.

The open sea uses `FNcoastY`, `FNwaveY` and `PROCislandBoat`. The wave lab
uses `FNwaveOffset` and `FNwaveSpeed`. Both the boat and the breadth-first
hint search use `FNsailNext`. Native and SDL tests in
`tests/electron-starter-island.test.mjs` and
`tests/electron-starter-island-sdl.test.mjs` cover the three courses,
experiments, blocked moves, undo, German controls and the float's actual
pixel displacement after a quarter period.

## PLANETS

The sphere view shows projected grids, stars and a moon that makes one
orbit in 12 simulated seconds. A mask hides the far moon behind the nearer
globe. Press 1 or 2 to freeze a near or far pass. Up/down tilts the view
in five-degree steps from 0 to 40 degrees. Compare the far pass at the
default 15 degrees with 40 degrees, where part of the moon becomes visible.
G toggles the path. **J** stops on the first hundredth of a simulated
second at which the two discs change between separate, overlapping and
fully nested. The gap readout gives projected centre distance. Overlap
measures the common lens as a percentage of the moon disc. Full overlap
hides the moon only when it is behind the planet.

**V** switches to four model planets orbiting a fixed star. Select a planet
with **1–4**. **E** cycles its eccentricity from 0 to 0.5 in steps of 0.1.
**A** pauses at the closest point and **F** at the farthest. The distance
and speed gauges use unprojected model units and simulated seconds. Up/down
changes the projected height of the orbital plane in ten percentage point
steps from edge-on to 40%. **G** toggles dots at equal time intervals along
the selected orbit. Changing the view angle can distort their apparent
spacing.

**H** suspends animation for a short experiment. V on the lesson page switches
topics. H returns to the selected simulation. **P or Space** pauses or resumes.
**+ / −** select speeds from 1x to 4x. **R** resets time and left/right pause
and step half a second. The animation repeats at 48 seconds. Time spent paused
or reading help is discarded.

`PROCwireProject` applies the selected tilt. The fixed-angle test interface
`PROCwirePoint` preserves the rotated radius and supplies projected coordinates
and depth. `PROCwireSphere` clips drawing to the near hemisphere.
`PROCorbitAt` solves Kepler's equation by Newton iteration for the current
eccentricity. The periods of 12, 16, 24 and 48 seconds determine the
semi-major axes using the same gravitational parameter. Each body responds
only to the central star. The displayed sizes are illustrative.
`PROCplanetOrder` sorts bodies including the star by depth with stable ties.
The [worked experiments](https://github.com/CrispStrobe/crispbasic/blob/a465f533a13616dfa9d791faf221183a058eb9d5/validation/electron-starter-studio-20261210/explore.md)
cover both the geometry and the projected views.

## Verification

The art suites exercise shape previews, erasing, cursor restoration, fan
generation, sky controls and projection. SDL pixel checks distinguish the
visible, obscured and partly visible moon. Music tests cover both key maps
and mixed rhythmic values. The launcher also exercises shared time.

| Test file | Contract exercised |
| --- | --- |
| [electron-starter-graphics.test.mjs](https://github.com/CrispStrobe/crispbasic/blob/a60b3d68f52ca7f3386a4a6441b17cad634b0712/tests/electron-starter-graphics.test.mjs) | Clock validation/rollover/shared fractions; original sketch bounds; note mappings; symmetry; coast/wave/boat bounds; orbit ordering; sphere projection; planet pause and speed. |
| [electron-starter-sketch.test.mjs](https://github.com/CrispStrobe/crispbasic/blob/a60b3d68f52ca7f3386a4a6441b17cad634b0712/tests/electron-starter-sketch.test.mjs) | Step controls, pen-up motion, retained colours, undo/redo branches, capacity/recovery, and actual native VDU colours during replay. |
| [electron-starter-music.test.mjs](https://github.com/CrispStrobe/crispbasic/blob/a60b3d68f52ca7f3386a4a6441b17cad634b0712/tests/electron-starter-music.test.mjs) | Octave bounds, note/rest/octave pairing, 24-slot viewport, deletion, printing toggle, tempo boundaries, playback completion/interruption, stalled frames and timer wrap. |
| [electron-starter-sdl.test.mjs](https://github.com/CrispStrobe/crispbasic/blob/a60b3d68f52ca7f3386a4a6441b17cad634b0712/tests/electron-starter-sdl.test.mjs) | Actual interactive entry points, populated rendered frames, changing piano samples and a note-to-rest transition through the SDL audio mixer. |
| [electron-starter-launch.test.mjs](https://github.com/CrispStrobe/crispbasic/blob/a60b3d68f52ca7f3386a4a6441b17cad634b0712/tests/electron-starter-launch.test.mjs) | Packaged menu companions, return/relaunch, relocated paths and INTRO time reused across activity visits. |

These checks establish the stated modern implementation contracts. They do not
establish historical timing, pixel identity or original-hardware execution.
