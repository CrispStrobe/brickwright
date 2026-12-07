# Installing the Linux x86-64 desktop SDK

The development archive contains the CrispBASIC CLI, its native C99 frontend, a full Linux BBCSDL runtime pack, source and a runnable SDL sample. The included runtime pack is in the relative directory the CLI searches by default. The C99 frontend and SDL bundler both work from a directory chosen by the user.

## Requirements

Use x86-64 Linux with glibc. The CLI requires Node.js 22 or newer on PATH. Native compilation also needs a hosted C99 compiler, assembler, linker, libc development files and libm. Select the compiler with `--cc` or `CC`. The sample application runs directly as a Linux executable.

The archive carries BBCSDL, libstb, SDL2, SDL2_ttf and SDL2_net. Their host dependencies include the ELF loader, glibc, zlib, FreeType, HarfBuzz and the platform libraries used by the packaged SDL build. The install receipt lists the ELF requirements for the tested package. For redistribution, retain `LICENSE`, `THIRD-PARTY-NOTICES.md` and the complete `notices/` directory inside the SDL pack.

## Install and run

Verify the archive against the expected SHA-256 from the producer. Extract it into an empty directory, then move the entire SDK to its intended location. For example, after placing the archive and checksum in the current directory:

```sh
sha256sum -c crispbasic-linux-x64.tar.gz.sha256
tar -xzf crispbasic-linux-x64.tar.gz
mv crispbasic-linux-x64 "CrispBASIC SDK"
sdk="$PWD/CrispBASIC SDK"
(cd "$sdk" && sha256sum -c SHA256SUMS --quiet)
"$sdk/bin/crispbasic" compile "$sdk/examples/hello.bas" --cc cc -o ./hello
./hello
"$sdk/examples/hello-sdl"
```

To make an SDL application from your own source, run `"$sdk/bin/crispbasic" bundle my-program.bas -o ./my-app`. The launcher extracts to a private directory and requires a writable temporary filesystem that permits execution. For headless execution set `SDL_VIDEODRIVER=dummy`, `SDL_AUDIODRIVER=dummy`, `SDL_RENDER_DRIVER=software`, `CRISP_BASIC_VDU_STDOUT=1` and `CRISP_BASIC_BATCH=1`.

## Rebuild the candidate

Build from the desired Git commit on Linux x86-64 with the dependencies for `npm run build:sdl:native` installed. The packager takes the CLI sources from that commit and checks the supplied base runtime pack before it replaces the output archive.

```sh
npm run build:sdl:native
node scripts/package-linux-x64.mjs \
  --runtime-pack .build/sdl/native/linux-x64/runtime \
  --output .build/desktop-sdk/crispbasic-linux-x64.tar.gz
```

The packager prints a standard SHA-256 line for the archive. `SDK.json` identifies the source commit, tree, package version and SDL receipt. `SHA256SUMS` covers the installed files. Headless interpreter binaries, WebAssembly, cross-compilers, ACK tools and optional CrispLib providers require their own builds or installations.
