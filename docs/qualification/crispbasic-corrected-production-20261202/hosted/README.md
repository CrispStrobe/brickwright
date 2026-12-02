# Brickwright #2078 / #2073 independent hosted gate review

Both frozen candidates pass their selected eight-job CrispBASIC gate, and every companion workflow and separate automatic push alarm completed successfully. The final raw capture completed on 2026-12-02 at 07:26:02 UTC. This was a read-only review; the integration owner retains the final live identity/protection check and merge.

| Candidate | Source head | Selected PR run | Actual synthetic merge | Result |
|---|---|---|---|---|
| #2078 editor/HTTP composition | `b39135740134d03eade275c56fae0a8ccde31e80` | [46824901797](https://github.com/CrispStrobe/brickwright/actions/runs/46824901797) | `5634e4ea37ca593f866a62eb60caf4f23dc5d10b` | 8/8 |
| #2073 corrected supplier adoption | `365409fbbf48f0a2f3c6fb1d2ed3bae992b7aea6` | [46828910055](https://github.com/CrispStrobe/brickwright/actions/runs/46828910055) | `d6ec6385f98f3cba919414c8530fc7dec5472d52` | 8/8 |

Both synthetic merge objects have current main `88094eada1c9e6d91f618781c2d73d5222e3d5b0` as their first parent and the stated candidate as second parent. Combined #2073 contains exact #2078 and #2058 (`44c4200a238668eef41a46b2a7324b620f7d7698`) history.

## Evidence

- [Final review](final-review.json): exact identities, required job outcomes/steps, companion run paths, page counts, check conclusions, workflow source hashes, and scope qualifications.
- [Final raw snapshot](final-snapshot.json.gz): complete paginated PR/files/reviews/comments/checks/status/runs and all 14 attempt job collections; raw synthetic merge objects; current main before/after collection.
- [Checkout verification](job-checkout-verification.json): all 34 successful selected PR job log identities and public job URLs. Thirty use the correct synthetic merge; two i80386 controls intentionally use source head; two full-CI verdicts consume successful scope/source outputs without a checkout.
- [Full log digests](log-digests.json) and `logs/`: all 34 decoded raw job logs retained as gzip with compressed/decompressed SHA256.
- [Review threads](review-threads.json): no threads for either PR. Formal reviews, comments, statuses and hold labels are also empty in the final snapshot.
- [Initial snapshot](initial-snapshot.json.gz) and `polls/`: preserve the pending-to-completed observation sequence.
- [Digest inventory](sha256.json): every evidence file except the inventory itself.

Each required gate includes locked C99 assets/editor controls, native x64/arm64, WASM, three portable CLI hosts, and production. Both production logs prove a full GUI build, 40 runtime assets, 11 compiler assets, 846 CAD assets, 22 robot projects, 15 actual browser scenarios with 0 failures/skips, and all 3 route probes. #2078 intentionally tests supplier 7385; the combined #2073 tests corrected supplier 944.

The full pagination contains 24 changed files for #2078 and 212 for #2073 (100+100+12), all 5/9 head workflow runs, and 36/48 check-runs. All 42 non-skipped check-runs succeeded; 42 unselected checks were skipped by the existing workflow contracts. Automatic push run 46828904744 is retained separately and does not substitute for the PR run.

## Metadata qualification

GitHub's #2078 PR/run base association still names old `2c8cbe5fc1ecb01c09c926eb1f67f83ab740a995`. This value is preserved unchanged. The actual synthetic commit's parents and all eight required checkout logs prove the current-main 88094 plus source b391 combination. Both PRs remain draft intentionally at this observation. This review does not itself merge or claim downstream main changed.

The separate no-label Build workflow selects its source-check tier; its full-build/unit/browser tiers are explicitly unselected. The dedicated CrispBASIC production jobs both executed in full. No missing or pending dependency is treated as passed. Hosted artifact archive contents are not independently downloaded by this review; proof scope is the full raw API metadata and job logs.
