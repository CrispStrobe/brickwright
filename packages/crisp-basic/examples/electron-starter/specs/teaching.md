# Teaching and demonstration programs

These are new BSD-3-Clause programs with independently authored text, drawings,
sounds, exercises and maze layouts. The initial teaching prototypes were
written from the functional brief. The subsequent
[original-screen comparison](../VISUAL-REVIEW.md) identifies historical
differences; the [process record](../PROVENANCE.md) distinguishes implementation
from later research. These specifications do not claim exact reproductions.

Each source has a short entry point (`PROCmain`, then `END`) and ordinary BBC
BASIC procedures/functions below it. Pure state operations can be exercised by
the native interpreter without entering an interactive loop. Full interactive
programs target BBC BASIC for SDL: MODE 1 uses the 1280 by 1024 logical graphics
space and 40-column text; MODE 6 provides 40-column text. Q exits an activity;
when launched through INTRO it returns to the browser or next tour card.

## INTRO

Both launchers run the same INTRO listing. The optional H lesson at the
cassette index teaches the difference between manual and computer-controlled
motors. Choose 1, S to stop, Q to rehearse leaving a program, T to set a time
and P to play. With 2, the stop is automatic and Space starts the next file.
Both paths start KEYBOARD as the first tour stop. M backs out at a decision.
This is an exercise in operating the equipment with immediate transitions.

In the web player each activity has a new interpreter. The menu adapts its
two CHAIN calls to seven printer bytes carrying a numeric destination or
language change, launch state and clock. Only bundled activities take part.
The activity exit uses the same record. The controller keeps the visit mask,
accounts for time between runs and validates the numeric destination against
the manifest. User drafts run separately. The native package keeps its
file-based transitions.

The welcome includes geometric drawing and a short sound. G opens a guided
index, B opens the book tour, Space opens the browser and Q exits. The browser has two pages of
nine and ten programs. Up/down wraps through all 19 names and left/right
changes page, clamping the last row if needed. The highlighted entry has
a short description, controls and a visit marker after the first return.

Type a full name or number from 1 to 19 followed by Return on either page.
Empty Return starts the selection. N/P changes page, H opens help, T sets
the collection clock, D repeats the welcome, G opens the main tour, B opens
the book tour and Q exits. INTRO remains number 18 and BYE is 19. The input
accepts up to 36 characters and Backspace, trims spaces and reports an
unrecognised name. Arrows discard partial text. Tab opens a card immediately.
`?`, `?3` and `?piano` plus Return show a card with controls, an exercise and
the source filename. Space or Return launches, any other key goes back.

The main tour follows the observed INTRO index. Its 14 launch cards begin
with KEYBOARD and end with BYE. The index accepts T to set the clock and
2 to skip to PATTERNS on side B. The book tour visits GREETER, RIVERGAME,
TURTLE and SOLVER. Space or Return opens the first card. At a tour card,
left/right or P/N browses with wrap, R repeats the last launch if available,
Q returns to the browser and Space or Return launches. Finishing a program
advances the tour or returns to the browser at the last stop. Progress marks
indicate visits, including when a learner leaves an activity early.

Press L at the welcome, either tour index or a tour card to switch between
English and German. In the browser enter L, EN or DE with Return. A switch
reloads the matching INTRO and restores the selection, progress and clock.
It never marks the selected activity as visited. Program names and command
keys remain stable. Inside an activity first quit to its parent screen.

INTRO launches `menu/name.bbc` or `menu/de-name.bbc` beneath its own directory. The packager produces
these menu companions with a guarded return to `intro.bbc` or `de-intro.bbc` after the
activity finishes. BBCSDL keeps `@dir$` at the initial INTRO directory across
CHAIN; the return must not climb to its parent. The package includes the
corresponding generated `.bas` source so
the return behaviour is inspectable. The canonical `.bas` and `.bbc` files at
the package root remain standalone: direct launch does not acquire a return
CHAIN. Paths follow the package directory, including after relocation into a
path containing spaces. A failed launch reports the problem and returns to the
menu; input never supplies an arbitrary path or BASIC command.

The collection reserves static integer variables across CHAIN:

| State | Contract |
| --- | --- |
| `Z%` | Only the launcher cookie `&454C53` enables a generated activity return. A language switch uses `&454C54`. Clear it when leaving the collection. |
| `S%` | Visited bit mask indexed by browser position. Marked on return. |
| `T%` | 0 for free browsing, 1–14 for the main tour, 15–18 for the book. |
| `U%` | Selected index 0–18. Restoring it determines the page. |
| `Y%` | Page saved with an activity launch. During a language switch, -1 identifies the welcome, -2/-3 the tour indexes, 0 the browser, 1–18 the exact tour card. |
| `V%` | Clock cookie `&434C4B`; identifies valid shared clock state. |
| `W%` | TIME tick corresponding to the stored whole second. |
| `X%` | Seconds since midnight, constrained to 0–86399. |

