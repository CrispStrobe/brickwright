# Qualify the ACE KIM Machines launch without a browser

Owner: Media Lab integration, branch `feat/ace-kim-headless-dec5`.
Worktree: `/private/tmp/bw-ace-library.3IoG7W/app`.
Base: `6bcea9c2f`. Status: DONE.

Own the Brickwright-side ACE KIM command-line launch proof and its focused
tests. Exercise the app's production image loader and pinned Board engine.
Exclude the Media Lab proofs, emulator and GUI runtime.

Local qualification used Board pin `b63701e58f47b949503a0779eb8453bab3262c91`.
The default test run passed all three offline cases. The opt-in run passed
all four cases, including downloading both published ROMs, booting the
monitor, depositing `$5A` by keypad and reading it from the LCD after reset.

```sh
BW_ACE_KIM_LIVE=1 node --test test/ace-kim-library.test.mjs
```
