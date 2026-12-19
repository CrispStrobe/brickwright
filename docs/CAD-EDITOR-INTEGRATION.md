# Optional CAD Editor

The CAD tab is a host for Brickwright CAD's existing editor and core. There is
no second CAD implementation in Lite. Build the SDK in the CAD repository and
pin its browser bundle, worker, WASM and notices here:

```sh
# In a clean CAD checkout containing the SDK packaging entry:
npm run build:brickwright-sdk
# In Lite:
node scripts/sync-cad-sdk.mjs /path/to/brickwright-cad
node scripts/sync-cad-sdk.mjs /path/to/brickwright-cad --check
npm run integrate
BW_ENABLE_CAD=1 npm run build:gui
```

`overlay/scratch-gui/static/cad-sdk/manifest.json` records the exact source
commit and SHA-256 of every file. The SDK uses the same `mountCadEditor`,
`createCadSession`, document validation, geometry worker, shape library,
precision controls and selection arithmetic as standalone CAD. Host callbacks
provide file import/export, autosave and the global Undo/Redo surface. Native
exports use Brickwright's existing Files/share integration.

The app asks for `sdk.js` and `cad-assets/manifold.wasm` with the SDK's commit in the address (`?v=<commit>`, set at build time
by `PinnedCadSdkPlugin`). Their names stay the same across updates and the service worker answers them from its cache first, so
without it a returning user's first visit ran the old SDK against a server that no longer had its other files.

## Visibility and lifecycle

The build flag is off by default, as with FPGA. Shipping web builds explicitly
compile it alongside FPGA, while the user preference stays off. A build without it has no CAD
tab, setting or copied SDK assets. A build with it still defaults to CAD **off**.
Turn it on under Settings → Workspace → CAD Editor. The tab is appended after
Robots so the Code/Circuit/FPGA/Robots indices stay unchanged. Toggling FPGA
keeps the active Robots or CAD surface selected as optional tab indices shift. Enabling the
setting adds the tab; the SDK/worker load only when CAD is first opened.

A host-owned session keeps undo history while switching tabs or turning the
setting off/on. Disabling the setting disposes the viewport and worker and
returns an active CAD tab to Robots. CAD's Shadow DOM contains its styles and
controls. Loading another project replaces its document and resets its session
history. Unsupported CAD documents remain preserved and show a load error if
someone tries to edit them.

## Projects

The compatible SDK sidecar `brickwright/cad.json` travels separately from
`brickwright/state.json`, with a 16 MiB bound. It is carried even in CAD-off
builds, without loading the SDK. Its raw document stays intact, including future
versions. The full CAD validator runs before mounting/editing a design. The
archive loader checks the sidecar envelope before changing any project state.
The storage transaction and VM-load rollback include CAD. Loading a project
without CAD clears the previous CAD document rather than leaking it into the
new project.

Autosave uses `bw-cad-document`; visibility uses `bw-cad-enabled` and is a device
preference, not project content. A live document cache lets SB3 saves include
the current design if localStorage is full; the UI reports that the file must
be saved to keep that session's work.

## Checks

```sh
node --test --import ./scripts/lib/register-gui-scope.mjs test/cad-project-bundle.test.mjs test/bw-cad-preferences.test.mjs
node scripts/verify-cad-editor.mjs --sdk-only
# After a BW_ENABLE_CAD=1 GUI build:
node scripts/verify-cad-editor.mjs
node scripts/verify-cad-editor.mjs --ipad
# For a build made with BW_ENABLE_CAD=0:
node scripts/verify-cad-editor.mjs --expect-absent
```

The SDK check evaluates a real WASM solid and preserves a session across
viewport disposal/remount. The GUI check covers default-off visibility, lazy
loading, the Settings toggle, the real shape library, persistence and host Undo.
`--ipad` uses an iPad-sized touch viewport in Chromium; it is not a physical-device
UI test. `--expect-absent` verifies that a CAD-excluded build stays excluded even
with a saved opt-in. `BW_GUI_BUILD_ROOT` can select a separate compiled directory.
For concurrent native/frontend work, webpack accepts `BW_GUI_OUTPUT_DIR` so an
active native build keeps its frontend inputs unchanged.

## Next parity steps

The two editors share rectangle intersection math, touch arithmetic and core
transform arithmetic already. With CAD hosted through its SDK, future CAD
improvements flow through a pinned SDK update. Camera pointer intents are shared
and pinned too (`src/lib/editor-interaction/camera-pointer.js`); precision/readout
formatting remains a possible next extraction. Robots keeps its fixed
Technic dimensions, connector snapping and physics model; the SDK retains its
solid document and millimetre/Z-up coordinate system. CAD-to-Robots geometry
export already exists in the CAD adapter; enabling simulated custom parts still
requires explicit authored connectors and collision metadata.

## Release synchronization

After building and pinning its SDK, the CAD repository offers a read-only
cross-check of the exact SDK hashes and source revision, the shared interaction
modules and the common Jolt release and SHA-512:

```sh
# In the clean CAD checkout, after build:brickwright-sdk and sync-cad-sdk:
npm run verify:brickwright-sync -- /path/to/brickwright
```

The simulation, renderer and model catalogue stay in the shared CAD SDK; host
changes provide visibility, SB3 persistence and program commands rather than a
forked editor. Pin the complete SDK directory, including its lazy catalogue
chunks, workers, WASM and notices. A pin update does not replace an installed
Brickwright binary; that application must be rebuilt to ship the new bundle.

## Shared fixes upstreamed on 15 November 2026

CAD PRs #53 and #54 merge the simulation work and embedded-library/appearance
fixes into `CrispStrobe/brickwright-cad` main. PR #55 updates archive regression
coverage for the source-details disclosure. Lite pins source
`89b379b8df0a1f273025a1892dec12663081655f`, already included in CAD main.
The SDK owns the catalogue, thumbnails, source insertion, simulation UI and
light/dark palette. Lite supplies its persisted colour preference and retains
SB3/VM adapters. Changing colour mode preserves the editor session and history.

Before pinning future shared changes, build a clean CAD checkout and run:

```sh
node scripts/sync-cad-sdk.mjs /path/to/cad-worktree
node /path/to/cad-worktree/scripts/verify-brickwright-sync.mjs "$PWD"
```

Local validation: 49 focused CAD unit tests; three embedded regressions on iPad
WebKit (catalogue/thumbnails/preview/insertion, simulation close, light/dark
contrast); Chromium coverage of the same behavior plus both archive flows;
seven Lite CAD host/VM/persistence unit tests; production webpack build; all ten
emitted SDK asset hashes verified. These source changes require a new native app
build before appearing in an installed app.

The updated production host check (`verify-cad-editor.mjs --ipad`) also passes:
lazy catalogue/preview loading, live dark/light switching with an unchanged
session/history, shape creation, CAD/FPGA toggles, persistence and global Undo.
The check waits for asynchronous shape insertion and respects Settings sections
that remain expanded across menu openings.

## TestFlight delivery: 0.1.33

The iOS/iPad and macOS packages were rebuilt from native source commit
`98b38d047` with the tested CAD SDK and uploaded to App Store Connect.
Both builds are VALID and IN_BETA_TESTING for the internal group. Both are also
assigned to the external group and submitted for beta review; Apple reports
WAITING_FOR_BETA_REVIEW. English and German tester notes were read back and
verified against `docs/app-store-metadata.md`.

The signed package hashes, source/SDK identity and tester-state verification are
recorded in [the delivery receipt](receipts/2026-11-15-cad-testflight-0.1.33.json).

