# Connect wired 386DX COM1 to Machines and Controller

- Owner: Codex.
- Worktree: isolated sparse checkout.
- Base: `79a6fbb3bb`, plus `feat/wired-386dx-machines`.
- Status: Host candidate verified. Supplier and integrated app qualification pending.
- Scope: COM1 lesson capability, Machines launch, the existing CircuitTab designer and Controller terminal bridge, and focused host verification. Keep Board and Circuit Editor pins fixed while their qualification is pending. Exclude native-app qualification repairs and general Controller changes.
- Verification: All eight app contracts and six Circuit Editor contracts passed. A headless receipt ran the app handoff and Controller session with Board `083b98fc` and Circuit Editor `d4ba24c`. The 392-wire circuit echoed two UTF-8 lines, refused input after Stop and reported `FLOATING: com1.d0` with that wire removed. All changed JSX parses and the app mirrors match.
- Release: Stage this host candidate without extra CI while the supplier revisions qualify. The current pins hide the COM1 entry. Qualify the combined application after adopting the supplier pins and integrating the separately owned BASIC repairs.
