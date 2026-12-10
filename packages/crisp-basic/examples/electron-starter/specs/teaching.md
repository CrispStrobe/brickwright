# Teaching and demonstration programs

These are new BSD-3-Clause programs written from the functional brief. They
contain original text, drawings, sounds, exercises and maze layouts. No historic
program listings, recordings, cassette bytes or screen images informed the
initial implementation. The subsequent [original-screen comparison](../VISUAL-REVIEW.md)
identifies historical differences; this document specifies the prototypes,
not verified reproductions of the original activities.

Each source has a short entry point (`PROCmain`, then `END`) and ordinary BBC
BASIC procedures/functions below it. Pure state operations can be exercised by
the native interpreter without entering an interactive loop. Full interactive
programs target BBC BASIC for SDL: MODE 1 uses the 1280 by 1024 logical graphics
space and 40-column text; MODE 6 provides 40-column text. Q exits every program.

## INTRO

An original welcome offers a short geometric drawing and three-note sound
demonstration. A numbered menu explains the whole eighteen-program collection,
including the introductory first four programs. Selecting a known entry uses
`CHAIN @dir$+name$+".bbc"` for generated tokenized companions; the path therefore
follows the installed program directory. Each editable `.bas` also runs
directly through CrispBASIC's SDL source launcher. A failed launch reports the
error and returns to the menu. Page
navigation and the demo are repeatable. Nothing is executed from arbitrary user
input.

## KEYBOARD

A short typing exercise presents original lower-case phrases. It measures the
time in centiseconds, advances only for a correct character, counts wrong keys,
and reports accuracy and correctly typed characters per minute. Q cancels at
any stage; R restarts after the result. Empty `INKEY$` values do not count as
characters. A zero-duration result has a safe denominator.

## BIORHYTHMS

A date-arithmetic and sine-curve demonstration explicitly says that the
historical biorhythm idea does not predict health, ability or the future.
It accepts a birth date and a later reference date with Gregorian validation
for years 1 through 9999, including the 100-year and 400-year leap-year rules.
An ordinal-day function starts 1 January 1 at day zero. Three labelled curves
use periods of 23, 28 and 33 days and show 31 days centred on the reference
date. Invalid dates and a reference date before the birth date prompt again.
Q exits and R repeats with new dates.

Public logic: `FNleap(year%)`, `FNmonthDays(month%,year%)`,
`FNdateValid(day%,month%,year%)`, `FNdayNumber(day%,month%,year%)`, and
`FNcycle(elapsed%,period%)`.

## MESSAGE

An original explanation describes why cassette collections once asked users to
change sides and explains that these modern files are selected directly. A key
continues between two small pages; Q exits. No historical text is reproduced.

## GREETER

A small rule-based conversation toy remembers the entered name and one of
three greeting styles for the current run. It identifies itself as a scripted
toy, accepts bounded text, offers fresh greetings, permits changing the name or
style, and exits on Q. It does not claim understanding or artificial
intelligence.

## RIVERGAME

The farmer must take a fox, chicken and grain across a river. The boat carries
the farmer alone or the farmer with exactly one item already on the same bank.
Leaving the fox with the chicken, or the chicken with the grain, without the
farmer ends the round. Transporting all four to the far bank wins. Original
simple bank/boat/item drawings show every state. Empty boat, fox, chicken and
grain have distinct keys; R restarts; Q exits. Invalid choices do not move the
boat. A move status distinguishes unavailable cargo, a safe move, a loss and a
win.

Public logic: `PROCriverReset`, `FNriverSafe`, `FNriverWon`, and
`PROCriverMove(cargo%)`; cargo 0 is an empty boat, 1 fox, 2 chicken and 3 grain.
Global `bank%(0..3)` stores farmer followed by the items, with 0 near/1 far;
`riverStatus%` is 0 for rejected, 1 for safe, 2 for loss and 3 for victory.

## TURTLE

The drawing toy accepts F distance, B distance, L degrees, R degrees, U (pen
up), D (pen down), C (clear and reset), H (help), and Q. Positive/negative
numeric arguments are parsed strictly and limited to a useful range. Forward
movement is clipped at the canvas edge, so neither the turtle nor its line
leaves the drawing area. A movement procedure updates state without drawing;
pen-down segments are retained in a bounded 2048-line array. Redrawing those
segments and one cursor keeps the cursor clean and preserves the picture after
help. Reaching the line limit asks the user to clear; pen-up travel still works.
Heading 0 faces right and 90 faces up. The original help includes a square and
a spiral idea.

Public logic: `PROCturtleReset`, `PROCturtleMove(distance)`, `PROCturtleTravel(distance)`,
`PROCturtleTurn(degrees)`, `FNnumber(text$)`, and `FNisNumber(text$)`.
State uses `turtleX`, `turtleY`, `turtleAngle`, `turtlePen%`, plus the previous
position. Bounds are x 32..1248 and y 224..928. Lines stop at the first boundary
hit; overshoot is discarded.

## SOLVER

An original 17 by 11 maze is editable with W/A/S/D movement, space toggling a
wall, B placing the beginning, and E placing the exit. P animates a breadth
first search and highlights the reconstructed shortest route. R restores the
original layout, C clears internal walls, and Q exits. Outer walls remain
fixed and endpoints stay open and distinct. Each cell is enqueued at most
once; unreachable searches finish after at most 187 queue removals, and path
reconstruction is also bounded by the cell count. Q cancels animation.

Public logic: `PROCmazeInit`, `PROCmazeClear`, `PROCmazeSearchStart`, and
`PROCmazeSearchStep`. `maze%(x%,y%)` is 0 for open or 1 for wall;
`mazeStartX%/mazeStartY%` and `mazeEndX%/mazeEndY%` identify the endpoints.
`mazeSearch%` is -1 while editing, 0 while running, 1 when a route is found, and 2 when no route
exists. `mazeVisited%` counts removed queue entries. State procedures have no
waits, key reads or drawing.

## Validation

Native BBC BASIC tests use the actual procedures from each program. They check
century leap years, month/day rejection and ordinal date differences; legal,
unavailable, losing and winning river moves; turtle turns and first-edge
clipping; and both reachable and unreachable maze searches with finite visit
counts. Additional source checks verify the entry structure and licensing.