For local builds, use Apple's `/usr/bin` tools first in PATH when exporting the
iOS archive: Homebrew rsync rejects Xcode's extended-attribute argument. Use
`~/Library/Keychains/brickwright-build.keychain-db` for all Apple signing,
including `codesign`, `productbuild`, and Xcode/Tauri signing/export. Select it
explicitly where the tool supports `--keychain`; never fall back to the login
keychain. See [the native signing instructions](../apps/tauri/AGENTS.md). Simulator binaries
copied from an installed TestFlight app carry Apple's beta signatures and must
be signed with our distribution identity before upload. Compute the packaged
runtime pin after this signing step and rebuild with that pin. The receipt's
runtime-pin check covers the package before Apple's TestFlight re-signing;
launching the installed TestFlight simulator was not tested in this delivery.

## Exact kernel 0.1.19, P12d mitred thicken, P32 URDF, P31/P37 joints, P30 KiCad, P41 repair, P8/P9/P33, drag & perf (18 December 2026)

Lite pins CrispCAD SDK `7070cfcb6a0065a722269fc5cf09f29e86c86874` (document version 77, `@crispcad/exact-kernel` **0.1.19**).
Over the previous pin (`75c519f9`), this brings:
- **`@crispcad/exact-kernel@0.1.19`** (`mitreThicken` exact mitred thickening across multi-face creased open sheets, closing P12d; `smlibwasm` unchanged);
- **URDF 1.0 mechanism export (P32)** (`<robot>.urdf` + per-link binary STL meshes in metres inside one ZIP, exact masses/inertia, joints & `<mimic>`);
- **Finger (box) and half-lap joints (P31)** with explicit `play <mm>` override, plus **twist-lock detent** and post-apply root selection (P37);
- **KiCad `.kicad_pcb` board reader (P30)** importing board outlines (`Edge.Cuts`), cutouts, holes and component heights as `reference: true` bodies;
- **Mesh repair flush-touching shell merging (P41 / P27)** (verified across all 185 bundled LDraw corpus STLs);
- **kernelCAD assemblies (P9)** (`opts.connect`, `part.connector`, spanning-tree `mate` FK at zero and nonzero poses, canonical face topology connector origins, CrispCAD `CadJoint` mapping, and `kcad-panel` Update deduplication);
- **Joint-range suggestions (P8)** (`mechanism range` command, `suggestedRange` on mechanism reports, MCP `cad_check_mechanism` `suggestRange`/`margin`, and **Apply safe limits** in the assembly panel);
- **Small UX & agent improvements (P33)** (MCP `--tool-groups` / `CAD_MCP_TOOL_GROUPS` filtering, actionable localized `fix` hints on every MCP error, and automatic undo when a move breaks a working exact feature);
- **UX fixes & 7 performance rounds**: fixes click-hold-drag-release snap-back and drag/resize flickering in the viewport, moves the imported-mesh bar into the Properties panel; adds bounded per-body mesh/repair LRU caches, O(N) sticky-regex code lexer + compile cache, read-only document validation, in-place rigid viewport mesh transforms, and 12× faster direct typed-array creased normals and crease edges;
- **LDraw concentric wheel/gear ring gap fill & fast multi-rim closing (P4b)**, **IGES 5.3 conic/spline/408 coverage (P6)**, **revision diff & sweep gaps (P5)**, and **`.lyl` round roofs/pyramids/text (P4)**;
- Updated the 6 BrickWright CAD browser gate scripts (`verify-cad-{command-palette,mirror,pattern,dwg,dxf-region,outline-constraints}-browser.mjs`) for P39 non-modal `region` tool panels (`Apply`/`Cancel`), `'Import DXF, DWG or SVG outline'`, and the improved conflicting-constraint diagnostic message.

## Exact kernel 0.1.18, freeform slice 2, STEP defeaturing, P21 picks & face plane picker (17 December 2026)

Lite pins CrispCAD SDK `75c519f94f4bbf6204aa5f546dfdc47596183b04` (document version 77, `@crispcad/exact-kernel` **0.1.18**).
Over the previous pin (`01f3c7cf`), this brings:
- **`@crispcad/exact-kernel@0.1.18`** (`removeFillets` / `removeFaces`, `smlibwasm` unchanged) wired into STEP-to-features (P36b) to defeature 3-corner fillet patches and curved-edge rolling-ball/torus fillets back to parametric `exact-feature` fillets;
- **Freeform modelling slice 2 (P12d)**: *From selection*, *Reach* soft-selection slider, *Curvature* per-vertex colour map, and *Show cage* toggle;
- **Parameter sweep exact hole checks (P34)** and **agent asking follow-ups (P21)** (`pick: 'points' | 'sketch'` and CAD Script `variants`);
- **Face plane picker in BrickWright's Send-to-CAD dialog (P14)** (`overlay/scratch-gui/src/components/gui/costume-precision.jsx`): when the CAD editor is mounted, the *Sketch plane* picker offers the tapped flat face (`editor.sketchFaceTarget()`) and flat faces of the selected body (`editor.sketchFaces()`) alongside `XY`, `XZ`, `YZ`.

## Modelling tools in the view, sheet metal, checked exact results; licences, LDraw, stable face names (15 December 2026)

Lite pins CrispCAD SDK `0551414f449bfb91332976b431479801d0e8cf52` (previously `3d2cc5f`). No host code change besides the SDK
address fix of #2789.

- **Modelling tools in the view.** Round, bevel and hollow by dragging an arrow with a number beside it, with a preview and then
  the exact result as one Undo step; tilt faces (draft); edges grouped with counts; Tab and a long press choose among overlapping
  edges and faces; tap a finished rounding to change or remove it. The old fillet dialog is gone.
- **Sheet metal.** Sheet, Flange, Bend and cut-outs in the editor, by command and for agents, and the flat pattern beside the model
  with its bend table and a DXF for cutting.
- **Exact results are checked.** Every exact result (STEP export, exact measures, features, drawings) is compared with the mesh
  model; one that contradicts it is refused by name with a way out, instead of writing a wrong file. The exact kernel is 0.1.15,
  on USD BRep 1.0.2.
- **kernelCAD scripts** also convert with named faces and queries, splines, sweeps along rails, springs and drafts.

- **Licences.** Imported parts keep their source and licence; **File › Source and licence…** shows and records them.
  Exports carry the credits: STL in a JSON file beside it, 3MF inside, STEP, OBJ and LDraw as comment lines. CC BY, CC BY-SA
  and permissive licences are accepted. Non-commercial ones ask on import **and again at every export**. No-derivatives,
  "all rights reserved" and unknown licences are refused on import. The kernelCAD import used to take CC0 and MIT only.
- **LDraw.** **Import LDraw model…** (`.ldr`, `.mpd`, `.dat`), **Insert LDraw part…** and `.dat` export. Official parts are
  closed into printable solids where their surfaces allow it; the others come in as reference surfaces, with the reason.
  Parts are only fetched from the mirror (`crispstrobe.github.io/ldraw-stl`) after the user allows it.
- **Layerling projects** (`.lyl`) import.
- **kernelCAD scripts.** A script workspace with a live preview, many more operations, and fillets, chamfers and shells,
  which become editable exact features. The converter places parts by `at` and lofts curved outlines as kernelCAD does.
- **Face names.** Fillet edges, dimensions, datums, tolerances and mates name a face after what made it, no longer by a
  number the kernel could change. A number in an older file is followed where that is certain or proven; otherwise the
  editor asks (**Keep**) or asks to choose again.
- **Drawings.** Ordinate and baseline dimension sets; distances and diameters on any body; dimensions that follow their edge.
- **Tools.** Parameter sweep, compare revisions, one design parameter driving several scripts, watertight unions of
  touching parts, and **Connect to an agent…** (a program on the same computer, after the user pastes its address).

Document version 61 (previously 54). Files of version 54 and older open unchanged and keep their version until a newer feature
is used. The SDK Lite ships before this pin refuses files of version 55 and later. The exact kernel goes from 0.1.12 to 0.1.15. It still loads on first use
only, now also when a kernelCAD script has a fillet, chamfer or shell: 3.8 MB gzipped. Opening the CAD tab takes 4.76 MB gzipped
(4.44 MB before); the SDK directory is 66.6 MB (64.5 MB).

