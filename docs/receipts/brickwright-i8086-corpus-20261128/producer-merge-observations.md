# Canonical producer merge observations

The pin intentionally names the exact tested fix. During qualification the default branch first excluded that fix, then gained it through the ordinary PR merge. The immutable pin did not change.

## Earlier open PR response

```json
{
  "observedDuring": "2026-11-28",
  "url": "https://github.com/CrispStrobe/sb3-creator/pull/268",
  "number": 268,
  "state": "open",
  "merged": false,
  "mergeable": true,
  "draft": false,
  "body": "## Problem\n\nElectrical `set <pin> to <value>` blocks on i8086 emitted the intentionally invalid `BW_I8255:<name>` lvalue marker. Six real gallery programs generated C but failed in SmallerC, including relay, shift-register, motor and retro-console programs.\n\n## Change\n\nAdd the missing i8086 branch to the existing electrical-write opcode. It reads and updates only the target port's shadow byte, preserves other output bits, and publishes the byte through `bw_outb`. The value is evaluated once. Raw electrical levels retain their established meaning regardless of ACTIVE LOW. The existing pin declaration, direction and 8255 mapping checks run before lowering.\n\nThis branch starts at the reviewed consumer pin `b8a8f0b39ec24a5e6daf0ab08b4ee3979db7179a`. Its two-file fix can be adopted independently of later unrelated producer work.\n\n## Validation\n\n- Four focused canonical producer suites: 76 passed, zero failures. New tests cover all three ports, computed/zero/negative values, input/unmapped/missing bindings, and the six affected gallery programs; existing non-i8086 byte goldens remain unchanged.\n- Exact Brickwright corpus at `3f1f9a41d6d986027b41bcec9eb29e55ac1d8331`, actual tracked SmallerC WASM assets with verified Git blob identities: all 61 emitted DEVICE programs compiled in each of four N2f variants, 64 unique bodies, zero failures. The original source failed six programs in every variant.\n- Hosted repository CI remains required before landing. This change makes no board/guest acceptance claim.",
  "title": "Fix i8086 electrical pin writes through the 8255 output shadow",
  "base": "main",
  "base_sha": "96aa1b003a91a7c384eb7bb1f56e065e8a5cbc5f",
  "head": "fix/i8086-electrical-writepin-20261128",
  "head_sha": "e2d9021e746f3bb1de6fe03c8f30bed50437e8ad",
  "head_repo_id": 1041326701,
  "head_repo_full_name": "CrispStrobe/sb3-creator",
  "merge_commit_sha": "83c78f9b527dadd6179e025b5ddd83422db22a62",
  "user": {
    "login": "CrispStrobe",
    "name": "CrispStrobe",
    "email": null,
    "avatar_url": "https://avatars.githubusercontent.com/u/154636388?v=4",
    "id": 154636388
  },
  "requested_reviewers": null,
  "requested_team_reviewers": null,
  "diff": null,
  "comments": null,
  "created_at": "2026-11-28T21:34:26Z",
  "updated_at": "2026-11-28T21:34:30Z",
  "closed_at": null,
  "merged_at": null,
  "commits": 1,
  "changed_files": 2,
  "additions": 73,
  "deletions": 0,
  "display_url": "https://github.com/CrispStrobe/sb3-creator/pull/268",
  "display_title": "Fix i8086 electrical pin writes through the 8255 output shadow"
}
```

## Merged PR response

```json
{
  "url": "https://github.com/CrispStrobe/sb3-creator/pull/268",
  "number": 268,
  "state": "closed",
  "merged": true,
  "mergeable": false,
  "draft": false,
  "body": "## Problem\n\nElectrical `set <pin> to <value>` blocks on i8086 emitted the intentionally invalid `BW_I8255:<name>` lvalue marker. Six real gallery programs generated C but failed in SmallerC, including relay, shift-register, motor and retro-console programs.\n\n## Change\n\nAdd the missing i8086 branch to the existing electrical-write opcode. It reads and updates only the target port's shadow byte, preserves other output bits, and publishes the byte through `bw_outb`. The value is evaluated once. Raw electrical levels retain their established meaning regardless of ACTIVE LOW. The existing pin declaration, direction and 8255 mapping checks run before lowering.\n\nThis branch starts at the reviewed consumer pin `b8a8f0b39ec24a5e6daf0ab08b4ee3979db7179a`. Its two-file fix can be adopted independently of later unrelated producer work.\n\n## Validation\n\n- Four focused canonical producer suites: 76 passed, zero failures. New tests cover all three ports, computed/zero/negative values, input/unmapped/missing bindings, and the six affected gallery programs; existing non-i8086 byte goldens remain unchanged.\n- Exact Brickwright corpus at `3f1f9a41d6d986027b41bcec9eb29e55ac1d8331`, actual tracked SmallerC WASM assets with verified Git blob identities: all 61 emitted DEVICE programs compiled in each of four N2f variants, 64 unique bodies, zero failures. The original source failed six programs in every variant.\n- Hosted repository CI remains required before landing. This change makes no board/guest acceptance claim.",
  "title": "Fix i8086 electrical pin writes through the 8255 output shadow",
  "base": "main",
  "base_sha": "96aa1b003a91a7c384eb7bb1f56e065e8a5cbc5f",
  "head": "fix/i8086-electrical-writepin-20261128",
  "head_sha": "e2d9021e746f3bb1de6fe03c8f30bed50437e8ad",
  "head_repo_id": 1041326701,
  "head_repo_full_name": "CrispStrobe/sb3-creator",
  "merge_commit_sha": "83b9890e56df052e5cf408a1f3fb421eee76016b",
  "user": {
    "login": "CrispStrobe",
    "name": "CrispStrobe",
    "email": null,
    "avatar_url": "https://avatars.githubusercontent.com/u/154636388?v=4",
    "id": 154636388
  },
  "requested_reviewers": null,
  "requested_team_reviewers": null,
  "diff": null,
  "comments": null,
  "created_at": "2026-11-28T21:34:26Z",
  "updated_at": "2026-11-28T21:57:47Z",
  "closed_at": "2026-11-28T21:57:47Z",
  "merged_at": "2026-11-28T21:57:47Z",
  "commits": 1,
  "changed_files": 2,
  "additions": 73,
  "deletions": 0,
  "display_url": "https://github.com/CrispStrobe/sb3-creator/pull/268",
  "display_title": "Fix i8086 electrical pin writes through the 8255 output shadow"
}
```

## Git ancestry

`git merge-base --is-ancestor <pinned revision> origin/main` returned zero after fetching the merge.

```text
83b9890e56df052e5cf408a1f3fb421eee76016b 96aa1b003a91a7c384eb7bb1f56e065e8a5cbc5f e2d9021e746f3bb1de6fe03c8f30bed50437e8ad Merge pull request #268 from CrispStrobe/fix/i8086-electrical-writepin-20261128
```
