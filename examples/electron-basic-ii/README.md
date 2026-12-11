# Eighteen Electron Starter activities for BASIC II

For an interactive menu, use the [bilingual cassette launcher](../electron-cassette/README.md).
Für den geführten Rundgang die [Kassettenversion mit Menü](../electron-cassette/README.md) wählen.

Choose one of 18 activities in English or German. All 36 standalone
programs run on the emulated 32 KiB Acorn Electron at PAGE 3584. Each
selects its own display mode. Four use 20 KiB for the screen in MODE 1.
Thirteen use 10 KiB in MODE 4 or 5. KEYBOARD uses 8 KiB in text MODE 6.

**To load a virtual cassette**, mount the desired `.uef` file in an
Electron emulator, select tape filing, then type `MODE 6`, `LOAD""` and
`RUN` as three separate commands. Wait until the prompt returns after
loading. Each image contains a single program. For example, use
`piano.uef` for English or `de-piano.uef` for German.

**Virtuelle Kassette laden** — Die gewünschte `.uef`-Datei in den
Electron-Emulator einlegen und den Kassettenbetrieb wählen. Nacheinander
`MODE 6`, `LOAD""` und `RUN` eingeben. Nach dem Laden die
Eingabeaufforderung abwarten. Jede virtuelle Kassette enthält genau
ein Programm. Die deutschen Dateien beginnen mit `de-`.

**To enter a listing**, type `MODE 6`, then `NEW`. Enter the numbered
lines in order, preserving case. A paste facility must wait for the prompt
after each line. Type `RUN`. Press **Q** to finish, with Return at a
line prompt. Normal exit restores the MOS cursor-key setting. The ports
in this folder return to BASIC. Load the next activity yourself or use
the separate INTRO cassettes. Work stays in memory only during a visit.

**Zum Starten** erst `MODE 6`, dann `NEW` eingeben. Das deutsche Programm
steht jeweils in der zweiten Spalte. Die Zeilen einzeln mit den angegebenen
Nummern eingeben und die Groß- und Kleinschreibung beibehalten. Beim
Einfügen nach jeder Zeile auf die Eingabeaufforderung warten. Mit `RUN`
starten. **Q** beendet das Programm, bei Texteingaben mit Return bestätigen.
Die Programme verwenden ae, oe, ue und ss und laufen einzeln. Spielstände
und Entwürfe bleiben nur im laufenden Programm erhalten.

## First steps · Erste Schritte

In KEYBOARD, press **Ctrl-I** to leave a typing exercise, then **Q** at
the lesson menu. In TURTLE and SOLVER, press **Return** after each command.

In KEYBOARD führt **Strg-I** von der Tippübung zurück zum Menü. Dort
beendet **Q** das Programm. In TURTLE und SOLVER jeden Befehl mit
**Return** bestätigen.

