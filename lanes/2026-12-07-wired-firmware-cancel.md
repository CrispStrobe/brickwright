# Cancel the wired firmware handoff when Machines closes

Done. Codex Code and Media Lab session.
Worktree /tmp/bw-wired-firmware-cancel.N9HbwW/app. Main base e8a35d70ddaa882f90ec5bb0a7b07be731e1dcc0.

MACHINE-01. Own cancellation for wired firmware and saved wired configurations after Machines hands them to Circuit. Scope is the two handoff callbacks, their tracked mirrors, and the rendered regression check.

Scope extension: share the existing launch-control factory in run-machine.js and wire it through CircuitTab attachment completion so a cancelled request cannot start after media dispatch. Include tracked mirrors and the starter attachment test.

The rendered close-after-download test failed before the change. Both
rendered wired cancellation checks and 63 Machines, launcher, and Circuit
wiring checks passed. The dispatched ROM test verifies ownership is released
when the abort happens after Circuit sends the firmware to the debugger.
