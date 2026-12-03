# MINIX native C in Machines

- Owner: Codex Media Lab continuation.
- Worktree: /private/tmp/bw-z80-6502-cli.uEiBcL
- Base: 6b62afff931a08eef0a9b300ada8bb7feffa4570
- Status: DONE — candidate
- Scope: Named MINIX 2.0.4 native compiler disk entry, reviewed publisher image preparation, catalog and CLI checks. Keep the existing MINIX floppy and generic HDD paths.
- Verification: the actual publisher gzip and the exact prepared disk each booted with Board `76669a253c78d9a2f2e7ab6365d316f2dc5187f7` through the app's Controller route. Native cc wrote executables returning 42 and 48 from separate boots. MINIX 1.7.5 floppy, lDebug and ALICE Pascal passed their CLI regressions. All 95 focused tests passed, including bad media, the browser file picker and preserving generic 386 pane routing.
- The full fetch-pin audit requires CAD assets absent from this sparse worktree. The new publisher URL is classified in the existing audit and the focused test enforces equality of the desktop and local checksum pins.
