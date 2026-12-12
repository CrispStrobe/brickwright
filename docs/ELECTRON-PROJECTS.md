# Save and reopen Electron learner projects on cassette

These fourteen project editions run on an emulated 32 KiB Acorn Electron
with BASIC II. A separate cassette holds your work. A file saved in
one language opens in the other. The [guided tour](../examples/electron-cassette/README.md)
keeps its own tape mounted throughout, so use the programs in
`projects/` for this exercise. In **Code → BAS → Examples → Examples library** select
the activity, Acorn Electron BASIC II and its project variant. Export the
program tape. To exchange a separate **data tape** with the modern
profiles, see [Transfer work](ELECTRON-TRANSFER.md). The table uses the
CLI export names. The gallery adds a `project-` prefix to program files.

| Program in `projects/` | Example data tape | What travels with the file |
| --- | --- | --- |
| `piano.uef` or `de-piano.uef` | `score.uef` | Up to 96 notes and rests with lengths, tempo, octave and keyboard layout |
| `sketch.uef` or `de-sketch.uef` | `picture.uef` | Palette and up to 512 marks with their shape, size, ink, thickness and symmetry |
| `solver.uef` or `de-solver.uef` | `maze.uef` | 15 × 9 or 30 × 20 walls, start and destination |
| `patterns.uef` or `de-patterns.uef` | `design.uef` | Current design and comparison bookmark, including colours, geometry and drawing progress |
| `turtle.uef` or `de-turtle.uef` | `paths.uef` | FREE and GRID pages, up to 512 strokes in total, both pens, active page and goal |
| `keyboard.uef` or `de-keyboard.uef` | `typing.uef` | Practice day, layout, key and finger statistics, 28 daily summaries, review schedule and goal |
| `dodgems.uef` or `de-dodgems.uef` | `best.uef` | Best scores for roads and rings, selected layout and speed |

## Try the saved melody

1. Disable reset on tape changes. Mount **projects/piano.uef**. On a
   fresh Electron using tape filing, enter `MODE 6`, `LOAD""` and `RUN`
   as three separate commands. Wait for the prompt after each of the first two.
2. On the score, press **!**. Leave the machine running. Replace the
   program tape with **projects/score.uef** at its beginning.
3. Press **L** and play the tape. After **Done**, press Space to return.
   Press **P** to hear the nine positions at 160 BPM. The fourth is a rest.
4. Add a note. To keep the new version, press **!**, mount a **blank
   writable tape**, then press **S**. Follow the recorder prompts. Keep
   the original tape safe. A recorder that can only play UEF files
   can load the examples. Saving requires tape output.
5. Wait for **Done** and press Space. Rewind the recording and try the
   German program with the same data. Loading replaces the current work.

Use **!** on the PIANO score outside ear training, on the SKETCH canvas
after completing a shape with Return or cancelling with X, or in the
SOLVER map editor. In SOLVER, leave a command prompt with a blank line,
then press **T** to return from walking to editing. A key other than
**S** or **L** cancels the file prompt. Press **Q** to exit to BASIC.

### Save from the other editors

- **PATTERNS** accepts **!** on the canvas. Use **S** on the canvas
  to bookmark a design, then change a colour with **C**. **!** and
  **S** save both designs. A first save creates a bookmark if needed.
  After loading, press **B** to compare.
- **TURTLE** takes a command. Type **!** and press **Return**.
  Choose **L** or **S**. Try **FREE** and **GRID** after loading
  `paths.uef` to see a square and a trail of X marks ending at (6,4).
  A load replaces both pictures and clears their undo stacks. Named
  procedures stay in the current session. Exit with **Q** and **Return**.
- **KEYBOARD** accepts **!** in the lesson menu. **Ctrl-I** returns
  there from a lesson. **9** and **H** show daily practice. **D** advances
  the simulated day. The file contains numeric results only. Custom
  practice text stays on the machine.
- **DODGEMS** accepts **!** on the road screen outside help and the lab.
  Loading starts a fresh paused board. Press **T** to see the best score
  for the other layout. Saving pauses the current board.

The data tapes contain sequential files. Load them from the running
program. Using BASIC's `LOAD""` on a data tape will fail. Each save writes
the same filename for that activity. Use one recording per tape or
position the tape just before the chosen version. A missing file can
leave the machine searching. A short recording or read fault can return
control to BASIC. Keep a previous copy of important work.

## Eine Melodie, ein Bild oder ein Labyrinth speichern

1. Im Emulator den automatischen Neustart beim Kassettenwechsel
   ausschalten. **projects/de-piano.uef** einlegen. Nacheinander
   `MODE 6`, `LOAD""` und `RUN` eingeben. Die Eingabeaufforderung
   nach den ersten beiden Befehlen jeweils abwarten.
2. Auf der Notenseite **!** drücken. Die Kassette bei laufendem Programm
   durch **projects/score.uef** ersetzen und an den Anfang spulen.
3. **L** drücken und die Wiedergabe starten. Nach **Fertig** mit der
   Leertaste zurückkehren. **P** spielt die Melodie mit 160 Schlägen
   pro Minute. An vierter Stelle steht eine Pause.
