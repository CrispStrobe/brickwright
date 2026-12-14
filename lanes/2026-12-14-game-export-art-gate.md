# Restore authored artwork in Pseudocode game exports

- Owner: Codex.
- Worktree: isolated sparse checkout.
- Base: `05f51b81ccc260e5f11566b48b536ef0655c5c4d`.
- Status: Candidate verified locally. App qualification pending.
- Scope: Fix the registration bypass in `pseudocode-game-source.js` exposed by Brickwright PR #2781, with an export regression. Reuse the already published Arcade vocabulary refresh from the native-app topic without duplicating its implementation. Exclude native-app render fixes, supplier pins, and CI policy.
- Verification: The cold export test first failed on unregistered `skyline-swoop/intro` artwork. After restoring the registration path, the same test retained the SVG bytes in both web and pygame packages. All 18 focused export, Circuit load and wired 386DX launch tests passed.
- Vocabulary: The generator reproduced the file published by the native-app topic at `00dee7349` byte for byte. Its `--check` passed against this candidate's pins.
