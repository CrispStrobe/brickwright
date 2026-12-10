# Nine Electron Starter activities for BASIC II

Choose one of the 18 standalone programs below. Each runs on the emulated
32 KiB Acorn Electron at PAGE 3584. The program selects its own display
mode. The four MODE 1 programs reserve 20 KiB for the screen. The five
larger programs use 10 KiB in MODE 4 or 5.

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
run separately. Load the next activity yourself. No INTRO menu or
Brickwright learner storage is present on this machine.

**Zum Starten** erst `MODE 6`, dann `NEW` eingeben. Das deutsche Programm
steht jeweils in der zweiten Spalte. Die Zeilen einzeln mit den angegebenen
Nummern eingeben und die Groß- und Kleinschreibung beibehalten. Beim
Einfügen nach jeder Zeile auf die Eingabeaufforderung warten. Mit `RUN`
starten. **Q** beendet das Programm, bei Texteingaben mit Return bestätigen.
Die Programme verwenden ae, oe, ue und ss und laufen einzeln. Spielstände
und Entwürfe bleiben nur im laufenden Programm erhalten.

## First steps · Erste Schritte

| English | Deutsch | Mode | Try this | Zum Ausprobieren |
| --- | --- | ---: | --- | --- |
| [PIANO](piano.bas) | [Klavier](de-piano.bas) | 4 | Play A S. Press P and wait for playback. Press 3, then A S to repeat the phrase. @ changes the key layout. | A S spielen. P spielt die Aufnahme ab. Danach 3 drücken und A S nachspielen. @ wechselt die Tastenbelegung. |
| [PATTERNS](patterns.bas) | [Muster](de-patterns.bas) | 5 | Type 12 for a fan, then S to keep it. F changes family, B swaps designs. H opens the lesson. | 12 für einen Fächer, dann S zum Merken. F wechselt die Form, B tauscht beide Bilder. H öffnet die Anleitung. |
| [GOMOKU](gomoku.bas) | [Fünferreihe](de-gomoku.bas) | 4 | T opens six puzzles. In the first, D then W moves to K10. Space closes the gap. H explains a move, E tests it and U undoes an exchange. | T startet sechs Aufgaben. Bei der ersten führen D und W nach K10. Die Leertaste schließt die Lücke. H gibt einen Tipp, E prüft den Zug und U nimmt ihn samt Antwort zurück. |
| [ISLAND](island.bas) | [Insel](de-island.bas) | 5 | W opens the wave lab. Press K twice, then Return. S starts sailing. Use I J K L to steer, G for a course hint and U to undo. | W öffnet das Wellenlabor. Zweimal K, dann Return. S startet die Segelschule. Mit I J K L steuern, G für einen Tipp, U für einen Schritt zurück. |
| [PLANETS](planets.bas) | [Planeten](de-planets.bas) | 4 | Press 2 to hide the moon behind the planet. J advances to the next contact. V opens the orbit lab. Try 4, E, A and F. | 2 verbirgt den Mond hinter dem Planeten. J zeigt den nächsten Kontakt. V öffnet das Bahnlabor. Dort 4, E, A und F ausprobieren. |
| [MESSAGE](message.bas) | [Seitenwechsel](de-message.bas) | 1 | Space turns to side B. B goes back. L opens the recorder, P plays and S stops. | Die Leertaste dreht auf Seite B. Mit B zurückblättern. L öffnet den Rekorder, P startet und S stoppt ihn. |
| [BYE](bye.bas) | [Abschied](de-bye.bas) | 1 | N cycles through four ideas. L opens the workshop. E edits, S steps, R runs, U undoes. Return plays the finale. | N zeigt vier Ideen. L öffnet die Werkstatt. E ändert den Text, S macht einen Schritt, R startet, U macht rückgängig. Return zeigt das Finale. |
| [CLOCK](clock.bas) | [Uhr](de-clock.bas) | 1 | Return starts at noon. 1–3 choose a display. L opens six challenges. Try the arrows, H for a hint and Return to check. | Return startet um zwölf. 1–3 wählen die Ansicht. L öffnet sechs Übungen. Die Pfeile verstellen die Zeit, H hilft, Return prüft. |
| [BIORHYTHMS](biorhythms.bas) | [Sinuskurven](de-biorhythms.bas) | 1 | Return uses 1 January to 29 February 2000. H explains the crossings. Space returns to the plot. 1–3 isolate a wave. | Return wählt den 1. Januar bis zum 29. Februar 2000. H erklärt die Schnittpunkte. Die Leertaste führt zurück. 1–3 zeigen einzelne Kurven. |

Allow a few seconds for a picture to appear. In particular the first sine
plot takes about 15 seconds at 50 Hz. The MODE 4 programs use two colours
and 40 columns. The MODE 5 activities use four colours and 20 columns,
switching to MODE 4 for explanations. The design and board keys also work
without cursor keys. Try comma and period or minus and plus in PATTERNS,
and WASD in GOMOKU.

Der Bildaufbau dauert mehrere Sekunden, bei den Sinuskurven anfangs etwa
15 Sekunden. MODE 4 bietet zwei Farben und 40 Spalten, MODE 5 vier Farben
und 20 Spalten. Die Hilfeseiten nutzen die volle Textbreite. Statt der
Pfeiltasten funktionieren in PATTERNS auch Komma und Punkt sowie Minus
und Plus, in GOMOKU die Tasten WASD.

## Rebuild

From the repository root with the pinned CrispBASIC sources available,
use a new output directory for each export.

```sh
node --test test/electron-memory.test.mjs test/electron-gomoku.test.mjs
node scripts/probe-electron-basic-ii.mjs --out basic-ii-text
node scripts/probe-electron-basic-ii.mjs --elkjs /path/to/elkjs --tape --out basic-ii-checked
ELKJS=/path/to/elkjs node --test test/electron-memory.test.mjs test/electron-gomoku.test.mjs
```

The text export reproduces the 18 numbered ASCII files. The optional
[emulator setup](../../docs/ELECTRON-MEMORY.md#reproduction) runs the
activities and writes the ROM-tokenized programs as `.bbc` files. A raw
program contains PAGE up to, but excluding, TOP, including the CR FF end
marker. Loading one needs a host accepting these bytes or a suitable
filing system. The `--tape` option additionally exports one uncompressed
UEF image per program. The probe loads each image on a fresh emulator,
compares the loaded bytes and repeats the activity and sound checks before
writing the files. Omit `--tape` to skip this second pass. Use `--activity piano`
to build or check a single pair.

The [adapter](../../scripts/lib/electron-basic-ii.mjs) targets these nine
slim programs. Edit the upstream BASIC and regenerate both languages
together. See the [measurements](../../docs/ELECTRON-MEMORY.md#nine-standalone-ports)
for timing, free space and the limits of the tests.
