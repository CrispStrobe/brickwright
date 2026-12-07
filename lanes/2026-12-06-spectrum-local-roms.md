# Local Spectrum ROMs in Machines

Owner: Codex Media Lab continuation. Worktree: /private/tmp/bw-spectrum-local-roms.01INoG/app.
Base: 6272bd1ebfe0ad8b82b29559d925993d3f5167c4. Branch: feat/spectrum-local-roms-dec6.
Status: DONE candidate.

Scope: add a local file row per Spectrum size using the existing functional
Machines launch bridge, with 48K ROM or two 128K ROMs and optional TAP,
including the picker mirror and focused tests. The hosted OpenSE row,
snapshot and TZX handoff, and Board pins have separate lanes.

All 92 Machines and local Spectrum tests passed on the current pins. A
rendered restricted-profile Machines dialog booted a 128K selection only
after both ROM files were present. The headless runner booted both models,
including a 128K program that switched from the editor ROM into BASIC ROM.
A verified OpenSE BASIC ROM loaded the project-owned TAP through the local
48K file path and printed TAPE READY. No installed app launch was needed.

Reconciled with current main and made local TAP checksum validation match
the OpenSE Machines path. The earlier loader accepted an invalid first
block. The tests now reject bad first and second blocks for both models.
Both guests read a known byte through their mounted tape and publish the
resulting video. All 15 focused checks passed with the hosted assembler and
SDCC cases enabled. The rendered restricted-mode picker passed a bad-tape
recovery test, and the Manager mirror matches.