4. Einen Ton hinzufügen. **!** drücken, eine **leere, beschreibbare
   Kassette** einlegen und **S** drücken. Den Hinweisen zur Aufnahme
   folgen. Nach **Fertig** die Leertaste drücken. Zum Laden zurückspulen.
   Programme in beiden Sprachen können dieselbe Datei lesen.
5. In SKETCH eine angefangene Form zuerst mit Enter abschließen oder
   mit **X** abbrechen. In SOLVER die Befehlszeile mit einer leeren
   Eingabe verlassen und mit **T** aus dem Laufmodus zum Karteneditor
   zurückkehren. Dort öffnet **!** das Dateimenü.

Für die übrigen Projektversionen gilt dasselbe Prinzip.

- In **PATTERNS** öffnet **!** auf der Zeichenfläche das Dateimenü.
  **S** auf der Zeichenfläche merkt sich den Entwurf für den Vergleich.
  **!** und **S** sichern beide Entwürfe. Nach dem Laden vergleicht **B** die Bilder.
- In **TURTLE** den Befehl **!** mit **Enter** abschließen. **FREE**
  und **GRID** wechseln zwischen den beiden gespeicherten Bildern.
  Rückgängig-Schritte und eigene Prozeduren sind nicht auf dem Band.
- In **KEYBOARD** mit **Strg-I** zum Menü zurückkehren, dort **!**
  drücken. Die Datei enthält den Übungsstand ohne eigene Übungstexte.
- In **DODGEMS** auf der Strecke **!** drücken. Nach dem Laden beginnt
  eine neue Fahrt in Pause. **T** wechselt zwischen den beiden Rekorden.

Die Beispieldateien werden jeweils aus der passenden Projektversion geladen. Das Laden ersetzt die aktuelle
Arbeit. Für jede neue Aufnahme möglichst eine eigene Kassette verwenden.
Manche Emulatoren unterstützen nur die Wiedergabe. Beschädigte oder
abgebrochene Aufnahmen können das Programm beenden.

## File format and verification

The programs write a two-byte type and version, a two-byte payload
length, the payload and a two-byte rolling checksum. Words are
little-endian. Starting at zero, multiply by 33, add the next header
or payload byte and keep the low 16 bits. The checksum detects accidental
changes. The tape blocks also have their own CRCs.

| MOS name | Type bytes | Payload |
| --- | --- | --- |
| SCORE | 01 01 | Tempo, octave, layout, then two bytes per score position |
| PICTURE | 02 01 | Palette, then six bytes per committed mark |
| MAZE | 03 01 | Height, start and end offsets as words, one reserved byte, then 32 bytes per row with bit 7 indicating walls |
| DESIGN | 04 01 | Two 13-byte records, live then bookmarked. Seven bytes for family, turn, ripple, palette, mirror, groups and fan pair (00–99 encoded as 1–100, zero for none), then 16-bit radius and 32-bit phase in 10⁻⁸ radians |
| PATHS | 05 01 | Grid flag and target, FREE and GRID pen states, then the respective packed 32-bit strokes |
| TYPING | 06 01 | Simulated day followed by the 582 numeric KEYBOARD values, all 32-bit integers |
| BEST | 07 01 | Ring flag and speed, then two 32-bit records, active layout first |

Each 17-byte PATHS pen state stores a 16-bit line count, pen flag,
ink, stamp (zero or printable ASCII), then 32-bit x, y and angle.
Coordinates and angles use millionths in FREE and whole units in GRID.
The [TURTLE listing](../examples/electron-basic-ii/turtle.bas) defines
the stroke packing. Both pages share a single 512-entry array. The
loader rejects invalid stamp strides before drawing a single line.

While the dialog is open the program borrows cleared screen memory at
`&6400`. It checks the length, checksum and field ranges before applying
a record. SOLVER rebuilds the border and opens both endpoints. The files
omit previous edits, undone marks, robot positions, commands and search
progress. SKETCH can undo marks in the loaded picture. The tape contains a
single named record. A classroom JSON export can carry multiple activities.

Use fresh output directories and the [pinned emulator](ELECTRON-MEMORY.md#reproduction).
The first command only exports numbered source. The second also creates
fourteen program tapes, fourteen tokenized files and seven sample data tapes.

```sh
node scripts/probe-electron-projects.mjs --out project-source
node scripts/probe-electron-projects.mjs --out projects --elkjs /path/to/elkjs
ELKJS=/path/to/elkjs node --test test/electron-projects.test.mjs
```

Each program was loaded on a fresh machine and compared with its ROM
tokenization. The tests saved in English, loaded and saved in German,
then loaded and saved again in English. The three byte streams for each activity
matched at each step. The tests also covered 96 score positions, 512 marks, a
30 × 20 maze, invalid lengths, invalid fields and checksum errors.

ElkJS provides cassette input. Tests capture output at OSFIND and
OSBPUT and encode the resulting bytes as UEF. The Electron ROM reads
the data through OPENIN and BGET#. These checks do not exercise physical
tape recording, analogue signals or playback on a physical Electron.