T accepts `HH:MM:SS` or three fields with Return after each. Hours range
from 0 to 23 and minutes and seconds from 0 to 59.
Invalid entries prompt again; Q leaves the previous time unchanged. CLOCK
restores valid shared state only for a menu-launched session, adds elapsed
TIME, and stores the result when leaving. The saved tick preserves fractional
seconds, so other activities do not stop the clock. Direct CLOCK launch retains
its own time-entry flow. Both the shared clock and the launcher cookies are
cleared when the collection exits.

Public logic: `PROCmenuInit`, `PROCmenuMove(delta%)`,
`FNmenuChoice(text$)`, `FNmenuNumber(text$)`, `FNmenuUpper$(text$)`, and
`FNmenuClockValid(text$)`. `FNmenuRead$` handles interactive navigation and
`FNmenuInfo$(index%)` displays a card. CLOCK's restoration and storage contract
is exercised through `PROCclockRestore(tick%)` and `PROCclockStore(tick%)`.

## KEYBOARD

Choose a number at the menu. Space starts at 1. Press L to cycle the guide between
UK QWERTY, US QWERTY and German QWERTZ. The choice changes key positions,
shifted digit pairs and the semicolon hint. The guide shows the keys used in
the lessons and leaves the operating system's actual input layout unchanged.

| Lesson | Exercise and feedback |
| --- | --- |
| 1 FIND | Follow the teal key through the home row, a semicolon and the digits. |
| 2 CASE | Alternate small and capital letters. The guide shows when to hold and release Shift. |
| 3 TYPE | Copy one of four sentences. Compare accuracy and correct characters per minute. |
| 4 SYMBOLS | Type a digit, then its shifted symbol. The highlighted key and Shift prompt follow the selected layout. |
| 5 HUNT | Find twelve distinct letters or digits, one at a time, without a highlighted answer. Either case works. |
| 6 LOCK | Type a lower-case letter, switch Caps Lock on for a run of capitals, then switch it off. The guide reports the case it received. |
| 7 COACH | Try a 16-character drill interleaving four keys. Space at the result recalculates the next drill. R repeats the same target. |
| 8 FINGERS | Learn finger positions in ten stages from F and J through full sentences. Reach at least 95% accuracy to advance. Tab lets you leave and come back to your current stage. |
| 9 PROGRESS | See totals and per-character results. Use P or Space to page, Up/Down to select, and Enter to practise the selected key. H opens history, F compares fingers, and 7 starts automatic coaching. X then Y clears results and keeps the layout. N cancels. |
| 0 COPY | Write up to 36 characters using the displayed alphabet and punctuation. Backspace corrects the prompt. Enter starts a timed copy. R repeats it and Space returns to the menu. |

All typing drills except HUNT match case exactly. Each error leaves the current target in
place. Amber feedback identifies mistakes, including a space and an unexpected
capital. Tab returns to the menu, Q exits, and R at a result repeats the same
exercise. Space advances through 1 → 2 → 3 and 6 → 4 → 5. At a TYPE result,
Space selects the next sentence. At a HUNT result it draws a new set of keys.

HUNT gives feedback after each attempt. A match shows the search time and
running mean. A miss compares the requested key with the input and lights
both on the diagram where possible. Press Space to continue or retry. Search
times include retries and exclude the wait on feedback screens. The mean uses
the active time through the last successful search divided by successful
searches, rounded to a hundredth of a second. The timing code handles signed
TIME rollover and a zero-duration result. Empty and control input is ignored
by the scoring code. Q exits from the menu, lessons 1–6 and the result
screens. In 7, 8 and 0 both Q and q are ordinary characters during typing.
Tab returns to the menu even when a drill is unfinished.

The modifier exercise and timed key search draw on observed interactions.
The modern layout guides, particular sequences and choice of twelve timed
targets are original decisions. The guide interprets the characters the host
sends. It cannot detect a physical Caps Lock toggle without a typed letter.

`PROCkeyboardLesson` selects the targets. `PROCtypeTimed`, `PROChuntKey`,
`PROChuntContinue` and `FNmeanTime` isolate attempts and timing from rendering.
The native tests in `tests/electron-starter-lessons.test.mjs` exercise these
rules, including the distinction between repeat and reset. The corresponding
`tests/electron-starter-lessons-sdl.test.mjs` checks the interactive guide,
layout changes, a wrong Space and the displayed timing results.

### How the coach chooses keys

Try 1, type `x` instead of `a`, correct it with `a`, then press Tab and 9.
The first row should report one hit, one miss and three reviews for `a`.
Press Enter. The coach interleaves `a` with three other characters. A fresh
first-try hit removes one review. Correcting the original error does not.
A miss adds three reviews up to a maximum of twelve. The browser coach
first chooses characters due today or overdue, oldest due date first.
After that, a higher review count brings a character back sooner.
The coach then prioritises characters
that take at least 1.75 seconds, unseen characters, and finally those
with fewer than three hits. Within each group the slower keys come first.

