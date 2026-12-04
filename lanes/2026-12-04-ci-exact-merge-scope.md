# CI scope from the checked-out pull request merge

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-ci-pr-scope.UQFReb
- Base: d31033cd1
- Status: DONE in candidate
- Scope: The build workflow change-scope step, the path readers it invokes and a regression for a moving pull request base. Preserve the existing tier and path classification rules.
- Failure: https://github.com/CrispStrobe/brickwright/actions/runs/47334636746/job/145065697106

The scope job now compares the checked-out event merge to its first parent.
A shallow checkout fetches both parents. Deleted and renamed paths remain in
scope, including names with embedded line breaks. The existing classifiers and
CI tier admission controls are retained. All 24 scope and trigger checks passed,
including a real shallow checkout whose live base advanced after the merge.
