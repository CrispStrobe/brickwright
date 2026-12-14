# Stage the Linux deployment audit on the coherent native app base

- Owner: Codex.
- Worktree: isolated app checkout.
- Base: native app `e9496d360` (PR #2759), audit `62efdf1b3` (PR #2784).
- Status: DONE on `integrate/native-linux-deployment-audit`. Landing follows the native base.
- Scope: stage the existing audit artifacts on an integration branch with the exact native source, controls and supplier metadata. The independent audit job already passed. Verify the combined checkout without changing the auditor, either PR, the wired package candidate or the supplier pins. Publish with no additional workflow dispatch.

The auditor, CLI, Linux fixtures and workflow match the blobs exercised by
the [31 successful Linux checks](https://github.com/CrispStrobe/brickwright/actions/runs/49264811682).
The native base's manifest, both package locks and supplier pins are
unchanged. All 1,217 local source checks and the previously red live
GUI dependency declaration control passed on Node 22.23.5.

The complete [Linux 386 controls](https://github.com/CrispStrobe/brickwright/actions/runs/49276276819)
passed on the exact native base. Its controls and their implementation inputs
are unchanged in the integration checkout. The optional macOS controls run
has six failures in Linux-specific Python and fixture paths, including
`os.O_PATH` and `sys.orig_argv`. The two existing PRs were left on their
original branches and no additional workflow was dispatched.
