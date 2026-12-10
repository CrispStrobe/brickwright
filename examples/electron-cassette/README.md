# Electron Starter on cassette · Electron Starter auf Kassette

Use a 32 KiB Acorn Electron emulator with BASIC II, tape filing and UEF
support. Disable automatic reset or auto-run when changing tapes. The
virtual cassettes contain newly written BASIC programs.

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
4. Follow the remaining cards in order. BYE shows how many earlier
   activities you visited. **Q** at the menu ends the session. To start
   again, rewind the tape and repeat step 1.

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
   zum Menü zurückkehren. **Q** im Menü beendet die Sitzung.

## Pick one activity · Ein Programm wählen

Load **intro.uef** or **de-intro.uef** with the same three commands.
Use the up and down arrows or **+** and **−**. You can also enter a listed
number. The numbers match Brickwright's INTRO, so there are gaps.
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
oder **+** und **−** blättern oder die Nummer eingeben. **L** wechselt die
Sprache. **H** öffnet die Hilfe. **3** und Enter zeigen die Klavierkarte.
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

[Activity controls · Bedienung](../electron-basic-ii/README.md) ·
[English startup](intro.bas) · [Deutscher Start](de-intro.bas)

## Rebuild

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

Use `--language en` or `--language de` to build one tour. The ROM-backed
test separately swaps individual tapes mid-session. The standalone
one-file cassettes built by `probe-electron-basic-ii.mjs` end at the
BASIC prompt. Use the files in `visit/` for an INTRO session.
