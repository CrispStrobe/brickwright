# Play Acorn Electron BASIC II in the Code tab

Open **Code → BAS → Examples → Examples library**. Choose **Acorn Electron**,
search for **PIANO**, expand its card and choose **EN** or **DE**. The
listing in the editor is the one the machine will run. To try an edit,
change `q%=150` to `q%=123` on line 31 of the single program.

1. Choose **Load OS + BASIC II…** and select both of your 16 KiB ROM files
   together. The order and filenames do not matter. The browser checks both
   SHA-256 digests before enabling **Run BASIC**.
2. Press **Run BASIC**. The machine boots from reset. The score should
   show the tempo from your listing. Click the screen or **Direct keys**.
   Play **A**, **S** and **P** to hear two notes and their replay.
3. Press **Q** to exit the activity. Some text prompts also need **Enter**.
   **Fast** accelerates redraws and also changes the pace of timed games.
   Use **Esc** or **Shift+Tab** to give the keyboard back to the browser.
   **Stop** cancels execution, any pending visit download and scheduled sound.
4. Choose **Forget ROMs** when finished. A reload also clears the ROMs.
   Brickwright keeps them in this editor's memory. Project saves and UEF
   exports contain no firmware. **Export UEF** works without loading any ROMs.

The supported pair is identified by the following checksums. Use images
you have permission to use. No ROM download is part of this workflow.

| Image | SHA-256 |
| --- | --- |
| Electron OS | `b63f851d79498f598999d923b7c9f62e2525c34f0b9cd2d4b328b89d622dcda4` |
| BASIC II | `45bd55dc0f6f0f8f1fe9e2481de7def206565eec8f600ba3068b849ca4132079` |

## Choose an edition

| Row | In the editor |
| --- | --- |
| Single program | Start one activity. Q exits to the BASIC prompt. For INTRO, choose a number and press Enter twice to launch a visit. |
| Visit + return | Start the edited activity directly. Q returns to INTRO and adds the visit. |
| Guided tour | Press G in INTRO. Press Enter on each card, then Q in each activity. BYE shows the previous 17 visits. The last INTRO shows 18/18. |
| Project tape | Optionally mount a data file before Run. Use the activity's own save and load commands. |

The in-app drive automatically supplies the visit named on each card.
Press Enter at the tape prompt. The same BASIC listings remain usable
on a separate emulator, where you must [change tapes](../examples/electron-cassette/)
yourself. **L** in INTRO switches language. Edits to INTRO survive returns.
Only the selected listing comes from the editor. The other files come from
the verified gallery package.

## Take a saved project with you

Select a **Project tape** edition of PIANO, SKETCH, SOLVER, PATTERNS,
TURTLE, KEYBOARD or DODGEMS. To start with existing work, choose
**Mount data…** and select that activity's data UEF before running.
Select **!** inside the activity, then **L**, then Space after **Done**.
In TURTLE press Enter after **!**. The [project controls](ELECTRON-PROJECTS.md)
describe where to find this command in each activity.

Use **!**, **S** to record. After BASIC closes the file, click the new
download button, for example **score.uef ↓**. This button saves your work.
**Export UEF** saves the BASIC program. Download your data before switching
examples or reloading the editor. A new save replaces the tape in memory.
The machine does not automatically read or write a learner slot.
Use [Transfer work](ELECTRON-TRANSFER.md) to move the file into another profile.

## Implementation and limits

- The [machine](../overlay/scratch-gui/src/lib/bw-basic/electron-machine.js)
  uses the pinned MIT bw-board NMOS 6502, 32 KiB of RAM, banked BASIC,
  OS ROM, ULA interrupt latches, palette and screen memory. The ROM handles
  drawing and text. The browser presents modes 0 through 6 from screen RAM.
