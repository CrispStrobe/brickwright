# Linux Arcade tile-overlap dialogs

A top-level `game.splash` or `game.showLongText` in
`scene.onOverlapTile` suspends the native callback until the dialog is
dismissed and its continuation is due. The continuation retains the
sprite generation and tile coordinates. Other handlers already selected
for the same location run in dispatch order after the continuation.
The parent physics and frame callbacks stop while the tile dialog owns
the display.

## Verification

- The tile-dialog replay compares complete RGB frames and sprite poses
  with the pinned PXT simulator. The fixture dismisses consecutive
  dialogs, reads the saved sprite position, edits the original tile and
  executes a second handler that had already matched that location.
- The unmodified Cycle 112 archive `chujiamo/maze1` ran through its
  original Japanese startup dialog and the lava collision. Five sampled
  RGB frames matched PXT, including four while the lava splash was
  active. The native trace separately asserts that the game-over state
  starts after the second dismissal. Terminal game-over pixels were
  outside the comparison.
- The 17-project dialog cohort has 15 native smoke passes, including
  the maze. All 14 previous smoke results stayed identical.
- The native probe suite passed 159 tests.

Replay with `node scripts/probes/arcade-linux-aot/verify-tile-dialogs.mjs
<new-output-directory>`. Receipts live in
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-15-arcade-tile-dialog/`.

## Resuming the interrupted frame

The native host now keeps the remaining tile contacts, sprite cursor and
substep when a dialog interrupts the physics frame. It finishes the old
frame before starting the restored scene's next zero-delta frame. A
configured screen-edge move can also suspend between its horizontal and
vertical corrections.

The moving-contact replay covers one sprite touching two different tiles
and a second moving sprite waiting for its turn in the same substep. It
compares complete RGB frames and sprite poses across the dialog, the
completion of the interrupted frame and the restarted scene.

## Explicit moves from resumable callbacks

Controller callbacks and background fibers can preserve their program
counter and local variables when a direct coordinate assignment,
`setPosition`, or tile placement opens a tile-overlap dialog. The
callback resumes after the tile handlers for that move complete, so
subsequent source statements run once with the original locals. A
regular dialog in the same resumable callback can also wait with those
locals intact. Tile callback restrictions continue to apply after
dismissal, including the guard against destroying sprites.

The headless replay is
`node scripts/probes/arcade-linux-aot/verify-callback-tile-dialogs.mjs
<new-output-directory>`.

## Frame callbacks

A move from `game.onUpdate` or `game.onUpdateInterval` can now
suspend the current frame when a tile dialog opens. The frame retains
its callback position and local values. After dismissal it finishes
the callback, runs the remaining frame callbacks in order and presents
the frame before starting the restored scene's next zero-delta frame.
An explicit dialog in either frame callback follows the same sequence.

The headless replay is
`node scripts/probes/arcade-linux-aot/verify-frame-tile-dialogs.mjs
<new-output-directory>`. It compares the tile-triggered update,
tile-triggered interval and direct-dialog cases with pinned PXT.

## Startup moves and authored procedures

A top-level startup move made after a modal tile handler is registered
can wait for the handler and the remaining tile contacts. Subsequent
initializers and registrations run once after the move returns.
A normal move resumes initialization immediately.

An authored procedure that moves a sprite can suspend inside a
resumable callback. Its typed arguments are evaluated once, in source
order. Each call site retains its own parameters and local values
until the move returns. The caller continues only after the remaining
procedure statements finish.

The headless replay is
`node scripts/probes/arcade-linux-aot/verify-startup-procedure-dialogs.mjs
<new-output-directory>`. It compares startup moves and procedure calls
from both controller and frame callbacks with pinned PXT.

## Startup control flow

Startup loops and branches can wait for a tile dialog at a move and
continue the same iteration after dismissal. Startup can call an
authored procedure directly or from inside those blocks, including
procedures declared later in the source. The next startup segment runs
only after the block or procedure finishes. Loop counters, parameters
and locals stay with the suspended invocation.

The startup replay covers a loop containing a conditional move, a
procedure called directly during startup and a procedure called from a
startup branch followed by a top-level pause.

## Explicit waits in startup blocks

Startup loops and branches can call `pause`, `pauseUntil`,
`game.splash` and `game.showLongText` in place. A wait resumes at its
authored statement with the block's local values intact. Conditional
predicates can read startup locals and use the same test and timeout
schedule as top-level `pauseUntil`. Earlier registrations can supply
input while a startup condition is waiting.

The headless replay is
`node scripts/probes/arcade-linux-aot/verify-startup-nested-waits.mjs
<new-output-directory>`. It covers a timed wait in a loop, two
consecutive dialogs in a branch and conditional waits that resolve
through input, timeout and an already-true predicate.

## Blocking music in resumable scripts

Blocking score playback can suspend a startup block, background script
or controller callback. The native mixer keeps the waiting invocation
with its voice, so simultaneous scores resume their own callers and
keep the callers' locals. Stopping playback silences the mixer
immediately. A stopped melody waits through its queued notes, and
a tone's caller keeps its original duration. A controller callback can wait for a tile dialog
and then wait for a score before continuing.

The headless replay is
`node scripts/probes/arcade-linux-aot/verify-resumable-music.mjs
<new-output-directory>`. It covers a startup loop, independent
background waits, a tile-dialog-and-music sequence and two music waits
interrupted by one stop.

## Blocking music in frame callbacks

An update or interval callback can wait for a score, preserve its locals
and complete the same frame when playback releases it. The display
holds the last presented frame while independent controller and
background scripts can still run. A frame callback can open a dialog
after its music wait and finish the frame after dismissal.

The headless replay is
`node scripts/probes/arcade-linux-aot/verify-frame-music.mjs
<new-output-directory>`. It compares update and interval callbacks,
music followed by a dialog, and a frame wait with independent input
and background activity against pinned PXT.

## Music completing beneath a dialog

A score can finish in a background script, controller handler or frame
callback while another callback owns a dialog. Local arithmetic and
plain sprite position changes can continue, and the dialog redraws the
updated parent scene below its overlay. A parent frame that finishes
this way does its remaining frame work while the dialog owns
presentation. The restored worker can start on dismissal.

The headless replay is
`node scripts/probes/arcade-linux-aot/verify-music-dialog-overlap.mjs
<new-output-directory>`. It checks each of the three caller types
before music completion, while the parent changes under the dialog,
and after dismissal.

## Nested dialogs from music continuations

A music continuation can open a second dialog while a separate prompt
owns the screen. Each dialog retains its text, page, input latch and
waiting script. The newer prompt receives input. When it closes, the
restored prompt sees the held buttons on its first update, as in PXT.
A Down press can close a long-text child without advancing a splash
parent. With two long-text prompts, the same held A press can reach both.

The headless replay is
`node scripts/probes/arcade-linux-aot/verify-music-dialog-overlap.mjs
<new-output-directory>`. It checks layering, prompt restoration,
shared and separate dismissals, and independent frame and background
continuations.

## Startup music beneath an independent dialog

Top-level blocking scores and scores inside startup loops use the same
resumable startup script. A completed score can release local arithmetic,
sprite position changes and another dialog beneath a separate prompt.
The startup block and the remaining top-level statements are checked
independently. If the remaining statements depend on the current scene,
startup waits for the prompt to close before applying those effects.

The headless replay is
`node scripts/probes/arcade-linux-aot/verify-startup-music-overlap.mjs
<new-output-directory>`. It compares a top-level score followed by a
nested dialog and a startup loop that completes beneath a separate
prompt. A native trace also checks the dismissal boundary for deferred
scene-dependent effects.

## Backgrounds and dialog styles during music resumes

A see-through dialog has its own background color, image and layers.
Its background values can change while its parent stays visible.
Nested dialogs start with their own background values, and dismissal
restores the parent dialog's values or the original scene's background.

MakeCode keeps dialog frame, cursor and ink defaults globally. Changing
those defaults under an existing prompt affects later dialogs while the
open prompt keeps its own artwork.

The headless replay is
`node scripts/probes/arcade-linux-aot/verify-modal-backgrounds.mjs
<new-output-directory>`. It checks nested background reads, root
background preservation, dialog styling and a startup layer attached
to a temporary scene.

## Camera ownership under independent dialogs

A music continuation can center or read the active dialog camera and
follow a sprite from the game scene. Nested dialogs begin with their own
camera. The covered scenes keep their last projection, and dismissal
restores the parent camera. This applies to the SDL application built by
the Arcade AOT compiler.

Run `node scripts/probes/arcade-linux-aot/verify-modal-cameras.mjs
<new-output-directory>` to compare nested camera positioning, follow
updates and restoration against the pinned MakeCode simulator.

## Camera shake under independent dialogs

A music continuation can also start, cancel and restart shake on the
active dialog camera. The open dialog uses its own shake timer while the
covered scene retains its last projection. The comparison with MakeCode
runs on a shared 20 ms frame grid to sample damping and expiry at the
same elapsed time.

Run `node scripts/probes/arcade-linux-aot/verify-modal-camera-shake.mjs
<new-output-directory>` to verify the shake lifecycle and nested dialog
projection.

## Temporary sprites under independent dialogs

A music continuation can create a sprite for the current dialog. The
sprite draws with the dialog camera. Closing the dialog removes the
sprite from the scene and releases slots that have no remaining
references. Nested dialogs preserve the sprites in each covered scene
until that scene closes.

Run `node scripts/probes/arcade-linux-aot/verify-modal-sprites.mjs
<new-output-directory>` to check scene ownership, camera projection and
slot reuse across repeated dismissals.

## Projectile motion under independent dialogs

A music continuation can launch a temporary projectile from the view
edge or from a sprite. It starts relative to the active scene's logical
camera, moves with that scene's frame clock, and leaves the scene when
it goes off-screen. A covered dialog's projectiles resume with zero
elapsed time on the first frame after the covering dialog closes.

Run `node scripts/probes/arcade-linux-aot/verify-modal-projectiles.mjs
<new-output-directory>` to compare launch position, motion, removal,
nested suspension and launch during camera shake against MakeCode.

## Image animation under independent dialogs

A music continuation can start, replace or stop an image animation in
the active scene. A dialog can animate one of its own sprites or a
sprite in a covered scene. Each animation belongs to the scene that
started it. Covering a dialog pauses its animation clock. Dismissing it
discards its animations, and a restored scene resumes from its own clock.

Run `node scripts/probes/arcade-linux-aot/verify-modal-animations.mjs
<new-output-directory>` to compare animation timing, stop and replacement,
nested scene ownership, and reopening a dialog against MakeCode.

## Sprite lifecycle callbacks under independent dialogs

A music continuation can register `sprites.onCreated` and
`sprites.onDestroyed` callbacks for the active dialog. Callbacks can use
the sprite parameter and global state. Kind counts, bulk destruction
without effects, and off-screen projectile destruction use the active
scene's sprites. Dismissing a dialog discards its registrations and
removes its sprites from the scene without running destruction callbacks.

Run `node scripts/probes/arcade-linux-aot/verify-modal-lifecycle.mjs
<new-output-directory>` to verify nested callback ownership, creation
order, scene-local counts, and cleanup when a dialog reopens.

## Sprite references after dialog dismissal

A global binding or a local binding in a suspended script can keep a
dialog sprite alive after dismissal. The object retains its coordinates
and image outside the scene. The script can still read it, launch a
projectile from it, or use it as a camera or image animation target.
Destroying it explicitly after dismissal dispatches the current scene's
destruction callbacks. Slots become reusable once the object has no
remaining references.

Run `node scripts/probes/arcade-linux-aot/verify-retained-dialog-sprites.mjs
<new-output-directory>` to verify global and local bindings, sprite
references after dismissal, and slot reuse across repeated replacements.

## Movement animations

The compiler accepts space-separated literal paths and the presets from
the bundled MakeCode Arcade SDK. Paths support absolute and relative
moves, lines, horizontal and vertical steps, quadratic and cubic curves,
smooth curves, and path closure. The duration is divided across path
commands as in MakeCode. Movement and image animations run in registration
order, can be stopped independently, and pause with their owning scene.

Run `node scripts/probes/arcade-linux-aot/verify-movement-animations.mjs
<new-output-directory>` to verify path timing, looping, replacement,
animation stop behavior and nested dialog suspension.

## Tile dialogs during movement animations

When a movement animation reaches a tile handler that opens a dialog,
the current animation frame keeps its position in the path and its
remaining animation updates. The frame resumes after the tile handlers
finish, without replaying the position write or charging the time spent
in the dialog to the animation. The restored worker starts on the shared
condition poll, with zero elapsed time for its first frame.

Run `node scripts/probes/arcade-linux-aot/verify-tile-movement-animations.mjs
<new-output-directory>` to compare interruption at a path endpoint,
mid-command contact, and the two-axis reset of a looping animation.

## Locals in tile-overlap dialog handlers

A tile-overlap handler retains its local values, loop position, sprite
reference and tile location while waiting on a dialog. Dialog calls can
appear inside branches and loops, and the same contact can show successive
prompts. The waiting move or animation picks up after the handler returns.
A later contact starts its own handler invocation with fresh locals.

Run `node scripts/probes/arcade-linux-aot/verify-tile-dialog-locals.mjs
<new-output-directory>` to check a moving contact, a frame callback
that waits for a tile handler, and consecutive contacts using the same
handler. The moving-contact fixture tracks a second moving sprite through
both dismissals and checks the frame where movement resumes. The restored
root worker uses the existing condition poll phase and starts with zero
elapsed scene time, including after consecutive prompts.

## Contacts from timed background motion

A timer can release a background move after a tile dialog closes and
before its handler resumes. Each move keeps its own selected handlers,
remaining contacts, sprite references, and caller. A second contact can
open its own prompt while the first handler is waiting. The first can
finish beneath that prompt. A tile or wall write issued while a dialog
owns the scene leaves the covered map alone.

Run `node scripts/probes/arcade-linux-aot/verify-concurrent-tile-dialogs.mjs
<new-output-directory>` to compare a timer-triggered contact overlapping
a move from either a controller handler or a frame callback. The replay
compares both prompts, local values, subsequent handler order and the
covered map against pinned MakeCode.

## Contacts after restoring the scene

A controller or background script that opens a tile dialog owns its own
pending move. When the dialog closes, the root scene can run its first
zero-delta frame while the previous contact waits for its condition
poll. Any new contact has a separate continuation. If the root frame
itself opened the dialog, that frame keeps its cursor until its own
handler returns.

The concurrent-dialog replay includes a restored frame callback after
a controller-triggered contact, and restored physics after a timed
background contact. Tile colors and sprite poses check that the second
prompt opens before the first handler resumes.

## Timers and music inside tile handlers

Tile handlers can call `pause`, `pauseUntil` and blocking
`music.play` as well as dialogs. Each wait retains the current handler,
sprite, tile coordinates, locals and waiting move. A timer or a score
can release that handler while another dialog owns the display. The
remaining handlers for the same contact run before the move returns.

Run `node scripts/probes/arcade-linux-aot/verify-tile-handler-waits.mjs
<new-output-directory>` to check a loop with timed pauses, predicate
success and timeout, blocking tone playback, a timed wait between
two prompts, and a timed wait beneath an independent prompt.

## Countdown ending and sprite contacts

The compiler stops lowering a callback block at a direct
`game.gameOver` or `game.over` call. The default MakeCode ending
snapshots its settings and resets the program. Configuring the ending
in reachable code remains a separate API contract.

Synchronous tile handlers can destroy their own contacting sprite.
The native dispatcher preserves the current contact's selected handlers
and visits the remaining sprites even when the draw list changes.
Sprite-overlap callbacks can suspend across a pause, dialog or blocking
score with the original pair and local values. Other sprite pairs can
still dispatch while that pair waits.

The native mixer limits concurrent melodies using MakeCode's
five-player stack. Launching another melody at capacity stops the
most recently started melody and releases its waiting callback through
the existing cancellation schedule. Background scores release the
mixer slot after their last sample. Blocking scores retain their
logical duration and deliver their waiting callback at completion.

## Countdown archive qualification

The unmodified Cycle 112 project `minango/mirukutyannkawaii` matched
six sampled RGB frames through its Japanese intro and dismissal.
The native run reached the authored win at 120,100 ms on a 100 ms
probe grid. The first spawn immediately after dismissal landed on a
different sample in MakeCode. The final game-over panel uses the
native presentation and was checked for the win outcome. Sixteen of
the seventeen dialog-cohort projects passed the native smoke check.
The fifteen previous passes retained identical frame hashes.

The corpus report, replay receipts and test output are under
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-countdown-contacts/`.

