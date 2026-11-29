# Projection correction and supporting CI evidence, 2026-11-29

## Exact source correction

Source commit `f61e4f2614a71411a59e1f873ef809b088e7450a` has tree `e1bcb077550d5b9caec6a9dd87bb62e704661746` and parent `f02e6ba95aeef65b79863603b87386590ef919c7`. It is reachable on `fix/crispbasic-projection-overlap-20261129`.

The parent is GitHub's actual PR 1894 synthetic merge, tree `f11938a196ffdb44cd97e5ae176b5aa457565c8b`, with parents `8efdf01f1bde6c0d100f148effc592f5c80ce38a` and `e40e2ef4cf2b59a8f55d560824d00cf8659f0f97`.

Both inherited helpers expected to remove the reusable-call trigger after the existing strict adapter had already removed it. The correction gives that adapter sole ownership, validates the projected predecessor trigger, and keeps the existing malformed-call test bound to the exact first-validator error. Only two helper files and that one test file change. Workflow bytes, supplier inputs, the giant HDD control, all historical digest constants, and the central strict adapter retain their parent bytes and modes.

The same complete 11-file policy, historical-control, pin and supplier suite measured:

| Source | Tests | Pass | Fail | Skip/cancel/TODO |
| --- | ---: | ---: | ---: | ---: |
| Exact synthetic parent f02 | 147 | 143 | 4 | 0 |
| Corrected tree e1bcb077 | 147 | 147 | 0 | 0 |

Both scans judged 15,148 files, including 197 receipts, with 8,042 role exclusions and zero unreadable files. A supplemental invocation of the actual corrected helpers proves two byte-identical outputs against the qualified e40 helpers and 14 exact missing, duplicated, malformed, misplaced, and already-projected-input refusals. Unrelated suffix bytes remain visible.

Complete before/after source, transcripts, commands, environment, source bindings and refusal output are in `projection-overlap-f61e4f26-full-evidence.tar.xz`:

- 189,220 bytes; 29 members, all read back and byte-compared.
- SHA-256: `1e196f131f6b2e4f2631b6a64a389e5ab17595645529dc0f4d4bf31a5172cf5d`.
- Git blob: `5a55b1a4920e12b68fcb8111ce2a3b659d8f7407`.
- Original baseline log SHA-256: `c1840041bd61fe9887e5b90787fdc71a1b2f161c4f84561c9903594afcfcb0e2`.
- Corrected log SHA-256: `7ce9891d75194679dc5ef0b414953047b1142e35591e9bb068e3dd76412111cf`.

## Supporting automatic CI at frozen head e40

Frozen PR head `e40e2ef4cf2b59a8f55d560824d00cf8659f0f97` has tree `f3e7e9bd95984ae8b1e4ef01f12aa5d1b377bdb3`. Its actual synthetic checkout f02 has the different tree recorded above because main advanced. The retained immutable Git identities and complete checkout logs establish each result; initial PR API base metadata was stale.

| Automatic PR run | Result | Actual checkout | Scope |
| --- | --- | --- | --- |
| [Vendor freshness](https://github.com/CrispStrobe/brickwright/actions/runs/46293556051) | Success | f02 | 2/2 and 4/4 checks; service snapshot and gallery checks; report-only Board freshness notice |
| [386 controls](https://github.com/CrispStrobe/brickwright/actions/runs/46293556040) | Success | e40 | 84/84; 13 specialized jobs unselected by their exact conditions |
| [CARDIAC](https://github.com/CrispStrobe/brickwright/actions/runs/46293556039) | Success | f02 | 38/38 plus 10 authored-harness browser checks on each React 18.3.1 and 16.14.0 |
| [ACK CP/M](https://github.com/CrispStrobe/brickwright/actions/runs/46293556014) | Success | f02 | 10/10 real compiler checks; real CP/M program terminated after 84,173 steps and printed primes: 10 |

The CARDIAC harness explicitly reports `fullApplicationBuild: false`. The 386 success does not cover the newer f02 helper overlap, because that job explicitly checked out the PR head. Nine specialized 386 jobs have explicit false conditions, three require distinct label events, and actual-v9 requires manual dispatch. The supplied `ci:build` selection does not enable them.

The exact same-head census contains six PR runs, zero push duplicates and no invalid-workflow records. Build and dedicated CrispBASIC qualification are outside this supporting report. PXT, CP1 and debugger were unselected; their unchanged path filters match none of the actual PR's changed paths.

Complete four terminal logs, API/job/artifact metadata, exact policy/source bindings, selection proof and the original projection reproduction are in `pr1894-support-e40e2ef4-full-evidence.tar.xz`:

- 134,040 bytes; 23 members, all read back and byte-compared.
- SHA-256: `7f45327adf55e929029e8ba4ee066136458d71d2928087fee8be727a29de673f`.
- Git blob: `be3b4ac1666ff9a1fed6752d9116c03ba05ae63a`.

CARDIAC artifact 15322199603 and ACK artifact 15322444178 are recorded with official sizes/digests; their payloads were not downloaded. Final identity reads retain CrispBASIC main `3cf0ec841028534ba0a7aafc3cb7bd2719879eb8` with zero open PRs, and consumer PR 1884 closed and merged at `d32bfb0a81ada09e18c2f37fcf06222d783d3e29`. Its original head `006f8a3dc6be184ae9031707d95a8c64bda73edf` and merge are both ancestors of f02.

This checkpoint records the measured sources and preserves the failed baseline. It does not claim complete production qualification of the final integration.
