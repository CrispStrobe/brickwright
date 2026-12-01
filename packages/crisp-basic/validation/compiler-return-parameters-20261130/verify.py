#!/usr/bin/env python3
"""Verify the compressed local evidence and every regular archive member."""
import hashlib
import json
from pathlib import Path, PurePosixPath
import tarfile

root = Path(__file__).resolve().parent
archive = json.loads((root / "archive.json").read_text())
members = json.loads((root / "archive-members.json").read_text())
payload = root / archive["filename"]
data = payload.read_bytes()
assert len(data) == archive["bytes"], "compressed byte length differs"
assert hashlib.sha256(data).hexdigest() == archive["sha256"], "compressed SHA-256 differs"
expected = {item["path"]: item for item in members["files"]}
assert len(expected) == len(members["files"]), "duplicate manifest path"
seen = set()
with tarfile.open(payload, "r:xz") as bundle:
    for member in bundle:
        path = PurePosixPath(member.name)
        assert not path.is_absolute() and ".." not in path.parts, member.name
        assert member.isfile(), "nonregular archive member: " + member.name
        assert member.name in expected and member.name not in seen, member.name
        record = expected[member.name]
        content = bundle.extractfile(member).read()
        assert len(content) == record["bytes"] == member.size, member.name
        assert hashlib.sha256(content).hexdigest() == record["sha256"], member.name
        assert member.mode == record["mode"], member.name
        seen.add(member.name)
assert seen == set(expected), "archive member census differs"
assert len(seen) == archive["regularFiles"] == members["regularFiles"]
print(json.dumps({"verified": True, "archive": archive["filename"],
                  "sha256": archive["sha256"], "regularFiles": len(seen),
                  "uncompressedBytes": sum(item["bytes"] for item in members["files"])}))
