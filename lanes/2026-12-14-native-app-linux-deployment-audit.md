# Audit native Linux application deployment requirements

- Owner: Codex compiled application continuation.
- Branch: `feat/native-app-linux-deployment-audit`; isolated checkout.
- Base: main `2609c1159c041fabc35b6fb8bfb5a2ab02fb98e5`.
- Status: DONE — implementation and local qualification complete; the focused hosted workflow qualifies this candidate before landing.
- Scope: NA-05a standalone inspection of an actual Linux x86-64 ELF and its package against an explicit GLIBC ceiling and recipient sysroot. Resolve admitted per-object `$ORIGIN` RUNPATHs, bundled and system dependencies, and required ABI version definitions without executing the submitted ELF or its loader. Retain artifact identities and actionable importing-file diagnostics.
- Paths: new `scripts/lib/native-app-elf-dependencies.mjs`, `scripts/native-app-linux-audit.mjs`, `test/native-app-package/linux-deployment.test.mjs`, `docs/NATIVE-APP-LINUX-DEPLOYMENT-AUDIT.md`, `.github/workflows/native-linux-deployment.yml`, and this claim.
- Qualification: compile real executables and private versioned shared libraries; relocate and independently execute the fixture, compare metadata with GNU readelf, and reject missing direct/transitive libraries, incompatible architecture/version definitions, escaping or absolute package search paths, inherited RPATH, and a GLIBC requirement above policy. The audit never executes submitted code. Exercise CLI output and destination preservation.
- Boundaries: this is a separately usable packaging prerequisite, not a Linux distribution, graphics, native CPU, or released-platform qualification. It does not alter the held PR #2759 provider, contracts, supplier pins, shared GUI inputs, or active Arcade semantic work. Existing package dependency inventory remains authoritative for its separate system-library-only package. Later provider adoption is separately coordinated.

## Delivered and checked

The Node-only auditor reads runtime ELF metadata directly, including files with
no section table. It checks dependency identities, per-object package and
sysroot RUNPATHs, actual required version definitions and their stored hashes,
owner-execute modes, interpreter aliases, and the explicit GLIBC ceiling.
Recognized `GLIBC_ABI_DT_RELR` requirements from libc contribute GLIBC 2.36;
unsupported markers and loading semantics remain refusals.

All 31 native fixture checks passed with zero skips, including relocated
execution, independently inspected metadata, real packed relative relocations,
missing/incompatible libraries, permission-only changes, and unchanged output
destinations. The candidate includes main through `4b9cb58` with no overlapping
implementation changes. The workflow requires only Node, the compiler and
binutils, and preserves its tested source identity and TAP output.

The exact downloaded Arcade ELF from [run 49229106952](https://github.com/CrispStrobe/brickwright/actions/runs/49229106952)
also passed the audit against the supplied runtime: 42 ELF objects and 118
dependency edges. Ceiling 2.39 passed; 2.38 failed on the actual systemd library.
A separate empty-PATH dummy-driver execution matched all four original frame
digests and complete input/audio telemetry, with clean exit. Exact artifact
identities and remaining platform limits are in the
[deployment guide](../docs/NATIVE-APP-LINUX-DEPLOYMENT-AUDIT.md).
