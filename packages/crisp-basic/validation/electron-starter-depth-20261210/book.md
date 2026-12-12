# Programming the turtle and comparing maze strategies

The English and German programs share the same command words. These exercises
use new code, layouts and examples. The last section records the separate
keyboard experiments on the English cassette.

## Build a drawing command

Open TURTLE and enter these lines individually. The book tour starts on GRID.
A direct launch starts on FREE. Both pages keep their pictures when you switch.

```text
GRID
CLEAR
TO BOX REPEAT 4 [F N; R 90]
DO BOX 3
TO PAIR DO BOX N; F N; DO BOX N*2
INK 3; DO PAIR 4
LIST
```

The lower square has side 4, the upper square side 8. The first small square
is still present. Press Space to close the list. **Z** removes the entire last
drawing command, including the ink change. **EDIT BOX** loads the definition
into the prompt. Use Left, Right and Backspace to change the turn from 90 to
45. Return saves it, Down cancels. Try `DO PAIR 2` again. The caller now uses
the revised shape. Switch to FREE for larger distances.

* `TO name body` stores a drawing procedure with a numeric input N. `DO name`
  supplies 1 by default. Definitions are checked with N = 1 when saved and
  checked again with the supplied value and active page at each call.
* Name up to eight procedures with one to ten letters each. A procedure may
  use earlier procedures. Direct or indirect recursion and invalid edits leave
  the previous definition intact. `DROP BOX` frees the slot. Calling PAIR
  after dropping BOX reports a missing recipe before drawing anything.
* **LIST** previews all slots. **EDIT** retrieves the complete line, even
  beyond the visible width. Up recalls the previous command on an empty line.
  The library lasts until the activity exits. CLEAR preserves the definitions.
* GRID accepts `FOR I=1 TO 5:PROCFORWARD(I):PROCRIGHT(90):NEXT`. Try the
  increasing legs away from the edge. A line or loop body can start with an
  equality test, as in `FOR I=1 TO 6:IF I=3 THEN F I:NEXT`. A false
  condition still validates its body. Use `+`, `-` and `*` in arguments.
  Multiplication takes precedence. Parentheses delimit book calls.
* The limit is 120 characters per line, 16 commands per body, 1 to 36 repeats
  and 576 expanded actions. A bad final iteration leaves the picture unchanged.
  A valid drawing that reaches the edge or the 512-stroke limit stops there.
  One undo reverses the entire operation.

## Teach a maze robot

Open SOLVER and press Return for typing. Try the following sequence.

| Input | What to look for |
| --- | --- |
| `MAZE 7`, then `RULE RFLB` | Imagine taking the first open direction, starting with right, then forward, left and finally back. |
| `STEP` | The first decision turns right and moves east. The status gives the corresponding turtle commands. |
| `GO` | The robot returns to its first position and heading after four moves. It stops on detecting a cycle. |
| `RESET`, `RULE LFRB`, `GO` | A left-hand rule reaches the exit in 22 moves on this layout. |
| `LAB` | Five of the 24 priority orders reach the exit here. Four use a shortest route. An asterisk identifies them. |
| `MAZE 4`, `LAB` | No priority order reaches the exit from this start. Close the comparison, then enter `RULE BEST` and `GO` for a shortest route of 22 moves. |

Space closes LAB. During GO, press a key to pause or Q to quit. STEP makes
one decision and advances one cell. GO resumes. Z still undoes an individual
step or turn. A reset or map change starts a new walk with the selected rule.
The robot respects walls in SAFE mode. FREE remains an unscored manual sandbox.
Use a blank Return, then T, to edit the walls. Try making a shortcut or
trapping the start, then press Return to run LAB again.

The four letters must form a permutation of F, R, B and L. The default BEST
uses breadth-first search from the current cell. Other rules see just the four
adjacent cells. A repeated position **and heading** is sufficient to prove a
cycle for these deterministic rules on a fixed map. There are at most 540
such states in the 15 by 9 interior and 2,400 in the 30 by 20 interior. LAB tries each order from S facing north,
without moving the active turtle, changing its paint or consuming undo space.

SOLVER also accepts arithmetic and counted lines such as
`FOR I=1 TO 3:F I:NEXT`. It validates every iteration before moving. A
wall or the exit can then interrupt a valid sequence. Numeric inputs are
bounded to three digits. The parenthesized `PROCFORWARD(2.5)` moves two
cells, as observed. The short form uses whole steps. Use FREE for 45-degree
turns and SAFE to restore wall checks and scoring.

## Switch to the full 30 by 20 grid