| English | Deutsch | Mode | Try this | Zum Ausprobieren |
| --- | --- | ---: | --- | --- |
| [PIANO](piano.bas) | [Klavier](de-piano.bas) | 4 | Play A S. Press P and wait for playback. Press 3, then A S to repeat the phrase. @ changes the key layout. | A S spielen. P spielt die Aufnahme ab. Danach 3 drücken und A S nachspielen. @ wechselt die Tastenbelegung. |
| [KEYBOARD](keyboard.bas) | [Tipptrainer](de-keyboard.bas) | 6 | Press 6 and type `aAAAa` exactly. Ctrl-I returns to the menu. Press 9 then F for results by finger. | 6 drücken und genau `aAAAa` tippen. Mit Strg-I zurück zum Menü. 9 und F zeigen die Auswertung nach Fingern. |
| [SKETCH](sketch.bas) | [Zeichnen](de-sketch.bas) | 5 | B K K then Return draws a box. Press 8 N to move inside, then 2 G and Return to fill it. U undoes, Y redoes. | B K K und Return zeichnen ein Rechteck. Mit 8 N ins Innere gehen, mit 2 G und Return ausfüllen. U macht den Schritt rückgängig, Y wiederholt ihn. |
| [DODGEMS](dodgems.bas) | [Kurvenfahrt](de-dodgems.bas) | 4 | J advances to the next junction. U rewinds. T starts a game on three rings. N moves one step. L opens the lab. | J führt zur nächsten Kreuzung. U spult zurück. T startet ein Spiel auf drei Ringen. N geht einen Schritt weiter. L öffnet das Labor. |
| [TURTLE](turtle.bas) | [Schildkröte](de-turtle.bas) | 5 / 4 | Enter `GRID`, then `F 3;R 90;F 5` to reach the first target. `Z` undoes the route. `FREE` returns to the colour drawing. | `GRID` eingeben, dann mit `F 3;R 90;F 5` zum ersten Ziel gehen. `Z` nimmt die Strecke zurück. `FREE` zeigt wieder die farbige Zeichnung. |
| [SOLVER](solver.bas) | [Labyrinth](de-solver.bas) | 4 | Press 4 then Return. Enter `R 90:F 9:L 90:F 6:L 90:F 7` for a shortest route in 22 steps. `Z` undoes one action. | 4 und Return drücken. `R 90:F 9:L 90:F 6:L 90:F 7` führt in 22 Schritten auf kürzestem Weg zum Ziel. `Z` nimmt eine Aktion zurück. |
| [PATTERNS](patterns.bas) | [Muster](de-patterns.bas) | 5 | Type 12 for a fan, then S to keep it. F changes family, B swaps designs. H opens the lesson. | 12 für einen Fächer, dann S zum Merken. F wechselt die Form, B tauscht beide Bilder. H öffnet die Anleitung. |
| [GOMOKU](gomoku.bas) | [Fünferreihe](de-gomoku.bas) | 4 | T opens six puzzles. In the first, D then W moves to K10. Space closes the gap. H explains a move, E tests it and U undoes an exchange. | T startet sechs Aufgaben. Bei der ersten führen D und W nach K10. Die Leertaste schließt die Lücke. H gibt einen Tipp, E prüft den Zug und U nimmt ihn samt Antwort zurück. |
| [ISLAND](island.bas) | [Insel](de-island.bas) | 5 | W opens the wave lab. Press K twice, then Return. S starts sailing. Use I J K L to steer, G for a course hint and U to undo. | W öffnet das Wellenlabor. Zweimal K, dann Return. S startet die Segelschule. Mit I J K L steuern, G für einen Tipp, U für einen Schritt zurück. |
| [PLANETS](planets.bas) | [Planeten](de-planets.bas) | 4 | Press 2 to hide the moon behind the planet. J advances to the next contact. V opens the orbit lab. Try 4, E, A and F. | 2 verbirgt den Mond hinter dem Planeten. J zeigt den nächsten Kontakt. V öffnet das Bahnlabor. Dort 4, E, A und F ausprobieren. |
| [GREETER](greeter.bas) | [Gästebuch](de-greeter.bas) | 4 | Enter Ada and press Return. Press T, type Test and press Return. N starts a new visit. Enter ada again. D opens the rule editor, P asks for a prediction. | Ada eingeben und Return drücken. T drücken, Test eingeben, Return. Mit N einen neuen Besuch beginnen und ada eingeben. D öffnet den Regeleditor, P fragt nach einer Vorhersage. |
| [RIVERGAME](rivergame.bas) | [Flussrätsel](de-rivergame.bas) | 4 | H gives a hint. Try F, then U to undo. C 0 F C G 0 C gets everyone across. Use the digit zero to travel alone. | H gibt einen Tipp. F ausprobieren, mit U zurücknehmen. Mit C 0 F C G 0 C kommen alle ans andere Ufer. Die Ziffer Null steht für die Alleinfahrt. |
| [BUGZAP](bugzap.bas) | [Zeitlabor](de-bugzap.bas) | 4 | Press T, then 3. Fire with Space. J twice advances to a hit on frame 18, worth 170. M starts the relay. | T drücken, dann 3. Die Leertaste startet den Strahl. Zweimal J führt zum Treffer in Bild 18 mit 170 Punkten. M startet die Staffel. |
| [MARSLANDER](marslander.bas) | [Marskurier](de-marslander.bas) | 4 | M suspends flight for the landing lab. Z three times tips the lander too far. R resets the test and 2 tries a safe landing on the other pad. | M unterbricht den Flug für das Landelabor. Dreimal Z kippt die Fähre zu weit. R setzt den Versuch zurück, 2 testet eine sichere Landung auf dem anderen Platz. |
| [MESSAGE](message.bas) | [Seitenwechsel](de-message.bas) | 1 | Space turns to side B. B goes back. L opens the recorder, P plays and S stops. | Die Leertaste dreht auf Seite B. Mit B zurückblättern. L öffnet den Rekorder, P startet und S stoppt ihn. |
| [BYE](bye.bas) | [Abschied](de-bye.bas) | 1 | N cycles through four ideas. L opens the workshop. E edits, S steps, R runs, U undoes. Return plays the finale. | N zeigt vier Ideen. L öffnet die Werkstatt. E ändert den Text, S macht einen Schritt, R startet, U macht rückgängig. Return zeigt das Finale. |
| [CLOCK](clock.bas) | [Uhr](de-clock.bas) | 1 | Return starts at noon. 1–3 choose a display. L opens six challenges. Try the arrows, H for a hint and Return to check. | Return startet um zwölf. 1–3 wählen die Ansicht. L öffnet sechs Übungen. Die Pfeile verstellen die Zeit, H hilft, Return prüft. |
| [BIORHYTHMS](biorhythms.bas) | [Sinuskurven](de-biorhythms.bas) | 1 | Return uses 1 January to 29 February 2000. H explains the crossings. Space returns to the plot. 1–3 isolate a wave. | Return wählt den 1. Januar bis zum 29. Februar 2000. H erklärt die Schnittpunkte. Die Leertaste führt zurück. 1–3 zeigen einzelne Kurven. |