The time column weights the previous estimate by three quarters and the
latest successful response by one quarter. The score card counts at most
one minute per correct character, including retries. Live lesson timing
remains uncapped. HUNT contributes letter results under lower case because
it accepts either case. In the other drills lower and upper case have their
own records. Best clean rate uses only flawless exercises with at least
ten characters and a positive elapsed time.

### Across days

Try the same example in the browser and return tomorrow using the same
learner number. The menu shows how many keys are due. Press 7 for a drill
including up to four due keys. The first attempt starts the first interval.
A clean recall on or after the due day advances one interval. The default
gaps are 1, 3, 7, 14, 30 and 60 days. A miss resets the key to the first
interval. An early success
or the correction immediately following a mistake leaves the date alone.
Select a key in 9 to see when it comes up again. The browser takes the
local calendar date when KEYBOARD starts, independently of the tour clock.
If the calendar moves backwards, practice accrues to the latest recorded
day until the date catches up.

**9 → S** opens the practice plan. Up and Down select one of six review
intervals or the daily lesson goal. Left and Right adjust the value.
Keep intervals in nondecreasing order between 1 and 60 days and the goal
between 1 and 20 lessons. R restores the defaults, including two lessons.
Enter commits the plan. Tab abandons the draft. Existing deadlines survive
the change. New reviews use the saved plan.

**9 → H** charts the latest 28 days on which you made an attempt. Days
without practice leave the history intact. Left and Right select a day.
The outlined bars mark its accuracy (teal, 0–100%) and correct characters
per minute (amber, scaled to the fastest day). The numbers at the top
include attempts from unfinished drills. Lessons count completed drills.
Zero elapsed time produces a dash for speed.

**9 → F** opens on the finger with the lowest accuracy, breaking ties by
slower measured speed. Amber marks accuracy below 95%. Up and Down select
another finger. Enter starts a drill using keys for that finger on the
current layout. The thumb drill interleaves spaces with other keys.
Attribution follows the expected key and layout at practice time. It does
not measure which finger actually touched a key. Tab returns to progress
from either chart.

The BASIC array retains the original `learn%(0..327)` totals, time,
course, layout and per-character counters. Slots 328–407 store the due
day and interval level per key. Slots 408–434 hold nine sets of hits,
misses and response time. Slots 435–574 store up to 28 daily totals,
newest first. Slots 575–580 hold review intervals and 581 holds the goal.
The player reads both earlier 328- and 575-counter profiles. It pools
counts and elapsed time over recorded days for each comparison. The
separate archive keeps up to 730 calendar days ending on the latest
recorded day. Clearing the learner's KEYBOARD entry clears both histories.
The learner’s own text and the sequence of keystrokes stay out of the
profile. Standalone programs show finger results and charts for the
current run. Cross-day scheduling and history use the browser player.
It restores the array at launch and saves on lesson completion, leaving
a lesson, changing the layout or confirming a reset. See
`tests/electron-starter-keyboard.test.mjs`,
`tests/electron-starter-keyboard-sdl.test.mjs` and
`tests/electron-starter-learning.test.mjs`.

## BIORHYTHMS

Press Return at the first prompt to explore 1 January–29 February 2000.
Alternatively, enter a start date and a reference date. Use `DD/MM/YYYY`,
eight digits, or type day, month and year separately, pressing Return after
each. Years 1–9999 use the Gregorian leap-year rules. An invalid date or a
reference before the start prompts again for that date.

The separate fields follow the observed input sequence. For example, enter
`1`, `2`, `1980`, `2`, `3`, `1988`. The guide reports 2,952 elapsed days.
Space draws the three waves in turn. The SDL tests also check 5 March 1960
to 10 June 1983, a span of 8,497 days. Full dates and the sample open the
interactive chart directly.

| Chart control | Result |
| --- | --- |
| Left / Right | Move back or forward one day. |
| Up / Down | Move forward or back one week. |
| 1 / 2 / 3 | Isolate the 23-, 28- or 33-day wave and show the phase in days. |
| N | Advance one full cycle of the isolated wave. Compare its value before and after. |
| 0 | Restore all three waves. |
| Z | Cycle the window through 7, 30 and 15 days either side of the pointer. |
| J | Enter a new pointer date. |
| Return | Restore the original reference day, keeping the current zoom and wave selection. |
| H | Read the elapsed days, historical labels and next zero crossings. Space returns. |
| R | Edit the dates. Return keeps each offered value. |
| Q | Exit. In a date field follow Q with Return. |

The dotted centre line marks the selected day. The key above the plot lists
each period and its sine value to two decimals. The date range is clipped to
the chosen start and 31 December 9999. A crossing occurs every half period,
so odd periods have some crossings at noon. Historical labels give context
only. The waves have no predictive value for health or abilities.

`FNdayNumber` assigns day zero to 1 January 1. `FNdateLabel$` locates the
year by binary search and then finds the month. `PROCdateKey` keeps the
start, reference and current pointer separate. `FNnextZero$` uses half-day
units to find the next crossing strictly after the selected midnight. The
native lesson tests sample month ends across the full supported year range
and check movement, zoom, cycle jumps and crossing times.

## MESSAGE

