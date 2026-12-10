# Electron-inspired starter programs

In INTRO press **L** for German or English, **G** for a guided tour from INTRO through BYE, or **Space** to browse
all 19 programs. Each activity card shows the controls, a small challenge and
the source file to edit.

![Eight earlier SDL screens](https://raw.githubusercontent.com/CrispStrobe/crispbasic/111dc46599ecbe8a0a2b9d997c4c07ca0ca8ac1f/validation/electron-starter-workflows-20261210/preview.png)

These independently written BSD-3-Clause activities draw on the Acorn Electron
Introductory Cassette. We ran the archived English programs in emulation to
check their workflows. Our version adds keyboard shortcuts, undo, optional
hints and room to experiment. See [what we observed](WORKFLOWS.md),
[authorship](PROVENANCE.md) and [31 screenshots and test results](https://github.com/CrispStrobe/crispbasic/blob/111dc46599ecbe8a0a2b9d997c4c07ca0ca8ac1f/validation/electron-starter-workflows-20261210/README.md).

## Play and edit in a web browser

Build one file from the repository root with Node 22+, the project dependencies
and the pinned Emscripten toolchain.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run build:wasm
npm run package:electron-starter:web
```

Open `.build/Electron-Starter.html` in Chromium. It works offline.
For the whole experience choose **INTRO**, then **G**. At the cassette
index press **H** to practise loading and set a time. **Cassette** jumps
straight to that index. **Side B** begins at PATTERNS and **Book** opens
the four programming exercises. The browser runs the same BASIC menu,
tour cards and programs as the native collection. **Q** returns to the next
card. Use **R** there to replay, **L** to switch languages or **Q** to
browse. **Exit tour** or Esc on the canvas returns to the web selector.

For a quick start, choose any of the 18 programs in the selector. **Deutsch / English** switches languages between
runs. Press **Start**. Play PIANO by clicking the keys in the picture, or
use the computer keyboard. **Q** finishes most activities. At a prompt,
add Return. **Stop** cancels a run. Shift+Tab moves focus out of the screen.

In TURTLE try the sample buttons in order. In SOLVER press Return before
sending a command. Each button loads an editable line. Use **Type…** to
open a text field on a touch device. Select **Edit BASIC** below the display
to change the whole program. Start runs your version. Try changing the first
`pianoTempo%=150` to `pianoTempo%=90` and replaying the same tune. Use
**Restore** to undo your changes or **Save .bas** to download the listing.
The download includes both languages. Change `lang%=0` to `lang%=1`
near the top and run it to see German. The editor keeps separate drafts
for the two starting languages until the page reloads.

### Start with a question

Select an activity and try the button next to its suggested experiment.
Each shortcut starts an unedited listing and types the keys below for you.

| Activity | Keys | First experiment |
| --- | --- | --- |
| DODGEMS | T J I L | Press F. At which step do the rivals disagree? Compare B, N and V. Press E to take over and try a different turn. |
| MARSLANDER | E M | Pick a creditable pad. Compare descent at 20 and 25. Lower the fuel reserve with F. How much of the bonus fits? |
| BUGZAP | T M | Try six presses of J, then Space and six more J presses. Return advances. Beat your first three timings on a shorter mirrored lap. |
| KEYBOARD | 9 S | Set your own daily target and review intervals. Enter saves. |
| RIVERGAME | D K 00157 Return | Both banks look safe at the start and finish. Can you remove one rule to make the crossing possible? |

### Practise with a learner profile

Choose **Learner 1, 2 or 3** above the activity list before starting a
program or a tour. English and German share the same progress. In KEYBOARD
try **1**, type `xa`, then press **Tab**, **9** and **Enter**. You just made
and corrected one mistake on A. The coach now brings A back between other
keys. Try **8** to start the ten-stage finger course.

On the progress screen, **F** ranks finger performance by the intended
key and layout. Select a finger and press Enter to drill it. A keyboard
cannot tell which finger you actually used. **H** charts 28 active days.
Left and Right inspect individual days. **7** puts due keys first. The default
review gaps are 1, 3, 7, 14, 30 and 60 days. A miss restarts the sequence.
Extra successful practice cannot postpone a due date. Use **9 → S** to edit
the intervals and your daily lesson goal. Select a row with Up or Down,
adjust with Left or Right, then press Enter. Tab cancels. R restores defaults
in the editor. Changing the plan leaves existing due dates in place.

After practice, stop KEYBOARD and choose **Compare & print progress**.
Compare the last 7, 28, 90 or 365 calendar days with the preceding period.
The report also shows 12 weeks of results and today's goal. **Print / Save PDF**
opens the browser print dialog. The player can retain up to 730 calendar
days of numeric daily results per learner. Gaps in the record stay visible.
The BASIC chart still shows the last 28 active days.

The browser keeps numbers for KEYBOARD, GREETER and RIVERGAME in local
storage. This includes the keyboard layout, per-character results, course
stage, local practice dates, daily and finger totals, next review dates,
completed river puzzles and prediction scores. Visitor names,
phrases, the order of keystrokes and custom exercise text stay out of these
records. Leave a typing exercise with **Tab** to record your latest attempts
before closing the page. Select the program and learner while stopped and
choose **Clear these results** to reset just that record.

Use the same browser and location to resume. Moving an offline file or
clearing site data may make records unavailable. If storage is blocked the
page shows a warning and keeps results until reload. Standalone native
programs keep their progress for one run. Edited BASIC runs separately
without access to the score book. Use **Touch layout** to switch the key
positions manually in a KEYBOARD draft.

### Save and exchange projects

* In **GREETER** enter a name, press Return and design a reply with D.
  Choose **Save rules**. Stop, switch languages and choose **Open rules…**.
  Enter a new name. The first visitor receives the saved voice, four
  mood actions and three priority rules. Check the text of the replies
  before sharing. The visitor name, private greeting and visit counts
  stay out of the file.
* In **RIVERGAME**, choose **Save puzzle** in the maker (D) to keep even
  an impossible draft. During play this saves the initial challenge.
  Confirm or cancel any code entry first. **Open puzzle…** sends the
  challenge back to the maker. Try solving a friend's design from scratch.

* In **PIANO** play a tune. Choose **Save tune** while it is running. The
  JSON file holds the notes, rests, lengths, register of each note, keyboard
  layout and tempo. Stop, choose **Open tune** and select the file to keep
  composing. Press **1** to listen to the first note, or **9** to append.
* In **SKETCH** tap a colour on the palette and drag to draw. Choose **B**
  and drag a box, then tap another colour, **G** and the inside of the box.
  With the keyboard, finish a preview with Enter. Use **Save drawing**. Open
  the file with **Open drawing**. Try **U** to remove a gesture and **Y**
  to put it back. The file keeps committed marks with ink, geometry, brush
  and reflections. It leaves out unconfirmed previews and the redo history.
* Save from a tour or a direct launch. Open from the stopped program in the
  selector in either language. **Start** always begins a fresh session.
  These project controls appear for the unmodified programs. The separate
  **Save .bas** button exports code. **Save picture** exports the current
  640 × 512 canvas as a PNG, including any visible labels.

The tours use the bundled listings and keep your editor drafts separate.
The web launcher carries the selected stop, language, visited mask and
running clock between workers. File-based CHAIN is native. The web limit is
ten minutes and 32 MiB of display output per worker. For development serve the built checkout from its root over HTTP
and open `examples/electron-starter/web/index.html?activity=solver&lang=de`.

## Start the native collection

Use Node.js 22 or later and the [host build tools](https://github.com/CrispStrobe/crispbasic/blob/111dc46599ecbe8a0a2b9d997c4c07ca0ca8ac1f/PORTABILITY.md).
From the repository root, build both runtimes once and generate the collection:

```sh
npm run build:native
npm run build:sdl:native
npm run package:electron-starter
node .build/electron-starter/run.mjs
```

The native console runtime supplies the tokenizer. Full BBCSDL supplies the
interactive window, graphics, keyboard and sound.

### Build smaller editions

After building the two native runtimes above, generate both compact packages
and try the maze in German.

```sh
npm run package:electron-starter:slim
node .build/electron-starter-single/run.mjs --lang de solver
node .build/electron-starter-dual/run.mjs
```

The **single** edition resolves each literal `FNtr$` pair while packaging.
Each program loads just one language. Both sets of files ship together so
**L** still switches languages in INTRO. The **dual** edition keeps both
languages inside every BASIC listing. To generate only one package, use
`npm run package:electron-starter -- --edition single` or `--edition dual`.
The default `readable` build keeps the original teaching sources.

Keep the generated `menu/` folder beside INTRO. Use the standalone `.bas`
files for a source editor and the `.bbc` files for modern BBCSDL. Make
changes in the readable bilingual originals and rebuild. Compact editions
shorten identifiers, preserve quoted strings and the licence header, and
remove ordinary full-line comments and indentation. The generator expects
this collection's unnumbered BASIC with uppercase keywords. Editing SOLVER's
array layout, bounds or storage operations may require updating the checked
rewrites in `scripts/electron-starter-solver.mjs`.

| Tokenized BASIC bytes | Readable | Dual | Single EN | Single DE |
| --- | ---: | ---: | ---: | ---: |
| KEYBOARD | 36,092 | 26,575 | 20,722 | 20,777 |
| SOLVER | 34,330 | 25,493 | 20,699 | 20,759 |
| All 19 programs | 401,677 | 292,315 | 230,356 | 230,741 |

Each column counts one copy of INTRO and each standalone program, excluding
menu companions and alternate language copies. The per-file sizes and hashes
are recorded in `package-manifest.json`.

Both compact editions pack SOLVER's integer arrays into **10,724 bytes**
(previously 57,952). The maze still has up to 30 × 20 cells, 24 robot
rules, 576 commands and 512 undo entries. Packing uses signed 32-bit
integers and leaves visit counts intact. In a Linux x64 native sample the
English single-language maze used 20,699 token bytes plus 13,819 allocated
above TOP after a robot lesson. This excludes peak stack use. Even a program
that fits below 32 KiB can exceed an Electron's available RAM when running.

### Switch languages

The package starts in English. Tap **L** at the welcome, a tour index or
any tour card to switch immediately. In the native program list type **L**, **EN** or
**DE** and press Return. The clock, selected entry, visited programs and
tour position survive the switch. While playing, **Q** returns to the
launcher where you can change language before starting another activity.
At a text prompt, follow Q with Return. Direct launches end at the host.

**Deutsch** — Mit **L** wechselst du auf der Startseite und in der Tour
zwischen Deutsch und Englisch. Im Menü gib **DE**, **EN** oder **L** ein
und drücke die Eingabetaste. Mit **G** startest du die Kassetten-Tour,
mit der **Leertaste** kommst du zur Auswahl. Im Menü führt **B** mit
Eingabetaste zu den vier Buchprogrammen. **Tab** zeigt Tipps zur Auswahl.
Bei Texteingaben braucht auch **Q** eine Eingabetaste. Die Tastenbelegung
in KEYBOARD wählst du unabhängig von der Sprache.

```sh
node .build/electron-starter/run.mjs --lang de
node .build/electron-starter/run.mjs --lang de --list
node .build/electron-starter/run.mjs --lang de --info solver
node .build/electron-starter/run.mjs --lang de turtle
```

Game keys, program names and commands like `GRID` and `FREE` stay the same.
German text uses ÄÖÜäöüß. GREETER accepts those letters in names and
greetings. Jörg and JÖRG refer to the same visitor. Source files use UTF-8.
Tokenized strings use a single Latin-1 byte per German letter.
Choose `--lang de` on each German launch. The launcher writes no preferences.

### Take a tour

1. Press **G** at the welcome screen. **H** offers a tape lesson. Choose 1 to operate the recorder yourself or 2 to have the computer run the motor. **T** at the index lets you set a time now and
   see it running when you reach CLOCK. Enter `12:34:56` or type `12`, `34`,
   `56` with Return after each number. **2** jumps to side B.
2. Press **Space** for the first activity card. Left/right browses the
   cards. **Return** or **Space** launches one.
3. Press **Q** in the activity to finish that stop. At a typing prompt
   follow Q with Return. The next card offers **R** to replay the previous
   program. **Q** on a card returns to the browser.
4. In MESSAGE press **Space** to turn the cassette and again to continue.
   BYE counts how many different activities you tried. Press **N** to see
   another idea for a code change, then **Space** for the farewell.

### Choose freely

**Space** at the welcome screen opens the browser. Use up/down to select,
left/right to change page, **Tab** to see the card and **Return** to launch.
**Q** in a program brings you back to the same entry. The browser marks the
programs you have visited.

You can also type a name, number or command followed by **Return** from
either page. Try `piano`, `3`, `?piano` or `?3`. Use **G** for the cassette
tour, **B** for the four book exercises, **H** for help, **N/P** for pages,
**D** for the welcome, **T** for the clock and **Q** to exit.

### Launch one program

Start a standalone activity directly:

```sh
node .build/electron-starter/run.mjs piano
node .build/electron-starter/run.mjs gomoku
node .build/electron-starter/run.mjs marslander
```

Discover activities without starting a runtime:

```sh
node .build/electron-starter/run.mjs --list
node .build/electron-starter/run.mjs --info turtle
node .build/electron-starter/run.mjs --help
```

Direct names ignore case and accept an optional `.bas` or `.bbc` suffix.
Direct launches end at the host when you quit. Canonical source files also run
without packaging:

```sh
npm run run:sdl -- examples/electron-starter/sketch.bas
```

INTRO itself needs its generated menu companions. The package can be moved,
including to a path containing spaces. If it is outside the checkout, set the
runtime location:

```sh
CRISP_BASIC_ROOT=/path/to/crispbasic node /path/to/collection/run.mjs
```

The collection includes source and tokenized programs; it does not include a
standalone runtime or an original-Electron tape image.

## What to explore

| Activity | What it offers | Main controls |
| --- | --- | --- |
| **INTRO** | Guided cassette and book tours, recorder practice and a running clock. | G opens the index. H there teaches tape controls. B at welcome opens the book. Space opens the browser. |
| **KEYBOARD** | Timed hunts, ten stages of touch typing and coaching for individual keys. | 1–6 lessons, 7 coach, 8 finger course, 9 progress with H history or F fingers, 0 custom text. L changes layout. Tab returns to lessons. |
| **SKETCH** | Seven inks, mirrored strokes, variable brushes and live previews. | Arrows move. 1–7 ink, 0 erase, 8 travel. L/B/O/T line, box, oval, triangle. Space fills a shape. G previews a bucket fill, R mirrors, E sets width. Enter applies, X cancels, U/Y undo/redo, H helps. |
| **PIANO** | Compose up to 96 notes and rests, edit phrases, practise by ear. | Tab switches keyboard. Up/down octave. Left/right selects a note. R inserts. 2/4/8 sets length, Space rests, 5 undoes. 6 marks a phrase, 7 loops it, 3 tests your ear. ? shows help. |
| **DODGEMS** | Cross three rings or navigate streets against a rival that switches to interception on board 4. | H teaches. P starts or pauses. T changes track and V changes rival while paused. Arrows steer, I/O queue a lane, 1–9 set speed. J next junction, N step, B brake, U rewind. L compares rivals. |
| **BIORHYTHMS** | Date arithmetic and three sine waves. A maths exercise with no health prediction. | Return for a sample or enter two dates. Arrows browse, 1–3 isolate, 0 restores all. Z zooms, J jumps, H explains, R edits. |
| **CLOCK** | Live analogue and digital displays plus a separate six-round practice dial. | Return at hours for noon. 1/2/3 selects a view, 4 resets. L enters a lesson or returns to the running clock. Type four digits or use arrows, then Enter. |
| **GOMOKU** | Play on a 19 × 19 board or solve six tactics puzzles. | L sets the opponent at setup. T opens puzzles. Tap a cell or move with arrows, E tests, Space plays. H suggests, V marks wins, U undoes. |
| **MESSAGE** | Cue five demonstrations on a practice recorder. | Space flips the tape. L opens the deck. P plays, S stops, N chooses a target, F advances, R rewinds. |
| **PATTERNS** | Eight families, construction guides and a comparison bookmark. | Two digits for fans. F family, D preset, J variation. G guides, Space step, U back, S save, B compare. H for help, V full view. |
| **MARSLANDER** | Fly successive deliveries. Watch the fuel warning, drift and approach speed. | E starts a 12-site trek. T flies a practice route or hands over. S cycles surveys, V brakes drift. Z or Y tilts left, X right. Space gives a short burn. B toggles sustained thrust, 0 levels, N takes off, H explains. L reviews landings. |
| **BUGZAP** | Choose endless play, ten tries or Storm. | T opens the timing lab. B enters Storm. Dodge the spark after it locks on. C selects the challenge. Z/X moves, Space fires. Speed 1 adds a lead marker. 1–3 restarts at the chosen speed. P pauses, H helps, L reviews attempts. |
| **ISLAND** | Change the weather, investigate waves or sail through three courses. | 1/2/3 sets the sky. A resumes, T adds wind, B shows a boat. W opens waves, S sailing, G suggests a route, H helps. |
| **PLANETS** | Measure moon overlap or experiment with four elliptical orbits. | 1/2 near or far. J next contact. V switches to orbits. Select 1–4 and vary eccentricity with E. A/F nearest or farthest. Arrows step or tilt, H explains. |
| **BYE** | Edit and perform a five-line farewell loop. | L opens the workshop. E edits, arrows change repeat count and pitch, 1–3 choose ink, S steps, R runs and U undoes. Enter performs. |
| **GREETER** | Give eight visitors their own replies for four moods. Predict the result of a change. | Enter a name. D designs priority rules. N changes visitor, T teaches, S changes voice. L edits rules, G applies a mood, P tests a prediction. |
| **RIVERGAME** | Solve five puzzles, explain unsafe moves and compare routes. | D builds a puzzle, K in the editor loads a code. L opens the lab. Choose 1–5, C predicts, T replays. At the river 0 travels alone, F/C/G chooses cargo. Space confirms, H hints, U undoes. |
| **TURTLE** | Two independent sketchbooks with their own pen, colour and undo history. | GRID opens the numbered field, FREE the drawing canvas. ? suggests a route in GRID. NEXT changes goal. PAINT X stamps each step. TO and DO define and run shapes. LIST shows them. |
| **SOLVER** | Walk an editable maze, compare your step count with a shortest path and watch the search. | 1–7 selects a small maze, 8/9/0 a large one. T walks. LAB compares 24 robots. G toggles free walking there. Return opens commands. Blank Return goes back. In the editor Space toggles a wall, P runs and N steps. |

**Q** exits most activities. In KEYBOARD custom typing, coaching and finger drills use **Tab**, then **Q**. At a text prompt press Return as well. Names in GREETER and game records last for the current visit.
Use the project buttons before leaving PIANO, SKETCH, GREETER or RIVERGAME to keep your work.

## Six things to try in the new workshops

| Activity | Experiment |
| --- | --- |
| KEYBOARD | Make a mistake in **1**, correct it, then press **Tab 9 F**. Select the affected finger and press Enter. Try **9 H** after a second day. |
| DODGEMS | Press **T J I L**. Use **V** to compare three rivals from the same position. Try **–** to cross an extra lane. **8 Enter** starts a fresh practice run at full pursuit speed. |
| BUGZAP | Press **T 2 Z Space**. Read the prediction and press **J** four times. A bounce earns 90 points at frame 35. **T** leaves practice. |
| MARSLANDER | Press **E**. Map the yellow sites, using **N** to advance when all four have stars. The next map keeps your fuel. Finish all 12. |
| GREETER | Enter a name, then **D 1 4 0 0** and a reply. Add a more specific rule with **2 2 2 1**. Does it ever win? Move it up with **U 2**. |
| RIVERGAME | Type **D K 00157** and press Enter. Both banks look safe, yet there is no route. Toggle **2**, then Enter to play the repair. |

See [the two worked lessons](specs/authoring.md) for the rule vocabulary
and puzzle codes, and [the game notes](specs/games.md) for the practice
controls, fuel awards and a complete route through the three maps.

## Try a decision twice

- **DODGEMS** — While paused switch to rings with **T**. Press **J I 4 N O**.
  The current crossing is locked. OUT is queued for the next bridge. Rewind
  with **U**, then try **5 J** for a shorter crossing. Rewinding makes this
  a practice run.
- **GREETER** — Type `Ada`, press Enter, then **L 2 T**. Enter a new phrase,
  press Enter and **G**. Use **P** to predict how your rules will behave.
- **RIVERGAME** — Press **L C 0** and predict who is at risk if you leave
  alone. Use **X** to return without taking the trip. Compare with taking
  the chicken. After a crossing **L T** walks through the consequences.
- **GOMOKU** — Press **T T T H E**. Look for both winning continuations
  after J10. Can the opponent block them both with one stone?

## Four experiments to start with

1. **PIANO** — In Studio play A S D F G. Press **1**, **6**, Right, Right,
   then **7**. Listen for the three-note loop. Return stops it. Press **3**
   to play the phrase back by ear, then Backspace for a hint. Press **3**
   again to return to the untouched score.
2. **SKETCH** — From the centre press **R R R + + 6 T K K K Enter**,
   then **8 N N 5 G**. Check the four panes before you press Enter. Undo
   once to leave only the outlines.
3. **PATTERNS** — Type **34 F F D** without spaces. Count the petals, press
   **S**, then Up. Press **B** to compare five petals with twelve.
4. **PLANETS** — Press **V**, **4** and **E** five times. Compare **A**
   and **F**. At the far point the distance triples and the body moves
   at one third of its near-point speed.

## Five more challenges

1. **MARSLANDER** — Press T and watch three graded landings. Press T again
   to take over at the current speed and fuel level. R starts a scored run.
   Try S for a survey. When the white arrow reaches a yellow site, try V.
   You still control the vertical descent.
2. **BUGZAP** — Press B for Storm. Compare the next award before and after
   a miss. Escape the marked spot to build an evasion bonus.
3. **GOMOKU** — At setup press T three times, then V. Try J10. Can you
   finish after the opponent closes one of the two gaps? H offers a hint.
4. **TURTLE** — Enter `TO BOX REPEAT 4 [F N; R 90]` on a line of its own.
   Try `DO BOX 3` in GRID or `DO BOX 120` in FREE. Type `EDIT BOX` and change
   the angle. Return saves, Down cancels. A second shape may call the first.
5. **SOLVER** — Press Return and enter `MAZE 7`, `RULE RFLB`, then `GO`.
   Compare the loop with `RESET`, `RULE LFRB`, `GO`. Type `LAB` to see all
   24 results. Close with Space. Try `BIG 2`, `RULE BEST`, `GO` for a
   112-step route through the tunnels.

See the [flight log, tactical trials and book exercises](https://github.com/CrispStrobe/crispbasic/blob/df3c30fb4f22499d44bbfad2a951dc49d389c289/validation/electron-starter-depth-20261210/README.md)
for worked examples, historical results and repeatable tests.

## More experiments

- **DODGEMS** starts paused. Press `T`, `4`, `I` and look for the destination
  circle. Try `5` before pressing Space. At speeds 1–4 the car can cross
  two lanes, at speeds 5–9 one. The car corners automatically on the rings.
- **GOMOKU** offers a second opinion. Press H to move the cursor to the
  suggested cell. Read the reason and decide whether to accept with Space.
  Try U after the reply and look for an alternative.
- **MARSLANDER** starts above a delivery pad. Let it descend without tilting.
  Try B at an altitude near 214. Tap B again when the downward speed
  approaches 5. Compare the landing report with an unpowered attempt.
- **BUGZAP** on speed 1 predicts a target position, including a bounce.
  Look for the V, then a circle when lined up. Waiting through another
  drop earns five more points but gives you less time.
- **PIANO** opens the Electron layout on the tour. Try `C V B N M` and
  Return. **O** switches recording off and **P** on. Press Tab for the
  Studio layout, also the default outside the tour. There, play `A S D F G`,
  press N to toggle recording and P to replay. Use Return in either layout.
- **SKETCH** starts with arrows or WASD. Space outside a preview switches
  to arrow movement with D for drawing and F for row fill. Try a filled
  oval, then clear with C and immediately press U to restore it.
- **TURTLE** opens in GRID during the book tour. Type `F 3; R 90; F 5` to
  reach (6,4). Try the [long spellings](WORKFLOWS.md#replay-a-short-example)
  used in the book exercises. Type `FREE` before the examples below.
- **SOLVER** starts in the maze editor. Press 3 and T to walk through the
  gates. Can you finish in 22 steps? Try H, then N to see a search step.
  T returns to your trail. Press Return and type `MAZE 4`, `FREE`, then
  `PAINT X:R 45:F 3` on separate lines to mark a wall. `SAFE` restarts
  with walls and scoring. See the [input comparison](BOOK-REPLAY.md).

In **TURTLE**, enter these commands one line at a time:

```text
INK 2
REPEAT 4 [F 140; L 90]
U; F 220; D
INK 3
STAR
UNDO
HOME
SPIRAL
```

UNDO removes the whole previous command, including an entire repeated shape.
HOME changes position without drawing a connecting line. A syntax error changes
nothing in the picture. Commands may contain up to 120 characters and sixteen
operations; repeat counts are 1–36, with one unnested repeat block. Long input
scrolls within the command row and overflow is reported before execution.

## Learn by editing

Change the `.bas` files in this directory, then run them directly or rebuild
with `npm run package:electron-starter`. The programs separate input/rendering
from named state procedures so their rules can be read and exercised on their
own. The [game](specs/games.md), [graphics/music](specs/graphics.md) and
[teaching](specs/teaching.md) specifications explain those interfaces and bounds.

Try a focused edit: change the turn in Turtle's spiral recipe, compare the
small and large Solver layouts, change Bugzap's streak-bonus cap, or adjust the keyboard
practice sentences. Change one thing, run it, and compare what you expected
with what you see. Keep a copy of the working source before experimenting.

### Edit both languages in BASIC

All 19 programs include the same small function. Each call keeps the two
versions of a particular message side by side. Try this standalone program.

```basic
lang%=0
PRINT FNtr$("Press Space.","Drücke die Leertaste.")
lang%=1
PRINT FNtr$("Press Space.","Drücke die Leertaste.")
END

DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
```

Set the first assignment to **0** for English or **1** for German. Edit a
pair at the point where it appears. Two identical English phrases can now
have different German translations. Preserve intentional spaces for alignment.
Leave key codes, filenames, commands and learner input alone. In a program
with a date prompt, use `PRINT FNtr$(...);` before `INPUT LINE "" value$`.
BASIC requires a literal in the prompt position.

Each readable or dual program can run in either language from its own file.
INTRO also needs the packaged programs for CHAIN. The launchers select
the initial flag. No BASIC program opens a dictionary. The web selector
and command-line help still use [manifest.json](manifest.json) and
[de/activities.json](de/activities.json) for their short activity cards.
If you change a card in INTRO, update the corresponding host metadata.
Tests compare all 57 pairs.

The 19 bilingual originals contain 1,902 translation calls. The longest
tokenized source record in this build was 206 bytes out of 255. Even
the longest listings fit the modern interpreter, so a separate numbered
DATA table would add indirection without solving a current size limit.
KEYBOARD (36,092 bytes) and SOLVER (34,330 bytes) exceed a 32 KiB
Electron's RAM even before allocating working space. Two small, bilingual
BASIC II experiments ran in an emulated Electron with 8,704 bytes between
PAGE and HIMEM in MODE 1. See the memory report in
`validation/electron-starter-followup-20261210/memory` for measurements.

The default native package keeps each canonical source byte-for-byte and includes
a matching tokenized file. The `de-` copy changes the initial flag to 1.
Each language has 19 main files and 18 generated `menu/` companions with
a guarded return to its own INTRO. Keeping CHAIN in these companions
preserves standalone compilation. The package manifest hashes all 74
source/token pairs and their supporting files.

## Verification and remaining gaps

```sh
npm run test:electron-starter
npm run test:electron-starter:sdl
npm run test:electron-starter:launcher
npm run test:electron-starter:slim
node --test tests/electron-starter-tour-wasm.test.mjs
npm run test:browser
```

The slim suite needs the native console, full SDL and WASM builds. It
compares output bytes for selected input sequences with a fixed clock on
WASM and, for programs without SOUND, on the native console. It also runs
the real tokenized cassette and book tours and switches languages under SDL
with the clock running. The SOLVER checks cover all 11 layouts, all robot
scores, border edits, glyphs, undo and command capacity.

The Linux x64 checks execute the real BASIC rules and interactive SDL entry
points, inspect populated frames, record piano audio, round-trip both kinds of
packaged source and exercise real relocated launcher journeys. The additional validation scripts build, link and run **all 36 standalone
editions** with the independent wasm32-brickwright compiler and Node host.
Chromium runs the interpreter in both served and offline versions. In the packaged IDE from
[Brickwright PR #2646](https://github.com/CrispStrobe/brickwright/pull/2646),
choose **Code → BASIC → CrispBASIC (in app) → Electron examples…**.
Pick a language and program, then **Run → Direct keys**. Esc or Shift+Tab
returns keyboard focus. The production browser run exercised all 36 editions
and the 40 × 32 display. Select a learner for KEYBOARD, GREETER or RIVERGAME
before Run. Reopen the unmodified lesson from the picker with that number to
resume after a language change or reload. Edits and Circuit runs disable
progress updates. Storage belongs to that browser and origin. The standalone
player provides the printable comparisons and workshop project files.
The integration branch has its own runtime pin and has yet to reach main.

The [manifest](manifest.json) includes all 15 main names and the four book
activities. Differences in timing, rules and presentation remain. See
the [observed workflows](WORKFLOWS.md) and [visual review](VISUAL-REVIEW.md).

The collection has not been qualified for BBC BASIC II, a 32 KB Electron,
CrispBASIC Compact, or a new cassette image. No Acorn ROMs, extracted fonts,
historical screenshots, music or cassette binaries are included. Runtime fonts
and synthesis retain their own notices.
