# Main green: Build workflow unit shards and browser groups

- Owner: Claude
- Status: #2609 merged (578cfcb07, 2026-12-11); deploy pending #2665 — see docs/HANDOFF-2026-12-11-MAIN-GREEN.md
- Base: 1757168cf
- Branch / PR: integrate/main-green-20261209 (#2609)
- Scope: Build (permissive base) unit shards 1-8 (gallery counts, i18n, 8086 report and BIOS ROM, skip pointers, GUI-scope, gate coverage), the Robot Lab, heavy, light and lightcad browser groups, the Arcade job timeout, and the examples that #2610 reseated without an sb3-creator change (vendor-freshness), so production can deploy again (it serves 6e8f065c6 from 2026-11-15).
- Excludes: CP1 and CARDIAC browser harnesses (lanes/2026-12-09-trainer-browser-mode.md), the CrispBASIC native/WASM workflow and merge gate (lanes/2026-12-09-green-merge-gate.md), CrispBASIC source intake, trainer and Pico supplier pins.
- Folded: #2608, #2590, fix/code-machine-handoffs-dec8, feat/pdp11-v7-command-console (+13 stacked branches).

## Progress 2026-12-09 (afternoon)

- Unit shards: landed separately on main as #2619 (with the C64/CPC message table for the i18n ratchet).
- Toolchain-gated tests: #2617 (AVR, ESP8266, Calliope run in toolchain-gated-tests.yml, 0 skips) merged into #2609.
- sb3-creator pin: #2609 moves it to 980de9f (#297 WebSerial, #298 near-rail seating, #299 reseated examples).
  980de9f contains 09d1407, the pin of checkpoint/dec9-integration-reconcile, which #2609 has merged
  (with its bw-circuit-ui 141d62c and BASIC bindings). The supplier lane need not move sb3-creator again.
- Browser gates: gates follow the current UI (Code help notices, overflow 'To blocks', Debugger view after
  the Controller hand-off, serial in Controller, Code examples picker, collapsed panes); CAD robot projects
  split in three steps. App fixes: touch toggle in the menu row and :where() touch floor; the designer's
  bw-power-off echo no longer cancels a second circuit-machine Run.
- Open: Robot Lab groups (gallery header over bw-sim-lab-examples, steps at the 8-minute cap),
  circuit UX designer checks after the bw-circuit-ui pin, robotview/lightcad3 (never green).

## PUSH FREEZE on integrate/main-green-20261209 (2026-12-09 18:00)

Every push to the branch cancels and requeues the hosted Build (permissive base). Since 14:24, IDE slices
(language correctness, Problems, IDE-03) have been merged in about every 30 minutes, so no full Build has finished
and production still cannot deploy. Until #2609 is merged:

- No more pushes to integrate/main-green-20261209 except fixes for its required jobs (by this lane's owner).
- New work (Code IDE IDE-03+ and later) goes on its own branch based on the current tip (19d930367e), with a PR
  stacked on #2609, and gets merged to main after #2609 lands.

## Merge hold on main (2026-12-09 19:30)

Each merge to main has made #2609 conflict (retro-chips.js), and a conflicting PR runs no CI. Lanes holding
merges to main until this file says #2609 has landed: Compact C64/CPC, CrispCAD SDK pin, Code IDE. #2609 now
also carries the first-load split (code-source-document-record.js, bw-lang/ack-ids.js; 1304 → about 1290 KiB gz on CI).
Further first-load work stacks on #2609 as perf/first-load-lazy.

## Checkpoint 2026-12-11

#2609 merged into main as 578cfcb07 (merge hold lifted). Main's Build on it failed
only `browser (light2)`: the LM741 follower froze at 0.9477146 V, a bw-board
precision op-amp reset bug (bw-board #866, merged as 8ddb4c72). #2664 fixed the
CrispBASIC production expectations. The pin move with the fix, and the heavy
shard's 40-minute ceiling, is #2665. Remaining work and DoDs:
[docs/HANDOFF-2026-12-11-MAIN-GREEN.md](../docs/HANDOFF-2026-12-11-MAIN-GREEN.md).
