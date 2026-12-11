# Drawing with letters and walking through a wall

On 10 December 2026 we used the archived English cassette in ElkJS. We typed
the lines below and inspected the screen after each Return. The two additional
cases in the [input runner](https://github.com/CrispStrobe/crispbasic/blob/10373e3703cf339502a99e59d6c7712341292ddc/validation/electron-starter-workflows-20261210/observe.cjs)
are `turtle-paint` at position 536 and `solver-paint` at 588. Its
[frame hashes](https://github.com/CrispStrobe/crispbasic/blob/10373e3703cf339502a99e59d6c7712341292ddc/validation/electron-starter-workflows-20261210/frames.json)
provide repeatable checkpoints. The runner waits 140 display frames per line,
except for 400 after loading a maze. No guest code or variables were read.

## TURTLE

In the new program, type `GRID` first unless the book tour selected it for you.
Use a fresh page. The following observations are from the emulated cassette.
The new grid accepts the same inputs and reaches the same positions.

| Input | Visible result |
| --- | --- |
| `PROCCHANGEPAINT("O")` | The paint indicator changes to O. |
| `PROCRIGHT(45):PROCFORWARD(5)` | Five O marks run northeast from (1,1). The cursor reaches (6,6). |
| `PROCCHANGEPAINT("R")` | The O marks remain. The paint indicator changes to R. |
| `PROCLEFT(45):PROCFORWARD(2)` | R marks lead north to (6,8). |
| `PROCRIGHT(135):PROCFORWARD(3)` | The cursor reaches (9,5) facing southeast. |
| `PROCLEFT(225):PROCFORWARD(2)` | The cursor reaches (7,5) facing west. |
| `PROCRIGHT(12)` | The turn is rejected. The heading stays west. |
| `PROCRIGHT(315)` | The heading changes to southwest. |
| `PROCFORWARD(30)` | The bottom edge stops the diagonal at (3,1). |
| `PROCCHANGEPAINT("AB")` | The program refuses a two-character mark. R stays selected. |

In our version `PAINT O` is a shortcut. `LINE` resumes line drawing.
Use `Z` to undo a whole line, including its changes to the selected mark.

## SOLVER

The archived program accepted the following lines.

| Input | Visible result |
| --- | --- |
| `PROCGETMAZE(1)` | The turtle faces north at (4,2). |
| `PROCCHANGEPAINT("X")` | The indicator changes to X. |
| `PROCRIGHT(45):PROCFORWARD(3)` | Three X marks lead to (7,5). |
| `PROCPENUP:PROCFORWARD(3)` | The next leg leaves a gap. The turtle occupies a wall cell at (10,8). |
| `PROCPENDOWN:PROCLEFT(45):PROCFORWARD(1)` | The cursor reaches (10,9). An X is visible in the wall. |

To try those coordinates in our own 15 × 9 interior, press **Return** and
enter `PROCGETMAZE(4)`, then `FREE`. Follow the last four lines of the table.
Our wall is at y = 5. You enter it on the first diagonal leg. The start
label S remains visible over any paint. Use `SAFE` to reset the trail, then
`F 3` to see a blocked step. Try `R 90:F 9:L 90:F 4:L 90:F 7` to finish
in 22 steps including the two steps taken before the wall.

These new layouts, rule choices and parsers are independent. Neither activity
runs arbitrary BASIC from its prompt. See the [teaching
specification](specs/teaching.md) for controls and limits.

## More experiments

[Further prompt trials and exercises](https://github.com/CrispStrobe/crispbasic/blob/df3c30fb4f22499d44bbfad2a951dc49d389c289/validation/electron-starter-depth-20261210/book.md)
cover arithmetic, fractional distances, counted loops, guard conditions and
maze selection. Try defining a shape that calls another one. In SOLVER compare
the shortest path on BIG 1 before and after closing the gate at (29,7).
