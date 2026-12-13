# Stop incomplete and oversized hosted machine downloads before boot

- Owner: Codex
- Status: Done
- Base: 61a4e2028ff9520be2b1953d3b0ee66027c0c0d2
- Worktree: /Users/christianstrobele/code/local/bw-hosted-machine-media.4MupJS/app
- Scope: hosted image transfer, pin validation and cancellation in the default fetcher and guest web download adapter, tracked mirrors, focused tests and roadmap. Excludes media imports, backend routing, native downloader and policy changes.

- Evidence: All 15 new transfer cases failed on the previous downloader.
  All 218 focused VPS checks passed with no skips, including actual XT
  keyboard echo and the 386 POST. A separate local HTTP server on the VPS
  sent gzip-compressed, size- and hash-pinned BIOS and VGA ROMs through the
  manifest loader and booted the 386 to VGA POST. Its oversized response
  test confirmed the client closed the connection early. The tracked
  activation mirrors match byte for byte.
