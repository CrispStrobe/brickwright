# Audit a native Linux application's deployment requirements

`scripts/native-app-linux-audit.mjs` checks a Linux x86-64 executable and its
dependency closure against an explicit recipient sysroot and GLIBC requirement
ceiling. It inspects the actual executable and library files, including private
libraries shipped inside the application directory. The result records the
resolved dependency edges, required ABI versions and exact file identities.

This is a bounded NA-05a packaging prerequisite in the
[native application roadmap](NATIVE-APP-COMPILATION-ROADMAP.md). A successful
audit establishes the supported metadata checks for the supplied files and
policy. Running the package on the intended Linux distribution, CPU, display
and audio system remains a separate qualification.

## Run the audit

The audit host needs Node.js 22 or later. It does not need SDL headers, an
application compiler, binutils or a GUI installation. The auditor reads ELF
headers, runtime dynamic entries and ABI-version records directly from file
bytes. It does not run the submitted program, its dynamic loader, `ldd` or
`readelf`.

Save a policy such as this as `linux-policy.json`:

```json
{
  "version": 1,
  "architecture": "x86_64",
  "glibcMax": "2.41",
  "interpreter": "/lib64/ld-linux-x86-64.so.2",
  "systemLibraryDirectories": [
    "/lib/x86_64-linux-gnu",
    "/usr/lib/x86_64-linux-gnu",
    "/lib64",
    "/usr/lib64"
  ]
}
```

The ceiling and library directories above are an example, not a qualified
Brickwright deployment baseline. Set them to the intended recipient's
requirements and layout. `glibcMax` limits the GLIBC requirement derived from
any inspected object in the complete closure, including the selected system
libraries and the explicit minimum for a recognized ABI marker. A newer
development host is not evidence that an older baseline works.

Policy version 1 accepts exactly these five fields. The interpreter and
system-library directories must be canonical absolute target paths; the
directory list must contain 1–32 unique entries. Unknown policy fields,
relative paths and unsupported architectures are refused.

Supply a sysroot containing the recipient's runtime libraries and loader:

```sh
node scripts/native-app-linux-audit.mjs \
  --root my-arcade-app/arcade-app \
  --program arcade-probe \
  --sysroot /path/to/recipient-sysroot \
  --policy linux-policy.json \
  --out linux-deployment-report.json
```

`--root` names the delivered application directory. `--program` is relative
to that directory and names the actual ELF, not the package archive or a shell
launcher. For the experimental authored Arcade provider in PR #2759, these
are the result's `arcade-app/` directory and `arcade-probe` file.

The `--sysroot` argument is explicit. Use `/` to check against this machine's
installed libraries, or an extracted target runtime tree to check another
recipient layout. Policy paths such as `/lib64` are interpreted inside that
sysroot. The report retains paths relative to their package or sysroot scope;
its identities do not depend on the local staging directory's name.

Completed audits write their JSON result to standard output. `--out`
additionally publishes that result to a new file, whether the audit passed
or failed. The destination's parent directory must already exist. Publication
never overwrites an existing file, including one created by another writer
while the audit runs. Omit `--out` when a caller will capture standard output.

Exit status **0** means the audit passed; status **2** reports a refused input
or failed audit. Invalid arguments, policy or root directories produce a
smaller diagnostic JSON result and do not create an output file. An existing
output path produces the `output-exists` diagnostic and retains the original
file. Every failure remains explicitly marked `failed`.

## Supported resolution policy

The audit checks dynamically linked ELF64, little-endian x86-64 objects and
the declared program interpreter. Every direct and transitive `DT_NEEDED`
entry must resolve to an actual shared object declaring the requested SONAME.
Dependencies use plain library names; dependencies containing pathnames or
unadmitted dynamic tokens are refused. Static executables are outside this
policy. A position-independent executable cannot stand in for a shared
library dependency.

The program and selected interpreter must retain owner-execute permission
(`0100`). A program declaring `DT_SONAME` is outside this bounded resolution
policy. The selected interpreter must declare its library SONAME; that name
and the interpreter-path basename both identify the same object. Resolving
either name to another library is refused as an identity conflict.

