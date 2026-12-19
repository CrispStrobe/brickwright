# Linux Arcade standalone and legacy tile galleries

- Use the pinned PXT emitter for root galleries containing tile artwork
  even if they declare no maps. Preserve the authored file map and record
  which emitter generated the companion.
- Lower both named tile members and tagged tile lookups. Preserve the
  absence of a factory in the archived transparent-only form.
- Compare saved generated companions with pinned output and keep changed
  aliases, image declarations and nonempty factories rejected.
- Exercise the legacy gallery cohort and the full 1,199-entry Cycle 112
  manifest. Keep every earlier passing frame hash and compile each new
  smoke pass with MakeCode. Verify a standalone tile gallery through the
  generated companion and inspect real archived replays.

## Evidence

- Native Linux smoke coverage increased from 152 to 170 of 1,199 archived
  projects. All 152 earlier passes retained their frame hashes. The 16
  generated companion failures all became smoke passes. Two more games now
  resolve the transparent tile as a named image.
- Standalone generated tiles, saved tile companions and the older
  transparent-only companion matched 30 RGB frames and sprite-position
  samples in pinned MakeCode. The current mutation checks reject changed
  aliases, image declarations and removed factories for nontransparent tiles.
- The ordered-evaluation fixture still matched MakeCode for all ten
  sampled frames. The native and extension suites passed 191 tests, and
  the root-gallery suite passed five.
- All 18 new smoke passes compiled with pinned MakeCode. The two
  additional programs are Breadcrumb Trail and Wonder Woman 1984.
- Couch Gag, Bijen Kapot Maken and Space Invaders matched all 30 archived
  RGB and sprite-position samples. The Flappy Bird archive passes smoke
  and compilation. Its interval-driven obstacle appears one replay
  sample early on Linux and remains one frame ahead across the ten
  samples. The replay retains those differences for timing work.

Receipts are under `/mnt/storage/brickwright-corpora/native-linux-audit`.
The audit and delta use the prefix
`2026-12-15-cycle112-arcade-legacy-tile-galleries`. The two MakeCode
compilation reports end in `-cohort.json` and `-extra-pxt.json`.
Focused and archived replays use
`2026-12-15-arcade-legacy-tile-galleries-*/receipt.json`.
