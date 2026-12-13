# Coordinate native application integration landing

- Owner: native application integration continuation.
- Branch and integration: `feat/native-app-contracts`, PR #2759.
- Base: `cbe497a0c7605f51e37e127f119b59d8a9517d7c`.
- Status: DONE — implementation assembled for PR #2759; merge remains subject to current-head checks.
- Scope: carry the existing source/build contracts, authored Arcade Linux provider, filesystem/ELF verification, Arcade simulator preparation and exact board supplier adoption through one selected hosted qualification and guarded landing. This coordinates the existing named implementation lanes; it does not claim their next semantic extensions.
- Landing coordination: the integration unifies the existing provider lanes; new semantic work remains separate. The qualification hold ends on landing or closure of PR #2759.
- Qualification: include current main, preserve every tracked path and prior lane, run the focused native/provider and preparation checks, retain exact supplier evidence and package identity, and require the selected current-head hosted checks including full pin-move-chain coverage. Never use a skipped or older-head check as a successful verdict for the candidate.
- Boundaries: the supported new build route is bounded authored Arcade to Linux x86-64. Broader Blocks/pseudocode/BASIC/editor and platform roadmap items remain independently scoped.

Local result: 178 native, desktop, lane and mirror checks passed without skips,
including actual relocated ELF execution and GIO launcher resolution; 26 Arcade
preparation and 39 package checks passed. The original Linux candidate was
reconstructed with its exact tested tree. The separate gallery browser fix
requires hosted Chromium. Upstream board qualification: [49167366539](https://github.com/CrispStrobe/bw-board/actions/runs/49167366539).
