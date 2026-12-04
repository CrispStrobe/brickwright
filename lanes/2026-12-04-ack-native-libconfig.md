# ACK native build dependencies

- Owner: Codex Media Lab continuation.
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: 6015dd3b6cb4ecf6f4c5a838153813830903a3ce
- Status: DONE — candidate
- Scope: ACK native host dependency setup in `.github/workflows/ack-z80-cpm.yml` and the `services/pascal-ack-compiler` Dockerfile and build instructions. The hosted CP/M proof in #2204 stops during configuration because the pinned compiler requires libconfig.

The pinned ACK optimizer declares libconfig via pkg-config. The CI and Docker
build stages now install its development package, and the Bookworm runtime
installs the matching shared library. Shell and YAML checks, a local libconfig
compile-and-run probe, and all 12 compiler service tests passed. The full
native build is left to the existing hosted CP/M proof.

The hosted CP/M proof and service-image validation passed on the first PR head.
The workflow source control caught the build dependency delta. Its exact hunk
now accounts for the two packages, and the original workflow seal passes.
