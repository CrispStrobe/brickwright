# Export authored Stage Pseudocode directly

- Owner: Codex.
- Base: 3ff8f2c8.
- Status: DONE for the authored Stage compatibility export slice of NA-00.
- Scope: NA-00 direct Stage Pseudocode adapter for the existing standalone web and Python game writers. Covers Code menu actions, exact authored source receipts, preservation or refusal of project assets, and stale export cancellation. Excludes native packaging, PXT lowering and supplier edits.
- Qualification: edit and export without applying Blocks, inspect exact authored bytes and generated behavior for both formats, verify live costume and sound handling, and refuse parser diagnostics or an obsolete input.

Both Code actions package `source/main.bw` and record its digest, revision and
block lines. Named media from matching targets survives, with explicit asset
recipes taking precedence. The browser test verified both artifacts and left
the open Blocks graph untouched. A generated self-contained web game ran in
offline Chromium. The Python game executed a headless trace and set its
authored score to 42. The focused suite passed 50 checks, including unreadable
source, missing media, reproducible receipts, and edits during export.
