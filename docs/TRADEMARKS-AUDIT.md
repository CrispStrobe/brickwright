# Trademark audit: "LEGO" in Brickwright (2026-12-15)

The owner's rule of 2026-12-15: we do not call our own things "LEGO …"; we use "Brick …" or a
neutral name. LEGO is named only nominatively: to say which LEGO products we support (SPIKE Prime,
MINDSTORMS NXT/EV3/RCX, WeDo, BOOST, Powered Up, Technic), for LDraw parts and for Scratch extension
names. Wherever LEGO products are named, this disclaimer must be in reach:

> LEGO®, MINDSTORMS, SPIKE, WeDo, BOOST, Powered Up and Technic are trademarks of the LEGO Group,
> which does not sponsor, authorize or endorse this project.

(List adjusted to the marks a page actually names.)

## Method and counts

Every tracked text file of `origin/main` at `8303d58fd6` was searched case-insensitively for
`lego`: 5,156 occurrences in 1,062 files (binary matches such as `nqc.wasm` excluded). The counts
below come from a path and line classifier; class (a) was then reviewed by hand, line by line, in
every user-visible surface (UI strings in English and German, the only two locales the repo ships;
menu and block labels; extension library; app permission texts; App Store texts; README and docs;
page titles and manifests; printed or downloaded files).

| Class | Occurrences | Files | Rule |
|---|---:|---:|---|
| (a) our own feature or text named "LEGO …" | 29 | 15 | rename (list below) |
| (b) nominative: a LEGO product, hub, part, company or file format is named | ~1,300 | ~245 | keep; make sure the disclaimer is in reach |
| (c) never change, of which: | ~3,830 | ~830 | |
| — vendored, third-party or generated (LDraw library, `.ldr` models, licence texts, THIRD-PARTY-NOTICES, `packages/` upstream trees, bundled CrispStrobe/extensions at their pinned hashes, CAD SDK build) | 1,684 | 286 | byte-identity gates |
| — historical records (receipts, validation logs, lanes, CI ledgers, workflows) | 625 | 238 | history is not rewritten |
| — tests and scripts | 660 | 149 | follow the code they test |
| — identifiers (extension ids `legopoweredup`, `legoboostunified`, `legonxt`, `legorcx`, …; `LEGO_SERVICE`, `LEGO_COMPANY_ID`, storage keys, file names, protocol constants such as the `LEGO` RBF signature) | 451 | 48 | renaming would break saved projects, protocols or links |
| — internal code comments (not shown to users) | 227 | 106 | not user-visible |
| — `packages/scratch-gui` mirrors of `overlay/` | 187 | 32 | follow the overlay |

