# Lane metadata correction

The captures listed here are preserved byte-for-byte in [followup-evidence.zip](../followup-evidence.zip), under `lane-metadata/`. The archive's `manifest.json` records every entry's byte count and SHA-256. Archive SHA-256: `348e0861fb14b82afa8bba38d9e39707274ebf9bc554780914d14829fd71ae51`.

The complete unchanged lane test at main `a1a9ba16b06fd50a272e8dfe78bf811de09f9b65` inspected all 1,638 claims. Its baseline registered six tests: five passed and the public-path assertion named four claim lines. The original negative path controls and parallel-claim Git merge test passed.

Each named line is replaced only with `- Worktree: isolated VPS checkout.` Owner, branch, status, scope and qualification remain byte-identical. The complete unchanged file then passed 6/6 without skips. All 1,649 materialized tracked files were sealed; only those four line replacements differ. These metadata fixes are carried together in PR #2759 after merging current main. No guard or test exception is introduced.

The `expressions-and-loops` claim was already present in e949. `gameplay-hud` and `sprite-lifecycle` were present in the ordinary tested merge5590. `dialogs-and-game-over` was added by subsequent main. The qualification here is explicitly the four-file repair on main a1a9, not a restatement of the older three-line failure.

- `lane-metadata/native-app-lane-metadata-final-files.json`
- `lane-metadata/native-app-lane-metadata-evidence.json`
- `lane-metadata/native-app-lane-metadata-source-inputs.json`
- `lane-metadata/native-app-lane-metadata.patch`
- `lane-metadata/native-app-lane-metadata-expressions-only.patch`
- `lane-metadata/native-app-lane-metadata-before.log`
- `lane-metadata/native-app-lane-metadata-after.log`
