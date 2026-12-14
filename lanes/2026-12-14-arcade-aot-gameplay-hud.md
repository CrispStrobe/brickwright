# Qualify authored Arcade score, life and countdown on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-gameplay-hud.
- Isolated VPS worktree: /mnt/volume1/brickwright-microbit-uart-integration.
- Base: d6776231.
- Status: CLAIMED.
- Scope: the single-player HUD, score/life/countdown values and events
  in authored MakeCode Arcade Linux executables, plus Cycle 112 reassessment.
- Qualification: headless Linux ELF against pinned PXT, focused tests and
  regression replays. Stack behind the native integration hold.

The single-player HUD covers score, life, thresholds, life-zero handlers,
countdown control, expiry, visibility, colors and custom life images. Native
runs stop gameplay on an unhandled expiry or life-zero event. The MakeCode
game-over dialog and effects require separate qualification.

Pinned PXT matched 25 complete SDL frames and ordered sprite poses in the
two HUD fixtures. Both fixtures also compiled to SAMD51 UF2. Native boundary
checks covered default end-of-run behavior and bounded nested score events.
A bounds-sanitized Linux build passed score wraparound, maximum life and the
largest supported millisecond deadline. All 125 focused tests and 190
regression frames passed.

The pinned Cycle 112 audit preserved all 53 earlier smoke passes and added
three. All three also compiled with pinned MakeCode. One of the three
responded visibly to input. The full report, before-and-after transitions
and PXT subset receipt are under /mnt/storage/brickwright-corpora/native-linux-audit
with the 2026-12-14-cycle112-gameplay-hud prefix.

The visibly responsive archived project also matched nine full frames and
sprite poses against pinned PXT. Its independent input replay receipt is
/tmp/bw-arcade-hud-corpus-project-qualified-2/receipt.json on the VPS.
