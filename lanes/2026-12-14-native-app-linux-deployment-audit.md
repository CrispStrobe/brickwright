# Audit native Linux application deployment requirements

- Owner: Codex compiled application continuation.
- Branch: `feat/native-app-linux-deployment-audit`; isolated checkout.
- Base: main `2609c1159c041fabc35b6fb8bfb5a2ab02fb98e5`.
- Status: CLAIMED.
- Scope: NA-05a standalone inspection of an actual Linux x86-64 ELF and its package against an explicit GLIBC ceiling and recipient sysroot. Resolve admitted per-object `$ORIGIN` RUNPATHs, bundled and system dependencies, and required ABI version definitions without executing the submitted ELF or its loader. Retain artifact identities and actionable importing-file diagnostics.
- Paths: new `scripts/lib/native-app-elf-dependencies.mjs`, `scripts/native-app-linux-audit.mjs`, `test/native-app-package/linux-deployment.test.mjs`, `docs/NATIVE-APP-LINUX-DEPLOYMENT-AUDIT.md`, `.github/workflows/native-linux-deployment.yml`, and this claim.
- Qualification: compile real executables and private versioned shared libraries; relocate and independently execute the fixture, compare metadata with GNU readelf, and reject missing direct/transitive libraries, incompatible architecture/version definitions, escaping or absolute package search paths, inherited RPATH, and a GLIBC requirement above policy. The audit never executes submitted code. Exercise CLI output and destination preservation.
- Boundaries: this is a separately usable packaging prerequisite, not a Linux distribution, graphics, native CPU, or released-platform qualification. It does not alter the held PR #2759 provider, contracts, supplier pins, shared GUI inputs, or active Arcade semantic work. Existing package dependency inventory remains authoritative for its separate system-library-only package. Later provider adoption is separately coordinated.
