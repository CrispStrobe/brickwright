# BIORHYTHMS fixed-point plotter

Choose **BIORHYTHMS · Expanded** or **BIORHYTHMS · Erweitert · DE**.
Press Return at the first prompt for the leap-day example. Press **F**
on the calendar. The screen shows vertical coordinates in pixels, measured
from the bottom. BASIC draws the cyan line through the sample positions.
The 6502 plots yellow dots over it. How many dots land one pixel off the
line? This is an exercise in periodic motion and numerical accuracy.

| Key | Experiment |
| --- | --- |
| N | Plot the next point, six hours after the previous one. The first point is at the chosen origin. |
| P | Complete a full period. Press again to repeat it. |
| 1, 2, 3 | Clear and select a 23, 28 or 33 day wave. The initial wave follows the calendar selection, defaulting to 23 days. |
| D | Switch between day zero and the day under the calendar cursor. |
| R | Clear the plot and counters, keeping the wave and origin. |
| F, Q | F returns to the calendar with its original selection. Q quits. |

## Move the yellow dots

1. Break at `CALL wavePlot%` and press **N** on a fresh plot starting
   at day zero. The first BASIC Y coordinate is 128. The CPU output
   at `&74` is still zero.
2. Step into `LDX &76`. Change `ADC #128` to `ADC #136` and apply the
   edit. Save a checkpoint here to repeat the experiment.
3. Watch `&74` and resume. The guest writes 136 (`&88`) before drawing.
   The first dot of the 23-day wave is at X = 68. After the edit the 6502
   sets its bits in `&538F` while the BASIC point remains at Y = 128.
4. Clear the watch and breakpoints. Resume to see an eight-pixel error.
   Press **P** to see the whole shifted curve.

## Two ways to plot a period

BASIC computes the reference phase from the point number, then rounds
`128 + 48 × sin(angle)` to the nearest pixel. The machine-code path
adds a constant rounded increment to a 16-bit fraction of a turn.
Overflow wraps into the next turn. Rounding to 256 angle bins lets one
65-byte quarter-wave table cover all quadrants by reflection and sign
change. The 6502 writes one dot directly to MODE 1 screen RAM. Each
eight-scanline band uses 640 bytes. Within a band, four neighbouring
pixels share a byte and successive scanlines are adjacent in memory.

| Guest address | Meaning |
| --- | --- |
| &74 | Y coordinate, in pixels |
| &75–76, &77–78 | Phase and step, low byte first, 65536 units per turn |
| &79 | Rounded phase index |
| &7A | Half the horizontal pixel coordinate, incremented after each dot |
| &7B–7C, &7D | Screen pointer before indexing and pixel mask |

## Day-zero measurements

| Days | Points including the closing point | Different | Maximum error | Instructions | Instructions per point | Modelled cycles |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 23 | 93 | 14 | 1 px | 5,803 | 62.40 | 15,133 |
| 28 | 113 | 12 | 1 px | 7,053 | 62.42 | 18,384 |
| 33 | 133 | 25 | 1 px | 8,303 | 62.43 | 21,634 |

Run `node --test tests/assembler-wave.test.mjs` to reproduce these counts.
The measurements include the 6502 pixel write and the phase update within
each `CALL wavePlot%`. They exclude the calendar's original period routine,
setup, BASIC drawing, text and input. Starting at a different day changes
the phase and can change the counts. A hardware speed comparison would
require separate timing on the target machine.
