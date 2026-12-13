# Reduce cooperative scheduling overhead for native 386 benchmarks

- Owner: Codex benchmark scheduler.
- Worktree: `local/bw-native-scheduler.L5g1gM/worktree`.
- Status: Done.
- Base: `d06ac975b`.
- Scope: app native benchmark runner in overlay and its tracked mirror, plus
  focused scheduling coverage and hardware timer selection for pinned DOS
  benchmarks. Preserve benchmark validation, progress display and Stop.
  Excludes media, board core, other schedulers, and reporting CLI changes.

- Evidence: All eight runner unit tests passed on the pinned board. The new
  progress test failed with the original runner, which published an extra
  intermediate snapshot. The tracked runner mirrors are byte-identical.
- A headless Chromium runner harness on the VPS compared identical assets
  before and after the scheduler change with one pair per workload and
  downloads excluded. Sieve ran in 3.766 s and 1.615 s, TOPBENCH in 5.075 s
  and 3.035 s, and Whetstone in 60.874 s and 32.483 s. Final result objects
  matched. A Playwright Stop click after 105,000 retired instructions
  rejected execution in 1.8 ms and produced no later progress.
- A separate headless Chromium pair per DOS workload tested hardware timer
  selection on top of the scheduler. TOPBENCH ran in 3.116 s and 2.521 s,
  and Whetstone in 30.457 s and 19.118 s. Each pair matched its final result,
  executed steps, retired instructions, board cycles, BIOS tick bytes,
  PIC bases and ordered timer-port writes. Neither guest reinitialized the
  PIC. These are runner measurements on the host with the assets loaded.
