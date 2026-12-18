# Qualify RISC-V C routes on guest serial output

- Owner: Codex, fix/code-riscv-compiler-route, isolated PortableSSD worktree.
- Base: 1fda19c4a6
- Status: DONE
- Scope: `scripts/verify-code-board-example-profiles.mjs` and this claim.
- Goal: Prove the browser compiler has booted the guest before choosing the hosted
  compiler, then prove the hosted lesson from its guest output.

- Qualification: on the MacBook, the old route check timed out once in ten
  RISC-V trials. The revised check passed twenty consecutive trials against
  the editor acceptance build of `bb546b8`, along with the full board example
  profiles script. Suppressing Run left the greeting visible in the editor
  while the Controller serial assertion correctly timed out.
