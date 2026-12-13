# Repair virtual Web Bluetooth session ownership

- Owner: Codex.
- Worktree: isolated checkout.
- Base: 8633f6d2c8aacb25e4c7e4ef5a5f3340bf5cd31d.
- Status: Done.
- Scope: Virtual Web Bluetooth chooser and GATT session lifetime for Robot Lab and SPIKE, including stale scene selections, notification ownership, and Scratch Link BLE discovery. Excludes real radios, native Bluetooth carriers, and LEGO guest protocols.
- Qualification: Replay cancelled choosers, reconnects, and deferred GATT operations against simulated peripherals, plus the existing LEGO transport tests.
- Evidence: 214 headless tests passed, including the bundled LEGO extensions over Web Bluetooth and Scratch Link BLE with Jolt physics. The isolated baseline failed 20 regression checks.
