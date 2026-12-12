# Geometry experiments in PATTERNS and PLANETS

The cassette observations are recorded in the [workflow comparison](../../examples/electron-starter/WORKFLOWS.md).
These experiments use independent designs and formulas. They run in either
language. Press H in either activity for the current experiment.

## PATTERNS

1. Type **34** to get fans. Press **F** twice, then **D**. The Rose preset
   turns once while its radius oscillates five times. Count the petals.
2. Press **S** and then **Up**. The radius now oscillates six times. Count
   the petals again. **B** alternates between the two designs. With five
   oscillations the second half of the curve retraces the first half.
   Six oscillations produce twelve distinct petals.
3. Press **F**, **D** and **G**. Look for the two arms joined by a small
   circle. **Space** restarts with a single segment. Advance several more,
   then use **U** to back up. G hides the construction lines.
4. **F**, **D** opens the Chord wheel. Each sample joins point n to point
   (2n + 1) modulo 160. Right changes the multiplier to 3. **J** varies
   the design. D returns to the same preset each time.

S holds one bookmark for the current run. The 160 steps are line segments,
so high frequencies produce angular approximations. Repeating a digit pair
selects another variation. Return replays the current design.

## PLANETS

1. Select **2** and raise the tilt from 15 degrees. At 25 degrees the
   projected separation is still below 148. At 30 degrees the moon peeks
   out. Select **1**. The same disc overlap now puts the moon in front.
   **J** advances to the next change of overlap. The meter measures the
   fraction shared by the two discs regardless of which one is nearer.
2. Press **V**, **4** and **E** five times. The selected orbit has
   eccentricity 0.5. Press **A** then **F**. At 220 model units the body
   moves at about 100 units per second. At 660 units it moves at about 33.
   The ratio before rounding is exactly three. Each lap takes 48 seconds.
3. Tilt the system edge-on. Look at the gauges. Change the playback speed
   or hide the time dots with G. The orbital speed at each turning point
   remains the same.

The model neglects forces between the planets. Their drawn sizes and
colours are illustrative. Moon contacts use ideal disc geometry sampled
at hundredths of a simulated second. Thin crescents may be smaller than
a display pixel.

## Reproduce the checks

After building the native and SDL runtimes, run from the repository root.

```sh
node --test tests/electron-starter-explore.test.mjs
node --import ./tests/helpers/sdl-macos-headless.mjs --test tests/electron-starter-explore-sdl.test.mjs
```

The native tests run the BASIC procedures. They cover all eight families,
the bookmark and construction index, disc areas, first-contact timing,
projection, period ratios, orbital energy and both turning points.
The SDL tests exercise real key sequences in English and German. They also
compare framebuffers after swapping two drawings, toggling full view and
reversing a guided step.

A separate local compile, link and worker check used the method in
[compiled.mjs](../electron-starter-depth-20261210/compiled.mjs) with the
following inputs in both languages. The space in the first sequence is a
keystroke. It checked markers in the compiled output stream. The framebuffer
comparisons above use BBCSDL.

| Program | Keys | Display marker |
| --- | --- | --- |
| PATTERNS | `34fdgu gshhjuvbvbfhdQ` | Rose |
| PLANETS | `1jjjjhvh4eeeeeafQ` | Distance 660 or Abstand 660 |
