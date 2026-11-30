# Hosted CP/M-65 Corsham and K-1013 media

Owner: Codex, branch `feat/hosted-kim1-cpm65-floppy`. Status: DONE in this candidate.
Worktree: `brickwright-retro-integration-main-reconcile-guests`.
Base: `6b2efcbe0ab7396d692ba2d1f3368ef03346aa6f`.

Scope: CP/M-65 drive profiles and media loader, Machines help, the pinned
fetch inventory, focused tests, and the Media Lab roadmap. Media Lab owns
the corresponding minimal Corsham and K-1013 archives and their proof.

[Media Lab #60](https://github.com/CrispStrobe/brickwright-media-lab/pull/60)
published both archives at revision `62e073111afe13a773b944e7119fc40b548ade5b`.
Its hosted board check booted all three downloads and ran DIR and TYPE over TTY.
Brickwright's terminal launcher also downloaded the pinned archives and ran
both commands. Six focused unit tests passed. The updated browser probe can
exercise all three hosted selectors.
