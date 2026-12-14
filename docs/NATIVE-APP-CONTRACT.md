# Application source and build contracts

The first NA-00/01 delivery gives build providers a common, versioned input
and result contract. The CLI can freeze a source snapshot, describe a requested
application and verify the bytes returned by a provider. The same browser-safe
modules are available to later editor adapters.

The explicit [experimental Linux Arcade provider](NATIVE-APP-LINUX-PROVIDER.md)
connects `app build` to a runnable ELF directory for its admitted authored
document subset. After relocation, `app desktop` can create an external Linux
launcher for the verified application. A valid
descriptor requests a profile; it does not by itself qualify that profile or
declare its compiler available. The broader compiler, host and platform work
remains in the [application roadmap](NATIVE-APP-COMPILATION-ROADMAP.md).

## Freeze the source

After the [source-only development setup](DEVELOPMENT.md#source-only-checks):

```sh
node bin/bwlite.mjs app snapshot game.sb3 --kind blocks --out source.json
node bin/bwlite.mjs app snapshot project.json --kind blocks --assets assets --out source.json
node bin/bwlite.mjs app snapshot code-document.json --kind authored --assets assets --out source.json
node bin/bwlite.mjs app snapshot saved-arcade.sb3 --kind authored --out source.json
```

The authored input is a saved, versioned Code document, including `lang`,
`code`, `revision`, `runtime`, `target`, `generationOptions` and the existing
document fields. This command preserves text exactly, including its line
endings. It does not parse pseudocode, replace Blocks or promote a generated
view. Select the primary authored language before saving the input: the
document's runtime belongs to the selected language, so a different selected
view is refused instead of being assigned to the primary source. Independent
editor drafts need their own explicit ownership adapter.

The Blocks input is the full current project graph. Object-key order and ZIP
ordering do not change its identity. Array order, block IDs, text, project
metadata and all asset bytes do. Every saved asset is included, even if a
particular exporter does not use it. A raw `project.json` needs its asset files
in the directory supplied by `--assets`; an SB3 already contains those files.
Authored snapshots may include an asset directory but do not accept an old
Blocks project as additional executable input. Mapping that project's resource
metadata into authored input requires an explicit future adapter.

The authored SB3 adapter selects the current version 2 bundle's
`brickwright/state.json` → `state.code`. It admits the versioned authored
JavaScript document targeting Arcade, including the normal empty Controller
record saved by the GUI. Select the authored language before saving. Other
project surfaces, nonempty or customized Controllers, legacy/future bundles
and unaccounted resources produce explicit refusals. The saved Blocks graph
and its referenced media are checked as container context and never replace
the selected authored program. Runtime resources still need their own adapter.
Do not pass `--assets` with an SB3.

The resulting `brickwright-app-source-v1` JSON contains:

| Field | Meaning |
| --- | --- |
| `kind` | Explicit `blocks` or `authored` ownership |
| `source` | Full Blocks project or the preserved authored document core |
| `sourceSha256` | SHA-256 of canonical source JSON; strings retain their exact bytes |
| `entries` | Sorted asset paths, byte lengths and SHA-256 digests |
| `origin` | Optional authored SB3 archive and consumed member identities |
| `snapshotSha256` | SHA-256 binding the schema, source, complete asset inventory and optional origin |

An authored archive has `origin.schema: "brickwright-authored-sb3-origin-v1"`.
Its `archive` records the exact input byte length and SHA-256. `project`
identifies `project.json`; `document` identifies `brickwright/state.json`,
the fixed `state.code` selection and the selected `sourceSha256`. Member
records contain their paths, uncompressed lengths and SHA-256 digests.
The archive binds all saved context without adding it to `entries`. Changing
an unrelated Stage image or ZIP packaging metadata changes `snapshotSha256`
while identical authored input keeps its `sourceSha256`. Existing direct-JSON
and Blocks snapshot identities remain unchanged when origin is omitted.

Origin is an integrity record produced when reading the archive. Later
snapshot/receipt validation checks its shape and source binding; it does not
reopen an unavailable original archive or authenticate who created it.

The snapshot records asset hashes. Keep the original assets alongside it for
the builder. The module copies source JSON and asset bytes before its first
asynchronous operation; edits made while hashes are being computed cannot
change the pending input. A derived projection must bind `sourceSha256`,
`snapshotSha256` and, for authored text, `sourceRevision`. Thus changing only a
costume or sound invalidates an asset-dependent projection as well.

Snapshot validation collects structural problems before a compiler walks the
graph: missing assets, broken block references, malformed inputs and execution
reference cycles carry target/block or asset locations. It does not decide
which valid opcodes a native runtime supports. The selected provider must
perform complete semantic admission and reject unsupported or approximate
operations before it returns a successful build.

The source boundary accepts up to 8 MiB of JSON, 4,096 asset files, 64 MiB of
asset bytes and 100,000 blocks. The persisted Code document keeps its existing
512 KiB limit. CLI SB3 input also has a 64 MiB archive/decompressed budget.
The authored reader admits ordinary single-disk ZIP32 STORE/DEFLATE archives,
including normal directory and streamed entries. It checks unique portable
names and matching local/central identities before decoding, then reads each
member within its declared budget and verifies its CRC. The project bundle
has a separate 2 MiB limit. Unsupported ZIP layouts are explicit refusals.
Asset paths are relative and portable. Directory snapshots reject symlinks.
Write `--out` outside the source asset directory so it cannot overwrite an
asset or become an unintended input to the next snapshot.

## Describe the requested application

Save a configuration such as this as `profile.json`:

```json
{
  "app": {"id": "org.example.moving-sprite", "name": "Moving sprite", "version": "0.1.0"},
  "sourceProfile": {"id": "scratch-stage", "version": 1},
  "execution": "native-aot",
  "target": {"os": "linux", "arch": "x86_64", "format": "elf", "packageFormat": "directory"},
  "entryPoints": ["green-flag"],
  "requiredOperations": ["stage.frame", "input.keyboard", "audio.queue"],
  "optionalOperations": [],
  "requiredLibraries": [],
  "settings": {}
}
```

```sh
node bin/bwlite.mjs app describe source.json --config profile.json --out descriptor.json
```

The descriptor binds the snapshot identity, source profile, requested
operations, app identity, target and build settings. Producer and consumer use
the same validator. Native AOT, Wasm AOT, JavaScript, Python, interpreter and
explicit hybrid execution have separate identifiers. `scratch-stage`, `arcade`
and `crispbasic` are distinct source-profile identities; their v1 records do
not imply full language support or interchangeable scheduler semantics.

A provider can resolve an initial request into a pinned job by adding
`build: {provider, locks, hostAbi}` to the descriptor. `locks` contains the
compiler, runtime and SDK identities, each with a version and an immutable
SHA-256 or commit. When that field is present, the receipt must match it
exactly: another SDK, runtime commit, provider or ABI is a refusal even if the
source and target are unchanged. Future NA-10 builders must resolve these
identities before compilation. A descriptor without `build` is a request that
has not selected its toolchain yet.

The required-operation list is a request to the provider, not a substitute for
analyzing the actual source. A provider must refuse every operation it cannot
implement, including source operations omitted by a caller from that list.
Optional operations must remain explicitly optional; they cannot excuse losing
required behavior. Required library IDs must appear in the provider's inventory.

## Inspect and verify a result

```sh
node bin/bwlite.mjs app inspect app-directory/program
node bin/bwlite.mjs app verify receipt.json --descriptor descriptor.json \
  --snapshot source.json --root app-directory
```

Inspection reads ELF, PE, thin Mach-O or WebAssembly structure and reports the
format, CPU, file role and byte length. It checks bounds and linked-file
structure; renamed source archives and object files cannot satisfy a linked
program requirement. Universal Mach-O requires separate architecture receipts
and is deliberately refused by this first inspector. Header inspection does
not demonstrate graphics, a particular OS deployment floor or program behavior.

A receipt binds the descriptor and source hashes to its provider, compiler,
runtime and SDK locks, host ABI, implemented operations, outputs, source maps
and dependency inventory. Native and Wasm AOT receipts require source maps
bound to the full snapshot identity as well as the source and authored revision.
Every listed output, distributed dependency, source map and stage evidence
file is re-read and hashed. Missing, changed, truncated and wrong-architecture
files produce diagnostics. Receipt paths cannot escape `--root`, including
through a symlink. The CLI limits these reads to 256 MiB in total.

An ELF classified as an executable must declare an entry within file-backed
executable load data. An unmapped entry, removed segment execute flags or an
entry in a zero-filled memory tail fails with `artifact-entry`, even if the
output and receipt hashes have been recomputed. Virtual addresses are checked
exactly for ELF32/64, including ARM32 Thumb-state encoding. Shared libraries
need no process entry, and relocatable objects remain unlinked artifacts.
This structural check does not establish OS or dependency compatibility.

Wasm AOT permits an explicitly declared JavaScript `host` output for browser
bootstrap and platform services. Its `program` output remains compiled Wasm.
Build-only interpreter tools may generate code without becoming a shipped
program runtime. Interpreted user logic requires the appropriate interpreter
or hybrid profile.

Build-only and system dependencies can be declared inventory entries without
a distributed path. Their identity, scope, license and link mode remain
explicit. The consumer does not pretend to have read a system library that
was not supplied. Platform dependency-closure and license-distribution
qualification remain the provider's responsibility.

Built, linked, executed, packaged and signed are separate receipt stages.
Executed, packaged and signed claims require separately hashed evidence files;
signed requires packaged. A packaged build need not claim it was executed.
Verification checks the binding between those records and the supplied
files; it does not independently validate the provider's assertions or execute
the application. A provider that declares an interpreter component cannot
present that program as AOT. Inspecting machine code cannot prove that the
code is not an interpreter, so supplier qualification is still necessary.

The command reports checked file names and all validation diagnostics as JSON.
On POSIX hosts it also checks owner-execute permission for Linux ELF and
macOS/iOS Mach-O `program` outputs. Removing that permission fails verification
even when the bytes and SHA-256 are unchanged. The `executablePermissions`
array records each checked path, observed mode and result. Windows hosts report
`unsupported-host` for these Unix permissions while retaining byte validation.
Android shared libraries, resources and browser outputs do not require this
execute bit. This metadata check does not establish that a program can launch
with the recipient's libraries, filesystem mount options or device services.
It checks the listed files, not a complete scan of unlisted package contents.
A packaged ZIP/APK/AAB/IPA claim requires a returned package-role file in
addition to the linked program and packaging evidence. Package installability
and the contents of that archive still require provider qualification.
A clean result is receipt verification, not a release qualification badge.
The physical-device, browser, graphics, lifecycle, download and distribution
requirements in NA-02 through NA-11 remain independently recorded.

## Failure and output behavior

Successful commands exit with status 0. Refusals exit with status 2 and emit
`{"ok":false,"diagnostics":[...]}` on standard output. Help is plain text;
other results are JSON. Without `--out`, snapshot/describe/inspect write their
full record to standard output. With `--out`, they write through a temporary
file in the destination directory and rename it only after successful
validation. Existing input files and source assets are protected, and a
validation failure leaves a previous output untouched.

## Integration API and qualification

The owned modules are
[`source.js`](../overlay/scratch-gui/src/lib/bw-app/source.js),
[`contract.js`](../overlay/scratch-gui/src/lib/bw-app/contract.js) and
[`artifact.js`](../overlay/scratch-gui/src/lib/bw-app/artifact.js).
They use WebCrypto and standard byte/JSON APIs. They do not import a compiler,
parser, SDK or Node filesystem service into the editor.

`createApplicationSnapshot` returns `{snapshot, files}`. Its source record is
deeply frozen; its file values are private copies. Builders must keep those
copies private and revalidate them at their execution boundary. The matching
`validateApplicationSnapshot(snapshot, {files})` verifies supplied assets too.
The CLI's descriptor step verifies the snapshot record itself; the builder
still has to verify the asset bytes it consumes.

`createApplicationDescriptor` and `createBuildReceipt` construct validated
records. `validateApplicationDescriptor` and `validateBuildReceipt` are the
consumer entry points and return diagnostic arrays. See the contract tests
for complete fixture receipts and negative cases, including missing libraries,
source drift, changed artifacts and false execution kinds.

Run the bounded suite with:

```sh
node --test test/native-app-source.test.mjs test/native-app-contract.test.mjs \
  test/native-app-artifact.test.mjs test/native-app-cli.test.mjs
```

These four files also belong to the default PR source suite. They establish
the contract and inspection behavior. The separately landed
[NA-02 Linux probe](ARCADE-LINUX-AOT-PROBE.md) supplies a bounded graphical
compiler experiment. The [Linux build provider](NATIVE-APP-LINUX-PROVIDER.md)
now connects an explicitly admitted authored Arcade document to that compiler
and these shared receipts. Its native tests run in the selected Linux package
workflow. Blocks/pseudocode adapters, editor integration and full platform
qualification remain separate steps.
