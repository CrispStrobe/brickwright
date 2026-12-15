# Start the measurement gate's motors after the world runs

- Owner: Claude, repairing the red browser gates of main run 49360772353.
- Base: 77d78cfc5a679e4deb4401ded7f4a5a234c90214
- Status: DONE
- Scope: how `scripts/lib/sim-lab-simulate-ux-gate.mjs` starts the world before it reads the chassis speed. No app change; every assertion and limit stays. This is T8 of `docs/HANDOFF-2026-12-11-MAIN-GREEN.md`.
- Cause: the gate pressed Run and commanded two motors at once. Run raises the green flag after the hub has connected, and its stop ended the commands if they were sent first. The chassis then stood still for the rest of the wait, so a longer limit would not help. The world now starts through the public API without a green flag, as in the connections gate.
