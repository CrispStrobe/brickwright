# Editable Tali Forth recovery worksheet in Code

Owner: Codex. Status: DONE in this candidate.
Worktree: /tmp/bw-tali-code.8KXYDX.
Base: 6f81112b97f3abd4786892d4dae6fecfb2bab5b5.

Stacked on #2111. Scope: Tali-only Machines editor handoff, current-source runnable Forth draft, its receipt tests and tracked GUI mirrors. Existing wire and other Code IDE controls belong to their current lanes.

Edit worksheet in Code boots the interactive Tali guest and opens the pinned
source as Forth. Run and the green flag use a fresh functional guest and the
current Code text. A stale launch cannot continue feeding ACIA when the
source changes. The stock run action and breadboard path remain separate.

28 focused tests passed. The rendered Machines edit action and production
GUI-to-runner handoff opened the exact source and ran edited worksheets that
returned 43 and 44 on the pinned 65C02. A separate guest run compiled a
multiline definition and printed 16 on the same line as the completion prompt.
The browser test now covers Code Run and green flag. JSX parsed and mirrors
matched.
