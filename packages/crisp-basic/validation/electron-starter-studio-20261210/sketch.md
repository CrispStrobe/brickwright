# SKETCH · rows, regions and reflections

## What the tape showed

In the English cassette trial `sketch-fill`, the operator drew a blue
boundary, moved without ink, selected green and pressed F, then held Right.
Compare checkpoints 5 and 6 in [the input log](workshop-cases.json) and
[the frame hashes](workshop-frames.json). In the 640 × 512 RGBA samples,
a crop covering x = 290–354 and y = 220–279 contained no pure green at
checkpoint 5. At checkpoint 6 it contained twelve green samples, all on
y = 246, at x = 304–311 and 316–319. The cursor obscured part of the row.

That observation supports keeping a horizontal fill on F. It does not
settle the exact start or end rule, or how other directions behave. The
new G bucket, variable brush widths, reflected gestures and drawing lesson
are independent additions.

## Try it in English or German

Start SKETCH from the selector. Use a fresh canvas at the default position.

1. Press **R** three times. The readout should show both axes.
2. Press **+ + 6 T K K K**. Moving diagonally grows four triangular
   outlines from the centre. **Space** alternates between a solid tile and
   its outline. Leave the outline visible and press **Enter**.
3. Type **8 N N 5 G**. The bucket previews four magenta panes. Try moving
   outside the outlines, then back inside. **X** returns to the starting
   point without changing the picture. Press **G** and **Enter** to paint.
4. Press **U** once to remove all four fills, leaving the outlines. Turn
   symmetry off with **R** and choose another ink. **Y** restores all four
   original magenta panes. To fill just one, undo again and use **G Enter**.
5. Try a line across the design with **L**. Move to size it, press **E**
   to change its width and press **Enter** to draw. Enter outside a preview
   places a dot. The wider brushes also work with the eraser.

## What the checks establish

Run these from the repository root after building the native and SDL runtimes.

```sh
node --test tests/electron-starter-studio.test.mjs
node --import ./tests/helpers/sdl-macos-headless.mjs --test tests/electron-starter-studio-sdl.test.mjs
```

* The state tests check preview, colour changes, grouped history, cancellation,
  512-slot capacity, clear recovery and the four PLOT 133 coordinates.
* The SDL tests read actual pixels from each pane, divider and exterior.
  They check a seed on ink, a full background fill bounded by the frame,
  rounded lines and dots, a solid triangle and a canvas comparison after
  cancelling, erasing, undoing and quitting during an unfinished preview.
* The browser starter journey in `tests/helpers/electron-starter-browser.mjs`
  checks the old row fill, draws the window and verifies the four panes,
  the divider and the exterior through undo and redo in both languages.
  The served Chromium player passed this interaction on Linux x64.
* Both language editions also ran as compiled wasm32-brickwright programs
  through a 24-key sequence. The test host acknowledged ESCAPE_REPORT and
  returned black for POINT. The output included PLOT 133. This checks the
  compiled VDU stream. The SDL and browser tests check the resulting drawing.

The bucket fills connected black pixels only. The SDL program checks the
seed with POINT because starting on a coloured boundary can otherwise
paint its neighbour. The restricted WASM interpreter reports error 255 on
pixel queries, so SKETCH then relies on the canvas to check the seed.
The canvas walks adjacent horizontal spans, with no recursive calls.
Confirming an empty gesture still consumes one history slot. Canvas edge
smoothing and BBCSDL line rasterization can differ by a pixel.
