# Preserve saved widgets during guest screen and keyboard placement

- Owner: Codex
- Status: Done
- Base: 19ecc5a631f3e4b7ef36ea87378ca87c53131631
- Worktree: /Users/christianstrobele/code/local/bw-widget-names.KWq4XA/app
- Scope: Machine keyboard steering, GUI screen and input placement, byte-identical tracked copies, and focused Controller and machine tests.

- Verification: 141 tests passed on the VPS against main at `78853fab5` and the pinned Board source, including the shipped gallery Controller layouts and the real 8086 keyboard ROM.
- Negative proof: the original code failed all three collision checks for keyboard, keypad and GUI placement. Updated the LabWired fixture to use the production PyBadge profile and exercise its display routing.
