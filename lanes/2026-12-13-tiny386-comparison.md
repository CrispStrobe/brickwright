# Record the Tiny386 comparison and adoption criteria

- Owner: Codex
- Worktree: isolated checkout
- Base: 09d4ce0e2c63bb2ea869fc105182f45a7b6b5c84
- Status: Done
- Scope: Record the CPU-only Sieve comparison and the criteria for a functional Tiny386 backend in docs/TARGET-EMULATOR-PERFORMANCE.md. Excludes product code, scheduler implementation, vendor pins and supplier code.

- Evidence: Exact Sieve serial output in all four CPU-only modes. Five timed
  trials per mode after a warmup. The roadmap records the compiler and shared
  host limitations, backend ownership and a wired 386DX lesson gate.
  Documentation diff and tree checks passed.