## Covered sprites and movement arc timing

A covered sprite keeps its render and physics membership in the scene
that created it. Setting its kind changes the object and updates the
active scene's kind index. Destroying it directly marks it destroyed
for collisions and kind queries, and dispatches the active scene's
destruction handlers. The covered scene still draws the original
object, as MakeCode does. Dialog-scene indexes are cleared on dismissal.

The pinned SDK parses both `A` and `a` with seven numeric arguments.
Each arc consumes its movement time slot without changing the sprite
position or clearing the preceding curve's control point.

The modal lifecycle and movement replays check these rules against the
pinned SDK. Receipts and the original-project compiler diagnostic are
under `/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-covered-sprites/`.

## Native result panel and restart

The SDL runner retains the last 160 × 120 frame while the ending runs.
The single-player result panel opens at 400 ms and takes a fresh controller
press after 900 ms. Winning runs update the high or low session best when
ranking is enabled. Restart launches the original executable again and
carries the best score into the fresh game. The win and loss melodies can
be overridden, looped or silenced. Configured screen effects animate over
the frozen scene.

The ending differential compares scored and unscored wins and losses and
a win with ranking disabled against the pinned MakeCode simulator.
Separate native checks exercise input gating, high and low score
retention, default and custom sound, and configured particles. The Linux
application archive includes the runtime source needed to rebuild it.

