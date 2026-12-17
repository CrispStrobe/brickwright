# Pre-built SPIKE runtime releases

Status 2026-12-15: introduced. Owner request: build the Renode runtime and the own
NuttX guest once, publish them on GitHub, and download them instead of rebuilding.

## Inputs: one file

`spike-runtime-pins.json` holds everything that decides the bytes:

| Field | Meaning |
| --- | --- |
| `firmware` | `CrispStrobe/brickwright-spike-prime-fw` commit (own NuttX guest) |
| `runtime` | `CrispStrobe/renode-spike-prime` commit (Renode, models, platforms) |
| `renodeResources` | `renode/renode-resources` commit |
| `macosRenodeWorkflow` | commit of `renode-spike-prime/.github/workflows/macos-spike-renode.yml` |
| `recipe` | build files; `.mjs` entries pull in their local imports |

A `uses:` ref cannot be read at run time, so the macOS workflow commit also appears
literally in `spike-runtime-build.yml`. The build's `pins` job and
`test/spike-runtime-release.test.mjs` both check that it equals the pins file.

To move a pin, edit only this file. The push to main publishes the new release.

Not covered, on purpose: `robot-lab-own-firmware.yml` (a qualified input graph
with its own Runtime `0ff9e15d` and `scripts/qualify-sim-lab-inputs.py`) and the
`tauri.yml` SPIKE/EV3 proofs (their own Runtime commits). They pin a reviewed
combination, not the shipped one.

## Key

`scripts/lib/spike-runtime-key.mjs`: the first 16 hex characters of the sha256 of
the pins plus the sha256 of every recipe file. Release tag: `spike-runtime-<key>`.
`node scripts/spike-runtime-key.mjs` prints it, `--json` prints the full inputs.

## Workflows

- `spike-runtime-build.yml` (reusable): `nuttx` (TI-free image gate, then
  `prepare-spike-nuttx-package.mjs --compiled-models`), `renode-macos`
  (renode-spike-prime's macOS build, osx-arm64 and osx-x64), `renode-linux`
  (input `linux`; upstream `build.sh --net --no-gui -t`, the portable .NET layout
  that `build-spike-linux-desktop.mjs` takes, plus the .NET notices). The Linux
  layout records missing required notices in its `provenance.json` and as a run
  warning; the Linux desktop builder still enforces them.
- `spike-runtime-release.yml`: main pushes touching the pins or recipe, dispatch,
  and PRs labelled `ci:spike` (build only, no publish). If a complete release for
  the key exists, it does nothing. Otherwise it builds and publishes a
  **pre-release, never Latest**, so the app's update channel does not see it. Only
  the `publish` job has `contents: write`. An incomplete release of the same tag
  (an interrupted publish) is deleted and recreated. Publishing runs are never
  cancelled.
- `release.yml`: job `spike-runtime` downloads the release for the current key
  with `fetch-spike-runtime.mjs`, verifies it, and re-uploads it as the same
  artifacts (`spike-nuttx-package`, `renode-spike-macos-osx-arm64`) the build
  produces. `spike-build` runs only when there was no release, and `tauri` runs
  after whichever of the two ran.

## Assets

`spike-nuttx-package.tar.gz`, `renode-spike-macos-osx-arm64.tar.gz`,
`renode-spike-linux-x64.tar.gz` (each runtime archive holds `renode/`,
`provenance.json`, `inventory.tsv`, `licenses.txt`), `spike-runtime-manifest.json`
(key, pins, recipe digests, commit, run URL, per-platform provenance, asset
digests) and `SHA256SUMS`. Only own-built firmware is included, never reference or
original LEGO images.

## Local Mac/iOS builds

```sh
node scripts/fetch-spike-runtime.mjs --platform macos-arm64 --out /tmp/spike-rt
# OUT/renode, OUT/nuttx, OUT/provenance.json; then, as in release.yml:
node scripts/stage-spike-macos-resources.mjs /tmp/spike-rt/renode /tmp/spike-rt/nuttx /tmp/spike-stage
# or in one go: --stage /tmp/spike-stage  (compile-pins.json, tauri-config.json)
```

The script uses `gh release download` and falls back to curl when gh is missing or
not logged in. It verifies SHA256SUMS, the manifest key and pins, and the manifest
digests. `--tag` fetches a named older release; that release's manifest then only
has to match its own tag. `--allow-missing --github-output F` is the CI mode: a miss
writes `hit=false`.

## Follow-ups

- `spike-linux-package.yml` still uses placeholder runtime inputs. It could take
  `renode-spike-linux-x64.tar.gz` once the Linux layout passes the builder's notice
  closure. The MicroPython support profile is still a placeholder too.
- Delete branch `ci/spike-macos-resources-20261215` (the one-off for the
  2026-12-15 local build) once the first release is published.
