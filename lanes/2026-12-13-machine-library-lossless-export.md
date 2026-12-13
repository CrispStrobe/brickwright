# Preserve the values in saved machine profiles and backups

- Owner: Codex
- Status: Done
- Base: a8fd7605208838b745167bcd28b85d279084fb2b
- Worktree: isolated sparse checkout
- Scope: saved machine JSON admission, export order, mirrors and focused tests. Excludes media activation, manifest parsing, and editor and guest runtime.

- Evidence: All 39 tests passed on the VPS with fake-indexeddb enabled.
  Fourteen new regression cases failed on the previous tree. Chromium also
  verified identical memory and native IndexedDB backups and an unchanged
  persisted library after a rejected import and page reload.
