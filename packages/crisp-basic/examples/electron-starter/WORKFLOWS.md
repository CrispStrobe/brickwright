# English cassette observations and design brief

On 10 December 2026 we ran the English UEF image of the Introductory Cassette
as an external **black box**. We advanced the tape, typed commands and keys on
an emulated Electron, and inspected the displayed results. See
`validation/electron-starter-workflows-20261210/observe.cjs` in the repository
for exact inputs and `frames.json` for hashes. The adjacent gallery shows
only our new BBCSDL programs. The
[User Guide, chapter 4](https://www.acornelectron.co.uk/ugs/electron/acorn_computers/ug-english/chapter004_eng.html)
is additional context. These notes describe one archived image, without
claiming that all physical releases agree.

## Later boards, landing rewards and successive contacts

The new 88 cassette trials add 619 display checkpoints, bringing the series
to **232 runs and 1,547 checkpoints**. Reproduction instructions and
limitations are in `validation/electron-starter-followup-20261210`.

* On boards 5 and 6, purple travels at about 2.41 and 2.85 times red's
  coasting speed over equal straight stretches. Delaying acceleration
  changes the choice at a board 2 crossing despite identical steering.
  At that junction, the lane already reached explains more than a prediction
  based on the held key.
* Two matched pairs on the second delivery suggest 30 units of fuel before
  costs. Moving 136 display pixels fell short and 138 qualified. On a later
  approach, safe landings in the same place earned 10, 20, 30 or 40 points.
* Sixteen successive BUGZAP contacts yielded 360 points. Extrapolating
  the one-contact result would give 170. Fourteen descent traces show
  decreasing time per row and changes between two observed rates.

These experiments guide the questions in the independent [game labs](specs/games.md).
They leave the original general-purpose algorithms open.

## Further controlled runs

The preceding 54 trials in `validation/electron-starter-field-20261210`
bring the total to 144 runs and 928 display checkpoints. Over equal
straight stretches the DODGEMS rival went from 0.81 to 2.02 times the
coasting player's speed across boards 1–4. The BUGZAP single-contact
results fit `10 * (r - floor(r / 6))` at all 29 tested pre-shot rows.
The tenth credited MARSLANDER landing reached 150 points and 257 fuel
without an obvious change to the terrain. See that report for the
conditions, counterexamples and checker.

The earlier 25 additional trials in `validation/electron-starter-lab-20261210`
include the transition to board 2 in DODGEMS, a sixth credited landing,
opposite blocks against a double-ended four, four BUGZAP trigger durations
and individual teaching dialogues. See that directory's README for timings,
limitations and reproduction instructions. Our own games use independent
rules. In particular, the pursuit tiers and track layouts in
[the games guide](specs/games.md) describe Circuit Courier.

## Visible behaviour to support

| Program | What we could see or do in emulation | Direction for the new activity |
| --- | --- | --- |
| INTRO | Answer a tape motor question, watch a welcome, press Space, see a 15-name index, practise Escape, see a 24-hour example, enter hours, minutes and seconds and choose whether to move on. | Make following that index possible. Keep fast access to everything. Explain the next step before the first activity, teach the return key and offer time entry. Teach manual and automatic transport as optional steps with immediate transitions. |
| KEYBOARD | After the instructions, experiment with lock state, then use a keyboard map to find a character. A wrong Space is identified by name. Individual times and the running average are part of the lesson. | Teach modifiers and measure attempts. Use a keyboard that matches the learner's computer. |
| SKETCH | Start with Space. Arrows move, seven numbers select inks, 8 moves without a mark, 0 erases. D and F change drawing and filling. C clears. | Provide equivalent tools with visible modes and a way back from a mistake. |
| PIANO | Space opens two rows of playable keys. C plays middle C. Up/down change register. O stops adding marks while preserving existing ones. P resumes notation. A played melody accumulates on the stave. | Add a switchable two-row instrument. Preserve composition, score editing and playback. |
| DODGEMS | The cassette shows nested tracks with gaps at the middle of each side. Its instructions describe single versus double lane changes depending on speed. | Offer streets and a three-ring route with a preview of the next lane change. |
| BIORHYTHMS | Enter two sets of day/month/year fields. 1 February 1980 to 2 March 1988 gives 2,952 days. Space reveals a plot with a marked reference day. | Show dates and elapsed time, offer inspection of the curves. Keep this a maths exercise. |
| CLOCK | Escape from the face brings up four choices. Hands, digits, both or a reset with three fields. The time advances during display changes. | Allow immediate switching without losing time, plus a readable dial and enlarged digits. |
| GOMOKU | The setup lets the user cycle board and piece colours, accepting each with Return. The controls include Z/X and colon/slash. | Offer colour choices and alternate keys with distinguishable markers on our own board. |
| MESSAGE | Identifies five upcoming demonstrations and asks for a side change without rewind. Space advances. On this archive a sequential read can lead into GREETER. | Make the turn interactive and show where the guided tour goes. Keep the four book exercises accessible separately. |
| PATTERNS | Instructions describe two successive number keys to request the next design. | Allow two-digit input alongside direct manipulation. |
| MARSLANDER | The cassette labels Z/X as rotation. The guide specifies Y/X. An unpowered descent ends with impact speed and score. | Accept both left keys and retain our own flight model. |
| BUGZAP | The intro explains the descending target, scoring and Z/X plus Space. | Keep the familiar controls and independently designed scoring. Offer a short ten-try challenge. |
| ISLAND | Palm trees over a small island with animated water. | Add wind, day, dusk, night and a boat to our own scene. |
| PLANETS | Overlapping gridded bodies, a field of stars and a moving smaller object. | Use an original star field, overlapping grids and a moon. Let users freeze and inspect the effect of tilt on occlusion. |
| BYE | A retrospective and product page leads via Space to a centred farewell. The farewell stayed on screen during further key presses. | Reflect on the visit, offer a coding idea, then hold a closing screen with an obvious return path. |
| GREETER | After a question about the visitor's day, it asks for a name, learns a greeting for that person and invites another visitor. | Remember several visitors, let the learner change or forget replies. |
| RIVERGAME | The opening explains both banks, boat and unsafe pairings. Figures and procedure traces appear during play. | Keep the independently drawn journey, optional hint and undo. |
| TURTLE | Starts north at (1,1) on a numbered grid. Forward 3, right 90, forward 5 ends at (6,4) facing east. Pen up leaves a gap, pen down marks the next move. | Provide a 30 × 20 grid and the five observed movement and pen spellings alongside short commands, a route hint and independent free drawing. |
| SOLVER | Starts on a similar grid. Loading maze 1 puts the cursor at (4,2). A sequence of turns and moves goes around a wall to the finish at (6,14). We could also cross a wall and overwrite part of it. | Allow a turtle walk through our own editable mazes. Report the cell ahead, block walls by default, offer a free walk, undo steps and compare the walk with a shortest path. |

## Replay a short example

The book exercises are described in Masoud Yazdani,
[*Start Programming with the Electron*](https://archive.org/details/addison-wesley-start-programming-with-the-electron),
Addison-Wesley, 1983, chapter 6, p. 46 for the maze example. At the historical
SOLVER prompt we typed `PROCGETMAZE(1)` and used movement commands. We saw
additional layouts with 2 and 7. Our solver offers seven small boards, three large puzzles and
an empty 30 × 20 field. All support interactive steps.

In our TURTLE, select `GRID` first (automatic on the book tour). Enter each
of the following lines with Return. These are user inputs tested on the
original and in the new activity.

```text
PROCFORWARD(3)
PROCRIGHT(90)
PROCFORWARD(5)
PROCPENUP
PROCLEFT(90)
PROCFORWARD(3)
PROCPENDOWN
PROCFORWARD(2)
```

Check for a gap from (6,4) to (6,7), then a mark ending at (6,9). In the new
version use `Z` to undo the last move. The extended command set also accepts paint stamps and multiple actions
joined with a colon.

We do not deduce algorithms, exact timings, full grammars, physics or AI from
these screens. We did not list, disassemble or port the programs. The new
activities use independent words, artwork, music choices, rules and code.

## Controlled comparisons

Each row below describes new trials on the same English image. Case names
refer to the optional replay driver. Times count emulator callbacks, including
a four-callback release after a held key. They are useful for reproducing a
trial with this driver. No conversion to hardware seconds is assumed.

| Trial | Observed on the archived program | What to try in the new activity |
| --- | --- | --- |
| DODGEMS, `drive-coast`, `drive-turn`, `drive-fast` | From the same top-left approach at 31 points, hold for 114 ticks. Coasting stayed on the outside and ended in a collision at 43. Slash (down) crossed two tracks at the top opening. Slash with Space crossed one. The two turns showed 40 and 49 points at release. | In the paused game choose T. Queue I to move in at the next bridge. Compare speed 3 with 5 from the outer ring. Look for the white destination circle. O requests an outward move and K cancels. |
| GOMOKU, `computer-first`, `player-first` | Accept the grid, change one colour once and the other twice. Answer Y or N to the starting-player question. Repeat X then Return four times. With a head start, the computer extended a diagonal to five while the player made four along the bottom. In the other trial its second counter blocked the bottom row after two adjacent player stones. | Try both openings. Press H for a suggestion and its reason. U lets you try a different response. The trials illustrate two choices the program made and leave the full decision rule open. |
| MARSLANDER, `fall`, `burn`, `rotate` | Starting 380 ticks after the Space tap, coast for 55 or hold Space for 55. The impact readouts were 215 and 281 m/s. Holding Z for 35 first and then Space for 55 yielded 211 m/s. That last burn also starts later. All three scored zero. | Compare a short Space burn with B for continuous thrust. Watch the braking cue, tilt, drift and final velocities. Our velocities, terrain, pads and rewards are independent. |
| BUGZAP, `fire-10`, `fire-20`, `fire-35`, `fire-55` | Wait 10, 20, 35 or 55 ticks after starting. Hold X for 45, then use the same three Space holds. Final scores were 0, 20, 70 and 50 respectively. Positive runs flagged a new record. These are totals across the input sequence, not known per-hit awards. | At speed 1 follow the aim marker. Compare an early hit with a lower one. The score display separates the drop and streak bonuses. |
| TURTLE and SOLVER, `turtle-paint` and `solver-paint` | The programs accepted `PROCCHANGEPAINT("X")`, colon-separated turns and moves, and 45-degree turns. In SOLVER a pen-up diagonal entered a wall. Another command marked a wall cell. | Try a paint stamp in GRID. In SOLVER, use Return then FREE for unrestricted walking. SAFE restarts the scored route. The walls in the editor stay intact. |
| ISLAND and PLANETS | The later captures show water down to the lower edge and two full overlapping foreground globes. Subsequent frames show the waves change and the small yellow object move. | Pause the sea or freeze a moon pass and change the tilt. |

## Follow-up runs and exercises

The [second series](https://github.com/CrispStrobe/crispbasic/blob/df3c30fb4f22499d44bbfad2a951dc49d389c289/validation/electron-starter-depth-20261210/README.md)
adds 18 trials with 174 repeatable display checkpoints. Use the linked
inputs and hashes to test these observations independently.

* **MARSLANDER** gave 10, 20, 30, 40 and 50 points on successive credited
  landings, with fuel readings of 112, 129, 146, 163 and 180. A separate
  vertical hop returned too close and left the score at 10. Net fuel
  includes consumption. The 35 m/s impact at the end failed.
* **BUGZAP** gave 0, 20, 50 and 70 after individual bursts with at most
  one visible contact each. During the long miss, the early descent samples
  were usually six callbacks apart, the last four or five. With no firing
  the target was still on row 2 at callback 437. The archive shows final
  totals. An exact internal award formula remains undetermined.
* **GOMOKU** blocked broken fours on K10 and L10. In a separate race K5
  finished its own five. Playing the E7 fork immediately lost to P3. Blocking
  P3 first, then playing E7 after R1, allowed E8 to win after F7.
* **Book activities** accepted selected arithmetic and counted loop forms.
  An IF inside one archived FOR line left the position unchanged. Our TURTLE
  checks the guard on each iteration. SOLVER offers an optional FREE mode,
  editable large maps and automation alongside its default wall checks.


## Recorder, clock and creative activities

The [additional input logs and display hashes](https://github.com/CrispStrobe/crispbasic/tree/a465f533a13616dfa9d791faf221183a058eb9d5/validation/electron-starter-studio-20261210)
cover 14 trials with 104 repeatable display checkpoints. Together with the
earlier work we repeated 65 trials and matched all 401 sampled displays
against their respective references.

| Archived English program | Try in the bilingual version |
| --- | --- |
| INTRO needed an extra stop prompt and a further Space during manual loading. Both paths led to the same KEYBOARD opening. | Choose G, H and 1 or 2. Practise Q to return, set a time and begin. Esc on the web canvas exits the tour. |
| CLOCK advanced through midnight while switching from reset to digits to the combined display. | Start at 23:59:45. Use 2 then 3. Enter a practice round with L, leave with L and check the live time. |
| SKETCH added green on just one sampled row after F and Right. | Compare F with G, preview a reflected fill and undo the entire group with U. |
| PIANO kept earlier notes visible after O. With spaced taps, note 19 opened a fresh stave. | Switch to the Electron layout. Play C V B, press O, try N M, then P and C. Return plays the recorded notes. Scroll back with 1 or the arrows. |
| PATTERNS held the drawing until another pair of digits. Repeating 00, 34 or 99 gave a different picture in each trial. | Repeat a pair for a variation. Use Return for the same picture. Save a comparison with S and alternate with B. |

These observations cover the displayed results of specific actions. For
example, the number of visible notes does not establish how many notes the
historical program could remember.