Space turns an original cassette illustration over and reveals the five
following demonstrations. B or left turns it back. Space again finishes,
or Q returns directly. The tour continues at PATTERNS.

L opens a practice recorder while preserving the guide page. The moving
reels and ruler use 40 teaching units per side. Each of the five side B
demonstrations takes eight units on this model. These distances are invented
for the exercise and do not describe the timings on the archived cassette.

Try L at the end of side A. Press Space to turn the cassette, then P to
start PATTERNS at 0. S stops playback. Try N to target MARSLANDER, then
use F to advance eight units or left/right for single units. Press P
exactly at 8. An OK on the ruler marks each successful start. The recorder
also explains early, late and wrong-side attempts.

R returns to the beginning of the current side. Turn the stopped cassette
at any position and observe that the new position equals 40 minus the old
one. Playback advances while waiting for input and stops at 40. L closes
the recorder and restores the guide. The practice exercise does not
redirect the tour.

## BYE

Count the distinct visited entries 0–16. The welcome and farewell are
excluded. With no recorded visits show a general invitation to experiment.
N cycles four ideas. Space or Return shows the farewell until a key is
pressed. Q leaves directly. The last main tour stop returns to free browsing.

L opens a five-line BASIC workshop. E edits a farewell up to 22 characters
long, with Backspace for corrections and Return to accept. A blank keeps the
old line. Double quotes are excluded so that the displayed PRINT literal
stays valid. Letters and punctuation are treated as text.

Left/right changes the repeat count from 1 to 6. Up/down adjusts the note
in steps of four pitch units between 53 and 129. Choose ink 1, 2 or 3.
The displayed loop shares these values with the BASIC code that draws the
preview and plays its notes. S steps by one pass. R runs the entire loop.
Watch the pass count, printed lines and note position change together.
D restores the original settings. U toggles the last edit and its inverse.

Return from the workshop performs the edited loop on a separate farewell
screen and waits for a final key. Space returns to the recap with the
workshop settings intact. Its standard farewell remains available.

## GREETER

This scripted visitor book stores eight names (up to 24 characters, including
ÄÖÜäöüß and printable ASCII), a greeting of up to 34 characters, voice and visit count for
the duration of the activity. Names ignore case for ASCII and umlauts. ß stays distinct from SS. A blank
first name switches to guided chat, also the default on the book tour.
Choose a mood or skip it, enter a name and teach new visitors a phrase.
A return visit uses their saved reply. Mood is specific to the visit.

N changes visitor, A starts guided chat, G greets again, S changes style
and M asks about the day. T edits the phrase. A blank keeps it and a
single hyphen clears it. F then Y forgets the entry. A full visitor book
does not silently replace an existing visitor. Closing clears all entries.

### Try changing a rule

On a visitor's card, press L. Each row pairs one mood with a default
response. Arrows preview the four rows without changing
the card. Choose a row with 0–3, then choose a response with 0–3 or T to
write one of up to 34 characters. A blank keeps the rule. Typing a single
hyphen in the reply editor restores that mood's original response. G applies
the selected mood to the card. Space leaves the lab without changing the
active mood. Edits already made to the rules stay in the visitor's book.

For example, enter Ada, press L, 2, T, type `Shall we build a boat?`,
press Return and G. Visit another name, then return as ADA and choose M, 2.
The custom reply should return. F followed by Y clears that visitor's
rules along with their name, phrase, voice and visit count.

**D** opens the [priority rule editor](authoring.md). Combine mood,
visit number and voice to choose a reply. The first matching rule takes
precedence over the mood table. Preview 36 cases, move rules with U
and predict which reply wins with P.

P on the card asks for a prediction about the actual visitor. Questions
rotate between a mood rule, the next line in a three-line greeting cycle,
and the voice attached to a case-insensitive name. Answer, inspect the
reason, and press P to continue or Space to leave. A wrong answer ends
the current streak. The simulation leaves all visitor data unchanged.

Only eight aggregate values are eligible for browser progress storage.
In order they count visits, repeat visits, taught phrases, edited rules,
correct predictions, all predictions, best streak and rule trials. Names,
phrases, feelings and custom replies stay in the current run.

## RIVERGAME

B switches between quick and guided play. Guided play is the book tour
default. Choose cargo, select a destination with 1/2, left/right or Space
for the opposite bank, inspect the preview, then press Space to sail and
again to land. A dangerous choice is explained before landing. X or U
cancels an unfinished crossing. Only landing commits a move. T compares
the bank contents before and after the proposed or completed crossing.

In the opening puzzle the farmer takes a fox, chicken and grain across a river. The boat carries
the farmer alone or the farmer with exactly one item already on the same bank.
Leaving the fox with the chicken, or the chicken with the grain, without the
farmer loses the round. Transporting all four to the far bank wins. Original
bank, boat and animal drawings show the arrangement, departure direction and
available passengers. The display also shows crossing count, undo depth and
the latest seven crossings with directional arrows.

