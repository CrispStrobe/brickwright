# Mars Courier flight notes

## Try a complete route

Press **T** to follow a practice flight. The top row of instructions changes
as the pilot accelerates, coasts, turns to slow down and lands. After a short
stop the pilot launches with **N** and heads for the other pad. Press **P** to
pause and inspect the instruments. Press **T** again to take over at the current
speed, tilt and fuel level. Practice scores stay out of the session record,
including after takeover. **R** starts a scored delivery run.

The demonstration applies the same control actions and physics steps as manual
flight. It flies to 01, then 02, then 01, scoring 3,192, 6,030 and 6,783
cumulatively. The three touchdowns show the three speed grades. In the
[native tests](../../tests/electron-starter-lander.test.mjs) and the
[full BBCSDL tests](../../tests/electron-starter-lander-sdl.test.mjs) the
practice pilot clears the ridge without resetting position, fuel or velocities
between physics steps.

## Map four sites

**S** starts a survey. Each further press starts the next of three courses.
Horizontal travel wraps at the edges. Coast until the white arrow points at
the centre of a yellow site, then press **V** once. The arrow estimates where
a sustained 63-degree counter-burn would stop the horizontal motion. The
burn spends fuel and levels off as the drift approaches zero. **V** again
cancels it. The prediction assumes adequate fuel and a clear path. Keep
watching the **DOWN** speed because **V** alone cannot land the craft.

For an example, start the first map and wait about three seconds until the
arrow reaches 03. Press **V**. Once level and over the site, press **B** at
roughly 145–150 units of altitude. Press **B** again when DOWN drops to about
5. The exact scripted entries use 20 ms steps counted from 1.

| Course | Entry drift | V at step | B at step | Site reached |
| --- | ---: | ---: | ---: | ---: |
| 1 | +150 | 151 | 425 | 03 |
| 2 | −150 | 151 | 425 | 02 |
| 3 | +170 | 151 | 423 | 04 |

After each credited stop the minimum range cycles through 230, 350 and 500.
Distances use the shorter arc between site centres. Any yellow site counts,
even if the instruments suggest another one. White sites allow a safe
touchdown and another launch, with no credit or fuel. Each stop that counts
adds 30 fuel, up to 100. The softest grade earns an extra 10 in survey mode
at no more than 20 down, 10 sideways and 5 degrees of tilt. Each new site
adds 500 points and gets a star. After reaching 4/4, the next credited
touchdown starts a fresh set.

## Archived cassette experiment

The [five input sequences](lander-cases.json) drive the externally supplied
English cassette at tape position 690. Use the [same pinned files and
setup](../electron-starter-workflows-20261210/README.md#repeat-the-historical-observations-separately)
as the earlier qualification. Run from the repository root.

```sh
dir=validation/electron-starter-depth-20261210
node validation/electron-starter-workflows-20261210/observe.cjs \
  /path/to/elkjs /path/to/Intro_E.uef /tmp/lander "$dir/lander-cases.json"
cmp "$dir/lander-frames.json" /tmp/lander/frames.json
```

The inputs use key codes 90, 88 and 32 for Z, X and Space. An explicit
`release` of zero releases a key immediately after its hold, without inserting
four idle callbacks before the next step. Durations are emulator callbacks.
Two fresh runs matched all [13 display hashes](lander-frames.json), including
the shared first landing. Only keyboard, tape transport and display output
were used. The historical software and display captures stay outside this
repository.

In `lander-circuit`, two distinct left turns set up a long braking burn.
One right turn and a second burn bring the craft down on the right-hand
flat. Holding Space launches it again. After the first takeoff the route
alternates between that site and another flat farther left, without reloading.

| Circuit display | Observation | Score | Fuel shown |
| --- | --- | ---: | ---: |
| 1 | First landing, bumpy | 10 | 112 |
| 2 | Airborne after Space, moving left | — | — |
| 3 | Second landing, safe | 20 | 129 |
| 4 | Return to the first site, bumpy | 30 | 146 |
| 5 | Fourth landing, bumpy | 40 | 163 |
| 6 | Fifth landing, bumpy | 50 | 180 |
| 7 | Impact reported at 35 m/s | 50 | — |

The program drew a horizontal distance marker of varying length after
successful arrivals. The same pair of sites earned credit repeatedly in this
run. The observed net fuel changes include the fuel spent on the flight.

| Other trial | What changes | Visible result |
| --- | --- | --- |
| `lander-hop` | After the same first landing, hold Space for 30 callbacks and let the craft return vertically. | The landing was too close. Score stayed 10 and fuel fell to 109. |
| `lander-feather` | Add a 15-callback burn after a 30-callback coast on the first approach. | A safe landing with score 10 and fuel 110. |
| `lander-short-brake` | Omit the last 25-callback burn on the second approach. | Impact at 48 m/s with the previous 10 points retained. |
| `lander-late` | Begin the final turn later and shorten the last two burns on that approach. | Bumpy landing with score 20 and fuel 131. |

The different landing grades each earned 10 points on these qualifying
visits. A displayed speed below 50 alone did not ensure success. These
trials do not isolate the complete landing test, a universal reward formula,
a fuel cap or the rule that selects the next distance. Mars Courier uses
independent geometry, speeds, grading, rewards and controls.
