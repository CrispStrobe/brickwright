# MARSLANDER · A sideways approach

Choose **MARSLANDER · Expanded** or **Erweitert · DE**, then **Play live**.
Press **F** for the descent comparison and **T** for terrain. The ship is
8 m up, falling at 48 m/s and moving right at 23 m/s. Its five available
burns can slow the fall, cancel some drift or do both.

| Key | Action |
| --- | --- |
| A / D | Rotate left or right by 30°, stopping at ±60°. Turning alone advances no time. |
| 0 | Point straight up. |
| B / N | Burn or coast for 20 ms. The sixth burn request coasts. |
| 1 | Restart and coast. |
| 2 | Restart, tilt left by 60°, burn five times, straighten and coast. |
| 3 | Try the same manoeuvre tilted right. |
| R / T / Q | Restart this approach, return to the previous descent or quit. |

Try **A A B B B B B 0 N N N N** after a reset. The two columns run the
same manoeuvre as **2**. Each side calculates its own tilt, two velocity
components, position, fuel, terrain height and touchdown. The first contact
in either column stops the comparison. A disagreement stays marked until
the next reset. **T** restores the original descent, including its fuel.

## Change the direction of thrust

1. Choose **Trace terrain**, or set a breakpoint at `CALL terrain%` and
   enter **F T A A B**. BASIC has changed sideways speed from 575 to
   544. The 6502 has yet to apply the burn.
2. Step into `STA &8B`. Change `ADC #&00` to `ADC #&08` and apply the edit.
   This adds a rightward impulse of 0.32 m/s per burn.
3. Watch `&80` for the low byte of the new speed. The edited store gives
   `&28` with `&02` in the high byte. After the readback, `chipVx%` is
   552 (22.08 m/s), while `slopeVx%` is 544 (21.76 m/s).
4. Clear the stops and try **2**. At touchdown BASIC reaches x = 3.272 m
   inside the pad. The edited 6502 reaches x = 3.496 m on the slope.
   The position error is 0.224 m because the first added impulse acts
   for nine ticks, the next for eight, and so on down to five.

## What the comparison measures

One velocity unit is 1/25 m/s. Each tick moves the ship by that many
1/1250 m position units, using the updated velocities. Gravity adds 12
to downward speed. The engine supplies 36 units of impulse, split into
integer components. BASIC rounds sine and cosine at each burn. The 6502
uses two five-entry tables and sign-extends the horizontal component.

| RAM | Field |
| --- | --- |
| `&80–81`, `&82–83` | Sideways and downward speed, positive right and down |
| `&84–85`, `&86–87` | X and Y above pad level, positive right and up |
| `&88`, `&89` | Burns left and tilt index from 0 (−60°) to 4 (+60°) |
| `&8A`, `&8B` | Contact code and last burn request |
| `&8C–8D` | Terrain height at the new X |

All word fields are signed and little-endian. The ship touches as a point
on a 6.8 m pad with a 1:1 slope beyond either edge. A safe arrival requires
an upright ship, sideways speed at most 22 m/s in either direction and
downward speed from zero to strictly below 50 m/s. Contact codes are
0 in flight, 1 safely landed, 2 unsafe on pad and 3 on a slope.
The ordinary game retains its larger terrain, ship geometry and floating-point
physics.

| Run | Ticks | Side | Down | Result | BASIC events | 6502 instructions | Modelled cycles |
| --- | ---: | ---: | ---: | --- | ---: | ---: | ---: |
| 1 | 8 | 23 m/s | 51.84 m/s | Slope | 83 | 377 | 1047 |
| 2 | 9 | 16.8 m/s | 48.72 m/s | Landed | 114 | 561 | 1536 |
| 3 | 8 | 29.2 m/s | 48.24 m/s | Slope | 102 | 491 | 1360 |

[Source tests](../../tests/assembler-terrain.test.mjs) count only the
physics inside `PROCslopeBasic` and `CALL terrain%`. Turning, drawing,
input and data transfer are excluded. These counts cannot establish
a hardware speedup.
