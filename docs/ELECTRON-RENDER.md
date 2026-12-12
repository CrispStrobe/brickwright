# ISLAND and PLANETS on BBC BASIC (Z80)

The [listing generator](../scripts/lib/electron-z80-render.mjs) moves repeated
work out of the innermost BASIC loops. You can still edit the generated
listings in Code. The interpreter computes the geometry and emits every
graphics command, including the hidden-surface decisions.

## Measurements

Run `node --test test/electron-z80-render.test.mjs` from the repository root.
The [tests](../test/electron-z80-render.test.mjs) run the bundled
`BBCBASIC.COM` with a controlled clock. They compare complete English output
streams against SHA-256 digests from commit `70df586e` and enforce instruction
budgets. Both complete streams matched byte for byte in a side-by-side run.

| Interaction | Before, instructions | After, instructions | Reduction |
| --- | ---: | ---: | ---: |
| ISLAND load and first frame | 35,388,201 | 33,634,649 | 4.96% |
| Daytime sea after 50 ms | 18,639,652 | 7,163,471 | 61.57% |
| Wave comparison at night with wind | 25,369,259 | 13,220,515 | 47.89% |
| Full ISLAND run, 113,030 output bytes | 261,991,220 | 140,556,691 | 46.35% |
| PLANETS load and first frame | 73,156,227 | 29,650,691 | 59.47% |
| Moon view after 50 ms | 60,718,405 | 17,521,455 | 71.14% |
| First switch to orbit view | 20,956,848 | 13,782,070 | 34.24% |
| Jump to farthest approach with cached paths | 22,805,956 | 4,612,368 | 79.78% |
| Full PLANETS run, 69,221 output bytes | 636,952,974 | 206,054,553 | 67.65% |

The totals include loading the numbered listing through the CP/M console,
every redraw, waits and quit. Each input arrives at a fresh interpreter
wait. The test clock advances only at the specified times. These are
emulated instruction counts. Browser latency also depends on the host CPU,
frame scheduling and rendering the unchanged VDU traffic.

Use `BW_ELECTRON_RENDER_EXTENDED=1 node --test test/electron-z80-render.test.mjs`
to add two longer German comparisons. ISLAND wraps its clock and changes
wavelength. PLANETS visits every available moon tilt and orbital slant and
changes the eccentricity with guide dots hidden.

| German comparison | Output bytes, unchanged | Before, instructions | After, instructions | Reduction |
| --- | ---: | ---: | ---: | ---: |
| ISLAND, 23 steps | 222,825 | 495,853,974 | 255,898,250 | 48.39% |
| PLANETS, 53 steps | 223,442 | 1,843,303,590 | 605,914,160 | 67.13% |

## What gets reused

**ISLAND** computes the beach and grass at the same 322 positions as
before. Both layers use a common coastline, sampled at 171 points. The
program saves the integer rectangle coordinates and seven palm leaf
offsets on startup. Wind still moves the palms. Each sea frame computes
the wave phase once, one slope per row and one gust per column. The wave
experiment and sailing logic are unchanged.

**PLANETS** evaluates the 33 spinning longitudes once per sphere. All eight
meridians use that same angular grid and share 25 latitude projections.
The visibility test still runs at each of the 365 candidate points per
sphere. The two halves of each orbital path are cached separately. An
eccentricity change rebuilds only that orbit and a new slant rebuilds all
four. Changing the selected body, its eccentricity or the slant invalidates
the guide dots. The Kepler solver still determines each body's position
and the eight equally spaced times marked by the dots.

The extra array elements use 2,741 bytes for ISLAND and 3,227 bytes for
PLANETS with four-byte integers and five-byte reals. These figures exclude
array headers, scalars, program text and stack. The measurements apply to
the CP/M profile and do not establish a fit on a physical Electron.
