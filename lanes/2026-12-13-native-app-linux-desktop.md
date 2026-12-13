# Native application Linux desktop entry (NA-05a / NA-10)

- Owner: native application integration continuation; isolated checkout on PR #2759.
- Branch: `feat/native-app-contracts`; base `364e85e9b12f8f95f93efd8b525c5947792353b0`.
- Status: DONE — implemented and locally qualified; current-head hosted qualification remains required.
- Scope: expose `brickwright app desktop APP-DIRECTORY --out DIRECTORY` for a verified, relocated experimental Linux Arcade application. Write a freedesktop entry derived from the bound application identity and actual executable location. Never silently overwrite a launcher, start the app during generation, mutate its signed/hashed contents or hard-code builder paths in the archive.
- Files: native-app CLI, Linux provider and desktop helper, bin help, native package tests, selected Linux workflow, related CLI/provider/roadmap documentation, and this claim.
- Qualification: exercise the public CLI on a real relocated build; validate the resulting file with desktop-file-utils and check launch resolution, quoting, destination preservation, invalid identities, receipt corruption and lost execute permission. Keep OS floor, icons, menu integration on physical desktops, and non-Linux packages separately scoped.
- Coordination: follows the existing PR #2759 provider and verification work, no supplier or Arcade lowerer/host changes.

## Result

The public command checks the original snapshot, descriptor, receipt, outputs,
provider, source bytes and execute permission before creating an external entry
at the application's installed location. It explicitly refuses unsupported
identities and paths, in-package output and existing launchers. Publication
links the finished file exclusively so a concurrent caller cannot overwrite it.
No installation path is baked into the archive.

The combined native, desktop, lane and mirror run passed 178 tests without
skips. desktop-file-validate accepted the entry; GIO launched the real
relocated ELF with exactly one argument (its own path). The test checks the
actual executable via the child PID, a Unicode display name, spaces, quotes,
backticks, dollar signs and a backslash. Damaged receipts, changed files and
lost owner-execute permission prevent publication. The application files
and receipt remain byte-identical. The test uses SDL dummy drivers and does
not establish physical desktop menu presentation, display or sound output.
