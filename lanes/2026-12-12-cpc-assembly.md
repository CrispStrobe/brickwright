# CPC 6128 assembly execution

Owner: Codex.
Scope: B6. Assemble and run an authored Z80 program on the open CPC 6128 in
Code, with a matching example and a Controller screen.
Status: DONE. Hosted qualification pending.

The bundled Cowasm worker loads a callable image at `&8000` on the open CPC
ROMs. Code exposes the profile and a firmware text example.

Focused verification on the VPS passed 62 tests across the assembly route,
profiles, language matrix, CPC syntax, and the real emulator. An offline
Chromium probe ran the actual worker and ROMs, confirmed execution after both
firmware text calls, painted 12 frames, and observed no additional frame
after Stop. The integrated application UI and native bundle were outside the
probe.
