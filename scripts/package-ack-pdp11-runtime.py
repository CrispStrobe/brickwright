#!/usr/bin/env python3
"""Verify the bundled V7 signal fix or reproduce the historical archive overlay."""
import argparse
import base64
import hashlib
import json
import re
from pathlib import Path
import struct
import subprocess
import tempfile

COMPILER = "445e667d9b64f3eed144818a7217542dcf7f5f1b"
SUCCESSOR = "919090f403c49f2df89ef40c3eafe16fbccf7ced"
FILESYSTEM = "4a397df968efddaa7be2dcfd1aa65175ec6e3035c3e788883c5c8328d56c5094"
FIX = "ce8e09ba702ae85148672a33f5cfcd11bcd6cf65"
SIGNAL_SOURCE = "3a352d60d1afc5b793fa78f1375e4cdb2cac42be186aa9a5cce3f159a164c711"
SIGNAL_OBJECT = "58630d815daaaf678e47d02d4b146f5b9a26666e3200bf32ec8ea028c520c674"
ARCHIVE = "/ack/share/ack/pdpv7/libsys.a"
PACKAGE = Path(__file__).resolve().parents[1] / "overlay/scratch-gui/static/ack-wasm-cpm"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def parse_archive(data):
    """Return canonical ACK archive bytes and the ordered named members."""
    normalized = bytearray(data)
    require(normalized[:2] == b"\x2c\xff", "Expected an ACK aal archive.")
    offset = 2
    members = {}
    while offset < len(data):
        require(offset + 26 <= len(data), "Truncated ACK archive header.")
        name = data[offset:offset+14].split(b"\0")[0].decode("ascii")
        hi, lo = struct.unpack_from("<HH", data, offset + 22)
        length = (hi << 16) | lo
        end = offset + 26 + length
        require(end <= len(data) and name not in members, "Invalid ACK archive member.")
        members[name] = data[offset+26:end]
        normalized[offset+14:offset+22] = b"\0" * 6 + struct.pack("<H", 0o644)
        offset = end + ((length & 1) if end < len(data) else 0)
    require(offset == len(data), "Invalid ACK archive padding.")
    return bytes(normalized), members


def dump(path, value):
    path.write_bytes((json.dumps(value, indent=2, sort_keys=True) + "\n").encode("utf-8"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--ack", type=Path, help="Local ACK checkout containing the pinned fix.")
    parser.add_argument("--aal", type=Path, help="ACK native archive tool.")
    parser.add_argument("--signal", type=Path, help="signal.o built from the merged fix for pdpv7.")
    parser.add_argument("--package", type=Path, default=PACKAGE)
    args = parser.parse_args()
    manifest_path = args.package / "manifest.json"
    manifest = json.loads(manifest_path.read_bytes())
    revision = manifest["source"]["revision"]
    require(revision == COMPILER or (args.check and revision == SUCCESSOR), "Unexpected compiler base.")
    filesystem_path = args.package / manifest["filesystem"]
    original = filesystem_path.read_bytes()
    filesystem = json.loads(original)
    archive = next(entry for entry in filesystem["files"] if entry["path"] == ARCHIVE)
    entry = next(entry for entry in manifest["filesystemInventory"] if entry["path"] == ARCHIVE)
    asset = next(entry for entry in manifest["files"] if entry["path"] == manifest["filesystem"])
    archive_bytes = base64.b64decode(archive["data"], validate=True)
    require(digest(archive_bytes) == entry["sha256"] and len(archive_bytes) == entry["bytes"],
            "V7 archive does not match the manifest.")
    require(digest(original) == asset["sha256"] and len(original) == asset["bytes"],
            "Compiler filesystem does not match the manifest.")
    canonical, before = parse_archive(archive_bytes)
    require(canonical == archive_bytes, "Expected a canonical ACK archive.")
    if args.check:
        require(digest(before["signal.o"]) == SIGNAL_OBJECT, "The V7 signal fix is missing from libsys.a.")
        if revision == SUCCESSOR:
            require("brickwrightV7SignalOverlay" not in manifest and
                    re.fullmatch(r"[0-9a-f]{64}", entry.get("nativeSha256", "")),
                    "Expected the original successor archive.")
            return
        receipt = manifest["brickwrightV7SignalOverlay"]
        require(receipt["revision"] == FIX and receipt["sourceSha256"] == SIGNAL_SOURCE and
                receipt["baseFilesystemSha256"] == FILESYSTEM and
                receipt["objectSha256"] == SIGNAL_OBJECT,
                "V7 signal fix provenance differs.")
        return

    require(args.ack and args.aal and args.signal, "Supply --ack, --aal and --signal.")
    require(digest(original) == FILESYSTEM, "Expected the original pinned filesystem.")
    source = subprocess.check_output(["git", "-C", str(args.ack), "show", f"{FIX}:plat/pdpv7/libsys/signal.s"])
    require(digest(source) == SIGNAL_SOURCE, "V7 signal source differs from the merged fix.")
    signal = args.signal.read_bytes()
    require(digest(signal) == SIGNAL_OBJECT, "V7 signal object differs from the qualified build.")
    with tempfile.TemporaryDirectory(prefix="bw-ack-v7-archive-") as work:
        staging = Path(work)
        staged_archive = staging / "libsys.a"
        staged_archive.write_bytes(archive_bytes)
        (staging / "signal.o").write_bytes(signal)
        subprocess.run([str(args.aal.resolve()), "r", "libsys.a", "signal.o"], cwd=staging, check=True)
        raw = staged_archive.read_bytes()
    canonical, after = parse_archive(raw)
    require(list(before) == list(after), "V7 archive member order changed.")
    changes = {name for name in before if before[name] != after[name]}
    require(changes == {"signal.o", "__.SYMDEF"} and after["signal.o"] == signal,
            f"V7 archive changed unexpected members: {sorted(changes)}.")
    manifest["brickwrightV7SignalOverlay"] = {
        "revision": FIX, "sourceSha256": SIGNAL_SOURCE, "objectSha256": digest(signal),
        "baseFilesystemSha256": FILESYSTEM, "baseArchiveSha256": entry["sha256"],
    }
    archive["data"] = base64.b64encode(canonical).decode("ascii")
    entry.update(bytes=len(canonical), sha256=digest(canonical))
    # Other entries retain their supplier native hashes. This archive was
    # composed from the pinned package, so it has a distinct build receipt.
    entry.pop("nativeSha256")
    dump(filesystem_path, filesystem)
    updated = filesystem_path.read_bytes()
    asset.update(bytes=len(updated), sha256=digest(updated))
    dump(manifest_path, manifest)


if __name__ == "__main__":
    main()
