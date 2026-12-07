# MicroPython source tracer SB3 Creator export

- Owner: Codex Media Lab continuation
- Worktrees: /private/tmp/bw-batch-vendor.WkHWlR (Brickwright), /private/tmp/bw-sb3-trace.InPGRA (SB3 Creator)
- Base: c99de3a137ca1f559ccc08b7b4511fda31e485d6
- Status: DONE in candidate
- Scope: Repair batch PR #2250 vendor-identity failure by landing the no-import Python serializer export in upstream SB3 Creator src/utils/sb3Creator.js, then adopting the exact supplier pin with the existing compiler/gallery sync gates. The authored-debug implementation and unrelated supplier changes are outside this scope.

[SB3 Creator PR #289](https://github.com/CrispStrobe/sb3-creator/pull/289)
merged as `886dee72c855ee32979f7d86e9381d069c7b159f`. The sync adopted
that commit, verified the 6,211 gallery files, and regenerated the Arcade
vocabulary metadata. All six vendor tests passed with no skips and no
divergences in the 33 mapped files. The SPIKE round-trip test also ran with
the new supplier identity and passed its executable artifact assertions.
