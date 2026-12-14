# Package an experimental Linux Arcade application

The Linux package command compiles a listing in the
[admitted Arcade TypeScript subset](ARCADE-LINUX-AOT-PROBE.md) and returns a
`.tar.gz` containing an x86-64 ELF application. The recipient can extract it
and run `./arcade-probe`. Brickwright, Node.js, TypeScript, Python and a C
compiler are build tools, not application runtime requirements.

This is the experimental package slice of
[NA-05a](NATIVE-APP-COMPILATION-ROADMAP.md#na-05--deliver-desktop-packages-one-oscpu-at-a-time).
The application uses the recipient's SDL2 and Linux system libraries. The
archive records those dependencies explicitly; it does not bundle them or
claim compatibility with every Linux distribution. The ordinary editor export
action, Blocks/pseudocode source mapping, a desktop entry, saved data, real
X11/Wayland and audio device qualification, and AArch64 remain separate work.

## Build and run

Use a Linux x86-64 build host with a C compiler, binutils, GNU tar, gzip,
`pkg-config`, SDL2 development headers and the TypeScript package from the
GUI lock. An integrated checkout already supplies TypeScript. As with the
existing probe, `BW_ARCADE_PROBE_CC` selects the C compiler and
`BW_ARCADE_PROBE_SDL_PREFIX` can select an extracted matching SDL2 development
prefix. These settings describe build inputs; they do not enable other target
architectures.

```sh
node scripts/probes/arcade-linux-aot/package.mjs \
  scripts/probes/arcade-linux-aot/game.ts /tmp/my-arcade-app.tar.gz

mkdir /tmp/try-arcade-app
tar -xzf /tmp/my-arcade-app.tar.gz -C /tmp/try-arcade-app
cd /tmp/try-arcade-app/arcade-app
./arcade-probe
```

Use Left, Right and Space for the supplied example; Escape closes the window.
The output path must be new. A successful command prints JSON containing the
archive path and SHA-256. Unsupported source, unavailable build tools,
unresolved runtime libraries or an incompatible ELF refuse publication. A
failed build cleans its private staging directory and preserves an existing
destination.

The command reads the source once and keeps those exact bytes in the archive.
Generated C diagnostics use the stable `source/game.ts` name within the
package. The original source path and temporary build directory are not
needed to execute the result.

## Package contents and evidence

| Entry | Purpose |
| --- | --- |
| `arcade-probe` | The compiled Linux x86-64 ELF, with executable permissions |
| `source/game.ts` | The exact supplied listing |
| `generated/game.c` | The generated C corresponding to that listing |
| `runtime/host.c`, `runtime/host.h`, `runtime/values.h` | Exact linked host implementation and value helper sources |
| `LICENSE` | Brickwright runtime license; the user's listing retains its own licensing |
| `README.md` | Controls, runtime prerequisites and the package's experimental boundary |
| `manifest.json` | Versioned source, compiler, host, artifact, dependency and payload records |

The `brickwright-arcade-linux-package/1` manifest uses the experimental
`arcade-typescript-probe` profile and `native-aot` execution classification.
It records compiler and target identity, the TypeScript compiler and lowering
inputs, actual ELF CPU and loader, direct `DT_NEEDED` entries, required symbol
versions, and hashes of the observed system loader dependency closure.
Every payload file has a byte count, SHA-256 and expected mode.

The build record also identifies the compiler-selected linker and assembler,
normalized compiler arguments, resolved header contents and SDL header version.
It explicitly leaves compiler internals, linker startup objects and static
libraries outside its inventory. This is a reproducible package check on the
recorded host, not a hermetically locked SDK. A long-lived builder refuses
changed compiler modules or a changed TypeScript parser until restarted.
Each build runs in a fresh Node process, so compiler modules or a TypeScript
parser cached by the caller before importing the package API cannot affect
the compiled result. The worker preserves `NODE_PATH` for the locked parser
installation and clears `NODE_OPTIONS` to avoid inherited preload hooks.

The dependency inventory describes the libraries resolved on the build host.
SDL can load additional display, audio and input modules at runtime. Those
optional modules remain explicitly outside this inventory. Symbol-version
requirements are useful compatibility diagnostics; they do not establish a
tested minimum Linux release, kernel, graphics stack or audio stack. System
libraries and SDL retain their own licenses and are not redistributed in this
archive.

Archive ordering, ownership, permissions and timestamps are normalized. The
same source bytes and build inputs must produce the same archive in the
focused qualification, even when the input filename and staging directory
change. A different compiler, system-library closure or host source can
legitimately change its hash.

Build, link, package and execution states remain separate. The package builder
records execution as `not-run`; it does not run arbitrary user applications
or declare their behavior correct. The independent execution receipt produced
by qualification binds the tested archive hash to the observed native frames,
input, audio queue and exit result. Integrity verification is not a signature
or proof that untrusted source was correctly compiled.

## Verify and qualify

To check an extracted package's file inventory, hashes, permissions and ELF
identity without launching its program:

```sh
node --input-type=module -e '
  import {verifyArcadePackageDirectory} from "./scripts/probes/arcade-linux-aot/package.mjs";
  await verifyArcadePackageDirectory(process.argv[1]);
' /tmp/try-arcade-app/arcade-app
```

To run the native packaging qualification with the build prerequisites
installed:

```sh
node --test test/arcade-linux-aot-probe.test.mjs \
  test/native-app-package/linux-package.test.mjs
```

The native suite builds original and edited listings, extracts the actual
archives to paths containing spaces, removes their source/build directories,
then runs the delivered ELFs from another working directory with an empty
`PATH`. It compares all 160 × 120 pixels against independent expected images
and checks input-driven positions, tone frequency, PCM duration, amplitude,
queued bytes and clean exit. It also checks reproducible archive bytes,
corrupted payloads, permissions, symlinks, extra files, wrong CPU, truncated
ELF, unavailable runtime libraries and refused source. Cache regressions cover
compiler changes before and after the package API is imported and a caller's
already-cached CommonJS TypeScript parser.

The [Linux Arcade AOT package workflow](../.github/workflows/arcade-linux-package.yml)
runs these checks with Node 22 on Ubuntu 24.04 and publishes the tested archive,
`SHA256SUMS` and a separate `execution.json`. The fixture uses SDL's dummy
video/audio providers. Its successful result proves compiled graphics, event
handling, audio queueing and relocation; physical display and speaker playback
remain untested by this job. The existing pinned PXT differential probes retain
their separate semantic evidence.

Following the repository's [CI selection policy](CI-ON-DEMAND.md), a pull
request runs this native job when it has `ci:arcade`, `ci:compiler` or `ci:full`.
Apply the label after the final local checks. Relevant pushes to main also run
it. The focused job installs TypeScript directly from the existing GUI lock;
it does not rebuild or install the entire editor.

## Next integration boundary

This command accepts literal Arcade TypeScript. It does not relabel that input
as a versioned Code document or claim that a generated source is independently
authoritative. The [experimental app build provider](NATIVE-APP-LINUX-PROVIDER.md)
now binds an explicitly admitted authored JavaScript/Arcade snapshot to this
builder, with shared descriptor/receipt verification and C statement maps.
Binding current Blocks or authored pseudocode through Arcade conversion remains
open, including composed block/source maps and strict conversion admission.

NA-05a remains open for its complete distribution contract, including the
declared OS floor, desktop integration, independently qualified display/audio
providers, saved state and each additional CPU. NA-10 remains open until the
existing editor/CLI export surface returns the requested runnable application
from its authoritative project snapshot.