| Key | Action |
| --- | --- |
| `0` | Cross alone. |
| `F`, `C`, `G` | Take the fox, chicken or grain. |
| `U` | Undo the latest accepted crossing, including a losing or winning move. |
| `H` | Reveal one next safe move on a shortest remaining route and its remaining crossing count. |
| `R` | Restart the current puzzle. Clear its crossing count, history, hints and feedback. |
| `L` | Open the River Lab. L or X returns to the boat. |
| `D` | [Design a puzzle or enter a five-digit challenge](authoring.md). |
| `Q` | Exit. |

An unavailable passenger does not move the boat, increment the count or consume
undo history. After a loss or win, further crossings are frozen until undo or
restart. History retains the latest 128 accepted crossings, discarding the
oldest when full. Undo restores the previous arrangement and decrements the
crossing count; after a long experiment it can therefore stop at an earlier
position rather than at the initial bank. Reset reuses the allocated arrays.

Hints are optional and never move a piece. A breadth-first search considers the
sixteen possible arrangements, queuing each safe arrangement at most once. It
returns the first move of a shortest safe route to the current goal. After
a loss H suggests undo. After a win it reports the puzzle's shortest route.

### River Lab

Choose 1–5 in the lab to begin a new puzzle, clearing the old journey.
The table shows the goal arrangement and minimum number of crossings.
M stands for the farmer. F, C and G are the fox, chicken and grain.

| Puzzle | Rule | Near goal | Far goal | Minimum |
| --- | --- | --- | --- | --- |
| 1 Everyone across | Guard F+C and C+G | Empty | MFCG | 7 |
| 2 Sealed grain | Only F+C need a guard | Empty | MFCG | 5 |
| 3 Friendly fox | Only C+G need a guard | Empty | MFCG | 5 |
| 4 Split delivery | Guard both pairs | MC | FG | 6 |
| 5 Everyone back | Start on the far bank and guard both pairs | MFCG | Empty | 7 |

Press L, C and choose one of the available passengers or 0. Predict the
pair at risk after the crossing. 0 means safe, 1 means F+C, 2 means C+G
and 3 means both pairs. Custom puzzles can add 4 for F+G. Add the
numbers for multiple risks. Check the before and after arrangements, who stays
behind and, for safe outcomes, how the distance to the goal changes.
C tries another prediction. Space makes the crossing in quick play or
starts boarding in guided play. X returns to the original boat, preserving
even an unfinished preview.

After a crossing, press L then T to replay each decision with its effects.
1/2 or left/right steps through retained history without making or undoing
moves. Space returns to the lab. Try C, 0 on the opening board, then compare
the two moves. The second brings the farmer back, yet still shortens the
remaining route.

The eight progress fields are completed puzzles, shortest finishes,
crossings, unsafe crossings, correct predictions, total predictions, hints
and a bit mask with one bit per solved preset. Repeating the last crossing
after undo counts as another crossing and awards no extra completion.

Public logic: `PROCriverReset`, `FNriverSafe`, `FNriverWon`,
`PROCriverMove(cargo%)`, `PROCriverUndo`, and `PROCriverHint`. Cargo 0 is an empty
boat, 1 fox, 2 chicken and 3 grain. `FNriverState` and `PROCriverState(state%)`
encode/decode the four bank bits; `FNriverNext(state%,cargo%)` rejects unavailable
or unsafe transitions. Global `bank%(0..3)` stores farmer followed by the items,
with 0 near/1 far; `riverStatus%` is 0 for rejected, 1 for safe, 2 for loss and
3 for victory. `riverHintCargo%` is -1 without a suggested move, and
`riverHintSteps%` is the number of remaining crossings in the suggested route.

## TURTLE

### Procedures and counted loops

Use `TO BOX REPEAT 4 [F N; R 90]` followed by `DO BOX 3`. The eight slots
are shared by both pages and survive CLEAR until exit. Names contain one
to ten letters. N defaults to 1. Stored definitions can call other shapes.
Direct and indirect recursion is rejected. LIST shows the slots. EDIT BOX
loads a complete definition into the input line. Arrows and Backspace edit,
Return saves and Down cancels. DROP BOX releases the slot. A call to a
missing definition leaves the picture intact.

GRID accepts `FOR I=1 TO 5:PROCFORWARD(I):PROCRIGHT(90):NEXT` and equality
guards such as `FOR I=1 TO 6:IF I=3 THEN F I:NEXT`. Arithmetic accepts
addition, subtraction and multiplication. Validation expands at most 576
actions before drawing. A single undo reverses the whole operation.

GRID and FREE retain separate pictures, positions, headings, pens, colours,
512-stroke buffers and 32-command undo histories. The book tour opens in
GRID and other launches start in FREE. Switching pages needs a line of its
own. In GRID the turtle starts at (1,1) facing north. Use whole steps and
multiples of 45 degrees on the 30 × 20 field. A diagonal step changes both
coordinates by one. A long diagonal stops as soon as the next step would
cross either edge. HOME returns to (1,1).
SQUARE draws with side 5. STAR and SPIRAL require FREE. NEXT cycles five
goals. A question mark suggests a route without moving.

