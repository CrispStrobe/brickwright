# Exchange a project with a 32 KiB Acorn Electron

The **data tape** holds one learner project in either language. The
[in-app Electron](ELECTRON-ROM-RUNNER.md) runs the listing directly.
A separate emulator also needs a **program tape**. Use JSON
for a complete backup of the modern learner records before importing
a tape, particularly for drawings, robot journeys and long practice histories.

## Continue on the CPC 6128

In the gallery, open the standalone **CPC 6128** edition of PIANO, SKETCH,
SOLVER, PATTERNS, TURTLE, KEYBOARD or DODGEMS. Select the same learner
to continue work from Z80, compact Wasm or a simulated PicoBB edition.
Quit with **Q** (add Enter at a line prompt), wait for the BASIC prompt
and press **Stop**. Use **Transfer work…** to save JSON or a data UEF.
For example, play A and S on CPC, add D on Z80 and F back on CPC. The
downloaded score should contain C, D, E and F in that order.

Source edits pause learner access. Reopen the original listing to resume.
INTRO visits, the standalone offline page and physical PicoBB sessions
have no connection to the learner book. The [CPC guide](ELECTRON-CPC.md)
describes the keys and the firmware tests.

## Auf dem CPC 6128 weiterarbeiten

In der Beispielbibliothek die gewünschte Aktivität direkt für **CPC 6128**
öffnen und dieselbe Person wählen. Mit **Q** beenden, bei einer
Zeileneingabe zusätzlich die Eingabetaste drücken. Sobald der BASIC-Prompt
erscheint, **Stopp** wählen. Unter **Lernstand übertragen…** lässt sich der
Stand als JSON oder UEF sichern. Änderungen am Programmtext unterbrechen
die Verbindung zum Lernstand. Zum Fortsetzen die Originalfassung erneut öffnen.
Aufrufe über INTRO und die Offline-Seite laufen ohne gespeicherten Lernstand.

## Take a melody to the Electron and back

1. Open **Code → BAS → Examples → Examples library**, search for **PIANO** and
   choose CPC 6128, Z80, compact Wasm or either PicoBB profile. Choose a learner.
   Play A, S, D, Space, G, F, D, S, A. Increase the tempo once and quit
   with **Q**. On CPC, press **Stop** at the BASIC prompt. Wait for the editor to become idle.
2. Choose **Transfer work… → UEF…** next to PIANO. Read the transfer
   details and choose **Save UEF**. Keep the resulting **score.uef**.
   INTRO also lists saved work across activities.
3. In the same gallery, select **PIANO → Acorn Electron → BASIC II →
   Project tape** in English or German. To stay in Brickwright, choose
   **Load OS + BASIC II…**, select both ROMs and choose **Mount data…**
   to open **score.uef**. Run the program, click the screen, press **!**,
   **L**, Space and **P**. Add a note, press **!** and **S**, then download
   **score.uef ↓** and continue at step 6.
4. For an external emulator choose **Export UEF** in step 3.
   Mount that program in an emulator with tape filing enabled. Disable
   reset on tape changes. Enter `MODE 6`, `LOAD""` and `RUN`, separately.
   On the score, press **!** and swap to **score.uef**. Press **L**,
   start playback, wait for **Done** or **Fertig**, then press Space.
   Press **P** to hear nine positions at 160 BPM, with a rest in fourth place.
5. After playback, add a note. Press **!**, mount a blank writable tape
   and press **S**. Save the recording as a new UEF. A player with only
   tape input can perform step 4. Step 5 needs a recorder.
6. Back in the gallery, open a modern PIANO edition or INTRO. Select
   the destination learner and choose **Transfer work… → Open JSON or
   UEF…**. Review the preview. Replacing existing work needs explicit
   confirmation. Cancel leaves the current record unchanged. Import,
   run PIANO and play the new score.

For a maze, use **SOLVER** and **maze.uef**. In the map editor choose **2**
for a blank small board. Press **D**, then Space to build a wall. On the
Electron, load the maze with **!**, **L** and Space. The cursor returns to
the start. Press **W** and Space to add another wall. Save and import the
result. Both walls remain when the search starts. See the
[project controls](ELECTRON-PROJECTS.md) for the other activities.

## Eine Melodie übertragen

1. Unter **Beispiele → Beispielbibliothek** PIANO für CPC 6128, Z80, kompaktes Wasm oder PicoBB
   öffnen. Person wählen, spielen, mit **Q** beenden und beim CPC am BASIC-Prompt **Stopp** wählen.
2. Unter **Lernstand übertragen…** neben PIANO auf **UEF…** klicken.
   Nach der Vorschau mit **UEF speichern** die Datenkassette
   **score.uef** sichern.
3. In derselben Galerie PIANO für den **Acorn Electron** mit **BASIC II**
   als **Projektkassette** wählen. Mit **UEF exportieren** das Programm
   herunterladen und im Emulator starten.
4. Auf der Notenseite **!** drücken, **score.uef** einlegen und **L**
   drücken. Nach **Fertig** mit der Leertaste zur Partitur zurückkehren.
   Zum Sichern nach **!** ein leeres Band einlegen und **S** drücken.
5. Das neue Datenband in einer modernen PIANO-Version über
   **Lernstand übertragen… → JSON oder UEF öffnen…** einlesen.
   Vor dem Überschreiben am besten eine JSON-Sicherung anlegen.

## What fits on the tape