## Kernel lab catalog, importers and exporters, typed commands, drawing tools (10 December 2026)

Lite pins CrispCAD SDK `3d2cc5f40da8239462e68036104f34a029d1bf5b` (previously `64d1cef`). New in the
CAD editor:

- **Model library: the kernel lab catalog.** 2,402 CC0 models in 50 kits, converted to editable CAD
  Script with their parameters and presets. Nothing loads when the library opens: choosing
  **Kernel lab catalog (CC0)** fetches the catalog file (268 KB), a kit's thumbnails load when the
  kit is shown and its models when one is picked (4.5 MB in all, under `cad-sdk/kcad-catalog/`).
  Each insert records the source URL at the pinned lab commit, its SHA-256 and CC0.
- **File › Import kernelCAD script…** converts a `.kcad.ts`/`.kcad.js` file on the fly (CC0 or MIT
  models only; the script is interpreted, never run).
- **File › Import IGES as exact bodies…**: a clean-room IGES reader; solids are stored like
  imported STEP bodies, and a file that would import only partly is refused as a whole.
- **Mesh formats**: import OBJ (with colours), PLY and 3MF as coloured mesh bodies; export OBJ
  (with MTL, as a ZIP) and 3MF with each body's colour. The PLY and 3MF readers are adapted from
  kernelCAD (MIT, see NOTICE).
- **Checks**: **Check interference…**, **Measure (mesh)…** and **Section probe…** (area,
  perimeter and loops at a plane, and a scan for the thinnest section); all run without the exact
  kernel. Mass properties and a bill of materials in the inspector.
- **Touch**: File and Edit menu items and the Export dialog buttons are 44 px; a long menu scrolls.
- **Fix**: kernelCAD import and catalog inserts failed in minified builds (class names were the
  method dispatch key); a guard test now builds the converter minified.

No document version change (still 54); no host code change; the exact kernel stays at 0.1.12.

## Manufacturing checks, DXF entities, STL voids, refined mechanism check, zone grid (10 December 2026)

Lite pins CrispCAD SDK `64d1cef0b5b192aaffdffb2e60d9c6bc58c9c8dd` (previously `35c81d0`; CrispCAD main,
which contains the touch fix above). It finishes CrispCAD's task 9 in **Check for manufacturing**,
and brings the first work taken over from the kernelCAD upstream:

- **CNC pocket width**: a pocket narrower than the end mill fails, measured wall to wall across
  the floor (islands count, holes through the floor do not), with the narrowest span marked.
- **CNC floor fillets**: a fillet where a pocket floor meets its walls passes when it is a
  standard bull-nose corner radius up to the tool's half diameter, or the tool's ball-nose
  radius; otherwise it warns (a larger ball-nose, 3D finishing or a special tool).
- **CNC holes per tool**: holes narrower than the end mill are drilled, wider ones milled. A
  drilled hole below the smallest drill fails (new field **Smallest drill (mm)**, 1 mm, touch
  sized); a non-standard drill size, a hole deeper than 10 × its diameter and a hole along no
  tool axis warn.
- **Moulding ribs and bosses**: a rib or boss wall above 0.6 × the wall it stands on, a rib taller
  than 3 × it and a solid boss warn.
- **Sheet metal**: holes too close to a bend warn, and the flat blank (area, developed length, bend
  allowances) is reported for a new **K-factor** field (0.44).
- **DXF sketch import** reads splines, ellipses, hatches, blocks, SOLID, legacy POLYLINE and binary
  DXF (ported from kernelCAD, MIT).
- **STL import** keeps a sealed void a void even when the exporter wrote its shell facing outward.
- **Mechanism check** finds where contact starts and ends between samples, lists separate collision
  stretches and warns when a gear turns too far between samples.

- **Drawing zone grid** (document version 54): a sheet can carry the ISO 5457 zone grid (columns
  1–6, rows A–D) around its frame; **Zone grid (ISO 5457)** in the Drawing sheet dialog. Only a
  project whose sheet turns it on is saved as version 54; older builds refuse such a project.

No host code change; the exact kernel stays at 0.1.12.

## Touch: Create and Close after a sketch drag (10 December 2026)

Lite pins CrispCAD SDK `35c81d08a4b3749a952a3d50d3656551fb3c5836` (branch
`fix/sketch-touch-click`, one commit on `1e2081c`). The sketch preview rebuilt its handles
on every drag move and on pointerup, so a finger's touchend went to a detached handle; on
Linux Chromium the next tap then produced no click, and Create or Close after a corner drag
did nothing (CI: verify-cad-dxf-region-browser, verify-cad-outline-constraints-browser).
The pressed handle now stays in the redrawn preview until its own touchend. A Create press
ignored while a drag or solve is pending says so in Sketch status.

## Datums and tolerances by command, sheet-metal checks, repeated STEP parts (9 December 2026)

Lite pins CrispCAD SDK `1e2081c09752e322287a3c7cba9f05390731fda1` (previously
`c79218f`). Over `c79218f` it brings CrispCAD's tasks 7 and 8 and the first part of task 9:

- **Datums and tolerance frames by command.** The CAD terminal's `datum` and `tolerance`
  commands place and remove datums and feature control frames on a saved exact drawing
  sheet, by face name, laid out on the exact kernel exactly as the Drawing sheet dialog
  places them; the same commands run over CrispCAD's MCP host and CLI. Each placement is
  one history entry. Exploded assembly sheets now print exploded outside the editor too.
- **Bent sheet metal** as a fifth process in **Check for manufacturing…**: bends found on
  the exact B-rep, inner bend radius against the thickness, flange length from the
  outside of the bend, and bend relief. Number fields in that dialog are 44 px tall on
  touch screens.
- **Repeated parts in STEP files** (exact kernel 0.1.12, release `exact-kernel-v0.1.12`):
  **Import STEP as exact bodies** brings a part placed several times in a STEP
  assembly in once, with a linked instance (document version 51, already supported
  here) per further occurrence, and exporting the part with its instances writes the
  assembly back. Recorded exact commands from kernel 0.1.11 replay as stale, as with
  every kernel update.

No new document version, no host code change.

Checks on a fresh `BW_ENABLE_CAD=1` production GUI build of this pin, in the
shared Chromium: CrispCAD `verify:brickwright` (versions 41 to 53) and
`verify:brickwright-sync`; `sync-cad-sdk.mjs --check`; `gen:cad-robots:check`
(22 byte-identical); the CAD SDK fetch-pin tests (9 pass) and `prove:pins`
(19/19); `verify-built-cad-sdk` and `verify-built-cad-robot-projects`
(22); the seven `verify-cad-editor.mjs` variants; the menu walkthrough and the
two-tap face-picking mate on desktop and iPad. The `BW_ENABLE_CAD=0` build
passes `--expect-absent`.

## DWG export of drawing sheets (9 December 2026)

Lite pins CrispCAD SDK `c79218fc27e11a363e16459bc1613b6ede64d61a` (previously
`fd498bd`). Over `fd498bd` it brings CrispCAD's task 6: **Export drawing DWG**
beside DXF in the Drawing sheet dialog. It writes the views page as an AutoCAD 2018
DWG with the DXF R2000 export's layers, linetypes, entities and dimensions,
in the CAD SDK's existing DWG worker (the one sketch DWG import and export
already use, so acad-ts is not bundled twice). The shared menu entry now reads
**Export drawing (PDF, SVG, DXF or DWG)…**, so `scripts/verify-cad-editor.mjs`
looks for that label. No document change, no host code change; the exact
kernel stays at 0.1.11.

