# Qualify runtime sprite creation and larger Arcade maps on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-sprite-pool-and-wide-maps.
- Status: CLAIMED.
- Scope: preserve spawned sprites when a global binding is reassigned, allow
  bounded creation from button and update handlers, and qualify tilemaps wider
  or taller than 64 cells. Rerun Cycle 112 with pinned project validation.
- Landing: retain the cumulative probe branch while the existing native
  application integration hold is active.
