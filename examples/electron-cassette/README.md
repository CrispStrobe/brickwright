# Electron Starter on cassette · Electron Starter auf Kassette

Use a 32 KiB Acorn Electron emulator with BASIC II, tape filing and UEF
support. Disable automatic reset or auto-run when changing tapes. The
virtual cassettes contain newly written BASIC programs. Each guided tour
loads 37 files in sequence, starting with INTRO and returning to it after
each of the 18 activities.

## Export from Brickwright · Aus Brickwright exportieren

Open **Code → BAS → Examples → Examples library**, search for **PIANO** or **INTRO**
and expand the activity. Pick **EN** or **DE** on the **Acorn Electron**
row for the cassette you want. **Export UEF** puts the current numbered
listing on a virtual tape. Supply your own Electron emulator and ROMs.

| Gallery choice | Example download | How to use it |
| --- | --- | --- |
| Single program | `piano.uef` | Play once and return to BASIC. Choose `intro.uef` to start a menu session. |
| Visit + return | `visit-piano.uef` | Start INTRO, select PIANO, then swap to this tape at the card. Leave it mounted for the return to INTRO. |
| Guided tour | `tour.uef` | Select INTRO and open its tour edition. Each menu copy on this tape uses your edited INTRO. |
| Project tape | `project-piano.uef` | Start this program, then use a separate [data cassette](../../docs/ELECTRON-PROJECTS.md) for the melody. |

The gallery names each download so it can share one folder with the
other editions. For example, the menu's `visit/de-PIANO.uef` corresponds
to `visit-de-piano.uef`. Keep line numbers increasing, use printable
ASCII and write BASIC keywords in full capitals. The exporter checks
line lengths and program space for the initial screen mode. Test edits
in an emulator to check syntax, execution and remaining workspace.

Unter **Code → BAS → Beispiele → Beispielbibliothek** nach **PIANO** oder **INTRO** suchen.
Das Programm aufklappen und in der gewünschten Zeile für den **Acorn
Electron** die Sprache **DE** oder **EN** wählen. **UEF exportieren**
übernimmt den bearbeiteten Quelltext. Für einen **Besuch** zuerst INTRO
laden und auf der Programmkarte die Besuchskassette einlegen. Beim
**Rundgang** bleibt dieselbe Kassette eingelegt. Zur **Projektkassette**
gehört eine zweite Kassette für eigene Daten. Zur Ausführung einen
eigenen Electron-Emulator mit ROMs verwenden.

## Take the guided tour

1. Mount **tour.uef** at the start. Enter these three commands separately,
   waiting for the prompt after each one.

   ```basic
   MODE 6
   LOAD""
   RUN
   ```

2. Press **G**. The first card suggests a piano exercise. Press **Return**
   to load PIANO. Leave the tape mounted throughout the tour.
3. Play **A S**, then **P**. Press **Q** to finish. The Electron loads
   INTRO again. The next card offers a date and sine-curve exercise.
   Press Return to continue or **M** to return to the menu. Finish an
   activity at a text prompt with **Q** and Return.
4. Follow the remaining cards in order. In KEYBOARD, **Ctrl-I** leaves
   a typing exercise. Press **Q** at the lesson menu. BYE shows the 17
   earlier visits. After BYE, INTRO shows **18/18** and **Tour complete!**
5. Press **Q** at the menu to end the session. To start again, rewind
   the tape and repeat step 1.

## Rundgang auf Deutsch

1. **de-tour.uef** am Anfang einlegen. Im Electron-Emulator den
   Kassettenbetrieb wählen. Beim Kassettenwechsel den automatischen
   Neustart ausschalten. Nacheinander `MODE 6`, `LOAD""` und `RUN`
   eingeben. Vor jedem Befehl die Eingabeaufforderung abwarten.
2. **G** drücken, dann mit **Enter** das Klavier laden. Die Kassette
   bleibt für den gesamten Rundgang eingelegt. **A S** spielen und mit
   **P** die Aufnahme anhören.
3. **Q** beendet die Übung. Bei einer Texteingabe zusätzlich Enter drücken.
   INTRO lädt erneut. Mit Enter die nächste Übung beginnen oder mit **M**
   zum Menü zurückkehren. In KEYBOARD mit **Strg-I** die Tippübung
   verlassen und im Lektionsmenü **Q** drücken.
4. Der Rundgang lädt 37 Dateien. Auf INTRO folgen 18 Programme mit
   jeweils einer weiteren Kopie von INTRO. Nach BYE zeigt das Menü
   **18/18** und **Rundgang beendet!** an. **Q** beendet die Sitzung.
   Für einen neuen Rundgang zurückspulen und bei Schritt 1 beginnen.

## Pick one activity · Ein Programm wählen

