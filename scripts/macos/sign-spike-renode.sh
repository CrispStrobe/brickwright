#!/bin/bash
# SPDX-License-Identifier: BSD-3-Clause
# Sign the runtime before the app build freezes the host's SHA-256.
set -euo pipefail

layout=$1
keychain=$2
identity=$3
timestamp=${4:---timestamp}
child_entitlements="$(cd "$(dirname "$0")/../.." && pwd)/apps/tauri/src-tauri/entitlements-renode-child.plist"
test -x "$layout/renode"
sign=(codesign --force --keychain "$keychain" "$timestamp" --options runtime --sign "$identity")

# Executable helpers inherit the host sandbox. Libraries only need a signature.
find "$layout" -type f ! -path "$layout/renode" -print0 | while IFS= read -r -d '' item; do
    case "$(file -b "$item")" in
        Mach-O*executable*) "${sign[@]}" --entitlements "$child_entitlements" "$item" ;;
        Mach-O*) "${sign[@]}" "$item" ;;
    esac
done
"${sign[@]}" --entitlements "$child_entitlements" "$layout/renode"
codesign --verify --strict "$layout/renode"