Evidence is under
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-ending-presentation/`.

## Default ending effects

The single-player Linux runner uses the default confetti for modern wins
and the 15-pass screen melt for modern losses. Legacy `game.over` accepts
an optional ending effect. Omitting it leaves the captured frame static
unless an explicit effect configuration takes precedence. Entering the
ending releases the old particle sources and starts the ending effect in
screen coordinates. The result panel draws over both effects.

The headless replay compares modern and legacy endings, explicit
overrides and old-particle cleanup against PXT at 16 points per fixture.
Evidence is under
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-default-ending-effects/`.

## Persistent best scores

A ranked Linux Arcade win stores a signed best score in the player's SDL
preferences directory. The host identifies the record from the authored
source and project files, so relocation and rebuilding preserve scores.
`info.highScore()` can read the previous result at startup. High and low
ranking use the one MakeCode record, while losses and unranked runs
skip the save. Atomic replacement under a per-game lock protects
records when two processes finish at the same time.

The headless check runs a packaged executable across separate launches,
tests the ordinary launch route, isolates scores by authored game, and
exercises concurrent wins, unreadable storage and invalid records.
Evidence is under
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-persistent-scores/`.

## Multiplayer scoring and results

The Linux host tracks scores for players 1 through 4 and draws the
MakeCode corner banners and result grid. The ranked trophy goes to the
lowest-numbered tied player and the winner supplies the persistent score.
Explicit winners override ranking, including players who never scored.
The result panel also honors winner tokens and the custom cursor.
Individual score and marker visibility affect the HUD while recorded
scores remain eligible for ranking.

The pinned simulator fixtures reference all four player definitions to
avoid sparse initialization of its lazy player array. The native host
keeps its four score slots available from startup. The headless replay
checks high and low ranking, ties, losses, unranked runs, explicit wins
and score thresholds. Evidence is under
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-multiplayer-results/`.

