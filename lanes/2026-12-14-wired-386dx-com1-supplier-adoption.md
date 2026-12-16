# Adopt the qualified 386DX COM1 suppliers

- Owner: Codex.
- Worktree: isolated sparse checkout.
- Base: `4e134483fb840659b4d98786891be15693c5af65`, plus `feat/wired-386dx-com1-host`.
- Status: Candidate verified locally. Full-app acceptance pending.
- Scope: pin the app to qualified Board `083b98fc` and Circuit Editor `951f10d`, including npm lockfiles and derived package, capability and static provenance. Qualify the combined Machines, Circuit and Controller candidate. Exclude native-app repairs, media bytes and workflow policy changes.
- Evidence: [Board full CI](https://github.com/CrispStrobe/bw-board/actions/runs/49222050751) and [Circuit Editor CI](https://github.com/CrispStrobe/bw-circuit-ui/actions/runs/49222754593) passed on the exact supplier revisions now carried by their default branches. The installed-content verifier matched 13,950 Board files and 1,544 Circuit Editor files to the pinned Git packages. Both npm locks select the same package integrity and the test installation resolves one Board engine.
- Local proof: Eight COM1 host checks and eight local BIOS checks passed. The BIOS source commit's ancestry was verified against GitHub separately from the shallow checkout. The real Machines handoff generated a 392-wire circuit with the exact installed packages, echoed UTF-8 and rejected input after Stop. The static records, notices, capability report and census checks passed. All seven 8086 demo ROMs and the assembled 64 KiB BIOS match their shipped bytes.
- Qualification: publish the candidate with push workflows suppressed and dispatch the existing full-app acceptance workflow on that exact head. No other CI requested for this candidate.
