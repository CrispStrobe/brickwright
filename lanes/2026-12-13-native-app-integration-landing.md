# Coordinate native application integration landing

- Owner: native application integration continuation.
- Branch and integration: `feat/native-app-contracts`, PR #2759.
- Base: `cbe497a0c7605f51e37e127f119b59d8a9517d7c`.
- Status: BLOCKED on repository-wide integration failures; the landing hold is released.
- Scope: carry the existing source/build contracts, authored Arcade Linux provider, filesystem/ELF verification, Arcade simulator preparation and exact board supplier adoption through one selected hosted qualification and guarded landing. This coordinates the existing named implementation lanes; it does not claim their next semantic extensions.
- Landing coordination: RELEASED. Independent work can proceed. The first full qualification found failing checks outside the app provider; there is no project-wide hold while these are resolved. Keep work on the app contracts and provider coordinated through #2759.
- Qualification: include current main, preserve every tracked path and prior lane, run the focused native/provider and preparation checks, retain exact supplier evidence and package identity, and require the selected current-head hosted checks including full pin-move-chain coverage. Never use a skipped or older-head check as a successful verdict for the candidate.
- Boundaries: the supported new build route is bounded authored Arcade to Linux x86-64. Broader Blocks/pseudocode/BASIC/editor and platform roadmap items remain independently scoped.

The [Linux package](https://github.com/CrispStrobe/brickwright/actions/runs/49172188778)
passed 125/125 tests. The actual downloaded ELF independently reproduced all
four frames and sound observations. The [full integration](https://github.com/CrispStrobe/brickwright/actions/runs/49172200030)
found additional failures, including frozen pin history, debugger and external
ROM test coverage. Exact-head CI remains required before merge.