For bundled objects, the supported private search path is the importing
object's own `DT_RUNPATH`, using `$ORIGIN` or `${ORIGIN}`. A program at
`bin/game` can use `$ORIGIN/../lib`. A private library at `lib/libgame.so.1`
that needs `lib/libhelper.so.1` must provide its own `$ORIGIN` RUNPATH.
The program's RUNPATH is not inherited by its dependencies. These semantics
follow the Linux dynamic linker's
[RUNPATH and dynamic-token rules](https://man7.org/linux/man-pages/man8/ld.so.8.html).

After a bundled object's admitted private paths, the auditor searches
`systemLibraryDirectories` in the supplied order inside the sysroot. A sysroot
library can instead supply canonical absolute directories in its own
RUNPATH. These are resolved inside the recipient sysroot before the explicit
system-library directories, and apply only to that library's direct
dependencies. Relative paths and dynamic tokens in sysroot RUNPATHs are
unsupported.

The audit checks the whole selected closure, including the interpreter.
Absolute search paths and absolute symlink targets in the sysroot are rebased
to that sysroot instead of accidentally reading libraries from the audit host.

The supported policy intentionally requires explicit dependency placement:

- An absolute bundled RUNPATH, a path escaping the package, an empty path
  component or an unsupported token is refused.
- Symlinked programs, libraries or directories inside the package are
  refused. The supplied sysroot can contain symlinks, subject to bounded
  resolution within that root.
- Legacy `DT_RPATH` is refused because it can affect transitive searches.
  It is not treated as an alias for RUNPATH.
- Sysroot RUNPATHs must contain canonical absolute target directories.
  Relative paths, empty components and tokens such as `$ORIGIN` are refused
  in this scope.
- Missing files, conflicting library resolutions, incompatible ELF objects
  and absent required version definitions fail the audit at the importing
  file or dependency.
- Dynamic filter and audit directives, and other unadmitted loader behavior,
  are refused rather than treated as ordinary dependency edges.
- Search does not incorporate `LD_LIBRARY_PATH`, `LD_PRELOAD`, `ld.so.cache`
  or hardware-capability directory selection. Configure and qualify the
  recipient consistently with the admitted search policy.

This models the declared subset of dependency resolution. It does not claim
to replace every mode of the Linux dynamic loader. The inventory is bounded
to 512 ELF objects, 128 MiB per object and 256 MiB of inspected file bytes in
total. Exceeding these bounds produces an `audit-limit` refusal.

## ABI versions and GLIBC ceiling

For each dependency edge, the auditor reads the importing ELF's version
requirements and checks that the resolved library defines those version
names. Thus two libraries with the same filename or SONAME can produce
different results. A replacement lacking a required version fails even when
it can be found on disk. GNU ld documents the relationship between
[required and supplied version nodes](https://sourceware.org/binutils/docs/ld/VERSION.html).
The parser also checks the stored ELF SysV name hashes in version requirement
and definition records; inconsistent records are refused.

Numeric `GLIBC_*` requirements are compared component by component: for
example, `2.10` is newer than `2.9`. The report identifies the highest
requirement and the file that exceeds `glibcMax`. The ceiling includes
transitive private and system-library requirements, so checking only the
program's own version references is insufficient.

Nonnumeric GLIBC requirements are handled explicitly:

- `GLIBC_ABI_DT_RELR` required from `libc.so.6` contributes a minimum GLIBC
  requirement of **2.36**. The resolved libc must also define that exact
  version node. This follows glibc's
  [2.36 addition of DT_RELR support](https://sourceware.org/pipermail/glibc-cvs/2022q3/079946.html)
  and GNU ld's
  [libc version dependency for the marker](https://sourceware.org/pipermail/binutils-cvs/2024-January/063794.html).
  The same marker required from another library is refused.
- `GLIBC_PRIVATE` is admitted only on sysroot-to-sysroot dependency edges,
  with the required version present in the selected system library. A
  packaged object requiring it is refused.
- Other nonnumeric GLIBC requirements are refused rather than silently
  omitted from the result.

The ABI check compares required and supplied version nodes. It does **not**
check dynamic-symbol bindings or relocation entries, whether versioned or
unversioned. Recognizing the RELR marker does not validate relocation data.
Runtime behavior and optional plugin dependencies remain separate checks.
A successful ceiling check does not establish a Linux kernel floor, a C++ ABI
guarantee, or support for an entire distribution release.

## Read the result

The version 1 JSON result contains:

| Field | Meaning |
| --- | --- |
| `version` | Report schema version, currently `1` |
| `status` | `passed` or `failed` for this audit |
| `policy`, `program` | The explicit policy and selected package-relative ELF |
| `objects` | Scoped ID, package/sysroot scope, relative path, byte count, SHA-256, octal `mode` string, dependencies, search paths and ABI-version metadata for each inspected file |
| `dependencies` | Resolved importing-object edges, required version names and `needed` or `interpreter` edge kind |
| `glibcRequirement` | Maximum requirement from numeric GLIBC references and the recognized RELR marker in the inspected closure |
| `diagnostics` | Refusal or mismatch codes, locations and explanatory messages |
| `executed` | Always `false`; inspecting files does not establish execution |
| `limitations` | The unsupported deployment and runtime claims |

Objects use IDs such as `package:lib/libgame.so.1` and
`sysroot:usr/lib/x86_64-linux-gnu/libc.so.6`. A failed audit can contain only a
partial inventory. Its `glibcRequirement` is the maximum of the files actually
inspected, and cannot establish a floor for a dependency that failed to resolve.

Keep the report with the package and recipient sysroot identities used for
qualification. Re-audit when a program, bundled library, system library or
policy changes, including changes to file permissions. The hashes identify
the inspected bytes; they are not a signature or a statement that all possible
runtime-loaded code was included.

## Relationship to the native provider

The existing Linux provider inventories the dependencies observed for its
system-library-only package and binds that inventory to its build receipt.
This standalone command adds an explicit deployment policy and inspection of
a supplied recipient runtime and bundled-library layout. It does not change
that provider's admitted packaging rules, build receipt, source identity or
selected integration checks. Provider adoption is a subsequent coordinated
change.

NA-05a still needs distribution and native execution evidence, including
graphics, controls, sound, saved data and clean shutdown. Optional `dlopen`
modules, dynamic-symbol binding, relocation validation, kernel and CPU feature
requirements, installer behavior and signing remain separate checks.

## Qualification

Run the dedicated Linux test file with Node.js, a C compiler and GNU binutils:

```sh
node --test test/native-app-package/linux-deployment.test.mjs
```

The tests compile real executables and private versioned shared libraries.
They audit relocated files and independently execute the fixture with an
empty `PATH`. Negative cases cover missing dependencies, transitive RUNPATH
behavior, incorrect architecture, absent required ABI versions, disallowed
search paths and a GLIBC ceiling below the actual requirement. CLI checks
cover structured results and destination preservation. Submitted-code
execution remains outside the auditor itself.

The [focused workflow](../.github/workflows/native-linux-deployment.yml)
checks out only the audit sources and test, runs on Linux x86-64 with Node 22,
and retains its tested source/tool identities and test output. It does not
install the full editor or SDL. The tests use GNU `readelf`'s documented
[ELF metadata inspection options](https://sourceware.org/binutils/docs/binutils/readelf.html)
as an independent oracle for the auditor's direct ELF parser. The C compiler
and binutils are qualification tools; recipients and the audit command do not
acquire them as application dependencies.

### Downloaded native artifact — 14 December 2026

The audit was also exercised on the actual native provider output downloaded
from [Linux run 49229106952](https://github.com/CrispStrobe/brickwright/actions/runs/49229106952),
[artifact 16723189275](https://github.com/CrispStrobe/brickwright/actions/runs/49229106952/artifacts/16723189275).
The original build tested candidate
`23e3af1143847b8b57452c57f1f15c784a6ae7c6` through PR merge
`ffafb4e00f569cb24ca30116c44f73779327067a`.

| Downloaded input or observed result | Identity or outcome |
| --- | --- |
| Artifact ZIP SHA-256 | `fb962633f0b99f146c8364d31c5535eca3ea9806da1a4f0cf0e52ef89d928e41` |
| Program ELF SHA-256 | `017322689d4f39783895f351f1d7618bccf4fc7a4a3433f4ee5675e7b49c738e` |
| Closure in the supplied runtime sysroot | 42 ELF objects and 118 dependency edges |
| GLIBC ceiling `2.39` | Passed |
| GLIBC ceiling `2.38` | Failed: `libsystemd.so.0.40.0` requires `GLIBC_2.39` |

These are measurements of the supplied runtime closure. They do not establish
an Ubuntu or other distribution support floor.

A separate replay ran the downloaded ELF with an empty `PATH` and SDL dummy
video/audio drivers and exited cleanly. All four RGB frame digests and the
complete input/audio telemetry matched the artifact's original
`execution.json`. This qualifies that headless replay; physical display and
audible sound remain open. The deployment audit itself continues to report
`executed: false`.
