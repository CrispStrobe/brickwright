# Hosted MikeOS boot media

Owner: Codex, branch `feat/hosted-mikeos`. Status: DONE in this candidate.
Worktree: `brickwright-retro-integration-main-reconcile-guests`.
Base: `acfd07ecc`.

Scope covers library catalog and floppy admission for MikeOS and MikeOS BASIC,
their browser and source tests, and the Media Lab roadmap. The upstream package
is the minimal MikeOS floppy in Media Lab's `projects/mikeos-at`.

The reviewed disk is in [Media Lab #57](https://github.com/CrispStrobe/brickwright-media-lab/pull/57).
Both the disk packer and the NASM 3.02 source rebuild produce SHA-256
`c83c27fcdcffa295454a4c2b6a07e85aabb8b6d43a940cf8a8e4f46564dc6dd5`.
QEMU booted it, ran LINES, rebooted and copied the demo. The exported file
was byte-identical to LINES.BIN. The browser probes support a direct download
after the app opens Machines.