## Player-specific SDL controllers

The Linux host routes up to four mapped SDL gamepads to separate players.
Hotplug keeps occupied slots stable and releases buttons from a removed
device. Player 1 shares input with the keyboard. Digital directions
combine the D-pad and left stick with hysteresis at the stick threshold.

The compiler admits player-specific button methods, connection events
and sprite movement. A shared sprite follows the pinned player order.
Headless checks compare the four-player and shared-sprite replays with
PXT and exercise SDL virtual device connections, axes and unplugging.
Evidence is under
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-player-controllers/`.

## Per-player life and elimination

The Linux host tracks life separately for all four players. Multiplayer
banners render each life count alongside the score, with the shared
custom heart image when one is set. Eliminated players display zero
while `hasLife()` returns false. Life-zero callbacks run once per
elimination in player order and can revive the player. Single-player
automatic loss remains available through the Player 1 aliases.

The headless replay compares corner placement, custom hearts, hidden
life, callback ordering, revival and explicit winners with PXT. Native
assertions cover signed 32-bit life arithmetic and continued play after
an unhandled multiplayer elimination. Evidence is under
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-16-arcade-player-lives/`.

## Remaining work

- Qualify physical controller models.
- `elliotjangell/railcart-rush` is an invalid Cycle 112 source snapshot.
  Its only main statement is `game.splash(text);`, and the pinned
  MakeCode compiler reports `Cannot find name 'text'.` A corrected
  upstream snapshot is required to qualify a runnable project.
