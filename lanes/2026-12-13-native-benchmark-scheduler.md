# Reduce cooperative scheduling overhead for native 386 benchmarks

- Owner: Codex benchmark scheduler.
- Worktree: `local/bw-native-scheduler.L5g1gM/worktree`.
- Status: Done.
- Base: `d06ac975b`.
- Scope: app native benchmark runner in overlay and its tracked mirror, plus
  focused scheduling coverage and hardware timer selection for pinned DOS
  benchmarks and narrow the DOS shim to its trap segment. Preserve benchmark
  validation, progress display and Stop.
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

## DOS trap dispatch follow-up

The benchmark machine uses the AT timer and maps no guest memory-mapped
devices. Off-trap instructions now step the machine directly, avoiding the
DOS service's saved-stack reads. Instructions in the trap segment still use
the DOS shim. This path applies only to the native benchmark DOS guests.

Eight focused runner tests passed against board pin `95d102ff3012`. A headless
Chromium test on the VPS compared warmed assets and matched full result
objects, final CPU registers and the hash of the first MiB. Both DOS workloads
also matched executed steps, retired instructions, board cycles, the BIOS
tick counter, PIC bases, ordered timer port writes and IRQ delivery. Sieve
matched its original result. A Playwright Stop click after 244,986 retired
instructions rejected the run in 5.7 ms and produced no later progress.

| Workload | Pair order | Baseline wall seconds | Candidate wall seconds |
| --- | --- | ---: | ---: |
| Whetstone | Baseline first | 35.685 | 35.818 |
| Whetstone | Candidate first | 38.509 | 28.011 |
| Whetstone | Baseline first | 30.851 | 23.069 |
| TOPBENCH, cold | Baseline first | 3.038 | 4.132 |
| TOPBENCH, warmed | Baseline first | 1.868 | 1.545 |
| TOPBENCH, warmed | Candidate first | 2.070 | 1.662 |
| TOPBENCH, warmed | Baseline first | 2.000 | 1.488 |
| Sieve, untouched path | Baseline first | 2.017 | 1.733 |

TOPBENCH's warmed run excluded one call per variant before the three
measured pairs. Host contention varied. These are elapsed times for the
bundled production runner with checked media in a browser harness. The real
React panel and macOS WebView were outside this test.
