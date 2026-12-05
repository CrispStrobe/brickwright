#!/usr/bin/env bash
# Install the SDK locked by the vendored CrispBASIC interpreter.
set -euo pipefail

sdk_dir="${1:?Pass an absolute directory for the Emscripten SDK}"
case "$sdk_dir" in
    /*) ;;
    *) echo "Pass an absolute SDK directory." >&2; exit 2 ;;
esac
repository_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
sdk_settings="$(node -e '
    const sdk = require(process.argv[1]).emscripten;
    if (!/^\d+\.\d+\.\d+$/.test(sdk.version) ||
        !/^[0-9a-f]{40}$/.test(sdk.installerCommit) ||
        sdk.installerRepository !== "https://github.com/emscripten-core/emsdk") {
        throw new Error("Invalid CrispBASIC Emscripten installer lock");
    }
    console.log(sdk.version, sdk.installerCommit, sdk.installerRepository);
' "$repository_root/packages/crisp-basic/wasm/toolchain.lock.json")"
read -r sdk_version sdk_commit sdk_repository <<< "$sdk_settings"

git init --quiet "$sdk_dir"
git -C "$sdk_dir" fetch --quiet --depth=1 --no-tags "$sdk_repository" "$sdk_commit" >&2
git -C "$sdk_dir" checkout --quiet --detach "$sdk_commit" >&2
"$sdk_dir/emsdk" install "$sdk_version" >&2
"$sdk_dir/emsdk" activate "$sdk_version" >&2
printf 'EMCC=%s\n' "$sdk_dir/upstream/emscripten/emcc"
