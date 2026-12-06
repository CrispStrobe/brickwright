# Repair the 386 drawer readiness control

Owner: Codex Media Lab continuation. Worktree: /private/tmp/bw-drawer-control.yaPCGp/app.
Base: 9b5b64339b74f9e04f1325b1f96776f0da25d444. Branch: fix/i80386-drawer-control-dec6. Status: DONE candidate. Hosted qualification pending.

Scope: the readiness control in test/i80386-hdd-gui-actual.test.mjs that
executes the actual disclosure toggle and formatting expression. Correct its
source extraction after the debugger prompt ownership work. No product,
workflow, browser or engine changes.

The hosted OpenSE BASIC candidate reproduced `Unexpected identifier 'promptCurrent'`
in the drawer readiness test. The extraction had taken the next method along
with the toggle. The corrected test passed with the real drawer and probe
sources, which match the failing PR byte for byte. The neighboring boot and
physical-memory controls also passed.

The source-seal projection reverses only this reviewed test edit. Its three
projection controls and all 58 disk-download controls passed. Product and
workflow bytes are unchanged.