The GRID parser also recognises `PROCFORWARD(n)`, `PROCLEFT(n)`,
`PROCRIGHT(n)`, `PROCPENUP`, `PROCPENDOWN` and `PROCCHANGEPAINT("X")`.
A colon joins operations just like a semicolon. The [paint replay](../BOOK-REPLAY.md)
shows how to combine them. Try `PAINT X:R 45:F 5`. Every cell left during
this move receives an X. A later stamp on that cell replaces the earlier one.
A quoted space removes a stamp. Stamps appear over the line drawing.
`LINE` restores ordinary strokes. Both modes obey pen state and INK colour.
The command stores one stroke per leg. Undo restores the marks, mode, ink
and position together. Up on an empty input recalls the last command.
The parser uppercases input, including letters selected as paint. Use a
printable ASCII character other than quotes, separators or square brackets.

### Free drawing and common commands

An original small drawing language combines movement, retained coloured ink,
sequences, bounded repetition and undo. Commands are case-insensitive, permit
surrounding spaces, and execute on Return. The picture, position, heading, pen,
ink and last-command feedback remain visible while entering the next command.

| Command | Action |
| --- | --- |
| `F`, `FD`, `FORWARD` number | Move forward by the distance. |
| `B`, `BK`, `BACK` number | Move backward by the distance. |
| `L`, `LT`, `LEFT` number | Turn left by the angle in degrees. |
| `R`, `RT`, `RIGHT` number | Turn right by the angle in degrees. |
| `U`, `PU`, `PENUP` / `D`, `PD`, `PENDOWN` | Lift or lower the pen. |
| `I`, `INK` number | Select ink 1 white, 2 teal or 3 amber; earlier strokes retain their colours. |
| `HOME` | Centre at (640,576), facing right, without drawing a connecting line; preserve pen and ink. |
| `Z`, `UNDO` | Restore the previous changed command's picture, position, heading, pen and ink. |
| `C`, `CLEAR` | Start a new page at the centre, facing right, with pen down and teal ink; clear undo history. |
| `H`, `HELP` | Show controls and recipes without losing the drawing. Any non-Q key returns. |
| `Q`, `QUIT` | Exit; Q also exits immediately from the help screen. |

A sequence separates drawing operations with semicolons:

```text
F 100; L 90; F 100
INK 3; PENUP; HOME; PENDOWN
```

A repeat applies to the complete bracketed sequence:

```text
REPEAT 4 [F 140; L 90]
REPEAT 5 [F 220; R 144]
```

`SQUARE` and `STAR` are standalone conveniences for those two recipes. `SPIRAL`
draws up to 32 segments, starting at distance 8, increasing by 5 each segment,
and turning left 89 degrees after each completed segment. Recipes start at the
current position and preserve earlier drawing. A spiral can also appear as a
drawing operation in a sequence. Clear, undo, help and quit are standalone
commands; they cannot be embedded in a sequence or repeat block.

The entire input is validated before any drawing changes. Unknown commands,
missing or extra arguments, invalid ink, trailing/empty semicolon operations,
malformed brackets and nested repeats refuse the line as a whole. Numeric
arguments are strictly parsed signed decimals of at most twelve characters;
movement and turns are limited to -10000 through 10000. A line holds at most
sixteen drawing operations. Repetition must have a whole-valued count from
1 through 36, and repeat blocks cannot be nested.

Interactive input accepts up to 120 characters. A horizontally scrolling
37-character tail stays within the 40-column screen; `<` indicates hidden
leading text. Backspace deletes from the complete input. Excess input displays
`!` and a limit message and is refused on Return, including excess whitespace.
The input buffer retains an excess-character marker and counts further typed
characters, so Backspace must remove the actual excess before a command becomes
valid. A long valid prefix is never silently executed after truncation.

Retained storage holds 512 pen-down strokes, each with its own colour, and the
latest 32 commands that changed drawing state. An entire sequence or repeat is
one undo entry. Invalid commands and commands that change nothing do not
consume history; a failed move at full capacity therefore does not hide the
last useful undo. Clear deliberately discards history. Arrays are allocated
once and reused on reset. Redrawing retained segments plus one cursor preserves
the picture through help, undo and redraw, without leaving old cursor marks or
a stale first stroke on an empty page.

Bounds are x 32..1248 and y 224..928. Heading 0 faces right and 90 faces up.
Movement that would leave the canvas is clipped to the first boundary,
discards overshoot and stops the remaining sequence or repeat. Attempting
another pen-down move at full stroke storage also stops execution and reports
undo/clear options; pen-up travel remains possible. Partial execution caused
by an edge or capacity limit can be undone as one command.