Load **intro.uef** or **de-intro.uef** with the same three commands.
Use the up and down arrows or **+** and **−**. You can also enter a listed
number. The numbers match Brickwright's INTRO. BYE is **19**.
**Return** opens a card. **L** changes the menu language and **H** opens
help. **M** cancels a card without counting a visit.

For example, choose **3**, Return. When the card appears, mount
**visit/PIANO.uef** at the beginning. For German use
**visit/de-PIANO.uef**. Press Return. Leave that tape in place until
INTRO has reloaded. These two-file cassettes carry the activity followed
by a copy of INTRO. To start a guided tour after a visit or a language
change, insert the matching tour tape at the beginning before confirming
the first card. The tape loader searches forward for the named program.

**intro.uef** oder **de-intro.uef** wie oben laden. Mit den Pfeiltasten
oder **+** und **−** blättern oder die Nummer eingeben. BYE trägt die
Nummer **19**. **L** wechselt die Sprache. **H** öffnet die Hilfe.
**3** und Enter zeigen die Klavierkarte.
Erst jetzt **visit/de-PIANO.uef** am Anfang einlegen und Enter drücken.
Das Band enthält nach dem Klavier auch das Menü. Bis zur Rückkehr ins
Menü eingelegt lassen. **M** bricht die Auswahl auf der Karte ab.
Für einen Rundgang nach einem Besuch oder Sprachwechsel vor der ersten
Bestätigung die passende Tour-Kassette am Anfang einlegen.

Tape access is sequential. A wrong tape or an earlier file can leave the
machine searching. Stop with Escape and reload the desired INTRO tape
from the beginning if necessary. A session keeps visits, language,
selection, tour position and the running time set in CLOCK. These live
in BASIC's static integers. Quitting clears the session. Work inside an
activity lasts for that visit. There is no browser learner storage here.

Die Bandsuche läuft vorwärts. Bei einer falschen Kassette die Suche mit
Escape abbrechen und INTRO bei Bedarf von vorn laden. Sprache, Auswahl,
besuchte Programme, Tourposition und gestellte Uhr bleiben innerhalb der
Sitzung erhalten. Eigene Entwürfe gehen beim Programmwechsel verloren.

To save or load your work, use the separate
[project editions](../../docs/ELECTRON-PROJECTS.md) of PIANO, SKETCH,
SOLVER, PATTERNS, TURTLE, KEYBOARD and DODGEMS. Keep the tour tape
mounted during a tour.

Zum Speichern und Laden die separaten
[Projektversionen](../../docs/ELECTRON-PROJECTS.md) von PIANO, SKETCH,
SOLVER, PATTERNS, TURTLE, KEYBOARD und DODGEMS verwenden.
Beim Rundgang bleibt die Tour-Kassette eingelegt.

[Activity controls · Bedienung](../electron-basic-ii/README.md) ·
[English startup](intro.bas) · [Deutscher Start](de-intro.bas)

## Rebuild

The gallery ships 88 verified text files for 90 selections. Both tours
reuse the matching INTRO and visit listings. The browser loads the
selected source on demand, then fetches only the additional listings
needed for a multi-file export. No ROM is needed to create a UEF.
After reviewing changes to the ports, run
`node scripts/package-electron-basic-ii.mjs` to refresh source hashes.
The optional ROM test compares every exported program byte for byte
with the Electron's own tokenizer and plays both complete gallery tours.

```sh
node scripts/package-electron-basic-ii.mjs --check
node --test test/electron-basic-ii-gallery.test.mjs
ELKJS=/path/to/elkjs node --test test/electron-basic-ii-gallery.test.mjs
```

See the [emulator requirements](../../docs/ELECTRON-MEMORY.md#reproduction).
Use a new directory for each export. Without `--elkjs` the generator writes
only the numbered listings. With it, the generator also writes the tokenized
programs and virtual cassettes, then performs both tours. A nonzero exit
status means the export did not pass verification.

```sh
node --test test/electron-cassette.test.mjs
node scripts/probe-electron-cassette.mjs --out menu-source
node scripts/probe-electron-cassette.mjs --out menu --elkjs /path/to/elkjs > tours.json
ELKJS=/path/to/elkjs node --test test/electron-cassette.test.mjs
```

Both tours completed on the pinned emulator. Each replay supplied 223
keys and recorded 14 sound calls. The last INTRO showed 18 visits.

| Tour | UEF bytes | Loads | Smallest gap at a key request |
| --- | ---: | ---: | --- |
| `tour.uef` | 388,077 | 37 | 639 bytes in INTRO |
| `de-tour.uef` | 389,176 | 37 | 595 bytes in MARSLANDER |

Use `--language en` or `--language de` to build one tour. The ROM-backed
test separately swaps individual tapes mid-session. The standalone
one-file cassettes built by `probe-electron-basic-ii.mjs` end at the
BASIC prompt. Use the files in `visit/` for an INTRO session.
