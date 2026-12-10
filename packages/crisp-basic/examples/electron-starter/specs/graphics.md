# New graphics and sound prototypes

These specifications were written from the supplied behavioural brief before
the corresponding implementations. The six programs are new BSD-3-Clause work.
Their text, layouts, geometry, controls and sound choices are independently
designed. No historical program source, listing, binary or screenshot was used.

This describes the initial prototype design. The subsequent
[original-screen comparison](../VISUAL-REVIEW.md) identifies historical
differences; these specifications are not a fidelity claim.

## Shared design

Each source is a standalone BBC BASIC program for the full BBCSDL SDL runtime.
It uses `MODE 1`, the 1280 by 1024 logical graphics plane and a 40 by 32 text
grid. Text fits within 40 columns. A short heading, compact instructions and
visible feedback make the activity usable without another program. Every
interactive loop uses timed `INKEY$` polling, handles its empty result and
accepts either case for letter controls. `Q` exits. No direct memory access,
assembly, external assets or third-party melody is required.

Each file starts with its SPDX licence and original-work notice, calls
`PROCmain`, then ends before its definitions. This permits regression tests to
run the same state and geometry definitions with a small console-only harness.
Graphics remain in separate procedures where practical.

## Clock

The learner enters hours (0–23), minutes (0–59) and seconds (0–59). Non-digits,
empty entries and out-of-range values are rejected with a short explanation.
`Q` also exits during entry. The main view presents a digital time and a round
analogue face with minute ticks, a shorter hour hand and contrasting second
hand. The hands account for the smaller time units. `R` returns to time entry.

Time advances from elapsed `TIME` hundredths, retains fractional hundredths
between updates, and wraps from 23:59:59 to 00:00:00. It must not depend on frame
count. The elapsed calculation also handles the signed `TIME` counter crossing
its wrap boundary.

Test interfaces:

- `FNclockValid(h%,m%,s%)` validates numeric fields.
- `FNclockDigits(text$,maximum%)` validates the entry grammar and range.
- `PROCclockSet(h%,m%,s%,tick%)` sets `clockSeconds%`, `clockLastTick%` and
  `clockRemainder%`.
- `PROCclockAdvance(tick%)` consumes elapsed hundredths.
- `FNclockText$` formats the state as exactly `hh:mm:ss`.

## Sketch

`W`, `A`, `S`, `D` move a cursor in 16-unit steps within a framed drawing area
from (64,160) to (1216,800). The pen begins down. `P` toggles pen up/down;
`1`, `2`, `3` select the three visible ink colours. `C` clears the canvas while
preserving cursor position and chosen pen settings. A small exclusive-or
cursor can be removed without erasing the drawing. A status line shows pen
state, ink and coordinates. Movement clamps to the canvas boundary and makes
no marks when the pen is raised.

Test interfaces:

- `PROCsketchInit` sets `sketchX%`, `sketchY%`, `sketchPen%`, `sketchColour%`.
- `FNsketchClamp(value%,minimum%,maximum%)` clamps a coordinate.
- `PROCsketchMove(dx%,dy%)` updates old/new coordinates and `sketchMark%`.
  The flag is true only for pen-down movement that actually changes position.
- `PROCsketchKey(key$)` changes movement/pen/colour state without rendering.

## Piano

The keys `A W S E D F T G Y H U J K` play chromatic notes from C to the next C.
The screen draws eight white and five black keyboard keys, marks the most
recent note and displays the note name and its position on a five-line staff.
There is no melody playback. Every keystroke uses channel 1, a short fixed
duration and an immediate-flush channel flag so rapid play stays responsive.
`Q` exits and silences sound. Unknown keys and empty input are ignored.

Test interfaces:

- `FNpianoIndex(key$)` returns 0–12, or -1 for no mapped note.
- `FNpianoPitch(index%)` returns BBC SOUND pitch 100 plus four per semitone,
  or -1 for an invalid index.
- `FNpianoName$(index%)` returns the note name.
- `FNpianoStep(index%)` gives staff displacement in diatonic half-spaces.

## Patterns

Each new image chooses an independent seed-driven eightfold radial design,
using reflections as well as quarter turns. The centre is (640,496), and
all geometry stays in a radius of 336 units. Sixteen groups of symmetrical
segments are drawn per batch before checking the keyboard. `N` clears and
starts another pattern; `R` reseeds from `TIME` and starts again. Completed
images remain visible until a new pattern is requested. The display reports
the batch count so the bounded drawing progress is visible.

Test interfaces:

- `PROCpatternInit` sets per-pattern random choices and progress counters.
- `PROCpatternPoint(radius,angle)` produces `patternX`, `patternY` relative
  to the origin.
- `PROCpatternMirror(x,y,turn%,reflection%)` produces `mirrorX`, `mirrorY`
  using quarter-turn and optional reflection symmetry.
- `PROCpatternBatch` draws no more than sixteen segment groups.

## Island

An original coastal scene places a low island, three rounded hills, a small
cluster of stylised trees and a triangular-sail boat above an animated sea.
Horizontal ripples move according to elapsed `TIME`; the boat follows a
bounded horizontal path with gentle vertical motion. The geometry is generated
with formulas and simple primitives. The sea area is redrawn in bounded
frames, while the land and title remain stable. `Q` ends the view.

Test interfaces:

- `FNcoastY(x)` returns the coast profile for x in 0–1280.
- `PROCislandBoat(tick%)` computes `boatX`, `boatY` from elapsed hundredths.
  The boat stays within the scene and has a repeating path.
- `FNwaveY(x,row%,tick%)` returns the animated height of a sea ripple.

## Planets

This is an illustrative orbit and depth model, not a scale model of the solar
system. Four distinctly sized bodies orbit a central star along flattened
ellipses. A caption explicitly says that sizes and speeds are illustrative.
The farther half of each orbit is drawn before the star, and near bodies are
drawn after it. All bodies, including the star, are sorted by a computed depth
so their overlap is consistent. Labels list the chosen invented body names.
`Q` exits; a bounded frame is followed by timed input polling.

Test interfaces:

- `PROCplanetsInit` allocates and fills the four-body arrays and star slot.
- `PROCorbitPoint(radius,angle)` computes `orbitX`, `orbitY`, `orbitDepth`.
- `PROCplanetsUpdate(tick%)` updates body positions using elapsed hundredths.
- `PROCplanetOrder` fills `planetOrder%()` from farthest to nearest, including
  the star at index 0. Depth ties preserve ascending body index.

## Acceptance

Native console regression tests exercise the actual definitions: clock input
validation, subsecond retention, midnight/multi-day rollover and signed timer
wrap; sketch bounds, pen and colour changes; every piano mapping, empty input
and pitch interval; symmetry transforms; coastal/wave/boat bounds; orbit
projection and stable depth ordering. Whole-source acceptance and the separate
full SDL smoke gate establish runnable entry points and rendering/input.