Choose **8**, **9** or **0** in the editor, or press Return and type a BIG
command. The editor shows the cursor coordinates. **C** clears the interior
at the current scale. **1** through **7** load the smaller puzzles. Choosing
a new layout or clearing replaces the current edits. All maps support wall
and endpoint editing, animated search, manual walking, paint, undo, the
24-rule LAB and automatic walks. The large grid uses half-size cells and
a smaller direction marker, keeping the entire maze visible.

| Editor | Prompt | Independent layout | Shortest walk | Rules reaching E |
| --- | --- | --- | ---: | ---: |
| C on a large board | `BIG 0` | Empty field for building a maze | 48 | 6 |
| 8 | `BIG 1` | Weirs with a hidden shortcut | 68 | 0 |
| 9 | `BIG 2` | A depth-first generator carves connected tunnels through 150 rooms using a fixed seed | 112 | 2 |
| 0 | `BIG 3` | Offset gateways in concentric courtyards | 68 | 0 |

Try **8** and follow the cursor readout to (29,7). Press Space to close the
shortcut. **P** runs the search and **N** advances one cell when paused.
The shortest distance from (4,2) to (6,14) grows from 68 to 104. Open
the gate again. Press Return and type `RULE BEST`, then `GO`. Compare
this with `BIG 2` and `LAB`. Can a rule reach the exit while seeing only
the four neighbours? Can it match the route found by breadth-first search?

The [native tests](../../tests/electron-starter-book.test.mjs) check all
264 pairs of map and priority rule against actual robot walks, and run BEST
on all eleven boards, including the blank large field. The [BBCSDL tests](../../tests/electron-starter-book-sdl.test.mjs)
use the real keyboard paths for listing, editing, cancellation, pausing and
switching strategies in English and German.

## Replaying the archived prompts

On 10 December 2026 we ran the English image with the
[existing ElkJS setup](../electron-starter-workflows-20261210/README.md).
Only keyboard input, tape transport and visible screens informed these
observations. Two complete runs produced matching SHA-256 hashes at all
36 checkpoints. With the same external inputs, run from the repository root.

```sh
evidence=validation/electron-starter-depth-20261210
node validation/electron-starter-workflows-20261210/observe.cjs \
  /path/to/elkjs /path/to/Intro_E.uef /scratch/book-run "$evidence/book-cases.json"
cmp /scratch/book-run/frames.json "$evidence/book-frames.json"
```

The [input file](book-cases.json) records each line and its wait in emulator
callbacks. The [hash file](book-frames.json) includes the initial display as
checkpoint 1 in each trial. The output directory should stay outside the
repository. No original code, images, ROMs or emulator are included.

| Trial | Visible observations |
| --- | --- |
| `book-turtle`, 2–5 | Moving by 2+3 reached (1,6). Turning by 45*2 faced east. A four-iteration loop drew a square returning to (1,6). Moving by 3*2 reached (7,6). |
| `book-turtle`, 6–12 | A negative move was refused. A distance of 2.5 advanced two cells. A right turn of 450 faced south. Negative left and zero forward were refused. Five increasing legs using I ended at (7,3) east. A true equality moved one more cell. |
| `book-checks`, 2–7 | Zero distance, zero right turn and 0.5 distance were refused. A move by 3.9 reached (1,4), 45.5 turned northeast and 2+3*2 reached (9,12). |
| `book-checks`, 8–12 | False and true equality tests left the cursor at (9,12) and advanced to (10,13), respectively. A FOR line with an IF before its movement left the position unchanged. Turning by 720 kept the heading. Negative right was refused. |
| `book-solver`, 2–10 | On map 1 the arithmetic move reached (4,7). Two 45-degree turns faced east. After five steps, negative and zero moves were refused, 2.5 advanced to (11,7), and negative left was refused. A four-leg loop with I crossed the wall and ended at (9,9) facing east. |
| `book-solver`, 11–12 | GETMAZE with 1+2 produced a complex layout starting at (15,1). The screen was still drawing after 400 callbacks. Waiting 2,300 resolved it. GETMAZE with 8 then showed an empty grid with the cursor at (1,1). |

The bounded interpreters implement selected forms of these inputs. The new
TURTLE loop deliberately checks its IF guard independently on each iteration,
so the matching third iteration does move. Our SOLVER uses its own layouts at two
scales, rejects MAZE 8 and starts with collision checks. The named shape editor,
rule lab, cycle detection and route comparisons are independent extensions.
These trials do not demonstrate full BBC BASIC command compatibility.
