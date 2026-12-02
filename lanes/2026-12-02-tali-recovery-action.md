# Run Tali Forth recovery from Machines

Owner: Codex. Status: DONE in this candidate.
Worktree: /tmp/bw-tali-recovery-action.PwZPR0.
Base: 4ed59d893e620799ab75402198769e36862bd650.

Scope: Tali recovery only. Add a functional-machine worksheet action using the pinned source, existing Tali ROM and paced ACIA. Scope includes its media detail, attachment hook, mirrors and tests. Existing Code IDE controls, ordinary Forth and wired routes keep their ownership.

Machines offers a separate action that fetches the pinned public-domain
worksheet and boots the original Tali framebuffer ROM. The worksheet waits
for a fresh ACIA reply before each next line and treats the two documented
diagnostics as expected receipts. The Controller terminal opens for the result.
Replacing the launch or closing Machines revokes the worksheet's input
ownership.

44 focused tests passed. The rendered Machines action used the live source,
production media loader, exact board and paced serial runner. It saw both
guest diagnostics, dictionary rollback, and anchor returning 42. The edited
JSX parsed, all three tracked mirrors matched, and the expanded browser probe
was syntax-checked.
