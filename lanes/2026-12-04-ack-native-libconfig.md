# ACK native build dependencies

- Owner: Codex Media Lab continuation.
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: 6015dd3b6cb4ecf6f4c5a838153813830903a3ce
- Status: ACTIVE
- Scope: ACK native host dependency setup in `.github/workflows/ack-z80-cpm.yml` and the `services/pascal-ack-compiler` Dockerfile and build instructions. The hosted CP/M proof in #2204 stops during configuration because the pinned compiler requires libconfig.
