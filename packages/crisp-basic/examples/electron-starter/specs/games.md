# New game prototypes: behaviour specifications

SPDX-License-Identifier: BSD-3-Clause

These specifications were written for new work before implementation. They use
only the supplied activity descriptions and public BBC BASIC language facilities.
No historical cassette source, binary, screen, geometry, sound, or AI is used.
All coordinates, mechanics, constants, text, graphics, and sounds below are new.

This describes the initial prototype design. The subsequent
[original-screen comparison](../VISUAL-REVIEW.md) identifies historical
differences; these specifications are not a fidelity claim.

Each program runs independently in full BBCSDL, uses MODE 1 (1280 by 1024 logical
coordinates; 40 by 32 text cells), and yields through `INKEY$(1)` while waiting.
Empty input is ignored before character conversion. Q exits and R begins a new
game. State procedures can run without opening a graphics mode, so native tests
exercise the same BASIC procedures used by the playable program.

## DODGEMS — Circuit Courier

A cyan courier car drives automatically along a four-by-four street lattice.
The lattice has 19 by 13 cells, with vertical roads every six cells and horizontal
roads every four. The player starts at the lower-left and a magenta rival starts
at the upper-right. Small white parcels mark unvisited road cells. Collecting a
parcel scores 10; clearing the street adds 100 and starts the next district.

WASD or cursor keys queue a direction. The queued turn happens at the first road
cell where it is legal, and otherwise the previous direction continues. Cars
stay on the street and within the grid. A shared cell or an exchanged edge is a
collision. The rival chooses a non-reversing valid direction that reduces its
Manhattan distance to the courier; ties rotate deterministically. It moves every
second player step in early districts and more often later. The step period and
rival frequency have explicit caps. Collision pauses on a restart prompt.

Tests cover legal and rejected turns, parcel consumption, stationary/shared-cell
and exchanged-edge collisions, bounded progression, and safe out-of-range road
queries.

## MARSLANDER — Quiet Descent

The lander starts above a newly drawn rocky basin, with two flat landing pads.
Pad intervals are x=220..410 at height 170 and x=805..1020 at height 225. Terrain
between pads is a piecewise-linear outline with new vertex heights. Left/right
(or A/D) rotate the craft, up/space (or W) applies a brief repeatable thrust
command. The tilt is bounded to 65 degrees in either direction.

Physics advances at a fixed 0.02-second step. Acceleration changes velocity and
velocity changes position; finite fuel is consumed only while thrust acts. The
main loop advances from TIME in bounded catch-up batches, so keyboard polling
speed does not alter gravity. Held commands use key-repeat and a short command
lifetime. Contact is found along the swept path of both landing feet, so a fast
crossing cannot tunnel through a ridge. Out-of-bounds flight crashes.

A successful touchdown requires both feet on the same flat pad, tilt no more
than 10 degrees, horizontal speed no more than 22 units/second and downward speed
no more than 32 units/second. Success awards points for retained fuel and landing
number. N prepares the next descent; R resets the score and landing count. A
crash leaves the scene visible until restart. Fuel, current speed, and safe speed
limits are shown. Tests cover gravity, fuel exhaustion, tilt bounds, terrain
interpolation, touchdown versus impact, and swept terrain crossing.

## BUGZAP — Beacon Guard

A horizontal launcher protects an energy field from a single moving polygonal
bug. A/D or left/right moves the launcher. Space or W fires one upward bolt; a
second bolt is allowed after the first hits or leaves the field. The bug sweeps
left and right, drops at each edge, and grows faster as completed rounds rise.
Speeds have finite upper bounds. The launcher and bolt cannot escape their
horizontal bounds. Bolt collision uses the swept vertical interval, rather than
requiring an exact frame overlap. Each hit scores 25 times the round and starts
a fresh, higher bug. Reaching the defended height ends the game. R restarts.

The simulation advances at fixed 0.02-second steps, with bounded catch-up work
and short repeatable movement commands. Tests cover movement bounds, one-shot
fire gating, swept hits, missed shots, defeat, score progression, and speed caps.

## GOMOKU — Fivefold

An 11 by 11 intersection board uses cyan player stones and magenta computer
stones. A visible cursor begins at the centre. WASD or cursor keys moves it;
space or Enter places a stone. Occupied cells leave the turn unchanged. The
player moves first. A contiguous run of five or more stones wins, horizontally,
vertically, or in either diagonal; edges never wrap. A full board with no winner
is a draw. R clears the board and Q exits.

The deterministic computer first chooses an immediate winning move, then blocks
an immediate player win. Otherwise it scores empty cells within two intersections
of existing stones, rewarding its own and the opponent's contiguous patterns,
open ends, and central positions. Equal scores keep row-major order. Search is
bounded by the 121-cell board and four axes; no random search or recursive tree
is used. A small isolated position therefore stays responsive. Tests cover legal
placement, occupied rejection, all four winning axes, non-wrapping edges,
immediate-win priority, forced defence, deterministic legal fallback, and draw.
