# OpenGEM VGA adoption and five more DOS CLI checks

- Owner: Codex Media Lab continuation
- Worktree: /tmp/bw-dos-vga-qualification.hqLFd8
- Base: 01fb5e2f21f0893a19df305f65cac09e26afc28a
- Status: DONE CANDIDATE
- Scope: Adopt the merged bw-board OpenGEM scanout fix and refresh exact pin evidence. Extend the existing browser-free 386 verifier for OpenGEM, ALICE Pascal, gifsicle, ImgEdit and GrafX2. Re-run the hosted OpenGEM Controller check.

Upstream bw-board #827 landed at cac5b9e2fec38270aff6b43b05fdfe8c171d7636.
The lockfiles, generated documentation, static provenance, ROM and firmware
records, notices and Controller source receipt follow that revision. The
Controller bundle's actual upstream source bytes are unchanged. The 49
focused download, workflow, lock and static provenance checks passed.

The five new CLI routes passed on that exact supplier: OpenGEM and GrafX2
repainted their pointers, ALICE printed 42 after F1, gifsicle saved a 24×16
animation with 80ms and 240ms frames, and ImgEdit saved the one edited pixel.
The latter verifier waits for a complete file and decodes the guest's RLE8
output before comparing its actual colors with the starter.
