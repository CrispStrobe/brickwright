#!/usr/bin/env python3
# SPDX-License-Identifier: BSD-3-Clause
"""Prepare the Brickwright CP/M payload from a verified Cowgol supplier ZIP."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re
from zipfile import ZipFile

PREFIX = "cowgol-cpm-wasm-tools/"
TOOLS = (
    "cowasm-8080", "cowasm-z80", "cowfe-16bit", "cowbe-8080", "cowbe-z80",
    "cowlink-ncpm", "cowlink-ncpmz",
)
NOTICES = {
    "COPYING": "Cowgol-BSD-2-Clause.txt",
    "COPYING.brickwright": "Cowgol-Brickwright-BSD-3-Clause.txt",
    "COPYING.emscripten": "EMSCRIPTEN-LICENSE.txt",
    "COPYING.musl": "MUSL-COPYRIGHT.txt",
    "COPYING.compiler-rt": "COMPILER-RT-LICENSE.txt",
    "COPYING.libcxx": "LIBCXX-LICENSE.txt",
    "COPYING.libcxxabi": "LIBCXXABI-LICENSE.txt",
}
SERVICE_COMMIT = "b6eb7a33298c79c550a5ac50fefcd632e0bf7144"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def stage(archive_path, revision, archive_sha256, output):
    if digest(archive_path.read_bytes()) != archive_sha256:
        raise ValueError("Cowgol supplier ZIP SHA-256 mismatch")

    payload = {}
    tools = {}
    with ZipFile(archive_path) as archive:
        names = archive.namelist()
        if len(set(names)) != len(names):
            raise ValueError("Cowgol supplier ZIP contains duplicate entries")
        # GitHub Actions publishes the same package files at the archive root.
        prefix = "" if "manifest.json" in names else PREFIX
        manifest = json.loads(archive.read(prefix + "manifest.json"))
        if (manifest["sourceRepository"] != "https://github.com/CrispStrobe/cowgol"
                or manifest["sourceCommit"] != revision or manifest["sourceDirty"] is not False
                or manifest["sourceChangedDuringBuild"] is not False
                or manifest["target"] != "cowgol-cpm-wasm-tools"
                or set(manifest["targets"]) != {"cpmz80", "cpm8080"}):
            raise ValueError("Cowgol supplier package identity or targets differ")
        entries = {item["path"]: item for item in manifest["files"]}
        if len(entries) != len(manifest["files"]):
            raise ValueError("Cowgol supplier manifest contains duplicate file records")

        def read(name):
            item = entries[name]
            data = archive.read(prefix + name)
            if len(data) != item["size"] or digest(data) != item["sha256"]:
                raise ValueError(f"Cowgol supplier file differs: {name}")
            return data

        for tool in TOOLS:
            module, wasm = tool + ".mjs", tool + ".wasm"
            payload[module], payload[wasm] = read(module), read(wasm)
            tools[tool] = {"module": module, "wasm": wasm, "license": "BSD-2-Clause"}
        for path, item in json.loads(read("runtime.json"))["files"].items():
            if (not re.fullmatch(r"/cowgol/rt/(?:cpmz?/)?[a-z0-9-]+\.co[ho]", path)
                    or item["encoding"] != "base64"):
                raise ValueError(f"Unexpected Cowgol runtime member: {path}")
            payload[path.removeprefix("/cowgol/")] = base64.b64decode(item["content"], validate=True)
        for source, target in NOTICES.items():
            payload["licenses/" + target] = read(source)

    compiler = re.search(r" (\d+\.\d+\.\d+) ", manifest["compilerVersion"])
    if not compiler:
        raise ValueError("Cowgol supplier package has no Emscripten version")
    records = {name: {"bytes": len(data), "sha256": digest(data)} for name, data in sorted(payload.items())}
    result = {
        "schemaVersion": 1, "format": "brickwright-cowgol-wasm", "payload": "bundled",
        "stageApi": "callMain", "cowgolCommit": revision, "serviceCommit": SERVICE_COMMIT,
        "compiler": "Emscripten " + compiler[1], "upstreamArchiveSha256": archive_sha256,
        "tools": tools, "files": records,
    }
    output.mkdir()
    for name, data in payload.items():
        path = output / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    (output / "manifest.json").write_text(json.dumps(result, indent=2) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("revision")
    parser.add_argument("sha256")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    stage(args.archive, args.revision, args.sha256, args.output)