- The [session](../overlay/scratch-gui/src/lib/bw-basic/electron-session.js)
  issues MODE 6, LOAD and RUN via the MOS line editor entry point. It puts
  the same tokenized program used by the UEF exporter at PAGE (&0E00).
  BASIC II itself runs each program and executes CHAIN. A virtual drive
  handles MOS file calls. It only serves packaged menu and visit names and
  a single matching sequential project file. No host path comes from BASIC.
- Direct keys cover GET, positive INKEY and line input, with Backspace
  and Delete for corrections. Line input appears below the screen.
  The raw hardware key matrix, negative INKEY scans, interactive command
  prompt, expansion hardware and analogue tape timing are outside this runner.
  Edited listings must use increasing numbered ASCII lines and full
  uppercase keywords. Use Stop for stuck programs.
- The display and clock interrupts use a nominal 2 MHz clock. Timing is
  approximate. There is no RAM contention or mid-scanline palette history.
  Blocking GET and line editing pause the CPU. The host plays OSWORD 7
  SOUND requests through the shared Web Audio scheduler. Timing scores
  and pitches heard on a physical Electron still need separate checks.

## Repeat the checks

On a local checkout with the pinned dependencies installed, place
`os.rom` and `basic.rom` in a private directory outside the site and repository.
Serve the built editor on loopback for the last command.

```sh
export ELECTRON_ROMS=/path/to/private/images
node --test test/electron-roms.test.mjs test/crispbasic-electron-machine.test.mjs \
  test/crispbasic-electron-session.test.mjs
node scripts/verify-electron-roms.mjs http://127.0.0.1:8879/
```

The Node checks with the local ROM pair cover reset and interrupts, all
seven normalized mode rasters, 36 original and six accelerated standalone
actions, four 37-file tours, edited source, visits, absent media and seven
English → German → English project transfers.
The browser check uses the file picker, screen, keyboard, Web Audio, data
download and upload, Stop and Forget. Hosted checks run the synthetic
fixtures without firmware. The [external experiment](ELECTRON-MEMORY.md)
remains independently reproducible.

## Accelerated visitors

Choose the **6502** row on BIORHYTHMS, MARSLANDER or DODGEMS to open
an editable listing. A single program exits to BASIC. A visit returns to
INTRO with one activity marked. On DODGEMS, the 6502 project edition
also accepts the usual BEST data tape. The ordinary rows stay available.

For a complete run, choose the **6502** tour on INTRO. Press **G** and
follow the cards. The drive selects the three accelerated visitors and
15 regular ones in their original positions. Changing the language with
**L** keeps the same choice of visitors. **Export UEF** produces
`tour6502.uef` or `de-tour6502.uef` with your edited menu at the start
and after every visit. On an external emulator choose the tape for the
desired language before starting the tour.

### What the tests establish

The earlier [trial](ELECTRON-MOTION-6502.md#longer-sessions-and-tours)
ran both tours in ElkJS. In the integrated runner, the six trial visitors
were pasted into the editor and returned to INTRO. The German DODGEMS
trial cleared eight boards, opened the traffic lab and saved 1,120 points.
The English trial and regular German project preserved the same UEF.

The packaged editions now have two levels of checks.

- Without firmware, the gallery tests compare the complete exported
  tapes with the trial pack. Original 6502 test code issues MOS calls to
  the same virtual drive for all 148 program loads across four tours.
  It also reads and rewrites all seven project formats across English
  and German. The 23 byte-for-byte exchanges include all four DODGEMS
  project choices with a 1,120-point BEST record. These fixtures exercise
  the processor and file service. They do not interpret the BASIC listings.
- With `ELECTRON_ROMS` set, the session tests run the actual packaged
  listings. They check four complete tours, an edited menu with a language
  switch, six accelerated visits, the full campaign and mixed-edition
  project exchange. Repeat these checks before changing the defaults.

```sh
node scripts/package-electron-basic-ii.mjs --check
node --test test/electron-basic-ii-gallery.test.mjs test/crispbasic-electron-session.test.mjs
```

To check the exported tapes independently, set `ELKJS` to the
[pinned checkout](ELECTRON-MEMORY.md#reproduction) for the gallery test.
