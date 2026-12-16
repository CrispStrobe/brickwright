# Compiled SDL mouse qualification on 14 December 2026

The Linux x64 provider runs a generated BASIC paint program, including
polling, cursor control, waits, drawing, erasing and a normal exit on Q.
This covers the software display part of CBAPP-01b.2b.1. The dummy and
offscreen drivers used here have no system cursor images. Physical input,
desktop cursor appearance, compositor behaviour and package delivery need
separate checks.

[Implementation](https://github.com/CrispStrobe/crispbasic/commit/2fa28b954cbb31103cff8bb3af4d15c80cd79c45)
includes the launcher correction. Its merge with
`ae2bf1e373a8976d78acfaba06b7d1386f547cff` produced tree
`257adbb67fc8cfcbbe998685012f0bb961056a0e`. Both builds produced the same
paint binary. The extra stroke check in this directory's commit relinks
the test launcher and host against the generated program and renderer
objects. The production build has no event injection hook.

## Reproduce

Install the [SDL dependencies](../../docs/compiled-app-sdl.md#build-and-run),
NASM, SDL2_net and zlib development files, then run the focused cases.

```sh
npm run build:sdl:native
CRISPBASIC_REQUIRE_APP_SDL=1 CRISPBASIC_REQUIRE_APP_SDL_REFERENCE=1 \
  SDL_VIDEODRIVER=dummy SDL_RENDER_DRIVER=software SDL_AUDIODRIVER=dummy \
  node --test --test-concurrency=1 --test-name-pattern='MOUSE|mouse|paint example' \
  tests/compiled-app-sdl-build.test.mjs tests/compiled-app-sdl-input.test.mjs \
  tests/compiled-app-sdl-mouse-map.test.mjs
```

Use `npm run test:compiled-app:sdl` with those variables for the complete
SDL suite. The build and execution receipts under
`.build/native-sdl-qualification/` include source digests, tool commands,
request traces and the production and test executable identities. The
hosted Linux x64 job selects X11 under Xvfb and requires a non-default
cursor after replacement.

## Local observations

GCC 14.2, SDL 2.32.4, SDL_ttf 2.24.0 and the repository patches to BBCSDL
`6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f` were used with local SDK paths.

- [The mapping harness](../../tests/compiled-app-sdl-mouse-map.test.mjs)
  verified the locked source digests and compared 131,072 reads, 1,233
  warps and 257 cursor mappings under UBSan. All matched. Two signed left
  shifts in the read oracle use multiplication by two for negative points.
  The 34 additional invalid geometry and overflow cases left outputs intact.
- The native program moved to (201,301) and read (200,300). With ORIGIN
  (101,-11), it read (99,311) over the same colour-2 rectangle. A further
  warp read (-41,101). The compiled and interpreted output streams matched
  byte for byte, including the origin command. Both had SHA-256
  `1c39094643dc63163faa81f58166a7f25824f31392d455882c03b5060402f22b`.
- The [paint descriptor](../../examples/compiler/compiled-app-mouse.json)
  produced a 145,072-byte ELF with SHA-256
  `4cdcc945c65f8254d0fd19f97e9bf986c104047f8be1d6a75e16aded2a87a8c4`.
  It ran after relocation with an empty command search path and dynamically
  linked SDL libraries. An initial close test exposed a launcher that
  refused operation 5. After correcting its operation list, closes at
  MOUSE, WAIT, MOUSE ON and MOUSE TO on both drivers returned 130 with a
  joined worker, callback status -3 and an empty result list.
- The test launcher injected button events during WAIT. The following
  INKEY request marked each completed drawing step. The [input suite](../../tests/compiled-app-sdl-input.test.mjs)
  checks POINT at the two locations shown below. A separate capture of the
  backing surface on both drivers showed RGB (206,206,0) for the painted
  pixels and (0,0,0) after erasure. The queued Q restored the arrow and
  the program exited with status 0.
- The AddressSanitizer event probe exercised changes to motion, button
  and held-key state, focus loss, foreign windows, visibility and a synthetic
  1100×768 resize. Leak detection stays disabled for the existing process
  lifetime of compiled BASIC storage and renderer scratch allocations.

| Action | MOUSE result | POINT(400,420) | POINT(720,420) |
| --- | --- | --- | --- |
| Draw | 400,420,4 | 3 | 0 |
| Erase | 400,420,1 | 0 | 0 |
| Draw elsewhere | 720,420,4 | 0 | 3 |