Checks on a fresh `BW_ENABLE_CAD=1` production GUI build of this pin, in the
shared Chromium: CrispCAD `verify:brickwright` (versions 41 to 53) and
`verify:brickwright-sync`; `sync-cad-sdk.mjs --check`; `gen:cad-robots:check`
(22 byte-identical); the CAD SDK fetch-pin tests (9 pass) and `prove:pins`
(19/19); `verify-built-cad-sdk` (846 files) and `verify-built-cad-robot-projects`
(22); the seven `verify-cad-editor.mjs` variants; the menu walkthrough and the
two-tap face-picking mate on desktop and iPad. The `BW_ENABLE_CAD=0` build
passes `--expect-absent`.

## A planetary set with a turning carrier in the simulation (8 December 2026)

Lite pins CrispCAD SDK `fd498bdead5dc6262cf20812c86a87f4eeb5eb03` (previously
`a55ccb8`). Over `a55ccb8` it brings CrispCAD's task 5: the planetary preset with
the ring or the sun fixed (`planetary … fixed ring|sun`), whose carrier turns, now
runs in the CAD simulation at the mechanism check's ratios (the sun at 4 × the
carrier with the ring fixed, the ring at 4/3 × with the sun fixed) instead of
being refused. The gear mesh that holds the fixed member now includes the
carrier's own speed. A carrier turning on a moving body is still refused, with
its own reason. No document change, no host code change; the exact kernel stays
at 0.1.11.

Checks on a fresh `BW_ENABLE_CAD=1` production GUI build of this pin, in the
shared Chromium: CrispCAD `verify:brickwright` (versions 41 to 53) and
`verify:brickwright-sync`; `sync-cad-sdk.mjs --check`; `gen:cad-robots:check`
(22 byte-identical); the CAD SDK fetch-pin tests (9 pass) and `prove:pins`
(19/19); `verify-built-cad-robot-projects` (22); the seven `verify-cad-editor.mjs`
variants; the menu walkthrough and the two-tap face-picking mate on desktop and
iPad. The `BW_ENABLE_CAD=0` build passes `--expect-absent`.

## More mate kinds, limits and grounded bodies: document version 53 (8 December 2026)

Lite pins CrispCAD SDK `a55ccb87e717c67be63288971c7fcaddb0d96958` (previously
`55e957f`). Over `55e957f` it brings CrispCAD's task 4: angle, tangent (plane and
cylinder), edge-coincident (two named lines or circles) and symmetric mates,
distance and angle limits (least and greatest value), and a body chosen under
**Stays in place** that the mates never move, in the Assembly dialog's Mates tab
(**File > Assemblies > Mates…**) and the `mate` commands. They are saved as CAD
document version 53; documents without them keep their version. No host code
changed; the exact kernel stays at 0.1.11; the four shared interaction files are
unchanged since `55e957f`.

Checks on a fresh `BW_ENABLE_CAD=1` production GUI build of this pin, in the
shared Chromium: CrispCAD `verify:brickwright` (versions 41 to 53; the new case
saves an edge-coincident, a tangent, an angle, a symmetric and a limited distance
mate and a grounded body through the real SB3 writer and loader, and the mates
still hold) and `verify:brickwright-sync`; `sync-cad-sdk.mjs --check`;
`gen:cad-robots:check` (22 byte-identical); the CAD SDK fetch-pin tests (9 pass)
and `prove:pins` (19/19); `verify-built-cad-sdk` (846 files) and
`verify-built-cad-robot-projects` (22); the seven `verify-cad-editor.mjs`
variants; the menu walkthrough and the two-tap face-picking mate of the previous
sections on desktop and iPad. The `BW_ENABLE_CAD=0` build passes
`--expect-absent`.

## Mate faces picked by tapping them in the 3D view (8 December 2026)

Lite pins CrispCAD SDK `55e957fa4354935cbe2f5bdb8af4c859cd75f436` (previously
`12dc760`). Over `12dc760` it brings CrispCAD's task 3: the Assembly dialog's Mates
tab (**File > Assemblies > Mates…**) gains **Pick faces in the view**. The dialog
steps aside; a tap on a face of one body and a tap on a face of another fill the
mate's two faces (a second tap on the first body changes its face), and the dialog
comes back for **Add mate**. The exact kernel's `faces` operation returns each
body's faces as triangles for this (`faceMesh`), and the nearest face under the tap
wins, so a face hidden by another body never takes it. Escape or **Cancel** ends
picking; the face lists stay as the fallback. No new document version; the exact
kernel stays at 0.1.11; no host code changed. The four shared interaction files
are unchanged since `12dc760`.

Checks on a fresh `BW_ENABLE_CAD=1` production GUI build of this pin, in the
shared Chromium: CrispCAD `verify:brickwright` (versions 41 to 52) and
`verify:brickwright-sync`; `sync-cad-sdk.mjs --check`; `gen:cad-robots:check`
(22 byte-identical); the CAD SDK fetch-pin tests (9 pass) and `prove:pins` (19/19);
`verify-built-cad-sdk` (846 files) and `verify-built-cad-robot-projects` (22); the
seven `verify-cad-editor.mjs` variants; the previous section's menu walkthrough
again; and, in the CAD tab on a desktop window (mouse) and an iPad-sized touch
viewport with the compact chrome, a base and an upside-down lid mated from
**File > Assemblies > Mates… > Pick faces in the view**: a tap on the base's top
and one on the lid's underside (facing up), then **Add mate**, turns the lid over
onto the base (its centre at z 12). The `BW_ENABLE_CAD=0` build passes
`--expect-absent`.

## Direct menu entries for mates, linked copies, datums and tolerance frames; shared touch gestures (8 December 2026)

Lite pins CrispCAD SDK `12dc7606fdd91a1e7cbb0dd8d313cab513034e9b` (previously
`1c21666`, pinned on 28 November by `34172ba55` without a note here: the simulation
controller returns the worker's owned telemetry reply without a second copy).
Over `1c21666` it brings:

- **Menu entries** (CrispCAD `3e6887f`): `editor-menu.ts` gains Assemblies >
  **Mates…** (the Assembly dialog on its Mates tab) and **Linked copy** (one
  linked instance of the one selected body, placed beside it), and Drawings and
  checks > **Add datum…** and **Add tolerance frame…**, enabled by the new menu
  requirement `hasExactSheet` (the design has an exact assembly sheet). They open
  that sheet with the datums panel open and picking a face or edge once its
  exact layout is ready. The CAD tab's File menu is built from
  `editor.menuItems()`, so no host code changed.
- **Shared sources** (CrispCAD `64c47b4`, `12dc760`): CrispCAD re-vendors
  `bw-sim/editor/transform-math.js` from `672515dbc` (Robot Lab copies keep pen,
  load, slides and rotor angle; `placeCopies` is unused in CAD) and
  `bw-sim/editor/touch-gestures.js` from `2ec42874e` (non-finite input ignored, a
  cancelled pinch stays cancelled until every finger lifts, a press whose finger
  moved past the slop before lifting is a drag). The CAD viewport now passes the
  lift position to `up()`. `verify:brickwright-sync` passes against this main
  again; CrispCAD's touch specs on `ipad` (touch-viewport, camera, exact edge
  picking, the new menu entries) pass with the new tracker.
- No new document version; the exact kernel stays at 0.1.11 (`NOTICE.txt`
  unchanged). The 22 robot projects regenerated from this pin are
  byte-identical, so `static/cad-robots` is unchanged.

The sync script does not touch `scripts/lib/cad-sdk-fetch-pins.mjs`; the approved
manifest, commit and carrier hashes there were updated by hand, as before. After
`sync-cad-sdk.mjs`, run `npm run integrate` (or `worktree-deps.mjs link`) before
building: the build reads `packages/scratch-gui/static`, which still held the
previous SDK until the overlay was applied again, and `verify-built-cad-sdk`
then names the old commit.

