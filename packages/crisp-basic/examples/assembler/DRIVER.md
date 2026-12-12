# DODGEMS · Trace a turn

Select **DODGEMS · Expanded** or **DODGEMS · Erweitert · DE**. Choose
**Play live** and press **C**. The comparison suspends the courier game
and opens two views of its first street district. White shows your car
and its trail. The yellow patrol moves along the street at y = 4, rests
every fourth step and reverses at the ends. This experiment uses the
normal-speed street rule. The faster forced turns, other districts,
rings and rival strategies stay in the game.

## Record a route

| Key | Action |
| --- | --- |
| W / A / S / D | Request north / west / south / east and advance once |
| N | Advance with the current request |
| P | Replay the recording from the starting junction |
| R | Clear the recording and return both cars to the start |
| 1 / 2 / 3 | Replace the recording with a preset and run it |
| C / Q | Return to the game / quit |

Try **W N D**. The third key requests an east turn one step before the
crossing. The white car keeps moving north while the request is blocked.
Press **N** twice. The car reaches the crossing and turns east. A blocked
heading and a blocked request leave the car in place. Both timelines stop
when either car hits its patrol or the recording reaches 24 inputs.

## Inspect the CPU

**Trace steering** feeds **C W** and pauses at `CALL driver%`. BASIC has
moved north from (6, 4) to (6, 5). Each cell is numbered x + 19 × y.
The 6502 still holds 82 at `&74`. Step into the routine, change
`EOR #&00` to `EOR #&02`, apply the edit and resume. Flipping bit 1
changes north (1) to south (3). The watched store writes **63** to
`&74`. Resume again to compare this with **101** in BASIC. Replay with
**P** to test the same steering under the edited rules.

The BASIC procedure checks neighbouring coordinates with the game's
direction vectors. The assembled routine indexes a 247-byte exit table
with the cell number. Each mask uses bits 0–3 for east, north, west and
south. Addition of 1, 19, 255 or 237 moves one step in eight-bit arithmetic.
The two procedures keep separate positions, patrols and clocks.

| Address | Meaning |
| --- | --- |
| `&74` | White car cell |
| `&75`, `&76` | Current and requested directions |
| `&77` | Patrol cell |
| `&78` | 0 clear, 1 same cell, 2 exchanged cells |
| `&79`, `&7A` | Step and recorded command (4 keeps the previous request) |
| `&7B`, `&7C` | Previous white car and patrol cells |
| `&7D` | Patrol direction, 255 west or 1 east |

## Reproduce the measurements

Run `node --test tests/assembler-driver.test.mjs`. The test checks all
112 street cells with four headings and four requests against an independent
road graph. It also exercises recording, replay, the edited instruction
and restoring a paused session.

| Key | Recording | Outcome | Steps | BASIC events | CPU instructions | Modelled cycles |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 1 | `DNN` | Both reach cell 85 | 3 | 74 | 119 | 345 |
| 2 | `WSDNN` | Exchange cells 84 and 85 | 5 | 121 | 201 | 578 |
| 3 | `WNDNNNNNNN` | Avoid the patrol, reach cell 164 | 10 | 234 | 394 | 1,156 |

Counts cover the BASIC driver including its road predicate, or the 6502
instructions inside the call. They exclude setup, input, display, reading
results and comparing the two states. They use different units and cannot
establish a hardware speedup.