| Activity | Data file | Retained work and limits |
| --- | --- | --- |
| PIANO | score.uef | All 96 positions, rests and lengths, tempo, octave and layout. The next new note defaults to an eighth. Wide layout needs octave 4 or higher. |
| SKETCH | picture.uef | Up to 512 visible marks, shapes, mirrors and brush sizes. Coordinates snap to an 8 × 4 grid. MODE 5 chooses the closest of four three-ink palettes. Colour and fills may change. Redo, cleared work and tool settings reset. |
| SOLVER | maze.uef | All walls and endpoints on a 15 × 9 or 30 × 20 board. Reopens in the map editor with a fresh robot. Trail, rules, search and undo reset. |
| PATTERNS | design.uef | Current recipe and bookmark. Angles are rounded to eight decimals. Use S to create a bookmark before leaving the modern version. |
| TURTLE | paths.uef | FREE and GRID share 512 strokes. Larger projects are refused. The pen poses, active page, target, colour and printable GRID stamps travel. FREE strokes use an 8 × 4 grid. Procedures and undo history stay behind. Enter **!** as a command with Return. |
| KEYBOARD | typing.uef | All 582 counters and settings, including up to 28 daily summaries. Import replaces the modern calendar of up to 730 days. Day numbers and due dates travel unchanged. The browser uses its own clock. A new tape export starts at the latest recorded practice day or day 2. Pressing D without practising moves only the Electron clock. |
| DODGEMS | best.uef | Both track records, selected track and speed. Reopen on a fresh board. |

The other learner records continue to use JSON. Visitor names and replies
require independent opt-in for JSON and never enter a project tape.

## Full projects across interpreters

The [capacity fixtures](../test/helpers/electron-capacity.mjs) fill the
variable-length formats and exercise both slots or tracks in the fixed
ones. These are synthetic projects. Each new learner imports a UEF, runs
the actual activity and exports the edit. The [expected changes](../test/helpers/electron-capacity-edits.mjs)
are calculated directly from the file layout. The whole tape, including
untouched blocks and the final field, must match.

| Activity | Initial work | Action checked after import |
| --- | --- | --- |
| PIANO | 96 positions with rests, three lengths and a final C♯8 | Try a 97th position and change tempo. Keep all 96 entries. |
| SKETCH | 512 marks with different inks, shapes and mirrors | Undo the last mark and replace it with a different brush. Preserve the first 511. |
| SOLVER | 30 × 20 Tunnels board with an edited wall | Toggle the cell beside the start. Keep the other cells and both endpoints. |
| PATTERNS | Two recipes made with 99 and 98 | Swap the live recipe and bookmark, including phase and pair. |
| TURTLE | 256 FREE strokes and 256 stamped GRID strokes | Switch pages. Keep both poses and all 512 strokes. |
| KEYBOARD | 582 values, 28 daily summaries and a 20-lesson goal | Switch layout while preserving practice and review data. |
| DODGEMS | Track records of 99,999,999 and 98,765,432 at speed 9 | Switch track and keep each record with its own track. |

The English CPC saved each project for the German CPC. The German tapes
then passed through compact Wasm and live BBC Z80, and separately through
both emulated PicoBB profiles using the pinned console image and LittleFS.
The other Stage test runs Z80 first. All seven formats also passed through
the integrated NMOS cassette drive with a synthetic ROM that copies the
file using the filing calls. That check covers transport only. The optional
ElkJS tests load and save the projects in the actual BASIC II listings.
The physical PicoBB terminal has no learner-file bridge.

A second KEYBOARD test starts with a full 730-day JSON calendar. Adding
a new day on German CPC keeps the preceding 729 summaries in JSON. UEF
contains the new day and the preceding 27. The Stage test also resumes on
the same day and checks that the history advances only once. Each format
has a damaged final-field case with valid checksums. Import must refuse
it before replacing any work.

### Replay the same files

After installing the locked dependencies, run these from the project root.
Use a new output directory. The CPC test saves both language versions.
Without `CPC_CAPACITY_DIR` the other jobs compute the same expected edits
independently. Supplying the directory requires actual matching files.

```sh
export CPC_TAPE_DIR="$(mktemp -d)"
node --test test/electron-cpc-work.test.mjs
export CPC_CAPACITY_DIR="$CPC_TAPE_DIR/capacity"
node --test test/electron-learner-capacity.test.mjs test/crispbasic-electron-session.test.mjs
PICOBB_UF2=/path/to/bbcbasic_console_pico_filesystem.uf2 node --expose-gc --test --test-name-pattern="Full tape" test/electron-pico.test.mjs
ELKJS=/path/to/elkjs node --test test/electron-learner-capacity.test.mjs
```

## Interoperability and verification

Transfer accepts one sequential project file per UEF with implicit serial
data and standard MOS blocks in order. It accepts uncompressed UEF and
gzip in browsers with DecompressionStream. Input and expanded size are
each capped at 256 KiB. It verifies both block CRCs, the file type and
version, payload length, rolling checksum and learner field ranges before
preview. Program tapes, tours, snapshots and unsupported encodings are
rejected. The existing JSON import transaction checks scope, confirmation
and concurrent edits again before committing. No ROM is shipped.

Run the tests below from the repository root. The first command exercises
compiled programs, validation and gzip round trips. Optional ROM cases run
with the [pinned ElkJS checkout](ELECTRON-MEMORY.md#reproduction).
The ROM reads the actual cassette. The harness captures OSFIND and
OSBPUT bytes on output and wraps them in UEF. This checks file exchange,
with physical recording and hardware timing still untested.

```sh
node --test test/electron-tape.test.mjs
ELKJS=/path/to/elkjs node --test test/electron-tape.test.mjs test/electron-projects.test.mjs
```
