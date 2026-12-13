# Native application Linux desktop entry (NA-05a / NA-10)

- Owner: native application integration continuation; isolated checkout on PR #2759.
- Branch: `feat/native-app-contracts`; base `364e85e9b12f8f95f93efd8b525c5947792353b0`.
- Status: CLAIMED — final integration batch addition while the supplier is qualifying.
- Scope: expose `brickwright app desktop APP-DIRECTORY --out DIRECTORY` for a verified, relocated experimental Linux Arcade application. Write a freedesktop entry derived from the bound application identity and actual executable location. Never silently overwrite a launcher, start the app during generation, mutate its signed/hashed contents or hard-code builder paths in the archive.
- Files: native-app CLI, Linux provider and desktop helper, bin help, native package tests, selected Linux workflow, related CLI/provider/roadmap documentation, and this claim.
- Qualification: exercise the public CLI on a real relocated build; validate the resulting file with desktop-file-utils and check launch resolution, quoting, destination preservation, invalid identities, receipt corruption and lost execute permission. Keep OS floor, icons, menu integration on physical desktops, and non-Linux packages separately scoped.
- Coordination: follows the existing PR #2759 provider and verification work, no supplier or Arcade lowerer/host changes.
