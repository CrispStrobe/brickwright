#!/bin/bash
# SPDX-License-Identifier: BSD-3-Clause
# Sign the runtime before the app build freezes the host's SHA-256.
set -euo pipefail

layout=$1
keychain=$2
identity=$3
timestamp=${4:---timestamp}
mode=${5:-mas}
repo_root="$(cd "$(dirname "$0")/../.." && pwd)"
if [ "$mode" = "direct" ]; then
    child_entitlements="$repo_root/apps/tauri/src-tauri/entitlements-renode-direct.plist"
    host_options="runtime"
else
    child_entitlements="$repo_root/apps/tauri/src-tauri/entitlements-renode-child.plist"
    host_options="0"
fi
test -x "$layout/renode"
sign=(codesign --force --keychain "$keychain" "$timestamp" --sign "$identity")

# Executable helpers inherit the host sandbox (MAS) or Hardened Runtime (direct).
# Libraries only need a signature.
find "$layout" -type f ! -path "$layout/renode" -print0 | while IFS= read -r -d '' item; do
    case "$(file -b "$item")" in
        Mach-O*executable*) "${sign[@]}" --options runtime --entitlements "$child_entitlements" "$item" ;;
        Mach-O*) "${sign[@]}" --options runtime "$item" ;;
    esac
done
# MAS uses --options 0 (sandboxed child; tlib's executable mapping is killed by
# Hardened Runtime with a Team ID without allow-unsigned-executable-memory).
# Direct notarized builds use --options runtime + entitlements-renode-direct.plist.
"${sign[@]}" --options "$host_options" --entitlements "$child_entitlements" "$layout/renode"
codesign --verify --strict "$layout/renode"