Class (b) dominates and is correct as it is: extension library names ("LEGO BOOST", "LEGO SPIKE Prime /
Robot Inventor", "LEGO MINDSTORMS EV3", Scratch's own "LEGO Education WeDo 2.0"), Robot Lab texts about
real LEGO parts and builds (lessons in `static/sim-lab/lessons/*.{en,de}.json`), LEGO Digital
Designer import messages, the "Save as LEGO MINDSTORMS (.lms)" menu item, Bluetooth permission
texts ("connect to LEGO hubs") and the hardware docs.

## Class (a): renamed

| Where | Before | After |
|---|---|---|
| Robot Lab tab, translator description (`gui.jsx`, its `packages/` mirror, extracted `translations/messages/.../gui.json`) | "Brickwright Robot Lab (3D LEGO model and physics) tab" | "… (3D brick model and physics) tab" |
| Camera Capture block "begin scan session [NAME]", default value | `LEGO scan` | `brick scan` |
| iOS and macOS camera permission text (`Info.plist`, `Info.ios.plist`) | "photo projects such as LEGO scanners" | "photo projects such as brick-built scanners" |
| Robot Lab connect error (`lab-connection-coordinator.js`) | "Load a program using the matching LEGO extension before connecting." | "… the matching hub extension …" |
| `package.json` description | "… and LEGO extensions." | "… and extensions for LEGO® hubs." |
| App Store keywords en-US / de-DE (`docs/app-store-metadata.md`) | `LEGO` | `robotics` / `Robotik` (a third-party mark does not belong in store keywords) |
| `docs/SIM-LAB.md` (Robot Lab user doc) | "the **real** LEGO extensions", "the program's LEGO extension" | "hub extensions", "hub extension" |
| `docs/LEGO-ARCHITECTURE.md` title and text | "LEGO architecture", "LEGO extension suite", "Scratch-with-LEGO-blocks", "LEGO blocks", "the LEGO extensions", "LEGO brick model/sim" | "Brick hub architecture (support for LEGO® hubs)", "suite of hub extensions for LEGO hubs", "Scratch-with-hub-blocks", "hub blocks", "the hub extensions", "hub (brick) model/sim" |
| `docs/plans/2026-09-26-lego-architecture-next.md` title | "LEGO architecture: plan …" | "Brick hub architecture (support for LEGO® hubs): plan …" |
| `docs/LWP3-VIRTUAL-HUB-NOTES.md`, `docs/SIM-LAB-PLAN.md` (×3), `apps/tauri/.../scratch-link-swift/README.md` | "LEGO extensions" | "hub extensions" |

## Disclaimer: where it is now

| Surface | State |
|---|---|
| `README.md`, section "Trademarks" (was "Affiliation and trademarks") | full list, owner's wording |
| `docs/DISTRIBUTION.md`, section "Trademarks" | same text as README |
| About dialog, "Affiliation" (`menu-bar/bw-about.jsx`, en and de) | full list; German umlauts fixed |
| Getting-started dialog (`gui/starter-journeys.jsx`) | already present for the marks it names (LEGO®, SPIKE™, Technic™); unchanged |
| Printed / PDF building instructions (Robot Lab "Instructions" → Print) | new line on the parts-list page, en and de, plus "not an official LEGO publication" |
| App Store and TestFlight descriptions en-US / de-DE | full list in all four |
| `docs/SIM-LAB.md` | full list (was LEGO® only) |
| `docs/LEGO-ARCHITECTURE.md` | full list appended |

## Deliberately left

- **File names and identifiers**: `docs/LEGO-ARCHITECTURE.md`, `docs/LEGO-SPIKE-ROUNDTRIP-COMPLETENESS.md`,
  `test/lego-architecture-status.test.mjs`, `legoHubsDialect.js`, extension ids, BLE service constants,
  poster files `static/extension-posters/lego*.png`. Renaming breaks links, saved projects or gates.
- **Bundled CrispStrobe/extensions** (`overlay/scratch-vm/src/extensions/crispstrobe/{ev3comprehensive,
  legoboostunified,legonxt,wedo2unified,spikeprimeBridge,legospikeprimeBLE,…}`): their headers read
  "LEGO EV3 Universal", "LEGO Boost Universal", "LEGO NXT Universal", "LEGO WeDo 2.0 Universal",
  "LEGO Spike Bridge", "LEGO Spike Prime (BLE Alt)". They are pinned by hash
  (`bundled-upstream-pins.json`), so the rename belongs upstream in CrispStrobe/extensions, then a
  re-vendor. The extension library shows Brickwright's own names for them, which are product names.
- **CAD SDK build** (`static/cad-sdk/NOTICE.txt`, "no imports from Scratch or the LEGO simulation"):
  generated by CrispCAD; fix the wording there and rebuild.
- **Shipped release notes** ("What to Test" 0.1.10–0.1.18 in `docs/app-store-metadata.md`): they record
  what was sent to testers and are not rewritten.
- **PLAN.md, ROADMAP.md, HISTORY.md, notes/**: being restructured on `docs/plan-history-notes`
  (#2808); their few "LEGO and specialized labs" / "LEGO recovery" phrases are product-support uses.
- **Code comments** such as "the LEGO journey" or "LEGO hub words": not user-visible.
- **Model notices** in `test/fixtures/model-files/*` and `static/sim-lab/licenses/*`: authors' own
  texts, retained as supplied.