Checks on a fresh `BW_ENABLE_CAD=1` production GUI build of this pin (rebased on
`987c7488d`), in the
shared Chromium: CrispCAD `verify:brickwright` (versions 41 to 52) and
`verify:brickwright-sync`; `sync-cad-sdk.mjs --check`; `gen:cad-robots:check`;
the CAD SDK fetch-pin tests (9 pass) and `prove:pins` (19/19 mutations caught);
`verify-built-cad-sdk` (846 files) and `verify-built-cad-robot-projects` (22);
`verify-cad-editor.mjs` default, `--sdk-only`, `--ipad`, `--shapes-ui`,
`--sdk-only --shapes-ui`, `--robots` and `--robots --ipad`. In the CAD tab,
driven through the File menu on a desktop window (mouse) and an iPad-sized touch
viewport with the compact chrome: Assemblies > Linked copy places a linked
instance of the selected plate; Assemblies > Mates… opens the Assembly dialog on
the Mates tab; Drawings and checks > Add datum… and Add tolerance frame… are
disabled until an exact assembly sheet is saved, then open it with the datums
panel open, picking, with Datum feature or Tolerance frame chosen. The File menu
on the iPad is taller than its room (718 px in 613 px) and scrolls. The
`BW_ENABLE_CAD=0` build passes `--expect-absent`.

## External mechanical clock for CrispBASIC (28 November 2026)

Lite pins CrispCAD SDK `0b577f63d60424ead19e1aaa9cf602f81fee60ff` (previously
`422e567`), CrispCAD main after "Merge preserved external mechanical clock
recovery (#80)". It lets a program-driven host (CrispBASIC with Connect CAD
motors) own the clock while CAD keeps its fixed solver quantum. The approved
manifest, commit and carrier hashes in `scripts/lib/cad-sdk-fetch-pins.mjs`
follow this SDK.

## Linked instances, mates, datums and manufacturing checks: document versions 51 and 52 (28 November 2026)

Lite pins CrispCAD SDK `422e5675f180ddb9febd34af2fe7114bd567092b` (previously
`3336b7a`), CrispCAD main. Over `3336b7a` it brings:

- **Assemblies, document version 51** (CrispCAD `9307d42`, BrickWright proof
  `b14f359`): linked instances (`instance` nodes that place another copy of a
  part and follow its edits; Unlink makes an independent copy), mates
  (coincident, concentric, distance) between stable face names, solved in the
  Assembly dialog's new Mates tab, a planetary set whose carrier turns, exact
  edges on exploded assembly sheets, and group rename inside the dialog.
- **Drawings, document version 52** (`24dd9c1`): datum feature symbols (ISO
  5459) and feature control frames (ISO 1101) attached to exact faces and edges
  of an assembly sheet, thread symbols, and DXF DIMENSION entities for the
  automatic dimensions.
- **Check for manufacturing** (`fdf0804`, analysis only): CNC pocket depth
  against the tool, dogbones with suggested positions, injection moulding
  (draft, undercuts along the pull, wall uniformity).
- **Fixes** (`5db89fe`..`9bff537`): edge picking in the 3D view tests visibility
  at each edge's own point; STEP import on tablets shows progress from the
  exact worker with a 44 px Cancel; Shift during an object drag gives fine
  precision again.
