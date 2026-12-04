# Pico Logo browser package admission

## Current boundary

The initial supplier CL03 runtime is qualified in Linux Chromium and merged in
[pico-logo #5](https://github.com/CrispStrobe/pico-logo/pull/5). This first CL04
slice admits that exact package into Brickwright's static assets. It preserves
the supplier modules, WASM, original square and eight notice files unchanged.
It does not register a new Code profile. The existing Logo choice still follows
its independently owned Berkeley DOS guest route.

The [supplier qualification record](https://github.com/CrispStrobe/pico-logo/blob/e4c554af58c61159e67309e115a082230eaaf053/docs/qualification/2026-12-04-browser.md)
contains the full 13-scenario browser report, screenshot, archive and raw CI
logs. The consumer's [admission receipt](receipts/logo-wasm-admission-20261204/README.md)
records checks of the copied package and the precise remaining consumer work.

## Reviewed package identity

| Item | Identity |
| --- | --- |
| Owning repository | `CrispStrobe/pico-logo` |
| Supplier implementation merge | `d6e62de4f5109a927fb688609970e2d33e9766ff` |
| Clean compilation and package source | `7b9519e3cd0ae07a7d1cd9ec80775d30af6254b4` |
| Source tree | `40ee93db21af91a1acc292d357a1e559cd2986a6` |
| Original archive size | 176,423 bytes |
| Archive SHA-256 | `68c1ae9ddc0e45c6e785875cccff58ca0fa07e36eae874a218b4b04e3c1bde37` |
| Original manifest SHA-256 | `64b817f4297f5de8e354f13419cd34e813d3a5dcdb686f950168b9699b365580` |
| Runtime build receipt SHA-256 | `1d3b5b0e6f8ba6d0f6c24ef689e44908a5b6661cf3c43f8500c55f0829ed246f` |
| Admitted inventory | 21 files, including eight notice files |

The earlier `4b0c613` candidate archive is a different package. Its loader and
WASM bytes match, but its source receipts do not identify the archive executed
in the successful hosted browser run. The consumer lock selects the hosted
archive listed above.

## Admission and reproduction

`pico-logo-browser.lock.json` is the independent review record. The importer
accepts a local archive and checks its exact size and SHA-256 before extraction
or publication. It validates the complete regular-file inventory and every
member against that lock, including the original manifest and build receipt.
Rewriting a payload and updating the payload's own manifest does not authorize
new bytes.

The [original archive](receipts/logo-wasm-admission-20261204/pico-logo-browser-7b9519e.tar.gz)
is retained with the receipt so staging and tests need no network access:

```sh
node scripts/package-pico-logo.mjs --archive \
  docs/receipts/logo-wasm-admission-20261204/pico-logo-browser-7b9519e.tar.gz
node scripts/package-pico-logo.mjs --check
node --test test/pico-logo-package.test.mjs
```

Staging uses a sibling temporary directory, verifies the complete package, then
publishes it by rename. An existing nonempty destination must already match
the reviewed package; unrelated contents or local modifications are refused
and preserved. Refused inputs leave the prior package in place. The
verifier rejects missing, extra, altered or linked members and mismatched
metadata. It does not rebuild or patch the supplier runtime.

The tracked source is `overlay/scratch-gui/static/pico-logo/`. The existing
integration step copies it into the generated GUI static tree; this slice does
not create a second tracked static mirror. The exact `static/pico-logo/` asset
path is protected by the existing webpack byte-preservation policy in both
tracked configurations. This matters because the production worker checks
the loader and WASM against the original build receipt.

The default PR source suite includes the package tests. Their WASM checks
execute the original compiled module from the relocated package; they are
distinct from the supplier's real-browser acceptance and the pending
Brickwright Code/Controller journey.

## Runtime contract for the next Code adapter

Import the unchanged `LogoBrowserSession` from the admitted package. It owns a
dedicated module worker and retires it synchronously on Stop, disposal or a
deadline. Completion envelopes carry worker generation, request ID, native
run ID and sequence; the parent also checks the actual captured worker owner.
Never duplicate this runtime in an app-owned interpreter or patch its files in
the consumer. Supplier fixes must land and qualify upstream first.

The initial profile supports one turtle in window mode, a centered origin,
positive x to the right, positive y upward and heading zero to the north.
Unsupported graphics operations return errors. Input is supplied before each
run and ends at EOF. The profile has no filesystem, network host service,
live prompt suspension, audio, multiple turtles or source-level debugger.
The native interpreter uses 32-bit floating-point semantics.

Default independent limits are 64 KiB console output, 4,096 turtle events,
256 worker messages and 512 KiB serialized worker messages. WASM linear memory
is fixed at 32 MiB with a 1 MiB stack. Source/input limits and execution/startup
deadlines are separate. These are explicit runtime limits, not a bound on all
JavaScript or browser allocations.

Use the existing Controller canvas mount and Code run ownership. Preserve the
engine identifier and exact authored source through the existing document
model. Current Logo paths classify Logo as a DOS guest, so a second Run button
alone would not preserve source correctly. Reconcile the shared Code lanes
before changing registry, importer, toolbar or persistence files.

## Remaining CL04 acceptance

- Explicit engine selection without changing the existing Berkeley guest.
- Exact-source editing, import/export, save/reopen and selected-engine recovery.
- Controller square and pen-up geometry with independent pixel checks.
- Error display and recovery; owned Stop/reset and immediate restart.
- Language/target/tab/route changes retiring the old run, with stale publication
  refused after source edits or teardown.
- Ordinary keyboard use and existing language/profile regressions.

The supplier browser result covers Chromium 151.0.7922.34 on hosted Linux,
using the package's CSP and a local HTTP server with no external requests.
It does not establish Brickwright's CSP and routes, Firefox/Safari/WebViews,
`file://` loading, installed PWA caching, Tauri or physical-device execution.
Those claims require their own consumer results.
