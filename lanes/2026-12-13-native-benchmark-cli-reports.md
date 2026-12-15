# Report native 386 benchmark qualification in the machine CLI format

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Scope: Give the native 386 benchmark CLI the shared inventory, JSON, and timing reports. Retain its live cancellation and guest result assertions. Excludes benchmark binaries, downloads, the GUI, and the 386 engine.

- Evidence: The old CLI rejected the inventory flags with exit 2. The new
  CLI listed all three benchmarks and ran them on the exact board pin
  with clean JSON. The host times were 4.87 s for Sieve including Stop
  and restart, 5.46 s for TOPBENCH, and 58.92 s for Whetstone on the VPS.
- Base: 4867827d6d2c8b26191e39c53ab1a5233e4e8d9f