Public logic: `PROCturtleReset`, `PROCturtleCommand(command$)`,
`PROCturtleParse(text$)`, `PROCturtleUndo`, `PROCturtleMove(distance)`,
`PROCturtleTravel(distance)`, `PROCturtleTurn(degrees)`, `FNnumber(text$)`, and
`FNisNumber(text$)`. State uses `turtleX`, `turtleY`, `turtleAngle`, `turtlePen%`,
`turtleColour%`, `turtleLines%` and `turtleHistoryCount%`. `turtleValid%` reports
input acceptance; `turtleClipped%` and `turtleFull%` report execution limits.
`FNcommand$` and `PROCcommandDraw` implement the interactive input line.

## SOLVER

### Automatic walks

In the prompt, LAB compares every permutation of forward, right, back and
left from S facing north. A repeated position and heading identifies a cycle.
Space dismisses the comparison. RULE RFLB tries right, forward, left, then
back. RULE BEST uses breadth-first search from the current position. STEP
makes a single decision. GO runs until the exit, a cycle, a dead end or a
pause. Press a key to pause. GO resumes. RESET restarts the walk. Use SAFE
to leave the unrestricted manual mode before using a robot.

### Manual walks

T switches between editing and walking. The turtle starts at S facing north.
Left/right turns by 90 degrees, down reverses and up or Space moves forward
one cell. WASD also works. The screen reports the cell ahead, heading, last
action, trail and steps compared with a shortest solution. A wall blocks
movement. H shows a direction without moving. U undoes one action, retaining
the last 512. R resets just the walk. P runs the search and N steps it.
T resumes the walk after a search. A layout, wall or endpoint change starts
a fresh walk. These constraints and layouts are independently designed.

### Typed routes and experiments

Press **Return** in the editor or while walking to open the command line.
An empty Return switches back to walking with keys. **H** followed by Return
shows an example. Up on an empty prompt recalls a route for editing.
Backspace edits even the hidden part of a long line. The screen shows its
last 37 characters. At most 120 characters and 16 operations are accepted.
An error anywhere rejects the entire line before the walk changes.
A valid route stops on reaching the exit, a blocking wall or the outer edge.

| Command | Effect |
| --- | --- |
| `BIG 0` to `BIG 3` | Load a blank 30 × 20 board, Weirs, Tunnels or Courtyards. |
| `FOR I=1 TO 3:F I:NEXT` | Take successively longer legs. Validate all iterations before moving. |
| `MAZE 4` or `PROCGETMAZE(4)` | Load a fresh maze from 1 to 7, clearing edits. |
| `F 2`, `R 90`, `L 90` | Advance or turn. Accepts FORWARD, RIGHT and LEFT, including the parenthesised PROC spellings used by TURTLE. |
| `PU`, `PD` | Lift or lower the pen. PENUP, PENDOWN, PROCPENUP and PROCPENDOWN also work. |
| `PAINT X` or `PROCCHANGEPAINT("X")` | Leave a symbol when departing a cell with the pen down. Endpoint labels stay visible. |
| `?`, `Z`, `RESET`, `Q` | Ask for a hint, undo one step, turn or pen change, restart the walk, or quit. |
| `FREE` | Cross interior walls and allow diagonal steps. The map remains intact. |
| `SAFE` | Leave FREE and restart the walk with wall checks, hints and scoring. |

Join turns, steps and pen commands with `:` or `;`. Enter other commands on
their own. Short moves use positive integer arguments up to three digits. Parenthesized PROCFORWARD accepts 2.5 as two steps. Turns take
multiples of 90 degrees through 360, or 45 degrees through 360 in FREE.
As in GRID, input is uppercased. Type `MAZE 4`, then `F 2`, then
`R 90:F 9:L 90:F 4:L 90:F 7` for a shortest path. Try the
[wall experiment](../BOOK-REPLAY.md) to compare the two movement rules.
**G** switches between them while walking with keys. Returning to normal
movement resets the trail so shortcuts cannot affect the score.

### Editing and search

The small 17 by 11 maze lets the user edit walls and endpoints and inspect a
breadth-first search. The 15 by 9 interior is editable; the outer walls remain
fixed. Start and exit remain open and distinct. Choosing a layout resets
the cursor to its start, restores the preset endpoints and clears the search.
Layouts 1, 2, 3 and 5 go from (1,1) to (15,9). Layout 4 goes from (4,2)
to (6,8). Layouts 6 and 7 go from (1,5) to (15,5).

| Key | Action |
| --- | --- |
| Arrows or `W/A/S/D` | Move within 15 × 9 or 30 × 20 editable cells. |
| Space | Toggle an interior wall unless the cursor is on an endpoint. |
| `B`, `E` | Set the beginning or exit at the cursor, opening that cell; refuse to overlap the other endpoint. The display labels these cells S and E. |
| `P` | Start a fresh search when no search is running; otherwise pause/resume the current search. |
| `N` | Expand exactly one queued cell and leave the search paused; start a fresh search first if necessary. |
| `X` | Stop and clear the search, retaining the maze, endpoints and cursor. |
| `1` or `R` | Restore the original long-corridor layout. |
| `2` or `C` | 2 loads the empty small board. C clears at the current scale. |
| `3` | Load the gates layout. |
| `4` | Walk around a single long wall. |
| `5` | Steer through a slalom of narrow gaps. |
| `6` | Explore a field of pillars with an open central aisle. |
| `7` | Compare two equally short outer routes. |
| `8`, `9`, `0` | Weirs, Tunnels and Courtyards. Their shortest paths have 68, 112 and 68 steps respectively. |
| `Q` | Exit, including during search. |