- The exact kernel stays at 0.1.11 (the SDK's `NOTICE.txt` is unchanged).
  THIRD-PARTY-NOTICES.md now also names datums and tolerance frames and the
  faces offered for mates as kernel triggers.

`editor-menu.ts` did not change between `3336b7a` and `422e567`, so the CAD
tab's File and Edit menus list the same entries as after the previous sync.
The new features are reached inside existing entries: linked copies and the
Mates tab in **File > Assemblies > Groups and suppression…**, datums and
tolerances in the drawing sheet opened by **File > Drawings and checks >
Assembly drawing from exact edges…**, the new analyses in **Check for
manufacturing…**. No host code changed for this sync.

Until this sync the vendored editor refused documents of versions 51 and 52.
CrispCAD's `npm run verify:brickwright` round-trips one document of each
version from 41 to 52 through the real BrickWright writer and loader: version 51
two linked instances of one part with a coincident and a concentric mate
(measured exactly like their part, following an edit of the part, the mates
still satisfied), version 52 two datums and two tolerance frames on exact faces
by stable name (the model unchanged, still resolving on the exact B-rep). The 22
robot projects regenerated from this pin are byte-identical, so
`static/cad-robots` is unchanged.

Checks on a fresh `BW_ENABLE_CAD=1` production GUI build of this pin, in the
shared Chromium: CrispCAD `verify:brickwright` (versions 41 to 52; 51 and 52
new) and `verify:brickwright-sync`; `sync-cad-sdk.mjs --check`;
`gen:cad-robots:check` (against the pin and against the embedded documents);
the CAD SDK fetch-pin and fetch-pinning tests (25 pass) and `prove:pins` (11/11
mutations caught); `verify-built-cad-sdk` (846 files) and
`verify-built-cad-robot-projects` (22); `verify-cad-editor.mjs` default,
`--sdk-only`, `--ipad`, `--shapes-ui`, `--sdk-only --shapes-ui`, `--robots` and
`--robots --ipad`. In the CAD tab, driven through the menus on a desktop window
(mouse) and an iPad-sized touch viewport with the compact chrome, everything of
the previous section passes again (STEP import 6000 mm³, two edges picked and
chamfered 5880 mm³, STEP and DXF export, manufacturing check, holes and
fasteners, printability, the MPM3610 assembly as groups with an exploded view),
and in addition: File > Assemblies > Groups and suppression… places a linked
copy of a lid from the Groups tab, and the Mates tab loads faces from the exact
kernel and adds a coincident mate of the base's top and the lid's underside,
which moves the lid onto the base (z 12); the design saves at version 51 with
one instance and one mate. File > Drawings and checks > Assembly drawing from
exact edges… of a 40 × 30 × 10 plate at 1:1 attaches datum A to the plate's top
face by a click or a tap in the front view, Export drawing DXF downloads an
R2000 DXF with 3 DIMENSION entities, and the saved sheet keeps the datum at
version 52. The File menu opened from the CAD tab's bar on an iPad in landscape
is taller than its window (718 px in 613 px) and scrolls. A 2 mm chamfer of the
box's +z edges measures exactly 5810.667 mm³ with kernel 0.1.11; the version 42
and 43 loft documents open, edit and save at their versions; a version 46
document opens and saves at 46; a 150-hole rim fillet is refused with the
tablet-limits message before the kernel runs. The `BW_ENABLE_CAD=0` build
passes `--expect-absent`.

## Assemblies, split, materials and drawing export: document versions 48 to 50 and kernel 0.1.11 (28 November 2026)

Lite pins CrispCAD SDK `3336b7aa70a8dceec4c1f82f6861fe8e1c2be896` (previously
`811bc99`): CrispCAD main `4b6421a` plus the BrickWright round-trip proof for
document versions 48 to 50 (`3336b7a`). Over `811bc99` it brings:

- **Exact drawing follow-ups, document version 48** (CrispCAD `e4477f4`):
  automatic dimensions and ISO 129-1 hole callouts on exact assembly sheets,
  true ellipses, exact sections from the kernel's cut faces, cone and torus
  silhouettes, and **Export drawing (PDF, SVG or DXF)** (DXF R2000 or R12, paper
  millimetres). Assembly sheets save their exact-edges and automatic-dimensions
  choice (version 48).
- **Split by plane, document version 49; materials and mass; surface blends;
  STEP evidence** (`7d0bcba`): split nodes keep one side of a body (both sides
  follow the source's edits; exact planar cut in the kernel); read-only
  materials/mass, blend and STEP-evidence reports.
- **Assemblies, document version 50** (`f395a44`): STEP import keeps the file's
  product structure as nested groups; groups, suppression, configurations and
  exploded views (display only, also on drawing sheets) in an optional assembly
  block; mechanism check; planetary gear preset; the touch-first Assembly dialog
  with a slider/play bar over the 3D view.
- **Exact kernel 0.1.11** (release `exact-kernel-v0.1.11`, STEP occurrence
  chains for the product structure); THIRD-PARTY-NOTICES.md names it and the new
  kernel triggers (STEP evidence, surface blends, exact sections).
- **Menus from `editor-menu.ts`** (`4b6421a`): the definition gained an
  **Assemblies** section (Groups and suppression…, Exploded view,
  Configurations…, Check mechanism…, Insert planetary gear set), Export drawing,
  Materials and mass…, Inspect surface blends…, STEP evidence… and Split body….

Host side in BrickWright:

- The CAD tab's File menu picks the new sections up from `editor.menuItems()`
  with no new code: **Assemblies** is a new File submenu; **Drawings and
  checks** now also lists Export drawing (PDF, SVG or DXF)… and Materials and
  mass…; **Exact modeling** lists Inspect surface blends…. Split body… sits in
  the editor's Object section, so it joins Mirror and Pattern in **Edit > CAD
  tools**. Further entries of the editor's File section (now STEP evidence…)
  follow Export STEP in the File menu; before, only the two STEP entries were
  taken from that section.
- With these additions the File menu is taller than an iPad in landscape when it
  opens from the CAD tab's bar (compact chrome): a top-level menu taller than
  the window now scrolls inside it, and its submenus open fixed beside their
  item (moved up to fit) instead of being clipped by the scrolling list
  (`menu.jsx`).

BrickWright's SB3 bundle keeps `brickwright/cad.json` byte for byte at every
version; until this sync the vendored editor refused documents of versions 48 to
50. CrispCAD's `npm run verify:brickwright` now round-trips one document of each
version from 41 to 50 through the real BrickWright writer and loader: version 48
an exact assembly sheet with automatic dimensions, version 49 both sides of a
split block (5400 + 3600 mm³ in Manifold and in the exact kernel), version 50
nested groups, an exploded view inside a group with a sheet drawn in it, two
configurations and a suppressed body (the loaded document leaves it out and
switches configurations). The 22 robot projects regenerated from this pin are
byte-identical, so `static/cad-robots` is unchanged.

Checks on a fresh `BW_ENABLE_CAD=1` production GUI build of this pin, in the
shared Chromium: CrispCAD `verify:brickwright` (versions 41 to 50; 48, 49 and 50
new) and `verify:brickwright-sync`; `sync-cad-sdk.mjs --check`;
`gen:cad-robots:check` (against the pin and against the embedded documents);
the CAD SDK fetch-pin and fetch-pinning tests (25 pass) and `prove:pins` (11/11
mutations caught); `verify-built-cad-sdk` (846 files) and
`verify-built-cad-robot-projects` (22); `verify-cad-editor.mjs` default,
`--sdk-only`, `--ipad`, `--shapes-ui`, `--sdk-only --shapes-ui`, `--robots` and
`--robots --ipad`, which now also find the Assemblies submenu, Export drawing,
Materials and mass, Inspect surface blends and STEP evidence in the File menu
(menu bar and CAD bar, desktop and iPad viewports, every entry inside the
window) and Split body… in Edit > CAD tools. In the CAD tab, driven through the
menus on a desktop window (mouse) and an iPad-sized touch viewport with the
compact chrome: everything of the previous section (STEP import as an exact
body, 6000 mm³; two edges picked in the 3D view and chamfered, 5880 mm³; STEP
export; drawing from exact edges; manufacturing check; holes and fasteners;
printability); Drawings and checks > Export drawing (PDF, SVG or DXF)… opens on
the export controls and Export drawing DXF downloads an R2000 DXF of the
chamfered block (67 entities); File > Import STEP as exact bodies… of the
Adafruit 4739 MPM3610 board (23 bodies) keeps its assembly as groups (PCB
Component with the MPM3610:IC1 group nested, version 50); File > Assemblies >
Groups and suppression… shows the tree; File > Assemblies > Exploded view opens
the dialog on its exploded-view tab, a view inside PCB Component (6 steps) is
shown on the presentation bar at 100 % with 22 items moved, Done restores the
model, and the menu entry then shows the saved view directly; the design saves
at version 50. A 2 mm chamfer of the box's +z edges measures exactly
5810.667 mm³ with kernel 0.1.11; the version 42 and 43 loft documents open, edit
and save at their versions; a version 46 document opens and saves at 46; a
150-hole rim fillet is refused with the tablet-limits message before the kernel
runs. The `BW_ENABLE_CAD=0` build passes `--expect-absent`.

## The CAD editor's menu in BrickWright's File menu (27 November 2026)

Lite pins CrispCAD SDK `811bc9977e3558bf2c1df712b450817fb9160716` (vendored for
the motion-trail work, see CAD-ROBOT-PROJECTS.md), which contains everything
below; this change adds only the host side. The exact features, STEP exchange,
standard holes and the manufacturing check are now reachable from the CAD tab's
menus, not only from the CAD terminal (CrispCAD convergence Phase 7.1):

- **One menu definition in CrispCAD.** The editor's menu is data
  (`editor-menu.ts`: command, label, section, availability, whether it loads the
  exact kernel); `editor.menuItems()` returns it translated with each item's
  enabled state, and the host runs `editor.executeCommand(item.command)`.
  `cad-tab.jsx` only maps it onto BrickWright's menus; a command CrispCAD adds to
  the definition appears here with the next pin.
- **File menu** (at the left of the CAD tab's bar with the compact chrome, in the
  menu bar otherwise): after the existing CAD items, **Import STEP as exact
  bodies…** (a chooser for `.step`/`.stp` only: `requestImport` receives
  `{accept:'.step,.stp', purpose:'exact-step'}`) and **Export STEP (exact
  B-rep)…** (the export dialog on STEP), then the submenus **Exact modeling
  (B-rep)** (Fillet, chamfer or shell…; Fillet or chamfer chosen edges…, which
  opens the dialog on "Chosen edges" and goes straight to picking them on the
  model in the 3D view; Measure exactly, a dialog with the kernel's volume,
  area, bounds and centroid; Recompute exact features), **Holes and fasteners**
  (Standard hole, Fasten holes, Standard parts; CrispCAD `abecefe`, document
  version 47) and **Drawings and checks** (Assembly drawing…, Assembly drawing
  from exact edges…, which opens with "Exact edges (B-rep)" on, and Check for
  manufacturing…; CrispCAD `87b4282`). The rest of the editor's commands
  (more views, mirror, pattern, revolve, terminal, command palette, …) join
  **Edit > CAD tools**. German labels come from the SDK.
- **Narrow windows and iPads:** with the compact chrome ("..." toggle) the File
  menu sits in the CAD tab's bar and the other menus behind the toggle; submenus
  open on tap. A submenu longer than the window (Edit > CAD tools) now moves up
  and scrolls inside the window instead of running off its bottom edge
  (`menu.jsx`).
- The editor's own toolbar shows the same exact items in its Edit menu ("Fillet
  or chamfer chosen edges…", "Measure exactly", "Recompute exact features").
- Same lazy loading and tablet limits: every item runs through the SDK's exact
  worker, so nothing under `assets/exact/` is requested until one runs.
- Also in this pin: picking edges in the 3D view now works with a mouse on a
  receding edge (a box's top face; touch already worked), CrispCAD `e5340c3`;
  `verify:brickwright` also round-trips document version 47 (`6627468`).

Checks on a fresh `BW_ENABLE_CAD=1` production GUI build of this pin, in the
shared Chromium: CrispCAD `verify:brickwright`
(versions 41 to 47, version 47 new) and `verify:brickwright-sync`;
`sync-cad-sdk.mjs --check`; `gen:cad-robots:check` (the 22 robot projects are
byte-identical, so `static/cad-robots` is unchanged); the CAD SDK fetch-pin
and fetch-pinning tests (24 pass) and `prove:pins` (11/11 mutations caught);
`verify-built-cad-sdk` (843 files) and `verify-built-cad-robot-projects` (22);
`verify-cad-editor.mjs` default, `--sdk-only`, `--ipad`, `--shapes-ui`,
`--sdk-only --shapes-ui`, `--robots` and `--robots --ipad`, which now also open
the File menu in the menu bar and, after the "..." toggle, in the CAD tab's bar
(desktop and iPad viewport), and find Import STEP as exact bodies, Export STEP
and the three submenus with every entry inside the window, without fetching the
kernel. In the CAD tab, driven only through the menus on a desktop window
(mouse) and on an iPad-sized touch viewport with the compact chrome: File >
Import STEP as exact bodies… offers `.step,.stp` and imports a 20 × 30 × 10 mm
block as an exact body (version 45), fetching the kernel only then; Exact
modeling > Measure exactly gives 6000 mm³; Exact modeling > Fillet or chamfer
chosen edges… goes straight to picking, two 30 mm edges are clicked or tapped on
the model, and the 2 mm chamfer measures exactly 5880 mm³ with two stable edge
references; Export STEP (exact B-rep)… downloads a STEP file; Drawings and
checks > Assembly drawing from exact edges… opens with exact edges on, Check for
manufacturing… runs a report; Holes and fasteners > Standard hole… and Standard
parts… open; Check printability… opens; Edit > CAD tools > CAD terminal opens
the terminal (desktop); after a reload the design displays without the kernel.
A 2 mm chamfer of the box's +z edges measures exactly 5810.667 mm³; the version
42 and 43 loft documents open, edit and save at their versions; a version 46
document opens and saves at 46; a 150-hole rim fillet is refused with the
tablet-limits message before the kernel runs. The `BW_ENABLE_CAD=0` build
passes `--expect-absent`. Not changed: the three pre-existing failures of
`asset-editor-menu`, `circuit-file-menu-reach` and `robot-editor-menu` unit
tests fail the same way without this change.

## Chosen-edge fillets, STEP import as exact bodies and kernel 0.1.10 (27 November 2026)

Lite pins CrispCAD SDK `02287df59bdb8ba7f3685a9241dd6b299276b1c3` (previously
`afb2984b`, the robot-wiring pin; the last section here described `68666ce`).
`02287df` is CrispCAD main `80d8666` plus the BrickWright round-trip proof for
document versions 44 to 46. Over `68666ce` the exact-modeling side brings:

- **Exact kernel 0.1.10** (CrispCAD `083a85f`, release `exact-kernel-v0.1.10`,
  tarball SHA-256 `ffe86ae0...9b7d`), after 0.1.8 (topology, face naming,
  fillet/chamfer of edge indices, strict `importStepBodies`) and 0.1.9, which
  the `afb2984` pin already carried without THIRD-PARTY-NOTICES.md following;
  it now names 0.1.10. STEP export writes one named, coloured solid per body.
  Exact commands recorded with 0.1.9 replay as stale, as designed.
- **Fillet and chamfer of chosen edges, document version 44** (CrispCAD
  `a981d0f`, `80d8666`): "Chosen edges" in the Fillet, chamfer, shell dialog
  lists the body's B-rep edges; they are picked in the dialog's edge drawing or,
  new in this pin, with "Pick in the 3D view" on the model itself (24 px touch,
  10 px mouse targets, hidden edges never picked). Edges are stored as stable
  references (the two faces each edge bounds), resolved again after upstream
  edits; a reference that no longer resolves leaves the feature stale rather
  than picking another edge.
- **STEP import as exact bodies, document version 45** (CrispCAD `6e86c6e`,
  `80d8666`): File > Import STEP as exact bodies keeps each solid's B-rep and the
  kernel's display mesh, so the project opens, displays, simulates and prints
  without loading the kernel; exact measure, fillet, chamfer, shell and STEP
  export work on the body. Import is about twice as fast in this pin (58-body
  board 38.5 s to 19.5 s) and new imports store a lighter display mesh.
- **CAD Script loft pairing, document version 46** (CrispCAD `afa1536`):
  `loft([...], {pairing: "closest"})` and `smoothLoft` re-start each section
  where it is closest to the previous one; lofts without the option are
  unchanged byte for byte.
- **Drawings from exact edges** (`f8730d4`): assembly drawing sheets can take
  B-rep edges and true arcs from the kernel. **Rounded and bevelled hole rims**
  display in linear time (`286f36a`; 200-hole plate fillet display 28 s to
  2 s). **Journal export** writes parametric profiles and Booleans of portable
  bodies as CAD Script (`7264e9a`).

BrickWright's SB3 bundle keeps `brickwright/cad.json` byte for byte at every
version; until this sync the vendored editor refused version 46 documents.
CrispCAD's `npm run verify:brickwright` now round-trips one document of each
version from 41 to 46 through the real BrickWright writer and loader (`02287df`).
The 22 robot projects were regenerated from this pin with
`npm run gen:cad-robots`: they are byte-identical to the committed ones, so
`static/cad-robots` is unchanged, and `npm run gen:cad-robots:check` passes.

Checks on a fresh `BW_ENABLE_CAD=1` production GUI build of this pin, in the
shared Chromium: CrispCAD `verify:brickwright` (versions 41 to 46) and
`verify:brickwright-sync`; `sync-cad-sdk.mjs --check`; `gen:cad-robots:check`
(against the pin and the embedded documents); the CAD SDK fetch-pin and
fetch-pinning tests (24 pass) and `prove:pins` (11/11 mutations caught);
`verify-built-cad-sdk` (842 files) and `verify-built-cad-robot-projects` (22);
`verify-cad-editor.mjs` default, `--sdk-only`, `--ipad`, `--shapes-ui`,
`--sdk-only --shapes-ui`, `--robots` and `--robots --ipad`. In the CAD tab: a
2 mm chamfer of the box's +z edges measures exactly 5810.667 mm³ with the
kernel fetched only on first use; the version 42 and 43 loft documents open,
edit and save at their versions; a 150-hole rim fillet is refused with the
tablet-limits message before the kernel runs. A STEP export of a 20 × 30 × 10 mm
block imported with `import step` (File > Import STEP as exact bodies is not
shown in the tab's menu bar; the terminal command opens the same chooser)
becomes an exact body (version 45) measuring 6000 mm³; two 30 mm edges chosen
in the dialog's edge drawing chamfer it to exactly 5880 mm³ with two stable
edge references, and after a reload Manifold displays it with no request under
`assets/exact/`. A version 46 paired-loft document opens (6000 mm³), edits and
saves at version 46. The `BW_ENABLE_CAD=0` build passes `--expect-absent`.
Picking edges in the 3D view itself was not driven in BrickWright (the dialog's
button is present); CrispCAD's `exact-edge-pick-viewport` spec covers it.

## Exact kernel 0.1.7 and faster shape thumbnails (26 November 2026)

Lite pins CrispCAD SDK `68666cefe89235eaff9b1ccd3eeb9543ce299b81` (previously
`5d40e251`). Over that pin it brings:

- **Exact kernel 0.1.7** (CrispCAD `fc554d5`, release `exact-kernel-v0.1.7`,
  tarball SHA-256 `09f406f6...ad92b`): the kernel finds smlibwasm's heap-resize
  import by its key in the module's import table rather than by function name,
  so the memory ceiling holds in minified builds without CrispCAD's
  `preserveExactKernelNames`, which is gone; `pairing: 'closest'` handles curved
  loft sections (CrispCAD passes no pairing, so its lofts are unchanged).
  Exact commands recorded with 0.1.6 replay as stale, as designed.
- **Shape library thumbnails** (CrispCAD `68666ce`): a thumbnail is rasterised
  only while its card is still shown, in a task of its own, with plain arithmetic
  instead of three.js vectors. Searching the Shapes library and clicking "Add
  Box" no longer waits behind ~36 thumbnails of cards the search already
  replaced (5 of 6 runs took 15-17 s before, all 6 under 0.5 s after); the
  thumbnails themselves are byte-identical.
- **Scout TT rover collisions** (CrispCAD `adb5b52`): the collision candidates'
  check compares solids instead of bytes and the file was regenerated (same
  hulls and vertices, Manifold's triangulation of coplanar faces changed). Only
  `static/cad-robots/scout.sb3` and the manifest changed; the 22 projects were
  regenerated from this pin with `npm run gen:cad-robots` and
  `npm run gen:cad-robots:check` passes against it.
- Robot and physics test timeouts in CrispCAD (`3ee1328`) and one hinge-clearance
  check per physics boundary (`a9214b2`).

## Exact-kernel limits and kernel 0.1.6 (26 November 2026)

Lite pins CrispCAD SDK `5d40e251083012f6517c79a0c3fa012b6a055a7d` (previously
`38e3eabb`). Over that pin it brings:

- **Limits for heavy exact jobs** (CrispCAD `e429280`, `d4a0616`). A fillet or
  chamfer that touches too many edges (a curved edge counts as four straight
  ones) or a shell of a body with too many faces is refused before the kernel
  runs, with a translated message (German included); the exact kernel's memory
  has a ceiling; its worker is recycled after a job that grew it or broke the
  kernel; every exact job shows elapsed time and Cancel in the status bar and is
  stopped after its budget. None of it changes the model or its history. Lite
  passes no `exactLimits`, so the CAD tab runs with `EXACT_LIMITS_TABLET`
  (400 weighted edges, 160 shell faces, 512 MiB, 60 s); a desktop host may pass
  `exactLimits: EXACT_LIMITS_DESKTOP` to `mountCadEditor`.
- **Exact kernel 0.1.6**: smlibwasm built from source by the kernel lab with
  recorded provenance (the file is byte-identical to the npm build), loft
  sections joined vertex i to vertex i as authored, and the kernel's own memory
  ceiling (`maxMemoryBytes`) and shell guard (`guardSeconds`, half the request
  budget), which replace CrispCAD's rewrite of the wasm's memory maximum.
- **Robot fixes** (CrispCAD `a0b0f2e`): Scout's encoder, the electronics-tray
  posts and access holes, Nova's drive housings and Mantis's power pod. The
  22 `static/cad-robots/*.sb3` projects were regenerated from this pin with
  `scripts/generate-cad-robot-projects.mjs`.

## Ruled and smooth lofts: document versions 42 and 43 (26 November 2026)

Lite pins CrispCAD SDK `f2a596a23ca6a03b967c2a7ebc19ab6df26e71da` (previously
`f0136b8c`). The CAD tab now opens and saves two newer document versions:

- **Version 42**: a code program may be CAD Script revision 2, whose `loft` builds
  ruled side surfaces between turned sections. Saved revision-1 lofts keep their
  triangulated geometry until the user runs **Upgrade lofts to ruled surfaces**
  (`upgrade-lofts`, one Undo step).
- **Version 43**: a program calls `smoothLoft`, the exact kernel's smooth loft
  through three or more sections.

Documents without such programs keep their version. The previous SDK refused both
("unsupported format, version or units"); `brickwright/cad.json` was always carried
byte for byte. Lite creates no code programs itself, so no host change was needed.

The same pin brings exact kernel 0.1.4, which refuses self-crossing outlines with an
explicit error and keeps `profile.path` loft sections' vertex order as authored
(`smlibwasm` is again byte-identical), runs exact requests in their own
lazily created worker so a slow fillet never blocks the editor (the optional
`exactFallback` mount option is not used by Lite), and meshes exact faces with many
holes face by face.

## Exact kernel and document version 41 (25 November 2026)

Lite pins CrispCAD SDK `f0136b8cb85ffc71f103fa7fa3768a899e919b4b` (previously
`dda7ce21`). That pin brings exact kernel 0.1.2, whose bounding box evaluates
B-spline edges in JavaScript (the same boxes, milliseconds instead of up to minutes
on trimmed curved bodies; `smlibwasm` is again byte-identical), fresh `for (let ...)`
bindings per iteration in CAD Script import, and a 2,048-face limit for exact
polyhedra. The `dda7ce21` pin, over `0953e188`, brought exact kernel 0.1.1 (exact bounding boxes of
rotated curved solids, tighter convex hulls; the `smlibwasm` file is unchanged, only
the kernel's JavaScript under `assets/exact/` changes; exact commands recorded with
0.1.0 are refused on replay as stale while saved exact features keep their display),
compact one-line display buffers for exact features in saved documents (same JSON
format and version), atomic multi-line terminal scripts, and the CAD physics
cold-start and repeat-Run work recorded in [CAD-ROBOT-PROJECTS.md](CAD-ROBOT-PROJECTS.md).
It reads and
writes CAD document version 41, which adds exact fillet, chamfer and shell
features (`exact-feature` nodes). Such a node stores the exact kernel's display
mesh, so evaluation, simulation and printing of a saved design still use Manifold
alone. Projects without exact features keep their document version. An editor on
the previous SDK refused version 41 sidecars; `brickwright/cad.json` was always
carried byte for byte.

The SDK now ships CrispCAD's optional exact B-rep kernel (`@crispcad/exact-kernel`,
MIT AND Apache-2.0; notices in the SDK's `NOTICE.txt` and in
THIRD-PARTY-NOTICES.md) under `static/cad-sdk/assets/exact/`: about 11 MB on
disk, of which the separate `smlibwasm-*.wasm` file is 9.4 MB. Nothing there
loads with the CAD tab: the geometry worker imports it only when a user creates
or recomputes an exact feature, measures exactly or exports STEP. The service
worker has no precache list; it caches those files only after such a request,
like every other lazy chunk.

The CAD tab's host session (`sdk.createCadSession(doc)`) declares the pinned
exact kernel by default, so Edit → Fillet, chamfer, shell works in Lite without
host code declaring a kernel.

### 2026-12-19 — CrispCAD `dbdcf89960` (document version 80, kernel 0.1.19, P9 closed loops, P42 slicer, P43a–P43e MBD workflow)

Pinned CrispCAD `dbdcf899607de0729a01abb339282c8a308bcdee` (document version 80,
`@crispcad/exact-kernel` 0.1.19). Highlights: Properties-panel mesh bar, drag/resize
flicker & snap-back fixes, skip exact part selection on imported meshes, `…` (*More
tools*) menu with dynamic narrow-width toolbar overflow, clean-room Manifold FDM
G-code slicer + lazy MIT Kiri:Moto 4.7.0 headless FDM engine with Moonraker/OctoPrint/
PrusaLink/Bambu Lab LAN upload, P9 arc sampling, axial helix sweeps, and closed kinematic
mate loop solving, plus the complete clean-room MBD preprocessor workflow:
- **P43a**: Pre-solve mechanism DOF, $t=0$ alignment, and constraint Jacobian rank/redundancy diagnostics.
- **P43b (v78)**: Per-body mass, centre-of-mass, and diagonal inertia overrides in Jolt Physics, URDF, and Properties UI.
- **P43c (v79)**: Joint spring-dampers and time-profiled (`constant`/`sine`/`ramp`) position/velocity/torque actuators in Jolt Physics.
- **P43d (v80)**: Per-body collision proxy modes (`compound`/`convex-hull`/`box`/`none`), jointed-body toggle, and explicit collision pair exclusions.
- **P43e**: Closed-loop-capable MuJoCo MJCF XML exporter (`<equality><connect>`/`<weld>`/`<joint>`) and inline SVG joint telemetry sparkline plotter + CSV export.
