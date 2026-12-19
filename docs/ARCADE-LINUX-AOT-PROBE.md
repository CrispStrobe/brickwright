# Linux Arcade AOT probe

The [NA-02 roadmap](NATIVE-APP-COMPILATION-ROADMAP.md#na-02--select-arcade-lowering-and-sdl-reuse-with-a-vertical-probe)
calls for one graphical Linux executable with compiled user logic. The
[probe source](../scripts/probes/arcade-linux-aot/game.ts) uses one indexed
sprite, three controller callbacks, pixel movement and a tone.

| Verified output | Result |
| --- | --- |
| Linux x86-64 ELF | 18,320 bytes, generated C linked with SDL 2.30.0 using Ubuntu GCC 13.3.0 |
| Pinned MakeCode Arcade simulator | PXT 13.2.1 and Arcade 4.2.1 ran the same TypeScript with the same button order |
| SAMD51 firmware | PXT emitted a 517,120-byte UF2 in family `0x55114460`; the probe checks its numbered blocks |
| Graphics and input | All four SDL RGB frames matched PXT byte for byte at 160 × 120. Positions were (30, 60), (38, 60), (38, 52) and (30, 52). |
| Audio | A queued 3,840 non-silent PCM samples at 48 kHz through SDL. The probe checks the 440 Hz tone duration, amplitude, crossings and queue length. |

SDL input went through its event queue. The original PXT simulator ran in
headless Chromium. The test samples the two engines after each input has
settled. It records exact pixel hashes and the generated program hash.
The firmware artifact has compile and format evidence. Physical SAMD51
execution and playback through speakers remain open.

## Reproduce

From an integrated Brickwright checkout with the pinned MakeCode assets,
Node, a shared Chromium, a Linux C compiler, binutils and SDL2 development
headers:

```sh
npm run integrate
npm run sync:makecode
node --test test/arcade-linux-aot-probe.test.mjs
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot
```

The output path must be new. Use `BW_PXT_CLOCK_BROWSER_EXECUTABLE` for the
shared Chromium and `BW_ARCADE_PROBE_SDL_PREFIX` for an extracted Ubuntu SDL2
development package that matches the installed SDL2 library. Otherwise the
probe obtains SDL flags from `pkg-config`. The output contains `game.c`,
`arcade-probe`, `samd51.uf2`, four raw RGB frames and `receipt.json`. To try
the ELF on Linux, open `arcade-probe` and use Left, Right and Space. Escape
closes it. The normal SDL window also rendered and accepted X11 keyboard
input under Xvfb.

The Linux host maps the arrow keys to direction buttons, Space to A and X
to B. Authored code can use one synchronous `Pressed` and one synchronous
`Released` callback per button, and query `isPressed()` while a button is held.
The probe accepts a named button for a tap and `+BUTTON` or `-BUTTON` for an
individual edge.

To compile an edited listing in the admitted subset, run:

```sh
node scripts/probes/arcade-linux-aot/build.mjs game.ts /tmp/my-arcade-aot
```

This command writes the C and Linux ELF from the supplied listing. Its build dependencies are Node, a C compiler and SDL2. Changing the movement from 8 to 13 pixels and
the tone from 440 Hz for 80 ms to 660 Hz for 45 ms changed the result in
the rebuilt ELF, using the same SDL host.

For MakeCode Python, pass a standalone listing or a project manifest:

```sh
node scripts/probes/arcade-linux-aot/build.mjs main.py /tmp/my-arcade-python
node scripts/probes/arcade-linux-aot/build.mjs path/to/pxt.json /tmp/my-arcade-project
node scripts/probes/arcade-linux-aot/verify-python.mjs /tmp/arcade-python-replay
```

With `preferredEditor: "pyprj"`, the probe compiles the declared `main.py`
with pinned PXT and feeds its fresh TypeScript into the same C backend.
The standalone form uses the bundled `device` package. A project can use
the probe's supported dependencies and asset files. The loader preserves
the Python text, ignores a saved TypeScript companion when compiling
Python, and uses the selected TypeScript while retaining Python attachments
in explicit Blocks and TypeScript projects. Unresolved conditional files
and additional active Python modules produce a diagnostic.

Named synchronous SDK callbacks lower when they do not reference their own
binding. PXT source spans map generated-C line directives and lowering errors
back to `main.py` where a span exists. Unmapped locations use the generated
TypeScript. The replay compares an authored Python project with stale
TypeScript against the original PXT simulator, including A-button press
and release. Application archive packaging still accepts standalone
TypeScript.

For `animation.stopAnimation`, pinned MakeCode allows a null sprite in the
movement-only mode. The `ImageAnimation` and `All` modes write the sprite's
action field and fail on null. The native runner matches that distinction.

## Corpus qualification

The corpus audit accepts the local documentation manifest and the Cycle 112
JSONL manifest with its extracted `projects/*/files.json` maps. The audit
checks each project's existing manifest and dependency contract. Generated
companions undergo pinned PXT verification before a candidate becomes an ELF.
It records the first failure per entry, or RGB hashes for startup, four
button presses and 200 ms of updates. Use `--pxt-passing` for an independent
offline MakeCode compile of native smoke passes. Use `--pxt` to compile
every entry with MakeCode.

```sh
node scripts/probes/arcade-linux-aot/audit-corpus.mjs path/to/corpus.jsonl /tmp/arcade-corpus-report.json --pxt-passing
```

The report represents a bounded smoke run. Gameplay and pixel parity are
qualified by focused differential fixtures with authored inputs. The
documentation corpus contains snippets as well as examples, and the Cycle 112
metadata leaves application versus extension classification undetermined.
Use `--screen` for fast manifest and source triage. The screen does not run
ELFs. Projects lowering to the same executable body as an empty program
are reported separately. Raw package and provenance data remain on the VPS.

### First Cycle 112 results

The audit used dataset revision
`7eff4a435f500d3fcf11b5476f8a5c438a0d4727`. All 1,202 archived file maps
matched their recorded hashes, including 1,199 entries identified as Arcade.
Of those Arcade entries, 42 produced Linux ELFs that passed the smoke
schedule. Seven changed RGB frames during the schedule and those seven also
compiled with pinned MakeCode. The other results
were 155 empty programs, 462 project or asset preparation refusals, and
540 source-lowering refusals. The bundled dependency change reduced first
dependency refusals from 338 to 278 on the same snapshot. Of the remaining
project refusals, 137 first encountered `main.py`.

The report and grouped first blockers are saved under
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-14-cycle112-*`
on the VPS. The same run against the older documentation corpus found five
Linux smoke passes across 184 snippets and examples. A comparison of the
staged documentation copy lowered five sources up from one on the prior
branch. The collected documentation manifest has 15 source hash mismatches
and the native report records their observed hashes.


### Cycle 112 after the sprite batch

The same 1,199 archived Arcade entries produced 53 Linux smoke passes.
All 42 earlier passes still pass. The 11 newly admitted projects showed
static output under the audit schedule. Oversize artwork as the first
blocker fell from 50 entries to five. Project or asset checks blocked 464
entries, source lowering blocked 527, and 155 were empty programs.

The current per-project verdicts and the before-and-after transitions are
in `2026-12-14-cycle112-sprite-lifecycle.json` and
`2026-12-14-cycle112-sprite-lifecycle-delta.json` under
`/mnt/storage/brickwright-corpora/native-linux-audit` on the VPS.

### Cycle 112 after the HUD batch

On the same 1,199 archived Arcade entries, the probe now records 56 Linux
smoke passes. All 53 previous passes still pass with identical sampled RGB
frames. The three additions compile with pinned MakeCode. One shows a
visible response under the audit schedule. That archived project matched
nine additional full RGB frames and sprite poses against pinned PXT using
Right, A and B input. Its VPS receipt is in
`/tmp/bw-arcade-hud-corpus-project-qualified-2/receipt.json`.
The remaining verdicts are 465
project or asset refusals, 523 lowering refusals and 155 empty programs.

Previously, 112 entries stopped on one of the score, life or countdown
operations added here. Their first diagnostics now point elsewhere or the
program runs. The per-project verdicts and transitions are saved on the VPS
under `/mnt/storage/brickwright-corpora/native-linux-audit` with the
`2026-12-14-cycle112-gameplay-hud` prefix.

### Cycle 112 after dialogs and game-over

Using the same 1,199 archived Arcade entries, 58 pass the Linux smoke
schedule. All 56 previous passes retain their sampled RGB hashes. Two
projects were newly admitted, one with a startup splash and one that
immediately ends in a win. An additional replay dismissed the archived
splash, used B to score and reached countdown expiry. The second project
displayed its win panel and held it across further input. The other results
are 465 project or asset refusals, 521 lowering refusals and 155 empty
programs. Project validation still refuses 278 entries first for unsupported
dependencies and 137 first for `main.py`.

The headless replay compared 16 full RGB frames with pinned PXT across
startup, button callbacks, pagination and all six layouts. Five native
terminal-outcome traces cover explicit wins, legacy losses, termination
inside a score callback, life zero and countdown expiry. Twenty-one earlier
fixtures reproduced all 203 recorded frames. The full audit, focused replay,
archive replay and regression receipt are stored in
`/mnt/storage/brickwright-corpora/native-linux-audit` on the VPS.

### Cycle 112 after ordered evaluation and legacy galleries

The same 1,199 archived Arcade projects now yield 80 Linux smoke passes.
All 58 prior passes reproduce their sampled RGB hashes. All 22 additions
also compile with pinned MakeCode. Sixteen previously stopped at the random
evaluation guard and six at generated
gallery preparation or comparison. The remaining outcomes are 460 project
or asset refusals, 504 lowering refusals and 155 empty programs. The
33 former random-order verdicts now pass or identify a different blocker.

The gallery checker still compares every generated resource and nonempty
factory with pinned MakeCode. It accepts an older export that omits an
empty song or JSON factory. Project tests are outside the production file
list used during gallery preparation. The retained replay demonstrates both
formats and rejects changed image names and modified factory output.

The corpus report and per-project transition report are saved under
`/mnt/storage/brickwright-corpora/native-linux-audit` on the VPS with the
`2026-12-14-cycle112-ordered-latin-legacy` prefix.

### Cycle 112 after runtime sprites and larger maps

The same 1,199 archived Arcade projects now yield 93 Linux smoke passes.
The 80 earlier passes retain the same sampled frame hashes. All 13 additions
also compile with pinned MakeCode. They reach the smoke run after enabling
runtime sprite assignments,
nullable controller registration, and expanded map and tileset limits.
There are 460 project or asset refusals, 490 lowering refusals, 155 empty
programs and one runtime error. The runtime error reports an archived call
to stop an image animation on a null sprite at its authored line.

The corpus and delta reports are under
`/mnt/storage/brickwright-corpora/native-linux-audit` on the VPS with the
`2026-12-14-cycle112-spawn-and-maps` prefix.

### Cycle 112 after Arcade music

The same 1,199 archived Arcade projects now yield 107 Linux smoke passes.
The previous 93 reproduce their sampled frame hashes. All 14 additions
compile with pinned MakeCode. Three archived programs reached audible PCM
in an extended replay covering an embedded song, a looping editor melody,
and a short sound sweep. There are 460 project or
asset refusals, 476 lowering refusals, 155 empty programs and the existing
runtime error in the archive that stops an animation on a null sprite.

The corpus report and per-project transition report are under
`/mnt/storage/brickwright-corpora/native-linux-audit` on the VPS with the
`2026-12-14-cycle112-arcade-music` prefix.

### Corpus follow-up

Use the fixed Cycle 112 manifest for every comparison. The manifest marks
all 1,199 Arcade entries as unclassified, so report archive entries until
we have checked which ones are standalone games. A smoke pass records
startup and input handling. A separate differential replay establishes
behavior on an authored input schedule.

1. **Keep the count reproducible.** Run the native audit with one headless
   worker and compare it to the last full audit with
   `compare-corpus.mjs before.json after.json delta.json`. Preserve the input
   hashes and commands. Review every lost pass and changed frame before
   advancing the baseline. Compile newly admitted applications with pinned
   PXT and retain the audit and comparison receipts.
2. **Qualify common dependencies by version and actual API usage.** Start
   with the bundled multiplayer services, then Arcade Text and Tilemaps.
   Inventory the calls in projects blocked solely by each dependency.
   Extend the existing controller, score, life, font and tile implementations
   where they match the pinned contracts. A dependency qualifies when
   archived programs that call it reproduce the relevant PXT input, output
   and lifecycle behavior and the full audit records the attributable gains.
3. **Qualify Python coverage.** The compiler uses the selected editor and
   the pinned Python frontend. Retain the stale-companion replay and split
   the corpus by explicit editor. Record separate stage counts for PXT
   translation failures, generated TypeScript lowering failures, and
   native runtime failures. For projects with multiple active Python
   files, qualify PXT source order, per-file mapping and a test where helpers
   collide with saved TypeScript companions. A native package should
   preserve the authored Python, source map and generated TypeScript as
   distinct payloads, with an independently rebuildable ELF and updated
   verifier provenance.
4. **Reduce source-lowering gaps by construct.** Separate reusable
   libraries and generated asset namespaces from actual application
   helpers. Of the prior 103 namespace blockers, 36 first occurred in
   `main.ts`; the other 67 need screening for reusable packages and
   generated code. For actual application helpers, qualify namespaced
   calls, return values and init order with a real game. In the 75-expression
   cohort, 41 first-blocked lines contain an array declaration. Split by
   element type and qualify empty creation, append, indexing and bounds
   behavior through PXT replays. Preserve authored locations for refusals
   and measure stage changes after each group lands.
5. **Raise the gameplay bar.** For newly passing interactive games, replay
   an intentional input sequence through meaningful gameplay, including
   transitions or an ending when feasible. Compare pixels, positions and
   event order against PXT. Record smoke coverage and verified gameplay
   coverage separately, with input scripts and receipts that another
   contributor can reproduce.

#### Bundled multiplayer

The Linux probe admits the exact bundled dependency `multiplayer: "*"`.
It supports fixed selectors for players 1–4, constant player bindings, and
the player argument of local callbacks. Sprite bindings follow the
generation of the assigned sprite. Movement speeds carry over when a
player receives a replacement sprite. Supported operations also include
player index and number, button and connection queries, pressed and
released events, connection callbacks, score and life, and explicit
player wins. The current subset leaves indicators hidden. Custom state,
arbitrary player collections and numbers, repeated events, and online
multiplayer remain outside the admitted subset.

```sh
node scripts/probes/arcade-linux-aot/verify-multiplayer.mjs /tmp/arcade-multiplayer
```

Set `BW_ARCADE_MULTIPLAYER_ARCHIVE_PROJECT` to the Cycle 112 file map
`projects/b5fc8c9a63486b6cce3d5712/files.json` for the extra archived
two-player replay. Both sides use the saved project. The schedule moves
player two, releases the direction buttons, then presses A. It compares
complete RGB frames and sprite positions in the pinned PXT simulator and
the Linux ELF.

#### Arcade Text v1.3.0

A manifest can select the vendored package as
`"arcade-text": "github:microsoft/arcade-text#v1.3.0"`. Text sprites use
the existing sprite physics and render priority, with the original
font-selection and outline rules. The admitted operations are
`textsprite.create`, `setText`, `setMaxFontHeight`, `setBorder`,
`setOutline`, and `setIcon` with a literal or project image, or null.
Text arguments accept literals, templates and concatenations with
numeric or Boolean values. Rasters are bounded to 512 × 512 pixels,
labels to 128 basic multilingual plane characters, and maximum font
height to 64 pixels. Build the project manifest to a native SDL
executable with `build.mjs`. The single-file archive packager cannot
carry extension declarations.

```sh
node scripts/probes/arcade-linux-aot/build.mjs path/to/pxt.json /tmp/arcade-text-build
node scripts/probes/arcade-linux-aot/verify-arcade-text.mjs /tmp/arcade-text-replay
```

Set `BW_ARCADE_TEXT_ARCHIVE_PROJECT` to the Cycle 112 file map
`projects/063acee0b2c7048d8b82fd72/files.json` to include the archived
`darzu/test-arcade-text-2` replay. The comparisons use the same pinned
PXT simulator and native SDL host. They cover scaled outlines, fixed and
assigned positions, glyph fallback, live text updates, border and icon
changes, sprite retirement, and a wave counter following the camera.

The full `miskexx/dinoverse` replay still needs nullable image variables
and image arrays, sprite following, and qualification of their use in
callbacks. First prove storing null, assigning a literal or asset image,
and reading a constant array element into `setImage`; then test the
game's enemy-follow path against the pinned simulator. The next
dependency work continues in the Tilemaps section below.

#### Tilemaps v1.12.0

Brickwright vendors Microsoft's `pxt-tilemaps` from commit
`cbf18fad3ff0542b4d2c43eaf4b4b743f3e50fff` for offline MakeCode
compilation and simulator comparisons. The Linux probe accepts the
explicit `"tilemaps": "github:microsoft/pxt-tilemaps#v1.12.0"` dependency.

The Linux subset supports `tiles.createMap`, `tiles.createSmallMap`,
and `tiles.loadMap` with an inline constructor or a top-level
`const tiles.WorldMap` binding. Wrapping a declared TileMapData shares
its data. Named world maps keep their tile edits when revisited.
Loading removes sprites of the extension's cover kind. The probe also
supports `tiles.destroySpritesOfKind`, `tiles.tileWidth`,
`tiles.tilemapRows`, and `tiles.tilemapColumns`.

```sh
node scripts/probes/arcade-linux-aot/verify-tilemaps-extension.mjs /tmp/arcade-worldmaps
```

Set `BW_ARCADE_TILEMAPS_ARCHIVE_PROJECT` to the Cycle 112 file map
`projects/00980c197774a2a5300d552c/files.json` to add the archived
`arseniIPF/test` replay. The authored test checks movement across a changed
tile, cover-sprite cleanup, a switch to an 8-pixel map, dimension reads, and
reloading the edited map.

A top-level `tiles.WorldMap[]` array can be initialized with named maps or
inline constructors and read using a computed index in `tiles.loadMap`.
An initially empty `let` array can receive its map list in a startup
procedure. The profile admits one nonempty initialization per array and
up to 32 static map instances when the extension is selected. An invalid
index or second initialization stops execution with a source-location
diagnostic. Selecting an existing array entry retains tile edits.

The probe admits 64 tile-overlap registrations. A suspended handler
retains the original list of matching callbacks and resumes them in
registration order after the wait, including handlers above index 31.
Use `verify-tile-handler-waits.mjs` to reproduce the suspended-handler
replay at the limit.

Tile-overlap callbacks can retune sprite velocities, update controller
movement speeds, move sprites with coordinate writes or `setPosition`,
and use `tiles.placeOnTile` and `tiles.placeOnRandomTile` for portals.
A short move can trigger another contact before returning. A longer move
can defer the destination contact to a later frame. If an immediate
destination callback waits, the initiating move and its caller resume
after that callback finishes.

A tile-overlap callback can switch maps with the core tilemap setter
or the extension's indexed `tiles.loadMap`. The current cell keeps its
preselected handlers. Subsequent contacts already located for the move
read their tiles from the new map, including when a wait precedes the
switch. The replays cover adjacent and distant portals, a waiting
destination, and map switches before and after a wait.

```sh
node scripts/probes/arcade-linux-aot/verify-tile-transitions.mjs /tmp/arcade-tile-transitions
```

Tile-overlap callbacks can destroy the contacting sprite or another
named sprite and create a replacement with `sprites.create`. This also
works in a procedure called from the callback. The callback keeps its
original sprite argument across a pause and across later handlers already
selected for that contact. Procedures keep their declaration scope when
inlined, including when a local tile variable has the same name as a
callback parameter. The timed-destruction replay disables emission to
isolate the lifetime of the old sprite. Active fire particles still
differ in the collision-triggered case, although the sprites occupy
the same positions and retire on the same sampled frame.

WorldMap connections and load/unload listeners still need dedicated
qualification. `tiles.loadMap(null)` produces a positioned diagnostic
because the pinned simulator clears the active map while leaving its old
render layer visible.

### Cycle 112 after the particle batch

The 1,199 archived Arcade projects yielded 130 Linux smoke passes. All 107
previous passes retained their RGB hashes. Of the 23 additional passes, 21
changed the framebuffer during the smoke schedule. Two archived projects
also matched 40 full RGB frames and sprite positions in extended pinned
MakeCode replays. The remaining verdicts were 467 project or asset refusals,
446 source-lowering refusals, 155 empty programs and one runtime failure.

The corpus report, grouped first blockers, and archived replay receipts are
under `/mnt/storage/brickwright-corpora/native-linux-audit` on the VPS.


### Cycle 112 after status bars

The same 1,199 archived Arcade projects yielded 131 smoke passes with all
130 earlier frame sequences unchanged. The two qualified status-bar releases
cleared project admission for 16 more entries. One passed smoke and pinned
MakeCode compilation, one lowered to an empty program, and 14 reached source
operations outside the native subset. Cat Simulator, the newly passing
project, carries the dependency without calling it. Dedicated status-bar
programs supplied the end-to-end rendering and behavior checks.


### Cycle 112 after cooperative scripts

The run reached 136 of the 1,199 archived Arcade projects, up from 131.
Every previous pass retained its sampled RGB hashes. All five additions
compiled with pinned MakeCode. The remaining verdicts were 452 project
or asset refusals, 454 source-lowering refusals, 156 empty programs and
one runtime failure. These are bounded smoke checks.

### Cycle 112 rebaseline

The full Linux run at `cb5be56b` passed **200 of 1,199 archived
entries (16.7%)**, up from 170 in the previous December 15 full audit.
Every source hash matched, and all 30 additions compiled with the pinned
offline MakeCode engine. All 170 earlier passes still complete the smoke run. Of the 200 passes, 95 changed their sampled display and 105
kept it static. The comparison flags one earlier pass whose sampled
pixels changed. That project immediately calls `game.gameOver(true)`
and still completes the smoke run. Its frame parity remains unverified.

| Outcome | Previous audit | Current audit |
| --- | ---: | ---: |
| Completed Linux smoke replay | 170 | 200 |
| Project admission refusal | 439 | 439 |
| Source lowering refusal | 432 | 402 |
| Empty program | 157 | 157 |
| Runtime failure | 1 | 1 |

The largest admission blockers are dependency policy (258) and the
presence of `main.py` (141). Of the latter, 44 report Python as the
preferred editor and 97 report Blocks or TypeScript. Eighty-nine of those
97 carry nonempty TypeScript. Check the source of truth before accepting
any companion. Among source refusals, 103 first hit namespace-member
restrictions, 75 hit expressions, and 43 hit variable types.

Twenty-eight entries declare bundled multiplayer. An offline admission
probe removed just that declaration in memory to find the next blocker.
Sixteen still hit a project refusal, ten hit lowering, one lowered without
calling the multiplayer API, and one was empty. Prioritize a game that
actually uses player bindings, such as `TimTheEnchanter/racquetball`.
Its collision registration also needs dynamic player-kind selection.
That is an explicit part of qualifying the first multiplayer game.

Full evidence is on the VPS under
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-corpus-rebaseline/`.

### Cycle 112 after Python source selection

The full 1,199-entry run completed **238 Linux smoke replays (19.8%)**,
up 38. Fourteen additions use PXT-translated Python, 20 use the
TypeScript saved by Blocks projects, and four use explicitly selected
TypeScript. Both TypeScript groups carry inactive Python. All 38
additions compiled with pinned PXT. All 200 previous passes retained
their sampled RGB hashes. The archive input hashes all matched. The
replay sampled a display change in 114 of the 238 passes.

The full run and a follow-up check of all 12 whitespace-only Python
entries give 302 project refusals, 491 lowering refusals, 166 empty
programs and two runtime failures. Of the 59 entries declaring the
Python editor, 14 passed, 24 reached the native lowering limit and 14
were blocked by a dependency. The other seven include five empty
programs, one missing `main.py`, and one Python program using an
undeclared `adventure` API. PXT emits no TypeScript for whitespace-only
Python. The probe treats that successful translation as an empty entry.

Both runtime reports trace to null accesses in the original listings.
`MiroTotev/demo_arcade` stops image animation on a null sprite.
`issue4th/untitled` assigns `statusbar.value` during startup and creates
that status bar later inside an interval. Keep these records visible in
the corpus. Qualify runtime success using valid source.

Dependency policy still blocks 258 entries. The largest source cohorts
now include 105 namespace-member refusals and 97 expression refusals.
The separate integer replay verifies `Math.clamp` and `Math.sign`, including
inverted clamp bounds. All eight archived entries that mention either API
still meet an earlier project or lowering blocker.

The audit and replay receipts are on the VPS under
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-python-qualification/`.

### Cycle 112 after bundled multiplayer

The full 1,199-entry run and follow-up checks of all nine historical
tilemap factories reached **244 Linux smoke replays (20.4%)**, up six.
All six additions also compiled with pinned PXT. All 238 earlier
passes retained their sampled RGB hashes. Every archive input hash
matched. The replay sampled 116 passes with a changing display.

Bundled multiplayer covers six new passes across its 28-entry cohort.
The archived two-player template by MarcelRoquet matches the pinned
simulator through movement and projectile input. A native Racquetball
replay connects two controllers, clears the splash, moves each paddle,
and serves the ball. A focused PXT comparison awards player two the
explicit win while retaining both players' scores, including player
three's higher score.

Two additions contained generated factories with a legacy nonfinite
scale on unused maps. The verifier still checks every other generated
token against pinned PXT. Selecting either alias of an affected map
produces a positioned diagnostic.

The full corpus now has 285 project refusals, 501 lowering refusals,
167 empty programs and the same two runtime failures. Dependencies
still block 240 entries. Namespace members and expressions remain
the largest source cohorts at 105 and 100 first refusals respectively.

The audit and replay receipts are on the VPS under
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-multiplayer-qualification/`.

### Cycle 112 after Arcade Text

The same 1,199 archived projects yielded **249 Linux smoke replays
(20.8%)**, up five. All 244 previous passes retained their sampled RGB
hashes. The new passes are four projects using Arcade Text v1.3.0 and
`qgqqq/catch`, which uses the combined `SpriteFlag.Ghost` flag. All five
compiled with pinned PXT. The 19-project Arcade Text cohort had nine
refusals for other dependencies
and six source-lowering refusals. The archived text demo matched six RGB
frames against pinned PXT. Two focused replays matched 11 more frames,
including live label and camera updates.

The full corpus has 275 project refusals, 506 lowering refusals, 167 empty
programs and the same two runtime failures. Dependency admission remains
the first blocker for 230 projects. The replay sampled 119 passes with
a changing display.

The full corpus report, previous-baseline comparison and replay receipts
are under
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-text-qualification/`
on the VPS.

### Cycle 112 after the Tilemaps extension

The same 1,199 archived projects yielded **250 Linux smoke passes
(20.9%)**. All 249 previous passes retained their sampled frame hashes.
The new pass, `arseniIPF/test`, also compiled offline with pinned PXT and
matched five RGB frames and sprite positions in an extended replay.
The authored WorldMap switch test matched six more frames.

Of the 13 v1.12.0 projects, four still require other extensions and eight
stop at source-lowering gaps. Across the full corpus there are 266
project refusals, 514 lowering refusals, 167 empty programs and the
same two runtime failures. The replay sampled 120 passes with a changing
display.

The audit and checksummed receipts are under
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-tilemaps-extension-qualification/`
on the VPS.

### Cycle 112 after controller repeats and indexed WorldMaps

The full 1,199-entry replay retained **250 Linux smoke passes
(20.9%)**. All 250 earlier passes preserved their sampled RGB frame
hashes, and ten projects advanced to different diagnostics. The
21-project targeted audit includes the Tilemaps v1.12.0 cohort and
projects whose first refusal was repeated input or the earlier registration
limit. There are still 266 project refusals, 514 source-lowering
refusals, 167 empty programs and two runtime failures.

The differential checks matched 88 controller frames, 17 WorldMap frames
and 50 tile-contact frames. The controller replay includes simultaneous
wildcard and named handlers. The tile-contact replay exercises the
64-handler mask across a suspended callback.

The audit and checksummed receipts are under
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-controller-repeat-qualification/`
on the VPS.

### Cycle 112 after nested procedures

Linux Arcade now reaches **252 headless smoke passes (21.0%)** across the
1,199 archived projects. All 250 previous passes kept their sampled RGB
hashes. The new passes, `mrlilholt/easydif-choice-at-the-beginning` and
`Hsu-hao-tsu/ddd`, also compiled with pinned PXT. The difficulty-choice
replay matched seven RGB frames through the branch transition.

There are 266 project refusals, 511 lowering refusals, 167 empty programs
and three runtime failures. The new runtime verdict, `GustavLK/sep1-spil`,
reaches a preexisting project fault. Right calls `Spiller.setVelocity`
while `Spiller` is null before A starts the game. Pinned MakeCode reports
the same null sprite access. The differential recorder now captures these
simulator-reported guest exceptions as well as browser page errors.

The audit, transition comparison, and RGB and exception receipts are
under
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-nested-procedure-qualification/`
on the VPS.

### Cycle 112 after tile transitions

Linux Arcade now reaches **261 headless smoke passes (21.8%)** across the
1,199 archived projects. All 252 prior passes kept their sampled RGB
hashes. The nine new passes, including `issue4th/on-the-run`, also
compiled with pinned MakeCode. Ten transition and wait replays matched 96
sampled RGB frames and their sprite positions. There are 502 lowering
refusals, 266 project refusals, 167 empty programs and three runtime
failures. The runtime failure set is unchanged.

The audited manifest, comparison and replay receipts are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-tile-transition-qualification/`
on the VPS.

### Cycle 112 after sprite lifetime changes

Linux Arcade now reaches **263 headless smoke passes (21.9%)** across the
1,199 archived projects. All 261 prior passes kept their sampled RGB
hashes. The two new passes, `stephanie733/PrincessRoad` and
`TOpGAmes-one/One_game`, also compiled with pinned MakeCode. Thirteen
replays matched 125 sampled RGB frames and their sprite positions,
including immediate, paused and timed retirement cases. The remaining
verdicts are 500 lowering refusals, 266 project refusals, 167 empty
programs and the same three runtime failures.

The full audit, comparison, and replay receipts are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-tile-sprite-lifetime-qualification/`
on the VPS. The active-fire pixel differences are in
`effect-observation.json`.

### Sprite speech and following

`sprite.sayText` supports text, numeric and Boolean values, palette colors,
and an optional duration. The bubble follows the sprite's viewport
coordinates, wraps at the SDK's 100-pixel text width, respects
camera-relative sprites and clears on an empty string or null. The
animation flag can be a Boolean expression. Animated bubbles reveal
characters, pause at page boundaries and expire using the pinned
simulator's integer timing. The app renderer and native host both truncate
the character interval before dividing elapsed time.

`sprite.follow` sets speed and turning rate for a named target. It runs
between controller input and physics, keeps its target by sprite
generation, and stops on `unfollow()`, a null target, zero speed or
destruction. A close-range snap can trigger a tile handler and wait for
it before completing position changes.

```sh
node scripts/probes/arcade-linux-aot/verify-follow-speech.mjs /tmp/arcade-follow-speech
node scripts/probes/arcade-linux-aot/verify-animated-speech.mjs /tmp/arcade-animated-speech
```

### Cycle 112 after sprite speech and following

Linux Arcade now reaches **301 headless smoke passes (25.1%)** across the
1,199 archived projects. All 263 previous passes kept their sampled RGB
hashes. The 38 new passes include `issue4th/makecode-car-racer` and
`Leeme42/-coding-project-maze-chase`. All 38 also compiled with pinned
MakeCode. Six new replays matched 94 sampled
frames and sprite positions. All 205 unit tests and the five existing
tile-wait replays passed.

The other verdicts are 461 lowering refusals, 266 project refusals, 167
empty programs and four runtime failures. The new runtime verdict,
`ItIsIEli/i-can-jump`, reaches the spawned-sprite limit during startup.
Pinned MakeCode starts the same project and reaches 96 sprites in the
headless capture.

The full corpus comparison, MakeCode compile results, and replay receipts
are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-follow-speech-qualification/`
on the VPS.

### Sprite capacity

The Linux host supports 128 live sprites, with eight fixed slots and
120 spawned slots. Sprite slots above 63 participate in lifecycle
callbacks, tile contacts, and sprite overlaps. Generation checks keep an
old reference from addressing a replacement. A callback can read its
borrowed sprite until it returns, including across a supported tile
wait.

The overlap grid indexes sparse occupied cells and visits them in their
original insertion order. Its storage and callback queue grow with
actual use. The queue stays bounded by the maximum unique sprite pairs
and registered handlers per frame. The saturation fixture fills all
128 slots and dispatches 130,048 callbacks across 16 handlers. The
moderate-scene memory comparison uses the same generated game and input
schedule on both hosts. Its pixels and trace match, and the host
object's zero-initialized storage drops from 5,179,560 bytes to 806,408
bytes. The saturation fixture also passes UndefinedBehaviorSanitizer.

```sh
node scripts/probes/arcade-linux-aot/verify-spawn-and-maps.mjs /tmp/arcade-spawn-and-maps
node scripts/probes/arcade-linux-aot/verify-tile-transitions.mjs /tmp/arcade-tile-transitions
```

### Cycle 112 after the sprite capacity increase

Linux Arcade now reaches **302 headless smoke passes (25.2%)** across the
1,199 archived projects. All 301 previous passes kept their sampled RGB
hashes. The new pass, `ItIsIEli/i-can-jump`, also compiled with pinned
MakeCode. An extended jump-and-move replay reached 96 sprites in both
engines and matched all 25 sampled RGB frames and sprite positions.
All 205 unit tests passed.

The other verdicts are 461 lowering refusals, 266 project refusals, 167
empty programs and three runtime failures. The full audit, sprite-slot
stress tests, memory measurements and replays are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-sprite-capacity-qualification/`
on the VPS.

### Cycle 112 after animated speech

Linux Arcade now reaches **305 headless smoke passes (25.4%)** across the
1,199 archived projects. All 302 previous passes kept their sampled RGB
hashes. Pinned MakeCode also compiled all three new passes,
`kiddfu/hello-world`, `parkysobin/first` and `Gussewest/sep-1-lringsspil`.

The five animated-speech fixtures match 68 sampled RGB frames, covering
timing, page changes, replacement, clearing and expiration beneath a dialog
after its opening transition. The existing speech, following and tile-handler
fixtures match another 144 frames. All 211 unit tests passed.
An archived `kiddfu/hello-world` replay also matches 13 sampled frames.

The audit, comparison and replay receipts are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-animated-speech-qualification/` on the VPS.

### Cycle 112 after project input fixes

Linux Arcade now reaches **307 headless smoke passes (25.6%)**
across the 1,199 archived projects. All 305 prior passes kept their
sampled RGB hashes. Pinned MakeCode compiled both new passes,
`jwunderl/dedup-tutorial-ext` and `MattLivingston/codeforce-coin-tutorial`.

The project loader accepts declared root and nested Markdown files and
MakeCode editor history as metadata. It also loads declared TypeScript
helpers in subdirectories and keeps their order ahead of `main.ts`.
The archive loader retains relative paths, including when a root file
and a nested file share a filename. The local loader checks each resolved
path against the project's manifest directory.

The focused audit covered 32 metadata refusals. It found two smoke
passes, 11 lowering refusals and 19 empty programs. The seven helper paths in
`thomasqbrady/CamelCityTimeJam` now load. Its first remaining issue is in
the image namespace in `src/images.ts`.

Pinned MakeCode emitted identical simulator JavaScript with and without
the test metadata. A nested-helper replay matched 10 sampled RGB frames,
and an archived coin tutorial matched another 13. All 211 unit tests
passed.

The audit records exact unsupported package specifications per project
and ranks them by affected project count in `unsupportedDependencyCounts`.
It found 122 distinct specifications across 221 projects.

```sh
node scripts/probes/arcade-linux-aot/verify-project-inputs.mjs /tmp/arcade-project-inputs
```

The audit, comparison and replay receipts are at `/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-17-arcade-project-input-qualification/` on the VPS.

### Cycle 112 after Arcade Timers

Linux Arcade accepts Arcade Timers v1.1.0 at commit
`f378fb8b9b7fadb4ad1a38ca91ada5f9b4efdf4c`. It schedules `timer.after`
and `timer.background` independently of the caller. `timer.debounce`
replaces a pending callback for the same literal key. `timer.throttle`
runs its callback synchronously and suppresses calls with the same literal
key until the delay expires. Timer bodies use the existing callback subset
and global state. Throttle bodies must complete without waiting.

Literal and named backdrop images can reach 160 × 160 pixels. The
renderer keeps their original pixels and clips them at the viewport edge.
Five replays matched 98 sampled RGB frames against pinned MakeCode.
They cover callback order, cancellation and nested scheduling, delays
under a dialog, and backdrop clipping. Existing speech and tile-handler
replays matched another 118 frames. All 212
probe tests and 4 vendoring checks passed.

The full corpus finished with **308 headless smoke passes out of 1,199**.
All 307 prior passes kept their sampled RGB hashes.
Of 18 projects that declare this Timers version, 7
now reach source lowering and 11 still require other
packages. The 160 × 160 Timers case now reaches a scroller call. Pinned MakeCode
also reports an undeclared scroller in that archived manifest.
Pinned MakeCode also compiled the new smoke pass,
`adriens/MakeCodeOPTGame`, which uses a backdrop taller than the display.

```sh
node scripts/probes/arcade-linux-aot/verify-timers.mjs /tmp/arcade-timers
```

The audit, comparison and replay receipts are at `/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-17-arcade-timers-qualification/` on the VPS.

### Cycle 112 after namespace procedures

The native compiler resolves direct calls to exported namespace procedures
and unqualified calls to their private helpers. It accepts exported
numeric enums and namespaced constant images. A required `Sprite`
parameter carries a generation-tracked reference through a pause, even
when another callback reassigns the caller's sprite binding.

The focused audit revisited 54 projects. Two contain only accepted
extension declarations. The other 52 now report their next lowering
blocker. Sprite Basics reaches a Boolean-returning procedure in its
extension source.

The full corpus has **308 headless smoke passes out of 1,199**.
`JamesPBurke/platty-template` now runs using a `Sprite` parameter in its
tile-placement helper. It compiled in pinned MakeCode and its archived
replay matched 13 sampled RGB frames. `jwunderl/dedup-tutorial-ext` was
reclassified as an empty program because its only source statement
declares an unused function. All 307 continuing passes kept their
previous sampled frame hashes.

Both namespace fixtures matched 28 sampled RGB frames. The pause
fixture compares frames on either side of resumption. All 214 probe
tests passed, along with the nested-procedure and timer regressions.

```sh
node scripts/probes/arcade-linux-aot/verify-namespace-procedures.mjs /tmp/arcade-namespace
```

The audit and replay receipts are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-17-arcade-namespace-procedure-qualification/`
on the VPS.

### Cycle 112 after scalar procedure results

The Linux compiler now accepts synchronous procedures with explicit
`number` or `boolean` results. It checks each return's type and requires
a return on every terminating path. Startup code and callbacks can
consume results in nested expressions, with left-to-right argument and
operand evaluation. Namespaces can span files. Private helpers remain
scoped to their own namespace declaration, and exported procedures can
call each other across declarations.

The focused audit advanced all ten original scalar-result blockers.
Nine projects reached a subsequent lowering blocker.
`UnsignedArduino/ColorBlock` is an extension with an empty entry
program. Its original helper matched 14 MakeCode frames when called
from a small test program. The unchanged archival project remains
classified as empty.

The full corpus remains at **308 headless smoke passes out of 1,199**.
All 308 kept their previous sampled RGB hashes. Three scalar replays
matched 46 frames, and the namespace and nested-procedure regression
replays matched another 42. All 217 tests passed.

```sh
node scripts/probes/arcade-linux-aot/verify-scalar-procedures.mjs /tmp/arcade-scalar
```

The audit and replay receipts are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-17-arcade-scalar-procedure-qualification/`
on the VPS.

### Cycle 112 after namespace state

The native compiler supports private and exported numeric and Boolean
namespace variables. Initializers execute in source order. Private
values belong to their own namespace declaration, while exports are
shared across reopened declarations. State preserves `undefined`
separately from zero and false. Read a value after checking or assigning
it. Prefix and postfix updates preserve their result and left-to-right
evaluation inside expressions.

Three focused replays matched 69 sampled MakeCode frames. They
cover lazy kind allocation, split namespace visibility, declaration
order, and Boolean reset and increment behavior. The scalar and
namespace procedure regressions matched another 74 frames.
All 219 tests passed.

The audit revisited 30 archived snapshots and changed 27 verdicts. There are 26
lowering refusals, 2 empty programs and
2 project refusals in that cohort.
Conway's and Inventory now pass the namespace counter declarations. The
next Conway's blocker is its function-valued state. Inventory next needs
an inferred scalar result for its custom-kind factory.
`greglamb/mkc-arcade-dev-template` declares only a literal debug flag
and has an empty main program.

The full corpus has **308 headless smoke passes out of 1,199**.
All 308 continuing passes kept their
previous sampled RGB hashes.

```sh
node scripts/probes/arcade-linux-aot/verify-namespace-state.mjs /tmp/arcade-namespace-state
```

The audit and replay receipts are at `/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-17-arcade-namespace-state-qualification/` on the VPS.

### Cycle 112 after inferred scalar procedure results

A procedure can omit its result annotation when its return expressions
resolve to one supported scalar type. Inference follows authored calls
before lowering startup and the callers. Result procedures still require
a value on every path and use the existing signed 32-bit and Boolean
checks. A return inside a nested callback belongs to that callback.

A 24-frame MakeCode replay covers a lazy namespace counter called from a
constant initializer, a nested inferred call, Boolean results and an
argument that reads the counter before a later argument updates it.
The earlier scalar and namespace replays matched another 143 frames.
All 206 tests in the Linux Arcade probe suite passed.

Inventory now lowers `ItemKind.Thing = create()`. Its next blocker is
`getSpritesWithin`, which returns a filtered sprite array or an empty
array. Six targeted archive snapshots still stop during lowering.

The full corpus has **308 headless smoke passes out of 1,199**.
All continuing passes retained their sampled RGB hashes. First blocker
messages changed for 20 archives.

```sh
node scripts/probes/arcade-linux-aot/verify-inferred-procedures.mjs /tmp/arcade-inferred-procedures
```

The audit and replay receipts are at `/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-17-arcade-inferred-procedure-qualification/` on the VPS.

### Cycle 112 after namespace handler state

Namespaced code can keep a synchronous handler with two required number
arguments and a void result. A typed procedure parameter can install a
named routine or an inline callback. Inline callbacks can retain globals
and namespace state. The compiler rejects stack captures, suspension,
and nested handler dispatch. A slot begins unassigned and can be cleared
with `undefined`.

For `(handler || fallback)(column, row)`, the native compiler selects the
callee before evaluating either argument. The selected routine finishes
its current call if it assigns a replacement into the slot. Separate
declarations of a reopened namespace each own their private slots.

All 208 probe tests passed. Two MakeCode replays matched 54 sampled
frames covering fallback selection, ordered argument side effects,
replacement during a call, retained namespace state, and private slots
across files.

The focused audit re-ran 58 archive snapshots. Conway's now lowers its
callback slot and reaches `_lifeImage`, a helper that returns its
`Image` parameter. This snapshot still stops during lowering. The full
corpus has **308 headless smoke passes out of 1,199**, with identical
sampled RGB hashes for all continuing passes.

```sh
node scripts/probes/arcade-linux-aot/verify-namespace-handlers.mjs /tmp/arcade-namespace-handlers
```

The audit and replay receipts are at `/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-17-arcade-namespace-handler-qualification/` on the VPS.

### Cycle 112 after read-only Image procedure values

A procedure can accept an `Image` and return a read-only reference to
a literal or project-gallery image. Image results can be explicit or
inferred, and callers can choose between references with a conditional.
The native code can read `width`, `height`, and integer pixels, and can
use a result for a sprite or a scene backdrop. Each consumer still
checks its dimension limits. A sprite image update captures the
receiver before an image argument can change its binding.

These references use immutable program-lifetime storage. Null values,
image allocation, clone, mutation, and identity comparisons are outside
this route.

All 210 probe tests passed. A 24-frame MakeCode replay covers helpers
in a separate source file, a project-gallery asset, conditional image
results, ordered pixel reads, out-of-bounds reads, and rebinding the
sprite variable during an image update.

A focused audit re-ran 91 snapshots. Conway's gets through
`_lifeImage` and now reaches its `boolean[][][]` generation buffers.
The first blocker in 23 other snapshots is now a declaration
initialized with `null`, including multiple Falling Duck versions.

The full corpus has **308 headless smoke passes out of 1,199**.
All continuing passes retained their sampled RGB hashes. First blocker
diagnostics changed for 58 snapshots, including 27 wording updates.

```sh
node scripts/probes/arcade-linux-aot/verify-image-procedures.mjs /tmp/arcade-image-procedures
```

The audit and replay receipts are at `/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-17-arcade-image-procedure-qualification/` on the VPS.

### Cycle 112 after nullable Image values

An `Image` binding can start empty, hold a read-only image, and return
to an empty value. Required Image parameters and image results can
carry either `null` or `undefined`. Strict comparisons distinguish the
two values, while loose comparisons and Boolean guards treat both as
empty. Image selection with `||` evaluates its first operand once.
Empty backdrops clear the current image. Reading dimensions or pixels
through an empty reference reports the authored source position.

All 212 probe tests passed. A 26-frame MakeCode replay covers local and
namespace bindings, strict and loose comparisons, guarded image reads,
short-circuit fallback, and backdrop replacement and clearing.

All 23 snapshots in the nullable-image cohort passed their previous
declaration. Seven now reach legacy action animations and 11 reach
typed image or sprite lists. The focused run included Conway's and
Inventory for 25 snapshots total.

The full corpus has **308 headless smoke passes out of 1,199**.
All continuing passes retained their sampled RGB hashes. In 33 other
snapshots, type validation now reports an unsupported annotation
before reaching that declaration's initializer.

```sh
node scripts/probes/arcade-linux-aot/verify-nullable-images.mjs /tmp/arcade-nullable-images
```

The audit and replay receipts are at `/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-17-arcade-nullable-image-qualification/` on the VPS.

### Cycle 112 after legacy action animations

Named top-level `animation.createAnimation` objects support
`addAnimationFrame`, `attachAnimation`, `setAction`, and interval and
frame queries. One clock advances each animation even while none of
its attached sprites selects that action. Switching or repeating an
action leaves the clock running. The animation displays its current
frame on the next animation update, while an unmatched action leaves
the sprite's current image in place.

Attachments track sprite generations. Destroyed sprites are pruned and
a sprite that reuses a slot needs its own attachment. Legacy and modern
animation dispatchers run in scene registration order.
`stopAnimation` clears the legacy action when stopping image
animations. A modal scene covers the root dispatcher until the scene
resumes.

All 213 probe tests passed. Four replays matched 116 MakeCode frames
across action switching, registration order, sprite slot reuse, and a
modal pause. Each of the seven Falling Duck snapshots passed its legacy
animation setup and now reaches `image.create(2, scene.screenHeight())`
in the repeating obstacle script.

The full corpus has **308 headless smoke passes out of 1,199**.
All continuing passes retained their sampled RGB hashes.

```sh
node scripts/probes/arcade-linux-aot/verify-action-animations.mjs /tmp/arcade-action-animations
```

The audit and replay receipts are at `/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-17-arcade-action-animation-qualification/` on the VPS.

### Cycle 112 after mutable runtime images

`image.create` allocates a transparent runtime image with dimensions
from 0 through 160 pixels. Runtime images support `fill`, clipped
`fillRect` and `setPixel`, and independent copies through `clone`.
Use a clone to edit a literal or gallery image. The native palette
accepts color indices 0 through 15.

Image aliases observe the same edits. Sprites that use an edited image
refresh their opaque bounds. Frame-boundary collection keeps references
from globals, suspended scripts, live sprites, backdrops, HUD icons and
legacy animation frames. A bounded heap reports a source diagnostic if
allocation within one frame exceeds its capacity.

The MakeCode replays compare 70 frames covering aliasing, independent
clones, clipping, hitbox updates, suspended local images, legacy frame
ownership, and a zero-height sprite. A 360-frame replacement run
allocates 723 images and keeps at most three allocated at once.
AddressSanitizer and UndefinedBehaviorSanitizer produced the same
replay and allocation receipts with leak checking disabled.

All 214 probe tests passed. Seven Falling Duck snapshots now pass
native smoke execution and compile in pinned MakeCode, including the
variant that creates a zero-height obstacle image. A separate
106-frame native run of `Alim12586/falling-duck` observes the hidden
gap sprite at startup and again when the interval fires at 1,500 ms.
The full corpus is at **315 headless smoke passes out of 1,199**, up
from 308. All 308 continuing passes retained their sampled RGB hashes.

```sh
node scripts/probes/arcade-linux-aot/verify-mutable-images.mjs /tmp/arcade-mutable-images
```

The audit and replay receipts are at `/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-17-arcade-mutable-image-qualification/` on the VPS.

### Cycle 112 after packed images and parameter scoping

The full audit remains at **315 native smoke passes out of 1,199**.
All continuing passes retained each sampled RGB hash. All 217 probe
tests passed. The two new differential fixtures matched 34 frames,
and a replay built from all eight exported packed images in
`BioShrimpCoding/duckie` matched another 10 frames. The existing gallery and
mutable-image replays also matched 76 frames and the gallery fixture
produced a SAMD51 UF2.

The original Duckie snapshot now reaches its `Buffer[]` lighting state.
`thrashman2015/blocky-boss-battle` reaches arithmetic on fractional
sprite centers. The archived Python measurement converter now resolves
its `choice` parameter and reports a separate collision with its
`value()` function. `JonWoessner/jumpy-platformer` now reports the
invalid packed payload in `apple.ts` at the image literal.

The full corpus comparison, focused audit and headless receipts are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-17-arcade-packed-images-scope-qualification/`
on the VPS.

### Cycle 112 after fractional motion and projectile launches

The full audit increased from 315 to **316 native smoke passes out of
1,199**. Every continuing pass retained all six sampled RGB hashes.
`harui2019/SCP173sDailyClear` now uses fractional absolute distance
checks and compiles in pinned MakeCode. Its original project matched 25
frames, including sprite positions, under the recorded input schedule.
All 220 probe tests passed. The new motion and projectile replays matched
78 frames, and the existing velocity and projectile replays matched 13
more. Both existing fixtures also produced SAMD51 UF2 images.

`thrashman2015/blocky-boss-battle` now lowers the motion calculation and
projectile launch. It reaches the fractional angle passed into
`shootBulletFromSprite`. `jakoblexis/2dshooter` now reaches the dissolve
ending effect. Pinned MakeCode rejects the static `Sprite.setVelocity`
call in `3Y215/anikkaraine` with a type error.

The audit and replay receipts are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-fractional-motion-qualification/`
on the VPS.

### Cycle 112 after fractional procedure signatures

All 223 probe tests passed. The full audit remains at **316 native smoke
passes out of 1,199**, with all six frame hashes retained for every
continuing pass. The original `meeeeeeeep1/distance-between` helper lowers
successfully and its main script is empty. `thrashman2015/blocky-boss-battle`
reaches a blocking tone in its overlap handler. `Quarequin/snes-mode7`
reaches numeric fallback with `||`.

The two new procedure replays match 48 sampled frames against pinned PXT.
That includes 11 checkpoints before and after a paused callback resumes.
An additional check at the transition observed MakeCode resuming before
the corresponding Linux sample. The timing receipt records the difference.
The previous motion and projectile fixtures match all 78 frames. A
test caller around the unchanged archived distance helper matches 15
more frames, including a call with a fractional input.

The audit and replay receipts are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-fractional-procedures-qualification/`
on the VPS.

### Cycle 112 after blocking tones in overlap scripts

All 224 probe tests passed. The full audit rose from 316 to **324 native
smoke passes out of 1,199**. Every continuing pass retained all six
sampled RGB hashes. Blocky Boss Battle and seven Delivery snapshots
newly pass native smoke execution and compile in pinned MakeCode.

The new replays match 29 RGB samples and capture the reference tone
instructions. Native SDL PCM matches the expected 208 Hz waveform
through the ends of the 62 ms and 75 ms notes. A separate replay mixes
two notes with independent frequencies, then stops the audio while
both callbacks finish their scheduled waits. The existing music suite
matches another 20 visual samples. A longer run of the original
Blocky Boss Battle archive reaches a boss hit in both runtimes. Native
audio matches the first PCM block for the pinned 208 Hz, 62 ms tone.

The audit and playback receipts are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-overlap-tone-qualification/`
on the VPS.

### Cycle 112 after music rests and dissolve endings

All 226 probe tests passed. The full audit rose from 324 to **330 native
smoke passes out of 1,199**. Every continuing pass retained all six
sampled RGB hashes. Five new passes previously stopped at the dissolve
ending, and `akvamor/creation-of-hatred` previously stopped at a music
rest. An assembler launch failed during the first sweep. A retry of
that same input recovered all six baseline frame hashes.

The rest replay confirms the 20 ms minimum, a 62 ms beat-based wait
and exact native PCM while a second script plays an audible note.
It samples stable frames on each side of the pause boundaries.
One earlier transition sample differed between the two frame clocks
and is preserved in the receipts. The audio and ending replays matched
284 visual samples. The native restart checks passed for both score
modes and for a dissolve ending. The unchanged Creation of Hatred
archive matched 80 native PCM blocks against the tempo, pitches and
durations in the pinned note instructions, including its 150 ms rest.

The audit and playback receipts are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-rest-dissolve-qualification/`
on the VPS.

### Cycle 112 after procedure-based interval registration

The native audit rose from 330 to **331 smoke passes out of 1,199**.
All 330 continuing passes retained their six sampled RGB hashes. The
original `jakoblexis/2dshooter` project cleared the named interval call
in its setup procedure and compiled with pinned PXT without network
access. All 228 probe tests passed.

The interval replays matched 63 RGB samples against PXT. They cover
registration order, reusing a setup procedure without sharing a deadline,
registering from a running interval, and resuming a blocked named
callback with its place in the frame intact. The four existing
frame-music replays and the timed SDL and SAMD51 fixture also passed.
After the opening dialogs and melody, the original game produced matching
crosshair, enemy and power-up positions in both runtimes. Both spawned
the second enemy 1,000 ms after the first.

The audit and playback receipts are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-registered-intervals-qualification/`
on the VPS.

### Cycle 112 after computed periodic intervals

The native audit rose from 331 to **332 smoke passes out of 1,199**.
All continuing passes retained their six sampled RGB hashes. The new
pass, `LefyMate/Diet`, also built offline with pinned PXT. After
dismissing its opening splash, both runtimes spawned projectiles at
identical positions at 660 ms and 1,160 ms. The eight projects previously flagged in the interval scan now reach other
blockers, including state captured by callbacks and image size limits.
`PomPomMom/base-code-conditionals` reaches execution and reports an
empty sprite binding when its A-button handler reads `mySprite3`.

All 227 probe tests passed. The six interval replays matched 113 RGB
samples against pinned PXT, including repeated setup with different
computed periods, registration from a callback, zero and negative
periods, fractional delays, and the active Python editor path.

The audit and playback receipts are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-computed-intervals-qualification/`
on the VPS.

### Cycle 112 after interval closure captures

The native audit stayed at **332 smoke passes out of 1,199**.
All 332 previous passes retained their six sampled RGB hashes. The
original `NeverStopTheCoder/Crazy-effect-extension` advanced past the
capture diagnostic to `sprite.image.clone()` in `scanlineOverlay`.

All 227 probe tests passed. The three capture replays matched 43 RGB
samples against pinned PXT. They verify shared writes within one
setup call, independent setup calls, a retained sprite after scene
removal, and a suspended callback resuming with its original state.
The native restart check matched its first four frames on both runs.

The audit and playback receipts are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-interval-captures-qualification/`
on the VPS.

### Cycle 112 after sprite image reads and drawing

The native audit stayed at **332 smoke passes out of 1,199**.
All 332 previous passes retained their six sampled RGB hashes.
`NeverStopTheCoder/Crazy-effect-extension` advanced to the
`game.onUpdate` registration inside `screenShake`.

All 228 probe tests passed. Five new replays matched 67 RGB samples
against pinned PXT. They cover shared images, independent literals and
gallery lookups, retained images after replacement and destruction,
clipped drawing, and self-blits. The waiting-script replay compares
stable frames on both sides of the resume boundary. Its earlier
transition sample is retained in the receipts. Three existing
mutable-image replays also matched 70 frames, and the native heap
and expired-binding checks passed.

The audit and playback receipts are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-sprite-images-qualification/`
on the VPS.

### Cycle 112 after bitmap flips and outlines

The native audit rose from 332 to **336 smoke passes out of 1,199**.
All 332 previous passes retained their six sampled RGB hashes.
Pinned offline PXT also compiled `StewH123/happy-flower-stewart-huddleston`, `chudave1/my-donkey-kong-`, `Galigomez30/take-me-home`, `Bethellu/platformer`.

All 229 probe tests passed. Three replays matched 39 RGB samples
against pinned PXT. They cover shared bitmaps, odd and even dimensions,
two flips restoring the image, clipped and reversed rectangle edges,
and a collision caused by an opaque pixel moving to the opposite side.
The five existing sprite-image replays also matched 67 frames.

The original `happy-flower-stewart-huddleston` snapshot matched
opaque projectile pixels across 5 spawns in
native SDL and pinned PXT, including the horizontally flipped artwork.

The audit and playback receipts are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-flips-outlines-qualification/`
on the VPS.

### Cycle 112 after numeric event kinds and slash endings

The native audit rose from 336 to **339 smoke passes out of 1,199**.
All 336 previous passes retained their six sampled RGB hashes.
Pinned offline PXT also compiled `HelloKittyLover22/HaterDodge`, `emoltz/30-minute-game`, `ahilrahaman12-cloud/the-rise-of-the-hungry-kitty`.
`ripkinz/under-the-under-the-undertale` advanced to a text procedure
parameter. `Usershame/platformer` advanced to validation of its generated
tilemap companion.

All 231 probe tests passed. Four new replays matched 60 frames against
pinned PXT, covering same-value enum aliases, both ending APIs, and a
numeric kind that triggers the slash effect on tile contact. The
tile-contact replay compares stable frames between effect steps.
Its earlier transition sample is recorded with the matching previous
native frame. A native restart reproduced the initial slash artwork.
The existing melt, splatter, and dissolve replays matched 48 frames.

The audit and playback receipts are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-enum-slash-qualification/`
on the VPS.

### Text parameters and procedure defaults

Procedures accept string arguments from literals, concatenations, templates,
and other string parameters. Text can go through Arcade Text sprites, dialogs,
and assignments to parameters. The generated C stores up to 128 BMP characters
by value, including across a suspended procedure. Number and boolean
interpolation reuses the dialog formatter. Explicit arguments are evaluated
left to right before the callee runs.

Calls may omit trailing parameters that have number or boolean literal defaults.
An explicit argument overrides the default. The probe infers the type for
unannotated defaults of those two kinds. Pinned MakeCode rejects string literals
and computed expressions when used as omitted defaults. Bare optional parameters
and the other MakeCode default forms remain outside this probe slice.

The Cycle112 audit now has **341 of 1,199 projects passing native smoke**.
The two additions are `CherylLu/bouncing-game` and
`ripkinz/under-the-under-the-undertale`. Both archives also compile with pinned
offline MakeCode. All 339 previous native passes retained the same smoke frame
hashes. The procedure and dialog fixtures matched 20 RGB frames. The original
archives matched 18 sampled frames, including Undertale's first bone wave.
The probe suite passed all 232 tests.

Receipts and the blocker delta are stored on the VPS at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-text-procedure-qualification/`.

### Arcade 1.2.9 generated tilemap companions

The Linux probe accepts the legacy `myTiles` map registration emitted by
Arcade 1.2.9. It compares the saved companion with the pinned compiler's
output from the declared JRES after accounting for the older registration
call, implicit map-return semicolons, and the absent tile-name lookup.
The program can still use its `myTiles` members and `tilemap` templates.
An `assets.tile` name from a gallery without a tile factory remains
unavailable.

The validator still checks saved tile cells, wall masks, tile order, scale,
and executable statements. The unchanged `Usershame/platformer` snapshot
passes native smoke and pinned MakeCode compilation. The Cycle112 audit now
has **342 of 1,199 native smoke passes**, with identical frames for all 341
prior passes. All 233 probe tests passed.

The legacy companion fixture matched 12 RGB frames through a tile-triggered
slash ending. The unchanged archive reaches its slash tile at native frame
170. Eight sampled ending frames match pinned MakeCode. Moving sprites first
diverge after the last startup splash at frame 49, where the pinned
MakeCode poses match native frame 50. The timeline receipt preserves both matching and differing
frames. The replay runner now gives the native probe a larger output buffer
for maps with many live sprites.

Evidence on the VPS is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-legacy-tilemap-qualification/`.

### Frame timing after chained startup dialogs

A top-level dialog opened by a startup continuation inherits the condition
poll that woke it. MakeCode frame callbacks run every 20 ms and its
condition queue polls every 50 ms, so the restored scene can run 10 ms
later within the same render slot. The native host evaluates the dialog
close and continuation against that frame phase while preserving the
scene's physics step. Four reduced replays matched 47 RGB frames with
accelerated and following sprites after single and chained splashes.

The unchanged `Usershame/platformer` archive now matches the previous
sprite divergence at frame 49 and the subsequent sampled movement
through contact with the slash tile. Twenty-five sampled frames match
exactly. That audit recorded a slash image step advancing early at
native frame 194. The tile-contact ending qualification below follows up
on that transition.

All 233 probe tests passed. The Cycle112 audit preserved all 342 native
smoke passes and their frame hashes across 1,199 archived projects.

Evidence on the VPS is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-startup-dialog-phase-qualification/`.

### Tile-contact game-over image effects

A game-over request from a tile callback retains the captured playfield
for the callback frame. The replacement scene presents the first image
effect step on its next frame. The image worker then uses the elapsed
time since the transition. Ending panels and particle effects keep their
own timing.

The reduced ordinary and shifted slash runs matched 137 and 115
consecutive frames from game-over onward. The unchanged
`Usershame/platformer` archive matched all 110 ending frames, including
the previously divergent frame 194. That replay also isolated an
earlier splash-to-splash handoff at native frame 7.

The tile-effect fixtures matched 544 RGB samples across slash, melt,
splatter, and dissolve, including every sample in each ending and a
slash triggered after two splashes. All 233 probe tests passed. The
Cycle112 audit preserved all 342 native smoke passes and their frame
hashes across 1,199 archived projects.

The pre-fix and corrected frame traces and the replay script are at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-tile-ending-phase-qualification/`
on the VPS.

### Draw a startup splash at the condition poll

A direct startup continuation can open the next splash between scene
frames. The SDL loop now wakes for that poll and draws the new modal
then. A continuation that returns to the root scene leaves its current
frame on screen. Sprites created by the continuation start moving on the
next regular frame.

The probe's `poll=MILLISECONDS` step observes the waiting startup
continuation between frames. The MakeCode verifier uses `poll=10`
after each 20 ms frame slot. It matched sprite positions and RGB at all
120 samples in the single-splash and chained-splash fixtures. The
unchanged `Usershame/platformer` archive matched all 280 samples,
including the handoff at frame 7 and every frame of the slash ending.
All 233 probe tests passed. The full Cycle112 audit preserved all 342
native smoke passes and their frame hashes across 1,199 projects.

VPS evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-dialog-handoff-qualification/`.

### Register live frame callbacks from setup procedures

The Linux Arcade compiler can register ordinary and periodic frame callbacks
from top-level code and non-suspending setup procedures in the root scene.
It accepts named parameterless procedures and block-bodied closures. Each
setup call has its own captured locals. Callbacks registered by that call
share their captured state, including live sprites and images. A callback
can suspend and resume with its captured state intact.

The SDL host runs periodic callbacks before ordinary updates and preserves
registration order within each priority. It follows PXT's live callback
list when code registers another handler during a frame. The compiler also
supports signed 32-bit `&`, `|`, `^`, `~`, `<<`, and `>>` with
MakeCode coercion, masked shift counts, and left-to-right evaluation.

Five differential fixtures matched 89 RGB frames across shared captures,
live registration, a suspended callback, image retention and signed
bitwise operations. The unchanged
`NeverStopTheCoder/Crazy-effect-extension` now lowers past
`screenShake` and `screenCollapse`. Its first blocking diagnostic is
the local `Sprite[]` declaration in `temporalEcho` at `Uu.ts:343`.
The full Cycle112 audit preserved all 342 Linux smoke passes and their
frame hashes across 1,199 archived projects.

VPS evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-frame-callback-qualification/`.

### Typed lists, sprite snapshots and live animation frames

The Linux Arcade compiler supports `Sprite[]`, `Image[]` and signed
integer `number[]` bindings, including empty and populated literals,
aliasing and reassignment. It supports `length`, in-range indexed reads
and writes, ordered `for...of`, `push` and `shift`. Each list keeps its
own identity. `sprites.allOfKind` gives a fresh list in scene membership
order. A sprite saved in a list keeps its identity and image after
destruction until the list releases it.

Lists can be held by globals, setup callback captures and suspended
scripts. The host collects unreachable lists at frame boundaries.
`animation.runImageAnimation` accepts a live `Image[]` and retains it
while the animation is active. The animation observes subsequent writes,
appends and removals, including frames added after an empty start.
There is a limit of 4,096 live lists and 4,096 entries per list. Out-of-range
indexed access reports an error at the authored location.

The six MakeCode replays matched 129 RGB samples. The native stress run
created 6,400 transient snapshots while retaining three live sprites. The
unchanged `League-Microbit/bunny-hop` reached Linux smoke execution.
All seven wire projects now reach `game.askForNumber`.
`Crazy-effect-extension` now reaches the `endTime` callback capture
within `corruptSprite`; the two-activation echo replay covers the
`Sprite[]` operations from `temporalEcho`.

The full Cycle112 audit increased Linux smoke coverage from 342 to 349 of
1,199 archived projects and preserved every previously recorded frame
hash. The new passes include Bunny Hop, both Memory projects, and
`usmanras1/ra1-pr01-retro-game` through the Python source route. All seven
compiled offline in pinned PXT. The unchanged Bunny Hop archive also
matched the first 24 RGB frames. VPS qualification evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-typed-lists-qualification/`.

### Numeric input and wire-game play-throughs

Linux Arcade accepts `game.askForNumber(message, answerLength, useOnScreenKeyboard)`
in a numeric declaration, assignment, or standalone statement. The calling
script suspends while the prompt owns input and then resumes with its own
answer. This works inside retry loops and in a setup procedure that calls
the prompt. The keypad shows up to ten characters. Use the directional
buttons to select a key, A to enter it, and B to delete. SDL also accepts
digits, minus, a decimal point, Backspace and Enter. Escape switches
physical entry to keypad-only mode. The third argument can select
keypad-only mode immediately.

The compiler checks signed 32-bit integer destinations and accepts
fractional results for real-valued bindings. A numeric list entry can be
tested directly for nonzero. Typed list iterators may shadow an
outer local, and runtime image bindings and lists can keep writable
copies of image literals. The wire projects use all three operations
after the prompt returns.

The keypad matched MakeCode in 29 RGB samples across retry, wrapped
prompt text, deletion, and confirmation. SDL text entry also covered
length limits, Backspace, integer assignment, and a negative decimal.
The archived wire-game qualification enters a rejected wire count,
selects a supported count, changes a wire color, and requests the game's
cut recommendation. Six projects use the four-wire and serial-digit
path. The seventh project exposes a three-wire solve action.

The full Cycle112 audit increased Linux smoke coverage from 349 to 360 of
1,199 archived projects and preserved every previously recorded frame
hash. VPS qualification evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-number-prompt-qualification/`.

### Captured background callbacks registered by setup code

A synchronous setup procedure can register a block-bodied
`control.runInParallel` worker or `forever` callback. Its captured
numbers, booleans, sprites, images and typed lists belong to that setup
call. A background worker and the frame callbacks registered by the
same call share the changes to those bindings. The worker keeps the
bindings across a wait, and frame-boundary collection releases the
activation after its last owner finishes. A repeating worker keeps its
captures across iterations.

The compiler also evaluates `Math.PI` in real-valued expressions.
An empty inline image literal (`` img`` ``) evaluates to null, as it
does in the pinned MakeCode simulator. Passing it to `Sprite.setImage`
keeps the current image.

The four focused replays matched 52 RGB frames. They covered two
independent setup calls, a retained sprite destroyed during a wait,
repeating workers, and trigonometry with the null image literal. A
native stress run released all 85 worker-only activations after their
scripts finished. `NeverStopTheCoder/Crazy-effect-extension` now
lowers as an extension with an empty entry point. Two caller replays
loaded the archive's unchanged `Uu.ts` and matched 144 RGB frames
across the fade, collapse, and temporal echo effects, including a run
with random corruption enabled. The Cycle112 audit
preserved all 360 Linux smoke passes and their frame hashes across
1,199 archived snapshots. VPS evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-background-capture-qualification/`.

### Named and forwarded background callbacks

Linux Arcade accepts a named zero-argument void procedure in
`control.runInParallel` and `forever`, including an exported namespace
procedure. Each registration starts an independent continuation with its
own locals. Synchronous procedures can forward a callback through
explicit `() => void` parameters. A concise arrow can call a supported
procedure, and captures from a synchronous setup procedure remain live
through nested workers and forwarding procedures that pause. The
callback context is released when its last owner finishes. Callback
values currently flow through typed parameters and background
registration. Calling them directly or storing them in lists remains
outside this scope.

The focused audit recorded these first remaining blockers in the
unchanged Cycle112 snapshots.

| Archived project | First remaining blocker |
| --- | --- |
| `UnsignedArduino/ArcadeMIDI` | Namespace declarations outside the supported procedure, enum and image forms |
| `sargedev/control` | Procedure result outside supported void, number, boolean and read-only image forms |
| `Chemthunder/coil` | Procedure result outside those same forms |
| `Quarequin/idx-font` | Unsupported integer or Boolean expression |
| `felixtsu/pxt-spritelife` | Unsupported integer or Boolean expression |

Three focused replays matched 36 sampled RGB frames against pinned PXT,
using stable samples around the worker wakes. The delayed forwarding
trace kept two setup contexts and two forwarding contexts live until
their workers completed, then reclaimed all four. The full Cycle112 audit
preserved all 360 existing smoke passes and their frame hashes. Nine of
the 1,199 archived snapshots reached a different first diagnostic.
VPS evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-forwarded-worker-qualification/`.

### Procedure results and corpus sprite failures

Procedures that complete synchronously can return a string or a typed
list of numbers, images or sprites. A string result can be passed to
another procedure, composed with template expressions or concatenation,
or displayed in an Arcade text sprite or a dialog. String results use
the existing 128-character text value. Returned lists can be indexed
directly, assigned to a binding or passed to another supported list
operation. The list and its elements retain their existing identity and
lifetime rules across frames.

Pinned MakeCode reproduced the four native empty-sprite failures in the
unchanged Cycle112 originals. `MiroTotev/demo_arcade` and
`issue4th/untitled` fail during startup with or without input.
`PomPomMom/base-code-conditionals` and `GustavLK/sep1-spil` run
idle and fail after the early A and Right inputs, respectively.
The PXT replay used the smoke test's button order with 20 ms between
presses and captured a separate idle run for each project.

The result replays matched 20 sampled RGB frames against pinned PXT.
The full audit retained all 360 existing smoke passes out of 1,199 and
all of their frame hashes. Eleven projects reached a different first
blocker beyond changes to diagnostic wording. For example, the
`CamelCityTimeJam` image-frame procedure advanced to a UI expression,
and `Chemthunder/coil` advanced from a string result to a later
unsupported result type. Evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-procedure-result-qualification/`.

### Named sprites and larger sprite images

Global sprite names beyond the eight fixed slots use generation-checked
references in the existing spawned pool. These bindings preserve
authored creation order, work as projectile origins, and keep the
current object reachable when a scene changes. Recreating a sprite
after destruction gives the replacement a fresh generation.
Global names initialized to null use no live sprite slot.

Sprite images can be up to 200 × 200 pixels. The compiler and native
host share the image limit. The framebuffer remains 160 × 120, with
normal sprite clipping and image replacement. Both sprite regressions
run with `verify-named-sprites.mjs` and compare pixels and positions to
pinned MakeCode.

The full audit increased from 360 to 362 native smoke passes out of
1,199. All 360 prior passes preserved their frame hashes. The newly
passing `BLEXTO/corre-o-te-moris` and
`pslib-cz/2020p2web-makecode-project-mireknovakP2` also compiled in
pinned MakeCode. In longer playback, `BLEXTO/corre-o-te-moris` created
its 16 × 199 wall at 1,000 ms and entered the loss screen. The first
four samples matched. The loss screen differed at the 1,030 ms
MakeCode sample. The evidence includes both frames and the native trace.
The change adds 184,000 bytes of zero-initialized storage to the Linux
host object for tile contacts. VPS evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-18-arcade-named-sprite-qualification/`.

### Confirmation and text prompts

Linux Arcade accepts `game.ask` in Boolean declarations, assignments
and standalone statements. A confirms and B cancels after the lockout.
A held button must be released before its next press can answer.
`game.askForString` accepts up to 24 characters. Its on-screen keyboard
provides movement, case switching, deletion and confirmation. SDL also
accepts ASCII keyboard entry, Backspace and Enter. Escape switches to
on-screen entry.

A synchronous string procedure used by `sprite.sayText` can now take a
direct confirmation, string or number prompt as an argument. The
compiler captures the receiver once, evaluates arguments in source
order, and stores each result in the current continuation across waits.
An observed startup presentation offset in PXT limits the confirmation
frame comparisons to samples after the first screen flush.

The unchanged `J-Han69/adventure-Nickle` source advances past its two
prompts to the unannotated image array at line 598.

The four prompt replays matched 37 sampled RGB frames. The numeric
prompt regression matched 29 more. The full audit increased from 362
to 363 native smoke passes out of 1,199 with every prior frame hash
preserved. The unchanged `virtual-mad-libs` also compiled in pinned
MakeCode. Native desktop input completed its five questions and
displayed the first story screen. Default keyboard mode showed
different prompt pixels in MakeCode and SDL. The evidence includes
both prompt frames and the native trace at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-19-arcade-string-prompt-qualification/`.

### Image-list inference and random picks

A nonempty array of supported image values can infer `Image[]` in
declarations, indexes and procedure results. The list stores the
original image references so a mutation remains visible through other
bindings. Clones remain independent. Direct literal animation frames
keep their static frame table. Empty and mixed arrays still require
a supported type or element set.

`list._pickRandom()` uses the same deterministic stream as other Arcade
random operations. The receiver is evaluated once, and multiple picks
are evaluated left to right. An empty image or sprite list returns a
missing reference and advances the stream as the pinned PXT helper
does. A numeric pick from an empty list reports an out-of-bounds
diagnostic because the numeric representation has no undefined value.

The unchanged `J-Han69/adventure-Nickle` passes a native smoke run.
An extended native replay confirmed the startup question and entered
the name before moving the player.

The full audit increased from 363 to 380 native smoke passes out of
1,199 archived snapshots. All prior frame hashes matched. The two
targeted replays matched 29 sampled RGB frames against pinned PXT.
`RandyCHS/arrays-challenge-1-demo` advanced from a lowering failure
to the native coordinate guard at a division by zero. Pinned PXT
continued to animate the original sprite. The audit and replay
evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-19-arcade-inferred-list-qualification/`.

### Sprite coordinate and image index boundaries

`setPosition` leaves an axis in place when its requested coordinate is
nonfinite. The pinned PXT method converts the delta for that axis to
Fx8 zero. Coordinate properties convert the destination edge itself
to Fx8 zero instead. Finite coordinates and velocities outside the
native fixed-point range still report a runtime error.

An initialized `Image[]` returns a missing image at an out-of-range
index. `setImage` then keeps the current image, and a fallback can
supply a replacement. Numeric reads, list writes and uninitialized
list receivers still use the checked path.

The unchanged `RandyCHS/arrays-challenge-1-demo` now passes its native
smoke run and compiles in pinned MakeCode.

The focused replays matched 30 RGB frames against pinned PXT. The
archived original matched 21 additional samples across forward and
reverse passes through the image list, including both upper-bound
reads. The full audit increased from 380 to 381 native smoke passes
out of 1,199 with every prior frame hash preserved. Evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-19-arcade-coordinate-boundary-qualification/`.

### Namespace lists and numeric tables

Private and exported Arcade namespace bindings can hold typed number,
image and sprite lists. Namespace lists initialize in source order.
The compiler resolves private references inside their declaring
namespace and respects local shadowing. Replacing a mutable binding
keeps any aliases to the previous list. A const list can still have
its elements updated.

Explicit `number[][]` declarations support indexing, replacing and
iterating rows. Namespace, global and continuation list roots keep
reachable rows and images alive across frame boundaries. Pure
namespace list declarations in an extension add no runnable entry
point on their own.

`Quarequin/betterimage` now lowers both its `mt4: Image[]` list and
`DirT: number[][]` direction table. Its first remaining diagnostic
is the enum switch in `ImgSize` at line 161.

The new replays matched 36 RGB frames against pinned PXT. The
full Cycle112 audit preserved all 381 native smoke passes and their
frame hashes across 1,199 archived snapshots. `betterimage` was the
one snapshot that reached a different first diagnostic. VPS evidence
is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-19-arcade-namespace-list-qualification/`.

### Numeric and enum switches

Linux Arcade accepts switches on signed integer expressions and numeric
enums. Each switch evaluates its discriminant once. Grouped labels,
default clauses in any position, fallthrough, break and continue in an
enclosing loop keep their MakeCode semantics. A case body can suspend
and resume in place. Put case-local declarations inside a braced
block. The compiler reports duplicate cases, unsupported case
expressions and reachable paths that leave a result procedure without
returning.

The archived, unmodified `Quarequin/betterimage` extension compiles in
pinned MakeCode and gets past `ImgSize` in Linux Arcade. Its first
remaining diagnostic is `let xi, yi = 0` in `stampImage` at line 122.
`Quarequin/datetime` gets past its enum switch in `gettype` and now
stops on an inferred list return in `getdateindex` at line 102.

Both switch replays matched pinned MakeCode across 27 RGB frames.
Three namespace-list regression replays matched another 36 frames,
and all 252 probe tests passed. The full Cycle112 audit preserved
all 381 native smoke passes and their frame hashes across 1,199
snapshots. The two extensions above are the only changed first
diagnostics. VPS evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-19-arcade-switch-qualification/`.

### Ordered locals and numeric list results

Local `let` and `const` groups evaluate each initializer in source
order. Later initializers see earlier bindings. An uninitialized local
`let` in the integer subset starts undefined. An explicit `boolean`
annotation also supports undefined. Assignment makes the value
available to subsequent reads, including after a pause or from a
captured interval callback. Direct reads of undefined scalars report
the authored source location.

Homogeneous nonempty list literals in procedure returns can infer a
result type. Numeric lists support `indexOf(value, fromIndex?)` with
first-match order, negative offsets relative to the list end, and
`-1` for misses or a start past the end.

The archived `Quarequin/betterimage` source now lowers as a library.
The replay runs its original `ReColor` and `stampImage` functions
through an authored caller and matches the pinned MakeCode display.
Run `verify-ordered-locals.mjs` with `BW_ARCADE_BETTERIMAGE_FILES`
set to the archived `files.json` to include that consumer case.
`Quarequin/datetime` gets through `getdateindex` and reaches the
seven-number callback signature in `getdateinzone` at line 118.
Both unchanged archive snapshots compile in pinned MakeCode.

The four new replays matched 55 RGB frames against pinned MakeCode.
The prior switch replays matched another 27 frames, and all 254 probe
tests passed. The full audit preserved all 381 native smoke passes
and their frame hashes across 1,199 archived snapshots. The diagnostic
in `marcelliusweave/exp` now identifies the unsupported `TileMap`
annotation at line 3.
VPS evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-19-arcade-ordered-locals-qualification/`.

### Typed numeric callbacks

Synchronous callbacks with required numeric parameters and a void
result retain their arity through namespace slots, typed parameters,
and calls forwarded through a second procedure. The generated C
selects one typed function pointer before evaluating the arguments
from left to right. Calls report signature mismatches at the authored
site. The runtime guards unassigned and re-entrant calls.

`Quarequin/datetime` now lowers, compiles, and enters its native
startup code. The original source stops at line 62 while filling
its date table because a row reaches the 4,096-entry limit. Pinned
MakeCode compiles the unchanged snapshot.

The three callback replays matched 78 RGB frames with pinned
MakeCode. The ordered-local and list regression replays matched
another 55 frames, and all 255 probe tests passed. The full audit
preserved all 381 native smoke passes and frame hashes across 1,199
snapshots. The other changed diagnostic still names the unsupported
callback signature in `jwunderl/arcade-github-pages-messages`.
VPS evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-19-arcade-numeric-handler-qualification/`.

### Compact numeric lists

Numeric lists store signed 32-bit entries. Typed constructors
identify numeric, image, sprite, and row lists so the collector
can follow the references in each kind. Numeric allocations have
a limit of 2,097,152 entries per list and 64 MiB of total allocated
numeric capacity.

The native storage stress test builds seven rows with 1,825,520
entries each. It checks row aliases, indexed reads and writes,
negative search offsets, shift, and the diagnostic from a request
over the aggregate allocation budget. The unchanged `datetime`
snapshot gets past the old row limit. It reaches the per-event
loop budget at line 58 during startup.

The stress run used about 57 MiB peak resident memory. All 255
probe tests passed, and the namespace-list and ordered-local
replays matched 91 MakeCode frames. The 1,199-snapshot audit
preserved all 381 native smoke passes and their frame hashes.
`datetime` was the only changed diagnostic. VPS evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-19-arcade-compact-list-qualification/`.

### Bounded startup for large Arcade tables

Standalone startup has one allowance of 2,000,000 loop iterations,
shared by the initial script, its synchronous procedure calls, and
its continuations across pauses. Ordinary events use a separate
10,000-iteration allowance, including events dispatched during
startup. The SDL host checks for a quit request every 4,096 startup
iterations and leaves pending game input in the event queue.

The unchanged `Quarequin/datetime` snapshot now completes its native
smoke run. A native consumer verifies all seven rows have 1,825,520
entries and receives `[1, 1, 3, 7, 7, 1, 1]` and
`[31, 12, 5000, 1, 1, 377, 1890492]` from the first and last
seven-argument callbacks. Pinned MakeCode compiles the original
snapshot. The differential replay uses a 35-year table and
checks both callbacks against MakeCode across 18 RGB frames.
On the VPS the full native consumer took 0.58 seconds at about
57 MiB peak resident memory.

Run `verify-startup-budget.mjs` to exercise startup exhaustion
across a pause, ordinary event exhaustion, and a quit request
during initialization. Set `BW_ARCADE_DATETIME_FILES` to the
archive's `files.json` to include the date-table consumer checks.

All 255 probe tests passed. Startup regression replays matched
144 additional MakeCode frames across pauses, conditions, and
dialog chains. The 1,199-snapshot audit increased from 381 to
382 native smoke passes with every prior frame hash preserved.
VPS evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-19-arcade-startup-budget-qualification/`.

### Loop bindings in registered callbacks

A synchronous setup procedure can register frame, interval and
background callbacks from a loop. Bindings declared in a loop body
have fresh storage on each iteration. A list `for…of` binding also
has per-iteration storage. The classic `for` initializer binding
is shared across that loop, as it is in pinned MakeCode. Callbacks
from the same iteration see writes to the same binding, and
callbacks from different iterations can share an enclosing local.

Escaping loop contexts retain their parent environments. The
collector follows those links to keep sprites, images, lists and
workers reachable. The replays cover nested loops, mutation
after registration, `continue`, a destroyed sprite held by a
callback, and a fresh set of contexts after an in-app restart.

All 256 probe tests passed. Interval and worker replays matched
140 RGB frames with pinned MakeCode. The loop worker test
reclaimed both iteration contexts and their shared parent after
the workers completed. The full audit preserved all 382 native
smoke passes and their frame hashes across 1,199 archived
snapshots. VPS evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-19-arcade-loop-capture-qualification/`.

### Captures across setup suspension

Named setup procedures retain their parameters and local bindings
across pauses, including bindings from each iteration of a loop.
Each invocation has its own environment. The callback and any
resumed setup code share the promoted binding, so a write after
a pause is visible to an earlier registration.

The native collector traces both the unpromoted fields in live
fiber storage and any promoted callback environments the setup
still needs. On return it releases the setup's references, while
the registered callbacks retain their own. Frame callbacks
registered from inlined sprite events and background workers use
the same binding layout as callbacks registered during startup.

Five new replays matched 58 MakeCode frames. They cover separate
and concurrent setup calls, waits inside loops, overlap-driven
registration, and a setup that reads captured state after its
worker completes. The native trace confirms that the last
environment is collected once the setup returns.

All 257 probe tests passed, and the previous loop and worker
replays matched another 140 MakeCode frames. The 1,199-snapshot
audit preserved all 382 native smoke passes and their frame
hashes. The new lowering order reports a different first
diagnostic in two unsupported projects. VPS evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-19-arcade-suspending-capture-qualification/`.

### Numeric fallback, Sprite references and procedure scope

Numeric `||` keeps the first truthy numeric value, evaluates its left
operand once and evaluates the right operand only if necessary. The replay
compares integers, fractional results, signed zero, NaN and infinities.
In `Quarequin/snes-mode7` both fallbacks now lower. At that checkpoint the first refusal was the
fractional constant `390625e-8`.

Procedures can return `Sprite[]` through inferred results, including an
empty branch. `Sprite[].filter` preserves scene order and supports local
captures. Direct indexing of a filter result reuses its emitted helper.
The Inventory archive (`darzu/arcade-inventory`) still needs its private
`game.currentScene().spritesByKind` access. Public `sprites.allOfKind` and
the filter result are covered by replay.

Sprite equality compares sprite identity across fixed actors, parameters,
and generation-tracked references. A destroyed sprite remains distinct
from its replacement. The fighting-game archive
(`lithawk007/fighting-game`) now passes the attacker comparison and reaches
an unsupported callback operation. The archived source also has pinned
MakeCode compilation errors.

A procedure parameter can shadow an outer procedure name. Numeric and
handler parameters resolve lexically in TypeScript and Python-normalized
source. A call to a scalar parameter reports a diagnostic at the call site.
The Python measurement converter
(`diegoarteagaITB/mp15-uf1-ta03-conversor-de-mesura-c-f-diego-arteaga-quevedo`)
still reaches a suspending result procedure first.

Legacy `sprite.say` creates a ghost sprite that keeps its position,
depth and lifetime behavior in its owning scene. Four headless replays
matched 41 MakeCode frames across creation, repeated calls, replacement,
expiry, scrolling, camera edges and a covered scene. The native run and
pinned PXT compilation pass for `mjcipriano/makecode-testfourplayer` and
`pslib-cz/2020p2web-makecode-project-filcast019`. `GiovanniPanaino/spritekind`
passes speech lowering and reaches a callback parameter naming restriction.

The combined qualification ran 264 unit tests and matched 121 RGB frames
across nine headless replays. The 1,199-snapshot corpus audit found
388 native smoke passes and preserved the frame hashes of all 382
previous passes. Pinned offline PXT compiled all 6 new native
passes. Audit evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-19-arcade-parallel-qualification/`.

### Fractional local literals and sprite event scope

A fractional scientific-notation literal in a local declaration uses
double storage through numeric procedures and motion. Integer-only calls
still need an explicit projection. `Quarequin/snes-mode7` passes its
`390625e-8` declaration and reaches `pins.createBuffer`.

Sprite parameters in overlap, lifecycle, status, tile and wall callbacks
can shadow an authored sprite name. Callback mutations use the event's
sprite, while separately authored procedures still resolve the outer
sprite when inlined across a pause. Six headless replays matched 69
frames. The unchanged `GiovanniPanaino/spritekind` snapshot passed
native smoke and compiled under pinned MakeCode. Its replay matched 38
frames through both startup splashes, movement and shooting.

The 1,199-snapshot corpus audit found
392 native smoke passes and preserved the frame hashes of all
388 previous passes. Pinned offline PXT compiled all
4 new passes. All 266 probe unit tests passed.
VPS evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-19-arcade-local-scope-qualification/`.

### Managed replacements during sprite callbacks

Synchronous lifecycle and contact callbacks can install a new
`sprites.create` result in a managed global binding or clear it.
Creation callbacks observe the previous binding until the new sprite
returns. During a wall hit, each handler keeps the original participant
even if an earlier handler destroys it and allocates another sprite.
The Snake Remastered snapshot passed native smoke and pinned MakeCode
compilation. The Bloby snapshot reached the wall callback movement guard.

### Buffers, sprite lists and legacy galleries

The Linux probe supports bounded fixed-length `Buffer` values, byte
assignments and column-major image row reads and writes. The image
blitter preserves clipping, nearest-neighbor scaling, transparency,
self-copy order and the matching simulator's overlap-check behavior.
Fractional local quotients, two-argument extrema and comma-separated
`for` increments cover additional graphics calculations. The unchanged
`Quarequin/snes-mode7` extension compiles in pinned MakeCode. Its native
lowering reaches the nested block's `color` declaration. The image
replays exercise the new APIs in standalone runnable projects.

The Inventory route can read previous membership in a scene's sprite-kind
index, snapshot sprites in order, and filter by squared distance. A
`Sprite[].forEach` callback shares lexical captures and uses the list's
initial length. `darzu/arcade-inventory` compiles in pinned MakeCode and
now reaches the fractional follow speed passed to `Sprite.follow`.

Legacy fixed resource helpers resolve through the pinned MakeCode
project loader and retain their authored order, including underscore
helper filenames and dotted static image namespaces. Existing generated
resource companions keep their verification. Three of the six archived
legacy galleries are resource-only projects. Circle advances to member
call resolution. Bomberman lacks a resource required by pinned PXT.
Bigger Tilemaps reaches the `tsconfig.json` manifest entry.

All 269 Arcade unit tests passed. Nine headless replays matched 116
MakeCode frames. The 1,199-snapshot corpus audit found
395 native smoke passes and preserved the frame hashes of all
392 prior passes. Pinned offline PXT compiled all
3 new passes. VPS evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-19-arcade-buffer-inventory-gallery-sprint/`.

### Scoped graphics routines, fractional follow and wall replacements

Nested scalar declarations in a procedure can shadow an outer local of
the same scalar family while retaining distinct storage across loop
iterations and callback resumption. Compound conditions short-circuit
numeric operands against zero and NaN. `Quarequin/snes-mode7` compiles
with pinned MakeCode and its native lowering reaches two local
coordinate functions with an optional parameter.

`Sprite.follow` now preserves fractional speed and turn rates. Inventory
passes that step and reaches its `setTimeout` closure. A wall callback
can position and launch a replacement while later wall callbacks still
see the original participant. The runtime guards aliases to an active
collision sprite. Synchronous placement remains guarded when a tile
callback can suspend. The unchanged `cioffstix/bloby-bloblob-lobby` passed
native smoke and compiled under pinned MakeCode.

The project loader accepts root `tsconfig.json` as MakeCode metadata.
Member dispatch respects a Sprite parameter shadowing an authored
namespace. Both larger legacy-gallery projects compile with pinned
MakeCode. Circle reaches a class-valued result. Bigger Tilemaps reaches
a result switch whose five enum cases lack a fallback path.

All 271 Arcade unit tests passed. Fifteen headless replays matched 223
MakeCode frames. The 1,199-snapshot corpus audit found
397 native smoke passes and preserved the frame hashes of all
395 prior passes. Pinned offline PXT compiled all
2 new passes. VPS evidence is at
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-19-arcade-scope-motion-gallery-followup/`.

### Linux Arcade raster, timer, and tilemap support

The full audit covered 1,199 archived projects with verified inputs. Native six-frame smoke passed for 398, including 1 new passes. All 397 previous passes retained their frame hashes. Offline pinned PXT compiled each new native pass.

- Local numeric coordinate helpers can use expression-bodied `const` arrows,
  typed parameters, literal defaults, and an omitted Boolean tested as a
  condition. Calls observe the lexical bindings, including the current loop
  coordinates, and evaluate arguments once in source order. The Mode 7 archive
  compiles as a library and the authored replay invokes its unchanged normal,
  perspective, and distortion methods. All 15 frames match pinned MakeCode.
- `helpers.imageFillPolygon4` writes palette pixels into a mutable image.
  Clipping, integer conversion, degenerate edges, color-zero writes, and
  updates to sprites using that image agree with MakeCode in the 12-frame
  polygon replay. The 48-shape fixture and input-triggered writes include
  effectful coordinate calls and a transparent cut.
- `setTimeout` registers one asynchronous callback per call. Stable Sprite
  parameters, including `Sprite[].forEach` items, retain their generation
  identity. The focused replay exercises distinct pickups and destroyed
  items, and checks negative, zero, and fractional delays at sampled frames.
  In nine replay frames using the unchanged Inventory extension, two items
  enter pickup range and disappear separately while a third stays outside.
  The original Inventory snapshot passes native smoke. Its inventory-test
  companion compiles in pinned PXT and yields an empty native program.
- Synchronous procedures have typed C forward declarations. Calls inside
  inline sprite iteration participate in effect and recursion checks. This
  allows the Inventory helper to compile while keeping unbounded recursive
  paths outside the supported subset.
- `tiles.TileMapData` parameters, results, aliases and `width`, `height`,
  and `scale` reads work on active and inactive maps. Numeric procedures can
  return from a sole switch that covers every value in the annotated enum
  parameter. Out-of-enum values get a source-located native diagnostic.
  The fixture matches 12 frames and checks incomplete switches and invalid
  selectors. The unchanged Bigger Tilemaps archive compiles in pinned PXT
  and now reaches its first namespace class at `state.ts:2:5`.

### Linux Arcade legacy tilemaps, buffers, and screen drawing

The full audit covered 1,199 archived projects with verified inputs. Native
six-frame smoke passed for 403, including 5 new passes. All 398 previous
passes retained their frame hashes. Offline pinned PXT compiled each new
native pass.

- The bundled `color-coded-tilemap` dependency now lowers map image and
  tileset operations. Map images and exact-size tile art remain live.
  Size-adjusted art retains the pinned renderer's cache behavior. Numeric
  colors supply the default art, tile definitions survive map clears and
  replacements, and collision flags apply to all cells of the defined
  color. Indexed wall callbacks run before general wall callbacks.
- Color-coded tile searches can place a sprite on a random match or
  iterate a column-major snapshot using `for…of` and `scene.place`.
  Standalone legacy `tiles.Tile` objects and the full mutable `Tile[]`
  interface remain outside this subset.
- Modern tile locations retain fractional columns and rows. Consumers
  distinguish raw coordinates, bounds tests, and conversion to signed
  pixel positions. Older image-only companions may supply validated
  direct `myTiles` members without an `assets.tile` lookup factory.
  The original Summoner archive compiles offline and reaches native smoke.
- `Buffer[]` reuses managed list storage. The replay covers aliases,
  byte access, list replacement and capture across a wait. Namespaces
  accept private packed image constants and interface declarations
  whose uses require no emitted code. The exact Duckie archive compiles
  in pinned MakeCode and reaches its first unsupported class,
  `LightSource` at line 47, during native lowering.
- `game.onPaint` and `game.onShade` can draw with the active `screen`
  image. Filled rectangles clip to the framebuffer. Normal-font text
  accepts dynamic strings and the default color. The paint replay
  checks callback order, scene depth, clipping, and refusal of screen
  writes outside render callbacks. The original fighting-game archive
  fails pinned MakeCode compilation at six calls to absent
  `screen.printString` and `screen.clearScreen` APIs. A temporary copy
  using supported paint and screen APIs compiles and runs the smoke schedule.
- Newly exported Linux archives include every C include needed to
  rebuild their generated program outside the repository. The compiler
  receipt includes the motion-value lowerer, and the verifier still
  recognizes earlier archive layouts.

### Next Linux Arcade capabilities

- **Versioned package gaps.** Rank the exact dependency and version groups
  in `unsupportedDependencyCounts`. Distinguish unsupported packages from
  unqualified versions of already integrated packages. For each admitted
  version, record its resolved source and license, compare the APIs
  exercised by archived projects against pinned PXT, and add differential
  fixtures for the supported API. Keep other versions outside the
  allowlist. Re-audit the projects that use the version and confirm PXT
  compilation for each new Linux pass.
- **Duckie lighting classes and framebuffer reads.** Start at
  `LightSource` in the hash-verified Duckie archive. Qualify construction,
  independent instance state and the callbacks that use it, then measure
  the first lighting-frame difference or next unsupported operation.
  Repeat the unchanged archive audit. Preserve Buffer array byte and
  alias parity through any common class support.
- **Suspending tile contacts during wall replacement motion.** Use a
  fixture in which a wall callback places a replacement on a tile whose
  handler waits. Preserve the original collision and movement state
  through the nested continuation. Compare the placement, delay, next
  wall handler, and first physics step after resume in pinned MakeCode.
- **Fighting-game interaction qualification.** Preserve the archive
  unchanged and use the explicit supported-screen migration for local
  replay. Compare attack hit, miss, knockback, and changing health over
  time against pinned MakeCode. Verify that paint ordering and frame
  ownership remain correct during button and physics events.
- **Legacy tile handles.** Add a distinct `tiles.Tile` value type for
  `scene.getTile` with originating-map identity and `x`, `y`, and
  `tileSet` reads. Compare saved handles across a map replacement and
  scale change, null values, and placement. Extend `scene.getTilesByType`
  beyond direct iteration only after those semantics pass. Re-audit
  the unchanged archives that declare `tiles.Tile` values.
- **Suspending procedures that return values.** Use the Python measurement
  converter's `game.ask_for_number` call as a first case. Compare successful
  entry and dismissal, with the result observed by the caller after resume.
  Keep Python source locations in diagnostics and verify that independent
  calls retain their own locals and result. Re-audit the unchanged project
  after the implementation.
- **Boolean generation buffers.** Use `jwunderl/arcade-conways` to
  qualify `buffers = [[], []]` and indexed column and row initialization.
  Preserve the aliases created by indexing the two generation buffers,
  the order of writes through those aliases, and the distinction between
  missing entries and false. Compare at least two generation swaps and a
  reset against PXT, including a callback that writes the active buffer.
  Re-audit Conway's and record the next blocker.
- **Circle and Bigger Tilemaps classes.** Qualify namespace class
  construction, class-valued call results and instance aliases. Use Circle
  to compare constructor state and image-method calls. Use Bigger Tilemaps
  to compare two independent map states, map connections, and the rendering
  callback order against pinned PXT. Re-audit both unchanged archives and
  record the first remaining blocker. Bomberman still lacks the resource
  named in its pinned MakeCode diagnostic.
- **Timer captures and scheduler boundaries.** Qualify mutable lexical
  captures before admitting them. Compare exact before, at, and after
  samples for fractional delays and equal-deadline workers, including a
  callback that schedules another timer. Preserve shared binding semantics
  and require deterministic observations from both runtimes.


## Backend decision

Retain direct lowering as the first AOT implementation candidate and use
PXT as the reference for Arcade behavior. The probe parses TypeScript
syntax and admits a narrow set of calls. It emits ordinary C functions for
startup and input callbacks. The SDL host receives drawing and audio calls
from those functions. The checked ELF contains the compiled functions and
links to SDL2. This slice uses integer coordinates, one literal image,
one player sprite and pressed callbacks. A callback can move the sprite
and finish with one tone. The host queues that tone asynchronously.
Unknown operations fail at their source location.

The pinned Arcade bundle already contains substantial SDK implementations.
The `game` package has TypeScript scenes, sprite state, controller events
and drawing order. The `device` package includes built-in image and sound
resources. The `base` package contains scheduling, control and garbage
collection code, and `screen`, `mixer` and `settings` mix TypeScript
interfaces with C++ shims. SAMD51 supplies separate screen, mixer and
board packages. Porting the full PXT typed-IR route would require keeping
those packages, generated shims, resources, fiber semantics and memory
management consistent. The pinned runtime sync retains the PXT core and
Arcade MIT notices.

The upstream bundle also contains `hw---vm/sdlmain.cpp`, the VM loader and
scheduler in `core---vm`, and the separate Raspberry Pi Linux target. These
are pinned source inputs. An explicit compile using `hw---vm` reported
`NO_BASE_HEX` for that package set. The current evidence covers the
browser simulator, SAMD51 firmware build and Brickwright's native SDL
probe. The upstream desktop VM remains a separate compatibility path.

## Arcade music

The Linux probe can play fixed MakeCode melodies by name, editor melody
strings, literal tones, and packed version-zero Arcade songs. Packed songs
can come from a `hex` literal or a declared JRES `assets.song` resource.
The renderer mixes melodic chords and drum steps, including gain and
pitch envelopes. Literal sound sweeps support linear, curved and
logarithmic interpolation with `SoundExpressionEffect.None`.

`music.play` accepts `InBackground`, `LoopingInBackground`, and
`UntilDone`. A blocking call can appear directly at startup or in a
button handler. It suspends that script while the scene keeps running.
A handler registered after a startup wait becomes active when the
startup continuation reaches it. Keep button callback locals after a
blocking call, or store persistent state in a global binding. Blocking
music uses script continuations in startup, controller, background,
frame and supported overlap handlers.

At startup, a packed song played in either background mode lets the scene
present its current frame while the sequencer initializes. The song starts
and the following startup statements run after that draw. Interval and
controller registrations reached by the continuation follow the same
source order as registrations reached after a timed pause.

`music.playMelody`, fixed-melody `play`, `loop` and `playUntilDone`,
`music.setVolume`, `music.volume`, and `music.stopAllSounds` use the same
host playback. There are up to eight simultaneous scores, 16 tracks per
packed song, and 16 notes per song event. A score can last up to two
minutes. Stopping a score clears queued audio and releases scripts waiting
on that score. A volume of zero mutes the output.

`music.playTone(hz, milliseconds)` also suspends its caller. The Linux
path accepts integer frequencies from 0 to 20,000 Hz and durations from
1 through 2,000 milliseconds. Zero frequency is a silent wait. Each
audible note has its own mixer slot, phase and duration. Stopping the
sound clears the audio while the tone's script still waits for the
requested duration. Short literal tones at the end of a button
handler also have a direct playback path.

`music.tempo()` starts at 120 beats per minute. Change it with
`music.setTempo` or `music.changeTempoBy`. `music.beat()` returns the
whole beat in milliseconds and accepts named `BeatFraction` values.
The duration is read when a tone starts, so tempo changes apply to
the next note. Overlap handlers retain their sprite references across
the wait. `music.rest(milliseconds)` suspends the same scripts, with a
minimum wait of 20 ms and a supported range through 2,000 ms. It accepts
`music.beat(...)` and leaves concurrent audio playing.

```sh
node scripts/probes/arcade-linux-aot/verify-overlap-tones.mjs /tmp/arcade-overlap-tones
```

The Linux mixer sends 48 kHz mono PCM to SDL. The replay verifies
pinned MakeCode note and duration instructions, screen timing while
music is active, and native PCM through notes, rests, loop boundaries,
and cancellation. Linux uses its own simplified oscillator shapes.
Randomized sound
effects, arbitrary Playable objects, and effect modulation such as
vibrato, tremolo, and warble remain separate.

```sh
node scripts/probes/arcade-linux-aot/verify-music.mjs /tmp/arcade-music
```

## Particle effects

Screen effects support star field, confetti, hearts, smiles, blizzard, bubbles
and clouds. Call `startScreenEffect()` with an optional duration and rate and
`endScreenEffect()` to stop emitting. Already emitted particles continue to
animate until they expire. Sprite effects also support spray, trail, fountain,
fire, warm and cool radial, halo, rings, ashes and disintegrate. Screen-capable
effects can be attached to a sprite as well.

Use a built-in effect with `sprite.startEffect`, `sprite.destroy`,
`sprites.destroy` or `sprites.destroyAllSpritesOfKind`. An effect-equipped
destruction disables contacts immediately and keeps the sprite visible until
its lifespan expires. `effects.clearParticles(sprite)` stops attached
emitters. `particles.clearAll()` removes emitted particles, and
`particles.disableAll()` and `particles.enableAll()` control emission.

The SDL host resolves palette colors and composites emitters with the
sprites, tilemap and HUD. Custom factories, image effects invoked directly,
and `game.setGameOverEffect` remain outside the Linux route. Replay uses
pinned MakeCode and fixed random seeds with comparisons of the full 160 × 120
RGB frame and sprite positions.

```sh
node scripts/probes/arcade-linux-aot/verify-particles.mjs /tmp/arcade-particles
```

## Status bars

Linux projects can declare `pxt-status-bar` from `jwunderl/pxt-status-bar`
at v0.4.1 or v0.4.2, including their pinned commit spellings. Both compile
offline with the bundled MakeCode compiler. The native route supports
named and callback-local status bars, built-in and custom kinds, reads
and writes of integer `value` and `max`, and lookup by kind and attached
sprite. Bars follow a moving sprite and can be retained when it is
destroyed. They share the Arcade sprite compositor and respect camera
position and depth.

Use `setColor`, `setBarBorder`, `setBarSize`, `setLabel`,
`positionDirection` and `setOffsetPadding` to style a bar. Bars support
the package's rendering and lifecycle flags, including smooth transitions
and reverse fill. `onZero` and `onStatusReached` accept synchronous
callbacks with one bar parameter. Use percentage or fixed thresholds.

Labels accept up to 20 ASCII characters. The bar itself is at most 160 ×
120 pixels. Display-image callbacks, collection results, user-defined
status classes and other package releases remain outside this route.

```sh
node scripts/probes/arcade-linux-aot/verify-status-bars.mjs /tmp/arcade-status-bars
```

## Cooperative scripts

`pause`, `basic.pause` and `loops.pause` wait without stopping rendering,
controller input, audio or sprite movement. Top-level pauses resume the
startup statements in source order. The controller registers handlers when
startup reaches their registrations.

Use `forever`, `basic.forever` or `game.forever` for repeated background
callbacks and `control.runInParallel` for a one-shot background callback.
A paused loop stays suspended until its deadline. Each controller handler
queues repeated events until its current invocation ends. Different handlers
can run independently, and each invocation gets fresh local state. Pauses inside `if`, `for`, `while` and
`do` blocks preserve the current iteration, sprite references and local
values. Background callbacks can use a parameterless early return.

The Linux scheduler runs against the render clock. Deadlines are served at
the next tick. The scheduler supports up to 16 background registrations and
64 live cooperative fibers. Pauses inside synchronous frame, interval,
collision and lifecycle callbacks remain outside this subset. Existing
startup and direct button dialogs and blocking music retain their qualified
routes. Use nonblocking audio in cooperative callbacks.

```sh
node scripts/probes/arcade-linux-aot/verify-fibers.mjs /tmp/arcade-fibers
```

### Startup conditions

`pauseUntil(() => controller.anyButton.isPressed())` waits at startup
while rendering, audio and earlier registrations keep running. A
parameterless predicate supplies one Boolean expression, with an optional
integer timeout in milliseconds. An already true predicate continues
immediately. A pending wait polls every 50 ms and a positive timeout is
checked at the next poll past that deadline. Linux serves overdue polls
on the next available frame. Random draws are outside the predicate
subset.

```sh
node scripts/probes/arcade-linux-aot/verify-startup-timing.mjs /tmp/arcade-startup-timing
```

## Gameplay expressions

Sprite centers, edges and velocities can appear in comparisons, position
and velocity writes, and camera targets. These contexts admit decimal
literals and arithmetic over native Fx8 values. For example, use
`if (player.y > 119.5)`, `marker.x = player.right + 3.5` and
`player.vy -= 1.25`. Coordinate calculations retain subpixel precision
until the sprite or camera applies its own rounding.

Use `Math.floor`, `Math.ceil`, `Math.round` or `expression | 0` to produce
an integer explicitly. The native compiler continues to check ordinary
integer variables and bindings. `Math.constrain` clamps integer values.
`Math.percentChance` uses Arcade's random stream and preserves the
short-circuit behavior of Boolean expressions.

Sprites can query recorded wall contacts with
`isHittingTile(CollisionDirection.Bottom)` and the other directions.
Conditional statements can use one statement per branch or a braced
block, including chained `else if` clauses.

When a button handler waits for music or a dialog, repeat events for
that handler queue up to Arcade's six-event limit. Other button handlers
can continue while it waits.

```sh
node scripts/probes/arcade-linux-aot/verify-gameplay-expressions.mjs /tmp/arcade-gameplay-expressions
```

## Tile iteration and controller input

Use `for (const cell of tiles.getTilesByType(image))` to take a snapshot of
matching locations in column order. Editing tiles during the loop leaves
that selection intact. `break`, `continue`, and pauses in cooperative
callbacks preserve the loop's remaining work. Local sprites can be created
inside the loop and placed with `tiles.placeOnTile(piece, cell)`. They
remain alive in the scene after their local bindings go out of scope.

`sprite.tileKindAt(TileDirection.Center, image)` compares the center cell's
tile image. Left, Right, Top and Bottom query the corresponding neighbors.
Use `controller.anyButton` for Pressed and Released events from the six
native game controls or to see whether at least one is currently held.

Top-level numeric enums admit implicit values and signed integer literal
initializers. Their members can initialize or update a typed numeric
binding. Fractional sprite-coordinate expressions also support remainder.

```sh
node scripts/probes/arcade-linux-aot/verify-tile-iteration.mjs /tmp/arcade-tile-iteration
```

## Integer values and conditional procedures

The [values fixture](../scripts/probes/arcade-linux-aot/values-game.ts)
uses global mutable state, lexical locals, and a typed procedure called by
button handlers. The supported arithmetic is signed 32-bit integer addition,
subtraction, multiplication and negation. Overflow stops the executable and
identifies the authored file and line. Comparisons and short-circuit Boolean
expressions can select a branch. Procedures can call other procedures
with typed arguments. Forward calls are resolved before emitting the C
definitions, and recursive cycles produce a diagnostic at the call site.
A bare `return` exits the current procedure. A game ending stops the
entire call chain. For supported script contexts, the caller retains its
parameters and locals across a nested pause, dialog, or tile movement
that suspends. Procedure calls that return a value remain outside the
subset.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-values values
node scripts/probes/arcade-linux-aot/verify-nested-procedures.mjs /tmp/arcade-nested-procedures
```

Set `BW_ARCADE_PROCEDURE_ARCHIVE_PROJECT` to the Cycle 112 file map
`projects/9a0664c9c63e609d9040f3e9/files.json` to also replay
`mrlilholt/easydif-choice-at-the-beginning` through its difficulty choice.

The values check compares all six frames with pinned PXT. Left, Right, A, Right
and Left move the sprite through (22, 60), (30, 60), (30, 52), (46, 52)
and (30, 52) from (30, 60). The A button plays a 440 Hz tone and changes
the distance of subsequent horizontal moves. The receipt includes the
SAMD51 UF2 format checks and verifies that a second ELF stops at the
authored addition when the counter starts at the integer maximum.

## Loops and integer operations

Authored programs can use braced `for`, `while` and `do … while` loops
during startup and in handlers. A `for` loop takes one initialized
integer binding, a Boolean condition and an update. Use unlabelled `break`
and `continue` to control the nearest loop. The Linux probe allows 10,000
combined loop iterations per startup, frame dispatch, or input or collision
handler. A procedure shares its caller's budget. A program that exhausts it
exits with the file and line of the active loop.

Use standalone prefix or postfix `++` and `--` on mutable integer bindings.
`*=` uses checked multiplication. `%` and `%=` preserve the dividend's
sign and report division by zero at the authored line. `Math.idiv` uses
MakeCode's signed 32-bit rule, truncates toward zero and returns zero for
a zero divisor. `Math.min`, `Math.max` and `Math.abs` work on integers.
An `abs` result outside that range is diagnosed. The typed conditional
expression `condition ? yes : no` evaluates only the selected branch.

The [fixture](../scripts/probes/arcade-linux-aot/loops-game.ts) compares SDL
frames and sprite positions with pinned PXT and checks the positioned native
diagnostics for a stalled loop, zero remainder divisor and overflow.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-loops loops
```

## Single-player score, life and countdown

Use `info.setScore`, `info.changeScoreBy`, `info.setLife` and
`info.changeLifeBy` with signed 32-bit integers. `info.score()` lazily
initializes to zero and `info.life()` to three. Reading either value can
change the corresponding `hasScore()` or `hasLife()` result. Set or change a
value to display its HUD unless `showScore` or `showLife` has already set
its visibility. HUD colors, color getters and custom life images up to
8 × 8 pixels follow the pinned single-player layout.

`info.onScore` registers up to sixteen distinct thresholds. The latest
registration for a threshold wins. A write triggers each crossed threshold
in either direction, in registration order. Life zero dispatches once
during HUD drawing and a later `setLife` can revive the player. Score,
life and countdown callbacks run synchronously. An unhandled life-zero or
countdown event ends the Linux gameplay run and shows the Linux result
panel.

`info.startCountdown` and `info.changeCountdownBy` accept integer seconds
and decimal literals that represent whole milliseconds. `info.stopCountdown`
clears the deadline. `info.showCountdown(false)` hides the display and
defers expiry dispatch while the timer keeps counting. Direct comparisons
preserve millisecond precision. Passing `info.countdown()` directly to
`setScore` or `setLife` truncates toward zero. For general integer
expressions, use `Math.floor`, `Math.ceil` or `Math.round` on fractional
countdown reads.
Starting a new countdown from `info.onCountdownEnd` preserves the new
deadline. The renderer uses the pinned seconds, hundredths and minutes
layouts and the pinned final-seconds color alternation.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/arcade-score-life scoreLifeHud
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/arcade-countdown countdownHud
```

### Modal dialogs and terminal outcomes

`game.splash(title[, subtitle])` and `game.showLongText(text, DialogLayout.*)`
pause the authored startup script or the button callback that opened them.
The Linux host keeps the underlying scene visible and consumes input while
the dialog is open. A advances or dismisses either dialog. Down advances
long text and Up returns to the previous page. The dismissal press and its
release are consumed before gameplay receives another press. Long text
supports all six layouts, explicit newlines and the pinned word wrapping.
Use literal text with the pinned font’s ASCII, Latin-1 or Latin Extended-A glyphs.
Title and subtitle are limited to 160
characters each, and long text to 2,048 characters. Declare direct button
callback locals after a blocking dialog or put persistent state in a global
binding. A dialog inside a loop, conditional, procedure or periodic
callback is still refused at its source.

`game.setDialogTextColor`, `game.setDialogFrame` and `game.setDialogCursor`
configure subsequent long text dialogs. Splash uses the pinned splash frame
and white text, and shares the cursor. Custom frames are square with sides
divisible by three, up to 36 pixels. Custom cursors are at most 24 × 24.
The default font, art and all six layouts are checked against the pinned
PXT renderer at the fixture sample points. Splash marquee timing for long
titles and cursor animation between samples remain unqualified.

`game.gameOver(win)` and the older `game.over([win])` freeze the last
composited scene. The result panel appears after 400 ms and accepts a new
button press after 900 ms. That press restarts the Linux application.
A countdown or life reaching zero uses the same loss sequence when no
handler is registered.

The panel shows the current score when present and also shows the game's
best score on a scored win. `game.setGameOverScoringType` selects high
score, low score or no ranking. `game.setGameOverMessage` customizes the
result message. `game.setGameOverPlayable` selects an inline melody, tone,
song or supported sound effect and can loop it until restart. Pass
`null` to silence that outcome. `game.setGameOverSound` also accepts
the pinned melody presets. The default win and loss melodies play
automatically. Modern wins default to confetti and modern losses melt
the captured screen in 15 passes. `game.setGameOverEffect` selects an
admitted screen effect, including `effects.melt`, `effects.splatter`,
`effects.dissolve`, `effects.slash` and `effects.none`. Splatter stamps the
pinned seven masks onto the captured screen in 15 passes. Dissolve
erases seeded rectangle outlines in 15 passes spaced 100 ms apart.
Slash draws 12 seeded white strokes per pass, with 15 passes spaced
125 ms apart. The legacy
`game.over([win[, effect]])` uses its optional effect, or a static
background if it was omitted. An explicit `game.setGameOverEffect`
setting takes precedence over that legacy argument.

Previous-scene particles stop when the ending begins. Only their pixels
from the captured frame remain visible. Ending effects run in screen
coordinates, independent of the previous scene's camera.

Ranked wins save the best score across restarts and separate launches.
`info.highScore()` reads that record and returns zero before a record
exists. High-score and low-score modes compare against the same record,
as in MakeCode. Losses and unranked runs leave it alone.

Linux stores one score per authored game in the SDL preferences directory
under `Brickwright/Arcade`, using `$XDG_DATA_HOME` or the user's local data
directory. Moving or rebuilding an unchanged game retains its score.
Source or asset changes start a new score record. The runner locks and
replaces each record atomically so concurrent wins keep the better score.
If storage is unavailable, the best score remains available during the
session.

Use `info.player1` through `info.player4` to set, change and read scores
or register a score threshold. Scores for players 2 through 4 activate
the corner score banners. `showScore` and
`showPlayer` control the banner and marker separately. Hidden scores
still take part in the results.

The result panel shows up to four scores in player order. For a ranked
win, equal scores go to the lowest-numbered player. The winner's score
updates the saved best. `game.gameOverPlayerWin(player)` gives the
trophy to the selected player, even without a score, and leaves the
saved best unchanged. Win messages can use the SDK's winner tokens.
Player-specific input comes from the same numbered controllers described
in the controller section below.

Each player also supports `life()`, `hasLife()`, `setLife()`,
`changeLifeBy()`, `onLifeZero()` and the `showLife` property. A first
read starts that player at three lives. In multiplayer, reaching zero
clears the live value and fires the player's callback once. The HUD
continues to show zero while `hasLife()` returns false. Call `setLife()`
to revive the player. When several players reach zero in one frame,
callbacks run in player order. Register synchronous life-zero handlers at
startup. Hiding a life count leaves its callback active. An unhandled multiplayer elimination leaves the match running.
Player 1 retains the single-player automatic loss when the game uses
the single-player HUD.

Run the dedicated proofs with the SDL2 and pinned Chromium environment
used by the other replays:

```sh
node scripts/probes/arcade-linux-aot/verify-dialogs.mjs /tmp/arcade-linux-dialogs-proof
node scripts/probes/arcade-linux-aot/verify-ending.mjs /tmp/arcade-linux-ending-proof
node scripts/probes/arcade-linux-aot/verify-ending-effects.mjs /tmp/arcade-linux-ending-effects-proof
node scripts/probes/arcade-linux-aot/verify-persistent-scores.mjs /tmp/arcade-linux-scores-proof
node scripts/probes/arcade-linux-aot/verify-multiplayer-results.mjs /tmp/arcade-linux-multiplayer-proof
node scripts/probes/arcade-linux-aot/verify-player-lives.mjs /tmp/arcade-linux-player-lives-proof
```

## Periodic updates

The [timed fixture](../scripts/probes/arcade-linux-aot/timed-game.ts)
uses two `game.onUpdateInterval` callbacks and one button callback.
The probe accepts up to 64 authored sites and 64 active registrations
in the root scene. A period is a numeric expression in milliseconds.
It is evaluated once in the registering scope. A negative period skips
registration, a zero period fires once per frame, and positive fractional
periods retain their precision. Callbacks can use inline bodies or named
parameterless procedures. Inline callbacks can retain globals, namespace
state, and number, Boolean or Sprite bindings from a synchronous setup
procedure. Registrations from one call share captured bindings. Separate
calls keep independent bindings. Captured Sprite references remain
usable after destruction removes them from the scene. The runtime
releases captured state on exit or restart.

Registration takes effect when its statement runs, including inside
a setup procedure or another interval callback. Repeated calls create
independent deadlines. Capturing per-iteration locals or locals from a
suspending or inlined setup procedure is outside this subset.

Each registration fires on its first eligible update, then at most once
per frame. Due callbacks run in registration order before ordinary frame
updates. A late frame schedules the next update from the current time
and skips missed firings. The replay compares the first firing, repeated
registration, registration from a callback, and resuming a blocked
callback against pinned PXT.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-timed timed
node scripts/probes/arcade-linux-aot/verify-computed-intervals.mjs /tmp/brickwright-arcade-computed-intervals
node scripts/probes/arcade-linux-aot/verify-interval-captures.mjs /tmp/brickwright-arcade-interval-captures
```

The check compares seven complete SDL frames against pinned PXT, including
the movement caused by a Right press between periodic updates. A separate
native replay advances the clock by five seconds in one frame, then checks
both deadlines and confirms input still responds. The ordinary SDL loop
uses SDL's monotonic clock. For deterministic runs, `--probe DIR wait=150
right wait=200` advances the clock and sends input through SDL events. Each
action saves one frame in an existing output directory.

### Per-frame callbacks and the scene clock

The [frame update fixture](../scripts/probes/arcade-linux-aot/frame-update-game.ts)
uses two synchronous `game.onUpdate` callbacks and a periodic callback.
Periodic callbacks run first. Frame callbacks then run in registration order,
before camera update and rendering. `game.runtime()` reads the scene's
latest frame time, starting at zero. The SDL loop targets one frame per
20 ms and runs each callback once when a frame is late.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-frame-updates updates
```

The verifier samples between the pinned simulator's frame edges and checks
sprite poses and all 160 × 120 pixels. A separate five-second delay in the
Linux replay checks that missed frames and intervals do not fire in a burst.
The probe accepts up to eight synchronous, parameterless frame callbacks
registered at startup.


### Sprite image animation

`animation.runImageAnimation` accepts a named sprite and a literal array of
one to 32 inline or named images. Each frame fits within 64 × 64 pixels.
The interval defaults to 500 ms and looping is optional. Image frames advance
using elapsed scene time before `game.onUpdate`. A one-shot animation stops after its final frame interval and retains
the image it last displayed. A later image animation replaces the current one.
Use `animation.stopAnimation` with `ImageAnimation` or `All` to hold
the current image.

The [fixture](../scripts/probes/arcade-linux-aot/image-animation-game.ts)
checks a wider frame that preserves the sprite's top-left corner, a manual
image change between frames, stop and replacement, and destruction followed
by recreation. A delayed native replay checks that animation advances by
scene time across a late frame.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-image-animation animation
```


## Sprite lifetime and layering

The [lifetime fixture](../scripts/probes/arcade-linux-aot/lifetime-game.ts)
uses two named sprites and changes their order through destruction and
recreation. The host has eight fixed slots and 120 reusable slots shared
by additional named sprites and runtime spawns. Inline sprite artwork
can be up to 200 × 200 pixels. Live sprites draw in creation order at
each depth. Zero pixels show what is underneath, and odd image dimensions
retain Arcade's half-pixel center when the sprite starts at its default
position.

A mutable global sprite can start at `null`, receive a sprite or projectile
in a button or update handler, and later be assigned a fresh sprite or
`null`. Reassigning the variable leaves its former sprite in the scene.
Use `destroy()` to remove that sprite, or let its lifespan or offscreen
flag retire it. The standalone sprite and projectile creation calls use the
same pool. A recycled slot has a new generation, so a stale binding cannot
destroy or move its replacement. A stale position read or write reports
the authored location. `sprites.destroy(null)` and
`controller.moveSprite(null)` have no effect.

General sprite aliases and destruction effects require broader runtime
support. Tile contacts, wall hits and lifecycle callbacks still use
borrowed sprite arguments and refuse creation. A deferred sprite-overlap
callback can spawn or assign a pooled sprite while preserving both borrowed
arguments through the end of the callback.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-lifetime lifetime
```

The check compares six complete SDL frames, ordered sprite poses and
image dimensions with pinned PXT. It also checks two exact color samples
per frame, including the empty scene after both sprites are destroyed.
A native stress replay replaces a sprite 24 times and checks that every
replacement leaves exactly two live sprites and that the first and last
replacement draw the same pixels.

## Live kinds and projectiles

Use `sprite.kind()` to read the current kind and `sprite.setKind(kind)` to
change it. Overlap, wall and tile handlers follow the live kind. Sprite kind
names include the bundled kinds and top-level `SpriteKind.create()`
declarations. Creating a sprite without a kind leaves it unclassified.

Register `sprites.onCreated` and `sprites.onDestroyed` at startup. They run
synchronously in registration order and receive the participating sprite.
Creation callbacks run before the constructor returns its binding, so use the
callback argument to access the new sprite. Nested callbacks share their
caller's loop budget. `sprites.destroy(sprite)` removes a named sprite and
`sprites.destroyAllSpritesOfKind(kind)` uses a snapshot of kind membership.

Use `sprites.createProjectileFromSide`, `sprites.createProjectileFromSprite`
or `sprites.createProjectile` for named startup sprites or explicit slot
recreation. These projectiles use Arcade's screen-edge or origin-sprite
placement and auto-destroy offscreen or at a wall. Arbitrary spawning from
inside callbacks still needs dynamic sprite bindings.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/arcade-live-kinds spriteLifecycle
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/arcade-projectiles projectiles
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/arcade-live-tile-kind tilesAfterKindChange
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/arcade-live-wall-kind wallsAfterKindChange
```

## Sprite image changes and overlap

The [collision fixture](../scripts/probes/arcade-linux-aot/collision-game.ts)
uses `setImage` with literal images and the Boolean query
`sprite.overlapsWith(otherSprite)`. Replacing a literal image preserves
the sprite's top-left position and drawing order. The new image can have
different dimensions within the sprite image limit. The overlap query first
compares opaque bounds at full coordinate precision and then checks image
pixels using the truncated relative offset, as pinned MakeCode Arcade does.

The overlap query compares two live named sprites. A sprite compared with
itself, an entirely transparent sprite, or a destroyed sprite gives false.
The query uses game coordinates, including when both sprites lie beyond the
visible screen.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-collision collision
```

The check compares nine SDL frames with pinned PXT, including the Boolean
result rendered as an indicator. The sequence exercises overlapping
bounding boxes with disjoint opaque pixels, resizing, half-pixel
separation, an empty image, and overlap outside the visible screen. It
also verifies that an image update cannot bring a destroyed sprite back.

## Sprite overlap events

The [overlap fixture](../scripts/probes/arcade-linux-aot/overlap-game.ts)
uses a top-level `sprites.onOverlap(kindA, kindB, handler)` registration.
The probe accepts up to 16 registrations. A registration can match several
sprites of a kind, two sprites of the same kind, or a kind with no members
at registration time. Multiple registrations can observe the same pair. The arguments follow each registration's kind
order, and handlers for the same pair run in registration order.
Callbacks can update values, modify or destroy the participating sprites,
and create new pooled sprites. Borrowed callback parameters cannot be
reassigned. Authored procedures run with the same sprite-effect
restrictions as the calling handler. A supported pause or dialog can
suspend a deferred overlap handler while preserving its sprite bindings.

The host checks contact after each movement substep, so a pair that
touches and separates within one frame can still trigger the callback.
Only the first contact for each pair queues its handlers for that frame.
When multiple pairs touch in the same substep, the probe follows the
pinned Arcade spatial bucket traversal order. The host runs periodic
callbacks, draws the frame, and dispatches the queued handlers. The
receipt records the sprites after dispatch and the pixels drawn before
it. If an interval or a preceding handler destroys, replaces, or ghosts
either participant, any pending callbacks involving that sprite are
discarded. A new contact is checked on the next frame.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-events events
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-phase phase
```

The events fixture compares nine frames through repeated contact, removal
and recreation. The [phase fixture](../scripts/probes/arcade-linux-aot/overlap-phase-game.ts)
compares three frames when an interval replaces the overlapping sprite
before dispatch. The [moving fixture](../scripts/probes/arcade-linux-aot/moving-overlap-game.ts)
checks two sprites that cross between frames, a ghosted crossing, and a
later callback that destroys one of the moving sprites. The fixtures
check sprite positions and exact pixels against pinned PXT.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-moving-overlap movingOverlap
```

The [registration fixture](../scripts/probes/arcade-linux-aot/overlap-registrations-game.ts)
checks simultaneous pairs, reversed kind arguments, and cancellation
of a pending callback when an earlier handler destroys its sprite.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-overlap-registrations overlapRegistrations
```

## Backdrops, layers and sprite flags

The [composition fixture](../scripts/probes/arcade-linux-aot/compositor-game.ts)
uses `scene.setBackgroundImage` with literal images up to 160 × 120.
The image starts at the top-left and draws over `scene.setBackgroundColor`.
Palette index zero lets the background color show through.
`scene.setBackgroundImage(null)` removes the image. Both background
calls are available during initialization and in callbacks.

Assign a signed integer to `sprite.z` to change the sprite's drawing
layer. Lower layers draw first and sprites in the same layer draw in
creation order. The order used to check contact remains tied to sprite
creation. `sprite.setFlag` accepts a Boolean expression for two flags.
`Invisible` hides the sprite while retaining its overlap behavior.
`GhostThroughSprites` stops overlap queries and events while the sprite
can still render.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-compositor compositor
```

The check compares seven SDL frames with pinned PXT, including equal-layer
ties, ordered sprite properties, visibility, ghost flags, and background
transparency, replacement and removal.

## Camera and parallax

The [camera fixture](../scripts/probes/arcade-linux-aot/camera-game.ts)
uses `scene.centerCameraAt(x, y)` with integer coordinates and
`scene.cameraFollowSprite(sprite)` with a named sprite. Centering manually
stops following. Passing `null` to `cameraFollowSprite` keeps the
current camera position and stops following. Replacing a followed sprite
keeps the previous sprite's last position until another target is selected.

`SpriteFlag.RelativeToCamera` keeps a sprite in screen coordinates and
excludes it from sprite overlap checks. Regular sprites continue to use
world coordinates for movement and contact. The frame receipt reports the
camera's rendered left and top offsets.

Register up to four `scene.addBackgroundLayer` images at startup. Each
uses a literal image up to 160 × 120, an optional integer distance, and a
built-in alignment. The renderer draws layers from far to near and follows
pinned Arcade's distance rounding, wrapping, and opaque drawing rules.
The ordinary backdrop remains fixed behind the parallax layers.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-camera camera
```

The check compares eight camera frames with pinned PXT, including
manual centering, odd-sized follow targets, a fixed HUD, and replacing
the followed sprite before selecting it again. A separate four-frame
replay checks the other alignments and detaching at a fractional
parallax offset.

## Literal tilemaps

The [tilemap fixture](../scripts/probes/arcade-linux-aot/tilemap-game.ts)
uses `tiles.setCurrentTilemap` with literal `tiles.createTilemap` data.
Declare reusable maps with `const` or construct a map in the call.
The hexadecimal buffer begins with little-endian 16-bit width and height,
then holds one tile index for each cell in row order. The wall-mask image
matches the map dimensions and uses palette index 2 for solid walls.
Palette index zero leaves a cell open. Up to eight maps
can be declared. An inline or project map supports up to 256 tiles on
either axis, 16,384 cells total, and 256 tile images. The four built-in
tile sizes are 4, 8, 16, and 32 pixels.
Tile images may be smaller than their cells.

The dedicated replay exercises reassignment, projectile expiry, overlapping
spawned sprites, controller registration, a 128-column JRES map with tile
index 255 and a 128-row inline map. It also checks the pool's capacity and
stale-reference diagnostics.

```sh
node scripts/probes/arcade-linux-aot/verify-spawn-and-maps.mjs /tmp/arcade-spawn-and-maps
```

The map draws over the background and beneath sprites on layers above
`-1`. Sprites on layer `-1` draw in creation order relative to the
tilemap renderer. Tile pixel zero is transparent. Camera centering and
sprite following clamp to the current map. Replacing a map keeps a
manually parked camera at its current position until the next camera
command. To place a sprite, pass a named sprite and a
`tiles.getTileLocation(column, row)` call to `tiles.placeOnTile`.
Arcade centers the sprite at that location using the current tile size.
Pass `null` to `tiles.setCurrentTilemap` to remove the map.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-tilemap tilemap
```

The check compares six SDL frames with pinned PXT through a map swap,
removal, and return to the original map. It also checks camera limits,
the fixed HUD, and sprite ordering around the map layer. A four-frame
boundary replay covers the smallest and largest tile sizes, tile zero
outside the map edge, and manual camera repositioning after a map swap.

## Computed sprite coordinates

Pass integer or fractional values to `sprite.setPosition(x, y)`. Change one
axis with `=`, `+=` or `-=`. Positions are in world coordinates and may be
outside the viewport. An axis assignment preserves the other axis, including
its fractional position after an image resize. `sprite.width` and
`sprite.height` read the current image dimensions.

A sprite coordinate can flow through initialized `let` or `const` bindings,
including a binding initialized to zero and assigned later. The compiler
preserves the fractional value in arithmetic, comparisons and `Math.abs`.
`Math.sqrt`, `Math.sin`, `Math.cos` and `Math.atan2` also produce fractional
numeric values. Program-level numeric bindings, local values and
procedure signatures carry fractional values when a supported call,
return or assignment can supply them. Calls can mix integer and fractional
arguments, including through nested procedures. Integer-only signatures
keep checked 32-bit arithmetic. Use `Math.floor`, `Math.ceil`, `Math.round`
or `| 0` before passing a fractional value to an integer-only API. Movement
checks the guarded fixed-point range before changing sprite state.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-coordinates coordinates
```

The [fixture](../scripts/probes/arcade-linux-aot/coordinate-game.ts) compares
negative centers, resizing, single-axis motion and camera offsets at negative
and off-screen world positions. The verifier also runs invalid absolute
positions, axis assignments and a subtractive move with a signed-limit
operand against the native coordinate guard.


## Sprite velocity

Use `sprite.setVelocity(vx, vy)` or assign `sprite.vx` and `sprite.vy`
in pixels per second. Fractional velocities use the same fixed-point
conversion as inline coordinate expressions. A nonfinite velocity from
a zero-duration calculation becomes zero on that axis, as in pinned PXT.
Physics updates positions before authored frame callbacks and retains the
Arcade Fx8 precision of 1/256 pixel. The step uses the Arcade speed limit
of 500 pixels per second per axis and caps elapsed physics time at 100 ms.

Velocity can cross an open tilemap or stop at a wall. Wall contact stops
the blocked axis and lets the other axis continue. The wall callback can
inspect the incoming velocity. Change velocity from a frame, input or
deferred sprite overlap callback.

The [fixture](../scripts/probes/arcade-linux-aot/velocity-game.ts) reads and
reverses horizontal speed, changes both axes, then stops the sprite. Its late
frame replay checks the elapsed-time cap and rejects values outside the
guarded fixed-point range.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-velocity velocity
```


The three projectile constructors accept fractional launch components,
including a launch aimed with `atan2`, `sin` and `cos`. The pinned replays
cover signed sprite movement, stored components, a rounded result, and
zero-over-zero and nonzero-over-zero velocities. They also cover launches
from a sprite, from the edge and with an explicit kind and origin.

```sh
node scripts/probes/arcade-linux-aot/verify-fractional-motion.mjs /tmp/brickwright-arcade-aot-fractional-motion
```

The procedure replay qualifies mixed calls, named and inferred return
types, left-to-right argument evaluation, parameter mutation and retained
fractional arguments across a pause. The pause replay compares stable
checkpoints before and after the callbacks resume.

```sh
node scripts/probes/arcade-linux-aot/verify-fractional-procedures.mjs /tmp/brickwright-arcade-aot-fractional-procedures
```

### Held-button sprite movement

`controller.moveSprite(sprite, vx, vy)` applies the player-one direction
buttons before physics. Both speeds default to 100 pixels per second. A zero
speed leaves that axis available to authored movement. Opposing directions
cancel. Diagonal movement uses Arcade's fixed-point normalization and the
same wall response as other sprite velocity.

Use `Math.floor(sprite.vx)`, `Math.ceil(sprite.vx)`, or
`Math.round(sprite.vx)` to read fractional speed in an integer expression.
The same projections work for `vy`. An unrounded read is available when the
velocity is an integer.

The [fixture](../scripts/probes/arcade-linux-aot/controller-movement-game.ts)
uses a wall, opposing buttons, diagonal movement, keyboard and virtual
gamepad input, and re-enables steering after disabling both axes. Probe
inputs such as `+right@20` hold a direction and advance the clock by
20 milliseconds in the same frame. Use `pad:+right@20` for the virtual
gamepad.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-steering steering
```


### Velocity on tilemaps

The [wall fixture](../scripts/probes/arcade-linux-aot/velocity-walls-game.ts)
checks a diagonal wall hit, motion along the free axis, continued movement
after the passage opens, collection during a physics substep and a final
floor hit. The wall callback reads the incoming speed. The frame callback
sees the stopped axis and can safely change speed for the next update.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-velocity-walls velocityWalls
```


### Sprite acceleration and friction

Assign integer values to `ax` and `ay` for acceleration or to `fx` and
`fy` for friction. The same properties read back the configured rates.
Acceleration takes precedence over friction per axis. Friction slows
either direction to zero, and assigning negative friction sets it to zero.
The SDL host carries the same Fx8 movement through tile collisions and
controller steering. Rates are bounded to 83,886 pixels/s² in magnitude.

The [fixture](../scripts/probes/arcade-linux-aot/acceleration-game.ts)
checks motion from rest, braking through the final substep, direction
changes, the speed cap, a tile-wall bounce and a held controller button.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-acceleration acceleration
```


### Screen containment, bounce and cleanup

Use `setStayInScreen(true)` or `SpriteFlag.StayInScreen` to constrain the
sprite's hitbox to the viewport during physics. In a scene without a tilemap,
`setBounceOnWall(true)` or `SpriteFlag.BounceOnWall` reflects velocity at a
screen edge and uses the rest of the substep.

`SpriteFlag.AutoDestroy` removes a sprite once its full image leaves the
viewport. The cleanup runs after authored frame callbacks and the camera
update. A sprite flagged as relative to the camera uses screen coordinates.

The [fixture](../scripts/probes/arcade-linux-aot/screen-edges-game.ts)
checks a sprite with transparent edges, a bounce with fractional movement
remaining, a camera pan and separate world- and screen-space cleanup.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-screen-edges screenEdges
```


### Tilemap wall bounce and destruction

With a tilemap, `setBounceOnWall(true)` and `SpriteFlag.BounceOnWall` reflect
velocity on the axis that runs into a solid tile. `SpriteFlag.DestroyOnWall`
removes the sprite at impact and takes precedence over bounce. Wall-hit
handlers see the incoming velocity before either response. A sprite flagged
with `GhostThroughWalls` passes through solid tiles without either response.

The [fixture](../scripts/probes/arcade-linux-aot/tile-wall-response-game.ts)
checks horizontal and vertical impacts at substep speeds. It also checks a
projectile with both response flags and a ghost crossing the same barrier.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-tile-wall-response tileWallResponse
```


## Project image galleries

Build a MakeCode Arcade project by passing its manifest.

```sh
node scripts/probes/arcade-linux-aot/build.mjs /path/to/project/pxt.json /tmp/my-arcade-aot
```

The manifest declares `main.ts`, the project's `*.g.jres` artwork, and
the bundled dependencies it needs. The Linux probe accepts `device`, `animation` and `controller`. The compiler resolves `assets.image`
templates by the image's factory name or display name. Use them directly
in sprite and background calls, in animation frames, or as image
constants. The same size and palette rules apply as for `img` literals.
A missing image reports the source location.

Projects can declare several root TypeScript files in the shared Arcade
script scope. Helper scripts run in manifest order before `main.ts`, as
they do in MakeCode. Error messages identify the original file and line. This route covers
the supported Arcade TypeScript subset and its bundled dependencies.

When a project includes a MakeCode-generated `*.g.ts` companion, the
builder regenerates the source from the paired `*.g.jres` with pinned PXT
and checks its tokens and compiler annotations. Pinned MakeCode generates
tile companions for galleries containing only tile artwork as well as
galleries containing maps. Linux can use their named tiles and registered
`assets.tile` entries as sprite or background artwork.

Some old Arcade exports declare only the transparent 16 × 16 tile and
omit the factory. The validator accepts that specific generated form and
keeps the fixed image member available. Tagged lookup still follows the
factories registered by the project. Stale declarations, changed aliases
and handwritten code in generated companions report the affected file.

Install the integrated, pinned MakeCode runtime for the companion check.
Standalone `build.mjs game.ts` accepts inline artwork without that runtime.

The [fixture](../scripts/probes/arcade-linux-aot/project-images/pxt.json)
uses asymmetric transparent artwork from a real image gallery. The replay
compares its sprites, animation and backdrop against pinned PXT and records
a hash for every project file.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-project-images projectImages
```


## Project animation galleries

Use `assets.animation` directly in `animation.runImageAnimation`, or
assign the template to a top-level `const` and pass that name as the
frame array. The compiler resolves MakeCode's factory name or display
name from the project's `*.g.jres` files. Gallery animations can contain
up to 64 frames, each up to 64 × 64 pixels.

The template supplies the frames. Playback uses the interval in the
`animation.runImageAnimation` call, with the Arcade default of 500 ms
when the interval is omitted or zero. Sprites that use the same gallery
animation keep their own playback position, timing and loop settings.

The [fixture](../scripts/probes/arcade-linux-aot/project-animations/pxt.json)
uses a gallery animation by display name and factory name. Its replay
checks independent timing, a stop and restart, a one-shot ending,
and default cadence.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-project-animations projectAnimations
```


## Project tilemaps and tiles

Include `tilemap.g.jres` in the project manifest alongside `main.ts`.
Use a `tilemap` tagged template with the map's display name or ID. The
compiler reads the cells, wall mask, and tileset from the gallery. The
tileset can use project tiles and images from the pinned Arcade catalog.
Use an `assets.tile` template to refer to a project tile by name, including
when replacing a tile at runtime.

A top-level `const` assigned a map template keeps its edited cells and
walls when you leave and re-enter it. An inline template in
`tiles.setCurrentTilemap` or `tiles.setTilemap` loads a fresh copy each
time. The same map dimensions and tile sizes apply as for inline maps.

The [fixture](../scripts/probes/arcade-linux-aot/project-tilemaps/pxt.json)
loads project and built-in terrain, opens a wall, switches levels, then
re-enters both the edited map and a fresh copy.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-project-tilemaps projectTilemaps
```


## Project gameplay helpers

Use a direct `myTiles` member from a loaded project gallery, or a built-in
`sprites` artwork reference from the pinned Arcade catalog. Both can
initialize a constant or appear directly in an image-taking operation.

A tile location exposes its current-map pixel center as `x` and `y`.
Use `getNeighboringLocation(CollisionDirection.Right)` and the other
cardinal directions to navigate from a location. Use
`sprite.tilemapLocation()` to find the cell containing the sprite's center.
`tiles.placeOnRandomTile(sprite, image)` chooses a matching cell on the
current map. A sprite stays put when the map has no matching tile.

`scene.cameraProperty` reads the camera center or an edge of the logical
viewport. The older `scene.cameraLeft()` and `scene.cameraTop()` calls
read the rendered offsets, including shake. Assign a duration in
milliseconds to `sprite.lifespan` to remove it when the countdown expires.

The [combined fixture](../scripts/probes/arcade-linux-aot/project-gameplay-batch/pxt.json)
uses two authored files, verified image and tile companions, both kinds
of artwork references, tile navigation, randomized placement, a camera
query and two independently expiring sprites.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-gameplay-batch projectGameplayBatch
```


## Sprite and tile queries

`scene.screenWidth()` and `scene.screenHeight()` return the active viewport
dimensions. Sprite `left`, `right`, `top` and `bottom` can be read or assigned.
Use `Math.floor`, `Math.ceil` or `Math.round` when an edge can be fractional.
The probe also reads sprite `z` and the remaining lifespan of a sprite with a
finite lifespan.

Sprite creation, `setKind`, and sprite and tile event registration
agree on the numeric value of a declared enum member. Two members
with the same value share the same kind, including value zero.

Use `sprites.allOfKind(kind).length` to count live sprites of a kind.
`sprites.destroyAllSpritesOfKind(kind)` destroys those sprites without effects.
`tiles.getTilesByType(image).length` counts matching cells in the current map.
These two count expressions operate directly on the sprite or tile state.
`tiles.getRandomTileByType(image)` returns a location usable with the existing
location operations, or a null location when there are no matches.

`randint` and `Math.randomRange` use the shared seeded random stream with
inclusive integer bounds. Reversed bounds are sorted and equal bounds return
without advancing the stream. Supported expressions evaluate random draws in
authored left-to-right order, including arithmetic, comparisons, nested
random bounds, procedure calls, motion, projectiles and tile coordinates.
Boolean short-circuiting and conditional expressions still skip untaken
branches. Camera and tile state reads can occur in the same expression as a
draw. `scene.setBackgroundColor` accepts calculated integers from 0 to 15 and
`scene.backgroundColor()` reads the current palette index.

Run the seeded replay against pinned MakeCode and select two C compilers if
both are installed:

```sh
BW_ARCADE_EVALUATION_COMPILERS=gcc,clang node scripts/probes/arcade-linux-aot/verify-evaluation.mjs /tmp/arcade-evaluation
```

Run the fixture against the pinned MakeCode Arcade simulator on Linux to
check the sprite poses and full RGB frames.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-sprite-tile-queries spriteTileQueries
```

## Named image constants

The Linux compiler accepts a top-level `const` assigned a literal `img`,
or an `export const` image inside a named namespace such as `myTiles`.
Reference the image by name in sprite creation and image changes,
backgrounds and parallax layers, tilesets, and tile writes and comparisons.
Size checks use the consuming API's dimensions. Named literal images,
inline sprite images and project sprite assets can be up to 200 × 200
pixels when used by sprites. Backdrops can be up to 160 × 160 pixels
and parallax layers can be up to 160 × 120 pixels.

The [fixture](../scripts/probes/arcade-linux-aot/named-images-game.ts)
uses a named background, sprite, and tileset and compares live tile editing
with pinned MakeCode Arcade. This subset covers immutable image constants
declared in the authored TypeScript.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-named-images namedImages
```


## Sprite image references

`sprite.image` provides an `Image` value for ordinary, managed and
captured Sprite bindings. Taking the image keeps it available after
`setImage` or sprite destruction while a live binding still refers to
the image. Mutating shared artwork updates the opaque bounds of each
sprite that still uses it. `clone()` creates an independent image.
`replace(from, to)` changes every occurrence of the source palette index.
`drawImage` clears its clipped destination rectangle before drawing.
`drawTransparentImage` preserves the destination at transparent pixels.
Both match MakeCode's row order when the source and destination share
the same image.
`flipX()` and `flipY()` edit the bitmap in place and refresh sprite
collision bounds. `drawRect(x, y, width, height, color)` clips outline
edges to the image and follows MakeCode's endpoint calculation for
negative dimensions and one-pixel sides.

When a project uses `sprite.image`, the compiler materializes authored
artwork in the bounded image heap. Named image bindings retain their
shared image. Each evaluation of an inline literal or direct gallery
lookup yields an independent image. Existing runtime Image values
keep their identity when assigned to a sprite. An expired Sprite
binding reports an authored diagnostic when read.

```sh
node scripts/probes/arcade-linux-aot/verify-sprite-images.mjs /tmp/arcade-sprite-images
node scripts/probes/arcade-linux-aot/verify-image-flips-outlines.mjs /tmp/arcade-flips-outlines
```

## Packed image literals and procedure parameters

`image.ofBuffer(hex…)` accepts literal packed Arcade artwork. The Linux
compiler reads legacy `E1` and `E4` headers and current `87` headers
for 1-bit and 4-bit art through the same column decoder as gallery assets.
Palette index zero is transparent. Partial bytes and column padding never
become pixels. Use contiguous byte pairs for legacy headers. Current headers
also accept spaces and dots between byte pairs. The compiler reports the
authored location for malformed literals, unsupported headers, incorrect
payload sizes, or images larger than the consuming API allows. The
result follows the existing read-only image constant rules. Call
`.clone()` before editing its pixels.

A typed procedure parameter can share a global variable's name. Reads,
writes and nested blocks in the procedure use the parameter's own
binding. The caller retains the global value. Duplicate parameter names
still report an error at the second declaration.

The replay compares packed images, transparency, clone edits and
repeated procedure calls against the pinned MakeCode Arcade simulator.

```sh
node scripts/probes/arcade-linux-aot/verify-packed-images-and-scope.mjs /tmp/brickwright-arcade-aot-packed-scope
```

## Live tile and wall edits

Pass a stored location or `tiles.getTileLocation(column, row)` to `tiles.setTileAt`,
`tiles.setWallAt`, `tiles.tileAtLocationEquals`, and
`tiles.tileAtLocationIsWall`. Use a literal `img` or a named image constant for image edits and
comparisons. Arcade matches images by dimensions and pixel content. Each
declared map retains its edited cells, walls and tileset when another map
becomes active. Image and collision state can be edited independently.

The [fixture](../scripts/probes/arcade-linux-aot/tile-edit-game.ts) blocks the
player at a closed gate, changes the image and removes the wall, then passes
through the gate. It also checks map switches, a wall added to an initially
empty mask, and out-of-map queries. The native stress replay fills all 256
tile slots and checks the boundary and reuse of a registered image.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-tile-edits tileEdits
```

Schedule tile writes outside synchronous wall-hit callbacks, where collision
processing is still in progress.


## Camera shake

Call `scene.cameraShake(amplitude, duration)` with an integer pixel
amplitude and a duration in milliseconds. The defaults are 4 pixels
and 500 milliseconds. A new shake replaces the active one. A
nonpositive amplitude or duration cancels it. The shake applies to
world sprites, the tilemap and parallax layers. Screen-relative sprites
stay in place, and physics continues to use the logical camera bounds.

The [fixture](../scripts/probes/arcade-linux-aot/camera-shake-game.ts)
uses a seeded replay to compare exact offsets and pixels with pinned
Arcade through damping, expiry, replacement and cancellation. The
interactive Linux executable seeds the shake stream when it starts.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-camera-shake cameraShake
```


## Stored tile locations

Save a `tiles.Location` in a `let` or `const`, assign it to another
location variable, or pass it to a synchronous procedure. Wall-hit and
tile-overlap callbacks can save the location they receive. Read
`column` and `row` as integers, and check optional locations with
`=== null` or `!== null`.

A stored location keeps its column and row across a map switch. Tile
queries, edits and sprite placement use those coordinates on the current
map. Before any tilemap is installed, `tiles.getTileLocation` returns
`null`. Queries on a null location return false and edits or placement
have no effect. Reading a field of a null location stops with a source
line diagnostic.

The [fixture](../scripts/probes/arcade-linux-aot/stored-tile-locations-game.ts)
saves a pickup location, switches to a map with a smaller tile size, and
uses the stored value to edit and place a sprite on the new map.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-stored-tile-locations storedLocations
```


## Tile overlap events

Register up to 16 synchronous `scene.onOverlapTile(kind, image, handler)`
callbacks. Each receives whichever live sprite of the registered kind
touches the matching tile. Use a literal or named image for the tile. The
handler can read `location.column` and `location.row` and pass the location
directly to tile queries and edits. The host selects handlers for a
location before invoking them in registration order. Replacing the tile
during the first handler leaves the rest of that contact's handlers
selected and prevents another pickup from the old tile. Schedule sprite
movement, destruction and map changes outside this callback.

The [fixture](../scripts/probes/arcade-linux-aot/tile-contact-game.ts)
collects two coins while moving. It restores a coin under a stationary
sprite, verifies that `GhostThroughTiles` suppresses contact, then collects
it when the flag clears. `GhostThroughWalls` lets the sprite collect a tile
behind a wall. The score marker confirms the contact effects before drawing.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-tile-contact tileContact
```

The [registration fixture](../scripts/probes/arcade-linux-aot/tile-registrations-game.ts)
checks two players collecting different coins, another sprite kind
triggering its own handler, two handlers seeing the same contact after an
edit, and a ghosted sprite leaving a coin in place.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-tile-registrations tileRegistrations
```


## Walls and hit callbacks

The [wall fixture](../scripts/probes/arcade-linux-aot/wall-game.ts) moves a
sprite with a transparent border into a wall. Movement uses the opaque
bounds. As in pinned Arcade, authored moves that round to at most four
pixels per axis check the leading edge for a wall. A larger position change
checks and resolves clipping at its destination. It can cross walls
between those positions. Map edges are solid.

Set `SpriteFlag.GhostThroughWalls` to let a sprite pass walls. This flag
is independent of sprite-to-sprite overlap. Register up to 16 synchronous
`scene.onHitWall` handlers. Each receives the sprite of the registered
kind that hit the wall and a location with integer `column` and `row`
fields. Handlers for a hit run in registration order. A handler can read
the pre-impact velocity, apply visual effects, or destroy the sprite.
Destroying it ends later contacts while leaving the remaining handlers for
the current hit eligible. Movement and map changes happen outside the
callback. Touching several cells with the same tile index gives one hit
for that tile index on the checked axis.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-walls walls
```

The [wall registration fixture](../scripts/probes/arcade-linux-aot/wall-registrations-game.ts)
checks separate impacts by sprites of the same kind, handler order,
callback effects after destruction, and a sprite that ghosts through
the same wall.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-wall-registrations wallRegistrations
```

Ten frames compare blocked movement, hit colors, ghosting, and large jumps
with pinned PXT. Another three frames check deduplication by tile index,
callback order and the wall at the map edge.

Installable platform packages remain roadmap work.


## Controller edges and held state

The [controller fixture](../scripts/probes/arcade-linux-aot/controller-game.ts)
uses all six buttons. Up and B register release callbacks, and B moves the
sprite a different distance when Up is held. The fixture checks released
state from the B release handler. Idle time, a repeated down edge and an
unmatched up edge leave the sprite in place.

```sh
node scripts/probes/arcade-linux-aot/verify.mjs /tmp/brickwright-arcade-aot-controller controller
```

The verifier compares Linux SDL frames and sprite poses with pinned PXT and
checks the expected positions from the authored handlers. Unsupported
controller events, duplicate registrations and invalid replay buttons produce
diagnostics.

The Linux runner accepts up to four SDL-mapped gamepads. The first
available slot takes a newly connected gamepad. Connected gamepads retain
their slots when another is unplugged. Use the directional pad or left
stick and the A and B face buttons. The stick sends digital directions
with separate press and release thresholds. The keyboard shares Player
1's slot. Releasing one input source keeps a button pressed if another
source still holds it. Losing window focus clears keyboard state.

`controller.player1` through `controller.player4` support button reads,
Pressed and Released handlers, connection callbacks, and sprite control
with `moveSprite` and `stopControllingSprite`. Named buttons also support
Repeated handlers with the pinned MakeCode defaults of 500 ms delay and
30 ms interval. Each player's controls time repeats independently. The
repeat replay covers a short tap, staged holds, release, and re-press
through the named-button and `onButtonEvent` entry points. Simultaneous
repeats notify `anyButton` before running the named callbacks. Custom
repeat timings remain outside the native profile. Multiple players can steer
the same sprite in player order. Player 1 dismisses shared dialogs. Any
player can request a restart from the result panel.

The headless verifier runs SDL virtual gamepads through the same input
handler as physical devices. Use `pad:` or `pad1:` for Player 1, and
`pad2:` through `pad4:` for other players. Commands such as
`pad3:+right@20`, `pad3:x=18000@20` and `pad3:disconnect` exercise
button edges, analog axes and hotplug.

```sh
node scripts/probes/arcade-linux-aot/verify-player-controllers.mjs /tmp/arcade-linux-player-controls-proof
node scripts/probes/arcade-linux-aot/verify-controller-repeats.mjs /tmp/arcade-controller-repeat-proof
```
