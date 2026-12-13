# Repair virtual Web Bluetooth session ownership

- Owner: Codex.
- Worktree: isolated checkout.
- Base: 8633f6d2c8aacb25e4c7e4ef5a5f3340bf5cd31d.
- Status: Active.
- Scope: Virtual Web Bluetooth chooser and GATT session lifetime for Robot Lab and SPIKE, including stale scene selections and notification ownership. Excludes real radios, native Bluetooth carriers, and LEGO guest protocols.
- Qualification: Replay cancelled choosers, reconnects, and deferred GATT operations against simulated peripherals, plus the existing LEGO transport tests.
