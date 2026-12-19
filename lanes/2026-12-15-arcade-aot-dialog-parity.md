# Linux Arcade dialog parity

## Acceptance

- Render the splash title and subtitle inside the pinned MakeCode frame.
  Preserve the border with overflowing text. Move the text once per
  rendered frame and hold for two seconds at both ends.
- Hide the previous scene's score, lives and countdown during the modal.
  Preserve the countdown's remaining scene time across dismissal.
- Compare the modal bounds and RGB with the pinned MakeCode simulator.
  Compare authored sprite positions on gameplay frames. Replay the
  archived dialog projects whose smoke hashes change and rerun Cycle 112.
- Verify that a Linux application package built from the same runtime
  starts, dismisses both dialogs in the fixture and resumes the program
  with SDL's dummy drivers.

## Evidence

- `ryan0317-netizen/a-game` matches all ten samples, including the three
  opening splash frames and the seven samples after dismissal.
- `DainialPadraig/clicker-hero` matches all ten samples. The modal hides
  the score and timer, and the timer resumes at the same value as
  MakeCode.
- Maddie Girl Run and Hungry Dino match their first three modal frames.
  Both still differ on the first frame after dismissal. Linux has already
  advanced gameplay and spawned an extra sprite at that point.
- The corpus audit now stops on a stale integrated GUI dependency.
  A deliberately stale CAD library rejected the audit before it wrote a
  report. The same archive passed after the GUI library was synchronized.
- The dialog verifier passed 25 exact RGB comparisons and five native
  game-over traces. The native scroll check covers the initial hold,
  travel, end hold and reset. The pinned MakeCode run matches 28
  distinct RGB text positions during the opening scroll.
- The package verifier checked the archive inventory and its hashes.
  Running the packaged executable with SDL's dummy drivers advanced
  through both dialogs and resumed the fixture. The native and MakeCode
  extension suites passed 192 tests.
- The corpus audit retained all 170 smoke passes across 1,199 archived
  inputs. Of those passes, 166 kept all frame hashes and four changed
  during their opening dialogs.

The evidence root is `/mnt/storage/brickwright-corpora/native-linux-audit`.
The final corpus report is
`2026-12-15-cycle112-arcade-dialog-parity-integrated.json` and its
comparison is `2026-12-15-cycle112-arcade-dialog-parity-delta.json`.
The two full archive receipt
directories are `2026-12-15-arcade-dialog-a-game` and
`2026-12-15-arcade-dialog-clicker-hero-timer`. The additional modal
receipts are in `2026-12-15-arcade-dialog-maddie-girl-run-modal` and
`2026-12-15-arcade-dialog-hungry-dino-modal`. The dialog and test
receipts are in `2026-12-15-arcade-dialog-qualification`. The tested
package is in `2026-12-15-arcade-dialog-package`. The scrolling text
comparisons are in `2026-12-15-arcade-dialog-scroll-pxt.json`.

## Remaining dialog gaps

- Qualify the continuation on the dismissal frame. The pinned simulator
  pops the scene before its waiting startup fiber resumes. In one
  triggered replay, MakeCode returned to the parent scene at 100 ms and
  rendered the following background change at 160 ms. Linux currently
  invokes the continuation during dismissal. Use a fixture with a visible
  state change after the splash and compare every frame across the
  transition, plus a two-dialog sequence and a button callback.
- Qualify non-Latin literal dialogs from the pinned SDK font resources,
  including the 12-pixel font and CJK break rules. The target carries
  `screen/font12.jres`. Establish the glyph asset license and provenance,
  then verify the archived Japanese, Chinese and Korean splash and long
  text cases with pixel comparisons and retain the font inputs in
  application package provenance.
- Qualify dialog arguments built at runtime. Start with the Simple
  Interest archive and reproduce its number-to-string behavior, including
  fractional results, before widening the supported expression subset.
