# Coordinate native application integration landing

- Owner: native application integration continuation.
- Branch and integration: `feat/native-app-contracts`, PR #2759.
- Base: `cbe497a6a7fc6d244552f3f53eadbf1fccbed5d2`.
- Status: CLAIMED — assembling the final combined qualification candidate.
- Scope: carry the existing source/build contracts, authored Arcade Linux provider, filesystem/ELF verification, Arcade simulator preparation and exact board supplier adoption through one selected hosted qualification and guarded landing. This coordinates the existing named implementation lanes; it does not claim their next semantic extensions.
- Landing coordination: following `docs/CI-ON-DEMAND.md` sections 3 and 5, keep further code changes on topic branches while this integration is qualifying. In particular retain new Arcade/native-app and supplier-pin changes for the next batch, so they do not restart this batch's tests. Documentation and independent claim records can continue. This coordination hold ends automatically when PR #2759 merges or closes.
- Qualification: include current main, preserve every tracked path and prior lane, run the focused native/provider and preparation checks, retain exact supplier evidence and package identity, and require the selected current-head hosted checks including full pin-move-chain coverage. Never use a skipped or older-head check as a successful verdict for the candidate.
- Boundaries: the supported new build route is bounded authored Arcade to Linux x86-64. Broader Blocks/pseudocode/BASIC/editor and platform roadmap items remain independently scoped.
