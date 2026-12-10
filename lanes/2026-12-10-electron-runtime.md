# Electron Starter runtime on the integrated Code tab

- Owner: Codex, Electron Starter integration
- Worktree: isolated electron-runtime
- Status: DONE (2026-12-10)
- Base: bd78d3ed0b6c7926ad6f57f3281b5543f16b8d83 (integration #2637, including the 679dc6f supplier intake)
- Scope: independent follow-up to the 9 December intake on a stacked branch. Integrate the #2644 preview, adopt CrispStrobe/crispbasic#156 at bf22db1d, update the compiler lock and runtime packaging, and qualify the mirrored in-app BASIC controls and tests. The existing integration branches and main remain untouched.
- Qualification: The vendored source matches the supplier pin. The 91 interpreter assets and 20 compiler assets verified, as did the GUI mirrors. Chromium passed all 58 checks including 36 bilingual journeys, Web Audio, timed keys and preservation of edited listings. The focused Code harness exercises the production renderer and interpreter. The full distribution was outside this check.
