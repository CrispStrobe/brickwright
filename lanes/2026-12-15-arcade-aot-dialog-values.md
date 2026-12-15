# Linux Arcade runtime dialog values

## Acceptance

- Render the archived Simple Interest result from its authored variables
  and fractional expression. Keep ordinary gameplay integers on their
  existing checked arithmetic path.
- Support concatenation and template substitutions for literals,
  existing numeric expressions, and booleans. Evaluate the title before
  the subtitle and evaluate each substitution once in source order.
- Use the MakeCode simulator's number spelling, including short
  round-trip decimals, the decimal and scientific notation boundary,
  and nonfinite values. Preserve the splash layout for a false or zero
  subtitle.
- Keep the rendered text alive across a modal suspension. Snapshot
  game-over text separately for wins and losses. Reject a caption
  that exceeds the existing character limits with its source location.
- Compare archived and authored captions to the pinned simulator, test
  native snapshot ownership, and compare the Cycle 112 smoke results.

## Support boundary

The text operations are scoped to splash, long text and custom game-over
messages. The [dialog glyph follow-up](2026-12-15-arcade-aot-dialog-glyphs.md)
extends this increment's Latin glyph coverage using the pinned fonts.
String-valued globals and string parameters remain outside this Linux
Arcade route.

## Verification

The Simple Interest archive matched all ten sampled RGB frames.
Three authored fixtures matched another 48 frames across splash and
long text, including repeated button captions. Native checks compared
dynamic win and loss snapshots with literal messages and verified
that an oversized caption reports its source line. All 194 focused
tests passed.

The 17-project Cycle 112 dialog audit retained all 12 prior smoke
passes with identical hashes and added Simple Interest. Railcart
Rush still refers to an unresolved `text` value. The other three
blocked dialog projects still require non-Latin glyph support.

The numeric printer matched JavaScript's string conversion across
18,144 binary64 values, including powers of two, their neighbours and
nonfinite values. At boundaries with unequal rounding intervals, the
formatter tests the adjacent decimal before adding another digit.

Receipts are in
`/mnt/storage/brickwright-corpora/native-linux-audit/2026-12-15-arcade-dialog-values`.
