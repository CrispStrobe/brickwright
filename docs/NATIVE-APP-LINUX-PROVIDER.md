# Build an authored Arcade document as a Linux application

`brickwright app build` can return an experimental Linux x86-64 graphical
application from an explicitly selected authored Arcade document. It compiles
the user program to C and a native ELF, packages it, and binds the result to the
common [source and build contracts](NATIVE-APP-CONTRACT.md). The recipient runs
the ELF with the system SDL2 runtime; Brickwright, Node.js, TypeScript, Python
and a compiler are not runtime requirements.

This is the first bounded NA-10 provider. It admits the existing
[Arcade probe subset](ARCADE-LINUX-AOT-PROBE.md), not arbitrary JavaScript,
Scratch or the full Arcade SDK. Blocks, pseudocode, BASIC and editor export
integration remain open. The [Linux package guide](LINUX-AOT-PACKAGING.md)
describes the underlying compiler, dependency inventory and platform limits.

## Prepare the build host

Use Linux x86-64, Node 22, a C compiler, binutils, `pkg-config`, SDL2 development
headers, GNU tar, GNU coreutils and the TypeScript version in the existing GUI
lockfile. The [source-only development setup](DEVELOPMENT.md#source-only-checks)
supplies the application contract dependencies; TypeScript is supplied by the
GUI installation or the dedicated native workflow's locked tools directory.
`BW_ARCADE_PROBE_CC` selects the C compiler. `BW_ARCADE_PROBE_SDL_PREFIX` can
select an extracted matching SDL2 development prefix.

Build tools and the destination's parent directory must be available before
starting. The output directory must be new. No compilation or installation
runs on the recipient's machine.

## Select authored input explicitly

The saved Code document format calls this language `javascript`; it does not
have a separate `typescript` language identifier. Select both the Arcade
target and the JavaScript runtime. The provider passes the exact authored text
to the existing bounded Arcade TypeScript parser. An ordinary JavaScript
console document is refused even if its text happens to contain Arcade calls.

For a complete working example, create a document from the supplied listing:

```sh
node --input-type=module <<'NODE'
import {readFile, writeFile} from 'node:fs/promises';
const code = await readFile('scripts/probes/arcade-linux-aot/game.ts', 'utf8');
const document = {
  version: 1, lang: 'javascript', selectedLang: 'javascript', code, revision: 1,
  runtime: 'javascript', target: 'arcade', generationOptions: {},
  execution: null, projections: {}
};
await writeFile('arcade-document.json', JSON.stringify(document, null, 2) + '\n');
NODE

node bin/bwlite.mjs app snapshot arcade-document.json --kind authored --out source.json
```

This first adapter requires empty generation options, no compiler selectors
and no external assets. Inline image literals are compiled with the listing.
Existing editor records normally contain generation options; exporting those
records needs a future explicit adapter. Do not delete options from an
existing document merely to make admission succeed: their semantics must be
understood and preserved by that adapter.

The snapshot retains the exact text, including Unicode, line endings and the
authored revision. Unpaired UTF-16 surrogates refuse because they cannot be
preserved as UTF-8. Generated C and the packaged `source/game.ts` are derived
files; neither becomes an independent editable source of truth.

## Describe and build

Save this as `linux-arcade-profile.json`:

```json
{
  "app": {"id": "org.example.arcade", "name": "Arcade example", "version": "0.1.0"},
  "sourceProfile": {"id": "arcade", "version": 1},
  "execution": "native-aot",
  "target": {"os": "linux", "arch": "x86_64", "format": "elf", "packageFormat": "directory"},
  "entryPoints": ["start"],
  "requiredOperations": ["arcade.probe-v1"],
  "optionalOperations": [],
  "requiredLibraries": ["SDL2"],
  "settings": {}
}
```

```sh
node bin/bwlite.mjs app describe source.json --config linux-arcade-profile.json --out descriptor.json
node bin/bwlite.mjs app build source.json --descriptor descriptor.json \
  --provider arcade-linux-x86_64-experimental --out my-arcade-app

./my-arcade-app/arcade-app/arcade-probe
```

Left, Right and Space control the example; Escape closes its window. The
provider id is explicit and versioned. `arcade.probe-v1` names the bounded
admission profile whose exact lowering and runtime files are hashed in the
receipt. It does not claim that arbitrary Arcade APIs are implemented.
Other required operations, entry points, libraries and build settings refuse.
Optional operation names are requests, and only the operations listed in the
returned receipt are supplied. App id, name and version are package metadata;
desktop registration, custom executable names and window branding are separate
work.

The final JSON on standard output contains the result directory, provider,
receipt digest, archive digest and stage states. Build progress is emitted as
JSON records on standard error. A refusal exits with status 2 and returns a
diagnostic array. Unsupported source reports the authored line and column;
unavailable compilers or SDKs have separate build diagnostics.

SIGINT/SIGTERM cancels work before publication. The provider terminates its
compiler process group and removes private staging files. Publication is the
commit point: a complete result moves into place without replacing an existing
file or directory, including one created by a competing publisher. A
successfully published result is retained. The API also accepts `AbortSignal`.

## Result directory

| Path | Meaning |
| --- | --- |
| `arcade-app/arcade-probe` | The actual executable Linux x86-64 ELF |
| `arcade-app/source/game.ts` | Exact UTF-8 bytes from the authored document |
| `arcade-app/generated/game.c` | Generated C with authored statement locations |
| `arcade-app/runtime/`, `arcade-app/LICENSE` | Linked runtime source and its license |
| `arcade-app/manifest.json` | Existing native package manifest, tool and dependency inventory |
| `application.tar.gz` | Relocatable archive of the verified `arcade-app` payload |
| `source.json`, `descriptor.json` | Requested immutable source and application descriptor |
| `source-map.json` | Generated C statement anchors bound to source bytes and revision |
| `package-evidence.json` | Packaging inventory and the archive's digest |
| `receipt.json` | Shared build receipt binding the descriptor to returned files |
| `README.md` | Running instructions and the experimental support boundary |

The contract's package format is `directory`. The additional `.tar.gz` is
listed as a package output; it contains the underlying executable payload,
not the enclosing shared-contract records. Retain the whole result directory
when sharing the authored revision and shared receipts. There is no circular
claim that a receipt can hash the archive containing that same receipt.

Every receipt output has a byte count and SHA-256. The builder checks the
extracted package's fixed inventory, file modes, source identity and ELF CPU,
then verifies the actual staged files with the shared consumer before
publication. The native program is a separately inspected `program` output;
an archive alone cannot substitute for an executable.

## Source maps and build identities

The source map describes **statement anchors**. Each emitted C `#line`
directive maps the following generated line to an authored source line.
Images and other statements can expand into several C lines; the map does not
invent a line-by-line correspondence or promise expression-level debugging.
It binds the generated C hash, exact source UTF-8 hash, canonical source hash,
full snapshot hash and authored revision. Blocks maps remain future work.

The receipt identifies the provider and host ABI and records three locks:

| Lock | Hashed inputs |
| --- | --- |
| Compiler | C driver identity, TypeScript parser and exact lowering/package sources |
| Runtime | The exact compiled host and value-helper source files |
| SDK | Observed build headers/tool drivers and Linux dynamic-library inventory |

An optional descriptor `build` record can require the exact `{provider,
locks, hostAbi}` from a prior receipt. A different observed identity refuses
publication. Without that optional pin, the descriptor requests the admitted
profile and the receipt records the inputs that actually produced it.

The SDK record preserves the existing package builder's explicit exclusions:
compiler internal resources, linker startup objects, static libraries and
optional SDL device plugins are not completely inventoried. This is an
observed build identity, not a hermetic sysroot or a tested Linux distribution
floor. Native system library records use content identity for their version;
licenses not supplied by the inventory are `NOASSERTION`. SDL2 records its
zlib license, and TypeScript records Apache-2.0 as a build-only dependency.
The archive redistributes no system library binaries.

## Verify and qualify

Verify a delivered directory without executing its program:

```sh
node bin/bwlite.mjs app verify my-arcade-app/receipt.json \
  --descriptor my-arcade-app/descriptor.json --snapshot my-arcade-app/source.json \
  --root my-arcade-app
```

The receipt records `built`, `linked` and `packaged` as true. `executed` and
`signed` stay false: the builder does not run arbitrary user applications.
Hash verification is an integrity check, not an authenticity signature or
independent proof of compiler semantics.

The [native provider test](../test/native-app-package/linux-provider.test.mjs)
uses the public CLI, relocates the output into a path with spaces, removes the
original source directory, and runs its ELF with an empty `PATH`. Independent
full-frame pixels, controller events and PCM observations check original and
edited source. It also covers stale/corrupt receipts, exact Unicode/CRLF
preservation, statement anchors, caller edits during a build, unsupported
inputs, preserved destinations, competing publication and compiler-tree
cancellation. Run it on the configured Linux build host:

```sh
node --test test/native-app-package/linux-provider.test.mjs
```

The selected [Linux Arcade AOT package workflow](../.github/workflows/arcade-linux-package.yml)
runs these tests with the existing package and lowering checks. SDL dummy
drivers exercise rendering, input and audio queues. Physical display/audio,
saved data, desktop integration, an OS floor and additional CPUs remain open
under NA-05a. NA-10 also remains open for Blocks/pseudocode/BASIC adapters,
ordinary editor documents and editor export controls.

Hosted artifacts include `provider-result.tar.gz` and
`provider-result.sha256`. Extract this transport archive to preserve executable
permissions when downloading the complete result from GitHub Actions. Its
`provider/` directory contains the common receipts and a separate
`execution.json` binding the tested source, ELF, archive and native observations.
The build receipt continues to record execution as unperformed; the independent
qualification record reports the observed dummy-driver run.
