# Two games, ten keyboard trials

On 10 December 2026 two runs in the [pinned ElkJS environment](../electron-starter-workflows-20261210/README.md)
produced the same [125 display hashes](tactics-frames.json). These observations use
only the visible 640 × 512 display and the keyboard. All times below count emulator
callbacks from the end of the initial Space tap, including its release delay.
They do not measure real hardware speed.

## GOMOKU

The coordinates below label the 19 columns A to S from left to right and the rows
1 to 19 from top to bottom. The cursor starts at A19. The runner chooses the same
colours as the earlier trials, answers N to go first, then moves with Z, X, colon
and slash. Each placement uses Return, followed by 850 callbacks. The first three trials begin
with the same three exchanges.

| Turn | Human | Computer |
| --- | --- | --- |
| 1 | J10 | K9 |
| 2 | M10 | K8 |
| 3 | I10 | K7 |

Changing just the fourth move produces three distinct responses.

| Trial | Human turn 4 | Computer turn 4 | Observation |
| --- | --- | --- | --- |
| `centre-gap` | L10 | K10 | Blocks I10 J10 **gap** L10 M10 and makes a vertical four open at K6 and K11. After the human plays A1, K6 wins. |
| `side-gap` | K10 | L10 | Blocks I10 J10 K10 **gap** M10. The game still awaits another move. |
| `both-open` | H10 | K6 | Both ends of K6 to K9 are open. G10 now gives the human a four with open ends at F10 and K10. The computer chooses K5 and wins immediately. |

Both wins reached the rematch question and a 1–0 tally. A static mixed-mode
display blemish near K13 and a stripe across the lower board are already present
before play. Neither is counted as a stone.

### When to play the crossing fork

Two further trials share eleven human moves. In order these are
`J10 M10 K10 E5 C7 E9 G7 L7 G12 D7 E6`. The computer now has M6, N5, O4 and Q2.
The human is one move away from making two independent threats.
Both trials sample the screen 100 callbacks after placing E7, while the
computer is still thinking, then again 750 callbacks later.

| Trial | Human choice | Computer response | Result |
| --- | --- | --- | --- |
| `fork-now` | E7 makes horizontal and vertical threats at F7 and E8. | P3 fills the gap on the M6–Q2 diagonal. | Computer wins 1–0. |
| `fork-after-block` | P3 blocks the diagonal first. After the reply, E7 creates the same two threats. | R1 after P3, then F7 after E7. | E8 completes E5 to E9. Human wins 1–0. |

Compare `fork-now-13` and `fork-after-block-14` to see the same cross with
different diagonal positions. In both, F7 would finish C7 through G7 and E8
would finish E5 through E9. The observed blocks and wins establish the move
choices in these positions. They do not establish the general search strategy.

In **Fivefold**, use **C** to choose a palette on the opening screen. **D**
changes the dot and **O** changes the ring. Each skips the other marker’s
colour. Press **T** at setup, or **F** then **T** during a match to
start tactics. **T** advances, **R** retries, **H** suggests and **V** marks
immediate winning cells for both sides. A plus and a cross can occupy the same
square. Try turning on V in position 5 before playing K10. For a different
kind of fork, position 3 rewards creating two threats on perpendicular lines.
Play J10, let the computer close one gap and find the other. Position 4 reverses
the roles. **U** lets you branch from the seed position. Each puzzle counts once
when the opening objective is solved. Finishing the line leaves match totals alone.

## BUGZAP

The player starts by tapping Space to leave the introduction. In each pulse
trial the player then waits, holds X for 45 callbacks, releases for four, holds
Space **once** for the stated duration and leaves every control alone through
game over. The row and column here count 16-pixel cells from zero. Each positive
run shows a single aligned encounter, the target disappearing and returning
near the top, then the final score. The two longer holds include earlier misses.

| Trial | Space start | Hold | Selected display evidence | Final score |
| --- | ---: | ---: | --- | ---: |
| `pulse-10` | 59 | 160 | The target passes from row 2 to 31, never aligning on a shot. | 0 |
| `pulse-20` | 69 | 5 | Column 19, row 2 at the start. The target appears at row 3 during the pulse and later returns at row 1. | 20 |
| `pulse-55` | 104 | 28 | Alignment at column 20, row 5 at tick 125. Row 6 at 127, clear at 131. | 50 |
| `pulse-35` | 84 | 46 | Alignment at column 19, row 8 at tick 123. Row 9 at 125, clear at 129. | 70 |

These trials isolate the visible scoring encounters much more closely than
the earlier multi-burst totals. Firing no more shots after the first contact
still gives the same four scores. The archive shows the score at the end.
There is no per-contact readout establishing an exact scoring equation.
The 70-point case in particular cautions against simply multiplying a
visible row number by ten.

The `idle` control shows the target at row 2 at ticks 3, 62, 124, 186, 249,
308, 311 and 437 while its column changes. A downward spark reaches the rail
at tick 308. In `pulse-10`, the selected samples showing successive rows
2 through 31 are the following.

```text
62 64 70 76 82 88 94 100 105 111 117 122 129 135 140
145 151 156 161 166 171 176 180 185 191 196 200 205 209 213
```

The first row-2 sample is already partway through that row. Subsequent samples
are typically six callbacks apart near the top and four or five near the bottom.
The samples measure the cadence of visible rows during this burst. An intervening
display can be blank during an update. No fixed wall-clock descent period is implied.

In our **Bugzap**, **B** starts Storm. Every missed shot costs a drop and every
drop raises the next award by five. Move outside the brackets after the bug
locks onto your position. Dodging earns ten toward the next hit, up to thirty.
A hit clears an incoming spark and pays the displayed award. D, R and E
separate descent, consecutive-hit and evasion bonuses. The three speeds
have separate Storm records. **B** returns to standard play, **C** starts the
ten-shot challenge and **H** pauses for help. These timings and awards are
independent design decisions.

## Replay

Use the same local emulator, ROMs and tape as the earlier observer.
Supply a scratch directory outside the repository for the generated inputs,
unpublished display buffers and hashes.

```sh
suite=validation/electron-starter-depth-20261210
node "$suite/tactics.mjs" "$scratch/tactics.json"
node validation/electron-starter-workflows-20261210/observe.cjs \
  "$elkjs" "$tape" "$scratch/frames" "$scratch/tactics.json"
cmp "$suite/tactics-frames.json" "$scratch/frames/frames.json"
```

The inputs and hashes are separate from the new games. For the native and
full SDL runtimes built as in the main starter instructions, run
`node --test tests/electron-starter-tactics*.test.mjs` to check all six
objectives, both broken fours, competing wins, undo, keyboard journeys,
Storm timing, individual awards, loss conditions and records.
