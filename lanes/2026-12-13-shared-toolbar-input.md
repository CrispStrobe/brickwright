# Repair shared toolbar scrolling and popup input

- Owner: Codex
- Worktree: isolated sparse checkout
- Base: 78de42ed4de9946c89d0c988cc9d746e570fcb9a
- Status: Done
- Scope: Shared editor ScrollRow, Popup and its trigger across Code, Circuit, FPGA, Robots and pixel editor. Excludes editor actions and routing, simulation, and example catalogues.
- Qualification: Replay pointer interruptions, narrow viewports, observer errors and matching menu focus events in headless component tests.
- Evidence: Twenty-one focused failures reproduced on the prior code. Local headless DOM and editor tests cover mobile viewport placement, retired observers, keyboard focus, touch taps and mouse scrolling.
