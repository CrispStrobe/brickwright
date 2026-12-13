# Connect Code examples to the Robot Lab loader

- Owner: Codex
- Status: Done
- Base: dece61f142c7c352cd34328303264532e9fec0b3
- Scope: Code picker dispatch, the Robot Lab tab and example loader, GUI event wiring, tracked mirrors, and focused lifecycle tests. Leaves the firmware, gallery scrolling, and robot physics to their existing lanes.
- Qualification: Exercise cold and mounted panes, the two listener orders, cancellation, source ownership, and failure before switching tabs.

- Evidence: 306 Code, Robot Lab, physics, VM and package checks passed after restoring the required fixtures. Twenty-one new cases cover cancellation, lazy startup, errors, route cleanup and prepared scenes. The four Code picker outcome tests fail on the previous sender and pass with the handoff.