A running, unpaused search expands one queued cell per main-loop tick. Pause
and single stepping preserve its queue and progress. Moving the editor cursor
does not cancel it; an accepted wall or endpoint edit clears the obsolete
search before further editing. Attempts to wall off an endpoint or place one
endpoint on the other leave it protected.

The display distinguishes queued frontier cells, expanded cells, the currently
expanded cell, the shortest reconstructed route and the editor cursor. It
reports explored count, remaining frontier count, paused/running state, and the
shortest route length in steps. Each cell is enqueued at most once. Searches and
route reconstruction are bounded by the 135 or 600 interior cells. On either board a blocked route reports
failure instead of looping. The queue/board arrays are allocated once and
reused by clear, reset and layout changes.

Public logic: `PROCmazeInit`, `PROCmazeClear`, `PROCmazeGates`,
`PROCmazeKey(key$)`, `PROCmazeTick`, `PROCmazeForget`, `PROCmazeSearchStart`, and
`PROCmazeSearchStep`. `maze%(x%,y%)` is 0 for open or 1 for wall;
`mazeStartX%/mazeStartY%` and `mazeEndX%/mazeEndY%` identify the endpoints.
`mazeSearch%` is -1 while editing, 0 during a search, 1 when a route is found,
and 2 when no route exists. `mazePaused%` controls automatic expansion.
`mazeSeen%` distinguishes unseen (0), frontier (1) and expanded (2) cells;
`mazeVisited%` counts removed queue entries, and `mazeTail%-mazeHead%` is the
remaining frontier. `mazeLength%` counts route cells, so the displayed step
count is one less. State procedures have no waits, key reads or drawing.

## Validation

The tests exercise the shipped BASIC procedures. The lessons, greeter, boat
and grid suites each have native and SDL checks. The puzzles suite exercises
walking, changing the maze, blocked routes and undo. The launcher suite runs
both tours from start to finish.

| Test file | Covered behavior |
| --- | --- |
| [`electron-starter-teaching.test.mjs`](https://github.com/CrispStrobe/crispbasic/blob/111dc46599ecbe8a0a2b9d997c4c07ca0ca8ac1f/tests/electron-starter-teaching.test.mjs) | Strict menu/time input, case-insensitive activity lookup, selection wrapping and card widths; keyboard lesson/error/rate/timer logic; Gregorian boundaries; basic river legality, turtle movement and maze reachability. |
| [`electron-starter-turtle.test.mjs`](https://github.com/CrispStrobe/crispbasic/blob/111dc46599ecbe8a0a2b9d997c4c07ca0ca8ac1f/tests/electron-starter-turtle.test.mjs) | Complete sequence validation, aliases, repeat closure, retained ink, HOME, recipes, grouped undo, history rollover, clipping, 512-stroke capacity, useful undo after a refused full move, and absence of stale ink after clearing or undoing the last stroke. |
| [`electron-starter-turtle-sdl.test.mjs`](https://github.com/CrispStrobe/crispbasic/blob/111dc46599ecbe8a0a2b9d997c4c07ca0ca8ac1f/tests/electron-starter-turtle-sdl.test.mjs) | Real `PROCmain` keyboard input beyond 37 columns, Backspace editing, a malformed later token leaving the picture unchanged, overflow refusing a valid prefix, and recovery after deleting excess input. |
| [`electron-starter-puzzles.test.mjs`](https://github.com/CrispStrobe/crispbasic/blob/111dc46599ecbe8a0a2b9d997c4c07ca0ca8ac1f/tests/electron-starter-puzzles.test.mjs) | River undo after loss/win, bounded history, shortest hints from every safe arrangement without moving pieces, a complete hint-guided solution, maze pause/step/edit transitions, all three layouts, exact frontier/expanded accounting, and repeated reset without growing array storage. |
| [`electron-starter-sdl.test.mjs`](https://github.com/CrispStrobe/crispbasic/blob/111dc46599ecbe8a0a2b9d997c4c07ca0ca8ac1f/tests/electron-starter-sdl.test.mjs) | Actual interactive entry points, input/exit journeys and populated graphics frames. |
| [`electron-starter-launch.test.mjs`](https://github.com/CrispStrobe/crispbasic/blob/111dc46599ecbe8a0a2b9d997c4c07ca0ca8ac1f/tests/electron-starter-launch.test.mjs) | Relocated generated launchers, standalone exit versus menu return, name/arrow/card navigation, restored selection/page and clock, and missing-companion recovery. |

The source checks verify entry structure, licensing and standalone WASM
application C emission. Packaging checks verify exact source/tokenized round
trips, including generated menu companions. Emission checks do not qualify
compiled execution or browser interaction; the runtime scope and reproducible
qualification records are described in the collection README.
