# Deploy and qualify the ACK compile service

The service contract is in [README.md](README.md); the staged work and current
acceptance state are in the [coordinated plan](../../docs/ACK-LANGUAGE-PLAN.md).
A source commit, container build, running HTTP listener and working editor
route are distinct results. This document does not identify a production
endpoint or authorize creating one.

## 1. Select a tested image

The existing registry identity remains:

```text
ghcr.io/crispstrobe/pascal-ack-compiler:sha-<service-commit>
ghcr.io/crispstrobe/pascal-ack-compiler:latest
```

Use an exact tested commit tag or resolved image digest for deployment.
Check the corresponding workflow result, compiler revision and admitted
language/platform cells. The image workflow validates review builds and gates
publication to eligible `main` releases; feature and PR validation must not
replace `latest`. Do not infer the live image's version from this document.

The image contains the retained ACK revision from `CrispStrobe/ack`, built for
both `msdos86` and `cpm`. Registry access depends on the package's actual
visibility and the host's configured credentials. Do not embed registry tokens
in source, command history examples or the service environment.

For a local build and private inspection:

```sh
cd services/pascal-ack-compiler
docker build -t pascal-ack-compiler:review .
docker run --rm -p 127.0.0.1:8080:8080 pascal-ack-compiler:review
```

Use the hosting provider's current supported container and registry process
when an actual host is selected. The function adapter in `api/compile.js`
requires a complete compatible ACK installation; including that adapter alone
does not provision the compiler or establish serverless platform support.

## 2. Qualify the service instance

Record the service source/image identity, compiler source pin, startup
configuration and selected language/platform before testing. `GET /health`
checks HTTP availability and reports configuration; it does not compile a
program.

Exercise the legacy `{source}` Pascal/DOS request and each new profile that
will be offered. For each successful compile, decode the actual bytes, check
length and target metadata, then execute those same bytes on the matching
runner. DOS `.COM` and CP/M `.COM` must not be confused by their filename.
Retain output, exit status, step budget and source/binary identities.

Also exercise compiler syntax errors, unsupported profiles, oversized inputs
and infrastructure failures. Client diagnostics must distinguish an invalid
program from an unavailable compiler. Keep unavailable combinations explicit;
ACK CP/M floating point remains unsupported, and BASIC has its own runtime
gate.

Before making the endpoint publicly callable, qualify the host's resource,
process, filesystem and network isolation, request concurrency and source
privacy. The wrapper's input limits, deadline and temporary cleanup are only
part of that deployment boundary. Set `CORS_ORIGIN` to the intended frontend
origin and keep any credentials outside compiler-accessible inputs.

## 3. Qualify the actual editor consumer

The existing Pascal DOS route is in
`overlay/scratch-gui/src/lib/bw-debug/dos-toolchain-routes.js`. It retains the
legacy request shape and is gated by its endpoint and verified status. A
working local binary or image build does not supply either a deployed URL or
an end-to-end editor result.

After a controlled deployment, compile the real authored source through the
actual client and run the response on the intended guest. Check diagnostics,
source preservation and Stop/restart behavior. Only then record that exact
endpoint and set the corresponding route's verified flag. Keep the tracked
`overlay/` and `packages/` mirrors identical when that later change is made.

Additional languages and the CP/M compile client need explicit profile and
response-ABI handling. Do not reuse a DOS runner merely because the artifact
format is `com`. Each newly offered route requires its own consumer evidence;
the service's `executionVerified: false` response does not grant it.

No endpoint, route flag, browser bundle or production host is changed by the
service API implementation itself.
