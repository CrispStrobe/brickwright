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
  runtime: 'javascript', target: 'arcade',
  generationOptions: {driver: 'shim', async: false, events: false,
    basicProfile: 'crispbasic', basicLineNumbers: false},
  execution: null, projections: {}
};
await writeFile('arcade-document.json', JSON.stringify(document, null, 2) + '\n');
NODE

node bin/bwlite.mjs app snapshot arcade-document.json --kind authored --out source.json
```

Saved authored Code documents can retain the following reviewed preferences.
An empty object or a subset of these keys also remains supported.

| Preference | Admitted value | Meaning for this authored Arcade build |
| --- | --- | --- |
| `driver` | `"shim"` | Retains the reviewed editor driver selection |
| `async` | `false` | Does not request asynchronous generated wrappers |
| `events` | `false` | Does not request generated event wrappers |
| `basicProfile` | `"crispbasic"` | Retains the BASIC projection preference; the authored program remains Arcade |
| `basicLineNumbers` | `false` or `true` | Retains the BASIC view's line-number preference |

The live editor initially stores `basicLineNumbers: false`; older or partial
editor state can store `true`. Both values remain in `source.json` and its
source/snapshot hashes. Changing this preference changes the source identity
without changing the compiled Arcade program. The provider passes the exact
authored text to the compiler and never regenerates it from these preferences.

Unknown keys, other values or types, execution overrides and other compiler
selectors refuse with a diagnostic at the relevant option path. Keep the saved
options intact when passing a record to `app snapshot`; do not remove settings
to bypass a refusal. Inline image literals are compiled with the listing.
External runtime assets and compilation of every project surface remain
separate work. The authored SB3 adapter below selects the saved Code document
and binds other admitted context separately. Editor export controls are still pending.

The checked [saved editor document](../test/fixtures/native-app/arcade-editor-document.json)
is another complete input for the same commands. Its source test derives it
from the real editor constructor, authored-document methods and save/reopen
path, rather than inventing a native-only document shape.

The snapshot retains the exact text, including Unicode, line endings and the
authored revision. Unpaired UTF-16 surrogates refuse because they cannot be
preserved as UTF-8. Generated C and the packaged `source/game.ts` are derived
files; neither becomes an independent editable source of truth.

### Build the selected Code document from a saved project

```sh
node bin/bwlite.mjs app snapshot saved-arcade.sb3 --kind authored --out source.json
```

This input uses the current version 2 Brickwright project bundle and selects
its versioned `state.code` document. The document must select its authored
JavaScript view, target Arcade and satisfy the same options and compiler
admission as the standalone JSON input. Its text, revision and complete
preferences are retained. The normal empty Controller record, in edit or
play mode, is admitted as saved context. Nonempty/customized Controllers,
circuit/CAD/other project surfaces, unknown sidecars, and legacy or future
bundle versions receive explicit refusals.

The saved Blocks graph and referenced costumes/sounds are validated and
retained through the original archive's digest. They do not become the
Arcade program or runtime assets. Calls requiring unsupported external
resources still fail during provider admission. The optional snapshot
`origin` binds the exact archive, `project.json`, project-bundle bytes and
selected authored source. An unrelated Stage image or ZIP metadata change
therefore changes the snapshot/receipt identity while unchanged authored
code can produce identical ELF bytes and behavior. See the
[origin contract](NATIVE-APP-CONTRACT.md#freeze-the-source) for the read limits
and the distinction between an integrity record and authentication.

The [saved project fixture](../test/fixtures/native-app/arcade-editor-project.sb3)
is produced by the real editor, GUI empty-Controller collection callback and
project save routine. The source checks reproduce its exact bytes. The native
replay consumes that archive through the public CLI and also executes a
context-only edit and an authored code edit after relocation.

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
returned receipt are supplied. The optional desktop launcher uses the application
id and name. Custom executable names and window branding are separate work.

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

## Generate a Linux desktop entry

Move the **complete result directory** to its final location first. On the
destination Linux x86-64 machine, choose an existing output directory outside
the result. For example, to inspect a launcher before adding it to a menu:

```sh
mkdir -p launchers
node bin/bwlite.mjs app desktop my-arcade-app --out launchers
desktop-file-validate launchers/org.example.arcade.desktop
```

To create the launcher directly in your personal applications menu, use the
same command with `--out "${XDG_DATA_HOME:-$HOME/.local/share}/applications"`
after creating that directory. No administrator access is needed. The command
never overwrites an existing entry. To remove the launcher, remove only that
generated file. If you move the app again, remove the old entry and regenerate
it at the new location.

The command checks the same source, descriptor, receipt, program bytes and
permissions as `app verify`, then requires the Linux Arcade provider and its
specific program path. The desktop entry launches the absolute path directly.
The command does not run the application. The JSON response records the
launcher path and SHA-256, the executable path and the original receipt digest.
The launcher is local to this installation and is not part of the relocatable
archive or its build receipt. Only launcher generation needs Brickwright;
opening the entry later needs the executable and its system libraries.

Use a dotted application id such as `org.example.arcade` with letter-led
components and a nonempty single-line display name without outer whitespace.
Unicode display names are supported. Following the freedesktop
[file naming](https://specifications.freedesktop.org/desktop-entry/latest/file-naming.html)
and [Exec](https://specifications.freedesktop.org/desktop-entry/latest/exec-variables.html)
rules, this provider quotes the entire executable path. Spaces are supported.
Choose a printable ASCII installation path without `=` or `%`; these
restrictions do not apply to direct execution of the ELF.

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

The provider's version identifies its admission contract. The compiler lock
covers the underlying probe compiler and package sources; it does not hash
the application adapter or shared contract modules. Source preferences remain
bound through the snapshot, descriptor and receipt digests. These are distinct
identity boundaries, not a claim that the entire build service is hermetically
locked.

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

On a POSIX host this command also checks that the ELF retains owner-execute
permission. A copy with mode `0644` or `0645` fails with `app-artifact-mode`,
even though its binary digest still matches. Restore the package's original
`0755` mode or extract the transport archive again, then repeat verification.
The JSON `executablePermissions` records this separate filesystem check;
Windows hosts report it as `unsupported-host` and still validate file bytes.

The receipt records `built`, `linked` and `packaged` as true. `executed` and
`signed` stay false: the builder does not run arbitrary user applications.
Hash verification is an integrity check, not an authenticity signature or
independent proof of compiler semantics.

The [native provider test](../test/native-app-package/linux-provider.test.mjs)
uses the public CLI, relocates the output into a path with spaces, removes the
original source directory, and runs its ELF with an empty `PATH`. Independent
full-frame pixels, controller events and PCM observations check original and
edited source. It also covers permission-only executable corruption and repair,
stale/corrupt receipts, exact Unicode/CRLF
preservation, statement anchors, caller edits during a build, unsupported
inputs, preserved destinations, competing publication and compiler-tree
cancellation. Run it on the configured Linux build host:

```sh
node --test test/native-app-package/linux-provider.test.mjs
```

The saved-document replay also runs the public `snapshot`, `describe` and
`build` commands on the editor-produced fixture. It relocates and runs the
original, a BASIC preference-only change, and an authored source edit with
an empty `PATH`. Independent full-frame pixels, controller events and PCM
observations verify the result. The preference-only change keeps identical
ELF bytes while changing the source and receipt identities; the authored edit
changes both the native behavior and the executable. The default source suite
checks the actual editor producer, retained preferences and precise refusals.

The desktop entry tests require Python 3, libgio and desktop-file-utils on
the test host. They validate the entry and ask GIO to start it, then check
the actual process executable and arguments under Linux. These test tools
are not packaged with the application.

The selected [Linux Arcade AOT package workflow](../.github/workflows/arcade-linux-package.yml)
runs these tests with the existing package and lowering checks. SDL dummy
drivers exercise rendering, input and audio queues. Physical display/audio,
saved data, menu presentation, an OS floor and additional CPUs remain open
under NA-05a. NA-10 also remains open for Blocks/pseudocode/BASIC adapters,
external-resource and general project-archive adapters, other editor modes and editor
export controls.

Hosted artifacts include `provider-result.tar.gz` and
`provider-result.sha256`. Extract this transport archive to preserve executable
permissions when downloading the complete result from GitHub Actions. Its
`provider/` directory contains the common receipts and a separate
`execution.json` binding the tested source, ELF, archive and native observations.
The build receipt continues to record execution as unperformed; the independent
qualification record reports the observed dummy-driver run.
The workflow also retains `provider-input.sb3`; its digest is bound by the
source origin and the independent execution record. The isolated native job
installs the exact TypeScript and JSZip dependency closure from the existing
GUI/root lockfiles.

### Integration record — 14 December 2026

The complete Linux lowering, package and provider run passes **139/139**
checks, with zero skips. It includes the saved authored SB3 route, ordinary
empty Controller producer, exact origin validation, destination-preserving
refusals, executable-mode verification and relocated native replay. It also
preserves main's acceleration/friction, moving contacts and multiple sprite
and tile callback registrations.

The final main/supplier combination retains all 15 recorded native execution
inputs unchanged. Its complete source suite passes **1,217/1,217** with a
192 MiB Node heap limit, and the final Controller/handoff group passes
**185/185**, both without skips. The original process interruptions remain
recorded. The earlier Robot/gallery/firmware/catalog group remains **543/543**
for its main2ea inputs. The later main2609 affected-source observation completes
24 files with 938 passes and two existing PicoBB skips, but its firmware-export
file is interrupted and must qualify completely in CI. The final supplier
seating checks pass **9/9**. The
[qualification record](validation/native-app-final-gates-20261214/README.md)
retains earlier runs, exact source/tool hashes, original failures, execution
limits and the final package-content verification methods.

Selected hosted checks on the published candidate remain required before
landing, including the complete CrispBASIC production job and the unchanged
both-root supplier verifier. These observations qualify the experimental
source profile and the stated Linux package behavior; the platform and
resource limits above remain open.
