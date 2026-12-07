# Pico Logo licence and authorship attribution

- Owner: Claude Code session (pico-logo attribution).
- Worktree: isolated disposable worktree on branch `docs/pico-logo-attribution-20261204`.
- Base: 02e4e92fd
- Status: DONE
- Scope: name Pico Logo (MIT, Copyright (c) 2025-2026 Blair Leduc) and the
  Emscripten, LLVM compiler-rt and musl components bundled in its WASM wherever
  Brickwright lists third-party software: `THIRD-PARTY-NOTICES.md`, the About
  dialog (`src/components/menu-bar/about-data.js` and `bw-about.jsx`, overlay
  and packages mirrors) and `test/notices-coverage.test.mjs`. Nothing inside
  the hash-pinned `static/pico-logo/` package changes.

Focused proof: `node --test test/notices-coverage.test.mjs
test/about-data.test.mjs test/pico-logo-package.test.mjs` and
`node scripts/check-mirrors.mjs`. The new notices-coverage case reads the eight
notice paths and the copyright line from the pinned lock and licence file, so a
notice dropped from either the notices or the About dialog fails by name.
