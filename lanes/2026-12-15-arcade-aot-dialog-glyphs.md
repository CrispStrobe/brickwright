# Linux Arcade dialog glyphs

## Acceptance

- Render supported BMP glyphs from the existing pinned MakeCode font
  assets, including narrower Greek and wider Japanese, Korean and
  Chinese text.
- Apply the SDK's font selection, mixed splash title sizing and CJK
  line-break characters. Preserve the existing Latin rendering.
- Include only the glyphs required by each generated program. Retain
  the font notices and source digest in the packaged generated source.
- Compare complete RGB frames with the pinned simulator, audit the
  dialog-related Cycle 112 projects and run an extracted Linux package
  headlessly.

## Source and limits

The input uses `overlay/scratch-vm/src/extensions/crispstrobe/arcade/speech-fonts.json`
from the same selected SDK as the existing speech renderer. The lowerer
checks its SHA-256 before decoding it. The generated source carries the
existing PXT package notice and the repository's OFL notice for the
Adobe-derived 12-pixel font whenever it includes that font.

Character coverage follows the supplied fonts and the renderer uses
the selected font's advance for missing glyphs. The source lowerer
reports characters absent from both pinned fonts and rejects
supplementary-plane characters. The native game-over panel uses the
chosen glyph dimensions and clips oversized content to its framebuffer.

## Verification

The five dialog fixtures matched all 48 sampled MakeCode frames.
They cover Greek text in the 8-pixel font, Japanese and mixed Latin
splash titles, Korean long text, and Chinese page navigation.
The focused native and MakeCode extension suites passed 195 tests.

The 17-project Cycle 112 dialog audit kept 13 prior smoke passes
with identical hashes and added Cozystone's `-MakerCode-Arcade`
archive. Seven samples of that archive matched MakeCode across both
Korean dialogs and the first dismissal. The two other projects that
were blocked on glyphs now reach callback limitations.

The extracted Linux application rendered the splash, then a 120-unit
wide game-over message. Its packaged generated source contains the
font input digest and the complete notice.

Receipts and the tested package are in
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-15-arcade-dialog-glyphs/`.

## Remaining archive cases

- `chujiamo/maze1` opens a splash from a tile-overlap callback.
  Qualify modal suspension at that entry point. Preserve sprite and
  tile-location lifetimes across the pause, suppress duplicate
  collision dispatch while the scene is suspended, and compare the
  lava encounter and resulting game-over with the pinned simulator.
- `minango/mirukutyannkawaii` reaches game-over effect and scoring
  configuration in a countdown handler. Trace whether those calls
  are reachable after the preceding game-over operation before
  choosing the lowering change. Continue qualification through the
  remaining callback operations and the Japanese intro.