Allow a few seconds for a picture to appear. In particular the first sine
plot takes about 15 seconds at 50 Hz. The MODE 4 programs use two colours
and 40 columns. The MODE 5 activities use four colours and 20 columns,
with MODE 4 for longer lessons and the TURTLE grid. For alternatives to
the cursor keys, try comma and period or minus and plus in PATTERNS, and
WASD in GOMOKU. BUGZAP and MARSLANDER advance in visible steps.
The timing and landing labs let you test one decision at a time.

Der Bildaufbau dauert mehrere Sekunden, bei den Sinuskurven anfangs etwa
15 Sekunden. MODE 4 bietet zwei Farben und 40 Spalten, MODE 5 vier Farben
und 20 Spalten. Die Hilfeseiten nutzen die volle Textbreite. Statt der
Pfeiltasten funktionieren in PATTERNS auch Komma und Punkt sowie Minus
und Plus, in GOMOKU die Tasten WASD. BUGZAP und MARSLANDER bewegen sich
in sichtbaren Schritten. Im Zeitlabor und im Landelabor lässt sich jede
Entscheidung einzeln prüfen.

## Saving projects · Projekte speichern

The separate [project editions](../../docs/ELECTRON-PROJECTS.md) of
PIANO, SKETCH, SOLVER, PATTERNS, TURTLE, KEYBOARD and DODGEMS support
data cassettes. Press **!** (followed by **Return** in TURTLE), then
**S** to save or **L** to load. Use a separate writable tape for saving.

Die [Projektversionen](../../docs/ELECTRON-PROJECTS.md) von PIANO,
SKETCH, SOLVER, PATTERNS, TURTLE, KEYBOARD und DODGEMS unterstützen
Datenkassetten. **!** drücken (in TURTLE mit **Enter** bestätigen), dann
**S** zum Speichern oder **L** zum Laden. Zum Speichern eine eigene
beschreibbare Kassette verwenden.

## Rebuild

From the repository root with the pinned CrispBASIC sources available,
use a new output directory for each export.

```sh
node --test test/electron-memory.test.mjs test/electron-gomoku.test.mjs \
  test/electron-keyboard.test.mjs test/electron-drawing.test.mjs \
  test/electron-projection.test.mjs test/electron-solver.test.mjs
node scripts/probe-electron-basic-ii.mjs --out basic-ii-text
node scripts/probe-electron-basic-ii.mjs --elkjs /path/to/elkjs --tape --out basic-ii-checked
ELKJS=/path/to/elkjs node --test \
  test/electron-memory.test.mjs test/electron-gomoku.test.mjs \
  test/electron-keyboard.test.mjs test/electron-drawing.test.mjs \
  test/electron-projection.test.mjs test/electron-solver.test.mjs
```

The text export reproduces the 36 numbered ASCII files. The optional
[emulator setup](../../docs/ELECTRON-MEMORY.md#reproduction) runs the
activities and writes the ROM-tokenized programs as `.bbc` files. A raw
program contains PAGE up to, but excluding, TOP, including the CR FF end
marker. Loading one needs a host accepting these bytes or a suitable
filing system. The `--tape` option additionally exports one uncompressed
UEF image per program. The probe loads each image on a fresh emulator,
compares the loaded bytes and repeats the activity and sound checks before
writing the files. Omit `--tape` to skip this second pass. Use `--activity piano`
to build or check a single pair.

On the pinned emulator, all 36 cassettes reloaded byte for byte across
1,685 tape blocks. The replay supplied 406 keys in total. The smallest
gap between workspace and stack at a key request was 659 bytes in German
MARSLANDER. See the [measurements](../../docs/ELECTRON-MEMORY.md)
for timing and the limits of the tests.

To build the optional project editions separately, run

```sh
node scripts/probe-electron-projects.mjs --out /tmp/projects --elkjs /path/to/elkjs
```

Edit the upstream BASIC or the [adapter](../../scripts/lib/electron-basic-ii.mjs)
and regenerate both languages together.
